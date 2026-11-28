import { POSTS } from './content/posts'
import { PHOTOS, TAG_ALIASES } from './content/schema'
import type { CategoryId, PhotoKey, Post } from './content/schema'

export { PHOTOS }
export type { Block, CategoryId, Cover, PhotoKey, Post, Section } from './content/schema'
export { LEGACY_POST_SLUGS, RETIRED_TOPICS, TAG_ALIASES, TAG_VOCABULARY } from './content/schema'
export { POSTS }

/*
  Site structure and editorial taxonomy: identity, authors, categories and the
  one newsletter placeholder. Posts are NOT here — they are authored as
  Markdown in content/posts/*.md and compiled into
  src/content/posts.generated.ts by `bun run content`.

  The blog is the Aclevo community's archive. It keeps the 25 posts restored
  from the original WordPress site (2017–2021), their original dates and their
  original bylines. Nothing here invents a person or a readership; the one
  newsletter entry is a labelled placeholder.
*/

// Imagery (PHOTOS, Cover, PhotoKey) lives in src/content/schema.ts.

export const SITE = {
  name: 'Aclevo Blog',
  wordmark: ['Aclevo', 'Blog'] as const,
  tagline: 'Writing from the Aclevo community on open source, Linux, games and privacy.',
  about:
    'Aclevo is a community building open-source software together, including Celestial, Project Astronomy, Bluecap and CSSheet. This blog keeps the community’s writing from 2017 to 2021, restored from the original site.',
  /** Default share-card image (Open Graph / Twitter) for pages without a cover photo. */
  shareImage: '/images/office.jpg',
  nav: [
    { to: '/blog', label: 'Blog' },
    { to: '/newsletters', label: 'Newsletter' },
  ],
  /** The real Aclevo destinations, as linked from www.aclevo.com. */
  links: [
    { label: 'aclevo.com', href: 'https://www.aclevo.com' },
    { label: 'GitHub', href: 'https://github.com/Aclevo' },
    { label: 'Discord', href: 'https://discord.gg/C6QVUKnJRq' },
    { label: 'Bluesky', href: 'https://bsky.app/profile/theoceanbreeze.aclevo.com' },
    { label: 'Mastodon', href: 'https://fosstodon.org/@TheOceanBreeze' },
  ],
}

// ---------------------------------------------------------------------------
export const CATEGORIES: { id: CategoryId; label: string; blurb: string }[] = [
  { id: 'games', label: 'Games & Play', blurb: 'Reviews, trailers and the games the community was playing.' },
  { id: 'software', label: 'Software & Tools', blurb: 'Linux, open-source tools and the software Aclevo builds.' },
  { id: 'privacy', label: 'Privacy & the Web', blurb: 'Tracking, platform policy and staying in control online.' },
  { id: 'company', label: 'Aclevo & Community', blurb: 'Announcements, milestones and where the project was going.' },
  { id: 'kitchen', label: 'Off the Clock', blurb: 'Recipes and the occasional detour away from the keyboard.' },
]

export const categoryLabel = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)?.label ?? id

// ---------------------------------------------------------------------------
export interface Author {
  id: string
  name: string
  role: string
  bio: string
  /** Avatar tint; avatars are initials unless `photo` is set. */
  tone: string
  photo?: PhotoKey
  links: { label: string; href: string }[]
}

/**
  The four bylines the archive actually carries. These are the names and
  handles the authors used on the original site; nothing here is a marketing
  persona. `lemonarchive` asked to be published as Anonymous.
*/
export const AUTHORS: Author[] = [
  {
    id: 'officialtcgmatt',
    name: 'TheCodingGuy',
    role: 'Staff Writer',
    bio: 'Writes about the software Aclevo builds, the tools it runs on, and the licensing that keeps it open.',
    tone: '#e6ecff',
    links: [],
  },
  {
    id: 'theoceanbreeze',
    name: 'TheOceanBreeze',
    role: 'Editor',
    bio: 'Ran the review desk and the video side: software, Linux and game reviews, plus the trailers.',
    tone: '#ffe9d9',
    links: [],
  },
  {
    id: 'jparchive',
    name: 'James Pennington',
    role: 'Contributor',
    bio: 'Long-time community member, writing about the projects and people around Aclevo.',
    tone: '#e3f6e8',
    links: [],
  },
  {
    id: 'lemonarchive',
    name: 'Anonymous',
    role: 'Contributor',
    bio: 'Reviews games and writes under a handle; the byline is the name they asked for.',
    tone: '#f0e6ff',
    links: [],
  },
]

export const authorById = (id: string) => AUTHORS.find((a) => a.id === id)

// ---------------------------------------------------------------------------
export interface Newsletter {
  id: string
  name: string
  cadence: string
  description: string
  tone: string
}

/**
  There is no newsletter yet. This is the one honest placeholder: no list, no
  subscriber count and no issue has ever been sent. The form is a demo that
  validates an address and saves nothing; B1 in TODO.md is the decision to
  connect a provider, not a claim that one exists.
*/
export const NEWSLETTERS: Newsletter[] = [
  {
    id: 'aclevo-blog',
    name: 'Aclevo Blog',
    cadence: 'Not sending yet',
    description: 'A short note when the community publishes something new. The newsletter is not connected yet; the form here is a demo.',
    tone: '#0b6cf2',
  },
]

