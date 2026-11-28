import { motion } from 'motion/react'
import { Archive, ArrowDown, Check, ChevronDown, Headphones, Link2, Mail } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'

import { Blocks } from '../components/Blocks'
import { BookmarkButton } from '../components/BookmarkButton'
import { Cover } from '../components/Cover'
import { NewsletterBand } from '../components/Newsletter'
import { Equalizer, PlayButton } from '../components/Podcast'
import { PostCard, readLabel } from '../components/PostCard'
import { ReadingProgress } from '../components/ReadingProgress'
import { Reveal } from '../components/Reveal'
import { Toc } from '../components/Toc'
import { Avatar, ChipLink, Container, Eyebrow, IconButton, SectionHeading } from '../components/ui'
import { archiveNote } from '../content/archive'
import { authorById, categoryLabel, EPISODES, postBySlug, relatedPosts, shareImageFor, showById, tagHref, topicHref, type Post } from '../data'
import { cx } from '../lib/cx'
import { ARTICLE_COVER_SIZES } from '../lib/images'
import { longDate } from '../lib/format'
import { useMeta } from '../lib/meta'
import { playerNotice } from '../lib/player'
import { rise } from '../lib/motion'
import { clock, usePlayer } from '../lib/player'
import { progressStore, saveProgress, useProgress } from '../lib/reading'
import { useUi } from '../lib/ui'
import { NotFound } from './NotFound'

export function Article() {
  const { slug = '' } = useParams()
  const post = postBySlug(slug)
  if (!post) return <NotFound />
  return <ArticleView key={post.slug} post={post} />
}

