import { ArrowRight, Archive, ExternalLink } from 'lucide-react'
import { Link } from 'react-router'

import { Container, PageHeader, buttonClass } from '../components/ui'
import { POSTS, SITE } from '../data'
import { useMeta } from '../lib/meta'

/**
 * R7: the provenance story, written for readers rather than for developers.
 * ARCHIVE.md, ARCHIVE-SOURCES.md and LINK-REPORT.md hold the audit detail; this
 * page answers the questions a reader of an archived post actually has — what
 * Aclevo was, where these posts came from, why they stop in 2021 and what could
 * not be recovered.
 */
export function About() {
  useMeta({ title: 'About this archive', description: 'What Aclevo was, where these 25 posts came from, why the archive stops in 2021, and what could not be recovered.' })
  return (
    <Container className="pt-3 sm:pt-6">
      <PageHeader
        title="About this archive"
        intro="Aclevo Blog is not a new publication. It is the writing the Aclevo community published between 2017 and 2021, restored from the original site and kept as it was written."
      />

      <article className="mt-5 overflow-hidden rounded-[2rem] glass">
        <div className="panel-gutter mx-auto max-w-[780px] py-9 sm:py-12">
          <dl className="grid gap-4 rounded-[1.4rem] border border-line bg-surface p-5 sm:grid-cols-2 sm:p-6">
            <div>
              <dt className="text-[12px] font-bold tracking-[0.08em] text-muted uppercase">Posts restored</dt>
              <dd className="mt-1 text-[22px] font-bold tracking-[-0.02em]">{POSTS.length}</dd>
            </div>
            <div>
              <dt className="text-[12px] font-bold tracking-[0.08em] text-muted uppercase">Published</dt>
              <dd className="mt-1 text-[22px] font-bold tracking-[-0.02em]">
                {SITE.archiveSpan.from} – {SITE.archiveSpan.to}
              </dd>
            </div>
          </dl>

          <section className="mt-10">
            <h2 className="text-[26px] leading-tight font-bold tracking-[-0.02em]">What Aclevo was</h2>
            <p className="mt-3 text-[16.5px] leading-[1.7] text-ink-2">{SITE.about}</p>
            <p className="mt-3 text-[16.5px] leading-[1.7] text-ink-2">
              The blog was the community’s own outlet: project announcements, Linux experiments, game reviews, privacy explainers and the
              occasional recipe. The four bylines it carries are the ones the authors used at the time — TheCodingGuy, TheOceanBreeze, James
              Pennington and Anonymous.
            </p>
          </section>

          <section className="mt-10">
            <h2 className="text-[26px] leading-tight font-bold tracking-[-0.02em]">How it was restored</h2>
            <p className="mt-3 text-[16.5px] leading-[1.7] text-ink-2">
              The original site was not available as an export file, so the posts were recovered from a WordPress server disk image. Their
              Gutenberg HTML was converted back to Markdown block by block, every image was copied out of the uploads tree and given
              responsive variants, and the 25 posts were rebuilt as the site you are reading. The archive holds 275 restored source blocks;
              each post keeps its original publication date and byline, and every one is labelled “From the archive” under the headline so a
              2017 review is never mistaken for new writing.
            </p>
            <p className="mt-3 text-[16.5px] leading-[1.7] text-ink-2">
              The conversion was audited, not trusted. Damaged sentences were repaired against archived copies, descriptions that did not
              match their images were replaced, internal links are checked at build time, and the full provenance — WordPress IDs, legacy
              slugs, block counts, every text repair and every external-link decision — is recorded in the repository’s archive documents.
            </p>
          </section>

          <section className="mt-10">
            <h2 className="text-[26px] leading-tight font-bold tracking-[-0.02em]">Why it stops in 2021</h2>
            <p className="mt-3 text-[16.5px] leading-[1.7] text-ink-2">
              The last post in the archive was published on {SITE.archiveSpan.to}. The original blog stopped publishing after that, and this
              rebuild preserves what exists rather than filling the gap. Nothing here is backdated, and no post is presented as having been
              written later than it was.
            </p>
          </section>

          <section className="mt-10">
            <h2 className="text-[26px] leading-tight font-bold tracking-[-0.02em]">What could not be recovered</h2>
            <p className="mt-3 text-[16.5px] leading-[1.7] text-ink-2">
              Not everything survived. Three images in the May 2019 update have no remaining file, so their captions say “Image not
              recovered” instead of showing a broken picture. A handful of outbound destinations were already dead or sign-in-gated; those
              links were removed rather than pointed at a page that cannot help a reader. Where the original page is gone but an archived
              copy still works, the link says so by going through the Wayback Machine.
            </p>
            <p className="mt-3 text-[16.5px] leading-[1.7] text-ink-2">
              The result is not a pixel-for-pixel copy of the old site. It is the same writing, dates and bylines, with the damage recorded
              instead of hidden.
            </p>
          </section>

          <section className="mt-10 rounded-[1.4rem] border border-line bg-surface p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-[20px] font-bold tracking-[-0.015em]">
              <Archive className="size-5 text-muted" aria-hidden /> Licence
            </h2>
            <p className="mt-2 text-[15.5px] leading-relaxed text-ink-2">
              The restored posts remain the property of their authors and are published under{' '}
              <a
                href={SITE.licence.href}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-ink underline decoration-line-strong underline-offset-2 hover:text-accent"
              >
                {SITE.licence.label}
                <ExternalLink className="ml-1 inline size-3.5 align-baseline" aria-hidden />
              </a>
              , the licence the original site declared.
            </p>
          </section>

          <div className="mt-10 flex flex-wrap gap-2.5">
            <Link to="/blog" className={buttonClass('primary')}>
              Browse the archive <ArrowRight className="size-4" />
            </Link>
            <a href="https://www.aclevo.com" target="_blank" rel="noreferrer" className={buttonClass('secondary')}>
              Aclevo today <ExternalLink className="size-3.5" />
            </a>
          </div>
        </div>
      </article>
    </Container>
  )
}
