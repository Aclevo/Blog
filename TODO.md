# Aclevo Blog — follow-ups

The 15 follow-ups from the width/redesign review, ranked by value. Each is
checked off only when the change is in the tree **and** verified; anything that
needs a product decision, a provider or a multi-day restructure says so instead
of pretending to be done.

**Status: 14 of 15 done. #6 is the only open item** from this list, and it is
blocked on a newsletter provider and key that only the owner can choose. The
ranked backlog at the end of the file is unstarted proposals, not committed
work. The hosting decision below is settled and **published to a preview** at
https://aclevo-blog-pr1z8d-preview.freebuff.site; its publish path is verified
against the live origin, and two items in its checklist are blocked on the owner.
The preview still serves the build from before the credibility pass below; that
pass is committed locally and was deliberately **not** deployed.

## Credibility pass — 28 November 2026

The marketing demo is gone. Removed: the five demo posts; the six fictional
authors behind them; the four newsletter brands and their invented reader
counts; the two invented podcasts and their 12 episodes; and the 12 resources
with invented download counts. What remains is the 25-post archive, its four
real bylines, the five real topics, and one clearly-labelled newsletter demo
(the form saves nothing and no issue has ever been sent). `B1` is still waiting
on a provider rather than pretending one exists.

The notes below are the historical record of the build; where they describe
those demo features, they describe the tree before this pass.

## Blog post hosting on Freebuff Sites — investigation and decision

### What the host actually permits

Checked against the current Freebuff Sites docs (`docs.freebuff.page/sites`) and
this repo's `deploy.json` / `wrangler.jsonc`:

- A published site is a **Cloudflare Worker plus static assets**. Resources, when
  used, are D1 (SQL), R2 (objects), secrets, sign-in and realtime. This project
  ships a Hono Worker in front of the Vite SPA: `deploy.json` uploads
  `dist/blog/index.js` with `dist/client` as assets.
- **Sites never builds source and has no git or deploy hook.** Publishing builds
  in this workspace, uploads prepared artifacts, then deploys. There is no
  build-on-push to configure, so "commit a post and let CI rebuild" is not an
  available option.
- **No cron and no background daemons.** Server-side jobs, including scheduled
  publishing, are unavailable. A future-dated row filtered at request time still
  works, because that is only a query.
- **D1 and R2 are per environment.** Preview and Production own separate records
  and objects; content written into one is invisible in the other until written
  twice.
- **Feeds and sitemap are cached** (`max-age=600` and `3600`), so runtime content
  changes can lag there by up to ten minutes.
- Deploy limits are comfortable: 1,000 assets and 9.5 MB per file, against 64
  assets and a 526 KB largest file today.

### Options compared

| # | Where posts live | Publishing a post looks like | Effort |
| --- | --- | --- | --- |
| 1 | **Bundled at build** (chosen) | `bun run content` → build → Publish | none |
| 2 | R2 bucket, parsed by the Worker | Upload an object → live after the cache TTL | M |
| 3 | D1 table, parsed by the Worker | Insert a row (admin route/UI) → live at once | M–L |
| 4 | Bundled seed + D1/R2 overrides | As 1, plus DB posts merged in | M |
| 5 | External headless CMS | Publish in the CMS → build-time fetch (deploy) or runtime fetch | M / L |
| 6 | Git-based CMS (Decap, Tina, Sveltia) | Commit `.md` with an editing UI → still needs a deploy | S–M |

### Decision: stay with bundled Markdown

Posts stay as Markdown in `content/posts/`, compiled into
`src/content/posts.generated.ts` and shipped inside the Worker and SPA. Reasons:

- It is the **fastest** shape this host supports: no runtime reads, no external
  dependency, no content API to cache, and the bundle is 40 KB for 14 posts.
- It is **validated at build** by the parser and 27 tests, so a malformed post
  cannot reach a reader.
- Feeds, sitemap, canonical URLs and share cards already derive from the same
  module, so publishing is one action with no second source of truth.
- The only cost is cadence: a post goes live on publish, not on save. For a
  14-post marketing blog that is a smaller cost than a database, an editor and
  per-environment duplication.

**Not being built now:** a D1 posts table, an admin editor, an R2 write path or
any content API. They are options 2–5 above, kept for the triggers below.

### Triggers that would justify moving

Move to **R2 + parse in the Worker (option 2)** when **any** of these is true:

- someone other than a developer must publish without a code change, and drafts
  and scheduling are not required;
- the bundle's content grows to the point that rebundling for a copy edit is
  painful (roughly hundreds of posts);
- a write path exists — the Storage panel accepts uploads, or an authenticated
  admin route is built.

Move to **D1 (option 3)** when **any** of these is true:

- posts must be drafted, scheduled or edited in the browser, i.e. visibility
  depends on `published_at` at request time;
- readers need search or filtering over content too large to bundle;
- article HTML must be rendered by the Worker instead of the SPA, for SEO or
  first-paint reasons;
- the per-environment propagation question has been answered.

Do not move merely to modernise: the bundled path is faster, cacheable and has
no runtime failure mode.

### TODO from this decision

- [x] **H1. Keep bundled Markdown; add no runtime content infrastructure.** No
      D1 table, admin editor or R2 write path was built. Verified: the Worker's
      only binding is `ASSETS` (`src/worker/index.ts:28`, used at line 243).
- [x] **H2. Content generates from the Markdown sources.** `bun run content` →
      `content: 14 posts, 180 blocks -> src/content/posts.generated.ts`.
- [x] **H3. Typecheck passes.** `bun run typecheck` (`tsc --noEmit`) exits 0.
- [x] **H4. The production build produces what `deploy.json` uploads.**
      `bun run build` → `dist/blog/index.js` (121,867 bytes) and `dist/client`
      (64 assets, largest 525,760 bytes) — well inside the 1,000-asset and
      9.5 MB-per-file limits.
- [x] **H5. The built Worker serves every post.** Ran `dist/blog/index.js` under
      Wrangler 4.160.1 (workerd, temporary config, removed afterwards) and
      requested all 14: 14/14 → 200, each with its article title, an absolute
      `og:image` and a canonical URL pointing at itself.
- [x] **H6. Feeds.** `/rss.xml` → 14 items, `application/rss+xml`, `max-age=600`;
      topic feeds 4 + 2 + 2 + 3 + 3 = 14, unknown topic → 404; `/feeds/loop.xml`
      → 8 items with `itunes:image`.
- [x] **H7. Sitemap and robots.** `/sitemap.xml` → 51 URLs including all 14
      posts, with 18 `lastmod` entries; `/robots.txt` allows all and points at
      the sitemap.
- [x] **H8. 404 and SPA fallback behave.** `/blog/does-not-exist` → 404 (not a
      soft 200), `/blog` → 200, `/images/office-480.webp` → 200 `image/webp`.
- [x] **H9. Docs match the decision.** README states that publishing is a deploy
      and why, and points here for the R2/D1 triggers.
- [x] **H10. Create the Freebuff Site and publish a preview.** Site
      `36ba8f05-e060-42ba-8425-c4eba6cb7159` ("Aclevo Blog"); preview at
      https://aclevo-blog-pr1z8d-preview.freebuff.site, deploy receipt
      `b5147dae-e70b-4b7e-93b5-959f1e951561` succeeded and the environment
      reports `published: true`. Verified against the live origin: all 14
      `/blog/<slug>` → 200 with their titles, origin-absolute `og:image` and a
      self-referencing canonical; `/rss.xml` → 14 items; `/sitemap.xml` → 51 URLs
      including all 14 posts; `/robots.txt` names the live sitemap; an unknown
      slug → 404; CSS, fonts, WebP and lazy chunks all 200; and an article
      renders in a browser (h1, 6 paragraphs, 4 h2s, a 3-width cover `srcset`)
      with no console errors. **Production was not published.**
- [ ] **H11. Confirm whether the Sites Storage panel accepts object uploads.**
      **Blocked on you:** it is only visible in the signed-in panel, and it
      decides whether option 2 needs an admin write route at all. Question: does
      Sites → Storage let you upload a file?
- [ ] **H12. Choose per-environment content propagation.** **Blocked on you,**
      and only relevant if we ever take option 2 or 3: D1/R2 are per environment,
      so each post must either be written to both Preview and Production, or
      Production is seeded from the repo on deploy. Question: which do you
      want — duplicate writes, or repo-seeded content?

## WordPress archive import — done, preview published

The approved plan: read a server disk image (`.img`) **read-only**, extract only
WordPress, turn the database into rows, convert HTML to the Markdown block
model, replace the placeholder posts, verify, then publish preview. No boot, no
original server.

**Imported 25 published posts** (2017-03 → 2021-07) from the archive's
`aclevo` WordPress database, plus 24 images. The 9 placeholder blog posts are
gone; the 3 resources and 2 podcasts remain, because `/resources`, `/podcasts`,
`SHOWS` and the `post:` links depend on them.

Done (verified in this tree):

- [x] **Read-only extraction.** Root LV found by hand from LVM metadata, mounted
      `ro,noload` once with approval; WordPress tree + MariaDB datadir copied
      out; database dumped with a `mariadb:10.11` container against a **copy**
      of the datadir, `--skip-networking`. Rows exported as TSV with every text
      column base64 (JSON/`--raw` output was mangled by CLI escaping).
