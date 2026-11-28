/*
  The podcast surfaces must not claim audio the site does not have.

  No episode ships an `audio` URL, so the player is a labelled preview. The one
  podcast surface a crawler or directory actually receives is the served feed,
  so these tests run the Worker with a stub ASSETS binding and read it directly:
  plain RSS, no iTunes namespace/image, no enclosures, and a plain statement
  that audio is unpublished. `hasPlayableAudio()` is the single source of truth
  behind the UI labels, share-card wording and these feed branches, so pinning
  it false here also pins the label path the site is on.
*/
import { describe, expect, test } from 'bun:test'

import { readLabel } from '../src/components/PostCard'
import { EPISODES, hasPlayableAudio, POSTS, SHOWS } from '../src/data'
import { NO_AUDIO_NOTICE, playerNotice } from '../src/lib/player'
import app from '../src/worker/index'

const shell = `<!doctype html><html><head><title>shell</title>
<meta name="description" content="" />
<meta property="og:title" content="" />
<meta property="og:description" content="" />
<meta property="og:type" content="website" />
<meta property="og:image" content="" />
</head><body><div id="root"></div></body></html>`

const env = {
  ASSETS: { fetch: async () => new Response(shell, { headers: { 'content-type': 'text/html; charset=utf-8' } }) },
}

const get = (path: string) => app.request(`https://example.test${path}`, {}, env as never)

describe('podcast honesty', () => {
  test('no episode has audio, so every playback surface says it is a preview', () => {
    expect(EPISODES.length).toBeGreaterThan(0)
    expect(EPISODES.filter((e) => e.audio)).toHaveLength(0)
    expect(hasPlayableAudio()).toBe(false)
    expect(playerNotice()).toBe(NO_AUDIO_NOTICE)
    expect(NO_AUDIO_NOTICE).toContain('audio is not published')
  })

  test('podcast posts are counted as reads, not listens', () => {
    const posts = POSTS.filter((p) => p.section === 'podcasts')
    expect(posts.length).toBeGreaterThan(0)
    for (const post of posts) {
      expect(readLabel(post)).toContain('min read')
      expect(readLabel(post)).not.toContain('listen')
    }
  })

  test('no show links to a podcast directory while its audio is unpublished', () => {
    for (const show of SHOWS) expect(show.links ?? []).toHaveLength(0)
  })

  test('the served show feed is plain RSS: no iTunes claims and no enclosures', async () => {
    expect(SHOWS.length).toBeGreaterThan(0)
    for (const show of SHOWS) {
      const res = await get(`/feeds/${show.id}.xml`)
      expect(res.status).toBe(200)
      const xml = await res.text()

      expect(xml).toContain('<rss version="2.0">')
      expect(xml).not.toContain('itunes:')
      expect(xml).not.toContain('<enclosure')
      expect(xml).not.toContain('audio/mpeg')
      expect(xml).toContain('Audio is not published yet')
      expect(xml).toContain(`/podcasts/${show.id}`)
      expect(xml).toContain('Ep. ')
    }
  })

  test('a missing show still 404s', async () => {
    expect((await get('/feeds/no-such-show.xml')).status).toBe(404)
  })
})
