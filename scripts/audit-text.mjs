// Text contrast audit, measured from the rendered DOM.
//
//   bun run dev -- --host 127.0.0.1     # in another terminal
//   bun run audit:text                  # both themes, all default pages
//
// `scripts/contrast.mjs` checks the token pairs arithmetically. This checks
// what the components actually do with them: it walks every element that
// renders text, composites its effective background (translucent panels over
// the canvas, ancestor by ancestor) and flags anything under 4.5:1 that is not
// large text. That is what catches a leftover `text-white` on a light panel.
import { spawn } from 'node:child_process'
import { readdirSync, rmSync } from 'node:fs'

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'))
// The article URL comes from the content directory, so replacing the posts
// does not leave this audit pointing at a slug that no longer exists.
const firstPost = readdirSync(new URL('../content/posts/', import.meta.url))
  .filter((f) => f.endsWith('.md'))
  .sort()[0]
const paths = args.length ? args : ['/', `/blog/${firstPost?.replace(/\.md$/, '') ?? ''}`, '/styleguide', '/newsletters']
const origin = process.env.AUDIT_ORIGIN ?? 'http://127.0.0.1:5186'
const themes = ['light', 'dark']
const profile = `/tmp/aclevo-text-${Date.now()}`

/** Runs in the page. Kept as a function so it is not a template-literal string. */
function pageAudit() {
  // Tailwind v4 emits opacity modifiers as color-mix(in oklab, <colour> N%,
  // transparent), and computed colours come back in either `rgb(a, b, c)` or
  // `rgb(a b c / d)` form. Handle both, then fall back to canvas painting.
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const toRGBA = (input) => {
    const value = String(input).trim()
    const mix = value.match(/color-mix\([^,]+,\s*(rgba?\([^)]+\)|#[0-9a-f]{3,8})\s+([\d.]+)%/)
    if (mix) {
      const base = toRGBA(mix[1])
      return [base[0], base[1], base[2], Number(mix[2]) / 100]
    }
    const fn = value.match(/rgba?\(([^)]+)\)/)
    if (fn) {
      const parts = fn[1].replace(/\//g, ' ').split(/[\s,]+/).filter(Boolean).map(Number)
      if (parts.length >= 3) return [parts[0], parts[1], parts[2], parts[3] ?? 1]
    }
    const hex = value.match(/^#([0-9a-f]{3,8})$/i)
    if (hex) {
      const raw = hex[1]
      const step = raw.length <= 4 ? 1 : 2
      const bytes = []
      for (let i = 0; i < raw.length; i += step) bytes.push(parseInt(step === 1 ? raw[i] + raw[i] : raw.slice(i, i + 2), 16))
      return [bytes[0], bytes[1], bytes[2], bytes.length > 3 ? bytes[3] / 255 : 1]
    }
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = '#000'
    ctx.fillStyle = value
    ctx.fillRect(0, 0, 1, 1)
    const d = ctx.getImageData(0, 0, 1, 1).data
    return [d[0], d[1], d[2], d[3] / 255]
  }
  const over = (top, bottom) => {
    const a = top[3]
    return [0, 1, 2].map((i) => Math.round(top[i] * a + bottom[i] * (1 - a)))
  }
  const chan = (c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  const lum = (c) => 0.2126 * chan(c[0]) + 0.7152 * chan(c[1]) + 0.0722 * chan(c[2])
  const ratio = (f, b) => {
    const [x, y] = [lum(f), lum(b)].sort((p, q) => q - p)
    return (x + 0.05) / (y + 0.05)
  }

  const baseCanvas = toRGBA(getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#eef3ff')

  /** Composite every ancestor background; report gradient subtrees separately. */
  const behind = (el) => {
    const stack = []
    let gradient = false
    let unknown = false
    for (let n = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n)
      if (cs.backgroundImage && cs.backgroundImage !== 'none') gradient = true
      const raw = cs.backgroundColor
      const bg = toRGBA(raw)
      // A painted-but-unparsed colour returns alpha 0. Compositing that would
      // silently show the ancestor's colour, so report it as unmeasured.
      if (bg[3] === 0 && raw !== 'rgba(0, 0, 0, 0)' && raw !== 'transparent') unknown = true
      if (bg[3] > 0) stack.push(bg)
    }
    let base = baseCanvas
    for (const bg of stack.reverse()) base = over(bg, base)
    return { base, gradient, unknown }
  }

  const out = []
  let unmeasured = 0
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg')) continue
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1)
    if (!own) continue
    const cs = getComputedStyle(el)
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) < 0.5) continue
    const r = el.getBoundingClientRect()
    if (r.width < 2 || r.height < 2) continue
    const size = parseFloat(cs.fontSize)
    const bold = Number(cs.fontWeight) >= 700
    const large = size >= 24 || (bold && size >= 18.66)
    const { base: bg, gradient, unknown } = behind(el)
    if (gradient || unknown) {
      unmeasured++
      continue
    }
    const raw = toRGBA(cs.color)
    const fg = raw[3] < 1 ? over(raw, bg) : raw
    const cr = ratio(fg, bg)
    if (cr < (large ? 3 : 4.5)) {
      out.push({
        text: (el.textContent || '').trim().slice(0, 40),
        cls: String(el.className).slice(0, 70),
        size: Math.round(size),
        ratio: Number(cr.toFixed(2)),
        color: cs.color,
        bg: `rgb(${bg.join(' ')})`,
      })
    }
  }
  out.sort((a, b) => a.ratio - b.ratio)
  return { theme: document.documentElement.dataset.theme, count: out.length, unmeasured, worst: out.slice(0, 8) }
}

const chrome = spawn(
  process.env.CHROME_PATH ?? 'chromium',
  ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'],
  { stdio: ['ignore', 'ignore', 'pipe'] },
)
const wsUrl = await new Promise((resolve, reject) => {
  let buf = ''
  const timer = setTimeout(() => reject(new Error('no devtools endpoint')), 15000)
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

const expression = `(${pageAudit.toString()})()`

let failures = 0
for (const theme of themes) {
  for (const path of paths) {
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false }, sessionId)
    await send('Page.navigate', { url: origin + path }, sessionId)
    await sleep(1600)
    // No stored choice plus an emulated OS preference is the path index.html
    // reads before first paint, so this is what a reader actually gets.
    await send('Runtime.evaluate', { expression: `localStorage.removeItem('aclevo-blog:theme')` }, sessionId)
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }] }, sessionId)
    await send('Page.navigate', { url: origin + path }, sessionId)
    await sleep(2600)
    const res = await send('Runtime.evaluate', { expression, returnByValue: true }, sessionId)
    if (!res.result.value) {
      failures++
      console.log(`FAIL probe threw for ${theme} ${path}`)
      continue
    }
    const v = res.result.value
    console.log(`${String(v.theme).padEnd(5)} ${path.padEnd(34)} low-contrast: ${v.count}  (gradient-backed, not measured: ${v.unmeasured})`)
    if (v.theme !== theme) {
      failures++
      console.log(`      FAIL theme is ${v.theme}, expected ${theme}`)
    }
    for (const w of v.worst) console.log(`      ${w.ratio}:1  ${w.size}px  ${w.color} on ${w.bg}  "${w.text}"  ${w.cls}`)
    failures += v.count
  }
}
ws.close()
chrome.kill('SIGKILL')
await sleep(200)
try {
  rmSync(profile, { recursive: true, force: true })
} catch {}
console.log(failures ? `\n${failures} text node(s) below the contrast floor` : '\nall rendered text clears the contrast floor, both themes')
process.exit(failures ? 1 : 0)
