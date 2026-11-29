/*
  R2/R3: one canonical origin, and only that host is indexable.

  The preview and production freebuff hosts serve the same pages, so if either
  were crawlable they would compete with www.blog.aclevo.com for its own posts. The
  Worker must advertise the canonical origin in every URL it emits and keep
  every other host out of search engines.
*/
import { describe, expect, test } from 'bun:test'

import { SITE } from '../src/data'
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

const get = (url: string) => app.request(url, {}, env as never)

describe('canonical host', () => {
  test('robots.txt allows crawling and names the canonical sitemap', async () => {
    const res = await get('https://www.blog.aclevo.com/robots.txt')
    const text = await res.text()
    expect(text).toContain('Allow: /')
    expect(text).toContain(`Sitemap: ${SITE.origin}/sitemap.xml`)
    expect(text).not.toContain('Disallow: /')
    expect(res.headers.get('x-robots-tag')).toBeNull()
  })

  test('the canonical host is not noindexed', async () => {
    const res = await get('https://www.blog.aclevo.com/')
    expect(res.status).toBe(200)
    expect(res.headers.get('x-robots-tag')).toBeNull()
  })
})

describe('every other host', () => {
  const preview = 'https://aclevo-blog-pr1z8d-preview.freebuff.site'

  test('robots.txt disallows everything and omits the sitemap', async () => {
    const text = await (await get(`${preview}/robots.txt`)).text()
    expect(text).toContain('Disallow: /')
    expect(text).not.toContain('Allow: /')
    expect(text).not.toContain('Sitemap:')
  })

  test('pages carry X-Robots-Tag: noindex, nofollow', async () => {
    for (const path of ['/', '/about', '/blog/a-new-aclevo-the-may-update', '/sitemap.xml']) {
      const res = await get(preview + path)
      expect(res.headers.get('x-robots-tag'), `${path} should be noindex on a non-canonical host`).toBe('noindex, nofollow')
    }
  })
})

describe('URLs the site emits', () => {
  test('canonical, og:url, sitemap and RSS all name the canonical origin', async () => {
    const article = '/blog/a-new-aclevo-the-may-update'
    const preview = 'https://aclevo-blog-pr1z8d-preview.freebuff.site'
    const html = await (await get(preview + article)).text()
    expect(html).toContain(`<link rel="canonical" href="${SITE.origin}${article}"`)
    expect(html).toContain(`<meta property="og:url" content="${SITE.origin}${article}"`)
    expect(html).not.toContain(`<link rel="canonical" href="${preview}`)

    const sitemap = await (await get(`${preview}/sitemap.xml`)).text()
    expect(sitemap).toContain(`<loc>${SITE.origin}/about</loc>`)
    expect(sitemap).toContain(`<loc>${SITE.origin}${article}</loc>`)
    expect(sitemap).not.toContain(preview)

    const rss = await (await get(`${preview}/rss.xml`)).text()
    expect(rss).toContain(`<link>${SITE.origin}/</link>`)
    expect(rss).toContain(`<link>${SITE.origin}${article}</link>`)
    expect(rss).not.toContain(preview)
  })

  test('the sitemap has one entry per route and no retired newsletter page', async () => {
    const xml = await (await get('https://www.blog.aclevo.com/sitemap.xml')).text()
    expect(xml).toContain(`<loc>${SITE.origin}/about</loc>`)
    expect(xml).not.toContain('/newsletters')
    expect((xml.match(/<loc>/g) ?? []).length).toBe(44)
  })
})