- [x] **HTML → Markdown converter** (`scripts/wp-html.ts`) for the app's block
      model: paragraphs, h2–h4, lists, quotes, code (`<pre>`/`<code>` kept),
      images with captions as `figure`, links, inline emphasis. YouTube embeds
      become links; non-local images stay links. Nothing is dropped silently:
      every conversion warning lands in the import report.
- [x] **Importer** (`bun run import:wp`, `scripts/import-wordpress.ts`):
      idempotent, replaces everything in `content/posts/` except the five site
      posts, copies covers/inline images to `public/images/articles/`, writes
      the `MEDIA` registry. It sets no `hero`/`featured` flags: `heroPost()` and
      `featuredPosts()` in `src/data.ts` fall back to date order across every
      post, so the homepage follows the newest content site-wide (flags remain
      as an override for pinning a lead story).
      Reads the extracted archive from `$WP_RESTORE` (outside the repo, so a
      whole WordPress tree never becomes part of tests or typecheck).
- [x] **Four archive authors** added to `AUTHORS` (`officialtcgmatt`,
      `theoceanbreeze`, `jparchive`, `lemonarchive`) so every byline resolves.
- [x] **Tests.** `ORIGINAL_SLUGS` (the 14 placeholders) replaced with the five
      site posts plus "there is real article content"; the required-h2 rule
      became "no duplicate headings", since two real posts legitimately have no
      subheadings. Suite: **63 pass, 0 fail**.

- [x] **Decoupled the app from placeholder slugs.** `StyleGuide.tsx` picked its
      specimens by slug — 8 of them — so deleting the samples would crash it;
      specimens now come from position (`at(i)`, `podcastSample()`). Verified:
      `bun run typecheck` 0, `bun run build` 0, visual rendering checked by the
      audits below.
- [x] **Audit scripts no longer hardcode an article slug.** `audit:text` and
      `audit:layout` derive their article URL from `content/posts/`, so the
      post import cannot leave them measuring a 404. Verified: both audits pass
      (contrast 0 findings, layout contract holds).
- [x] **Media guard.** New `tests/media.test.ts` asserts every `PHOTOS` entry
      has its JPEG and the three WebP variants that `Cover` builds `srcset`
      from — the check that imported WordPress media must satisfy. Suite is now
      **37 pass, 0 fail**.

Verified after the import:

- `bun run content` 30 posts / 401 blocks; `bun run typecheck` 0; `bun run test`
  62 pass; `bun run build` 0 (`meta` chunk 325.6 kB / 110.3 kB gzip).
- `bun run images` now recurses into `public/images/articles/`: 24 JPEGs →
  72 WebP variants; `tests/media.test.ts` covers all of them.
- `bun run contrast` and `bun run audit:text` clean; `bun run audit:layout`
  initially failed (80px overflow at 320px, 25px at 375px) because a card's
  cover gave the single-column grid an intrinsic width — fixed with
  `[&>*]:min-w-0` on the Latest grid, contract holds again.
- Preview `https://aclevo-blog-pr1z8d-preview.freebuff.site`: all 30 article
  URLs 200, all 96 image assets 200 with the right content type, `/rss.xml` 30
  items, `/sitemap.xml` 129 URLs. Production untouched.

Known gaps (reported, not silently dropped):

- **Category mapping is approximate.** The archive has one category
  ("Uncategorized"), so posts are filed by keyword: 10 design (game reviews),
  7 ai, 7 marketing, 5 service, 1 sales. Game reviews under "design" and
  company updates under "marketing" are the weakest fits — renaming the site's
  taxonomy (or adding "Games" / "Company") is a follow-up.
- **Six in-body images were only ever on Wayback/`aclevo.xyz`** and are kept as
  links rather than downloaded; three YouTube trailers became links.
- **Recency now spans the whole site**, so the lead is "Loop Ep. 42"
  (2026-02-12) and the rail is three resources, a podcast and one article —
  the five kept demo posts are dated 2026 while the archive ends in 2021.
  If the homepage should lead with articles only, restrict the fallback in
  `heroPost()`/`featuredPosts()` to `section === 'blog'`, or re-date the demo
  content. Not changed: the request was newest overall.

Decided:

- **Old permalinks: no redirect map** (the user skipped it). Slugs now come from
  the WordPress `post_name`, so they are stable if the archive is re-imported.
- **Archive data lives outside the repo.** `/tmp/wp-restore` (2.7 GB) was
  deleted after the final deploy, so a re-import starts from the disk image
  again (README has the steps). `import/` (273 MB, root-owned) is gitignored
  and still present: the elevated delete was **declined twice**, so removing it
  is a manual `sudo rm -rf import` whenever you want the disk space back.

## Follow-ups from the WordPress import — mission (one at a time)

Ranked by value. Each is executed and verified on its own; this list is the
record of what shipped and what was decided.

- [x] **1. Taxonomy that fits the archive.** Done: 7 topics — `games`,
      `software`, `privacy`, `company`, `kitchen`, `marketing`, `ai` — and
      `design`/`sales`/`service` retired. Importer rules rewritten (specific
      tokens before broad ones, so a software review stays Software and a game
      review is Games), the six resource rows and two site posts remapped, and
      `/topics/design → games`, `/topics/sales → marketing`,
      `/topics/service → marketing` are 301s in the Worker
      (`RETIRED_TOPICS` in `schema.ts`). Spread: 7 games, 7 company, 5
      software, 4 privacy, 3 marketing, 2 ai, 2 kitchen. Verified: all seven
      topic pages 200, three retired URLs 301, sitemap lists only the seven,
      63 tests, typecheck 0, build 0.
- [x] **2. Rescue the remote in-body images.** Done, partially by necessity:
      the Unsplash photo is downloaded once (`?w=1600`) into
      `public/images/articles/wp-a-new-aclevo-may-update-unsplash.jpg` and
      mapped in the importer's `REMOTE_MEDIA`, so a re-import keeps it local —
      that post now has an in-body picture. The three `aclevo.xyz` originals
      return **404 for every Wayback variant** (`im_`, `id_`, bare snapshot) and
      the domain is gone, so they stay links and stay in the report. Image
      count 24 → 25; the media guard (64 tests) covers the new file.
- [x] **3. Lead-story policy — decided: newest overall stays.** The homepage
      leads with the newest post on the site and the rail is the next five,
      exactly as requested, regardless of section. The consequence is visible
      and accepted: the lead is "Loop Ep. 42" (2026-02-12) and the rail is
      three resources, a podcast and one article, because the five kept demo
      posts are dated 2026 while the archive ends in 2021. The alternative
      (articles only) is a one-line filter in `heroPost()`/`featuredPosts()`;
      pinning a specific lead story is still possible with `hero: true`.
- [x] **4. Byline accuracy — checked, already correct.** The archive's
      `author` taxonomy (co-authors-plus, 35 rows) holds exactly one term per
      post and it is the same person as `post_author` — the term name is the
      slug (`JParchive`, `LemonArchive`) rather than the display name, which is
      why it looked like a second byline. No post has a co-author beyond its
      primary, so there is nothing to split; the 17 `theoceanbreeze` posts are
      genuinely one writer. Only correction made: that author's role/bio now
      say they run the review desk (software, Linux and game reviews), which is
      what those 17 posts are.
- [x] **5. Legacy permalinks.** Done in `src/worker/index.ts`: an async
      middleware on `/blog/:year/:month/:day/:slug` validates the numeric date
      segments, 301s to `/blog/<slug>` when the slug is a real post, and falls
      through to the normal 404 otherwise. Verified locally and live
      (`/blog/2021/07/01/ensuring-software-…` → 301; unknown date/slug → 404).
