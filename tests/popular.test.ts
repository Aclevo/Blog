/*
  C10: the 404 page's rail.

  The site has no analytics, so it cannot know what is read most. The old rail
  said "Popular right now" and showed `featuredPosts()` — editor picks wearing a
  reader-number label. Now `MOST_READ` (src/data.ts) is the only place a ranking
  can come from, it ships empty, and the rail says so.

  These tests render the real component with the real posts and ask the real
  Worker for the 404, so the honest state and the ranked state both fail if they
  regress — and the ranked state is exercised with slugs passed in, not with
  invented numbers shipped to readers.
*/
import { describe, expect, test } from 'bun:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'

import { MostReadRail } from '../src/components/MostRead'
import { featuredPosts, MOST_READ, postBySlug, POSTS } from '../src/data'
import { UiProvider } from '../src/lib/ui'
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

// PostCard's bookmark button reads the UI context, so the rail renders inside
// the same provider the app mounts (and a router for its Links).
const rail = (props: { limit?: number; entries?: string[] } = {}) =>
  renderToStaticMarkup(
    React.createElement(UiProvider, null, React.createElement(MemoryRouter, null, React.createElement(MostReadRail, props))),
  )

describe('the 404 rail, as shipped', () => {
  test('says "Start here" and admits it is not a ranking', () => {
    const html = rail()
    expect(html).toContain('Start here')
    expect(html).toContain('The site does not track readers, so this is not a ranking.')
    expect(html).not.toContain('Most read')
    expect(html).not.toContain('Popular right now')
    expect(html).not.toContain('according to the site’s analytics')
  })

  test('still links three real published posts', () => {
    const html = rail()
    expect((html.match(/href="\/blog\//g) ?? []).length).toBeGreaterThanOrEqual(3)
    for (const post of featuredPosts(3)) expect(html).toContain(`href="/blog/${post.slug}"`)
    // And nothing that is not a post.
    expect(html).not.toContain('href="/blog/undefined"')
  })

  test('MOST_READ is empty, and every entry it ever gets must be a live post', () => {
    expect(MOST_READ).toEqual([])
    for (const slug of MOST_READ) expect(postBySlug(slug), `${slug} is not a published post`).toBeDefined()
  })
})

describe('the rail when real numbers exist', () => {
  const [first, second, third] = [POSTS[3], POSTS[4], POSTS[5]]

  test('becomes a "Most read" ranking in the order it is given', () => {
    const html = rail({ entries: [second.slug, first.slug, third.slug] })
    expect(html).toContain('Most read')
    expect(html).toContain('according to the site’s analytics')
    expect(html).not.toContain('Start here')
    expect(html.indexOf(`href="/blog/${second.slug}"`)).toBeLessThan(html.indexOf(`href="/blog/${first.slug}"`))
    expect(html.indexOf(`href="/blog/${first.slug}"`)).toBeLessThan(html.indexOf(`href="/blog/${third.slug}"`))
  })

  test('drops a slug that is no longer a post, and repeats', () => {
    const html = rail({ entries: ['deleted-post', first.slug, first.slug, second.slug] })
    expect(html).not.toContain('deleted-post')
    expect((html.match(new RegExp(`href="/blog/${first.slug}"`, 'g')) ?? []).length).toBe(1)
    expect(html).toContain(`href="/blog/${second.slug}"`)
  })

  test('a partial or short list still fills the rail from real posts only', () => {
    const html = rail({ entries: [first.slug], limit: 3 })
    // One ranked post is enough to make it a ranking; it does not pad with
    // editorial picks under a "Most read" heading.
    expect(html).toContain('Most read')
    expect(html).toContain(`href="/blog/${first.slug}"`)
    expect((html.match(/href="\/blog\//g) ?? []).length).toBe(1)
  })
})

describe('the 404 page, as the Worker serves it', () => {
  test('is a real 404 with its own title, and does not claim popularity', async () => {
    const res = await app.request('https://example.test/no-such-page', {}, env as never)
    expect(res.status).toBe(404)
    const html = await res.text()
    expect(html).toContain('<title>Page not found | Aclevo Blog</title>')
    expect(html).toContain('<meta property="og:title" content="Page not found"')
    expect(html).not.toContain('Popular right now')
  })
})
