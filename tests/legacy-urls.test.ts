/*
  R14: the old site's URL shapes, as a reader or a search result reaches them.

  These are the families the WordPress/Nuxt site exposed that are not this
  site's own routes: feeds, category archives and tag archives, under both the
  bare and `/blog/` prefixes. Each one must reach a live page with a single 301;
  a slug the table does not know must still be a real 404 rather than a guess.
*/
import { describe, expect, test } from 'bun:test'

import { FEED_TARGET, LEGACY_CATEGORY_SLUGS, LEGACY_FEED_PATHS } from '../src/content/legacy-urls'
import { CATEGORIES, POSTS, RETIRED_TAGS, SITE, tagSlug } from '../src/data'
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
const location = (res: Response) => res.headers.get('location') ?? ''

describe('legacy feeds', () => {
  test('every old feed URL redirects once to the current RSS feed', async () => {
    for (const path of LEGACY_FEED_PATHS) {
      for (const variant of [path, `${path}/`]) {
        const res = await get(variant)
        expect(res.status, variant).toBe(301)
        expect(location(res).endsWith(FEED_TARGET), `${variant} -> ${location(res)}`).toBe(true)
      }
    }
  })

  test('the feed target itself is served, not redirected', async () => {
    const res = await get(FEED_TARGET)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('application/rss+xml')
  })
})

describe('legacy category archives', () => {
  test('the Wayback-derived table covers all seven captured categories', () => {
    expect(Object.keys(LEGACY_CATEGORY_SLUGS).sort()).toEqual([
      'aclevo-blogs',
      'games',
      'my-true-soulmate',
      'privacy',
      'salfes-life',
      'technology',
      'uncategorized',
    ])
  })

  test('both prefix shapes and the trailing slash reach the mapped topic', async () => {
    for (const [slug, target] of Object.entries(LEGACY_CATEGORY_SLUGS)) {
      for (const path of [`/category/${slug}`, `/category/${slug}/`, `/blog/category/${slug}`, `/blog/category/${slug}/`]) {
        const res = await get(path)
        expect(res.status, path).toBe(301)
        expect(location(res).endsWith(target), `${path} -> ${location(res)}`).toBe(true)
      }
    }
  })

  test('every category target is a route the site serves', async () => {
    for (const target of Object.values(LEGACY_CATEGORY_SLUGS)) {
      const valid = target === '/blog' || CATEGORIES.some((category) => `/topics/${category.id}` === target)
      expect(valid, `${target} is not the blog or a topic`).toBe(true)
      expect((await get(target)).status, target).toBe(200)
    }
  })

  test('an unknown category is still a 404', async () => {
    expect((await get('/blog/category/not-a-category')).status).toBe(404)
    expect((await get('/category/not-a-category')).status).toBe(404)
  })
})

describe('legacy tag archives', () => {
  test('a merged old tag reaches the tag page that now lists its posts', async () => {
    for (const [oldSlug, currentSlug] of Object.entries(RETIRED_TAGS).slice(0, 8)) {
      for (const path of [`/tag/${oldSlug}`, `/tag/${oldSlug}/`, `/blog/tag/${oldSlug}`]) {
        const res = await get(path)
        expect(res.status, path).toBe(301)
        expect(location(res).endsWith(`/tags/${currentSlug}`), `${path} -> ${location(res)}`).toBe(true)
      }
    }
    // The concrete example in the TODO: the four Mario Kart tags merged into Games.
    for (const path of ['/blog/tag/mario-kart-tour', '/tag/mario-kart-review']) {
      const res = await get(path)
      expect(res.status).toBe(301)
      expect(location(res)).toContain('/tags/games')
    }
    expect((await get('/tag/slushie-tutorial')).headers.get('location')).toContain('/tags/recipes')
  })

  test('a tag that still exists under the same slug redirects to its page', async () => {
    for (const tag of ['Software', 'Games', 'Privacy']) {
      const res = await get(`/tag/${tagSlug(tag)}`)
      expect(res.status, tag).toBe(301)
      expect(location(res).endsWith(`/tags/${tagSlug(tag)}`)).toBe(true)
    }
  })

  test('a tag the table does not know is still a 404', async () => {
    for (const path of ['/tag/not-a-tag', '/blog/tag/not-a-tag']) expect((await get(path)).status).toBe(404)
  })
})

describe('nothing that already worked is shadowed', () => {
  test('live pages and the older redirects still behave', async () => {
    for (const path of ['/', '/blog', '/about', '/topics/games', '/tags/games', `/blog/${POSTS[0].slug}`]) {
      expect((await get(path)).status, path).toBe(200)
    }

    const datePermalink = await get(`/blog/${POSTS[0].date.replaceAll('-', '/')}/${POSTS[0].slug}`)
    expect(datePermalink.status).toBe(301)
    expect(location(datePermalink)).toContain(`/blog/${POSTS[0].slug}`)

    const nuxtAlias = await get('/blog/post/lateralgm-gamemaker-os-alt')
    expect(nuxtAlias.status).toBe(301)
    expect(location(nuxtAlias)).toContain('/blog/lateralgm-an-open-source-alternative-to-gamemaker')
  })

  test('the sitemap lists only current URLs, never a legacy alias', async () => {
    const xml = await (await get('/sitemap.xml')).text()
    expect(xml).not.toContain('/category/')
    expect(xml).not.toContain('/tag/')
    expect(xml).not.toContain(FEED_TARGET.replace('.xml', '') + '<')
    for (const path of Object.keys(LEGACY_CATEGORY_SLUGS)) expect(xml).not.toContain(`/category/${path}`)
  })
})