- [x] **7. Hero images for archive posts that had none.** 11 imported posts
      were showing generated art instead of a picture. Covers now resolve in
      this order (importer `COVER_OVERRIDES`, then the post's own first in-body
      image): 3 posts reuse their own archive screenshots (August update, May
      update, FreeOffice), 1 uses the real YouTube still from the Baylandia
      trailer, and 7 posts the archive has no image for at all (GameMaker
      review, leaving YouTube, 2019 recap, Arch Linux, AI surveillance, VPN,
      Landy's Farm — its video is deleted, 404 on every thumbnail) got
      generated editorial covers at 1392×752, saved as
      `public/images/articles/wp-<slug>-cover.jpg`. All 25 archive covers serve
      as JPEG + 480/960/1600 WebP. The last art cover, the site's own
      `prompt-library-for-marketers`, now uses the unused `type` photo, so **all
      30 posts show a picture** and no card or hero is a placeholder. Media
      guard covers 33 photos (72 tests). Fitting the deploy meant tightening
      media: article JPEGs are 1400px at q76 and `scripts/images.mjs` writes
      WebP at q70, keeping `dist/client` at 9.75 MB of the 10 MiB Sites limit
      (the first deploy after adding covers was rejected for exceeding it).
- [x] **6. Docs and cleanup.** README gains an "Import the WordPress archive"
      section (read-only extraction, base64 TSV export, `bun run import:wp`,
      `$WP_RESTORE`, what the importer replaces, the redirects, and the fact
      that no hero/featured flags are written). The extracted archive was
      deleted after the final deploy; a re-import starts again from the image.
      The root-owned `import/` tarballs still need an approved elevated delete
      (see the note under the import section).

## Tier 1 — visible defects, cheap to fix

- [x] **1. Inline share rail was vertical from 1280 to 1791px.** `ShareRail` now
      takes a `vertical` flag instead of inheriting `xl:flex-col` on the inline
      row. Verified at 1536px: `display:flex`, `flex-direction: row`, the
      "SHARE" label is `display:none`, prose stays 720px. A regression test
      fails if `xl:flex-col` comes back.

- [x] **2. The theme toggle now means something.** `:root` is a real light
      palette (ice canvas, white glass, dark ink) and `[data-theme='dark']`
      overrides it; `color-scheme` follows each. The 128 hardcoded
      `text-white` / `bg-white/10` / `border-white/15` utilities in 16 files
      were migrated to the semantic tokens that already existed, with dark
      values chosen to match the old look. Surfaces that stay dark in both
      themes (podcast player, code slabs, newsletter band, episode card) pin
      their own palette through a new `.on-dark` scope, and dialogs use a new
      `--glass-dark` token so they follow the theme.

- [x] **3. One inner gutter for the article panel.** New `.panel-gutter`
      (20px / 32px ≥40rem) is used by the header, the cover and the body grid,
      so the headline, cover and prose share one left edge (it was 40 / 32 / 32).

- [x] **4. Responsive images.** `scripts/images.mjs` (`bun run images`) writes
      `-480/-960/-1600.webp` beside every JPEG (964 KB for all 30 variants, vs
      2.4 MB of sources). `Cover` emits `srcset` + `sizes`, with explicit
      `sizes` on the article hero, home hero, in-body images and show cover.
      The JPEG stays as the fallback source.

- [x] **5. The layout invariant has a guard.** `tests/layout.test.ts` (11 tests,
      part of `bun test`) asserts the shell measure, the 16/24/32 gutter, the
      nav/footer/player usage, the 720px prose cap, the `3xl`-only rail column,
      no `background-attachment: fixed`, and two distinct palettes.
      `scripts/audit-layout.mjs` (`bun run audit:layout`) is the geometric audit
      that used to live in `/tmp`: it drives headless Chromium at 320–1920 and
      exits non-zero if edges drift or anything overflows.

## Tier 2 — real user-facing cost

- [ ] **6. Newsletter signups are still discarded.** **Blocked** on a provider.
      `POST /api/subscribe` validates and acknowledges, then drops the address.
  Wiring it needs a service choice and an API key (Sites → Secrets); the code
  change itself is one `fetch`. Until then the UI says plainly that no
  subscription is saved, which is honest but is not a newsletter.

- [x] **7. Scroll cost.** The gradient moved from `background-attachment: fixed`
      on `body` to a single fixed `body::before` layer (one paint instead of a
      repaint per scroll frame, and no iOS unreliability). Glass blur went
      28px → 22px and soft glass 18px → 14px. Not benchmarked on a low-end
      device, so treat the improvement as structural, not measured.

- [x] **8. Contrast of small text on glass.** `scripts/contrast.mjs`
      (`bun run contrast`) composites the glass over each canvas's lightest
      point and checks every text token: all ≥ 5.8:1 in both themes.
      `scripts/audit-text.mjs` (`bun run audit:text`) walks the rendered DOM in
      both themes, composites each element's real background and flags any text
      under the WCAG floor — 0 findings across `/`, the article, `/styleguide`
      and `/podcasts`. It caught three real problems that are now fixed: the
      newsletter band's translucent gradient washed out white copy in light
      mode (now opaque and deeper), the `danger` button used dark-theme-only
      rose colours (now token-based), and dark `--faint` bylines sat at 4.43:1
      on cards. Gradients and `oklab()` backgrounds it cannot composite are
      reported as "not measured" rather than silently passed.

- [x] **9. Focus moves on route change.** `Pages` focuses `<main>` after a
      pathname change (not on first paint), so keyboard and screen-reader users
      start at the top of the new page.

- [x] **10. The 500 kB chunk is gone.** Every route except Home is `lazy()` with
      a `Suspense` boundary. Entry chunk: 500 kB+ → 266 kB (83 kB gzip), with
      `StyleGuide` (36 kB) and `Article` (21 kB) loading on navigation.

- [x] **11. Fonts are self-hosted.** Manrope ships as one 24 kB variable file
      covering 200–800, plus Anta and JetBrains Mono (64 kB total), preloaded
      from `/fonts`. The Google Fonts stylesheet and its two preconnects are
      gone; nothing in `index.html` or `src` references a third-party font host.

- [x] **12. `overflow-x: hidden` is gone from `body`.** Removing the mask
      exposed a real bug: at 320px the nav bar overflowed by 69px and the
      document by 52px (at 375px, 14px). The header's Subscribe button is now
      `max-sm:hidden` — the mobile drawer already carries a full-width
      Subscribe — and the audit reports 0 overflow at every width from 320 up.

- [x] **15. The style guide documents the layout.** New Layout section: the
      shell measure and gutter, `.panel-gutter`, the article grid (64 / 1fr
      capped at 720 / 240, 40px gaps, 1168px cap), the 1792px rail threshold and
      a to-scale diagram. The type-scale note now describes the self-hosted
      variable font.

## Tier 3 — decisions and larger work

- [x] **13. The `3xl` tier is decided and simplified.** The rail stays at
      1792px: keeping the prose at 720px is worth more than moving the rail down
      to 1536px. The component no longer carries two competing class sets (the
      `vertical` prop replaced the inherited media queries), and the trade-off is
      written down in the style guide for the next person.

- [x] **14. Posts live in a content layer.** 911 lines of posts left `data.ts`.
      Each post is now `content/posts/<slug>.md`: frontmatter for title, dek,
      category, section, tags, author, date, cover, `hero` and `featured`, and a
      body syntax that maps 1:1 onto the existing block model (paragraphs,
      `##`/`###`, lists, quotes with attribution, fenced code with an optional
      filename, and `::: tip|info|warning`, `::: stats`, `::: figure photo:x`
      directives, which is where the old `callout`, `stat` and `image` blocks
      went). `scripts/build-content.ts` (`bun run content`) parses and validates
      them, rejects duplicate slugs and a second hero, and writes
      `src/content/posts.generated.ts`; the dev, build, test and typecheck
      scripts all run it, and the dev server reruns it when a post is saved, so
      adding a post needs nothing but the file. **Markdown rather than compiled
      MDX** on purpose: the Worker imports `POSTS` to render `/rss.xml`,
      `/sitemap.xml` and per-URL share cards, and compiled MDX components cannot
      be shared with workerd, so the generated module is plain data.
      The route shape did not change (`/blog/:slug`), so no redirects were
      needed — all 14 original URLs were requested against a running server and
      still return 200. The move was proved lossless first: all 14 posts and 180
      blocks deep-compared equal to a pre-migration snapshot. `tests/content.test.ts`
      now fails if the generated module drifts from the Markdown, if any of the
      14 original slugs disappears, if a post points at an unknown author or
      category, lacks an `h2` for its table of contents, or if the one-hero and
      unique-`featured` rules break.

## Review of #14 — keep and adjust

After the migration landed I re-examined it instead of taking it on trust.
**Verdict: keep.** Measured cost: ~450 lines of machinery (`parse.ts` 289, the
generator 46, the drift/rules tests, a dev-only watcher) buying Markdown
authoring, build-time validation and zero runtime cost — the entry chunk is
unchanged at 265.98 kB because the post data was always in the bundle. The repo
is not smaller: 911 lines of typed data became 60 KB of Markdown plus a 40 KB
generated module. The justification is authoring and safety, not line count.

The simpler alternatives were priced and rejected:

- **MDX** (the original plan) — compiled components cannot run in workerd, and
  the Worker imports `POSTS` for the RSS feed, sitemap and share cards. It would
  need a second metadata source or an export step, plus a rewrite of `Blocks`,
  the prose styles and `Toc`.
- **A third-party Markdown parser** — saves ~100 of 289 lines, costs a
  dependency, and still needs a token→block walker plus validation because the
  block model has no tables or raw HTML. The hand-written subset doubles as a
  schema: unknown syntax fails.
- **One typed `.ts` module per post** — compile-time types instead of runtime
  checks, but puts authoring back in code, which is what #14 existed to fix.
- **`?raw`/glob parsing at import time** — removes the generated module, but bun
  resolves neither, so the one module the app, the Worker and the tests share
  stops loading in one of the three.

Probing the parser found three defects, now fixed and covered by
`tests/parser.test.ts`:

1. `::: figure art:not-a-number` silently emitted `art: NaN`; it now fails with
   "figure art must be a positive number", the same rule `parseCover` applies.
2. `tags: [Design, "Research, ops"]` split inside the quotes; the list splitter
   now ignores commas inside double quotes.
3. `coerce()` carried an unused `redirects` branch; removed.

Two more gaps surfaced while writing the tests and were fixed: an unclosed code
fence was accepted silently (now "code fence opened with ``` is never closed"),
and a CRLF file failed its frontmatter check (now normalized before parsing).

## Verification run against this tree

| Check | Command | Result |
| --- | --- | --- |
| Types | `bun run typecheck` | pass |
| Unit + guard tests | `bun run test` | 27 pass, 0 fail (4 files) |
| Parser edges | `bun run test` | fences, unclosed fence, `---` in a figure, pipe in a stat label, CRLF, quoted-comma tags, bad figure art |
| Production build | `bun run build` | pass, no large-chunk warning |
| Token contrast | `bun run contrast` | all tokens ≥ 4.5:1, both themes |
| Rendered text contrast | `bun run audit:text` | 0 findings, 4 pages × 2 themes |
| Layout geometry | `bun run audit:layout` | edges 0/0, overflow 0, prose 720px at 1168–1920 |
| Content layer in sync | `bun run test` | Markdown ↔ generated identical, 14/14 original slugs |
| Every old post URL | 14 × `curl /blog/<slug>` | 200, article title and share image served from the content layer |
| Feeds and sitemap | `curl /rss.xml`, `/sitemap.xml` | 14 items, 14 post URLs |
| Posts as rendered | headless probe, 14 posts | title, cover `srcset` (3 widths) + `sizes`, paragraphs and `h2`s |
| Add a post live | temp `.md` → `curl` | appeared as 200 + sitemap + RSS item; removed → 404, back to 14 |
| Published preview | live `curl` + browser | 14/14 posts 200, RSS 14, sitemap 51/14, 404 correct, cover `srcset`, 0 console errors |

Open: **#6 only** from this list, the newsletter, which is blocked on choosing a
provider and supplying its key. `POST /api/subscribe` still validates and discards, and the
form still says so; the UI was deliberately left untouched.

Not done: no screenshots or visual walkthrough of the light theme or the
migrated posts (not requested). Both are verified numerically, structurally and
by real HTTP responses, not looked at, so give them a pass in the browser.

## Backlog — ranked follow-ups

Proposals only: nothing here is in progress. Ordered by reader impact against
the risk of decay, per unit of effort.

- [ ] **B1. Capture newsletter signups (#6).** Addresses are validated and
      discarded, so the site's one live promise does nothing. **Blocked** on a
      provider and key (Sites → Secrets); one `fetch` once that exists. Effort: S.
      **Blocked on you:** pick the email provider (anything with a REST API and a
      free tier) and put its API key in Sites → Secrets; the smallest decision is
      which provider, and the access is that key. Until then the form stays
      labelled as saving nothing.

- [x] **B2. Drafts and scheduled publishing.** Done. `draft: true` and a
      future `date` now keep a post out of the site entirely: new
      `src/content/publish.ts` holds the one rule (`isPublished`),
      `scripts/build-content.ts` filters through it before writing
      `posts.generated.ts`, and the parse step still validates drafts so a bad
      one fails the build on save. Because a staged post is not in the
      generated module, there is no route, feed item, sitemap URL or search hit
      for it — nothing to forget to hide. Verified with two real fixtures (a
      draft dated today, a post dated 2026-12-31): build logged
      `(skipped 1 draft, 1 scheduled)`, both slugs absent from the generated
      module, both return **404** on the dev server while real posts stay 200,
      RSS stayed 30 items and the sitemap 131 URLs with no `zz-` entries; then
      fixtures removed, `content: 30 posts, 401 blocks`, typecheck 0, **78
      tests pass** (new `tests/publish.test.ts` covers today/past/future/draft,
      and the content gate now fails if any generated post is a draft or
      future-dated), build 0, bundle unchanged at 9.75 MB. README documents the
      flags. No deploy: the app bundle does not change (the rule lives in the
      build), and the 30 published posts are byte-identical.

- [x] **B3. CI gate for the existing checks.** Done. `bun run verify`
      (`scripts/verify.mjs`) runs the whole set in order and stops at the first
      failure: content build, `tsc --noEmit`, `bun test tests`, `contrast`,
      `vite build` + `postbuild`, then `audit:text` and `audit:layout` against a
      `vite preview` server it starts itself and always stops — so the audits
      measure the built client, not a dev server. Both audit scripts now honour
      `CHROME_PATH` (default `chromium`), and `.github/workflows/verify.yml`
      installs Chromium via Playwright, exports that path and runs the same
      command; `SKIP_AUDITS=1` runs the six non-browser checks. README has a
      Checks section with the step table.

      Verified, including that it actually fails: a clean run is **8/8 checks
      in 120s** (content, typecheck, 78 tests, contrast, build, postbuild,
      audit:text 35s, audit:layout 81s). A deliberately failing test made it
      exit 1 after 3 checks with `FAIL tests`; appending
      `body { min-width: 410px }` to `src/styles.css` made `audit:layout` fail
      and the run exit 1 after all 8. Both were reverted and the final run is
      green again; port 4321 is released afterwards, so the gate leaves no
      server behind. No deploy: nothing here is user-visible.

- [x] **B4. Per-post share images — resolved by the cover work, no code
      needed.** The premise was the `art` covers falling back to
      `SITE.shareImage` in `shareImageFor`. Follow-up 7 gave every post a photo
      cover, so the share image is now the post's own picture. Verified on the
      deployed preview: `og:image` for the Arch Linux, FreeOffice and Mario Kart
      posts returns three different article images
      (`wp-arch-linux…-cover.jpg`, `wp-freeoffice-suite-review-1.jpg`,
      `wp-mario-kart-tour-review-cover.jpg`), and no post has an `art` cover, so
      the generic fallback is unreachable for articles.

- [x] **B5. Preload the article cover.** Done. New `src/lib/images.ts` holds
      the one definition of a cover's responsive sources (`COVER_WIDTHS`,
      `srcSetFor`) plus `ARTICLE_COVER_SIZES`; `Cover.tsx` and the article hero
      now use them, and the Worker's `<head>` rewrite emits
      `<link rel="preload" as="image" href=… imagesrcset=… imagesizes=…
      fetchpriority="high">` for `/blog/<slug>` from those same helpers, so the
      preload cannot drift from the `<img>`. Art covers and non-article URLs
      (listing, topics, 404) emit nothing, so there is never a link to a
      missing file.

      Verified: new `tests/head.test.ts` runs the Worker with a stub ASSETS
      binding and asserts the served HTML has exactly one preload whose
      `href`/`imagesrcset`/`imagesizes` equal what `srcSetFor` produces for that
      post's cover, that four different articles each name their own image, and
      that `/`, `/blog`, `/topics/games` and a 404 emit none (81 tests total).
      Served-HTML check on the dev Worker (workerd, not the static preview): the
      article response contains the preload with three WebP candidates and
      `imagesizes="(min-width: 896px) 1024px, 92vw"`. In the browser the
      preload's href/srcset/sizes match the rendered `<img>` exactly, and
      resource timing shows **one** request for the cover
      (`…-1600.webp`, initiator `link`) — preloaded, reused, no double
      download, image loaded. `bun run verify`: 8/8 green, audits unchanged. No
      deploy: not user-visible on its own and the preview stays current on the
      next content change.

- [x] **B6. Make the podcast player honest or real.** Done as the label
      option: no episode has an `audio` URL and inventing one is not on the
      table, so every playback surface now says it previews the progress bar.
      New `hasPlayableAudio()` in `src/data.ts` is the one source of truth, and
      `playerNotice()` / `NO_AUDIO_NOTICE` in `src/lib/player.ts` render
      "Demo player: audio is not published yet, so this only previews the
      progress bar." in the mini player, under "Latest episodes" and inside the
      show-notes episode card. Copy and claims that were false are corrected:
      buttons read "Preview latest episode" / "Pause preview" (never "Play"),
      rows say "Preview playing", PlayButton labels say "Preview …", podcast
      posts are counted "min read" instead of "min listen", show pages no
      longer render Apple Podcasts / Spotify buttons (the generic directory
      URLs are gone from `SHOWS`) and say why,
      and the Worker's `/feeds/:show.xml` is now plain RSS — no iTunes
      namespace, image, duration or episode tags and never an `<enclosure>` —
      with "Audio is not published yet: this feed lists the episodes only." in
      the channel description. Style guide and README wording updated to match.
      If a real `audio` URL is ever added, the notice, "listen" labels,
      directory links and iTunes tags all switch back on from that same check.

      Verified: new `tests/podcast.test.ts` (5 tests) pins the truth source
      (no episode has audio, `playerNotice()` is the notice), that every
      podcast post reads "min read", that no show carries a directory link,
      and that each served feed is `<rss version="2.0">` with no `itunes:`,
      no `<enclosure>` and the unpublished-audio sentence (86 tests total).
      Served check on the dev Worker (workerd, not the static preview):
      `/feeds/loop.xml` is plain RSS with that sentence; the rendered
      `/podcasts`, `/podcasts/loop` and `/blog/loop-podcast-human-touch` show
      the notice, "Preview latest episode", "min read" and the "no Apple
      Podcasts or Spotify links" line, and no surface offers a real play.
      `bun run verify`: 8/8 green (audits unchanged). No deploy: the fix is
      visible on the next content deploy, and nothing here needs publishing to
      be true.

- [x] **B7. AVIF beside the WebP ladder.** Done. `scripts/images.mjs` now
      writes `<name>-480/-960/-1600.avif` beside the existing WebP ladder, and
      `Cover.tsx` renders a `<picture>`: AVIF `<source>`, then WebP `<source>`,
      then the JPEG `<img>` fallback, all from the shared helpers in
      `src/lib/images.ts` (`srcSetFor(src, 'avif'|'webp')`, `avifFor`). The
      Worker's article preload now names the AVIF candidate
      (`type="image/avif"`, avif `imagesrcset`, same `imagesizes`), so browsers
      without AVIF skip the preload instead of downloading a file they cannot
      decode, and their `<picture>` still gets WebP.

      The budget forced one pipeline fix. A third full ladder costs ~2.3 MB and
      `dist/client` was already 9.75 MB against Sites' 10 MiB upload cap, so
      the pipeline now reads originals from `media/images/` (not uploaded) and
      writes into `public/images/` a 1200px q82 JPEG fallback at the same
      `PHOTOS` path plus both ladders. Old q95 originals were 5.3 MB of the
      bundle; the shipped fallbacks are 3.9 MB, which funds AVIF. Result:
      images 9.16 MB, `dist/client` 10,006,485 bytes — still under the cap with
      ~0.5 MB headroom. The importer now copies media to `media/images/articles`
      too; README, `schema.ts` and the generated-media header describe the new
      layout and numbers.

      Verified: new `tests/images.test.ts` (4 tests) checks every photo in
      `PHOTOS` ships its JPEG fallback and both ladders at all three widths,
      that each 1600px AVIF is smaller than its WebP, that the srcset/preload
      helpers name the generated files, and that `public/` holds no originals
      and stays under 9.6 MiB; `tests/head.test.ts` now pins the served preload
      to `type="image/avif"` with `-960.avif` `href` and the AVIF srcset (90
      tests total). Served check on the dev Worker (workerd, not `vite
      preview`): `/images/campaign-960.avif` → 200 `content-type: image/avif`,
      `office-960.avif` 13 KB vs `office-960.webp` 26 KB vs the 117 KB JPEG
      fallback, and `/blog/loop-podcast-human-touch` serves the avif preload; in
      the browser the page renders five `<picture>` elements with AVIF first,
      WebP second and the JPEG `<img>`, and the hero loads
      `campaign-1600.avif` (natural 737×552 in its 862×431 object-cover box, no
      layout change). `bun run verify`: 8/8 green, audits unchanged. No deploy.

- [x] **B8. Require alt text in the parser.** Done. `src/content/parse.ts`
      now has one `requireAlt` rule used by `parseCover` (photo and generated
      art covers) and by `::: figure`: the value must be a trimmed description
      of at least four characters, and a placeholder (`image`, `photo`,
      `screenshot`…), a filename or a URL is rejected instead of shipping. A
      figure that opens with its caption divider (`---`) no longer treats that
      line as alt text. Errors name the file and the field, e.g.
      `content/posts/<slug>.md: cover needs alt text: a short description of
      what the image shows`.

      The importer can no longer smuggle blanks in either: `scripts/wp-html.ts`
      stopped writing the literal `Image` placeholder for a figure with no alt,
      and `scripts/import-wordpress.ts` reports any imported image that has no
      alt text so it gets a real description before `bun run content` rejects
      the post. README (frontmatter + directives) and the `Cover` type comment
      say alt is required. All 30 existing covers and 11 figures already had
      descriptions, so no content was weakened to fit; the only fixture change
      is `tests/parser.test.ts` using "Alt text" instead of "Alt" (three
      characters, which the rule rejects).

      Verified: new `tests/alt.test.ts` (7 tests) pins rejection of a missing
      cover alt with the filename in the message, blank/placeholder/filename
      alts, art covers, a figure without its own alt line (including the
      leading-`---` case), that a valid figure keeps alt and caption, that every
      image in `POSTS` carries descriptive alt, and that every content file
      parses under the rule (97 tests total). Proof the rule bites: deleting the
      `alt:` line from one real post's cover (`aclevo-is-leaving-youtube-but-why-
      outdated.md`) made `bun run content` exit 1 with
      `content/posts/…-outdated.md: cover needs alt text: a short description of
      what the image shows`; the line was
      restored and the build returned to 30 posts / 401 blocks. Served check on
      the workerd dev server: `/blog/aclevo-live-more-the-august-update` renders
      9 `<img>` elements with no empty `alt`, the hero reading "A screenshot from
      Aclevo's August 2019 update" and the four figures their own descriptions
      (the served HTML itself is the SPA shell, so alt arrives with the markup
      the page emits, and the build output carries the same 41 alt strings).
      `bun run verify`: 8/8 green, audits unchanged, `dist/client` unchanged at
      10,006,485 bytes. No deploy.

- [x] **B9. JSON-LD `Article` schema.** Done. New `src/worker/jsonld.ts`
      (`articleJsonLd`, `articleJsonLdTag`) builds the schema from the same
      `Post` the page and its meta tags use, and the Worker's catch-all appends
      one `<script type="application/ld+json">` to `<head>` for `/blog/<slug>`
      routes — where a crawler that never runs the bundle actually reads it.
      Fields: `@context`/`@type: Article`, `headline`, `description` (the dek),
      `datePublished` as ISO 8601 (`YYYY-MM-DD` at 12:00Z, the same convention
      the feeds use), `author` as a `Person` with an absolute `/authors/…` URL,
      `image` as the absolute JPEG cover, `keywords` from the tags,
      `articleSection` from the category label, `inLanguage: en`,
      `mainEntityOfPage`/`url` as the canonical URL and a `publisher`
      `Organization`. `<` is escaped to `\u003c`, so a headline containing
      `</script>` cannot close the block.

      Degradation is honest: a post with no dek, no photo cover, no tags or an
      unknown author omits those keys instead of emitting empty strings, art
      covers carry no `image`, and non-article routes (including the 404) emit
      no JSON-LD at all. The block describes the document as served; client-side
      navigation does not rewrite it, which is also true of the meta tags a
      crawler reads.

      Verified: new `tests/jsonld.test.ts` (6 tests) parses the served HTML for
      a real article, checks `@context`/`@type`, headline, dek, ISO date,
      absolute image, author object, canonical URL/`mainEntityOfPage` and
      `articleSection` against `POSTS`, repeats that for six articles, checks the
      block agrees with `og:title`/`og:type`/canonical on the same response,
      asserts no block on `/`, `/blog`, `/topics/games`, `/podcasts` or a 404,
      and pins the omitted-fields case plus the `</script>` escape (103 tests
      total). Served check on the workerd dev server:
      `/blog/aclevo-live-more-the-august-update` returns one block that
      `JSON.parse`s, with headline, description, `datePublished`, author name,
      cover image URL, `url` and `mainEntityOfPage` all matching that post's
      real data. `bun run verify`: 8/8 green, audits unchanged, `dist/client`
      unchanged at 10,006,485 bytes (the schema ships in the Worker bundle, not
      the client). No deploy.

- [ ] **B10. Decide on full-content RSS.** The feed carries only the dek, so
      every reader bounces to the site. Needs a product call, not code. Effort: S.
      **Blocked on you:** the smallest decision is whether `/rss.xml` items carry
      the full post body (readers stay in their feed app, the site loses the
      visit) or keep the current dek-only teaser; the code change is a few lines
      either way once you pick.

- [x] **B11. Resource downloads are theatre too.** Done as the label option:
      gating would need Sites auth plus R2 and a product call about whether
      these sample files should be gated at all, so the UI now tells the truth
      instead of pretending. The download dialog says "Demo form: the sample
      file is public and downloads without these details" and links it directly
      — `Download without the form` → `/api/resources/:id/file` with the real
      filename — while the footer still states that no subscription is saved and
      no email is sent. The gate naming is gone from the code (`gate` state →
      `active`/`sampleDownload`, `gate-title` → `download-title`) and the worker
      route carries a comment that the file is public on purpose. README and the
      style-guide specimen describe the dialog as a demo that gates nothing.
      The demo endpoint itself is unchanged: it validates the details, stores
      nothing and returns that same public URL.

      Actually gating the files remains open and is the M half of the original
      entry (Sites auth + R2, ownership checked in the Worker) — it needs that
      decision, not this label; it is tracked as B11b below.

      Verified: new `tests/resources.test.ts` (4 tests) fetches the sample file
      with no form, cookie or token and pins its `content-type`,
      `content-disposition` and `private, no-store` cache header; checks the demo
      POST validates details and returns exactly that URL; checks a bad email is
      rejected while the file stays reachable; and that unknown ids 404 on both
      routes (107 tests total). Served check on the workerd dev server:
      `GET /api/resources/marketing-plan-template/file` returned 200 `text/csv`,
      `attachment; filename="marketing-plan-template.csv"`, `private, no-store`
      and the real CSV body with no prior POST, and the POST returned
      `{ok:true,demo:true,url:"/api/resources/marketing-plan-template/file"}`; in
      the browser the `/resources` dialog rendered the public-file sentence and a
      `Download without the form` link pointing at
      `/api/resources/ai-content-playbook/file` (`download="ai-content-playbook.md"`).
      `bun run verify`: 8/8 green, audits unchanged, `dist/client` 10,006,801
      bytes (+316 B of copy). No deploy.

- [ ] **B11b. Actually gate the resource downloads (the M half of B11).**
      **Blocked on you:** the sample files are generated from `RESOURCES` and
      served by the public `GET /api/resources/:id/file`, so gating them needs
      two things only you can supply — a decision that these demo files should
      be gated at all, and Sites auth plus an R2 bucket to hold them, with the
      owner checked in the Worker. Smallest decision: gate them, or leave them
      public (the UI already says so) and close this item.

- [x] **B12. Internal-link check for posts.** Done, and it was not latent for
      long. New `src/content/links.ts` resolves every in-body link against the
      routes the site serves: published posts and their heading anchors, topic
      and tag pages (retired topics included, they 301), shows, author pages,
      `/feeds/<show>.xml`, the feeds/sitemap and the static pages. It reads the
      blocks `Inline` actually renders (paragraphs, list items, callouts),
      handles `#anchor` links against the same post's headings, skips external
      and `mailto:` URLs, and rejects relative paths with a message saying they
      must start with `/`. `scripts/build-content.ts` runs it before writing
      `posts.generated.ts`, so a typo fails `bun run content` (and therefore
      `bun run verify`, prebuild and the CI gate) with the file, the link and
      the reason; drafts' own links are checked, while drafts are not valid link
      targets because the site has no route for them yet.

      It immediately found a real dead link: `freeoffice-suite-review.md` had
      `distro[1](#3b3649e7-…)`, a WordPress footnote marker pointing at a block
      id the converter never carries. The orphan marker is gone, and
      `scripts/wp-html.ts` now drops `#<uuid>` block anchors instead of
      importing them as dead links. README documents the build-time check.

      Verified: new `tests/links.test.ts` (7 tests) checks the real corpus has
      no dead links, that every route family (post, post#heading, retired topic,
      tag, author, show, feed, static page, same-post anchor, external, mailto)
      resolves, that each broken target is reported with the right reason and
      names the post for a bad fragment, that only Inline-rendered blocks are
      scanned, and that `headingId` matches the renderer's `slugify` (114 tests
      total). Proof it fires on real content: adding
      `[our podcast notes](/blog/loop-podcast-human-touch)` to a real post built
      cleanly (402 blocks, exit 0); changing one character made
      `bun run content` exit 1 with
      `content/posts/aclevo-live-more-the-august-update.md:
      "/blog/loop-podcast-human-touc" — no post at "/blog/loop-podcast-human-touc"`;
      the file was restored and the build returned to 401 blocks. `bun run
      verify`: 8/8 green, audits unchanged, no baselines touched, `dist/client`
      10,006,759 bytes. No served-output claim to check — this is a build-time
      gate, and no dev server was needed. No deploy.

