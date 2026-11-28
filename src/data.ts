import { POSTS } from './content/posts'
import { PHOTOS, TAG_ALIASES } from './content/schema'
import type { CategoryId, Cover, PhotoKey, Post } from './content/schema'

export { PHOTOS }
export type { Block, CategoryId, Cover, PhotoKey, Post, Section } from './content/schema'
export { RETIRED_TOPICS, TAG_ALIASES, TAG_VOCABULARY } from './content/schema'
export { POSTS }

/*
  Site structure and editorial taxonomy: site identity, authors, categories,
  newsletters, resources, shows and episodes. Posts are NOT here — they are
  authored as Markdown in content/posts/*.md and compiled into
  src/content/posts.generated.ts by `bun run content`.

  A post body is a list of blocks; the article page renders each block type
  with its own component (see components/Blocks). Inline text supports
  **bold**, `code` and [links](https://example.com).
*/

// Imagery (PHOTOS, Cover, PhotoKey) lives in src/content/schema.ts.

export const SITE = {
  name: 'Aclevo Blog',
  wordmark: ['Aclevo', 'Blog'] as const,
  tagline: 'Stories, notes and deep dives from the Aclevo open source community.',
  /** Default share-card image (Open Graph / Twitter) for pages without a cover photo. */
  shareImage: '/images/office.jpg',
  nav: [
    { to: '/blog', label: 'Blog' },
    { to: '/newsletters', label: 'Newsletters' },
    { to: '/resources', label: 'Resources' },
    { to: '/podcasts', label: 'Podcasts' },
  ],
}