/** Saves how far the reader got, and offers to jump back there. */
function useReadingPosition(post: Post, bodyRef: React.RefObject<HTMLDivElement | null>) {
  const [params, setParams] = useSearchParams()
  const saved = useProgress(post.slug)
  // Captured once on arrival, so the prompt doesn't chase the live value.
  const [resumeAt] = useState(() => progressStore.get()[post.slug]?.pct ?? 0)
  const [dismissed, setDismissed] = useState(false)

  const scrollToPct = (pct: number) => {
    const el = bodyRef.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: top + (el.offsetHeight - window.innerHeight * 0.6) * pct - 80, behavior: 'smooth' })
    setDismissed(true)
  }

  useEffect(() => {
    if (params.get('resume') && resumeAt > 0.04) {
      const t = setTimeout(() => scrollToPct(resumeAt), 350)
      const next = new URLSearchParams(params)
      next.delete('resume')
      setParams(next, { replace: true, preventScrollReset: true })
      return () => clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const el = bodyRef.current
        if (!el) return
        const r = el.getBoundingClientRect()
        const read = Math.min(1, Math.max(0, (window.innerHeight * 0.6 - r.top) / r.height))
        if (read > 0.02) saveProgress(post.slug, read)
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [post.slug, bodyRef])

  const offer = !dismissed && resumeAt > 0.04 && resumeAt < 0.95 && (saved?.pct ?? 0) <= resumeAt + 0.01
  return { offer, resumeAt, resume: () => scrollToPct(resumeAt), dismiss: () => setDismissed(true) }
}

function ArticleView({ post }: { post: Post }) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const author = authorById(post.author)!
  const related = relatedPosts(post)
  const resume = useReadingPosition(post, bodyRef)
  const archive = archiveNote(post)
  useMeta({ title: post.title, description: post.dek, image: shareImageFor(post), type: 'article' })

  return (
    <>
      <ReadingProgress target={bodyRef} />
      <Container className="pt-3 sm:pt-6">
        <article className="relative rounded-[2rem] glass">
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2rem]">
            <div className="absolute -top-32 left-1/2 size-[26rem] -translate-x-1/2 rounded-full bg-surface blur-3xl" />
          </div>
        <header className="panel-gutter relative mx-auto max-w-[880px] pt-9 pb-2 text-center sm:pt-12">
          <motion.div {...rise(0)} className="flex items-center justify-center gap-3">
            <Eyebrow to={topicHref(post.category)}>{categoryLabel(post.category)}</Eyebrow>
            <span className="size-1 rounded-full bg-line-strong" />
            <span className="text-[13.5px] text-muted">{readLabel(post)}</span>
          </motion.div>
          <motion.h1 {...rise(1)} className="mt-4 text-[32px] leading-[1.1] font-bold tracking-[-0.025em] text-balance sm:text-[48px] sm:leading-[1.06]">
            {post.title}
          </motion.h1>
          <motion.p {...rise(2)} className="mx-auto mt-5 max-w-[720px] text-[17px] leading-[1.6] text-muted sm:text-[19px]">
            {post.dek}
          </motion.p>
          <motion.div {...rise(3)} className="mt-7 flex items-center justify-center gap-3">
            <Avatar authorId={author.id} size={44} />
            <div className="text-left">
              <Link to={`/authors/${author.id}`} className="hit-y text-[15.5px] font-semibold text-ink hover:text-accent">
                {author.name}
              </Link>
              <div className="text-[14px] text-muted">
                <time dateTime={post.date}>{longDate(post.date)}</time>
              </div>
            </div>
            <span className="mx-1 h-8 w-px bg-line" />
            <BookmarkButton slug={post.slug} variant="outline" />
          </motion.div>
          {/* The date below is the original one; say so rather than let a 2017 post read as new. */}
          {archive && (
            <motion.p {...rise(3)} className="mt-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] text-ink-2">
              <Archive aria-hidden className="size-3.5 shrink-0 text-muted" />
              {archive}
            </motion.p>
          )}
          {resume.offer && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 flex justify-center">
              <div className="inline-flex items-center gap-1 rounded-full bg-accent-soft py-1 pr-1 pl-4 text-[14px] text-ink-2">
                You were {Math.round(resume.resumeAt * 100)}% through this.
                <button type="button" onClick={resume.resume} className="inline-flex min-h-9 items-center gap-1 rounded-full px-3 font-bold text-accent hover:bg-bg/60">
                  Continue <ArrowDown className="size-3.5" />
                </button>
                <button type="button" onClick={resume.dismiss} className="min-h-9 rounded-full px-3 text-muted hover:bg-bg/60" aria-label="Start from the top">
                  Start over
                </button>
              </div>
            </motion.div>
          )}
        </header>

        <motion.div {...rise(4)} className="panel-gutter group relative mt-8 sm:mt-10">
          <Cover cover={post.cover} eager rounded="rounded-[1.4rem]" className="aspect-[4/3] sm:aspect-[16/8]" sizes={ARTICLE_COVER_SIZES} />
        </motion.div>

        {/* Three columns only from 3xl, where the rail fits beside the 720px
            prose column without narrowing it; below that the rail is inline. */}
        <div className="panel-gutter relative mx-auto mt-9 grid max-w-[1168px] gap-10 pb-10 sm:mt-12 lg:grid-cols-[minmax(0,1fr)_240px] 3xl:grid-cols-[64px_minmax(0,1fr)_240px]">
          <ShareRail post={post} vertical className="hidden 3xl:flex" />
          <div ref={bodyRef} className="mx-auto w-full max-w-[720px] min-w-0">
            {post.section === 'podcasts' && <EpisodeCard slug={post.slug} />}
            <MobileToc post={post} />
            <Blocks blocks={post.body} />

            <div className="mt-12 flex flex-wrap gap-2 border-t border-line pt-8">
              {post.tags.map((t) => (
                <ChipLink key={t} to={tagHref(t)} tone="soft" className="h-10">
                  #{t}
                </ChipLink>
              ))}
            </div>

            <div className="mt-8 flex flex-col gap-5 rounded-[1.4rem] border border-line bg-surface p-6 sm:flex-row sm:items-start sm:p-7">
              <Avatar authorId={author.id} size={64} />
              <div>
                <p className="text-[12px] font-bold tracking-[0.08em] text-muted uppercase">Written by</p>
                <Link to={`/authors/${author.id}`} className="hit-y mt-1 text-[19px] font-bold text-ink hover:text-accent">
                  {author.name}
                </Link>
                <p className="text-[14px] text-muted">{author.role}</p>
                <p className="mt-3 text-[15.5px] leading-relaxed text-ink-2">{author.bio}</p>
              </div>
            </div>
            <ShareRail post={post} className="mt-8 flex 3xl:hidden" />
          </div>
          <aside className="hidden lg:block">
            <div className="sticky top-28 rounded-[1.4rem] border border-line bg-surface p-5 backdrop-blur-xl">
              <Toc blocks={post.body} />
            </div>
          </aside>
        </div>
        </article>
      </Container>

      <Container className="mt-6 sm:mt-8">
        <Reveal>
          <SectionHeading title="Related posts" />
        </Reveal>
        <div className="mt-8 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((p, i) => (
            <Reveal key={p.slug} delay={i * 0.06}>
              <PostCard post={p} />
            </Reveal>
          ))}
        </div>
      </Container>

      <Container className="mt-6 sm:mt-8">
        <Reveal>
          <NewsletterBand />
        </Reveal>
      </Container>
    </>
  )
}