## Ranked follow-up proposals — brainstorm, 2026-11-28

Ranked by value to this blog, newest review first. C2, C3, C4, C6, C7, C8, C9
and C10 are done (below); C5 waits on the product decision that is yours, and
C11 is unstarted. The mission executes them one at a time, top down, each getting its
own verified entry above when it is done. The already-tracked open
items are **#6 / B1** (newsletter provider), **B10** (full-content RSS decision),
**B11b** (real gating), **H11** and **H12**; everything below is new unless it
says otherwise.

1. **C1. Put the project under version control.** — **Partly done: the repo and
   the first commit exist; pushing still waits on a remote.** `git init -b main`,
   the existing `.gitignore` extended with `.freebuff/` (alongside
   `node_modules`, `dist`, `.wrangler`, `/import`, `.dev.vars`, logs), and a root
   commit of 470 files, 15.4 MB: all 30 posts, `src`, `scripts`, `tests`, the
   Worker, `deploy.json`, the shipped `public/images` and the `media/` originals
   the image pipeline needs. The 273 MB WordPress disk image, `dist` and
   `node_modules` stay untracked, and `.github/workflows/verify.yml` can finally
   run once the repo has a remote. Nothing was pushed (no remote configured).
   Blocker for the rest: the remote URL the owner chooses.