// ---------------------------------------------------------------------------
export const CATEGORIES: { id: CategoryId; label: string; blurb: string }[] = [
  { id: 'games', label: 'Games & Play', blurb: 'Reviews, trailers and the worlds the community builds.' },
  { id: 'software', label: 'Software & Tools', blurb: 'Suites, editors and the open-source stack we actually run.' },
  { id: 'privacy', label: 'Privacy & the Web', blurb: 'Tracking, platform policy and staying anonymous online.' },
  { id: 'company', label: 'Aclevo & Community', blurb: 'Announcements, milestones and where the project is going.' },
  { id: 'kitchen', label: 'Off the Clock', blurb: 'Recipes and the occasional detour away from the keyboard.' },
  { id: 'marketing', label: 'Marketing', blurb: 'Plans, campaigns and brand work that compounds.' },
  { id: 'ai', label: 'AI', blurb: 'How teams actually put AI to work, with data.' },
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

export const AUTHORS: Author[] = [
  {
    id: 'jessica-martinez',
    name: 'Jessica Martinez',
    role: 'Chief Marketing Officer',
    bio: 'Jessica leads marketing at Aclevo and hosts the Loop podcast. She has spent fifteen years building brands that people actually talk about, and now spends most of her time on how humans and AI share the work.',
    tone: '#dbe8ff',
    photo: 'portrait',
    links: [
      { label: 'LinkedIn', href: 'https://www.linkedin.com' },
      { label: 'X', href: 'https://x.com' },
    ],
  },
  {
    id: 'lipsa-das',
    name: 'Lipsa Das',
    role: 'Senior Content Strategist',
    bio: 'Lipsa writes about AI in marketing and runs our annual State of AI survey. Before Aclevo she built content programs for three B2B startups.',
    tone: '#ffe3d6',
    links: [{ label: 'LinkedIn', href: 'https://www.linkedin.com' }],
  },
  {
    id: 'jay-fuchs',
    name: 'Jay Fuchs',
    role: 'Sales Editor',
    bio: 'Jay covers sales strategy, outreach and the tools reps really use. He was a quota-carrying AE for six years and still remembers every lost deal.',
    tone: '#dff3e7',
    links: [{ label: 'LinkedIn', href: 'https://www.linkedin.com' }],
  },
  {
    id: 'rebecca-riserbato',
    name: 'Rebecca Riserbato',
    role: 'Marketing Writer',
    bio: 'Rebecca writes the plans, templates and checklists that marketers bookmark. She believes every good campaign starts on a single page.',
    tone: '#f1e3ff',
    links: [{ label: 'Website', href: 'https://example.com' }],
  },
  {
    id: 'diego-alamir',
    name: 'Diego Alamir',
    role: 'Customer Experience Lead',
    bio: 'Diego writes about service, support operations and customer journeys, and co-hosts the Frontline podcast with real support teams.',
    tone: '#fff1c9',
    links: [{ label: 'LinkedIn', href: 'https://www.linkedin.com' }],
  },
  {
    id: 'amy-rigby',
    name: 'Amy Rigby',
    role: 'Design Editor',
    bio: 'Amy is a product designer turned editor. She covers UX, design systems and the reviews that make interfaces better.',
    tone: '#d9f2f6',
    links: [
      { label: 'Dribbble', href: 'https://dribbble.com' },
      { label: 'Website', href: 'https://example.com' },
    ],
  },
  // Authors carried over from the WordPress archive.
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
    bio: 'Runs the review desk and the video side: software, Linux and game reviews, plus the trailers.',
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
  readers: string
  tone: string
}

export const NEWSLETTERS: Newsletter[] = [
  { id: 'the-hub', name: 'The Hub', cadence: 'Weekly, Tuesdays', description: 'The five best things we published this week, plus one chart worth stealing.', readers: '412k readers', tone: '#0b6cf2' },
  { id: 'ai-in-practice', name: 'AI in Practice', cadence: 'Weekly, Thursdays', description: 'Real workflows from teams using AI at work. No hype, just prompts, tools and results.', readers: '186k readers', tone: '#7c3aed' },
  { id: 'pipeline', name: 'Pipeline', cadence: 'Every other Monday', description: 'Sales plays, email templates and the numbers behind them, from Jay Fuchs.', readers: '98k readers', tone: '#0f8a5f' },
  { id: 'the-crit', name: 'The Crit', cadence: 'Monthly', description: 'One product teardown a month, annotated by our design editor.', readers: '64k readers', tone: '#e2553b' },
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
  across the whole site — imported archive and site posts alike — without
  anyone maintaining flags.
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

// ---------------------------------------------------------------------------
// Resources: downloadable templates and guides. Downloads are gated by a
// short form that POSTs to the Worker (/api/resources/:id/download), which
// returns a short-lived link to the file route (/api/resources/:id/file).
// The files themselves are generated by the Worker from `outline`; point
// `file` at real files in public/ or R2 when you have them.
// ---------------------------------------------------------------------------
export type ResourceType = 'template' | 'guide' | 'checklist' | 'ebook' | 'toolkit'

export const RESOURCE_TYPES: { id: ResourceType; label: string; plural: string }[] = [
  { id: 'template', label: 'Template', plural: 'Templates' },
  { id: 'guide', label: 'Guide', plural: 'Guides' },
  { id: 'checklist', label: 'Checklist', plural: 'Checklists' },
  { id: 'ebook', label: 'Ebook', plural: 'Ebooks' },
  { id: 'toolkit', label: 'Toolkit', plural: 'Toolkits' },
]

export interface Resource {
  id: string
  title: string
  description: string
  type: ResourceType
  category: CategoryId
  /** What the reader gets, e.g. "Google Sheets" or "PDF, 24 pages". */
  format: string
  /** Downloaded file name and type. */
  file: { name: string; mime: string }
  cover: Cover
  downloads: number
  date: string
  isNew?: boolean
  /** Lines the Worker writes into the generated file. */
  outline: string[]
  /** An article that walks through it. */
  post?: string
}

export const RESOURCES: Resource[] = [
  {
    id: 'marketing-plan-template',
    title: 'Marketing plan template',
    description: 'The one-page plan from our marketing plan guide: goals, audience, channels, budget and a 90-day calendar.',
    type: 'template',
    category: 'marketing',
    format: 'CSV sample',
    file: { name: 'marketing-plan-template.csv', mime: 'text/csv' },
    cover: { art: 2, alt: 'Abstract path connecting four milestones' },
    downloads: 48210,
    date: '2026-02-11',
    isNew: true,
    outline: ['Section,Owner,Due,Status', 'Goals,,,', 'Audience,,,', 'Channels,,,', 'Budget,,,', '90-day calendar,,,'],
    post: 'outstanding-marketing-plan',
  },
  {
    id: 'sales-plan-kit',
    title: 'Sales plan kit with 10 examples',
    description: 'Territory, quota and pipeline worksheets plus ten annotated sales plans from real teams.',
    type: 'toolkit',
    category: 'marketing',
    format: 'Markdown sample',
    file: { name: 'sales-plan-kit.md', mime: 'text/markdown' },
    cover: { photo: 'desk', alt: 'A tidy desk with a lamp' },
    downloads: 31877,
    date: '2026-01-04',
    outline: ['Territory worksheet', 'Quota calculator', 'Pipeline coverage model', 'Ten annotated example plans'],
    post: 'how-to-create-a-sales-plan',
  },
  {
    id: 'ai-content-playbook',
    title: 'The AI content playbook',
    description: 'How 1,350 marketers use AI for briefs, drafts and edits, with the review steps they refuse to skip.',
    type: 'ebook',
    category: 'ai',
    format: 'Markdown sample',
    file: { name: 'ai-content-playbook.md', mime: 'text/markdown' },
    cover: { art: 3, alt: 'Abstract gradient waves' },
    downloads: 62034,
    date: '2026-02-14',
    isNew: true,
    outline: ['Chapter 1: Where AI helps, and where it hurts', 'Chapter 2: Briefs that produce good drafts', 'Chapter 3: The human review step', 'Chapter 4: Measuring quality'],
    post: 'marketers-using-ai-generated-content',
  },
  {
    id: 'campaign-launch-checklist',
    title: 'Campaign launch checklist',
    description: '32 checks for launch week, from UTMs to the correction email you hope never to send.',
    type: 'checklist',
    category: 'marketing',
    format: 'Markdown sample',
    file: { name: 'campaign-launch-checklist.md', mime: 'text/markdown' },
    cover: { photo: 'campaign', alt: 'A bright orange jacket on a green wall' },
    downloads: 22950,
    date: '2025-12-02',
    outline: ['[ ] Every link has UTMs', '[ ] Every image has alt text', '[ ] Mobile previews checked', '[ ] Owner named for replies'],
    post: 'campaign-launch-checklist',
  },
  {
    id: 'customer-journey-map',
    title: 'Customer journey map template',
    description: 'Map stages, touchpoints, emotions and owners on one canvas. Includes a filled-in B2B example.',
    type: 'template',
    category: 'marketing',
    format: 'CSV sample',
    file: { name: 'customer-journey-map.csv', mime: 'text/csv' },
    cover: { art: 4, alt: 'Abstract chart-like composition' },
    downloads: 27412,
    date: '2025-10-09',
    outline: ['Stage,Touchpoint,Customer goal,Emotion,Owner', 'Aware,,,,', 'Consider,,,,', 'Buy,,,,', 'Use,,,,', 'Advocate,,,,'],
    post: 'customer-journey-map',
  },
  {
    id: 'brand-voice-workbook',
    title: 'Brand voice workbook',
    description: 'Three contrasts, ten rewrites and a list of words you never use. Fill it in with your team in an hour.',
    type: 'guide',
    category: 'marketing',
    format: 'Markdown sample',
    file: { name: 'brand-voice-workbook.md', mime: 'text/markdown' },
    cover: { photo: 'type', alt: 'Close-up of printed type' },
    downloads: 15308,
    date: '2026-02-03',
    outline: ['We are ___, not ___ (x3)', 'Ten before-and-after rewrites', 'Words we never use', 'The one-line test'],
    post: 'brand-voice-guide',
  },
  {
    id: 'cold-email-swipe-file',
    title: '17 cold email templates',
    description: 'Short, specific openers for trigger events, referrals, follow-ups and the breakup email.',
    type: 'template',
    category: 'marketing',
    format: 'Markdown sample',
    file: { name: 'cold-email-templates.md', mime: 'text/markdown' },
    cover: { art: 1, alt: 'Abstract grid of colored tiles' },
    downloads: 40116,
    date: '2026-01-30',
    outline: ['Subject: {company} + {your company}', 'Hi {first_name}, saw {trigger}.', 'Worth a 15-minute look next week?'],
    post: 'cold-email-templates',
  },
  {
    id: 'ux-review-checklist',
    title: 'UX review checklist',
    description: 'The 40 questions our design editor asks in every product crit, grouped by flow.',
    type: 'checklist',
    category: 'marketing',
    format: 'Markdown sample',
    file: { name: 'ux-review-checklist.md', mime: 'text/markdown' },
    cover: { photo: 'app', alt: 'A phone showing an app interface' },
    downloads: 12044,
    date: '2025-09-07',
    outline: ['[ ] Can a new user finish the main task without help?', '[ ] Is every error recoverable?', '[ ] Does it work with a keyboard alone?'],
    post: 'ux-design-examples',
  },
  {
    id: 'design-tokens-starter',
    title: 'Design tokens starter kit',
    description: 'Colour, type, spacing and radius tokens with a naming guide, ready to paste into CSS or Figma.',
    type: 'toolkit',
    category: 'marketing',
    format: 'CSS sample',
    file: { name: 'tokens.css', mime: 'text/css' },
    cover: { art: 5, alt: 'Abstract grid composition in rose tones' },
    downloads: 9821,
    date: '2026-01-12',
    outline: [':root {', '  --color-accent: #0b6cf2;', '  --radius-card: 12px;', '  --space-4: 16px;', '}'],
    post: 'design-systems-at-scale',
  },
  {
    id: 'churn-metrics-dashboard',
    title: 'Churn early-warning dashboard',
    description: 'The seven leading service metrics in one sheet, with weekly targets and a churn-risk score.',
    type: 'template',
    category: 'marketing',
    format: 'CSV sample',
    file: { name: 'churn-dashboard.csv', mime: 'text/csv' },
    cover: { art: 4, alt: 'Abstract bar chart' },
    downloads: 7310,
    date: '2026-01-26',
    outline: ['Metric,This week,Target,Trend', 'Repeat contact rate,,,', 'Time to resolution,,,', 'Silent accounts,,,'],
    post: 'service-metrics-that-matter',
  },
  {
    id: 'state-of-ai-2026',
    title: 'State of AI in marketing 2026',
    description: 'The full survey report: adoption, budgets, team structure and the tasks marketers took back from AI.',
    type: 'ebook',
    category: 'ai',
    format: 'Markdown sample',
    file: { name: 'state-of-ai-2026.md', mime: 'text/markdown' },
    cover: { photo: 'abstract', alt: 'Abstract coloured shapes' },
    downloads: 54980,
    date: '2026-01-21',
    outline: ['Key findings', 'Adoption by team size', 'Budgets', 'What marketers took back from AI'],
  },
  {
    id: 'prompt-library',
    title: 'Marketer\'s prompt library',
    description: 'Fifty prompts for briefs, drafts and edits, organized by task and written to sit next to your voice guide.',
    type: 'guide',
    category: 'ai',
    format: 'Markdown sample',
    file: { name: 'prompt-library.md', mime: 'text/markdown' },
    cover: { art: 3, alt: 'Abstract gradient lines' },
    downloads: 36702,
    date: '2026-02-10',
    outline: ['Briefing prompts', 'Drafting prompts', 'Editing prompts'],
    post: 'prompt-library-for-marketers',
  },
]

export const resourceById = (id: string) => RESOURCES.find((r) => r.id === id)
export const resourceTypeLabel = (t: ResourceType) => RESOURCE_TYPES.find((x) => x.id === t)?.label ?? t

// ---------------------------------------------------------------------------
// Podcasts: shows and their episodes. An episode can link to a show-notes
// post (`post`). Set `audio` to an MP3 URL when you have real audio.
// ---------------------------------------------------------------------------
export interface Show {
  id: string
  name: string
  tagline: string
  description: string
  hosts: string[]
  cadence: string
  cover: Cover
  /** Podcast-directory links. Empty while no audio ships, so the UI cannot
      claim distribution that does not exist. */
  links?: { label: string; href: string }[]
}

export const SHOWS: Show[] = [
  {
    id: 'loop',
    name: 'Loop',
    tagline: 'Humans and AI, working it out together.',
    description: 'Jessica Martinez talks with marketers, writers and operators about what changes when AI joins the team, and what never should.',
    hosts: ['jessica-martinez', 'lipsa-das'],
    cadence: 'Every other Wednesday',
    cover: { photo: 'campaign', alt: 'An orange jacket against a green wall' },

  },
  {
    id: 'frontline',
    name: 'Frontline',
    tagline: 'Stories from the support queue.',
    description: 'Diego Alamir and real support teams on the moments customers remember, and how to make more of them.',
    hosts: ['diego-alamir'],
    cadence: 'Monthly',
    cover: { photo: 'portrait', alt: 'A person facing a wall lit by a beam of sunlight' },

  },
]

export interface Episode {
  id: string
  show: string
  number: number
  title: string
  description: string
  date: string
  minutes: number
  post?: string
  audio?: string
}

const ep = (show: string, number: number, title: string, date: string, minutes: number, description: string, post?: string): Episode => ({
  id: `${show}-${number}`,
  show,
  number,
  title,
  date,
  minutes,
  description,
  post,
})

export const EPISODES: Episode[] = [
  ep('loop', 42, 'Keeping the human touch in an AI-first team', '2026-02-12', 48, 'Three content leads on the tasks they handed to AI, the ones they took back, and how they measure quality now.', 'loop-podcast-human-touch'),
  ep('loop', 41, 'Briefs got longer, drafts got shorter', '2026-01-29', 41, 'Why the best AI-assisted teams spend more time on the brief than on the draft.'),
  ep('loop', 40, 'The 2026 State of AI survey, unpacked', '2026-01-15', 52, 'Lipsa Das walks through the numbers behind our annual survey of 1,350 marketers.'),
  ep('loop', 39, 'Voice guides for machines', '2026-01-01', 37, 'How to write a brand voice guide that a model can actually follow.'),
  ep('loop', 38, 'Who reviews the robot?', '2025-12-18', 44, 'Designing a review step that catches confident mistakes without slowing everyone down.'),
  ep('loop', 37, 'AI in the sales handoff', '2025-12-04', 39, 'Jay Fuchs joins to talk about AI-written follow-ups and where reps draw the line.'),
  ep('loop', 36, 'Measuring content quality', '2025-11-20', 46, 'Beyond traffic: the quality signals our editors track every week.'),
  ep('loop', 35, 'The first 90 days of an AI rollout', '2025-11-06', 50, 'A playbook for introducing AI tools to a team that is skeptical, and right to be.'),
  ep('frontline', 18, 'Support is the new marketing', '2026-01-08', 36, 'Why the best brand moments now happen in the support queue.', 'support-is-the-new-marketing'),
  ep('frontline', 17, 'The shareable reply', '2025-12-10', 33, 'What makes a customer screenshot a support reply and post it, in a good way.'),
  ep('frontline', 16, 'Silent accounts', '2025-11-12', 29, 'When a busy customer stops filing tickets, it is usually not good news.'),
  ep('frontline', 15, 'Hiring for empathy', '2025-10-15', 41, 'Interview questions that find people who stay calm with an upset customer.'),
]

/**
  Whether any episode actually has audio. Nothing ships with an `audio` URL, so
  this is false and every playback surface is labelled a preview — the one
  source of truth for that claim, in the player, the feed and the tests.
*/
export const hasPlayableAudio = () => EPISODES.some((e) => Boolean(e.audio))

export const showById = (id: string) => SHOWS.find((s) => s.id === id)
export const episodeById = (id: string) => EPISODES.find((e) => e.id === id)
export const episodesOf = (show: string) => EPISODES.filter((e) => e.show === show).sort((a, b) => b.date.localeCompare(a.date))
export const latestEpisodes = (n = 4) => [...EPISODES].sort((a, b) => b.date.localeCompare(a.date)).slice(0, n)
