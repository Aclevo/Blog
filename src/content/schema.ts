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
