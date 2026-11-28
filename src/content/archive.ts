/*
  Provenance for the WordPress archive.

  Twenty-five posts were restored from the original server (2017–2021) and keep
  their original publication dates and bylines. The rebuilt blog's own posts
  start in late 2025, so the date is a reliable split: nothing published before
  2022 came from this site's current run. `article` and the Worker's no-JS body
  both use this note, so the label cannot exist in one place and not the other,
  and the JSON-LD `datePublished` stays the original date either way.

  ARCHIVE.md records where these posts came from and which import damage is
  still outstanding; this module only decides how the page says so.
*/
import type { Post } from './schema'
import { longDate } from '../lib/format'

/** The rebuilt site's first post is from December 2025; the archive ends in July 2021. */
export const ARCHIVE_CUTOFF = '2022-01-01'

export const isArchivePost = (post: Post) => post.date < ARCHIVE_CUTOFF

/** `From the archive — first published March 22, 2017`, or null for a current post. */
export const archiveNote = (post: Post) => (isArchivePost(post) ? `From the archive — first published ${longDate(post.date)}` : null)
