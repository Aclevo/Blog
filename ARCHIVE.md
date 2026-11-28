# The Aclevo archive

Twenty-five posts on this site were restored from the original Aclevo blog,
published between 22 March 2017 and 1 July 2021. They are not new writing: the
dates on them are the original publication dates, and the bylines are the ones
the authors used then (`theoceanbreeze`, `jparchive`, `lemonarchive`,
`officialtcgmatt`). The rebuild's own posts start in December 2025.

## Why the label exists

Every article published before 2022 carries **"From the archive — first
published <date>"** under its byline, in the page React renders and in the
HTML the Worker serves before any JavaScript runs
(`src/content/archive.ts`, used by `src/pages/Article.tsx` and
`src/worker/article-html.ts`). Without it, an undated-looking 2017 review sits
next to a 2026 post in the blog and in search results and reads as new. The
JSON-LD `datePublished` is the original date, so the schema, the visible date
and the label agree.

## What the import repaired

The posts came from a server disk image, not an export file
(`scripts/import-wordpress.ts`, documented in README). During that import:

- Gutenberg HTML was converted to Markdown, block by block, with conversion
  warnings collected in `import-report.md` on the machine that ran it.
- Covers and in-body images were copied from the WordPress uploads tree into
  `media/images/articles/` and given responsive variants by `bun run images`.
- One image that still resolved remotely (an Unsplash photo) was cached once and
  mapped in the importer's `REMOTE_MEDIA`.
- WordPress footnote markers pointing at `#<uuid>` block ids were dropped: the
  block ids never survive conversion, so those anchors were dead links
  (`scripts/wp-html.ts`, and the build-time link check from B12 catches a
  regression).
- Old permalinks (`/blog/YYYY/MM/DD/<postname>/`) 301 to the flat slug, and
  retired topic URLs 301 through `RETIRED_TOPICS`.
- Every image was given descriptive alt text, which `src/content/parse.ts`
  now enforces for posts written today as well.

## Known damage still in the text

The prose is kept as it was published, including the damage the old site's
exports carried. These are the repairs worth making, and none of them has been
done silently:

| Post | What is wrong | A repair would |
| --- | --- | --- |
| `blogging-with-a-static-blog-static-vs-dynamic-websites.md` | "There are multiple solutions for hosting modern static websites. Soalternative to Wordpressme even embed features…" — words were lost where the original had links. The NeoCities and Netlify links point at `web.archive.org/.../aclevo.xyz/blog/post/.../neocities.html`, a doubled path into an archived page. | Recover the sentence from the Wayback copy and link NeoCities and Netlify directly. |
| `discord-and-their-new-policies-how-they-affect-you.md` | `to comply with"**COPPA**", Discord will delete knowingly collect` — stray quotes and Markdown markers, a missing verb, and a contact link that is an archived Cloudflare email-protection page (the address itself is not recoverable from it). | Clean the sentence and either drop the dead contact link or point it at Discord's current support page. |
| `lateralgm-an-open-source-alternative-to-gamemaker.md` | The "here" link ends `.../lateralgm-gamemaker-os-alt/github.com/enigma-dev/enigma-dev.html`: two URLs were concatenated by the old site's link shortener. | Point it at `https://github.com/enigma-dev/enigma-dev`. |
| `make-your-own-slushie-in-only-5-easy-steps.md` | One inline link's text was replaced by its own archive URL, and the milkshake cross-link goes to a Wayback copy of our own post. | Use the link text from the archived page and point the cross-link at `/blog/vegan-dairy-free-oreo-milkshake-ice-cream-optional`. |

Link rot beyond the archive is C7's job: an external-link audit, run on demand,
that reports dead URLs instead of guessing at them.

## Policy

- The label is generated from the date, so it cannot drift from the post.
- Text is preserved as published. A repair is an edit to the `.md` file, checked
  by `bun run content` (links) and `bun run verify`, and the row above is
  removed when it is done.
- New posts are never backdated into the archive: a post dated before 2022 would
  be labelled as archive material, which is why the cutoff (and this file) says
  so out loud.
