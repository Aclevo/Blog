# Aclevo Blog — TODO and handoff

**Status (28 November 2026): the archive cleanup is complete, the build is verified, and it is deployed to Preview at https://aclevo-blog-pr1z8d-preview.freebuff.site. Production is intentionally left not deployed and not published, so the bare domain https://aclevo-blog-pr1z8d.freebuff.site answers `Not found` (HTTP 404) until it is published; the working URL is the Preview one.** The Preview environment serves the current 25-post build; the route checks below were run against that live origin. The remaining open items are explicitly owner decisions and none of them blocks the Preview upload.

This file replaces the older 1,200-line build log, which still described 30 demo posts, 17 tags, podcasts and resources that the credibility pass removed. Every prior item ID is retained below so nothing was silently dropped. Detailed archive provenance lives in `ARCHIVE.md`, `ARCHIVE-SOURCES.md` and `LINK-REPORT.md`; build and deployment instructions live in `README.md`.

## Current verified state

- **Content:** 25 restored archive posts, 350 blocks, 4 real authors, 5 topics, 7 tags. No demo posts, podcasts, resources or invented reader counts remain.
- **Verification:** `bun run verify` → **10/10 checks passed**, 167 tests, 0 failures. This includes content generation, typecheck, tests, contrast, production build, postbuild, budget, accessibility and layout audits.
- **Upload artifact:** `dist/blog/index.js` is 203,545 bytes; `dist/client` is 7,948,828 bytes across 257 files (75.8% of the 10 MiB cap, 2,536,932 bytes headroom). `deploy.json` names those exact paths, compatibility date `2026-09-29`.
- **Worker smoke test (Wrangler/workerd):** all 25 `/blog/<slug>` routes return 200 with a `<title>`, canonical URL and absolute `og:image`; all 16 topic/tag/author pages return 200; the LateralGM legacy URL returns a 301; `/rss.xml` has 25 items; `/sitemap.xml` has 44 URLs; `/robots.txt` returns 200; `/blog/does-not-exist` returns 404; images and JS return the expected content types.
- **Repository:** the archive work is committed; this TODO rewrite is the only modified file in the worktree, and no source or build file changed in this pass. No remote is configured. The build is local and ready; nothing has been pushed, and nothing has been published beyond the Preview deployment described below.
- **Sites:** project `36ba8f05-e060-42ba-8425-c4eba6cb7159` (“Aclevo Blog”). Preview is published at https://aclevo-blog-pr1z8d-preview.freebuff.site and now serves the **current verified build** (deployment receipt `96cdb034-fe15-4a05-a7a4-45cf40a2399d`, succeeded 28 Nov 2026 05:44 UTC). Production is not deployed (`deployed_at: null`), not published, and has no operations; the owner has decided it stays that way for now. **Consequence: the bare domain https://aclevo-blog-pr1z8d.freebuff.site returns a plain `Not found` (HTTP 404, `content-type: text/plain;charset=UTF-8`, 9-byte body) from the hosting layer, not from this Worker. That response is expected while Production is unpublished and is not a build or route defect. The working site is the Preview URL.**

## Upload readiness

- [x] **U1. The upload artifact is within the Sites limits and matches `deploy.json`.** `bun run build` + `bun run budget`: 7,948,828 / 10,485,760 bytes, 257 files, no hidden files or source maps; `deploy.json` points at `dist/blog/index.js` and `dist/client`.
- [x] **U2. The built Worker serves the real site, not just a successful build.** Wrangler smoke test on the built output: 25/25 posts 200, 16/16 topic/tag/author pages 200, 1/1 legacy aliases 301, RSS 25 items, sitemap 44 URLs, real 404, correct asset types. The test server was stopped afterwards.
- [x] **U3. Deploy the verified build to Preview only.** Owner chose Preview. `sites_deploy` succeeded (receipt `96cdb034-fe15-4a05-a7a4-45cf40a2399d`, 28 Nov 2026 05:44 UTC) against the existing published preview. Live verification on https://aclevo-blog-pr1z8d-preview.freebuff.site: `/`, `/blog`, `/newsletters`, `/saved`, `/styleguide` all 200; all **44/44 sitemap URLs** 200 (25 posts, 5 topics, 7 tags, 4 authors, plus home/blog/newsletters); `/rss.xml` 200 with **25 items**; `?topic=games` 200 with **7 items** and an unknown topic 404; `/robots.txt` 200; the LateralGM legacy URL 301 → `/blog/lateralgm-an-open-source-alternative-to-gamemaker`; `/blog/this-post-does-not-exist`, `/podcasts`, `/resources`, `/feeds/loop.xml` and `/api/resources/foo/file` all 404; sampled post HTML carries `<title>`, `rel="canonical"` and an absolute `og:image`. **Production remains undeployed and unpublished by owner decision**, so the bare https://aclevo-blog-pr1z8d.freebuff.site domain answers `Not found` (HTTP 404, `text/plain`, 9 bytes) until it is published; share the Preview URL instead.

