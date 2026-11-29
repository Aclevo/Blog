/*
  Per-post share cards (R13).

    bun run cards

  Several archive covers are UI screenshots that read badly at 1200×630, so a
  link preview now gets a card built from the post itself: wordmark, topic,
  headline, byline and date on the site's gradient. Cards are static JPEGs in
  `public/share/<slug>.jpg`, generated once and shipped with the bundle; the
  Worker and the client both point `og:image` at the same file.

  Needs headless Chromium (the audits already use it) and is deliberately not
  part of `verify`: it writes files, so it is run when a post is added or its
  title changes. `tests/share-cards.test.ts` fails if a published post has no
  card, which is what keeps the two in step.
*/
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'

import { authorById, categoryLabel, POSTS, SITE } from '../src/data'
import { longDate } from '../src/lib/format'

const root = new URL('../', import.meta.url).pathname
const outDir = `${root}public/share`
const chromePath = process.env.CHROME_PATH ?? 'chromium'

const font = (file: string) => readFileSync(`${root}public/fonts/${file}`).toString('base64')
const manrope = font('Manrope-var.woff2')
const anta = font('Anta-400.woff2')

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Post titles run from 20 to 110 characters; shrink instead of clipping. */
const titleSize = (title: string) => (title.length <= 48 ? 84 : title.length <= 76 ? 72 : title.length <= 104 ? 62 : 54)

