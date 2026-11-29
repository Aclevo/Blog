# The Aclevo archive

Twenty-five posts on this site were restored from the original Aclevo blog,
published between 22 March 2017 and 1 July 2021. They are not new writing: the
dates on them are the original publication dates, and the bylines are the ones
the authors used then (`theoceanbreeze`, `jparchive`, `lemonarchive`,
`officialtcgmatt`). The five demo posts that briefly followed the archive were
removed in the 28 November 2026 credibility pass; the site now ships only these
25 restored posts.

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

These passages were damaged by the old site's exports or the conversion, or
carried clear typos from publication. They were repaired in the Markdown files
themselves, keeping the meaning and voice, and restoring the original wording
from the Wayback copy where one still exists:

| Post | Was | Now |
| --- | --- | --- |
| `blogging-with-a-static-blog-static-vs-dynamic-websites.md` | "Soalternative to Wordpressme even embed features…" (words dropped where links had been), with NeoCities and Netlify pointing at `web.archive.org/.../neocities.html` and `.../netlify.html`. Later, `**s**tatic` split a bold word, the Buster sentence's markers collapsed into `*Buster**. **Buster takes*a snapshot of your*Ghost…*`, and `SmashingMagzine` / `it's pros and it's cons` were misspelled. | "Some even embed features into the website to make them more dynamic." — the sentence recovered from the archived page — with NeoCities and Netlify linked to `neocities.org` and `netlify.com`. The later passage reads `**static**`, the stray Buster markers are gone, and the spellings are `Smashing Magazine` and `its pros and its cons`. |
| `discord-and-their-new-policies-how-they-affect-you.md` | `to comply with"**COPPA**", Discord will delete knowingly collect personal information`, plus a contact link to an archived Cloudflare email-protection page that hides the address. The same post said `their The Privacy Policy` and `report message that have offended you`. | `to comply with **COPPA**, Discord will delete or not knowingly collect personal information` — the missing "or not" restored — and "contact Discord staff" now points at `support.discord.com`. The duplicate article is gone (`their Privacy Policy`), and the verb agrees (`report messages that have offended you`). |
| `lateralgm-an-open-source-alternative-to-gamemaker.md` | "here" pointed at `.../lateralgm-gamemaker-os-alt/github.com/enigma-dev/enigma-dev.html`: two URLs concatenated by the old link shortener. | Points at `https://github.com/enigma-dev/enigma-dev`. |
| `make-your-own-slushie-in-only-5-easy-steps.md` | The milkshake cross-link went to a Wayback copy of our own post. | Points at `/blog/vegan-dairy-free-oreo-milkshake-ice-cream-optional`, which the build-time link check resolves. |
| `ensuring-software-remains-free-the-gpl-license.md` | The header said `Cob:webAclevo` and `to th[e GNU General Public…`; the body said `to th[e GNU General Public License 3.0](…)`, so the link began at `e GNU…`. | The header reads `Cob:web-Aclevo` and `to the GNU General Public License…`; the body links `[the GNU General Public License 3.0](https://opensource.org/license/gpl-3-0)`. |
| `cobweb-development-aclevo-brand-merger-agreement.md` | The header said `Cob:webAclevo agreement`, and the body said `The CobwebAclevo Twitter`. | The header reads `Cob:web-Aclevo agreement`, and the body reads `The Cobweb-Aclevo Twitter`. |
| `how-to-remove-your-facebook-why-you-should.md` | `go to[the Delete Account Pag](…)e.` — no space before the link, and the final `e` sat outside the label. | `go to [the Delete Account Page](…).` — the whole name is linked. |
| `mario-kart-tour-review.md` | `…free-#)or chancing` and `easy to[get rubies…` — links glued to the following and preceding words. | Spaces restored on both sides: `…free-#) or chancing` and `easy to [get rubies…`. |
| `discord-and-their-new-policies-how-they-affect-you.md` | `…and the[terms of service](…)` — no space before the link. | `…and the [terms of service](…)`. |
| `freeoffice-suite-review.md` | `…features.](…)In the end` — no space after the link. | `…features.](…) In the end`. |
| `aclevo-live-more-the-august-update.md` | `it may co-hosted as well` — the passive is missing its auxiliary. | `it may be co-hosted as well`. |
| `lateralgm-an-open-source-alternative-to-gamemaker.md` | `features that Game Maker for free` — the verb is missing; `Consumers should this alternative first` — the verb is missing too. | `features that Game Maker offers for free`; `Consumers should try this alternative first`. |
| `maplestory-2-game-review.md` | `a MMORPG` — wrong indefinite article before a vowel sound. | `an MMORPG`. |
| `arch-linux-experiments-1-removing-pacman.md` | `**pacman**myself` and `**pacman.**Read` glued emphasis to the next word; `warns that is designated at a HoldPkg` dropped two words; `When do you remove it` carried a stray "do". | `**pacman** myself`, `**pacman.** Read`, `warns that it is designated as a HoldPkg`, and `When you remove it`. |
| `game-review-final-fantasy-xv-first-impressions.md` | `slightly dummed down`. | `slightly dumbed down`. |
| `a-new-aclevo-the-may-update.md` | `on time and profesionally`, `feedback form our fans`, and `leaving there three official Owners`. | `on time and professionally`, `feedback from our fans`, and `leaving their three official Owners`. |
| `aclevo-live-more-the-august-update.md` | `for it's President, Vice President, and it's Board Members`, and `nearing it's end`. | `for its President, Vice President, and its Board Members`, and `nearing its end`. |
| `how-to-be-anonymous-online-using-a-vpn.md` | `Free VPN's are absolutely not trustworthy` — an apostrophe made the plural possessive. | `Free VPNs are absolutely not trustworthy`. |