// ---------------------------------------------------------------------------
// Posts. Authored as Markdown in content/posts/*.md; `bun run content`
// (scripts/build-content.ts) parses them into src/content/posts.generated.ts.
// Add a post by adding a file — no component or array to edit.
// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------
export const byDateDesc = (a: Post, b: Post) => b.date.localeCompare(a.date)
export const postBySlug = (slug: string) => POSTS.find((x) => x.slug === slug)
/** The lead story: an explicit `hero: true`, otherwise the newest post on the site. */
export const heroPost = () => POSTS.find((x) => x.hero) ?? [...POSTS].sort(byDateDesc)[0]

/**
  The featured rail. An explicit `featured:` order wins; by default it is the
  five newest posts after the lead story, so the homepage follows recency
  across the archive without anyone maintaining flags.
*/
export const featuredPosts = (n = 5) => {
  const explicit = POSTS.filter((x) => x.featured).sort((a, b) => (a.featured ?? 0) - (b.featured ?? 0))
  if (explicit.length) return explicit
  const lead = heroPost()
  return [...POSTS].sort(byDateDesc).filter((x) => x.slug !== lead?.slug).slice(0, n)
}
/**
  The most-read rail, in order, as slugs.

  It is empty on purpose: this site does not ship an analytics snippet, so it
  has no reader numbers and must not pretend to. Fill it from your analytics
  (top posts over whatever window you care about, best first) and the 404
  page's rail becomes a real "Most read" list; `mostReadPosts` ignores a slug
  that is not a published post, so a deleted article cannot leave a hole.
  Until then the rail is labelled "Start here" and shows editor picks — it is
  a reading suggestion, not a ranking.
*/
export const MOST_READ: string[] = []

/** Published posts from MOST_READ, in order, de-duplicated and capped. */
export function mostReadPosts(n = 3): Post[] {
  const posts: Post[] = []
  for (const slug of MOST_READ) {
    const post = postBySlug(slug)
    if (post && !posts.includes(post)) posts.push(post)
    if (posts.length === n) break
  }
  return posts
}

export const allTags = () => [...new Set(POSTS.flatMap((x) => x.tags))].sort()

export function relatedPosts(post: Post, n = 3): Post[] {
  return POSTS.filter((x) => x.slug !== post.slug)
    .map((x) => ({ x, score: (x.category === post.category ? 2 : 0) + x.tags.filter((t) => post.tags.includes(t)).length }))
    .sort((a, b) => b.score - a.score || byDateDesc(a.x, b.x))
    .slice(0, n)
    .map((r) => r.x)
}

export function readMinutes(post: Post): number {
  const words = post.body
    .map((b) => ('text' in b ? b.text : b.type === 'list' ? b.items.join(' ') : b.type === 'code' ? b.code : ''))
    .join(' ')
    .split(/\s+/).length
  return Math.max(3, Math.round(words / 220) + 2)
}

/** Ids for h2/h3 headings, shared by the article renderer and the table of contents. */
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export const tagSlug = (tag: string) => slugify(tag)
/**
  Tag URLs that no longer exist, and the page that now answers them.

  Every alias in `TAG_ALIASES` whose slug differs from its target's becomes a
  301, so the archive's `/tags/slushie-tutorial` still lands somewhere useful
  (`/tags/recipes`) instead of the 404 page. An alias that only fixes case
  ("software" → "Software") has the same slug and needs no redirect.
*/
export const RETIRED_TAGS: Record<string, string> = Object.fromEntries(
  Object.entries(TAG_ALIASES)
    .map(([from, to]): [string, string] => [tagSlug(from), tagSlug(to)])
    .filter(([from, to]) => from !== to),
)
export const tagFromSlug = (slug: string) => allTags().find((t) => tagSlug(t) === slug)
export const categoryById = (id: string) => CATEGORIES.find((c) => c.id === id)
export const postsInCategory = (id: CategoryId) => POSTS.filter((x) => x.category === id).sort(byDateDesc)
export const postsWithTag = (tag: string) => POSTS.filter((x) => x.tags.includes(tag)).sort(byDateDesc)
export const topicHref = (id: CategoryId) => `/topics/${id}`
export const tagHref = (tag: string) => `/tags/${tagSlug(tag)}`

/** Absolute image path for a post's share card: its photo, or the site default. */
export const shareImageFor = (post: Post) => ('photo' in post.cover ? PHOTOS[post.cover.photo] : SITE.shareImage)

// ---------------------------------------------------------------------------
// Pagination. Listings show PAGE_SIZE items and keep ?page= in the URL.
// ---------------------------------------------------------------------------
export const PAGE_SIZE = 6

export function paginate<T>(items: T[], page: number, size = PAGE_SIZE) {
  const pageCount = Math.max(1, Math.ceil(items.length / size))
  const current = Math.min(Math.max(1, page || 1), pageCount)
  return { items: items.slice((current - 1) * size, current * size), page: current, pageCount, total: items.length }
}
