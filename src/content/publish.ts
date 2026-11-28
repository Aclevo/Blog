/*
  When a post goes live.

  The generator (`scripts/build-content.ts`) filters through this, so a draft or
  a future-dated post is not in the generated module at all: no route, no feed
  entry, no sitemap URL. Staging is therefore a frontmatter flag and a date
  rather than a separate build.
*/
import type { Post } from './schema'

/** The comparison day, as `YYYY-MM-DD` in UTC — the same shape as `date`. */
export const today = (now: Date = new Date()): string => now.toISOString().slice(0, 10)

/**
  A post is live when it is not a draft and its date is today or earlier. A
  future date schedules it: the next build on or after that day publishes it.
*/
export const isPublished = (post: Pick<Post, 'draft' | 'date'>, on: string = today()): boolean =>
  !post.draft && post.date <= on