## Completed — archive cleanup mission (A1–A9)

- [x] **A1. Source-fidelity audit.** `ARCHIVE-SOURCES.md` covers all 25 posts, 275 source blocks and nine inspected representation differences; `tests/archive.test.ts` and `tests/archive-sources.test.ts` keep the manifest complete.
- [x] **A2. Legacy Nuxt URL redirects.** `/blog/post/lateralgm-gamemaker-os-alt/` returns 301 to the current LateralGM post; current and unknown slugs are covered by tests. This is the only differing legacy slug in the manifest.
- [x] **A3. Italic rendering.** Both `Blocks.Inline` and the Worker’s SSR renderer emit `<em>`; the rendered May-update page contains the restored italic commentary and the Discord NSFW label.
- [x] **A4. Resolve dead archive media and links.** Three dead May-update image links became italic “Image not recovered” captions; WebRTC, Oreo, Aclevo, Final Fantasy, MapleStory and Discord links were repaired. The remaining owner decisions are O6–O10 below.
- [x] **A5. Policy-bound copyedit pass.** The missing auxiliaries/verbs and `a MMORPG` were fixed; ambiguous voice examples were left alone and recorded in `ARCHIVE.md`.
- [x] **A6. Archive-integrity guard.** `tests/archive-integrity.test.ts` scans all 25 Markdown files for glued emphasis/links, doubled connectors, known brand fragments and the repaired typos; failures report `file:line`.
- [x] **A7. Archive alt-text and caption audit.** Eleven wrong cover descriptions and both FreeOffice figure descriptions/captions were corrected; `tests/archive.test.ts` pins the repaired text.
- [x] **A8. Machine-readable archive source manifest.** `src/content/archive-sources.ts` holds all 25 WordPress IDs, dates, block counts and legacy slugs; `tests/archive-sources.test.ts` checks it, and the A2 redirect map is generated from it.
- [x] **A9. Archive licensing and attribution decision.** `ARCHIVE.md` records the archived CC-BY-SA 4.0 footer and keeps it as provenance only; no site-wide licence claim is rendered. Whether to adopt that licence remains owner decision O11.

## Completed — earlier hosting decision (H1–H10)

- [x] **H1. Keep bundled Markdown; add no runtime content infrastructure.** The Worker exposes only the `ASSETS` binding; no D1 table, admin editor or R2 write path was built.
- [x] **H2. Content generates from Markdown.** `bun run content` → `25 posts, 350 blocks -> src/content/posts.generated.ts`.
- [x] **H3. Typecheck passes.** `bun run verify` step `typecheck` passes.
- [x] **H4. The production build produces what `deploy.json` uploads.** Current Worker 203,545 bytes; client 7,948,828 bytes / 257 files; paths and compatibility date match `deploy.json`.
- [x] **H5. The built Worker serves every post.** Wrangler test: 25/25 posts 200, each with article title, canonical URL and absolute `og:image`.
- [x] **H6. RSS feed.** `/rss.xml` returns 25 items with `application/rss+xml`; it supports the `?topic=<id>` filter (`?topic=games` → 7 items; unknown topic → 404). There are no show feeds because the podcast demo was removed.
- [x] **H7. Sitemap and robots.** `/sitemap.xml` has 44 URLs, including all 25 posts; `/robots.txt` allows all and points at the sitemap.
- [x] **H8. 404 and SPA fallback behave.** `/blog/does-not-exist` is a real 404; `/blog` is 200; built images and JS assets are served with correct content types.
- [x] **H9. Docs match the decision.** `README.md` says publishing is a deploy and points here for the R2/D1 triggers; `deploy.json` is the upload manifest.
- [x] **H10. Create the Freebuff Site and publish a preview.** Site and preview environment exist and are published. This proves the hosting path, **not** that the current build is live: the preview still serves the old build, which U3 addresses.

## Completed — redesign, content layer and backlog (IDs retained)

