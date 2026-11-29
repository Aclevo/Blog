/*
  The client bundle budget, checked before the expensive part of the gate runs.

    bun run budget        # or: node scripts/budget.mjs

  `deploy.json` uploads `dist/client` as the site's assets, and the Freebuff
  Sites plan rejects a deployment whose assets total more than 10 MiB. That used
  to surface as a `sites_deploy` error after a full build; this script measures
  the same files the same way the uploader does (the sum of regular file sizes
  under the assets directory) and fails inside `verify` instead, naming the
  overage.

  There is exactly one cap — CAP_BYTES below, labelled with the plan it belongs
  to. It is not read from `deploy.json`, because the manifest names an asset
  directory, not a size limit. Changing plans means changing this constant and
  the "Upload budget" paragraph in README.md.
*/
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

/** Freebuff Sites deploy plan: 10 MiB of client assets per deployment. */
const CAP_BYTES = 10 * 1024 * 1024
const CAP_LABEL = '10 MiB Freebuff Sites'

const root = new URL('../', import.meta.url).pathname
const dir = join(root, 'dist/client')

if (!existsSync(dir)) {
  console.error(`budget: no build at ${relative(root, dir)} — run \`bun run build\` first.`)
  process.exit(1)
}

/** Every regular file under the assets directory, which is what gets uploaded. */
function files(current) {
  const found = []
  for (const entry of readdirSync(current, { withFileTypes: true })) {
    const path = join(current, entry.name)
    if (entry.isDirectory()) found.push(...files(path))
    else if (entry.isFile()) found.push(path)
  }
  return found
}

const assets = files(dir)
const used = assets.reduce((sum, path) => sum + statSync(path).size, 0)
const left = CAP_BYTES - used
const pct = ((used / CAP_BYTES) * 100).toFixed(1)
const bytes = (n) => n.toLocaleString('en-US')
const kib = (n) => (n / 1024).toFixed(1)

const TRIM = [
  'image ladders — fewer widths or lower quality in scripts/images.mjs, then `bun run images`',
  'cover sizes — drop a width or the 1200px JPEG fallback where no social card needs it',
  'per-post share cards — 25 JPEGs, about 1 MB; lower quality in scripts/share-cards.ts and re-run bun run cards',
  'self-hosted fonts in public/fonts — three families, subset or drop one',
  'a new dependency that lands in the client bundle',
]

if (left < 0) {
  console.error(`budget: dist/client is over the ${CAP_LABEL} cap by ${bytes(-left)} bytes (${kib(-left)} KiB).`)
  console.error(`budget: ${bytes(used)} of ${bytes(CAP_BYTES)} bytes used (${pct}% of cap), ${assets.length} files.`)
  console.error('budget: `sites_deploy` enforces the same limit, so this bundle would be rejected after a full build.')
  console.error('budget: shortest fixes, in order:')
  for (const fix of TRIM) console.error(`  - ${fix}`)
  process.exit(1)
}

console.log(`budget: dist/client ${bytes(used)} of ${bytes(CAP_BYTES)} bytes used (${kib(used)} KiB of ${kib(CAP_BYTES)}), ${pct}% of the ${CAP_LABEL} cap`)
console.log(`budget: ${bytes(left)} bytes (${kib(left)} KiB) remaining across ${assets.length} files`)
console.log('budget: trim levers if that shrinks:')
for (const lever of TRIM) console.log(`  - ${lever}`)
