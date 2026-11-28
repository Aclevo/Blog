import { AnimatePresence, motion } from 'motion/react'
import { Pause, Play, RotateCcw, RotateCw, X } from 'lucide-react'
import { Link } from 'react-router'

import { hasPlayableAudio, showById, type Episode } from '../data'
import { cx } from '../lib/cx'
import { shortDate } from '../lib/format'
import { clock, player, playerNotice, usePlayer } from '../lib/player'
import { Cover } from './Cover'
import { IconButton, Select } from './ui'

/** Three bars that bounce while an episode plays. */
export function Equalizer({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cx('inline-flex h-3 items-end gap-[2px]', className)}>
      {[0, 0.25, 0.5].map((d) => (
        <i key={d} className="w-[3px] origin-bottom animate-eq rounded-full bg-current" style={{ height: '100%', animationDelay: `${-d}s` }} />
      ))}
    </span>
  )
}

/** Round brand play/pause button bound to the global player. */
export function PlayButton({ episode, size = 'md', className }: { episode: Episode; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const { episode: current, playing } = usePlayer()
  const on = current?.id === episode.id && playing
  const dim = { sm: 'size-10', md: 'size-12', lg: 'size-14' }[size]
  const icon = { sm: 'size-4', md: 'size-5', lg: 'size-6' }[size]
  return (
    <button
      type="button"
      onClick={() => player.play(episode.id)}
      aria-label={on ? `Pause preview of ${episode.title}` : hasPlayableAudio() ? `Play ${episode.title}` : `Preview ${episode.title}`}
      aria-pressed={on}
      className={cx(
        'grid shrink-0 place-items-center rounded-full bg-brand text-on-brand shadow-[inset_0_1px_0_rgb(255_255_255/0.18)] transition-[background-color,transform] duration-200 hover:scale-105 hover:bg-brand-hover active:scale-95',
        dim,
        className,
      )}
    >
      {on ? <Pause className={icon} fill="currentColor" /> : <Play className={cx(icon, 'ml-0.5')} fill="currentColor" />}
    </button>
  )
}

/** One row in an episode list: play, number, title, meta, description and saved position. */
export function EpisodeRow({ episode, showName }: { episode: Episode; showName?: boolean }) {
  const { episode: current, playing, pos } = usePlayer()
  const loaded = current?.id === episode.id
  const show = showById(episode.show)
  return (
    <article className="group flex gap-4 border-b border-white/12 py-6 last:border-b-0 sm:gap-6">
      <PlayButton episode={episode} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] font-semibold text-muted">
          {showName && show && (
            <Link to={`/podcasts/${show.id}`} className="hit-y text-accent hover:text-accent-hover">
              {show.name}
            </Link>
          )}
          <span className="tabular-nums">Ep. {episode.number}</span>
          <span aria-hidden>·</span>
          <time dateTime={episode.date} className="tabular-nums">
            {shortDate(episode.date)}
          </time>
          <span aria-hidden>·</span>
          <span>{episode.minutes} min</span>
          {loaded && (
            <span className="inline-flex items-center gap-1.5 text-accent">
              {playing ? <Equalizer /> : null}
              {playing ? 'Preview playing' : `Paused at ${clock(pos)}`}
            </span>
          )}
        </div>
        <h3 className="mt-1.5 text-[18px] leading-[1.35] font-bold tracking-[-0.01em] text-ink sm:text-[19px]">
          {episode.post ? (
            <Link to={`/blog/${episode.post}`} className="title-link">
              {episode.title}
            </Link>
          ) : (
            episode.title
          )}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[15px] leading-[1.6] text-muted">{episode.description}</p>
        {loaded && (
          <div className="mt-3 h-1 max-w-[420px] overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-accent transition-[width] duration-1000 ease-linear" style={{ width: `${(pos / (episode.minutes * 60)) * 100}%` }} />
          </div>
        )}
      </div>
    </article>
  )
}

/**
 * The sticky mini player. Lives outside the routes, so playback continues
 * while the reader navigates; position persists across reloads.
 */
export function MiniPlayer() {
  const { episode, playing, pos, rate } = usePlayer()
  const show = episode ? showById(episode.show) : undefined
  const total = episode ? episode.minutes * 60 : 1
  const pct = (pos / total) * 100
  return (
    <AnimatePresence>
      {episode && show && (
        <motion.section
          aria-label={hasPlayableAudio() ? 'Podcast player' : 'Podcast preview player'}
          initial={{ y: '110%' }}
          animate={{ y: 0 }}
          exit={{ y: '110%' }}
          transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          className="on-dark fixed inset-x-0 bottom-0 z-50 border-t border-white/15 bg-[rgb(15_22_58/0.9)] shadow-player backdrop-blur-2xl"
        >
          {/* Thin progress line on phones, where the scrubber is hidden. */}
          <div className="absolute inset-x-0 top-0 h-[2px] bg-white/15 md:hidden">
            <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
          </div>
          <div className="content-shell flex h-[76px] items-center gap-3 sm:gap-4">
            <Link to={`/podcasts/${show.id}`} className="group flex min-w-0 flex-1 items-center gap-3 md:max-w-[340px]">
              <Cover cover={show.cover} rounded="rounded-[10px]" className="size-12 shrink-0" />
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-muted">
                  {playing && <Equalizer className="text-accent" />}
                  {show.name} · Ep. {episode.number}
                </span>
                <span className="block truncate text-[14.5px] font-semibold text-ink group-hover:underline">{episode.title}</span>
                {playerNotice() && <span className="block truncate text-[11px] text-muted">{playerNotice()}</span>}
              </span>
            </Link>

            <div className="flex items-center gap-1 sm:gap-2">
              <IconButton label="Back 15 seconds" onClick={() => player.skip(-15)} className="max-sm:hidden">
                <RotateCcw className="size-[18px]" />
              </IconButton>
              <button
                type="button"
                onClick={player.toggle}
                aria-label={playing ? 'Pause' : 'Play'}
                className="grid size-11 place-items-center rounded-full bg-white text-[#2b2f9e] transition-transform duration-200 hover:scale-105 active:scale-95"
              >
                {playing ? <Pause className="size-5" fill="currentColor" /> : <Play className="ml-0.5 size-5" fill="currentColor" />}
              </button>
              <IconButton label="Forward 30 seconds" onClick={() => player.skip(30)} className="max-sm:hidden">
                <RotateCw className="size-[18px]" />
              </IconButton>
            </div>

            <div className="hidden min-w-0 flex-1 items-center gap-3 text-[12.5px] text-muted tabular-nums md:flex">
              <span className="w-12 text-right">{clock(pos)}</span>
              <input
                type="range"
                min={0}
                max={total}
                step={1}
                value={pos}
                onChange={(e) => player.seek(Number(e.target.value))}
                aria-label="Seek"
                aria-valuetext={`${clock(pos)} of ${clock(total)}`}
                className="range flex-1"
                style={{ background: `linear-gradient(to right, var(--accent) ${pct}%, var(--surface-2) ${pct}%)` }}
              />
              <span className="w-12">{clock(total)}</span>
            </div>

            <Select compact aria-label="Playback speed" value={String(rate)} onChange={(e) => player.setRate(Number(e.target.value))} className="max-lg:hidden">
              {[0.75, 1, 1.25, 1.5, 2].map((r) => (
                <option key={r} value={r}>
                  {r}×
                </option>
              ))}
            </Select>
            <IconButton label="Close player" onClick={player.close}>
              <X className="size-5" />
            </IconButton>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