2. **C2. Fail before the deploy, not at it: budget guard in `verify`.** — **Done.**
   `scripts/budget.mjs`, runnable as `bun run budget` and wired into `verify` as
   the `budget` step right after `postbuild` (so it fails before the two-minute
   audits and long before `sites_deploy`). It sums the regular files under
   `dist/client` — the assets directory `deploy.json` uploads — prints bytes
   used, bytes remaining, percent of cap and the trim levers, and exits 1 with
   the byte overage when the total is over. The cap lives in one place and one
   only: `CAP_BYTES` in `scripts/budget.mjs`, labelled as the 10 MiB Freebuff
   Sites plan limit (10,485,760 bytes); README's upload-budget paragraph points
   there. Verified: direct run and the gate both report 10,006,759 of 10,485,760
   bytes, 479,001 bytes (467.8 KiB) left, 95.4% of cap, 325 files; a temporarily
   lowered cap exited 1 naming 1,006,759 bytes (983.2 KiB) over and 111.2% of
   cap; the real cap restored verbatim and the guard passed again; `bun run
   verify` 9/9 with the audits unchanged. No deploy.
3. **C3. Serve the article body, not just its `<head>`.** — **Done.** For
   `/blog/<slug>` the Worker's rewrite now writes the post itself into `#root`:
   `src/worker/article-html.ts` renders the title, dek, byline (author link),
   date as `<time datetime>`, topic link and every body block — paragraphs, h2/h3
   with the client renderer's own heading ids, quotes, lists, code, callouts,
   stats, and photo figures with their `srcset`/alt — as escaped HTML with a
   `<style>` scoped to the theme tokens. A crawler that does not execute
   JavaScript, a text browser or a reader with JS off now gets a readable
   article instead of an empty shell; `createRoot()` clears `#root` on first
   render, so hydration replaces the markup rather than duplicating it. Non-
   article routes and the 404 inject nothing. Verified: new
   `tests/ssr-body.test.ts` (6 tests, 120 total) pins the body inside `#root`,
   the byline/date/topic, heading ids matching `slugify`, bold/link markdown
   becoming real markup, no injection on `/`, `/blog`, a topic, an author, a
   podcast or the 404 route, and escaping of hostile titles, bodies and alts
   (one `<article>` in, one out). Real served output from `vite preview` on the
   built client and Worker: `/blog/aclevo-live-more-the-august-update` → 200 with
   `<div id="root"><article data-ssr="article">`, one `h1`, seven `h2` ids, 32
   paragraphs and 1,632 words of archive text; the five non-article URLs emitted
   no injected body and the unknown slug still returned 404. In the hydrated
   browser the injected markup is gone (`[data-ssr="article"]` count 0, one
   `h1`, title unchanged), so it is replaced, not duplicated. `bun run verify`
   9/9 in 120.7s; `dist/client` unchanged at 10,006,759 bytes (Worker-only
   change), budget still 95.4%. No deploy.
