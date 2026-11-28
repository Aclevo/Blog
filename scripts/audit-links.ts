/*
  The external-link audit for the archive, run on demand:

    bun run audit:links        # writes LINK-REPORT.md

  Internal links are gated by `bun run content` (B12); external ones are only
  ever checked here, because it needs the network and the Wayback Machine is
  slow and rate-limited. It is deliberately not part of `verify`.

  For every external URL in `content/posts/*.md` it records a status. For a
  URL wrapped in `web.archive.org`, it checks *both* the archived copy and the
  original it wraps: when the original still answers, the wrapper can be
  unwrapped to the live page; when it does not, the archived copy is the only
  working destination and stays. A wrapper whose original carries a second host
  inside its path (the old shortener concatenating two URLs) is flagged as
  malformed and needs a human to read the destination off the archived page.

  A status of 200/301/302 is "ok"; a 4xx/5xx, a timeout or a network error is
  "broken". Some dead pages still return 200 with a "removed" page (YouTube is
  the usual case) — this audit cannot see through that, and the report says so.
*/
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { externalLinksIn } from '../src/content/external-links'

const root = new URL('../', import.meta.url).pathname
const posts = join(root, 'content/posts')

type Status = string

async function probe(url: string): Promise<Status> {
  let last = ''
  for (const method of ['HEAD', 'GET'] as const) {
    try {
      const res = await fetch(url, {
        method,
        redirect: 'follow',
        signal: AbortSignal.timeout(15_000),
        headers: { 'user-agent': 'aclevo-blog-link-audit/1.0 (+https://aclevo.com)' },
      })
      // Some hosts answer HEAD with an error they would not give a GET.
      if (method === 'HEAD' && [403, 405, 501].includes(res.status)) continue
      return String(res.status)
    } catch (error) {
      const cause = (error as { cause?: { code?: string } }).cause?.code
      last = error instanceof Error ? cause ?? error.name : String(error)
    }
  }
  return last === 'TimeoutError' ? 'timeout' : `error (${last})`
}

/** Only a clean 2xx/3xx original can be swapped in for its archived copy. */
const alive = (status: Status) => /^2\d\d$/.test(status)

const ok = (status: Status) => /^(2|3)\d\d$/.test(status)

const files = readdirSync(posts)
  .filter((name) => name.endsWith('.md'))
  .sort()

interface Row {
  file: string
  post: string
  link: string
  original?: string
  malformed?: boolean
  linkStatus: Status
  originalStatus?: Status
}

const rows: Row[] = []
const queue: (() => Promise<void>)[] = []

for (const file of files) {
  for (const link of externalLinksIn(readFileSync(join(posts, file), 'utf8'))) {
    const row: Row = { file, post: file.replace(/\.md$/, ''), link: link.url, linkStatus: 'pending' }
    rows.push(row)
    queue.push(async () => {
      row.linkStatus = await probe(link.url)
      if (link.archived) {
        row.malformed = link.archived.malformed
        if (!link.archived.malformed) row.original = link.archived.original
      }
      if (row.original) row.originalStatus = await probe(row.original)
    })
  }
}

/** Four at a time: enough to finish, gentle enough not to be rate-limited. */
async function run() {
  const workers = Array.from({ length: 4 }, async () => {
    while (queue.length) await queue.shift()!()
  })
  await Promise.all(workers)
}
await run()

/*
  `--unwrap` applies the report's own verdict in the one case that needs no
  judgement: a clean wrapper whose original still answers 2xx. The archived copy
  stays for everything else, and malformed wrappers are never touched
  mechanically because the destination has to be read off the archived page.
*/
if (process.argv.includes('--unwrap')) {
  const rewrites = new Map<string, string>()
  let changed = 0
  for (const row of rows) {
    if (!row.original || row.malformed || !alive(row.originalStatus ?? '')) continue
    const text = rewrites.get(row.file) ?? readFileSync(join(posts, row.file), 'utf8')
    if (!text.includes(row.link)) continue
    rewrites.set(row.file, text.split(row.link).join(row.original))
    changed++
  }
  for (const [file, text] of rewrites) writeFileSync(join(posts, file), text)
  console.log(`audit:links: unwrapped ${changed} links in ${rewrites.size} posts`)
}

const wrapped = rows.filter((r) => r.original !== undefined || (r.link.includes('web.archive.org') && !r.original))
const malformed = rows.filter((r) => r.link.includes('web.archive.org') && r.original === undefined)
const direct = rows.filter((r) => !r.link.includes('web.archive.org'))
const unwrappable = wrapped.filter((r) => r.original && alive(r.originalStatus ?? ''))
const keepArchived = wrapped.filter((r) => r.original && !ok(r.originalStatus ?? ''))
const broken = rows.filter((r) => !ok(r.linkStatus))

const plainTable = (items: typeof rows) =>
  items.length
    ? [
        '| Post | Link | Status |',
        '| --- | --- | --- |',
        ...items.map((r) => `| \`${r.post}\` | <${r.link}> | ${r.linkStatus} |`),
      ].join('\n')
    : '_None._'

const wrapTable = (items: typeof rows) =>
  items.length
    ? [
        '| Post | Archived link | Archive | Original | Original | Verdict |',
        '| --- | --- | --- | --- | --- | --- |',
        ...items.map((r) => {
          const verdict = !r.original
            ? 'malformed wrapper — read the destination off the archived page'
            : alive(r.originalStatus ?? '')
              ? 'original answers: unwrap'
              : 'original is gone: keep the archived copy'
          return `| \`${r.post}\` | <${r.link}> | ${r.linkStatus} | ${r.original ? `<${r.original}>` : '_unreadable_'} | ${r.originalStatus ?? '—'} | ${verdict} |`
        }),
      ].join('\n')
    : '_None._'

const report = `# External-link report

Generated ${new Date().toISOString().slice(0, 10)} by \`bun run audit:links\`
(\`scripts/audit-links.ts\`). Not part of \`verify\`: it needs the network, and the
Wayback Machine is slow and rate-limited. Regenerate it rather than trusting a
stale copy.

- ${rows.length} external links across ${files.length} posts
- ${wrapped.length} of them are Wayback-wrapped (${unwrappable.length} wrap an original that still answers, ${keepArchived.length} wrap one that does not, ${malformed.length} malformed)
- ${broken.length} links did not answer

A note on the "ok" column: it is the HTTP status, so a page that returns 200
with a "this video is unavailable" body (the usual YouTube case) counts as ok.
Dead pages that answer 404/410, time out, or cannot be reached are the ones this
report can prove.

## Wayback-wrapped links

${wrapTable(wrapped)}

## Direct external links

${plainTable(direct)}

## Broken, by status

${broken.length ? plainTable(broken) : '_None: every link above answered._'}
`

writeFileSync(join(root, 'LINK-REPORT.md'), report)
console.log(`audit:links: ${rows.length} links, ${wrapped.length} wrapped, ${unwrappable.length} unwrappable, ${malformed.length} malformed, ${broken.length} broken -> LINK-REPORT.md`)
