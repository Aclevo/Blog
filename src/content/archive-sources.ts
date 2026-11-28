/*
  Provenance for the restored archive, kept separate from the rendered posts so
  a test can fail if a post disappears from the record. The WordPress IDs and
  block counts come from the 28 November 2026 audit in ARCHIVE-SOURCES.md; the
  legacy slugs are the old Nuxt URLs that differ from the current slug.
*/

export const ARCHIVE_AUDIT_DATE = '2026-11-28'

export interface ArchiveSource {
  /** Current site slug, which is also the WordPress `post_name`. */
  slug: string
  /** WordPress `wp_posts.ID` from import/mysql.tar.gz. */
  wpId: number
  /** Original publication date, ISO. */
  date: string
  /** The old site's slug under /blog/post/, when it differed. */
  legacySlugs: string[]
  /** Non-trivial source blocks compared by the audit. */
  sourceBlocks: number
  /** Blocks that needed manual inspection because the Markdown differs. */
  weakBlocks: number
  /** Short audit result, not a substitute for the report. */
  review: string
}

export const ARCHIVE_SOURCES: readonly ArchiveSource[] = [
  { slug: 'is-neverware-cloudready-for-your-laptop', wpId: 107, date: '2017-03-22', legacySlugs: [], sourceBlocks: 15, weakBlocks: 0, review: 'clean' },
  { slug: 'how-to-be-anonymous-online-using-a-vpn', wpId: 108, date: '2017-03-26', legacySlugs: [], sourceBlocks: 19, weakBlocks: 0, review: 'clean' },
  { slug: 'aclevo-is-leaving-youtube-but-why-outdated', wpId: 99, date: '2017-04-11', legacySlugs: [], sourceBlocks: 6, weakBlocks: 0, review: 'clean' },
  { slug: 'discord-and-their-new-policies-how-they-affect-you', wpId: 98, date: '2017-05-01', legacySlugs: [], sourceBlocks: 10, weakBlocks: 0, review: 'clean' },
  { slug: 'vegan-dairy-free-oreo-milkshake-ice-cream-optional', wpId: 97, date: '2017-05-13', legacySlugs: [], sourceBlocks: 7, weakBlocks: 1, review: 'ingredient link label' },
  { slug: 'how-to-remove-your-facebook-why-you-should', wpId: 96, date: '2017-05-15', legacySlugs: [], sourceBlocks: 8, weakBlocks: 0, review: 'clean' },
  { slug: 'artificial-intelligence-surveillance-is-on-the-rise', wpId: 90, date: '2018-03-15', legacySlugs: [], sourceBlocks: 11, weakBlocks: 0, review: 'clean' },
  { slug: 'super-smash-bros-ultimate-review', wpId: 89, date: '2018-12-17', legacySlugs: [], sourceBlocks: 5, weakBlocks: 0, review: 'clean' },
  { slug: 'aclevos-2019', wpId: 88, date: '2019-01-01', legacySlugs: [], sourceBlocks: 4, weakBlocks: 0, review: 'clean' },
  { slug: 'baylandia-trailer-minecraft-town-by-scythal', wpId: 87, date: '2019-02-02', legacySlugs: [], sourceBlocks: 1, weakBlocks: 0, review: 'clean' },
  { slug: 'landys-farm-the-trailer', wpId: 86, date: '2019-02-08', legacySlugs: [], sourceBlocks: 3, weakBlocks: 0, review: 'clean' },
  { slug: 'lateralgm-an-open-source-alternative-to-gamemaker', wpId: 82, date: '2019-02-11', legacySlugs: ['lateralgm-gamemaker-os-alt'], sourceBlocks: 6, weakBlocks: 0, review: 'clean' },
  { slug: 'blogging-with-a-static-blog-static-vs-dynamic-websites', wpId: 81, date: '2019-02-12', legacySlugs: [], sourceBlocks: 9, weakBlocks: 0, review: 'clean; source has split bold' },
  { slug: 'a-new-aclevo-the-may-update', wpId: 80, date: '2019-05-26', legacySlugs: [], sourceBlocks: 31, weakBlocks: 3, review: 'three dead image captions retained as text' },
  { slug: 'review-gamemaker-studio-2', wpId: 78, date: '2019-05-27', legacySlugs: [], sourceBlocks: 4, weakBlocks: 0, review: 'clean' },
  { slug: 'make-your-own-slushie-in-only-5-easy-steps', wpId: 74, date: '2019-06-14', legacySlugs: [], sourceBlocks: 8, weakBlocks: 0, review: 'clean' },
  { slug: 'arch-linux-experiments-1-removing-pacman', wpId: 76, date: '2019-06-17', legacySlugs: [], sourceBlocks: 29, weakBlocks: 2, review: 'link labels' },
  { slug: 'aclevo-live-more-the-august-update', wpId: 72, date: '2019-08-04', legacySlugs: [], sourceBlocks: 36, weakBlocks: 1, review: 'source paragraph is a list in Markdown' },
  { slug: 'maplestory-2-game-review', wpId: 70, date: '2019-08-08', legacySlugs: [], sourceBlocks: 6, weakBlocks: 0, review: 'clean' },
  { slug: 'freeoffice-suite-review', wpId: 66, date: '2019-09-11', legacySlugs: [], sourceBlocks: 9, weakBlocks: 1, review: 'video link label' },
  { slug: 'mario-kart-tour-review', wpId: 63, date: '2019-10-15', legacySlugs: [], sourceBlocks: 4, weakBlocks: 0, review: 'clean' },
  { slug: 'game-review-final-fantasy-xv-first-impressions', wpId: 57, date: '2021-03-19', legacySlugs: [], sourceBlocks: 6, weakBlocks: 0, review: 'clean' },
  { slug: 'what-is-aclevo-in-2021', wpId: 59, date: '2021-03-20', legacySlugs: [], sourceBlocks: 5, weakBlocks: 0, review: 'clean' },
  { slug: 'cobweb-development-aclevo-brand-merger-agreement', wpId: 539, date: '2021-06-26', legacySlugs: [], sourceBlocks: 27, weakBlocks: 1, review: 'archive-copy link label' },
  { slug: 'ensuring-software-remains-free-the-gpl-license', wpId: 558, date: '2021-07-01', legacySlugs: [], sourceBlocks: 6, weakBlocks: 0, review: 'clean' },
]

/** Old Nuxt slug -> current slug, generated from the manifest above. */
export const LEGACY_POST_SLUGS: Record<string, string> = Object.fromEntries(
  ARCHIVE_SOURCES.flatMap((source) => source.legacySlugs.map((old) => [old, source.slug])),
)