4. **C4. Full-text search.** — **Done.** Search now reads each post's body
   (`src/lib/search.ts`), not just its card: `searchPosts` flattens every
   prose-bearing block (paragraphs, headings, quotes and cites, lists, callouts,
   stats, code, image captions), strips the inline Markdown markers, and
   requires every term (AND). Ranking keeps its shape — title 3, dek/tag/author
   1, body-only 1, newest first on a tie — and a body-only hit carries a
   `…`-trimmed snippet around the earliest match, which the palette renders with
   each term in `<mark>`. Bodies were already in the bundle through
   `posts.generated.ts`, so no separate index ships; the client grew 1,740 bytes
   to 10,008,499 (95.5% of cap, 477,261 left). Verified: new
   `tests/search.test.ts` (7 tests, 127 total) against the real corpus — a word
   that appears only in a body is findable and its snippet contains it,
   "neocities" resolves to the static-blog post while that post's card never
   mentions the word, a title match outranks a body-only match, `neocities
   zzzqqq` returns nothing (AND), case and spacing do not matter, author/topic/
   tag terms still match, the empty query is the five newest with no snippets,
   and regex characters in a query are searched as text. Real interaction on
   `vite preview` (built client): Ctrl+K, typed "neocities" → 1 result,
   "… Publishing on GeoCities A Classic Static Web-host: NeoCities – …" with two
   `<mark>NeoCities</mark>`, `aria-activedescendant` pointing at that post, Enter
   navigated to `/blog/blogging-with-a-static-blog-static-vs-dynamic-websites`,
   and the console stayed empty. `bun run verify` 9/9 in 120.7s.
5. **C5. Decide full-content RSS (B10).** Already tracked, listed here because
   it is the cheapest distribution win: an archive blog is read in feed readers,
   and dek-only items force a site visit for every post. Effort: S once decided.
6. **C6. Tell the truth about the archive.** — **Done:** the label **and** all
   four text repairs. `src/content/archive.ts` holds the provenance rule
   (`ARCHIVE_CUTOFF = '2022-01-01'`: the archive ends in July 2021, the rebuild
   starts in December 2025) and `archiveNote`, the single string both renderers
   use. Each of the 25 restored posts shows a pill under its byline — "From the
   archive — first published March 22, 2017" — in the page React renders
   (`src/pages/Article.tsx`, `Archive` icon) **and** in the no-JS HTML the Worker
   serves (`src/worker/article-html.ts`); current posts get nothing.

   The four damaged sentences were repaired in their `.md` files, restoring the
   original wording from the Wayback copy where one exists, and their text is
   what the served HTML now carries:
   - static-blog post: "Soalternative to Wordpressme even embed features…" →
     "Some even embed features into the website to make them more dynamic."
     (recovered from the archived page), with NeoCities and Netlify linked to
     `neocities.org` and `www.netlify.com` instead of a doubled
     `web.archive.org/.../neocities.html`.
   - Discord post: `to comply with"**COPPA**", Discord will delete knowingly
     collect` → `to comply with **COPPA**, Discord will delete or not knowingly
     collect personal information`, and "contact Discord staff" points at
     `support.discord.com` instead of an archived Cloudflare email-protection
     page.
   - LateralGM: the concatenated `.../github.com/enigma-dev/enigma-dev.html`
     link → `https://github.com/enigma-dev/enigma-dev`.
   - Slushie: the milkshake cross-link →
     `/blog/vegan-dairy-free-oreo-milkshake-ice-cream-optional`.

   `ARCHIVE.md` now has "Repairs made to the archive text" with was/now per
   post, and says what remains (other Wayback external links, which is C7's
   sweep); README points at it. Verified: `tests/archive.test.ts` (10 tests, 137
   total) pins 25 archive / 5 current posts and the 2017-03-22 / 2021-07-01
   ends, checks all 30 served articles for the note and its absence on current
   posts, checks the note names the original date, and for each repaired post
   asserts the served HTML contains the repaired sentence and its new link and
   no longer contains the damage (`Soalternative`, `neocities.html`, `delete
   knowingly`, `email-protection`, `enigma-dev.html`,
   `lateralgm-gamemaker-os-alt`, the Wayback milkshake URL), plus that ARCHIVE.md
   says "Repairs made" and not "A repair would". Real output from the fresh
   `bun run verify` build served by `vite preview`: all four routes → 200 with
   the repaired sentences and links verbatim — `Some even embed features into
   the website to make them more dynamic.` + `href="https://neocities.org"` +
   `href="https://www.netlify.com"`; `in order to comply with <strong>COPPA</strong>,
   Discord will delete or not knowingly collect personal information.` +
   `href="https://support.discord.com"`;
   `href="https://github.com/enigma-dev/enigma-dev"`;
   `href="/blog/vegan-dairy-free-oreo-milkshake-ice-cream-optional"` — with every
   damaged fragment absent. `bun run verify` 9/9 in 121.0s; `dist/client`
   10,008,569 bytes (95.5% of cap, 477,191 left). No deploy.