The table is checked twice: `bun run content`'s internal-link check resolves the
internal links, and `tests/archive.test.ts` asserts each repaired sentence and
link is in the served HTML for that route, and that the damaged fragments are
gone.

**Reviewed and left alone.** The same pass found `ringing himself him at four
votes` in the May update. It may be a duplicated word, but the intended verb is
not certain enough to rewrite in an archive post, so it stays. The same rule
kept the archive's voice in the `This following agreement…`, `some certain
system programs` and `an existent Python web-server` phrasings: they read as the
author wrote them, not as conversion damage.

## Alt text and captions

The 28 November 2026 pass checked the covers and the in-body figure descriptions
against the images. The clearly wrong or generic descriptions were replaced:

- the static-blog cover now describes the blackboard of hand-drawn icons, not
  `icon, finance, bank`;
- the merger cover describes the two people at the table, not an `open book with
  person s hand on top`;
- the Discord, 2021, GPL, Mario Kart, milkshake, CloudReady and LateralGM
  covers now name what is actually in the image instead of clip-art or stock
  shorthand;
- the two FreeOffice figures and their captions now describe the two-monitor
  desk and the silhouetted conversation, rather than claiming Windows and macOS
  or listing abstract tags.

Descriptions that were already specific were left alone. No alt text was
generated from a filename or from the article topic.

## External links

Internal links are checked at build time (B12); external ones are taken on
trust. C7 added the audit that closes that gap: `bun run audit:links`
(`scripts/audit-links.ts`, sharing `src/content/external-links.ts` with the
tests) reads every post in `content/posts`, probes each external URL with a HEAD
and falls back to GET, looks up the original behind every `web.archive.org`
wrapper, and writes `LINK-REPORT.md` with one row per link — status, original
status, and a verdict. It needs the network and the archive is slow and
rate-limited, so it is run on demand, not inside `verify`. `--unwrap` rewrites
only the wrappers whose original answers 2xx; every other judgement stays a
human one.

The sweep of 28 November 2026 found **64 external links across the 30 posts then
in the tree** (the five demo posts were removed later that day),
31 of them Wayback wrappers, none malformed. It unwrapped the **18** whose
original still answers, in five posts:

| Post | Links put back to their original |
| --- | --- |
| `a-new-aclevo-the-may-update.md` | `material.io/design/color`, the Ostrich Sans and Coda pages on `1001fonts.com` |
| `arch-linux-experiments-1-removing-pacman.md` | two `bbs.archlinux.org` threads, two `wiki.archlinux.org` Pacman sections, `repo.manjaro.org` |
| `discord-and-their-new-policies-how-they-affect-you.md` | `blog.discordapp.com/safety-boost-part-two-…`, `discordapp.com/privacy?next`, `discordapp.com/guidelines`, `optout.networkadvertising.org` |
| `how-to-be-anonymous-online-using-a-vpn.md` | `en.wikipedia.org/wiki/Five_Eyes`, `securevpn.to`, `thatoneprivacysite.net`, `hola.org`, the PCWorld article on Hola |
| `how-to-remove-your-facebook-why-you-should.md` | `np.reddit.com/r/AntiFacebook/wiki/index` |

One of those was invisible in a different way: the four Arch Linux links were
wrapped in `**…**`, and the inline renderer reads that as bold text, so they had
never rendered as links at all. The bold is gone, so the links work.

**Five wrappers stay, deliberately.** Their originals no longer answer, so the
archived copy is the only working destination left: two
`cobweb-aclevo.org/blog` posts, `optout.aboutads.info` (which answers 429 to
scripts but works in a browser), and the two `guide.neverware.com` pages. The
other three — the `aclevo.xyz` contact form, the Arch Linux cross-post and
`github.com/Aclevo/SuperNova` — were removed on 29 November 2026 (R10).

**Resolved in the 28 November 2026 cleanup:**

| Post | Link | Repair |
| --- | --- | --- |
| `a-new-aclevo-the-may-update.md` | three archived `aclevo.xyz` uploads | no original or local file exists; the dead links are gone and each caption remains as italic `Image not recovered: …` text |
| `how-to-be-anonymous-online-using-a-vpn.md` | truncated WebRTC Control URL | identified as the Firefox add-on and linked at its live addons.mozilla.org page |
| `vegan-dairy-free-oreo-milkshake-ice-cream-optional.md` | `oreo.com/oreo-cookies` | the product page moved; linked to the live Oreo products index |
| `what-is-aclevo-in-2021.md` | `aclevo.com/blog` | the rebuilt blog is gone; linked to the live current site |
| `game-review-final-fantasy-xv-first-impressions.md` | legacy `squareenixgames.com` URL in the excerpt | the body already used the live `square-enix-games.com` site; the excerpt now matches |
| `maplestory-2-game-review.md` | `maplestory2.nexon.net` | the game's official archive page at `maplestory.nexon.net/ms2archive` |
| `discord-and-their-new-policies-how-they-affect-you.md` | archived support article | the live Safety Center article on reporting abusive behaviour |

**Removed by owner decision (29 November 2026, R10):**

| Post | Destination | What changed |
| --- | --- | --- |
| `aclevo-live-more-the-august-update.md` | archived `aclevo.xyz/blog/contact.html` | the link was removed; the sentence now points at the Aclevo website, where the live contact route is |
| `aclevo-live-more-the-august-update.md` | archived `github.com/Aclevo/SuperNova` | the heading keeps its text and loses the dead link |
| `arch-linux-experiments-1-removing-pacman.md` | archived `aclevo.xyz` cross-post on the three hardest distributions | the link was removed; the sentence keeps the reference as plain text |
| `mario-kart-tour-review.md` | two `faq.mariokarttour.com` support articles | both links were removed; the sentences keep their text |

The Internet Archive copies were dead or sign-in-gated too, so wrapping them
again would only move the dead end. `cobweb-aclevo.org` in the merger agreement
remains historical bare text, not a link; it is recorded here rather than
turned into a redirect.

`tests/external-links.test.ts` pins the reading rules (a wrapper's timestamp and
original, the doubled-host case that has to stay flagged, no double-counting)
and, against the served HTML, each of the five repaired posts: the direct links
are there and the wrapper fragments they replaced are not, while the copies kept
on purpose are still present.

## Tags

The import brought 67 tags across the 25 posts, most used once: four spellings
of "pacman", four of "mario kart", "slushie tutorial" / "juice to slushie" /
"drink to slushie" on one post, and so on. Each generated a `/tags/<name>` page
with a single article on it, which made that page a dead end and split the tag
links across 67 of them.

They are merged, not deleted: `TAG_ALIASES` in `src/content/schema.ts` maps each
tag to the vocabulary the site actually uses — `slushie tutorial` → `Recipes`,
`pacman package manager` → `Software`, `mario kart review` → `Games`, `discord
update` → `Privacy`, `aclevo 2021 update` → `Aclevo` — and the build applies the
alias, so the `.md` files keep what the authors wrote while the site serves 7
tags. The Worker 301s the 63 old tag URLs to the page that now lists the same
posts, the same way `RETIRED_TOPICS` handles the old topic URLs, and the sitemap
lists only the 7. Every broad tag groups at least two articles; `Brand` is the
one exception, with a single merger post.

`tests/tags.test.ts` pins the result against the real posts and the real Worker:
every tag in `content/posts` lands in the vocabulary, the four-spelling posts
now carry one tag, each tag has one page whose slug round-trips, the old URLs
301 to the merged pages (and never shadow a live one), the sitemap lists 7, and
the served JSON-LD for a merged post carries `keywords: "Recipes"` rather than
`slushie tutorial`.

## Legacy URLs

The 29 November 2026 pass (R14) added the old site's remaining URL shapes to
the Worker's redirects. The category table is a one-time capture from the
Wayback CDX index (`aclevo.xyz/blog/category/*`, queried that day), which
returned exactly seven archives: `aclevo-blogs`, `games`, `privacy`,
`technology`, `my-true-soulmate`, `salfes-life` and `uncategorized`. The first
four map to the topics that now carry the same writing; the last three have no
surviving posts here, so they send a reader to the blog index rather than to an
unrelated topic.

Every old feed URL — `/feed/`, `/feed.xml`, `/feed/rss`, `/feed/atom`,
`/feeds/all.atom.xml`, `/rss` and `/atom.xml` — 301s to `/rss.xml`. Tag archives
(`/tag/<slug>` and `/blog/tag/<slug>`) reuse `TAG_ALIASES`, so an old tag reaches
the page that now lists the same posts. The table lives in
`src/content/legacy-urls.ts`; there is no runtime lookup and no cron, and
`tests/legacy-urls.test.ts` pins every mapping, the 301 status, the two prefix
shapes and the trailing slash. Unknown slugs remain real 404s.

## What the site knows about readers

Nothing: the owner declined analytics on 29 November 2026 (R12), and the site
ships no tracking script, no placeholder id and no reader count. The 404 page's
rail is therefore labelled "Start here" and shows editor picks, with copy that
says it is not a ranking (`src/components/StartHere.tsx`). There is no
`MOST_READ` list or hidden ranking path left to fill.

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

## Licensing

The archived Nuxt site carried this footer on its blog and about pages:

> Website content is licensed under CC-BY-SA 4.0

The capture is `web.archive.org/web/2021/https://aclevo.xyz/blog` (and the same
notice on `/about`). That is evidence of the original publisher's notice, not a
new licence decision by the owner of this rebuild. **Decision (29 November
2026, R5):** the owner confirmed the grant, so the rebuilt site carries it.
Every page's footer says the posts remain their authors' property and are
licensed under CC BY-SA 4.0, linked to the licence; `/about` states the same in
prose. `ARCHIVE.md` and `ARCHIVE-SOURCES.md` keep the provenance that
establishes the grant.

The source manifest records the audit date and WordPress provenance; the
licensing decision is now both documentation and a reader-facing notice.
