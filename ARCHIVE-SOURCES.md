# Archive source audit

Audit date: 28 November 2026.

The canonical source for the 25 restored posts is the WordPress database in
`import/mysql.tar.gz`, not the Wayback Machine capture of the later Nuxt site.
That distinction matters: the Nuxt page for
`blogging-with-a-static-blog-static-vs-dynamic-websites` has a different heading
and paragraph wording, while the WordPress post matches the Markdown body. The
WordPress post is the text the authors published; the Nuxt page is a later
rendering with its own edits.

## Method

1. Extract `import/mysql.tar.gz` to a temporary directory and start the
   `aclevowp` datadir read-only under MariaDB 10.11 with networking disabled.
2. Query every `post_type = 'post'`, `post_status = 'publish'` row for its ID,
   original date, slug, title, excerpt and `post_content`.
3. Parse each post's HTML into text blocks (`p`, `h2`, `h3`, `h4`, `li`,
   `blockquote`, `figcaption`), ignoring Gutenberg comments.
4. Compare every source block with the generated post body by normalized token
   overlap. A block below 0.55 similarity was inspected by hand; image
   placeholders and link labels are expected to score low because Markdown
   representation differs from HTML.
5. Check every source slug against `POSTS` before comparing text.

The temporary database is not committed. The durable per-post record lives in
`src/content/archive-sources.ts`, with the WordPress IDs, original dates,
legacy slugs and audit counts checked by `tests/archive-sources.test.ts`.

## Result

All **25 published posts** are present in the site with the same slug. The audit
found **no missing body text**: every one of the 275 source blocks has a
counterpart in the Markdown. Nine blocks scored below the similarity threshold;
each is a representation difference, not lost prose:

- three May-update image captions are preserved as `[Image: …]` links because
  the image files did not survive;
- four link labels differ because Markdown links carry destinations that the
  text-only comparison cannot see;
- one August-update paragraph is split into a list in the Markdown, with the
  same sentences;
- one merger-agreement sentence adds the archive link as the caption says.

No post in the audit has an unaccounted-for paragraph, heading, list item or
quote. The WordPress source itself contains several of the typos and damaged
emphasis markers repaired in `ARCHIVE.md`; those are source-level errors, not
conversion losses. The audit therefore does **not** treat every token difference
as a reason to rewrite: repairs stay limited to the documented list.

## Per-post record

`Source blocks` is the number of non-trivial blocks compared. `Weak` is the
number of blocks below the similarity threshold; every one was inspected.

| Post | WP ID | Published | Source blocks | Weak | Finding |
| --- | ---: | --- | ---: | ---: | --- |
| `is-neverware-cloudready-for-your-laptop` | 107 | 2017-03-22 | 15 | 0 | clean |
| `how-to-be-anonymous-online-using-a-vpn` | 108 | 2017-03-26 | 19 | 0 | clean |
| `aclevo-is-leaving-youtube-but-why-outdated` | 99 | 2017-04-11 | 6 | 0 | clean |
| `discord-and-their-new-policies-how-they-affect-you` | 98 | 2017-05-01 | 10 | 0 | clean |
| `vegan-dairy-free-oreo-milkshake-ice-cream-optional` | 97 | 2017-05-13 | 7 | 1 | ingredient link label |
| `how-to-remove-your-facebook-why-you-should` | 96 | 2017-05-15 | 8 | 0 | clean |
| `artificial-intelligence-surveillance-is-on-the-rise` | 90 | 2018-03-15 | 11 | 0 | clean |
| `super-smash-bros-ultimate-review` | 89 | 2018-12-17 | 5 | 0 | clean |
| `aclevos-2019` | 88 | 2019-01-01 | 4 | 0 | clean |
| `baylandia-trailer-minecraft-town-by-scythal` | 87 | 2019-02-02 | 1 | 0 | clean |
| `landys-farm-the-trailer` | 86 | 2019-02-08 | 3 | 0 | clean |
| `lateralgm-an-open-source-alternative-to-gamemaker` | 82 | 2019-02-11 | 6 | 0 | clean |
| `blogging-with-a-static-blog-static-vs-dynamic-websites` | 81 | 2019-02-12 | 9 | 0 | clean; WordPress source has the split `**s**tatic` |
| `a-new-aclevo-the-may-update` | 80 | 2019-05-26 | 31 | 3 | image captions retained as dead image links |
| `review-gamemaker-studio-2` | 78 | 2019-05-27 | 4 | 0 | clean |
| `make-your-own-slushie-in-only-5-easy-steps` | 74 | 2019-06-14 | 8 | 0 | clean |
| `arch-linux-experiments-1-removing-pacman` | 76 | 2019-06-17 | 29 | 2 | link labels |
| `aclevo-live-more-the-august-update` | 72 | 2019-08-04 | 36 | 1 | source paragraph is a list in Markdown |
| `maplestory-2-game-review` | 70 | 2019-08-08 | 6 | 0 | clean |
| `freeoffice-suite-review` | 66 | 2019-09-11 | 9 | 1 | video link label |
| `mario-kart-tour-review` | 63 | 2019-10-15 | 4 | 0 | clean |
| `game-review-final-fantasy-xv-first-impressions` | 57 | 2021-03-19 | 6 | 0 | clean |
| `what-is-aclevo-in-2021` | 59 | 2021-03-20 | 5 | 0 | clean |
| `cobweb-development-aclevo-brand-merger-agreement` | 539 | 2021-06-26 | 27 | 1 | archive-copy link label |
| `ensuring-software-remains-free-the-gpl-license` | 558 | 2021-07-01 | 6 | 0 | clean |

## What the audit changes

Nothing in the Markdown was rewritten for this step. The audit establishes that
the remaining text problems are either documented editorial repairs or the
known dead-media work tracked in A4, so later cleanup can proceed without
guessing at missing source text.
