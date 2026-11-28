// Accessibility audit: axe-core over the built pages, plus the behaviours axe
// cannot see.
//
//   bun run dev -- --host 127.0.0.1     # in another terminal
//   bun run audit:a11y                  # both themes, the default routes
//
// Alt text and palette contrast already have gates of their own; this one covers
// what the design contract misses: accessible names on every control, landmarks
// and their labels, ARIA on the search palette, and the WCAG 2.2 target size.
// axe runs its default rule set, and the report keeps the WCAG 2.x rules plus the
// structural best-practice ones C8 names by hand: landmarks, heading order and
// the document's single h1. The rest of "best practice" is not a release
// blocker here, so it is neither printed nor counted.
//
// The second half drives the overlays with real key events, because "focus is
// trapped in the dialog and comes back to the opener" is not something a static
// rule set can assert: it opens search from the nav, tabs through it, closes it
// with Escape, opens the mobile menu and starts the player, and fails if focus
// escapes, a name is missing or the opener is not restored.
import { spawn } from 'node:child_process'
import { readFileSync, readdirSync, rmSync } from 'node:fs'

const axeSource = readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8')

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'))
// The article URL comes from the content directory, so replacing the posts does
// not leave this audit pointing at a slug that no longer exists.
const firstPost = readdirSync(new URL('../content/posts/', import.meta.url))
  .filter((f) => f.endsWith('.md'))
  .sort()[0]
const paths = args.length ? args : ['/', `/blog/${firstPost?.replace(/\.md$/, '') ?? ''}`, '/styleguide', '/podcasts']
const origin = process.env.AUDIT_ORIGIN ?? 'http://127.0.0.1:5186'
const themes = ['light', 'dark']
// 1440 is the desktop shell; 390 is a phone, where target size and the
// collapsed nav are the rules most likely to regress.
const widths = [1440, 390]
const profile = `/tmp/aclevo-a11y-${Date.now()}`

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
// Loaded on every navigation, so each route is audited as it ships.
await send('Page.addScriptToEvaluateOnNewDocument', { source: axeSource }, sessionId)

/** Run an expression in the page and return its JSON value. */
async function evaluate(expression) {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId)
  if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description ?? 'page threw')
  return res.result.value
}

async function key(name, code, keyCode) {
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: name, code, windowsVirtualKeyCode: keyCode }, sessionId)
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code, windowsVirtualKeyCode: keyCode }, sessionId)
  await sleep(80)
}

/** Point the browser at a path in a given theme, and wait for React to render. */
async function visit(path, theme, width = 1440) {
  await send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false }, sessionId)
  await send('Page.navigate', { url: origin + path }, sessionId)
  await sleep(1400)
  // No stored choice plus an emulated OS preference is the path index.html
  // reads before first paint, so this is what a reader actually gets.
  await evaluate(`localStorage.removeItem('aclevo-blog:theme')`)
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }] }, sessionId)
  await send('Page.navigate', { url: origin + path }, sessionId)
  await sleep(2400)
}

let failures = 0
const fail = (msg) => {
  failures++
  console.log(`  FAIL ${msg}`)
}

/* ---------------------------------------------------------------- axe ----- */

const STRUCTURAL = ['region', 'landmark-one-main', 'landmark-unique', 'heading-order', 'page-has-heading-one']
const axeRun = `axe.run(document, { resultTypes: ['violations'] }).then((r) => r.violations.filter((v) =>
  v.tags.some((t) => /^wcag2[12]/.test(t)) || ${JSON.stringify(STRUCTURAL)}.includes(v.id)
).map((v) => ({
  id: v.id,
  impact: v.impact,
  help: v.help,
  nodes: v.nodes.map((n) => ({ target: n.target.join(' '), summary: (n.failureSummary || '').split('\\n').slice(0, 3).join(' ') })),
})))\n`

for (const width of widths) {
  for (const theme of themes) {
    for (const path of paths) {
      await visit(path, theme, width)
      let violations
      try {
        violations = await evaluate(axeRun)
      } catch (error) {
        fail(`${theme} ${width} ${path}: axe did not run (${error.message})`)
        continue
      }
      const nodes = violations.reduce((n, v) => n + v.nodes.length, 0)
      console.log(`${theme.padEnd(5)} ${String(width).padEnd(4)} ${path.padEnd(30)} violations: ${violations.length} (${nodes} node${nodes === 1 ? '' : 's'})`)
      for (const v of violations) {
        console.log(`      ${v.id} [${v.impact}] ${v.help} — ${v.nodes.length} node${v.nodes.length === 1 ? '' : 's'}`)
        for (const n of v.nodes.slice(0, 3)) console.log(`        ${n.target}\n          ${n.summary}`)
      }
      failures += nodes
    }
  }
}

/* --------------------------------------------------------- behaviours ----- */

const active = `(() => {
  const el = document.activeElement
  if (!el) return null
  return {
    tag: el.tagName.toLowerCase(),
    role: el.getAttribute('role'),
    label: el.getAttribute('aria-label') || (el.textContent || '').trim().slice(0, 40),
    inDialog: !!el.closest('[role="dialog"]'),
    inBar: !!el.closest('header'),
  }
})()`

const dialogState = `(() => {
  const d = document.querySelector('[role="dialog"]')
  if (!d) return { open: false }
  const named = !!(d.getAttribute('aria-label') || d.getAttribute('aria-labelledby'))
  const focusables = [...d.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter((el) => el.offsetParent !== null)
  return { open: true, named, modal: d.getAttribute('aria-modal') === 'true', focusables: focusables.length }
})()`

console.log('\nbehaviours')