function card(post: (typeof POSTS)[number]): string {
  const author = authorById(post.author)
  const archive = post.date < '2022'
  const size = titleSize(post.title)
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: Manrope; src: url(data:font/woff2;base64,${manrope}) format('woff2'); font-weight: 200 800; }
    @font-face { font-family: Anta; src: url(data:font/woff2;base64,${anta}) format('woff2'); font-weight: 400; }
    * { box-sizing: border-box; margin: 0; }
    html, body { width: 1200px; height: 630px; overflow: hidden; }
    body { font-family: Manrope, sans-serif; color: #f5f8ff; }
    .card {
      position: relative; width: 1200px; height: 630px; padding: 58px 72px 50px;
      display: flex; flex-direction: column;
      background: linear-gradient(132deg, #262b8f 0%, #4b3bf5 48%, #1b4aa8 100%);
    }
    .ring { position: absolute; border: 1px solid rgb(255 255 255 / 0.16); border-radius: 999px; }
    .r1 { width: 560px; height: 560px; right: -170px; top: -210px; }
    .r2 { width: 360px; height: 360px; right: -70px; top: -110px; }
    .r3 { width: 220px; height: 220px; right: 20px; top: -40px; }
    .glow { position: absolute; width: 520px; height: 520px; right: -220px; top: -150px; border-radius: 999px; background: rgb(255 255 255 / 0.10); filter: blur(40px); }
    header { position: relative; display: flex; align-items: center; justify-content: space-between; }
    .wordmark { font-family: Anta, sans-serif; font-size: 30px; letter-spacing: 0.01em; }
    .wordmark span { color: #b9c4ff; }
    .topic { font-size: 17px; font-weight: 700; letter-spacing: 0.13em; text-transform: uppercase; color: #dfe5ff; border: 1px solid rgb(255 255 255 / 0.28); border-radius: 999px; padding: 9px 18px; }
    h1 { position: relative; margin-top: 46px; max-width: 1010px; font-size: ${size}px; line-height: 1.04; font-weight: 800; letter-spacing: -0.035em; text-wrap: balance; }
    .rule { position: relative; margin-top: auto; width: 88px; height: 4px; background: #b9c4ff; border-radius: 2px; }
    footer { position: relative; margin-top: 24px; display: flex; align-items: flex-end; justify-content: space-between; gap: 30px; }
    .who { font-size: 22px; font-weight: 700; }
    .when { margin-top: 5px; font-size: 18px; color: #cfd6ff; }
    .archive { display: inline-block; margin-left: 12px; border: 1px solid rgb(255 255 255 / 0.3); border-radius: 999px; padding: 4px 11px; font-size: 14px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; vertical-align: 2px; }
    .site { font-size: 18px; color: #cfd6ff; text-align: right; }
  </style></head><body><div class="card">
    <div class="glow"></div><div class="ring r1"></div><div class="ring r2"></div><div class="ring r3"></div>
    <header>
      <div class="wordmark">${esc(SITE.wordmark[0])} <span>${esc(SITE.wordmark[1])}</span></div>
      <div class="topic">${esc(categoryLabel(post.category))}</div>
    </header>
    <h1>${esc(post.title)}</h1>
    <div class="rule"></div>
    <footer>
      <div>
        <div class="who">${esc(author?.name ?? 'Aclevo')}${archive ? '<span class="archive">Archive</span>' : ''}</div>
        <div class="when">${esc(longDate(post.date))}</div>
      </div>
      <div class="site">${esc(new URL(SITE.origin).host)}</div>
    </footer>
  </div></body></html>`
}

/* ------------------------------------------------------------ Chromium --- */

const profile = `/tmp/aclevo-cards-${Date.now()}`
const chrome = spawn(
  chromePath,
  ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'],
  { stdio: ['ignore', 'ignore', 'pipe'] },
)

const wsUrl = await new Promise<string>((resolve, reject) => {
  let buf = ''
  const timer = setTimeout(() => reject(new Error('no devtools endpoint')), 15_000)
  chrome.stderr.on('data', (d) => {
    buf += d.toString()
    const match = buf.match(/DevTools listening on (ws:\/\/\S+)/)
    if (match) {
      clearTimeout(timer)
      resolve(match[1])
    }
  })
  chrome.on('exit', () => reject(new Error('chromium exited early')))
})

const ws = new WebSocket(wsUrl)
await new Promise((resolve, reject) => {
  ws.onopen = resolve
  ws.onerror = reject
})
let id = 0
const pending = new Map<number, { resolve: (v: any) => void; reject: (e: Error) => void }>()
ws.onmessage = (event) => {
  const msg = JSON.parse(typeof event.data === 'string' ? event.data : new TextDecoder().decode(event.data as ArrayBuffer))
  const p = msg.id && pending.get(msg.id)
  if (!p) return
  pending.delete(msg.id)
  msg.error ? p.reject(new Error(JSON.stringify(msg.error))) : p.resolve(msg.result)
}
const send = (method: string, params: Record<string, unknown> = {}, sessionId?: string) =>
  new Promise<any>((resolve, reject) => {
    const mid = ++id
    pending.set(mid, { resolve, reject })
    ws.send(JSON.stringify({ id: mid, method, params, ...(sessionId ? { sessionId } : {}) }))
  })
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
await send('Page.enable', {}, sessionId)
await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false }, sessionId)

mkdirSync(outDir, { recursive: true })
for (const stale of readdirSync(outDir).filter((name) => name.endsWith('.jpg'))) rmSync(`${outDir}/${stale}`, { force: true })

let bytes = 0
for (const post of [...POSTS].sort((a, b) => a.slug.localeCompare(b.slug))) {
  const url = `data:text/html;base64,${Buffer.from(card(post), 'utf8').toString('base64')}`
  await send('Page.navigate', { url }, sessionId)
  await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => true)', awaitPromise: true }, sessionId)
  await sleep(120)
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 74, clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } }, sessionId)
  const file = `${outDir}/${post.slug}.jpg`
  const buffer = Buffer.from(shot.data, 'base64')
  writeFileSync(file, buffer)
  bytes += buffer.length
  console.log(`${String(buffer.length).padStart(6)}  ${post.slug}.jpg`)
}

ws.close()
chrome.kill('SIGKILL')
await sleep(150)
try {
  rmSync(profile, { recursive: true, force: true })
} catch {}

console.log(`\n${POSTS.length} cards, ${(bytes / 1024).toFixed(1)} KiB total, in public/share/`)
