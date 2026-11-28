/*
  C9: the tag vocabulary.

  The archive carried 67 near-duplicate tags, each with its own page. The
  frontmatter keeps what the author wrote; the build applies `TAG_ALIASES`
  (src/content/schema.ts), so the site serves 7 tags and the Worker 301s the
  old tag URLs to the page that now lists the same posts.

  These tests read the real posts and ask the real Worker, so an alias that
  stops applying, a tag that escapes the vocabulary, a duplicate slug or a
  redirect that would 404 fails here — not in six months when a link is dead.
*/
import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'

import { parsePost } from '../src/content/parse'
import { canonicalTag, canonicalTags } from '../src/content/schema'
import { allTags, POSTS, postsWithTag, RETIRED_TAGS, tagFromSlug, tagHref, tagSlug, TAG_VOCABULARY } from '../src/data'
import app from '../src/worker/index'

const shell = `<!doctype html><html><head><title>shell</title>
<meta name="description" content="" />
<meta property="og:title" content="" />
<meta property="og:description" content="" />
<meta property="og:type" content="website" />
<meta property="og:image" content="" />
</head><body><div id="root"></div></body></html>`

const env = {
  ASSETS: { fetch: async () => new Response(shell, { headers: { 'content-type': 'text/html; charset=utf-8' } }) },
}
const get = (path: string) => app.request(`https://example.test${path}`, {}, env as never)

/** Every tag as written in `content/posts/*.md`, with the file it came from. */
const rawTags = () =>
  readdirSync(new URL('../content/posts/', import.meta.url))
    .filter((f) => f.endsWith('.md'))
    .flatMap((file) => {
      const slug = file.replace(/\.md$/, '')
      const post = parsePost(slug, readFileSync(new URL(`../content/posts/${file}`, import.meta.url), 'utf8'))
      return post.tags.map((tag) => ({ slug, tag }))
    })

describe('the tag vocabulary', () => {
  test('every tag on disk lands in the vocabulary, so none is left unmerged', () => {
    const raw = rawTags()
    expect(raw.length).toBeGreaterThan(60)
    for (const { slug, tag } of raw) {
      expect(TAG_VOCABULARY, `${slug}: "${tag}" maps to "${canonicalTag(tag)}"`).toContain(canonicalTag(tag) as (typeof TAG_VOCABULARY)[number])
    }
    // And the build actually applied them: 67 raw tags, 7 served.
    expect(allTags()).toHaveLength(TAG_VOCABULARY.length)
    expect(allTags().sort()).toEqual([...TAG_VOCABULARY].sort())
  })

  test('the archive tags C9 named are merged, not deleted', () => {
    const cases: [string, string][] = [
      ['slushie tutorial', 'Recipes'],
      ['juice to slushie', 'Recipes'],
      ['pacman package manager', 'Software'],
      ['removing pacman', 'Software'],
      ['mario kart', 'Games'],
      ['super smash bros ultimate review', 'Games'],
      ['discord update', 'Privacy'],
      ['delete your account on facebook', 'Privacy'],
      ['august update', 'Aclevo'],
      ['aclevo 2021 update', 'Aclevo'],
    ]
    for (const [raw, served] of cases) expect(canonicalTag(raw), raw).toBe(served)
    // A post that carried four spellings of one subject now carries one tag.
    const slushie = POSTS.find((p) => p.slug === 'make-your-own-slushie-in-only-5-easy-steps')
    expect(slushie?.tags).toEqual(['Recipes'])
    expect(canonicalTags(['brand', 'merger', 'aclevo'])).toEqual(['Brand', 'Aclevo'])
  })

  test('the broad archive topics group more than one article', () => {
    for (const tag of ['Aclevo', 'Blogging', 'Games', 'Privacy', 'Recipes', 'Software']) {
      expect(postsWithTag(tag).length, `${tag} should group more than one post`).toBeGreaterThan(1)
    }
    // `Brand` is the one single-article tag left: the merger post is the only
    // place the archive used it, and the credibility pass removed the demo
    // post that shared it.
    expect(postsWithTag('Brand')).toHaveLength(1)
    expect(postsWithTag('Games').map((p) => p.slug).sort()).toEqual([
      'game-review-final-fantasy-xv-first-impressions',
      'maplestory-2-game-review',
      'mario-kart-tour-review',
      'super-smash-bros-ultimate-review',
    ])
  })

  test('each tag has exactly one page, and its slug round-trips', () => {
    const slugs = allTags().map(tagSlug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const tag of allTags()) {
      expect(tagFromSlug(tagSlug(tag))).toBe(tag)
      expect(postsWithTag(tag).length).toBeGreaterThan(0)
      expect(tagHref(tag)).toBe(`/tags/${tagSlug(tag)}`)
    }
  })
})

describe('old tag URLs, as the Worker serves them', () => {
  test('the archive’s tag URLs 301 to the page that now lists those posts', async () => {
    const cases: [string, string][] = [
      ['slushie-tutorial', 'recipes'],
      ['juice-to-slushie', 'recipes'],
      ['pacman-package-manager', 'software'],
      ['arch-linux-experiments', 'software'],
      ['mario-kart', 'games'],
      ['video-games', 'games'],
      ['discord-update', 'privacy'],
      ['live-without-using-facebook', 'privacy'],
      ['aclevo-2021-update', 'aclevo'],
      ['static-websites', 'blogging'],
    ]
    for (const [from, to] of cases) {
      const res = await get(`/tags/${from}`)
      expect(res.status, `/tags/${from}`).toBe(301)
      expect(res.headers.get('location'), `/tags/${from}`).toBe(`/tags/${to}`)
    }
    // The redirects are the alias table's own slugs, not a second hand-kept list.
    expect(Object.keys(RETIRED_TAGS).length).toBeGreaterThan(50)
  })

  test('a retired tag URL never shadows a tag that still exists', () => {
    const canonical = new Set(allTags().map(tagSlug))
    for (const [from, to] of Object.entries(RETIRED_TAGS)) {
      expect(canonical.has(from), `/tags/${from} would redirect a live tag page`).toBe(false)
      expect(canonical.has(to), `/tags/${from} points at /tags/${to}, which is not served`).toBe(true)
    }
  })

  test('a canonical tag page serves, and an unknown one is still a 404', async () => {
    const ok = await get('/tags/recipes')
    expect(ok.status).toBe(200)
    const html = await ok.text()
    expect(html).toContain('<title>#Recipes | Aclevo Blog</title>')
    expect(html).toContain('<meta property="og:title" content="#Recipes"')
    expect((await get('/tags/not-a-tag')).status).toBe(404)
  })

  test('the sitemap lists the 7 tag pages and none of the retired ones', async () => {
    const xml = await (await get('/sitemap.xml')).text()
    expect(xml).toContain('<loc>https://example.test/tags/recipes</loc>')
    expect(xml).toContain('<loc>https://example.test/tags/software</loc>')
    for (const old of ['slushie-tutorial', 'pacman-package-manager', 'mario-kart', 'aclevo-2021-update']) {
      expect(xml).not.toContain(`/tags/${old}<`)
    }
    expect(xml.match(/<loc>[^<]*\/tags\/[^<]*<\/loc>/g)).toHaveLength(TAG_VOCABULARY.length)
  })

  test('the served article metadata carries the merged tag, not the archive’s', async () => {
    const html = await (await get('/blog/make-your-own-slushie-in-only-5-easy-steps')).text()
    const block = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]) as Record<string, unknown>
    expect(block.keywords).toBe('Recipes')
    expect(html).not.toContain('slushie tutorial')
  })
})
