import { motion } from 'motion/react'
import { ArrowUpRight, Pause, Play, Rss } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { Cover } from '../components/Cover'
import { EpisodeRow } from '../components/Podcast'
import { Reveal } from '../components/Reveal'
import { ArrowLink, Avatar, Button, buttonClass, Container, PageHeader, Pagination, SectionHeading, Select } from '../components/ui'
import { authorById, episodesOf, hasPlayableAudio, latestEpisodes, paginate, PHOTOS, SHOWS, showById, type Show } from '../data'
import { useMeta } from '../lib/meta'
import { rise } from '../lib/motion'
import { useListParams } from '../lib/params'
import { player, playerNotice, usePlayer } from '../lib/player'
import { NotFound } from './NotFound'

const hostNames = (s: Show) => s.hosts.map((h) => authorById(h)?.name).join(' & ')

/** /podcasts: the network page, every show and the latest episodes. */
export function Podcasts() {
  useMeta({ title: 'Podcasts', description: 'Conversations with the people doing the work. New episodes every other week.' })
  return (
    <Container className="pt-3 sm:pt-6">
      <PageHeader title="Podcasts" intro="Conversations with the people doing the work. New episodes every other week." />
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {SHOWS.map((s, i) => (
          <Reveal key={s.id} delay={i * 0.06}>
            <ShowCard show={s} />
          </Reveal>
        ))}
      </div>
      <section className="mt-5 rounded-[2rem] glass p-5 sm:p-8">
        <SectionHeading title="Latest episodes" />
        {playerNotice() && <p className="mt-2 text-[13.5px] text-muted">{playerNotice()}</p>}
        <div className="mt-2">
          {latestEpisodes(5).map((e) => (
            <EpisodeRow key={e.id} episode={e} showName />
          ))}
        </div>
      </section>
    </Container>
  )
}

function ShowCard({ show: s }: { show: Show }) {
  const eps = episodesOf(s.id)
  return (
    <article className="group relative grid h-full grid-cols-[104px_1fr] gap-5 rounded-[1.8rem] border border-line bg-surface p-4 backdrop-blur-xl transition-[background-color,border-color] duration-300 hover:border-line-strong hover:bg-surface-2 sm:grid-cols-[160px_1fr] sm:p-5">
      <Cover cover={s.cover} rounded="rounded-card" className="aspect-square" />
      <div className="flex min-w-0 flex-col">
        <p className="text-[12px] font-bold tracking-[0.08em] text-accent uppercase">{s.cadence}</p>
        <h2 className="mt-1.5 text-[26px] leading-tight font-bold tracking-[-0.02em]">
          <Link to={`/podcasts/${s.id}`} className="hit-y after:absolute after:inset-0 after:content-['']">
            {s.name}
          </Link>
        </h2>
        <p className="mt-1 text-[15px] leading-snug text-ink-2">{s.tagline}</p>
        <p className="mt-2 text-[13.5px] text-muted">
          Hosted by {hostNames(s)} · {eps.length} episodes
        </p>
        <div className="relative z-10 mt-auto flex flex-wrap gap-2 pt-4">
          <Button size="sm" className="h-10" onClick={() => player.play(eps[0].id)}>
            <Play className="size-4" fill="currentColor" /> Preview latest episode
          </Button>
        </div>
      </div>
    </article>
  )
}

/** /podcasts/:show: show header, distribution links (none while audio is unpublished), sortable paginated episode list. */
export function ShowPage() {
  const { show: id = '' } = useParams()
  const show = showById(id)
  if (!show) return <NotFound />
  return <ShowView key={show.id} show={show} />
}

