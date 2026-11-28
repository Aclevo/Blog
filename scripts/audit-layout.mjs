// Geometry audit for the shared shell.
//
//   bun run dev -- --host 127.0.0.1     # in another terminal
//   bun run audit:layout                # or: node scripts/audit-layout.mjs / /saved
//
// Drives headless Chromium over CDP and, at every width, checks the contract
// this redesign exists to keep:
//
//   - the nav bar, the page column and the footer glass share one left/right
//     edge (barToGlass / footToGlass must be 0/0)
//   - the document never scrolls horizontally
//   - the article prose column is 720px from 1168px up (no step at 1536)
//
// Exits non-zero on the first broken invariant, so it can gate a release.
import { spawn } from 'node:child_process'
import { readdirSync, rmSync } from 'node:fs'

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const origin = process.env.AUDIT_ORIGIN ?? 'http://127.0.0.1:5186'
// Derived from the content directory, so replacing the posts cannot leave the
// audit measuring a 404 page.
const firstPost = readdirSync(new URL('../content/posts/', import.meta.url))
  .filter((f) => f.endsWith('.md'))
  .sort()[0]
const paths = args.length ? args : ['/', `/blog/${firstPost?.replace(/\.md$/, '') ?? ''}`, '/topics/marketing', '/resources']
const widths = [320, 375, 768, 1024, 1168, 1280, 1536, 1792, 1920]

const profile = `/tmp/aclevo-audit-${Date.now()}`
const chrome = spawn(
  process.env.CHROME_PATH ?? 'chromium',
  ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'],
  { stdio: ['ignore', 'ignore', 'pipe'] },
)

const wsUrl = await new Promise((resolve, reject) => {
  let buf = ''
  const timer = setTimeout(() => reject(new Error('devtools endpoint never appeared')), 15000)
  chrome.stderr.on('data', (d) => {
    buf += d.toString()
    const m = buf.match(/DevTools listening on (ws:\/\/\S+)/)
    if (m) {
      clearTimeout(timer)
      resolve(m[1])
    }
  })
  chrome.on('exit', () => reject(new Error('chromium exited early')))
})

const ws = new WebSocket(wsUrl)
await new Promise((r, j) => {
  ws.onopen = r
  ws.onerror = j
})
let id = 0
const pending = new Map()
ws.onmessage = (ev) => {
  const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : new TextDecoder().decode(ev.data))
  const p = msg.id && pending.get(msg.id)
  if (!p) return
  pending.delete(msg.id)
  msg.error ? p.reject(new Error(JSON.stringify(msg.error))) : p.resolve(msg.result)
}
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const mid = ++id
    pending.set(mid, { resolve, reject })
    ws.send(JSON.stringify({ id: mid, method, params, ...(sessionId ? { sessionId } : {}) }))
  })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
await send('Page.enable', {}, sessionId)

const probe = `JSON.stringify((() => {
  const R = (el) => el ? { x: Math.round(el.getBoundingClientRect().left), w: Math.round(el.getBoundingClientRect().width), r: Math.round(el.getBoundingClientRect().right) } : null
  const bar = document.querySelector('header > div')
  const shellEl = document.querySelector('main > .content-shell')
  // The shell owns the gutter, so the inner rows align to its content box.
  const pad = shellEl ? getComputedStyle(shellEl) : null
  const shell = shellEl
    ? { x: Math.round(shellEl.getBoundingClientRect().left + parseFloat(pad.paddingLeft)), r: Math.round(shellEl.getBoundingClientRect().right - parseFloat(pad.paddingRight)) }
    : null
  const foot = document.querySelector('footer > div')
  const prose = [...document.querySelectorAll('div')].find((d) => typeof d.className === 'string' && d.className.includes('max-w-[720px]') && d.className.includes('min-w-0'))
  const D = (a, b) => (a && b ? { x: Math.round(a.x - b.x), r: Math.round(a.r - b.r) } : null)
  return {
    vw: innerWidth,
    theme: document.documentElement.dataset.theme,
    barToGlass: D(R(bar), shell),
    footToGlass: D(R(foot), shell),
    prose: prose?.getBoundingClientRect().width ? Math.round(prose.getBoundingClientRect().width) : null,
    navOverflow: bar ? bar.scrollWidth - bar.clientWidth : null,
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }
})())`

let failures = 0
const fail = (msg) => {
  failures++
  console.log('  FAIL ' + msg)
}

for (const path of paths) {
  console.log('=== ' + path)
  for (const w of widths) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId)
    await send('Page.navigate', { url: origin + path }, sessionId)
    await sleep(2200)
    const res = await send('Runtime.evaluate', { expression: probe, returnByValue: true }, sessionId)
    if (!res.result.value) {
      fail(`probe threw at ${w}px: ${res.exceptionDetails?.exception?.description ?? 'no value'}`)
      continue
    }
    const v = JSON.parse(res.result.value)
    console.log(`  ${String(w).padEnd(5)} theme=${v.theme} prose=${v.prose ?? '-'} bar→glass=${v.barToGlass ? `${v.barToGlass.x}/${v.barToGlass.r}` : '-'} foot→glass=${v.footToGlass ? `${v.footToGlass.x}/${v.footToGlass.r}` : '-'} overflowX=${v.overflowX}`)
    // A missing element must not read as a pass.
    if (!v.barToGlass) fail(`could not measure the nav bar at ${w}px`)
    else if (v.barToGlass.x !== 0 || v.barToGlass.r !== 0) fail(`nav and column edges differ at ${w}px`)
    if (!v.footToGlass) fail(`could not measure the footer at ${w}px`)
    else if (v.footToGlass.x !== 0 || v.footToGlass.r !== 0) fail(`footer and column edges differ at ${w}px`)
    if (v.overflowX !== 0) fail(`horizontal overflow of ${v.overflowX}px at ${w}px`)
    if (v.navOverflow > 0) fail(`nav bar content overflows by ${v.navOverflow}px at ${w}px`)
    if (path.includes('/blog/') && v.prose && w >= 1168 && v.prose !== 720) fail(`prose is ${v.prose}px at ${w}px, expected 720`)
  }
}

ws.close()
chrome.kill('SIGKILL')
await sleep(200)
try {
  rmSync(profile, { recursive: true, force: true })
} catch {}

console.log(failures ? `\n${failures} failure(s)` : '\nlayout contract holds')
process.exit(failures ? 1 : 0)
