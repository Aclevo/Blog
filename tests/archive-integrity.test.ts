/*
  A content guard for the damage classes the archive repairs fixed by hand.
  It does not rewrite anything: it reports the file, line and matched fragment,
  so a future import or edit fails loudly instead of quietly serving a broken
  sentence. `much much` is deliberately not a doubled-word failure; it is the
  author's voice and is recorded in ARCHIVE.md.
*/
import { describe, expect, test } from 'bun:test'
import { readFileSync, readdirSync } from 'node:fs'

const directory = new URL('../content/posts/', import.meta.url)
const files = readdirSync(directory)
  .filter((file) => file.endsWith('.md'))
  .sort()

type Check = { label: string; pattern: RegExp }

const checks: Check[] = [
  { label: 'bold marker glued to a word', pattern: /[A-Za-z0-9]\*\*[A-Za-z]/g },
  { label: 'bold punctuation glued to a word', pattern: /\*\*[A-Za-z]+[.,;:!?][A-Za-z]/g },
  { label: 'link glued to the preceding word', pattern: /[A-Za-z0-9]\[[^\]]+\]\(/g },
  { label: 'link glued to the following word', pattern: /\]\([^)]*\)[A-Za-z]/g },
  { label: 'doubled connector word', pattern: /\b(the|and|of|to|that|is|in|on|at|with)\s+\1\b/gi },
  { label: 'known converter brand fragment', pattern: /Cob:webAclevo|CobwebAclevo|th\[e GNU/gi },
  { label: 'known archive typo', pattern: /SmashingMagzine|Soalternative|Wordpressme|VPN's are|profesionally|dummed down/gi },
  { label: 'known dropped-word artifact', pattern: /feedback form our fans|leaving there|it's President|nearing it's|it may co-hosted|Consumers should this|features that Game Maker for free|a MMORPG/gi },
]

const lineOf = (text: string, index: number) => text.slice(0, index).split('\n').length

describe('archive integrity guard', () => {
  test('no post carries a known import-damage pattern', () => {
    const violations: string[] = []

    for (const file of files) {
      const text = readFileSync(new URL(file, directory), 'utf8')
      for (const check of checks) {
        check.pattern.lastIndex = 0
        for (const match of text.matchAll(check.pattern)) {
          const line = lineOf(text, match.index ?? 0)
          violations.push(`${file}:${line}: ${check.label}: ${match[0]}`)
        }
      }
    }

    expect(violations, violations.join('\n')).toEqual([])
  })

  test('the guard scans the whole archive, not an empty directory', () => {
    expect(files.length).toBe(25)
    expect(files.every((file) => file.endsWith('.md'))).toBe(true)
  })
})
