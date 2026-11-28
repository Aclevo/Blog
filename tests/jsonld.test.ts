/*
  Article structured data, checked where a crawler receives it: the Worker's
  rewritten HTML, not the hydrated page.

  The block must parse as JSON, describe the same post the page and its meta
  tags describe, use absolute URLs, and drop fields the content does not carry
  instead of emitting them empty.
*/
import { describe, expect, test } from 'bun:test'

import { authorById, categoryLabel, PHOTOS, POSTS } from '../src/data'
import type { Post } from '../src/content/schema'
import app from '../src/worker/index'
import { articleJsonLd, articleJsonLdTag } from '../src/worker/jsonld'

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

/** Every JSON-LD block in the served HTML, already parsed. */
async function jsonLdFor(path: string) {
  const html = await (await get(path)).text()
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  return { html, blocks: blocks.map((m) => JSON.parse(m[1]) as Record<string, unknown>) }
}

describe('article JSON-LD', () => {
  test('an article route serves one Article block describing that post', async () => {
    const post = POSTS.find((p) => p.section === 'blog' && 'photo' in p.cover)
    expect(post, 'need an article with a photo cover').toBeDefined()
    if (!post || !('photo' in post.cover)) return

    const { blocks } = await jsonLdFor(`/blog/${post.slug}`)
    expect(blocks).toHaveLength(1)
    const ld = blocks[0]

    const url = `https://example.test/blog/${post.slug}`
    expect(ld['@context']).toBe('https://schema.org')
    expect(ld['@type']).toBe('Article')
    expect(ld.headline).toBe(post.title)
    expect(ld.description).toBe(post.dek)
    expect(ld.datePublished).toBe(new Date(`${post.date}T12:00:00Z`).toISOString())
    expect(ld.url).toBe(url)
    expect(ld.mainEntityOfPage).toEqual({ '@type': 'WebPage', '@id': url })
    expect(ld.articleSection).toBe(categoryLabel(post.category))
    expect(ld.image).toBe(new URL(PHOTOS[post.cover.photo], 'https://example.test').href)
    expect(ld.author).toEqual({
      '@type': 'Person',
      name: authorById(post.author)?.name,
      url: `https://example.test/authors/${post.author}`,
    })
    if (post.tags.length) expect(ld.keywords).toBe(post.tags.join(', '))
  })

  test('every article route parses and headlines its own post', async () => {
    const articles = POSTS.filter((p) => p.section === 'blog')
    expect(articles.length).toBeGreaterThan(5)
    for (const post of articles.slice(0, 6)) {
      const { blocks } = await jsonLdFor(`/blog/${post.slug}`)
      expect(blocks, `${post.slug} should carry exactly one JSON-LD block`).toHaveLength(1)
      expect(blocks[0].headline).toBe(post.title)
      expect(blocks[0].url).toBe(`https://example.test/blog/${post.slug}`)
    }
  })

  test('the JSON-LD agrees with the meta tags on the same response', async () => {
    const post = POSTS.find((p) => p.section === 'blog')
    if (!post) throw new Error('no article')
    const { html, blocks } = await jsonLdFor(`/blog/${post.slug}`)
    expect(blocks[0].headline).toBe(post.title)
    expect(html).toContain(`<meta property="og:title" content="${post.title.replace(/"/g, '&quot;')}"`)
    expect(html).toContain(`<meta property="og:type" content="article"`)
    expect(html).toContain(`<link rel="canonical" href="https://example.test/blog/${post.slug}"`)
  })

  test('non-article routes carry no Article schema, including the 404', async () => {
    for (const path of ['/', '/blog', '/topics/games', '/newsletters', '/blog/no-such-post']) {
      const { blocks } = await jsonLdFor(path)
      expect(blocks, `${path} should not emit JSON-LD`).toHaveLength(0)
    }
  })

  test('a post without dek, photo, tags or a known author omits those fields', () => {
    const bare: Post = {
      slug: 'bare-post',
      title: 'A bare post',
      dek: '',
      category: 'games',
      section: 'blog',
      tags: [],
      author: 'nobody',
      date: '2026-02-03',
      cover: { art: 2, alt: 'A generated gradient' },
      body: [{ type: 'p', text: 'Body.' }],
    }
    const ld = articleJsonLd(bare, 'https://example.test/blog/bare-post')
    expect(ld['@type']).toBe('Article')
    expect(ld.headline).toBe('A bare post')
    expect(ld.datePublished).toBe('2026-02-03T12:00:00.000Z')
    for (const key of ['description', 'image', 'author', 'keywords']) expect(ld).not.toHaveProperty(key)
    // Still valid JSON once serialized into the tag.
    const json = articleJsonLdTag(bare, 'https://example.test/blog/bare-post')
    expect(JSON.parse(json.replace(/^<script[^>]*>|<\/script>$/g, ''))).toMatchObject(ld)
  })

  test('a title containing </script> cannot break out of the block', () => {
    const post = POSTS[0]
    const hostile: Post = { ...post, title: 'Closing </script><script>alert(1)</script>' }
    const tag = articleJsonLdTag(hostile, 'https://example.test/blog/x')
    expect(tag.match(/<\/script>/g)).toHaveLength(1)
    const inner = tag.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '')
    expect((JSON.parse(inner) as Record<string, unknown>).headline).toBe(hostile.title)
  })
})
