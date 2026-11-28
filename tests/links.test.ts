/*
  Internal links in post bodies resolve at build time (src/content/links.ts,
  called by scripts/build-content.ts).

  These tests run the same checker over the real corpus and over a synthetic
  post whose links cover every route family — valid and broken — so a rule that
  silently stops checking, or a message that stops naming the file/link, fails
  here rather than shipping a link that lands on the 404 page.
*/
import { describe, expect, test } from 'bun:test'

import { bodyLinks, headingId, linkProblems, siteIndex } from '../src/content/links'
import type { Post } from '../src/content/schema'
import { AUTHORS, allTags, POSTS, SHOWS, slugify, tagSlug } from '../src/data'

const index = siteIndex(POSTS, { authors: AUTHORS.map((a) => a.id), shows: SHOWS.map((s) => s.id) })

/** A post whose body links to whatever is passed. */
const withLinks = (links: string[]): Post => {
  const post = POSTS[0]
  return { ...post, slug: 'link-test', body: [{ type: 'p', text: links.map((l) => `[text](${l})`).join(' ') }] }
}

const problemsFor = (links: string[]) => linkProblems([withLinks(links)], index).map((p) => `${p.href}: ${p.reason}`)

describe('internal links', () => {
  test('the real corpus has no dead internal links', () => {
    expect(POSTS.length).toBeGreaterThan(10)
    expect(linkProblems(POSTS, index)).toEqual([])
  })

  test('every route family resolves when the target exists', () => {
    const target = POSTS.find((p) => p.slug !== 'link-test')!
    const heading = target.body.flatMap((b) => (b.type === 'h2' || b.type === 'h3' ? [headingId(b.text)] : []))[0]
    const links = [
      '/',
      '/blog',
      '/resources',
      '/podcasts',
      '/styleguide',
      `/blog/${target.slug}`,
      `/blog/${target.slug}#${heading}`,
      `/topics/${target.category}`,
      '/topics/design', // retired, still a 301
      `/tags/${tagSlug(allTags()[0])}`,
      `/authors/${AUTHORS[0].id}`,
      `/podcasts/${SHOWS[0].id}`,
      `/feeds/${SHOWS[0].id}.xml`,
      '/rss.xml',
      'https://example.com/elsewhere',
      'mailto:hello@example.com',
      '#top', // would be a same-post anchor, checked separately below
    ]
    expect(problemsFor(links.filter((l) => l !== '#top'))).toEqual([])
  })

  test('same-post anchors resolve against that post’s headings', () => {
    const post = POSTS.find((p) => p.body.some((b) => b.type === 'h2' || b.type === 'h3'))!
    const heading = post.body.flatMap((b) => (b.type === 'h2' || b.type === 'h3' ? [headingId(b.text)] : []))[0]
    const ok: Post = { ...post, body: [...post.body, { type: 'p', text: `[jump](#${heading})` }] }
    expect(linkProblems([ok], index)).toEqual([])
    const dead: Post = { ...post, body: [...post.body, { type: 'p', text: '[jump](#not-a-heading)' }] }
    expect(linkProblems([dead], index)[0].reason).toContain('no heading "#not-a-heading"')
  })

  test('each broken target is reported with the right reason', () => {
    const cases: [string, RegExp][] = [
      ['/blog/never-written', /no post at "\/blog\/never-written"/],
      ['/topics/not-a-topic', /no topic "\/topics\/not-a-topic"/],
      ['/tags/not-a-tag', /no tag "\/tags\/not-a-tag"/],
      ['/authors/not-an-author', /no author "\/authors\/not-an-author"/],
      ['/podcasts/not-a-show', /no show "\/podcasts\/not-a-show"/],
      ['/feeds/not-a-show.xml', /no show feed/],
      ['/nonsense/route', /is not a route on this site/],
      ['blog/relative-path', /internal links must start with \//],
      ['/blog/x#nope', /no post at "\/blog\/x"/],
    ]
    for (const [href, pattern] of cases) {
      const [problem] = problemsFor([href])
      expect(problem, href).toBeDefined()
      expect(problem).toMatch(pattern)
    }
  })

  test('a broken anchor on a real post names that post', () => {
    const target = POSTS.find((p) => p.slug !== 'link-test')!
    const [problem] = problemsFor([`/blog/${target.slug}#missing-section`])
    expect(problem).toContain(`no heading "#missing-section" in /blog/${target.slug}`)
  })

  test('links are read from the blocks Inline renders, and only those', () => {
    const post = POSTS[0]
    const body: Post['body'] = [
      { type: 'p', text: 'See [the plan](/resources).' },
      { type: 'list', items: ['[one](/blog)'] },
      { type: 'callout', tone: 'tip', title: 'Tip', text: 'Read [two](/podcasts).' },
      { type: 'code', lang: 'ts', code: 'const x = "[three](/nope)"' },
      { type: 'quote', text: '[four](/nope)' },
    ]
    expect(bodyLinks({ ...post, body })).toEqual(['/resources', '/blog', '/podcasts'])
  })

  test('heading ids match the renderer’s slugify', () => {
    for (const post of POSTS) {
      for (const block of post.body) {
        if (block.type === 'h2' || block.type === 'h3') expect(headingId(block.text)).toBe(slugify(block.text))
      }
    }
  })
})
