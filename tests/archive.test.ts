/*
  The restored WordPress posts have to say they are restored: their dates are
  original, their bylines are pseudonymous, and their prose still carries the
  old site's damage. The label is checked where a reader gets it — the served
  article HTML — and the provenance rule is checked against the real corpus.

  ARCHIVE.md is part of the claim, so its documented repair list is pinned to
  the posts it names; a repair that removes a row has to update the file.
*/
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

import { ARCHIVE_CUTOFF, archiveNote, isArchivePost } from '../src/content/archive'
import { POSTS } from '../src/data'
import { longDate } from '../src/lib/format'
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

describe('archive provenance', () => {
  test('the archive is exactly the 25 posts published before 2022', () => {
    const archive = POSTS.filter(isArchivePost).map((p) => p.date).sort()
    expect(archive).toHaveLength(25)
    expect(POSTS.length - archive.length).toBe(5)
    expect(archive[0]).toBe('2017-03-22')
    expect(archive[archive.length - 1]).toBe('2021-07-01')
    // The rebuild's own posts are current, including the 2025 one.
    expect(ARCHIVE_CUTOFF).toBe('2022-01-01')
    expect(isArchivePost(POSTS.find((p) => p.slug === 'campaign-launch-checklist')!)).toBe(false)
    expect(POSTS.filter((p) => p.date >= ARCHIVE_CUTOFF)).toHaveLength(5)
  })

  test('every archive article says so in the served HTML, and no current one does', async () => {
    for (const post of POSTS) {
      const html = await (await get(`/blog/${post.slug}`)).text()
      if (isArchivePost(post)) {
        expect(html, `${post.slug} should carry the archive note`).toContain(
          `<p class="archive">From the archive — first published ${longDate(post.date)}</p>`,
        )
      } else {
        expect(html, `${post.slug} is current and must not be labelled`).not.toContain('From the archive')
      }
    }
  })

  test('the label names the original publication date, in the byline date too', async () => {
    const html = await (await get('/blog/is-neverware-cloudready-for-your-laptop')).text()
    expect(html).toContain('From the archive — first published March 22, 2017')
    expect(html).toContain('<time datetime="2017-03-22">')
  })

  test('the page and the serve-time HTML share the same note', () => {
    for (const post of POSTS) {
      expect(archiveNote(post)).toBe(isArchivePost(post) ? `From the archive — first published ${longDate(post.date)}` : null)
    }
  })

  test('ARCHIVE.md documents the provenance and every outstanding repair', () => {
    const doc = readFileSync(new URL('../ARCHIVE.md', import.meta.url), 'utf8')
    const damaged = [
      'blogging-with-a-static-blog-static-vs-dynamic-websites',
      'discord-and-their-new-policies-how-they-affect-you',
      'lateralgm-an-open-source-alternative-to-gamemaker',
      'make-your-own-slushie-in-only-5-easy-steps',
    ]
    for (const slug of damaged) expect(doc, `ARCHIVE.md should list ${slug}`).toContain(slug)
    expect(doc).toContain('Twenty-five')
    expect(doc).toContain('web.archive.org')
  })
})