function ShowView({ show }: { show: Show }) {
  useMeta({ title: `${show.name} podcast`, description: show.description, image: 'photo' in show.cover ? PHOTOS[show.cover.photo] : undefined })
  const { params, page, hrefFor, update } = useListParams()
  const { episode: current, playing } = usePlayer()
  const oldest = params.get('sort') === 'oldest'
  const all = episodesOf(show.id)
  const list = oldest ? [...all].reverse() : all
  const view = paginate(list, page)
  const latest = all[0]
  const latestPlaying = current?.id === latest.id && playing
  const totalHours = Math.round(all.reduce((n, e) => n + e.minutes, 0) / 60)

  return (
    <>
      <Container className="pt-3 sm:pt-6">
        <header className="relative grid gap-8 overflow-hidden rounded-[2rem] glass p-5 sm:p-8 md:grid-cols-[260px_1fr] md:items-end lg:grid-cols-[320px_1fr] lg:gap-12">
          <div aria-hidden className="pointer-events-none absolute -top-28 -right-16 size-80 rounded-full bg-surface blur-3xl" />
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="group max-md:max-w-[220px]">
            <Cover cover={show.cover} eager rounded="rounded-media" className="aspect-square shadow-pop" sizes="(min-width: 1024px) 420px, 60vw" />
          </motion.div>
          <div>
            <motion.p {...rise(0)} className="text-[13px] font-bold tracking-[0.08em] text-accent uppercase">
              Aclevo Blog podcast · {show.cadence}
            </motion.p>
            <motion.h1 {...rise(1)} className="mt-2 text-[44px] leading-none font-bold tracking-[-0.035em] sm:text-[64px]">
              {show.name}
            </motion.h1>
            <motion.p {...rise(2)} className="mt-3 text-[19px] font-semibold text-ink-2 sm:text-[21px]">
              {show.tagline}
            </motion.p>
            <motion.p {...rise(3)} className="mt-3 max-w-[640px] text-[16.5px] leading-relaxed text-muted">
              {show.description}
            </motion.p>
            <motion.div {...rise(4)} className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px] text-muted">
              <span className="flex items-center gap-2">
                <span className="flex -space-x-2">
                  {show.hosts.map((h) => (
                    <Avatar key={h} authorId={h} size={30} className="ring-2 ring-line" />
                  ))}
                </span>
                {show.hosts.map((h, i) => (
                  <span key={h}>
                    {i > 0 && '& '}
                    <Link to={`/authors/${h}`} className="font-semibold text-ink-2 hover:text-accent">
                      {authorById(h)?.name}
                    </Link>
                  </span>
                ))}
              </span>
              <span className="tabular-nums">
                {all.length} episodes · {totalHours} hours
              </span>
            </motion.div>
            <motion.div {...rise(5)} className="mt-7 flex flex-wrap gap-2.5">
              <Button size="lg" onClick={() => player.play(latest.id)}>
                {latestPlaying ? <Pause className="size-4.5" fill="currentColor" /> : <Play className="size-4.5" fill="currentColor" />} {latestPlaying ? 'Pause preview' : hasPlayableAudio() ? 'Play latest episode' : 'Preview latest episode'}
              </Button>
              {hasPlayableAudio() ? (
                (show.links ?? []).map((l) => (
                  <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className={buttonClass('secondary', 'lg', 'group/b')}>
                    {l.label} <ArrowUpRight className="size-4 transition-transform duration-300 group-hover/b:translate-x-0.5 group-hover/b:-translate-y-0.5" />
                  </a>
                ))
              ) : (
                <span className="text-[13.5px] leading-snug text-muted">
                  Audio is not published, so there are no Apple Podcasts or Spotify links yet.
                </span>
              )}
              <a href={`/feeds/${show.id}.xml`} className={buttonClass('ghost', 'lg')}>
                <Rss className="size-4" /> RSS feed
              </a>
            </motion.div>
          </div>
        </header>
      </Container>

      <Container className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-labelledby="episodes-heading" className="rounded-[2rem] glass p-5 sm:p-8">
          <div className="flex items-end justify-between gap-4 border-b border-line pb-3">
            <h2 id="episodes-heading" className="text-[24px] leading-tight font-semibold tracking-[-0.01em]">
              All episodes
            </h2>
            <Select compact aria-label="Episode order" value={oldest ? 'oldest' : 'newest'} onChange={(e) => update((p) => (e.target.value === 'oldest' ? p.set('sort', 'oldest') : p.delete('sort')))}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </Select>
          </div>
          <div>
            {view.items.map((e) => (
              <EpisodeRow key={e.id} episode={e} />
            ))}
          </div>
          <Pagination page={view.page} pageCount={view.pageCount} hrefFor={hrefFor} className="mt-10 border-t-0" />
        </section>
        <aside>
          <div className="rounded-[2rem] glass p-5 lg:sticky lg:top-28">
            <SectionHeading title="More shows" as="h2" className="pb-3 [&_h2]:text-[20px]" />
            {SHOWS.filter((s) => s.id !== show.id).map((s) => (
              <Link key={s.id} to={`/podcasts/${s.id}`} className="group flex items-center gap-4 border-b border-line py-4 last:border-b-0">
                <Cover cover={s.cover} rounded="rounded-[10px]" className="size-16 shrink-0" />
                <span className="min-w-0">
                  <span className="title-link block w-fit text-[17px] font-bold text-ink">{s.name}</span>
                  <span className="mt-0.5 block text-[14px] text-muted">{s.tagline}</span>
                </span>
              </Link>
            ))}
            <div className="mt-6">
              <ArrowLink to="/podcasts">All podcasts</ArrowLink>
            </div>
          </div>
        </aside>
      </Container>
    </>
  )
}
