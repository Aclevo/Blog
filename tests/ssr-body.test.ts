/*
  The article body has to be in the HTML the Worker serves, not only in the DOM
  after the bundle runs: a crawler that does not execute JavaScript, a text
  browser or a reader with JS off otherwise sees the share-card <head> and an
  empty #root.

  These tests run the Worker with a stub ASSETS binding, so they read exactly
  what such a client receives, and check the body is inside #root where
  `createRoot()` will replace it rather than duplicate it.
*/
import { describe, expect, test } from 'bun:test'

import type { Post } from '../src/content/schema'
import { authorById, POSTS, slugify } from '../src/data'
import app from '../src/worker/index'
import { articleBodyHtml } from '../src/worker/article-html'

const shell = `<!doctype html><html><head><title>shell</title>
<meta name="description" content="" />
<meta property="og:title" content="" />
<meta property="og:description" content="" />
<meta property="og:type" content="website" />
<meta property="og:image" content="" />
</head><body><div id="root"></div>
<script type="module" src="/src/main.tsx"></script></body></html>`

const env = {
  ASSETS: { fetch: async () => new Response(shell, { headers: { 'content-type': 'text/html; charset=utf-8' } }) },
}

const get = (path: string) => app.request(`https://example.test${path}`, {}, env as never)

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')

/** The first paragraph of real corpus prose with nothing for the inline renderer to touch. */
const plainParagraph = (post: Post) =>
  post.body.find((b): b is { type: 'p'; text: string } => b.type === 'p' && /^[A-Za-z0-9 ,.'’-]+$/.test(b.text) && b.text.length > 80)

describe('server-rendered article body', () => {
  test('an article route serves its body inside #root, before the bundle', async () => {
    const post = POSTS.find((p) => p.section === 'blog' && p.body.some((b) => b.type === 'h2') && plainParagraph(p))
    expect(post, 'need an article with a heading and ordinary prose').toBeDefined()
    if (!post) return

    const html = await (await get(`/blog/${post.slug}`)).text()

    // Inside the container React owns, so hydration replaces it.
    expect(html).toContain('<div id="root"><article data-ssr="article">')
    expect(html.indexOf('data-ssr="article"')).toBeLessThan(html.indexOf('<script type="module"'))

    expect(html).toContain(`<h1>${esc(post.title)}</h1>`)
    if (post.dek) expect(html).toContain(`<p class="dek">${esc(post.dek)}</p>`)
    expect(html).toContain(`<time datetime="${post.date}">`)
    expect(html).toContain(`<a href="/authors/${post.author}">`)
    expect(html).toContain(esc(authorById(post.author)?.name ?? ''))
    expect(html).toContain(`<a href="/topics/${post.category}">`)

    const paragraph = plainParagraph(post)
    expect(paragraph, `${post.slug} has no plain paragraph`).toBeDefined()
    expect(html).toContain(esc(paragraph!.text.slice(0, 60)))
  })

  test('every article route injects its own title and at least one paragraph', async () => {
    const articles = POSTS.filter((p) => p.section === 'blog')
    expect(articles.length).toBeGreaterThan(20)
    for (const post of articles) {
      const html = await (await get(`/blog/${post.slug}`)).text()
      expect(html, `${post.slug} has no injected body`).toContain('data-ssr="article"')
      expect(html, `${post.slug} is missing its headline`).toContain(`<h1>${esc(post.title)}</h1>`)
      expect(html, `${post.slug} has no paragraphs`).toMatch(/<p[ >]/)
    }
  })

  test('heading anchors match the client renderer, so #links work without JS', async () => {
    const post = POSTS.find((p) => p.section === 'blog' && p.body.some((b) => b.type === 'h2'))
    if (!post) throw new Error('no article with a heading')
    const heading = post.body.find((b): b is { type: 'h2'; text: string } => b.type === 'h2')!
    const html = await (await get(`/blog/${post.slug}`)).text()
    expect(html).toContain(`<h2 id="${esc(slugify(heading.text))}">${esc(heading.text)}</h2>`)
  })

  test('inline markdown becomes markup rather than literal asterisks and brackets', async () => {
    const post = POSTS.find((p) => p.section === 'blog' && p.body.some((b) => b.type === 'p' && b.text.includes('**')))
    if (!post) throw new Error('no article with bold text')
    const html = await (await get(`/blog/${post.slug}`)).text()
    expect(html).toMatch(/<strong>[^<]+<\/strong>/)
    expect(html).toMatch(/<a href="[^"]+" rel="noreferrer">[^<]+<\/a>/)
    // The raw markers stay out of the served text.
    expect(html).not.toContain('**')
  })

  test('non-article routes inject nothing, including the 404', async () => {
    for (const path of ['/', '/blog', '/topics/games', '/authors/jessica-martinez', '/podcasts', '/blog/no-such-post']) {
      const res = await get(path)
      const html = await res.text()
      expect(html, `${path} should have no injected article`).not.toContain('data-ssr="article"')
      if (path === '/blog/no-such-post') expect(res.status).toBe(404)
    }
  })

  test('post text is escaped, so content cannot inject markup', () => {
    const hostile: Post = {
      slug: 'hostile',
      title: '<img src=x onerror=alert(1)>',
      dek: '5 < 6 & 7 > 6',
      category: 'games',
      section: 'blog',
      tags: [],
      author: 'jessica-martinez',
      date: '2026-02-03',
      cover: { photo: 'office', alt: '" onerror="alert(1)' },
      body: [
        { type: 'p', text: '</article><script>alert(1)</script>' },
        { type: 'quote', text: 'x', cite: '<b>cite</b>' },
        { type: 'image', cover: { photo: 'office', alt: '"><script>x</script>' }, caption: '<i>caption</i>' },
        { type: 'code', lang: 'ts', code: 'const x = "</code></pre>"' },
        { type: 'callout', tone: 'tip', title: '<b>title</b>', text: 'ok' },
      ],
    }

    const html = articleBodyHtml(hostile)

    expect(html.match(/<script>/g) ?? []).toHaveLength(0)
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
    expect(html).toContain('&lt;/article&gt;&lt;script&gt;alert(1)&lt;/script&gt;')
    // The body image's own alt, attribute-quoted and escaped (the post cover is
    // not part of the body markup, so its alt is not rendered here).
    expect(html).toContain('alt="&quot;&gt;&lt;script&gt;x&lt;/script&gt;"')
    expect(html).toContain('&lt;b&gt;cite&lt;/b&gt;')
    expect(html).toContain('&lt;i&gt;caption&lt;/i&gt;')
    expect(html).toContain('const x = &quot;&lt;/code&gt;&lt;/pre&gt;&quot;')
    // One article in, one article out: the body cannot close it early.
    expect(html.match(/<article/g) ?? []).toHaveLength(1)
    expect(html.match(/<\/article>/g) ?? []).toHaveLength(1)
  })
})
