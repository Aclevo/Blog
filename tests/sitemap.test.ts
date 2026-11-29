/*
  R15: sitemap `lastmod` for the archive pages.

  Posts already carried the date they were published. The topic, tag and author
  pages did not, even though their content changes exactly when their newest
  post does. These tests parse the served sitemap and compare every `lastmod`
  with the maximum date of the posts that page lists, so a wrong or invented
  date fails rather than merely being present.
*/
import { describe, expect, test } from 'bun:test'

import { AUTHORS, allTags, byDateDesc, CATEGORIES, POSTS, SITE, tagSlug } from '../src/data'
import app from '../src/worker/index'

const shell = `<!doctype html><html><head><title>shell</title>
<meta name="description" content="" />
</head><body><div id="root"></div></body></html>`

const env = {
  ASSETS: { fetch: async () => new Response(shell, { headers: { 'content-type': 'text/html; charset=utf-8' } }) },
}

const sitemap = async () => (await app.request(`${SITE.origin}/sitemap.xml`, {}, env as never)).text()

const newest = (posts: typeof POSTS) => [...posts].sort(byDateDesc)[0]?.date

async function entries() {
  const xml = await sitemap()
  return [...xml.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?<\/url>/g)].map((match) => ({
    url: match[1],
    path: match[1].replace(SITE.origin, ''),
    lastmod: match[2],
  }))
}

const validDate = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date

describe('sitemap lastmod', () => {
  test('every topic page dates to its newest post', async () => {
    const byPath = new Map((await entries()).map((entry) => [entry.path, entry.lastmod]))
    for (const category of CATEGORIES) {
      const expected = newest(POSTS.filter((post) => post.category === category.id))
      expect(expected, `${category.id} has no posts`).toBeDefined()
      expect(byPath.get(`/topics/${category.id}`), `/topics/${category.id}`).toBe(expected)
      expect(validDate(byPath.get(`/topics/${category.id}`)!)).toBe(true)
    }
  })

  test('every tag page dates to its newest post', async () => {
    const byPath = new Map((await entries()).map((entry) => [entry.path, entry.lastmod]))
    for (const tag of allTags()) {
      const expected = newest(POSTS.filter((post) => post.tags.includes(tag)))
      expect(byPath.get(`/tags/${tagSlug(tag)}`), `/tags/${tagSlug(tag)}`).toBe(expected)
    }
  })

  test('every author page dates to their newest post', async () => {
    const byPath = new Map((await entries()).map((entry) => [entry.path, entry.lastmod]))
    for (const author of AUTHORS) {
      const expected = newest(POSTS.filter((post) => post.author === author.id))
      expect(byPath.get(`/authors/${author.id}`), `/authors/${author.id}`).toBe(expected)
    }
  })

  test('posts keep their own date, and the index pages keep the site-wide newest', async () => {
    const byPath = new Map((await entries()).map((entry) => [entry.path, entry.lastmod]))
    for (const post of POSTS) expect(byPath.get(`/blog/${post.slug}`)).toBe(post.date)
    const latest = newest(POSTS)
    expect(byPath.get('/')).toBe(latest)
    expect(byPath.get('/blog')).toBe(latest)
    expect(byPath.get('/about')).toBeUndefined()
  })

  test('the sitemap is complete and every date is well formed and not in the future', async () => {
    const all = await entries()
    expect(all).toHaveLength(44)
    expect(new Set(all.map((entry) => entry.path)).size).toBe(44)
    const today = new Date().toISOString().slice(0, 10)
    for (const entry of all) {
      expect(entry.url.startsWith(SITE.origin), entry.url).toBe(true)
      if (entry.lastmod) {
        expect(validDate(entry.lastmod), `${entry.path} has ${entry.lastmod}`).toBe(true)
        expect(entry.lastmod <= today, `${entry.path} is in the future`).toBe(true)
      }
    }
    // Only the undated About page may be missing a lastmod.
    expect(all.filter((entry) => !entry.lastmod).map((entry) => entry.path)).toEqual(['/about'])
  })
})
