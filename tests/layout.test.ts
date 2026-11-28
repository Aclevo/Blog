/*
  Static guards for the layout and theme contracts.

  The geometry itself is checked in a browser (`bun run audit:layout`), but the
  invariants that caused the two-width drift are visible in the source, so they
  are cheap to assert here on every `bun test`:

  - one measure (`.content-shell`) and one inner gutter for every full-width row
  - no `clamp()` measure and no `background-attachment: fixed`
  - the article keeps its 720px prose cap and only adds columns at 3xl
  - the theme has two real palettes, not two copies of the dark one
*/
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
// Comments mention the old values ("written as min/max instead of clamp(...)"),
// so assertions run against rules only.
const css = read('src/styles.css').replace(/\/\*[\s\S]*?\*\//g, '')
const article = read('src/pages/Article.tsx')

describe('the shared shell', () => {
  test('is one measure, written as min/max so it cannot overflow', () => {
    const shell = css.slice(css.indexOf('.content-shell {'))
    expect(shell).toContain('width: min(100%, max(72rem, 70vw))')
    expect(css).not.toContain('clamp(')
  })

  test('owns the gutter, at the 16 / 24 / 32px steps', () => {
    expect(css).toMatch(/\.content-shell \{[\s\S]*?padding-inline: 1rem;/)
    expect(css).toMatch(/@media \(min-width: 40rem\) \{\s*\.content-shell \{\s*padding-inline: 1\.5rem;/)
    expect(css).toMatch(/@media \(min-width: 64rem\) \{\s*\.content-shell \{\s*padding-inline: 2rem;/)
  })

  test('is used by the nav, footer and player bar', () => {
    expect(read('src/components/Nav.tsx')).toContain('<header className="content-shell')
    expect(read('src/components/Footer.tsx')).toContain('<footer className="content-shell')
    expect(read('src/components/Podcast.tsx')).toContain('className="content-shell flex h-[76px]')
  })

  test('does not use a fixed background (repaints every scroll frame, broken on iOS)', () => {
    expect(css).not.toMatch(/background-attachment:\s*fixed/)
    expect(css).toMatch(/body::before \{[^}]*position: fixed/)
  })
})

describe('the article', () => {
  test('keeps prose at 720px and adds the rail column only at 3xl', () => {
    expect(article).toContain('max-w-[720px]')
    expect(article).toContain('3xl:grid-cols-[64px_minmax(0,1fr)_240px]')
    expect(article).not.toMatch(/2xl:grid-cols-\[64px/)
  })

  test('uses the panel gutter, not per-block padding', () => {
    expect(article).toContain('panel-gutter')
    expect(article).not.toContain('px-5 pt-9 pb-2 text-center sm:px-10')
  })

  test('the inline share row never turns into a column', () => {
    // The bug was `xl:flex-col` on the inner row, which stacked it at 1280.
    expect(article).not.toContain('xl:flex-col')
    expect(article).toMatch(/vertical && 'sticky top-28 flex-col'/)
  })
})

describe('the theme', () => {
  const light = css.match(/:root \{([\s\S]*?)\n\}/)?.[1] ?? ''
  const dark = css.match(/\[data-theme='dark'\] \{([\s\S]*?)\n\}/)?.[1] ?? ''

  test('has two distinct palettes', () => {
    expect(light).toContain('color-scheme: light')
    expect(dark).toContain('color-scheme: dark')
    const ink = (block: string) => block.match(/--ink: (#[0-9a-f]{6})/)?.[1]
    expect(ink(light)).toBeDefined()
    expect(ink(light)).not.toBe(ink(dark))
  })

  test('keeps a dark scope for surfaces that stay dark in both themes', () => {
    expect(css).toContain('.on-dark {')
    expect(read('src/components/Podcast.tsx')).toContain('on-dark fixed inset-x-0 bottom-0')
  })
})
