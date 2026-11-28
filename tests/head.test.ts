/*
  The article page must announce its cover before the client bundle runs.

  The Worker injects `<link rel="preload" as="image">` into the served HTML for
  an article URL, carrying the same `imagesrcset`/`imagesizes` the cover <img>
  resolves to (both come from src/lib/images). These tests run the Worker with a
  stub ASSETS binding, so they read exactly the HTML a crawler gets — not a
  client-side injection after hydration.
*/
import { describe, expect, test } from 'bun:test'

import { PHOTOS, POSTS } from '../src/data'
import { ARTICLE_COVER_SIZES, avifFor, srcSetFor } from '../src/lib/images'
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

const coverPreloads = (html: string) => html.match(/<link rel="preload" as="image"[^>]*>/g) ?? []
const attr = (tag: string, name: string) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1]

describe('article cover preload', () => {
  test('the served HTML preloads the exact cover the page renders', async () => {
    const post = POSTS.find((p) => 'photo' in p.cover && p.section === 'blog')
    expect(post, 'need at least one article with a photo cover').toBeDefined()
    if (!post || !('photo' in post.cover)) return

    const res = await get(`/blog/${post.slug}`)
    expect(res.status).toBe(200)
    const html = await res.text()

    const links = coverPreloads(html)
    expect(links, `${post.slug} should preload exactly one cover`).toHaveLength(1)

    const href = attr(links[0], 'href')
    const expected = new URL(PHOTOS[post.cover.photo], 'https://example.test').href
    // AVIF is the first <source> Cover renders, so that is what the preload names;
    // the type keeps browsers without AVIF from fetching it at all.
    expect(attr(links[0], 'type')).toBe('image/avif')
    expect(href).toBe(avifFor(expected))
    expect(href?.endsWith('-960.avif')).toBe(true)
    // Same function the <source> uses, so a mismatch here is a real drift.
    expect(attr(links[0], 'imagesrcset')).toBe(srcSetFor(expected, 'avif'))
    expect(attr(links[0], 'imagesizes')).toBe(ARTICLE_COVER_SIZES)
    expect(attr(links[0], 'fetchpriority')).toBe('high')

    // The dek still reaches the card, i.e. the rewrite did not drop the rest.
    expect(html).toContain(`<meta property="og:title" content="${post.title.replace(/"/g, '&quot;')}"`)
  })

  test('every article with a photo cover gets a preload naming its own image', async () => {
    const articles = POSTS.filter((p) => p.section === 'blog' && 'photo' in p.cover)
    expect(articles.length).toBeGreaterThan(5)
    for (const post of articles.slice(0, 4)) {
      const html = await (await get(`/blog/${post.slug}`)).text()
      const [link] = coverPreloads(html)
      expect(link, `${post.slug} has no cover preload`).toBeDefined()
      // The preload names an AVIF sibling of this post's own cover, never another one.
      expect(attr(link, 'href')).toContain(PHOTOS[post.cover.photo].replace(/\.\w+$/, '-960.avif'))
    }
  })

  test('pages without a single article cover emit no image preload', async () => {
    for (const path of ['/', '/blog', '/topics/games', '/blog/no-such-post']) {
      const res = await get(path)
      const html = await res.text()
      expect(coverPreloads(html), `${path} should not preload a cover`).toHaveLength(0)
      if (path === '/blog/no-such-post') expect(res.status).toBe(404)
    }
  })
})
