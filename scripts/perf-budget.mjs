/*
  A performance budget with real numbers (R11).

    node scripts/perf-budget.mjs        # needs the built site on AUDIT_ORIGIN

  Lighthouse is not a dependency of this project, so this measures the same
  three reader-facing signals directly over the Chrome DevTools Protocol,
  against the built client on a phone viewport (390×844, DPR 2):

    LCP   largest contentful paint      ≤ 2500 ms
    CLS   cumulative layout shift       ≤ 0.10
    bytes transferred for the route     ≤ 1.5 MiB

  The byte count is the navigation plus every resource the page fetched, so a
  new image ladder or an accidental dependency shows up as a number rather than
  as a reader waiting. Timings are local (no network latency), which is why the
  byte budget is the meaningful half and LCP is a regression tripwire.

  `bun run verify` starts `vite preview` and runs this between the build and the
  rendered audits; `AUDIT_ORIGIN` points it elsewhere when run alone.
*/
import { spawn } from 'node:child_process'
import { readdirSync, rmSync } from 'node:fs'

const origin = process.env.AUDIT_ORIGIN ?? 'http://127.0.0.1:5186'
const firstPost = readdirSync(new URL('../content/posts/', import.meta.url))
  .filter((f) => f.endsWith('.md'))
  .sort()[0]
const article = `/blog/${firstPost?.replace(/\.md$/, '') ?? ''}`
const routes = ['/', article]

const BUDGET = { lcp: 2500, cls: 0.1, bytes: 1.5 * 1024 * 1024 }
const profile = `/tmp/aclevo-perf-${Date.now()}`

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
const pending = new Map()
ws.onmessage = (event) => {
  const msg = JSON.parse(typeof event.data === 'string' ? event.data : new TextDecoder().decode(event.data))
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
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
await send('Page.enable', {}, sessionId)
await send('Network.enable', {}, sessionId)
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, sessionId)

// Installed before every navigation, so the observers see the first paint.
await send(
  'Page.addScriptToEvaluateOnNewDocument',
  {
    source: `window.__perf = { lcp: 0, cls: 0 };
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) window.__perf.lcp = Math.max(window.__perf.lcp, entry.startTime);
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__perf.cls += entry.value;
      }).observe({ type: 'layout-shift', buffered: true });`,
  },
  sessionId,
)

const measure = `(() => {
  const nav = performance.getEntriesByType('navigation')[0];
  const resources = performance.getEntriesByType('resource');
  const bytes = (nav ? nav.transferSize : 0) + resources.reduce((sum, r) => sum + (r.transferSize || 0), 0);
  const fcp = performance.getEntriesByName('first-contentful-paint')[0];
  return {
    lcp: Math.round(window.__perf.lcp),
    cls: Number(window.__perf.cls.toFixed(3)),
    bytes,
    requests: resources.length + 1,
    fcp: fcp ? Math.round(fcp.startTime) : 0,
  };
})()`

const rows = []
let failures = 0
for (const route of routes) {
  // Each route is a cold visit, so the second one is not measured with the
  // first one's JS, CSS and fonts already in the browser cache.
  await send('Network.clearBrowserCache', {}, sessionId)
  await send('Page.navigate', { url: origin + route }, sessionId)
  // Wait for load, then long enough for LCP to settle and late shifts to land.
  await sleep(3200)
  const res = await send('Runtime.evaluate', { expression: measure, returnByValue: true }, sessionId)
  if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description ?? 'page threw')
  const row = { route, ...res.result.value }
  const over = []
  if (row.lcp > BUDGET.lcp) over.push(`LCP ${row.lcp}ms > ${BUDGET.lcp}ms`)
  if (row.cls > BUDGET.cls) over.push(`CLS ${row.cls} > ${BUDGET.cls}`)
  if (row.bytes > BUDGET.bytes) over.push(`${(row.bytes / 1024).toFixed(0)} KiB > ${(BUDGET.bytes / 1024).toFixed(0)} KiB`)
  row.over = over
  if (over.length) failures++
  rows.push(row)
}

ws.close()
chrome.kill('SIGKILL')
await sleep(150)
try {
  rmSync(profile, { recursive: true, force: true })
} catch {}

for (const row of rows) {
  console.log(
    `perf: ${row.route.padEnd(44)} LCP ${String(row.lcp).padStart(4)}ms  CLS ${String(row.cls).padEnd(5)}  ${(row.bytes / 1024).toFixed(0).padStart(4)} KiB  ${row.requests} requests`,
  )
  for (const problem of row.over) console.log(`  FAIL ${problem}`)
}
console.log(
  `perf: budget LCP ≤ ${BUDGET.lcp}ms, CLS ≤ ${BUDGET.cls}, transfer ≤ ${(BUDGET.bytes / 1024).toFixed(0)} KiB at 390×844 DPR 2`,
)

if (failures) {
  console.error(`\nperf: ${failures} of ${rows.length} routes are over budget`)
  process.exit(1)
}