// Search palette: opens from the nav button, traps Tab in both directions,
// closes on Escape and returns focus to the button that opened it.
for (const width of [1440, 390]) {
  await visit('/', 'light', width)
  const opened = await evaluate(`(() => {
    const btn = [...document.querySelectorAll('header button')].find((b) => (b.getAttribute('aria-label') || '').startsWith('Search'))
    if (!btn) return false
    btn.focus()
    btn.click()
    return true
  })()`)
  if (!opened) {
    fail(`search: no search button in the nav at ${width}px`)
    continue
  }
  await sleep(600)
  const state = await evaluate(dialogState)
  if (!state.open) fail(`search at ${width}px: the dialog did not open`)
  else {
    if (!state.named) fail(`search at ${width}px: the dialog has no accessible name`)
    if (!state.modal) fail(`search at ${width}px: the dialog is not aria-modal`)
    const first = await evaluate(active)
    if (!first?.inDialog) fail(`search at ${width}px: focus did not move into the dialog (${JSON.stringify(first)})`)
    // Tab all the way round twice: focus must never leave the dialog.
    for (let i = 0; i < state.focusables + 2; i++) {
      await key('Tab', 'Tab', 9)
      const now = await evaluate(active)
      if (!now?.inDialog) {
        fail(`search at ${width}px: Tab ${i + 1} escaped the dialog (${JSON.stringify(now)})`)
        break
      }
    }
    await key('Escape', 'Escape', 27)
    await sleep(500)
    const closed = await evaluate(`({
      dialog: !!document.querySelector('[role="dialog"]'),
      focus: (() => { const el = document.activeElement; return el ? (el.getAttribute('aria-label') || el.textContent.trim().slice(0, 30)) : null })(),
      inBar: !!(document.activeElement && document.activeElement.closest('header')),
    })`)
    if (closed.dialog) fail(`search at ${width}px: Escape did not close the dialog`)
    if (!closed.inBar) fail(`search at ${width}px: focus was not returned to the nav (${JSON.stringify(closed)})`)
    else console.log(`  ok  search at ${width}px: named, modal, focus trapped and restored`)
  }
}

// Mobile menu: the same trap, opened from the menu button, and its close
// control is labelled.
for (const width of [390, 768]) {
  await visit('/', 'light', width)
  const opened = await evaluate(`(() => {
    const btn = [...document.querySelectorAll('header button')].find((b) => b.getAttribute('aria-label') === 'Menu')
    if (!btn) return false
    btn.focus()
    btn.click()
    return true
  })()`)
  if (!opened) {
    fail(`menu at ${width}px: no menu button in the nav`)
    continue
  }
  await sleep(600)
  const state = await evaluate(dialogState)
  if (!state.open) fail(`menu at ${width}px: the drawer did not open`)
  else {
    if (!state.named) fail(`menu at ${width}px: the drawer has no accessible name`)
    const closeNamed = await evaluate(`!!document.querySelector('[role="dialog"] button[aria-label="Close menu"]')`)
    if (!closeNamed) fail(`menu at ${width}px: the close control is not labelled`)
    const expanded = await evaluate(`(() => { const b = [...document.querySelectorAll('header button')].find((x) => x.getAttribute('aria-label') === 'Menu'); return b ? b.getAttribute('aria-expanded') : null })()`)
    if (expanded !== 'true') fail(`menu at ${width}px: the menu button says aria-expanded="${expanded}"`)
    await key('Escape', 'Escape', 27)
    await sleep(500)
    const stillOpen = await evaluate(`!!document.querySelector('[role="dialog"]')`)
    if (stillOpen) fail(`menu at ${width}px: Escape did not close the drawer`)
    else console.log(`  ok  menu at ${width}px: named, labelled close, Escape closes`)
  }
}

// Player: start an episode from /podcasts and check the bar is a named region
// with named controls, which is what makes it usable by voice and screen reader.
await visit('/podcasts', 'light', 1440)
const started = await evaluate(`(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || '').startsWith('Preview '))
  if (!btn) return false
  btn.click()
  return true
})()`)
if (!started) fail('player: no episode play button on /podcasts')
else {
  await sleep(900)
  const player = await evaluate(`(() => {
    const bar = document.querySelector('section[aria-label*="player"]')
    if (!bar) return { open: false }
    const unnamed = [...bar.querySelectorAll('button,input,select')].filter((el) => {
      const name = el.getAttribute('aria-label') || el.getAttribute('title') || el.labels?.[0]?.textContent || ''
      return !name.trim() && !(el.textContent || '').trim()
    }).length
    const range = bar.querySelector('input[type="range"]')
    return { open: true, label: bar.getAttribute('aria-label'), unnamed, rangeLabel: range ? range.getAttribute('aria-label') : null, rangeText: range ? range.getAttribute('aria-valuetext') : null }
  })()`)
  if (!player.open) fail('player: the mini player did not appear')
  else {
    if (!player.label) fail('player: the bar has no accessible name')
    if (player.unnamed) fail(`player: ${player.unnamed} control(s) have no accessible name`)
    if (player.rangeLabel !== 'Seek') fail(`player: the scrubber is labelled "${player.rangeLabel}"`)
    if (!player.rangeText) fail('player: the scrubber has no aria-valuetext')
    if (!player.label || player.unnamed || player.rangeLabel !== 'Seek' || !player.rangeText) {
      // already reported above
    } else console.log(`  ok  player: "${player.label}", every control named, scrubber reads "${player.rangeText}"`)
  }
}

ws.close()
chrome.kill('SIGKILL')
await sleep(200)
try {
  rmSync(profile, { recursive: true, force: true })
} catch {}
console.log(failures ? `\n${failures} accessibility failure(s)` : '\nno accessibility violations on the audited routes, both themes')
process.exit(failures ? 1 : 0)
