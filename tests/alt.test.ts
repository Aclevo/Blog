/*
  Alt text is a content rule, not a default.

  `alt` used to fall back to `''`, so an image a screen reader cannot describe
  shipped through a parser that rejects everything else malformed. These tests
  pin the rejection at the parser (the same code `bun run content` runs over
  content/posts/*.md), and pin that the real corpus — covers and in-body figures
  alike — carries descriptions that flow into `POSTS` and from there into the
  rendered `<img alt>`.
*/
import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'

import { parseBody, parseCover, parsePost } from '../src/content/parse'
import { isPublished } from '../src/content/publish'
import { POSTS } from '../src/data'

const article = (cover: string) =>
  `---\ntitle: "A title"\ndek: "A dek"\ncategory: games\nsection: blog\ntags: []\nauthor: theoceanbreeze\ndate: 2026-01-01\ncover:\n${cover}\n---\n\nA paragraph of body text.\n`

const dir = new URL('../content/posts/', import.meta.url)
const files = readdirSync(dir).filter((f) => f.endsWith('.md'))

describe('alt text rule', () => {
  test('a cover with no alt is rejected, and the error names the file', () => {
    expect(() => parsePost('broken', article('  photo: office'))).toThrow(
      /content\/posts\/broken\.md: cover needs alt text/,
    )
  })

  test('blank, placeholder and filename alts are not descriptions', () => {
    for (const alt of ['', '   ', 'image', 'Screenshot', 'office.jpg', 'https://example.com/a.png']) {
      expect(() => parseCover({ photo: 'office', alt }, 'broken'), alt).toThrow(/alt/)
    }
  })

  test('generated art covers need alt text too, because they render an aria-label', () => {
    expect(() => parseCover({ art: 2 }, 'broken')).toThrow(/cover needs alt text/)
    expect(parseCover({ art: 2, alt: 'A gradient composition in blue' }, 'ok')).toEqual({
      art: 2,
      alt: 'A gradient composition in blue',
    })
  })

  test('a figure without its own alt line is rejected', () => {
    expect(() => parseBody('::: figure photo:office\n::: ', 'broken')).toThrow(
      /content\/posts\/broken\.md: a figure needs alt text/,
    )
    // A caption divider on the first line is not alt text.
    expect(() => parseBody('::: figure photo:office\n---\nA caption\n:::', 'broken')).toThrow(/a figure needs alt text/)
    expect(() => parseBody('::: figure photo:office\nimage\n:::', 'broken')).toThrow(/is not a description/)
  })

  test('a valid figure keeps its alt and caption', () => {
    const [block] = parseBody('::: figure photo:office\nA desk by a window\n---\nThe new office\n:::', 'ok')
    expect(block).toEqual({
      type: 'image',
      cover: { photo: 'office', alt: 'A desk by a window' },
      caption: 'The new office',
    })
  })

  test('every image in the published corpus carries usable alt text', () => {
    const images = POSTS.flatMap((post) => [
      { where: `${post.slug} cover`, alt: post.cover.alt },
      ...post.body.flatMap((block, i) =>
        block.type === 'image' ? [{ where: `${post.slug} figure ${i + 1}`, alt: block.cover.alt }] : [],
      ),
    ])
    expect(images.length).toBeGreaterThan(POSTS.length) // covers plus the real figures
    for (const { where, alt } of images) {
      expect(typeof alt, where).toBe('string')
      expect(alt.trim().length, `${where} has no alt text`).toBeGreaterThan(3)
    }
  })

  test('every content file parses under the rule, so none is silently exempt', () => {
    for (const file of files) {
      const slug = file.replace(/\.md$/, '')
      const post = parsePost(slug, readFileSync(new URL(file, dir), 'utf8'))
      if (isPublished(post)) expect(POSTS.some((p) => p.slug === slug), `${slug} is unpublished`).toBe(true)
    }
  })
})
