/*
  R14: the old site's URL shapes that are still linked from search results and
  elsewhere. The post aliases and the WordPress date permalinks were already
  handled in the Worker; this is the one-time table for the rest.

  Provenance: the seven category slugs below are the complete set the Wayback
  CDX index returns for `aclevo.xyz/blog/category/*` (queried 29 November 2026),
  plus the feed URLs it captured. There is no cron and no runtime lookup: this
  is a fixed table, checked against the site's live routes by
  `tests/legacy-urls.test.ts`.

  The mapping is editorial, because the old WordPress categories do not map
  one-to-one onto the rebuilt topics. `my-true-soulmate` and `salfes-life` have
  no surviving posts in this archive, so their category pages send a reader to
  the blog index rather than to an unrelated topic.
*/

/** Old WordPress category slug -> the page that now covers it. */
export const LEGACY_CATEGORY_SLUGS: Record<string, string> = {
  'aclevo-blogs': '/topics/company',
  games: '/topics/games',
  privacy: '/topics/privacy',
  technology: '/topics/software',
  'my-true-soulmate': '/blog',
  'salfes-life': '/blog',
  uncategorized: '/blog',
}

/**
  Old feed URLs, normalised without a trailing slash. WordPress served `/feed/`
  and its variants; the earlier Nuxt site also exposed `/feed.xml` and
  `/feeds/all.atom.xml`. All of them are the same 25-post feed.
*/
export const LEGACY_FEED_PATHS: readonly string[] = [
  '/feed',
  '/feed.xml',
  '/feed/rss',
  '/feed/atom',
  '/feeds/all.atom.xml',
  '/rss',
  '/atom.xml',
]

/** The current feed every legacy feed URL points at. */
export const FEED_TARGET = '/rss.xml'
