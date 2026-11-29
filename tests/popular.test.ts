/*
  The 404 page's rail, after analytics were declined (R12).

  The site has no analytics and collects nothing, so it cannot know what is read
  most. The rail is editor picks under "Start here" and says it is not a
  ranking. These tests render the real component with the real posts and ask the
  real Worker for the 404, so neither the copy nor the links can regress into a
  popularity claim.
*/
import { describe, expect, test } from 'bun:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'

import { StartHereRail } from '../src/components/StartHere'
import { featuredPosts } from '../src/data'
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
const rail = () =>
  renderToStaticMarkup(React.createElement(UiProvider, null, React.createElement(MemoryRouter, null, React.createElement(StartHereRail))))

describe('the 404 rail, as shipped', () => {
  test('says "Start here" and admits it is not a ranking', () => {
    const html = rail()
    expect(html).toContain('Start here')
    expect(html).toContain('The site does not track readers, so this is not a ranking.')
    expect(html).not.toContain('Most read')
    expect(html).not.toContain('Popular right now')
    expect(html).not.toContain('analytics')
  })

  test('still links three real published posts', () => {
    const html = rail()
    expect((html.match(/href="\/blog\//g) ?? []).length).toBeGreaterThanOrEqual(3)
    for (const post of featuredPosts(3)) expect(html).toContain(`href="/blog/${post.slug}"`)
    // And nothing that is not a post.
    expect(html).not.toContain('href="/blog/undefined"')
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