- [x] **1. Inline share rail.** `ShareRail` uses the `vertical` flag; `tests/layout.test.ts` fails if the old `xl:flex-col` stacking returns.
- [x] **2. Theme toggle.** Light palette plus `[data-theme='dark']` overrides; the layout/contrast audits and `tests/layout.test.ts` cover the semantic tokens.
- [x] **3. One article gutter.** `.panel-gutter` aligns header, cover and prose; `tests/layout.test.ts` pins it.
- [x] **4. Responsive images.** JPEG/WebP/AVIF ladders are generated by `bun run images`; `tests/images.test.ts` checks every shipped photo, and `bun run budget` covers the result.
- [x] **5. Layout guard.** `tests/layout.test.ts` plus `audit:layout` (320–1920px) are part of the 10-check gate; no overflow or edge drift.
- [x] **7. Scroll cost.** The fixed background moved to a fixed `body::before`; `tests/layout.test.ts` rejects `background-attachment: fixed`. This is structural, not a low-end-device benchmark.
- [x] **8. Contrast.** `contrast` checks token pairs and `audit:text` walks the rendered DOM in both themes; both are green in the current gate.
- [x] **9. Focus moves on route change.** `src/App.tsx:46` focuses `<main>` when the pathname changes; this implementation is not separately exercised by the 10-step gate.
- [x] **10. Route splitting.** Every route except Home is lazy-loaded with a Suspense boundary; the production build completes without the former large-chunk warning.
- [x] **11. Self-hosted fonts.** The three font files are served from `/fonts`; no Google Fonts stylesheet or third-party font preconnect remains.
- [x] **12. No body overflow mask.** `audit:layout` reports zero horizontal overflow from 320px up; the mobile header’s Subscribe button is hidden where the drawer carries it.
- [x] **13. `3xl` rail decision.** The rail stays at 1792px; the style guide and `tests/layout.test.ts` document the trade-off.
- [x] **14. Posts in a content layer.** 25 Markdown posts parse to 350 blocks; the generated module matches the Markdown and all original routes remain.
- [x] **15. Style guide.** `/styleguide` documents the shell, gutter, article grid and rail threshold, including the self-hosted type scale.
- [x] **B2. Drafts and scheduled publishing.** `isPublished` filters at build time; `tests/publish.test.ts` covers past/today/future/draft and keeps staged posts out of routes, feeds and sitemap.
- [x] **B3. CI gate.** `bun run verify` runs the 10 steps in order and stops on failure; `.github/workflows/verify.yml` runs the same command with Chromium installed.
- [x] **B4. Per-post share images.** Every post has a photo cover, so `og:image` is the post’s own image; the current Worker smoke test confirms absolute share images on all 25 posts.
- [x] **B5. Preload the article cover.** `tests/head.test.ts` pins the served preload to the same AVIF candidates and `sizes` the cover renders.
- [x] **B6. Podcast honesty.** The podcast demo was removed in the credibility pass; there are no podcast routes or feeds left to mislabel (Wrangler: `/podcasts` and `/feeds/loop.xml` both 404). (Historical code fix retained in git history.)
- [x] **B7. AVIF beside WebP.** `tests/images.test.ts` checks every JPEG fallback plus both ladders at all widths; `bun run budget` keeps the extra ladder inside the cap.
- [x] **B8. Require alt text.** `src/content/parse.ts` rejects missing, blank, placeholder and filename alts; `tests/alt.test.ts` covers covers, figures and the real corpus.
- [x] **B9. JSON-LD `Article`.** `tests/jsonld.test.ts` parses the served block for real articles and checks the omitted-field and `</script>` escape cases.
- [x] **B11. Resource-download honesty.** The resource demo was removed; `/resources` is no longer a served route and no download endpoint remains (Wrangler: `/resources` and `/api/resources/foo/file` both 404). `tests/links.test.ts` treats `/resources` as invalid.
- [x] **B11b. Closed as obsolete.** There are no resource files or download routes left to gate; this is no longer a product decision. (If resources return, this item must be reopened.)
- [x] **B12. Internal-link check.** `src/content/links.ts` validates every in-body link at build time; `tests/links.test.ts` covers all route families and fails with file/link/reason.
- [x] **C2. Budget guard.** `bun run budget` is a gate step; current usage is 7,948,828 / 10,485,760 bytes with 2,536,932 bytes left.
- [x] **C3. Serve the article body.** `src/worker/article-html.ts` + `tests/ssr-body.test.ts` provide no-JS article HTML, heading ids and escaping; non-article routes inject nothing.
- [x] **C4. Full-text search.** `src/lib/search.ts` searches bodies and shows a snippet; `tests/search.test.ts` covers body-only hits, ranking, AND terms and hostile input.
- [x] **C6. Archive provenance label.** `src/content/archive.ts` marks pre-2022 posts in React and the Worker HTML; `tests/archive.test.ts` checks the repaired sentences and the archive note.
- [x] **C7. External-link audit.** `bun run audit:links` generated `LINK-REPORT.md`; the five repaired posts are pinned by `tests/external-links.test.ts`. Remaining dead destinations are owner decisions O6–O10.
- [x] **C8. Accessibility audit.** `bun run audit:a11y` runs axe-core and focus probes over four routes, both themes and two widths; it is part of the 10-check gate.
- [x] **C9. Consolidate topics and tags.** Seven served tags with `TAG_ALIASES` and 301s for retired tags; `tests/tags.test.ts` pins every alias and route.
- [x] **C10. Honest most-read rail.** `MOST_READ` is empty and the 404 rail says “Start here” and that the site tracks no readers; `tests/popular.test.ts` covers both states. Choosing an analytics provider is O3.

