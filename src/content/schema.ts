/*
  The shape of a post, shared by the content parser, the app and the Worker.
  Kept free of runtime imports so `content/posts.ts` can load without pulling
  the rest of the site in (the Worker imports the same data for feeds).
*/

// ---------------------------------------------------------------------------
// Imagery. Swap these paths for your own photography (originals in media/images;
// `bun run images` writes the shipped JPEG fallback plus the WebP and AVIF
// variants Cover.tsx asks for).
// A cover can also be generated art: { art: n } picks a gradient composition
// in components/Cover.tsx, so a post never needs an image file.
// ---------------------------------------------------------------------------
import { MEDIA } from './media.generated'

const BASE_PHOTOS = {
  office: '/images/office.jpg',
  app: '/images/app.jpg',
  type: '/images/type.jpg',
  abstract: '/images/abstract.jpg',
  campaign: '/images/campaign.jpg',
  flow: '/images/flow.jpg',
  portrait: '/images/portrait.jpg',
  studio: '/images/studio.jpg',
  stillLife: '/images/still-life.jpg',
  desk: '/images/desk.jpg',
} as const

/** The ten demo photos plus every image imported from the WordPress archive. */
export const PHOTOS: Record<string, string> = { ...BASE_PHOTOS, ...MEDIA }

export type PhotoKey = keyof typeof BASE_PHOTOS | string
/** `alt` is required and descriptive; `src/content/parse.ts` rejects an image without it. */
export type Cover = { photo: PhotoKey; alt: string } | { art: number; alt: string }

export const PHOTO_KEYS = Object.keys(PHOTOS) as PhotoKey[]

/*
  Topics are few and broad on purpose: the archive's 99 WordPress tags carry
  the detail, and a reader browsing "Games & Play" should not have to know
  that a game review was once filed under "Design". Order is the order the
  topic pickers use, so the archive's topics come first.
*/
export type CategoryId = 'games' | 'software' | 'privacy' | 'company' | 'kitchen' | 'marketing' | 'ai'
export const CATEGORY_IDS: CategoryId[] = ['games', 'software', 'privacy', 'company', 'kitchen', 'marketing', 'ai']

/** Topic ids that no longer exist, and where their URLs now point. */
export const RETIRED_TOPICS: Record<string, CategoryId> = { design: 'games', sales: 'marketing', service: 'marketing' }

/*
  Tags are a small vocabulary, not a keyword dump.

  The original WordPress posts carried 75 near-duplicate tags — four spellings
  of "pacman", four of "mario kart", "slushie tutorial" / "juice to slushie" /
  "drink to slushie" on one post — and every one of them generated a page with a
  single article, splitting the tag links across 75 dead ends. An alias maps the
  frontmatter tag to the tag the site actually uses; `canonicalTags` applies
  them when the content is built, so the Markdown keeps what the author wrote
  and the site serves the vocabulary below. Unlisted tags are kept as written,
  which is how the site's own posts keep their editorial tags (AI, Templates,
  Planning, …).

  Keys match exactly, including case, because "brand" (the archive's) and
  "Brand" (a site post's) are different tags that would otherwise collide on
  the same URL.
*/
export const TAG_VOCABULARY = [
  'AI',
  'Aclevo',
  'Blogging',
  'Brand',
  'Content',
  'Customer Service',
  'Email',
  'Games',
  'Leadership',
  'Loop',
  'Marketing',
  'Planning',
  'Privacy',
  'Recipes',
  'Sales',
  'Software',
  'Templates',
] as const