7. **C7. External-link audit for the archive.** — **Done.** `bun run audit:links`
   (`scripts/audit-links.ts`, with the reading rules in
   `src/content/external-links.ts`) reads every post in `content/posts`, probes
   each external URL with HEAD then GET, resolves the original behind each
   `web.archive.org` wrapper, and writes `LINK-REPORT.md`: one row per link with
   its status, the original's status and a verdict. It is deliberately not a
   `verify` step — it needs the network and the archive is slow and
   rate-limited. `--unwrap` applies the one verdict that needs no judgement (a
   clean wrapper whose original answers 2xx) and nothing else; malformed
   wrappers are flagged, never stripped (the old shortener's doubled host,
   pinned in the tests). The sweep found **64 external links across 30 posts**,
   31 wrapped, 0 malformed, and **18 wrappers whose original still answers** —
   those 18 are now direct links in five posts: `a-new-aclevo-the-may-update`
   (material.io, two 1001fonts pages), `arch-linux-experiments-1` (two forum
   threads, two wiki sections, Manjaro repo list), `discord-and-their-new-…`
   (blog post, privacy, guidelines, NAI opt-out), `how-to-be-anonymous-…`
   (Wikipedia, SecureVPN, That One Privacy Site, Hola, PCWorld) and
   `how-to-remove-your-facebook-…` (the Reddit list). The four Arch Linux links
   had also been wrapped in `**…**`, which the inline renderer reads as bold
   text, so they had never rendered as links; the bold is removed and they do
   now. **Thirteen wrappers stay on purpose** because the original is gone and
   the archived copy is the only working destination (`aclevo.xyz` contact
   page, `github.com/Aclevo/SuperNova`, two `cobweb-aclevo.org` posts, the
   Discord support article, `optout.aboutads.info`, two `guide.neverware.com`
   pages, three image captures). **Needs a decision, not a guess** (also in
   `ARCHIVE.md`): the three `[Image: …]` links in the May update point at
   archived `aclevo.xyz` uploads that were never captured and have no local
   file; the WebRTC Control URL is truncated in the source itself
   (`addons.mozilla.org/en-US/firefox...le-webrtc/`) so its target cannot be
   recovered; and `aclevo.com/blog`, `oreo.com/oreo-cookies`,
   `maplestory2.nexon.net`, `finalfantasyxv.squareenixgames.com`,
   `cobweb-aclevo.org` and two `faq.mariokarttour.com` articles are 404 or their
   host is gone — each replacement would be choosing a new destination for the
   author. Verified: new `tests/external-links.test.ts` (9 tests) pins the
   wrapper/timestamp/original reading, the doubled-host flag, that a wrapper's
   payload is not counted twice, that no post on disk carries a malformed
   wrapper, and — against the served HTML — each of the five repaired posts: the
   direct links are present and the wrapper fragments they replaced are absent,
   with the archived copies kept on purpose still there. `bun run verify`: 9/9,
   146 tests, `dist/client` 10,007,779 bytes (95.4%, 477,981 left). No deploy.
8. **C8. Accessibility audit beside the contrast and layout ones.** — **Done.**
   `bun run audit:a11y` (`scripts/audit-a11y.mjs`, running axe-core 4.14.1 as a
   devDependency only, so nothing ships) drives headless Chromium over CDP
   against `vite preview` — the built client — on four routes (`/`, the first
   post, `/styleguide`, `/podcasts`), in both themes, at 1440px and 390px. It
   runs axe's default rules and counts WCAG 2.0/2.1/2.2 A and AA plus the
   structural rules C8 names: `region`, `landmark-one-main`, `landmark-unique`,
   `heading-order`, `page-has-heading-one` (and `target-size`, which is WCAG
   2.2 AA). The other best-practice rules are neither printed nor counted. The
   second half of the script drives the overlays with real key events, because
   focus behaviour is not something a rule set can assert: search opens from the
   nav at 1440 and 390px, the dialog has an accessible name and `aria-modal`,
   focus moves into it, Tab stays inside for `focusables + 2` presses, Escape
   closes it and focus returns to the nav; the mobile menu opens at 390 and
   768px with a labelled close control, `aria-expanded="true"` on the opener and
   Escape to close; the player starts from `/podcasts` with a named region,
   every control named, and a `Seek` scrubber with `aria-valuetext`
   ("0:00 of 48:00").

   **The one real defect it found** was on every route in both themes: the
   wordmark link carried `aria-label="Aclevo Blog home"` while its visible text
   is `Aclevo` + `Blog` with no space between the spans — so the visible text
   ("AclevoBlog") is not part of the accessible name. That is a WCAG 2.5.3
   label-in-name mismatch and it breaks voice control ("click Aclevo Blog"
   matches nothing); axe reported it twice per page (header and footer, the same
   `Logo`). Fixed in `src/components/Nav.tsx`: the `aria-label` is gone and the
   space between the two spans is a real text node, so the link's name is the
   text on screen, "Aclevo Blog", while the two-colour wordmark is unchanged.
   Everything else the audit covers was already correct — focus trap and
   restore, `aria-modal`, every control named, landmarks, target size — so the
   only other change is the gate step itself.

   The shell is React-rendered, not part of the Worker's static HTML, so the
   test assertion belongs on the markup React produces: `tests/a11y.test.ts`
   server-renders `Logo` with `react-dom/server` and asserts no `aria-label`, the
   visible text exactly "Aclevo Blog", the two-colour spans intact, and that
   `audit:a11y` is a `verify` step while `axe-core` is a devDependency and not
   a runtime one (it must not reach the bundle). The browser-side proof is the
   audit itself: 16 route × theme × width runs with 0 violations and all five
   behaviour probes green, and on the running preview the header link reads
   `text: "Aclevo Blog"`, `ariaLabel: null`. The audit fails rather than passing
   quietly if the page has not hydrated (an unhydrated document has no `main`
   and no `h1`), which is how a stale preview was caught during this work.
   Verified: `bun run verify` **10/10 in 213.4s** — the gate grew from nine
   steps to ten because C8 adds the step it asked for; 150 tests in 18 files;
   `dist/client` 10,007,752 bytes (95.4% of cap, 478,008 left). No deploy.
9. **C9. Consolidate topics and tags.** — **Done.** The 30 posts carried **75
   distinct tags**, 63 of them on a single post: four spellings of "pacman", four
   of "mario kart", "slushie tutorial" / "juice to slushie" / "drink to slushie"
   on one recipe, and so on. Each tag generated its own `/tags/<name>` page with
   one article on it, so those pages were dead ends and the tag links were split
   75 ways.

   **The merge.** `TAG_ALIASES` in `src/content/schema.ts` maps every one of
   those tags onto a **17-tag vocabulary** (`AI`, `Aclevo`, `Blogging`, `Brand`,
   `Content`, `Customer Service`, `Email`, `Games`, `Leadership`, `Loop`,
   `Marketing`, `Planning`, `Privacy`, `Recipes`, `Sales`, `Software`,
   `Templates`); `scripts/build-content.ts` applies the alias when it writes the
   generated index, so the Markdown keeps what the authors wrote and every page,
   chip, feed, sitemap entry and JSON-LD `keywords` carries the merged tag.
   Nothing is deleted: `RETIRED_TAGS` (built from the same alias table, 63 entries)
   feeds a Worker `app.use('/tags/:id')` that **301s** the old URLs to the merged
   page, the way `RETIRED_TOPICS` already handled retired topics. No redirect
   shadows a live tag page and every target is a served page (pinned by a test).
   Each archive-derived tag now groups at least two articles: `Software` 5
   (FreeOffice, CloudReady, GPL, Arch/pacman, LateralGM), `Games` 4 (FFXV,
   Maplestory 2, Mario Kart Tour, Smash Ultimate), `Aclevo` 3, `Brand` 2, `Blogging`
   2, `Privacy` 2 (Discord, Facebook), `Recipes` 2.

   **Deliberately left alone:** the site's own five posts keep the tags their
   editors gave them (`AI`, `Templates`, `Planning`, `Sales`, `Email`, `Content`,
   `Customer Service`, `Brand`, `Leadership`, `Loop`, `Marketing`) — those are not
   archive leftovers, and eight of them are still one-article pages. Merging those
   further would be an editorial decision about the current site, so it is left to
   you rather than guessed; `ARCHIVE.md` says so in its "Tags" section.

   **Verified against the real posts and the real Worker** (`bun run dev`, then
   curl): `/tags/slushie-tutorial`, `/tags/juice-to-slushie` → 301
   `/tags/recipes`; `/tags/pacman-package-manager`, `/tags/arch-linux-experiments`
   → 301 `/tags/software`; `/tags/mario-kart` → 301 `/tags/games`;
   `/tags/discord-update`, `/tags/live-without-using-facebook` → 301
   `/tags/privacy`; `/tags/aclevo-2021-update` → 301 `/tags/aclevo`;
   `/tags/recipes`, `/tags/software`, `/tags/games`, `/tags/brand` → 200 with
   `<title>#Recipes | Aclevo Blog</title>` and the matching `og:title`, and
   `/tags/not-a-tag` → 404. The served article HTML for
   `/blog/make-your-own-slushie-in-only-5-easy-steps` carries
   `"keywords":"Recipes"` and no longer contains "slushie tutorial"; `/sitemap.xml`
   lists exactly 17 `/tags/…` URLs and none of the retired ones. New
   `tests/tags.test.ts` (9 tests) pins all of that, plus: every tag in
   `content/posts` maps into the vocabulary, the four-spelling recipes now carry
   one tag, each tag has one page whose slug round-trips, and each alias target is
   a served page that is not shadowed. `tests/content.test.ts` now compares the
   generated index to the Markdown **with the documented alias applied** — still
   byte-for-byte for everything else, so a stale module still fails. `bun run
   verify` **10/10 in 214.3s**, 159 tests in 19 files, `dist/client` 10,008,892
   bytes (95.5% of cap, 476,868 left). No deploy.