function MobileToc({ post }: { post: Post }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="mb-8 rounded-2xl border border-line bg-surface backdrop-blur-xl lg:hidden">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between px-5 py-4 text-[15px] font-semibold">
        On this page
        <ChevronDown className={cx('size-4.5 transition-transform duration-300', open && 'rotate-180')} />
      </button>
      <motion.div initial={false} animate={{ height: open ? 'auto' : 0 }} className="overflow-hidden" transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
        <Toc blocks={post.body} className="px-5 pb-5 [&>p]:hidden [&>ul]:mt-0" />
      </motion.div>
    </div>
  )
}

function ShareRail({ post, vertical, className }: { post: Post; vertical?: boolean; className?: string }) {
  const [copied, setCopied] = useState(false)
  const { openNewsletter, toast } = useUi()
  const url = typeof window !== 'undefined' ? `${window.location.origin}/blog/${post.slug}` : ''
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast('Link copied')
      setTimeout(() => setCopied(false), 1600)
    } catch {
      toast('Copy blocked by the browser. Copy the address bar instead.')
    }
  }
  const linkCls =
    'grid size-10 place-items-center rounded-full border border-line text-ink-2 transition-[background-color,color,transform] duration-200 hover:bg-white hover:text-[#2b2f9e] active:scale-90'
  return (
    <div className={cx('items-start gap-2.5', className)}>
      <div className={cx('flex gap-2.5', vertical && 'sticky top-28 flex-col')}>
        <span className={cx('text-[12px] font-bold tracking-[0.08em] text-muted uppercase', !vertical && 'hidden')}>Share</span>
        <IconButton outline label="Copy link" onClick={copy}>
          {copied ? <Check className="size-4.5 text-tip" /> : <Link2 className="size-4.5" />}
        </IconButton>
        <a className={linkCls} href={`https://x.com/intent/post?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer" aria-label="Share on X">
          <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
            <path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77L17.75 3Zm-1.08 16.2h1.7L7.4 4.7H5.58l11.09 14.5Z" />
          </svg>
        </a>
        <a className={linkCls} href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer" aria-label="Share on LinkedIn">
          <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
            <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm6.5 0h3.83v1.54h.06c.53-1 1.84-2.06 3.79-2.06 4.05 0 4.8 2.67 4.8 6.13V21h-4v-4.98c0-1.19-.02-2.72-1.66-2.72-1.66 0-1.92 1.3-1.92 2.63V21h-4V9.75Z" />
          </svg>
        </a>
        <IconButton outline label="Subscribe by email" onClick={() => openNewsletter()}>
          <Mail className="size-4.5" />
        </IconButton>
        <BookmarkButton slug={post.slug} variant="outline" />
      </div>
    </div>
  )
}

/** Show-notes posts: the episode, wired to the global player (keeps playing as you browse). */
function EpisodeCard({ slug }: { slug: string }) {
  const episode = EPISODES.find((e) => e.post === slug)
  const { episode: current, playing, pos } = usePlayer()
  if (!episode) return null
  const show = showById(episode.show)
  const loaded = current?.id === episode.id
  const total = episode.minutes * 60
  return (
    <div className="on-dark mb-10 flex items-center gap-4 rounded-[1.4rem] border border-line bg-code p-4 text-ink backdrop-blur-xl sm:gap-5 sm:p-5">
      <PlayButton episode={episode} size="lg" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-[13px] text-ink-2">
          <Headphones className="size-3.5" aria-hidden /> {show?.name} · Ep. {episode.number} · {episode.minutes} min
          {loaded && playing && <Equalizer className="ml-1 text-[#7ee2b8]" />}
        </div>
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface">
          <div className="h-full rounded-full bg-[#6aa5ff] transition-[width] duration-1000 ease-linear" style={{ width: `${loaded ? (pos / total) * 100 : 0}%` }} />
        </div>
        {playerNotice() && <p className="mt-1.5 text-[11.5px] leading-snug text-ink-2">{playerNotice()}</p>}
        <div className="mt-1.5 flex justify-between text-[12px] text-ink-2 tabular-nums">
          <span>{clock(loaded ? pos : 0)}</span>
          <span>{loaded ? 'Previewing in the mini player' : 'Preview plays in the mini player'}</span>
          <span>{clock(total)}</span>
        </div>
      </div>
    </div>
  )
}
