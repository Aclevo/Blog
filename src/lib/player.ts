import { useSyncExternalStore } from 'react'

import { episodeById, hasPlayableAudio, type Episode } from '../data'
import { createStore } from './storage'

/*
  The podcast player. One global store, so the sticky mini player keeps
  playing while the reader navigates. The episode and position persist
  (reload resumes paused at the same spot); "playing" does not, because
  browsers block autoplay on load.

  Episodes have no audio files in this template, so a clock advances the
  position. To play real audio, set `audio` on an episode in data.ts and
  drive an <audio> element from this store (see README).
*/
/**
  What every playback surface says while the template ships no audio file.
  Empty once an episode has a real `audio` URL, so the labels disappear on
  their own rather than needing a second edit.
*/
export const NO_AUDIO_NOTICE = 'Demo player: audio is not published yet, so this only previews the progress bar.'

export const playerNotice = () => (hasPlayableAudio() ? '' : NO_AUDIO_NOTICE)

interface Saved {
  id: string | null
  pos: number
  rate: number
}
const saved = createStore<Saved>('player', { id: null, pos: 0, rate: 1 })

export interface PlayerState extends Saved {
  playing: boolean
  episode: Episode | undefined
}

let playing = false
let snapshot: PlayerState = build()
const subs = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | undefined

function build(): PlayerState {
  const s = saved.get()
  return { ...s, playing, episode: s.id ? episodeById(s.id) : undefined }
}
function emit() {
  snapshot = build()
  if (typeof document !== 'undefined') document.body.dataset.player = snapshot.episode ? 'open' : 'closed'
  subs.forEach((fn) => fn())
}
saved.subscribe(emit)

function tick() {
  const s = saved.get()
  const ep = s.id ? episodeById(s.id) : undefined
  if (!ep) return
  const next = Math.min(ep.minutes * 60, s.pos + s.rate)
  saved.set({ ...s, pos: next })
  if (next >= ep.minutes * 60) setPlaying(false)
}

function setPlaying(on: boolean) {
  playing = on
  clearInterval(timer)
  if (on) timer = setInterval(tick, 1000)
  emit()
}

export const player = {
  /** Start an episode, or toggle it if it is already loaded. */
  play(id: string) {
    const s = saved.get()
    if (s.id === id) return setPlaying(!playing)
    saved.set({ ...s, id, pos: 0 })
    setPlaying(true)
  },
  toggle: () => setPlaying(!playing),
  seek(pos: number) {
    const s = saved.get()
    const ep = s.id ? episodeById(s.id) : undefined
    if (!ep) return
    saved.set({ ...s, pos: Math.max(0, Math.min(ep.minutes * 60, pos)) })
  },
  skip: (by: number) => player.seek(saved.get().pos + by),
  setRate: (rate: number) => saved.set((s) => ({ ...s, rate })),
  close() {
    setPlaying(false)
    saved.set((s) => ({ ...s, id: null, pos: 0 }))
  },
}

export function usePlayer(): PlayerState {
  return useSyncExternalStore(
    (fn) => {
      subs.add(fn)
      return () => subs.delete(fn)
    },
    () => snapshot,
    () => snapshot,
  )
}

export const clock = (s: number) => {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(Math.floor(s % 60)).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}

if (typeof document !== 'undefined') emit()
