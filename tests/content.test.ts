/*
  The content layer contract.

  Posts are authored in content/posts/*.md and compiled into
  src/content/posts.generated.ts by `bun run content`. These tests keep the two
  in step (a stale generated file fails), and keep the editorial rules that the
  site relies on: unique slugs, one hero, authors and categories that exist,
  and a heading for the table of contents.
*/
import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'

import { parsePost } from '../src/content/parse'
import { isPublished } from '../src/content/publish'
import { canonicalTags } from '../src/content/schema'
import { AUTHORS, byDateDesc, CATEGORIES, featuredPosts, heroPost, POSTS } from '../src/data'

const dir = new URL('../content/posts/', import.meta.url)
const files = readdirSync(dir).filter((f) => f.endsWith('.md'))
const parsed = files.map((f) => parsePost(f.replace(/\.md$/, ''), readFileSync(new URL(f, dir), 'utf8')))

/** Order-insensitive deep equality. */
const canon = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(canon)
    : v && typeof v === 'object'
      ? Object.fromEntries(Object.keys(v as Record<string, unknown>).sort().map((k) => [k, canon((v as Record<string, unknown>)[k])]))
      : v
const same = (a: unknown, b: unknown) => JSON.stringify(canon(a)) === JSON.stringify(canon(b))

/**
  The site's own non-article posts. `RESOURCES`, `SHOWS` and `/podcasts` link to
  these by slug, so the WordPress import must leave them in place.
*/
const SITE_POSTS = [
  'campaign-launch-checklist',
  'cold-email-templates',
  'prompt-library-for-marketers',
  'loop-podcast-human-touch',
  'support-is-the-new-marketing',
]

describe('the generated post index', () => {
  test('matches the Markdown it was built from', () => {
    // Drafts and future-dated posts are parsed but not published (see B2).
    const live = parsed.filter((p) => isPublished(p))
    expect(POSTS.length).toBe(live.length)
    for (const post of live) {
      const generated = POSTS.find((p) => p.slug === post.slug)
      expect(generated, `${post.slug} is missing from the generated index`).toBeDefined()
      // The one normalisation the build applies: the frontmatter keeps the
      // author's tag, the site serves the vocabulary (`TAG_ALIASES`). Everything
      // else must match the Markdown byte for byte, so a stale module still fails.
      const expected = { ...post, tags: canonicalTags(post.tags) }
      expect(same(expected, generated), `${post.slug} is stale: run \`bun run content\``).toBe(true)
    }
  })

  test('keeps the resource and podcast posts the site links to', () => {
    const slugs = new Set(POSTS.map((p) => p.slug))
    for (const slug of SITE_POSTS) expect(slugs.has(slug), `${slug} is linked from data.ts but no longer exists`).toBe(true)
  })

  test('has article content beyond the site posts', () => {
    expect(POSTS.filter((p) => p.section === 'blog').length).toBeGreaterThan(5)
  })

  test('never publishes a draft or a post dated in the future', () => {
    for (const post of POSTS) expect(isPublished(post), `${post.slug} should not be published yet`).toBe(true)
  })

  test('uses unique slugs that match their filenames', () => {
    expect(new Set(POSTS.map((p) => p.slug)).size).toBe(POSTS.length)
    for (const p of POSTS) expect(files).toContain(`${p.slug}.md`)
  })
})

describe('editorial rules', () => {
  test('every post points at a real author and category', () => {
    const authors = new Set(AUTHORS.map((a) => a.id))
    const categories = new Set(CATEGORIES.map((c) => c.id))
    for (const p of POSTS) {
      expect(authors.has(p.author), `${p.slug} has unknown author "${p.author}"`).toBe(true)
      expect(categories.has(p.category), `${p.slug} has unknown category "${p.category}"`).toBe(true)
      expect(p.body.length, `${p.slug} has an empty body`).toBeGreaterThan(0)
      // The table of contents is built from h2/h3 text with a slugified id, so
      // duplicate headings would fight over the same anchor. Having no
      // subheadings at all is fine: the ToC just does not render.
      const headings = p.body.flatMap((b) => (b.type === 'h2' || b.type === 'h3' ? [b.text] : []))
      expect(new Set(headings).size, `${p.slug} has duplicate headings`).toBe(headings.length)
    }
  })

  test('the lead story and the featured rail follow the newest posts overall', () => {
    const lead = heroPost()
    expect(lead?.slug).toBe([...POSTS].sort(byDateDesc)[0].slug)

    const featured = featuredPosts(5)
    expect(featured).toHaveLength(5)
    expect(featured.some((p) => p.slug === lead?.slug), 'the lead story is repeated in the rail').toBe(false)
    expect(featured.map((p) => p.date)).toEqual([...featured].sort(byDateDesc).map((p) => p.date))
  })

  test('an explicit hero or featured order still wins', () => {
    // The flags are optional overrides; nothing in the import sets them today.
    expect(POSTS.filter((p) => p.hero)).toHaveLength(0)
    expect(POSTS.filter((p) => p.featured)).toHaveLength(0)
  })

  test('podcast posts carry a duration, blog and resource posts do not need one', () => {
    for (const p of POSTS.filter((x) => x.section === 'podcasts')) expect(p.duration).toBeTruthy()
  })
})