## Open — decisions only you can make

Each item says whether it blocks upload. Nothing here has been guessed or silently implemented.

- [ ] **O1. Newsletter provider (#6 / B1).** **Blocks upload: no.** `POST /api/subscribe` validates and discards addresses, and the UI says so. **Question: which email provider should receive signups, and will you add its API key in Sites → Secrets?**
- [ ] **O2. Full-content RSS (B10 / C5).** **Blocks upload: no.** **Question: should `/rss.xml` items carry the full post body, or keep the current dek-only teaser?**
- [ ] **O3. Analytics provider (C10 follow-up).** **Blocks upload: no.** `MOST_READ` stays empty until real reader numbers exist. **Question: which analytics provider, if any, should feed it, and will you supply the key?**
- [ ] **O4. Sites Storage panel (H11).** **Blocks upload: no.** **Question: does Sites → Storage let you upload a file?** This only decides whether a future R2 option needs an admin write route.
- [ ] **O5. Per-environment content propagation (H12).** **Blocks upload: no.** Only relevant if content moves to D1/R2. **Question: should content be written to both Preview and Production, or seeded from the repo on deploy?**
- [ ] **O6. Archived contact form.** **Blocks upload: no.** The May-update link to `aclevo.xyz/blog/contact.html` is dead in both the original and the archive. **Question: what should that link point to now, or should the link be removed?**
- [ ] **O7. SuperNova link.** **Blocks upload: no.** The May-update link to `github.com/Aclevo/SuperNova` is dead in both the original and the archive. **Question: should it point to a live repository/page, or should the sentence lose the link?**
- [ ] **O8. Arch Linux cross-post.** **Blocks upload: no.** The archived cross-post about the three hardest distributions is gone and is not in this archive. **Question: do you have a replacement URL, or should the link be dropped?**
- [ ] **O9. Mario Kart support articles.** **Blocks upload: no.** The two `faq.mariokarttour.com` links answer 404 and gate pages behind sign-in; no archived copy exists. **Question: keep the gated destinations, or remove the links?**
- [ ] **O10. `cobweb-aclevo.org` historical text.** **Blocks upload: no.** It is bare historical text, not a Markdown link. **Question: keep it as plain text, link it to the archived copy, or remove it?**
- [ ] **O11. Archive licence.** **Blocks upload: no.** `ARCHIVE.md` records the original “Website content is licensed under CC-BY-SA 4.0” footer as provenance only. **Question: should the rebuilt site carry that notice, or keep it documentation-only until you confirm the grant?**
- [ ] **O12. Git remote (C1).** **Blocks upload: no.** The repo is committed but has no remote. **Question: what remote URL should I add, and should I push?**
- [ ] **O13. Per-post share cards (C11).** **Blocks upload: no; optional.** Current share images are the post covers. **Question: should I generate 25 custom 1200×630 cards at roughly 60 KB each (~1.5 MB), or keep the covers?**

## Next action

The Preview upload is complete and verified, and **Production stays unpublished by owner decision (28 November 2026)**: `deployed_at: null`, `published: false`, no operations. No code change is pending.

**Where the site lives:** the working URL is https://aclevo-blog-pr1z8d-preview.freebuff.site. The bare production domain https://aclevo-blog-pr1z8d.freebuff.site returns a plain `Not found` (HTTP 404, `text/plain`, 9 bytes) until Production is published — that is the hosting layer answering for an environment with no deployment, not a broken route. Do not send readers to it or read a 404 there as a regression.

If Production is ever meant to go live, that is two separate actions — deploy `deploy.json` to the Production environment, then publish it — and both need explicit owner approval. None of O1–O13 blocks either upload.
