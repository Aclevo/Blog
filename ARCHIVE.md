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

## Repairs made to the archive text

Four sentences were damaged by the old site's exports. They were repaired in
the Markdown files themselves, keeping the meaning and voice, and restoring the
original wording from the Wayback copy where one still exists:

| Post | Was | Now |
| --- | --- | --- |
| `blogging-with-a-static-blog-static-vs-dynamic-websites.md` | "Soalternative to Wordpressme even embed features…" (words dropped where links had been), with NeoCities and Netlify pointing at `web.archive.org/.../neocities.html` and `.../netlify.html`. | "Some even embed features into the website to make them more dynamic." — the sentence recovered from the archived page — with NeoCities and Netlify linked to `neocities.org` and `netlify.com`. |
| `discord-and-their-new-policies-how-they-affect-you.md` | `to comply with"**COPPA**", Discord will delete knowingly collect personal information`, plus a contact link to an archived Cloudflare email-protection page that hides the address. | `to comply with **COPPA**, Discord will delete or not knowingly collect personal information` — the missing "or not" restored — and "contact Discord staff" now points at `support.discord.com`. |
| `lateralgm-an-open-source-alternative-to-gamemaker.md` | "here" pointed at `.../lateralgm-gamemaker-os-alt/github.com/enigma-dev/enigma-dev.html`: two URLs concatenated by the old link shortener. | Points at `https://github.com/enigma-dev/enigma-dev`. |
| `make-your-own-slushie-in-only-5-easy-steps.md` | The milkshake cross-link went to a Wayback copy of our own post. | Points at `/blog/vegan-dairy-free-oreo-milkshake-ice-cream-optional`, which the build-time link check resolves. |

The table is checked twice: `bun run content`'s internal-link check resolves the
internal links, and `tests/archive.test.ts` asserts each repaired sentence and
link is in the served HTML for that route, and that the damaged fragments are
gone.

What is still not repaired: other external links in the archive still point at
`web.archive.org` (the Discord post has several). That is link rot rather than
text damage, and it belongs to C7 — an external-link audit, run on demand, that
reports dead URLs instead of guessing at them.

## Policy

- The label is generated from the date, so it cannot drift from the post.
- Text is preserved as published except where an export damaged it. A repair
  restores the wording in the `.md` file, is recorded in the table above with
  the original and the change, and is pinned by `tests/archive.test.ts` against
  the served HTML; `bun run content` checks the links and `bun run verify` runs
  the rest.
- New posts are never backdated into the archive: a post dated before 2022 would
  be labelled as archive material, which is why the cutoff (and this file) says
  so out loud.
