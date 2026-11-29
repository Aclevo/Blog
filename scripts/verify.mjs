/*
  One command for every check this project has.

    bun run verify            # everything, including the two browser audits
    SKIP_AUDITS=1 bun run verify   # no Chromium needed

  Steps, in order: the Markdown -> module build, typecheck, tests, the token
  contrast check, the production build, the client bundle budget against the
  Sites upload cap, then the rendered-text, accessibility and geometry audits
  against `vite preview` (the built client, not a dev server). Exits
  non-zero on the first failure and always stops the preview server.

  The audits drive headless Chromium; set CHROME_PATH when it is not on PATH
  (CI installs it through Playwright and points the variable at that binary).
*/
import { spawn, spawnSync } from 'node:child_process'

const root = new URL('../', import.meta.url).pathname
const port = process.env.AUDIT_PORT ?? '4321'
const origin = process.env.AUDIT_ORIGIN ?? `http://127.0.0.1:${port}`
const skipAudits = process.env.SKIP_AUDITS === '1'

const results = []
const startedAt = Date.now()

/** Run one check to completion, inheriting its output; throw on a non-zero exit. */
function step(name, command, args, env = process.env) {
  const started = Date.now()
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', env })
  const ok = result.status === 0
  results.push({ name, ok, ms: Date.now() - started })
  if (ok) return
  const how = result.signal ?? `exit ${result.status ?? '?'}`
  throw new Error(`${name} failed (${how})`)
}

/** The preview server is ready when it answers over HTTP, not when it prints a banner. */
async function waitFor(url, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error(`preview never answered at ${url}`)
}

let server = null

try {
  step('content', 'bun', ['scripts/build-content.ts'])
  step('typecheck', 'bunx', ['tsc', '--noEmit'])
  step('tests', 'bun', ['test', 'tests'])
  step('contrast', 'node', ['scripts/contrast.mjs'])
  step('build', 'bunx', ['vite', 'build'])
  step('postbuild', 'node', ['scripts/postbuild.mjs'])
  // Fail on an over-size bundle here, before the two-minute Chromium audits and
  // long before `sites_deploy` would reject the upload.
  step('budget', 'node', ['scripts/budget.mjs'])

  if (skipAudits) {
    console.log('\nSKIP_AUDITS=1: skipping the three Chromium audits.')
  } else {
    server = spawn('bunx', ['vite', 'preview', '--host', '127.0.0.1', '--port', port, '--strictPort'], {
      cwd: root,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: process.env,
    })
    let serverLog = ''
    server.stdout.on('data', (d) => (serverLog += d.toString()))
    server.stderr.on('data', (d) => (serverLog += d.toString()))
    // If the port is taken or the build is missing, fail on the error, not the timeout.
    const died = new Promise((_, reject) => server.once('exit', (code) => reject(new Error(`preview exited early (${code})\n${serverLog}`))))
    await Promise.race([waitFor(`${origin}/`), died])

    const auditEnv = { ...process.env, AUDIT_ORIGIN: origin }
    step('perf', 'node', ['scripts/perf-budget.mjs'], auditEnv)
    step('audit:text', 'node', ['scripts/audit-text.mjs'], auditEnv)
    // Before the slowest audit, so an accessibility regression reports early.
    step('audit:a11y', 'node', ['scripts/audit-a11y.mjs'], auditEnv)
    step('audit:layout', 'node', ['scripts/audit-layout.mjs'], auditEnv)
  }
} catch (error) {
  console.error(`\nverify: ${error.message}`)
  process.exitCode = 1
} finally {
  if (server && !server.killed) {
    server.kill('SIGTERM')
    await new Promise((resolve) => {
      server.once('exit', resolve)
      setTimeout(resolve, 3000)
    })
  }
}

const seconds = ((Date.now() - startedAt) / 1000).toFixed(1)
console.log('')
for (const r of results) console.log(`${r.ok ? 'pass' : 'FAIL'}  ${r.name.padEnd(10)} ${(r.ms / 1000).toFixed(1)}s`)
if (process.exitCode) {
  console.log(`\nverify: failed after ${results.length} check${results.length === 1 ? '' : 's'} (${seconds}s)`)
} else {
  console.log(`\nverify: ${results.length} checks passed in ${seconds}s`)
}
