/*
  Internal links in post bodies are resolved at build time.

  A typo in `[text](/blog/…)` is invisible until a reader clicks it: the SPA
  happily renders an anchor that lands on the 404 page. `bun run content` now
  resolves every site-absolute link against the routes the site actually
  serves — published posts and their heading anchors, topic and tag pages,
  shows, authors, feeds and the static pages — and fails with the file and the
  link when one cannot resolve. External URLs are left alone.

  Link-bearing text is the text `Inline` renders (components/Blocks.tsx):
  paragraphs, list items and callouts.
*/
import {
  CATEGORY_IDS,
  RETIRED_TOPICS,
  type Post,
} from './schema'

/** Routes the app serves with no parameter; keep in step with src/App.tsx. */
const STATIC_PAGES = ['/', '/blog', '/resources', '/podcasts', '/newsletters', '/saved', '/styleguide']

export interface SiteIndex {
  /** Published slug -> its heading ids, for `/blog/<slug>#anchor`. */
  posts: Map<string, string[]>
  tags: Set<string>
  topics: Set<string>
  authors: Set<string>
  shows: Set<string>
}

/** The id the article renderer and ToC use (src/data.ts `slugify`, same rule). */
export const headingId = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const tagSlug = headingId
const hasScheme = (href: string) => /^[a-z][a-z0-9+.-]*:/i.test(href)

/** Every link in the blocks `Inline` renders, in document order. */
export function bodyLinks(post: Post): string[] {
  const links: string[] = []
  const scan = (text: string) => {
    for (const match of text.matchAll(/\[(.+?)\]\((.+?)\)/g)) links.push(match[2].trim())
  }
  for (const block of post.body) {
    if (block.type === 'p') scan(block.text)
    else if (block.type === 'list') block.items.forEach(scan)
    else if (block.type === 'callout') scan(block.text)
  }
  return links
}

export function siteIndex(posts: Post[], directory: { authors: string[]; shows: string[] }): SiteIndex {
  const index: SiteIndex = {
    posts: new Map(),
    tags: new Set(),
    // Retired topics still serve a 301, so they are valid targets.
    topics: new Set([...CATEGORY_IDS, ...Object.keys(RETIRED_TOPICS)]),
    authors: new Set(directory.authors),
    shows: new Set(directory.shows),
  }
  for (const post of posts) {
    index.posts.set(
      post.slug,
      post.body.flatMap((block) => (block.type === 'h2' || block.type === 'h3' ? [headingId(block.text)] : [])),
    )
    for (const tag of post.tags) index.tags.add(tagSlug(tag))
  }
  return index
}

/** `null` when the link resolves, otherwise a sentence naming what is wrong. */
function problem(href: string, post: Post, index: SiteIndex): string | null {
  const [rawPath, fragment = ''] = href.split('#')
  const path = rawPath.split('?')[0].replace(/\/+$/, '')
  const anchor = (headings: string[] | undefined, where: string) =>
    !fragment || headings?.includes(fragment) ? null : `no heading "#${fragment}" in ${where}`

  // `#anchor` alone points into this post; use its own headings, so a draft's
  // anchors still resolve even though a draft is not in the index.
  if (!path) {
    const own = post.body.flatMap((block) => (block.type === 'h2' || block.type === 'h3' ? [headingId(block.text)] : []))
    return anchor(own, `"${post.slug}"`)
  }

  if (STATIC_PAGES.includes(path)) return anchor([], path)
  if (path === '/rss.xml' || path === '/sitemap.xml') return fragment ? `"${path}" has no "#${fragment}" anchor` : null

  let parts: string[]
  try {
    parts = path.replace(/^\//, '').split('/').map(decodeURIComponent)
  } catch {
    return `"${href}" is not a valid URL`
  }
  const [first, second, extra] = parts
  if (!first || extra) return `"${path}" is not a route on this site`

  if (first === 'blog') {
    const headings = index.posts.get(second ?? '')
    if (!headings) return `no post at "/blog/${second ?? ''}"`
    return anchor(headings, `/blog/${second}`)
  }
  if (first === 'topics') return index.topics.has(second ?? '') ? null : `no topic "/topics/${second}"`
  if (first === 'tags') return index.tags.has(second ?? '') ? null : `no tag "/tags/${second}"`
  if (first === 'authors') return index.authors.has(second ?? '') ? null : `no author "/authors/${second}"`
  if (first === 'podcasts') return index.shows.has(second ?? '') ? null : `no show "/podcasts/${second}"`
  if (first === 'feeds' && second?.endsWith('.xml')) {
    return index.shows.has(second.slice(0, -4)) ? null : `no show feed "/feeds/${second}"`
  }
  return `"${path}" is not a route on this site`
}

export interface LinkProblem {
  slug: string
  href: string
  reason: string
}

/** Every internal link that would land on the 404 page. */
export function linkProblems(posts: Post[], index: SiteIndex): LinkProblem[] {
  const problems: LinkProblem[] = []
  for (const post of posts) {
    for (const href of bodyLinks(post)) {
      if (hasScheme(href) || href === '#') continue
      if (!href.startsWith('/') && !href.startsWith('#')) {
        problems.push({ slug: post.slug, href, reason: 'internal links must start with / (or be a full https URL)' })
        continue
      }
      const reason = problem(href, post, index)
      if (reason) problems.push({ slug: post.slug, href, reason })
    }
  }
  return problems
}