export const TAG_ALIASES: Record<string, string> = {
  // Company news: the archive tagged one story five ways.
  aclevo: 'Aclevo',
  'aclevo website update': 'Aclevo',
  'august update': 'Aclevo',
  'new wiki': 'Aclevo',
  'aclevo new years update': 'Aclevo',
  'aclevo 2021 update': 'Aclevo',
  'blog update': 'Aclevo',
  merger: 'Aclevo',
  agreement: 'Aclevo',
  // "brand" is the same tag as the site's "Brand", just lower-cased.
  brand: 'Brand',
  // Blogging about the web: four tags, one subject.
  website: 'Blogging',
  'static websites': 'Blogging',
  blog: 'Blogging',
  'dynamic websites': 'Blogging',
  // Software: reviews, the open-source licence piece, the Linux experiment and
  // the game-making tool are all software stories.
  software: 'Software',
  'office application': 'Software',
  'spreadsheet app': 'Software',
  'document app': 'Software',
  'freeoffice suite': 'Software',
  'neverware cloudready': 'Software',
  'chromebook on laptop': 'Software',
  'old laptop to chromebook': 'Software',
  'cloudready review': 'Software',
  lateralgm: 'Software',
  'game maker alternative': 'Software',
  'yoyo games alternative': 'Software',
  'open source game maker': 'Software',
  'open source': 'Software',
  license: 'Software',
  'gpl-3': 'Software',
  'arch linux experiments': 'Software',
  'removing pacman': 'Software',
  'pacman package manager': 'Software',
  'manjaro linux experiments': 'Software',
  // Game reviews: sixteen tags across four reviews.
  'video games': 'Games',
  'final fantasy xv': 'Games',
  'first impressions': 'Games',
  'squareenix games': 'Games',
  'maplestory 2': 'Games',
  'game review': 'Games',
  mmorpg: 'Games',
  '3d mmorpg game': 'Games',
  'mario kart tour': 'Games',
  'mario kart': 'Games',
  'android game': 'Games',
  'mario kart review': 'Games',
  'super smash bros': 'Games',
  'super smash bros ultimate review': 'Games',
  'super smash multiplayer': 'Games',
  'best latest super smash game': 'Games',
  // Two policy posts about two platforms.
  discord: 'Privacy',
  'discord update': 'Privacy',
  'discord new age requirement': 'Privacy',
  'discord advertisement data collection': 'Privacy',
  facebook: 'Privacy',
  'delete your account on facebook': 'Privacy',
  'why you should delete your facebook account': 'Privacy',
  'live without using facebook': 'Privacy',
  // Kitchen: two recipes tagged eight ways.
  'vegan milkshake': 'Recipes',
  'diary-free milkshake': 'Recipes',
  'milkshake with no ice cream': 'Recipes',
  'milkshake with frozen bananas': 'Recipes',
  'slushie tutorial': 'Recipes',
  'make your own slushie': 'Recipes',
  'drink to slushie': 'Recipes',
  'juice to slushie': 'Recipes',
}

/** The tag the site uses for `raw`; unlisted tags are kept as written. */
export const canonicalTag = (raw: string) => TAG_ALIASES[raw] ?? raw

/** A post's tags, aliased and de-duplicated, in the order they were written. */
export const canonicalTags = (tags: string[]) => [...new Set(tags.map(canonicalTag))]

export type Section = 'blog' | 'resources' | 'podcasts'
export const SECTIONS: Section[] = ['blog', 'resources', 'podcasts']

export type Block =
  | { type: 'p'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'quote'; text: string; cite?: string }
  | { type: 'image'; cover: Cover; caption?: string }
  | { type: 'code'; lang: string; filename?: string; code: string }
  | { type: 'callout'; tone: 'info' | 'tip' | 'warning'; title: string; text: string }
  | { type: 'list'; ordered?: boolean; items: string[] }
  | { type: 'stat'; items: { value: string; label: string }[] }

export interface Post {
  slug: string
  title: string
  dek: string
  category: CategoryId
  section: Section
  tags: string[]
  author: string
  /** ISO date (YYYY-MM-DD). A future date schedules the post. */
  date: string
  /** Staged: parsed and validated, but never published, even once its date passes. */
  draft?: boolean
  cover: Cover
  /** Shown in the "Featured Posts" rail on the home page, in this order. */
  featured?: number
  /** The home page hero. Exactly one post should set this. */
  hero?: boolean
  /** Podcasts only. */
  duration?: string
  body: Block[]
}
