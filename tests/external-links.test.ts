/*
  C7's audit is only as good as its link reading, and its repairs are only real
  if the served page carries them.

  The unit half pins the classification — what counts as a Wayback wrapper, when
  its payload is a second host rather than the destination, and that the payload
  is not counted as a second link. The content half runs the same reader over
  the real corpus and then asks the Worker what it serves: the links C7 unwrapped
  must be there, and the wrappers they replaced must not.
*/
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

import { externalLinksIn, unwrapArchiveUrl } from '../src/content/external-links'
import { POSTS } from '../src/data'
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

const page = async (slug: string) => (await app.request(`https://example.test/blog/${slug}`, {}, env as never)).text()

const corpus = POSTS.map((post) => readFileSync(new URL(`../content/posts/${post.slug}.md`, import.meta.url), 'utf8'))

describe('external link reading', () => {
  test('a Wayback wrapper is split into its timestamp and the original', () => {
    const wrapped = unwrapArchiveUrl('https://web.archive.org/web/20210618170829/https://discordapp.com/guidelines')
    expect(wrapped).toEqual({ timestamp: '20210618170829', original: 'https://discordapp.com/guidelines', malformed: false })

    // Image captures carry a mode suffix and keep their query string and fragment.
    expect(unwrapArchiveUrl('https://web.archive.org/web/20210618182732im_/https://example.org/a.png?x=1#y')).toEqual({
      timestamp: '20210618182732',
      original: 'https://example.org/a.png?x=1#y',
      malformed: false,
    })
    // An anchor on the original survives; a file name in the path is not a host.
    expect(unwrapArchiveUrl('https://web.archive.org/web/20210618172724/https://wiki.archlinux.org/index.php/Pacman#Pacman_crashes')?.malformed).toBe(false)
    expect(unwrapArchiveUrl('https://example.org/plain')).toBeNull()
  })

  test('a wrapper that swallowed a second host is flagged, not silently stripped', () => {
    // What the old shortener produced: two URLs concatenated after the slug.
    const malformed = unwrapArchiveUrl(
      'https://web.archive.org/web/20210618190906/https://aclevo.xyz/blog/post/lateralgm-gamemaker-os-alt/github.com/enigma-dev/enigma-dev.html',
    )
    expect(malformed?.malformed).toBe(true)
    expect(malformed?.original).toContain('github.com/enigma-dev')
  })

  test('links are de-duplicated and a wrapper payload is not counted again', () => {
    const markdown = [
      '[one](https://example.org/a) and [two](https://web.archive.org/web/2020/https://example.org/b)',
      'and the same [one](https://example.org/a) again, plus a bare https://example.org/c.',
    ].join('\n')
    const links = externalLinksIn(markdown).map((l) => l.url)
    expect(links).toContain('https://example.org/a')
    expect(links).toContain('https://example.org/c')
    expect(links).toContain('https://web.archive.org/web/2020/https://example.org/b')
    // The wrapped destination is part of its wrapper, not a fourth link.
    expect(links).not.toContain('https://example.org/b')
    expect(links).toHaveLength(3)
  })

  test('no post in the corpus carries a malformed wrapper any more', () => {
    for (const markdown of corpus) {
      for (const link of externalLinksIn(markdown)) {
        if (link.archived) expect(link.archived.malformed, `${link.url} is a malformed wrapper`).toBe(false)
      }
    }
  })
})

describe('C7 repairs, as served', () => {
  test('the May update links to material.io and the two fonts directly', async () => {
    const html = await page('a-new-aclevo-the-may-update')
    expect(html).toContain('href="https://material.io/design/color"')
    expect(html).toContain('href="https://www.1001fonts.com/ostrich-sans-font.html"')
    expect(html).toContain('href="https://www.1001fonts.com/coda-font.html"')
    expect(html).not.toContain('web.archive.org/web/20210618182732/https://material.io')
    expect(html).not.toContain('web.archive.org/web/20210618182732/https://www.1001fonts.com')
  })

  test('the Arch Linux post links to the forum threads, wiki and repo directly', async () => {
    const html = await page('arch-linux-experiments-1-removing-pacman')
    for (const url of [
      'https://bbs.archlinux.org/viewtopic.php?id=241213',
      'https://bbs.archlinux.org/viewtopic.php?id=62968',
      'https://wiki.archlinux.org/index.php/Pacman#Pacman_crashes_during_an_upgrade',
      'https://wiki.archlinux.org/index.php/Pacman#Manually_reinstalling_pacman',
      'https://repo.manjaro.org/',
    ]) {
      expect(html, `${url} should be served directly`).toContain(`href="${url}"`)
      expect(html, `${url} should not be wrapped`).not.toContain(`web.archive.org/web/20210618172724/${url}`)
    }
  })

  test('the Discord post links to the blog, privacy policy and guidelines directly', async () => {
    const html = await page('discord-and-their-new-policies-how-they-affect-you')
    expect(html).toContain('href="https://blog.discordapp.com/safety-boost-part-two-7b9069428437"')
    expect(html).toContain('href="https://discordapp.com/privacy?next"')
    expect(html).toContain('href="https://discordapp.com/guidelines"')
    expect(html).toContain('href="http://optout.networkadvertising.org/#/"')
    expect(html).not.toContain('web.archive.org/web/20210618170829/https://discordapp.com/guidelines')
    // The support article moved to the Safety Center; the DAA page is the one still archived.
    expect(html).toContain('href="https://discord.com/safety/360044103651-reporting-abusive-behavior-to-discord"')
    expect(html).toContain('web.archive.org/web/20210618170829/http://optout.aboutads.info/#/')
  })

  test('the VPN post links to Wikipedia, the providers and the PCWorld report directly', async () => {
    const html = await page('how-to-be-anonymous-online-using-a-vpn')
    for (const url of [
      'https://en.wikipedia.org/wiki/Five_Eyes',
      'https://securevpn.to/',
      'https://thatoneprivacysite.net/',
      'https://hola.org/',
      'http://www.pcworld.com/article/2928340/ultra-popular-hola-vpn-extension-sold-your-bandwidth-for-use-in-a-botnet-attack.html',
    ]) {
      expect(html, `${url} should be served directly`).toContain(`href="${url}"`)
    }
    expect(html).not.toContain('web.archive.org/web/20210618181555/https://hola.org/')
  })

  test('the Facebook post links to the Reddit list directly', async () => {
    const html = await page('how-to-remove-your-facebook-why-you-should')
    expect(html).toContain('href="https://np.reddit.com/r/AntiFacebook/wiki/index"')
    expect(html).not.toContain('web.archive.org/web/20210618182107/')
  })

  test('the dead destinations removed under R10 are gone', async () => {
    const removed = {
      'aclevo-live-more-the-august-update': [
        'https://web.archive.org/web/20210618183240/https://aclevo.xyz/blog/contact.html',
        'https://web.archive.org/web/20210618183240/https://github.com/Aclevo/SuperNova',
      ],
      'arch-linux-experiments-1-removing-pacman': [
        'https://web.archive.org/web/20210618172724/https://aclevo.xyz/blog/arch-gentoo-and-linux-from-scratch-an-experience-with-the-three-most-challenging-nix-oses/index.html',
      ],
      'mario-kart-tour-review': [
        'https://faq.mariokarttour.com/hc/en-us/articles/4409262983321',
        'https://faq.mariokarttour.com/hc/en-us/articles/4409314447257',
      ],
    }
    for (const [slug, urls] of Object.entries(removed)) {
      const html = await page(slug)
      for (const url of urls) expect(html, `${slug} should no longer link ${url}`).not.toContain(url)
    }
  })
})