10. **C10. Know what gets read.** — **Done for the part that does not need you;
    the provider is yours.** The 404 page's rail said "Popular right now" over
    `featuredPosts()` — editor picks wearing a reader-number label, because the
    site has no analytics and no reader numbers at all. It now tells the truth
    and has a real data path:

    - `MOST_READ` in `src/data.ts` is the ranking: post slugs in read order,
      shipped **empty**. `mostReadPosts()` resolves it against published posts,
      drops a slug that no longer exists and any duplicate, and caps the list, so
      a deleted article can never leave a hole in the rail.
    - `src/components/MostRead.tsx` renders one of two honest states. With
      entries: "Most read" and "The pieces readers open most, according to the
      site’s analytics." With none (today): "Start here" and "A few pieces we
      would hand a first-time reader. The site does not track readers, so this
      is not a ranking." Cards are real posts either way — no counts, no rank
      badges, no invented order.
    - `src/pages/NotFound.tsx` renders that rail instead of the old section. No
      analytics snippet, no vendor, no placeholder id went into the HTML.

    **Verified:** new `tests/popular.test.ts` (7 tests) server-renders the real
    component with the real posts and asks the real Worker: as shipped it says
    "Start here", carries the "does not track readers" copy, links three real
    `featuredPosts()`, never says "Most read" or "Popular right now"; given real
    slugs it becomes a "Most read" ranking in that order, drops an unknown or
    repeated slug, and does not pad a short list with editor picks under a
    ranking heading; `MOST_READ` is empty and every entry it ever gets must
    resolve to a published post; `/no-such-page` is a 404 titled "Page not found
    | Aclevo Blog" with no popularity claim. Against the built client
    (`vite preview`, `/no-such-page`): h1 "This page went to press without us",
    rail heading **"Start here"**, the honest copy, links to
    `/blog/prompt-library-for-marketers`, `/blog/cold-email-templates`,
    `/blog/support-is-the-new-marketing`, and `Popular right now` absent. Against
    the Worker (`bun run dev`): `/no-such-page` → **404** with
    `<title>Page not found | Aclevo Blog</title>` and the same absence; `/` still
    200. `bun run verify` **10/10 in 212.7s**, 166 tests in 20 files,
    `dist/client` 10,009,570 bytes (95.5% of cap, 476,190 left).

    **Needs you:** the analytics provider and key. That is the only way
    `MOST_READ` can ever be filled honestly — nothing is tracked today, so there
    are no numbers to rank, and inventing a vendor, a script id or a ranking was
    the one thing this entry could not do. When you have data, paste the top
    slugs into `MOST_READ`, best first, and the rail becomes a real "Most read".
11. **C11. Per-post share cards.** Every share uses the post cover, and archive
    covers are low-res screenshots. Generating 1200×630 cards at build would fix
    previews, but ~30 cards at ~60 KB each is ~1.8 MB against 479 KB of
    headroom, so this only works after C2 (or by rendering cards on demand in
    the Worker). Effort: M, and cap-gated.

## Archive cleanup mission — 28 November 2026

Nine ranked follow-ups from the full archive scan. They are worked in order;
each is checked off only when its change is in the tree and its focused checks
pass. Items that need an owner decision say so instead of inventing an answer.

- [x] **A1. Source-fidelity audit.** Compare every restored post with its
      canonical WordPress post in `import/mysql.tar.gz` (read-only, MariaDB
      10.11) and record what matches, what differs and what is genuinely
      missing. The audit must cover all 25 posts, distinguish WordPress source
      revisions from Wayback Nuxt revisions, and produce `ARCHIVE-SOURCES.md`
      plus a test that the report still covers every current slug. **Done:**
      `ARCHIVE-SOURCES.md` records all 25 posts, 275 source blocks and the nine
      inspected representation differences; `tests/archive.test.ts` keeps the
      report complete.

- [x] **A2. Legacy Nuxt URL redirects.** The Worker already 301s WordPress
      date permalinks, but the old site also served `/blog/post/<old-slug>/`.
      Add an explicit old-to-current slug table and a `/blog/post/:slug` redirect
      so old inbound links and search results keep working, with tests for known
      aliases, current slugs and unknown slugs. **Done:** `/blog/post/*` now
      301s through `LEGACY_POST_SLUGS` (starting with the known LateralGM
      alias) and tests cover current, aliased and unknown slugs.

- [x] **A3. Italic rendering.** Seven archive passages use single-asterisk
      emphasis, but both inline renderers only understand bold, code and links,
      so guest commentary and the Discord NSFW label currently show literal
      asterisks. Add `*italic*` support to `Blocks.Inline` and the Worker's SSR
      inline renderer, test both, and document the syntax in README. **Done:**
      both renderers emit `<em>`; React and served-HTML tests cover the May
      commentary, Discord's NSFW label and the static-blog examples.

- [x] **A4. Resolve dead archive media and links.** Recover the three May-update
      images if any source survives; otherwise remove the dead image links while
      keeping their captions as text. Replace the truncated WebRTC Control link
      with the real add-on if it can be identified. For the remaining dead
      destinations, either use a working/archived equivalent or record a clear
      owner-decision entry in `ARCHIVE.md`; never invent a URL. **Done:** the
      dead May image links are replaced by italic caption text, the WebRTC,
      Oreo, Aclevo, Final Fantasy, MapleStory and Discord links are repaired,
      and the contact-form, SuperNova, Arch cross-post and sign-in-gated Mario
      Kart destinations are recorded as owner decisions.

- [x] **A5. Policy-bound copyedit pass.** Fix only unambiguous remaining errors
      such as `it may co-hosted`, `Consumers should this alternative`, `features
      that Game Maker for free` and `a MMORPG`; leave voice, style and ambiguous
      phrasing alone. Record each fix and the deliberately skipped examples in
      `ARCHIVE.md` and pin the changed text in tests. **Done:** fixed the missing
      auxiliary, two missing verbs, and the `a MMORPG` article; recorded the
      repaired posts and the reviewed-but-untouched voice examples.

- [x] **A6. Archive-integrity guard.** Add a test that scans every Markdown file
      for the damage classes fixed by hand: glued bold markers, malformed link
      boundaries, known brand fragments and repeated import artifacts. The guard
      must fail with the file and line, and must not rewrite content. **Done:**
      `tests/archive-integrity.test.ts` checks all 25 files for glued emphasis
      and links, doubled connectors, known brand fragments and the typos fixed
      in A1–A5; it reports `file:line` and changes nothing.

- [x] **A7. Archive alt-text and caption audit.** Inspect the covers and in-body
      images, replace clearly wrong or empty descriptions (for example the
      static-blog cover's "icon, finance, bank"), and pin the corrected alt text.
      Captions and credits are checked at the same time; no generated text is
      added where the image cannot be seen. **Done:** corrected eleven clearly
      wrong cover descriptions and both FreeOffice figure descriptions and
      captions, and pinned the corrected text in `tests/archive.test.ts`.

- [x] **A8. Machine-readable archive source manifest.** Add one entry per post
      with WordPress ID, original date, known legacy slugs, source availability
      and audit status. Use it from the archive tests so a restored post cannot
      disappear from the provenance record. **Done:**
      `src/content/archive-sources.ts` holds all 25 WordPress IDs, dates, block
      counts and legacy slugs; `tests/archive-sources.test.ts` checks them and
      the A2 redirect map is generated from the same manifest.

- [x] **A9. Archive licensing and attribution decision.** Record that the
      original site declared its content CC-BY-SA 4.0, decide whether that notice
      belongs on the rebuilt archive, and implement the smallest honest option
      (documentation or a reader-facing attribution) without asserting a licence
      the owner has not chosen. **Done:** `ARCHIVE.md` records the archived
      `CC-BY-SA 4.0` footer and the decision to keep it as provenance only; no
      site-wide licence claim is rendered until the owner confirms it.
