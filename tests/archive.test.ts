/*
  The restored WordPress posts have to say they are restored: their dates are
  original, their bylines are pseudonymous, and their prose still carries the
  old site's damage. The label is checked where a reader gets it — the served
  article HTML — and the provenance rule is checked against the real corpus.

  ARCHIVE.md is part of the claim, so its documented repair list is pinned to
  the posts it names; a repair that removes a row has to update the file.
*/
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'

import { Footer } from '../src/components/Footer'
import { ARCHIVE_CUTOFF, archiveNote, isArchivePost } from '../src/content/archive'
import { POSTS } from '../src/data'
import { longDate } from '../src/lib/format'
import { UiProvider } from '../src/lib/ui'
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

describe('archive provenance', () => {
  test('the archive is exactly the 25 posts published before 2022', () => {
    const archive = POSTS.filter(isArchivePost).map((p) => p.date).sort()
    expect(archive).toHaveLength(25)
    expect(POSTS).toHaveLength(25)
    expect(archive[0]).toBe('2017-03-22')
    expect(archive[archive.length - 1]).toBe('2021-07-01')
    expect(ARCHIVE_CUTOFF).toBe('2022-01-01')
    expect(POSTS.filter((p) => p.date >= ARCHIVE_CUTOFF)).toHaveLength(0)
  })

  test('every archive article says so in the served HTML, and no current one does', async () => {
    for (const post of POSTS) {
      const html = await (await get(`/blog/${post.slug}`)).text()
      if (isArchivePost(post)) {
        expect(html, `${post.slug} should carry the archive note`).toContain(
          `<p class="archive">From the archive — first published ${longDate(post.date)}</p>`,
        )
      } else {
        expect(html, `${post.slug} is current and must not be labelled`).not.toContain('From the archive')
      }
    }
  })

  test('the label names the original publication date, in the byline date too', async () => {
    const html = await (await get('/blog/is-neverware-cloudready-for-your-laptop')).text()
    expect(html).toContain('From the archive — first published March 22, 2017')
    expect(html).toContain('<time datetime="2017-03-22">')
  })

  test('the page and the serve-time HTML share the same note', () => {
    for (const post of POSTS) {
      expect(archiveNote(post)).toBe(isArchivePost(post) ? `From the archive — first published ${longDate(post.date)}` : null)
    }
  })

  test('single-asterisk emphasis is rendered as italic, not left literal', async () => {
    const may = await (await get('/blog/a-new-aclevo-the-may-update')).text()
    const discord = await (await get('/blog/discord-and-their-new-policies-how-they-affect-you')).text()
    const staticBlog = await (await get('/blog/blogging-with-a-static-blog-static-vs-dynamic-websites')).text()

    expect(may).toContain('<em>Dottanarus here to explain the three-owner system.')
    expect(may).toContain('<em>Hello there! I am Logan Swallows')
    expect(discord).toContain('<em>Not Safe For Work</em>')
    expect(staticBlog).toContain('<em>Examples: Netlify, GitHub Pages, GitLab Pages, Static.land, Now.sh</em>')
    expect(may).not.toContain('*Dottanarus')
    expect(discord).not.toContain('*Not Safe For Work*')
  })

  test('old Nuxt /blog/post URLs 301 to the current post, including aliases', async () => {
    for (const [old, current] of [
      ['is-neverware-cloudready-for-your-laptop', 'is-neverware-cloudready-for-your-laptop'],
      ['lateralgm-gamemaker-os-alt', 'lateralgm-an-open-source-alternative-to-gamemaker'],
    ]) {
      const res = await get(`/blog/post/${old}/`)
      expect(res.status, old).toBe(301)
      expect(res.headers.get('location'), old).toBe(`/blog/${current}`)
    }
  })

  test('an unknown old Nuxt slug is not redirected to a similar post', async () => {
    const res = await get('/blog/post/not-a-real-aclevo-post/')
    expect(res.status).not.toBe(301)
    expect(res.headers.get('location')).toBeNull()
  })

  test('ARCHIVE-SOURCES.md records the source audit for every restored post', () => {
    const doc = readFileSync(new URL('../ARCHIVE-SOURCES.md', import.meta.url), 'utf8')
    expect(doc).toContain('All **25 published posts**')
    expect(doc).toContain('no missing body text')
    expect(doc).toContain('275 source blocks')
    for (const post of POSTS) expect(doc, `ARCHIVE-SOURCES.md should list ${post.slug}`).toContain(`\`${post.slug}\``)
  })

  test('ARCHIVE.md documents the provenance and every outstanding repair', () => {
    const doc = readFileSync(new URL('../ARCHIVE.md', import.meta.url), 'utf8')
    const damaged = [
      'blogging-with-a-static-blog-static-vs-dynamic-websites',
      'discord-and-their-new-policies-how-they-affect-you',
      'lateralgm-an-open-source-alternative-to-gamemaker',
      'make-your-own-slushie-in-only-5-easy-steps',
      'ensuring-software-remains-free-the-gpl-license',
      'cobweb-development-aclevo-brand-merger-agreement',
      'how-to-remove-your-facebook-why-you-should',
      'mario-kart-tour-review',
      'discord-and-their-new-policies-how-they-affect-you',
      'freeoffice-suite-review',
      'arch-linux-experiments-1-removing-pacman',
      'game-review-final-fantasy-xv-first-impressions',
      'a-new-aclevo-the-may-update',
      'aclevo-live-more-the-august-update',
      'how-to-be-anonymous-online-using-a-vpn',
    ]
    for (const slug of damaged) expect(doc, `ARCHIVE.md should list ${slug}`).toContain(slug)
    expect(doc).toContain('Twenty-five')
    expect(doc).toContain('web.archive.org')
  })
})

describe('archive text repairs', () => {
  const page = async (slug: string) => (await get(`/blog/${slug}`)).text()

  test('the static-blog sentence is recovered and its links point at the hosts', async () => {
    const html = await page('blogging-with-a-static-blog-static-vs-dynamic-websites')
    expect(html).toContain('Some even embed features into the website to make them more dynamic.')
    expect(html).toContain('href="https://neocities.org"')
    expect(html).toContain('href="https://www.netlify.com"')
    expect(html).toContain('Use a <strong>static</strong> website generator')
    expect(html).toContain('and Buster. Buster takes a snapshot of your Ghost files and spits out static content.')
    expect(html).toContain('Smashing Magazine reviewing Jekyll, Middleman, Roots, and Hugo.')
    expect(html).toContain('each one has its pros and its cons')
    expect(html).not.toContain('<strong>s</strong>tatic')
    expect(html).not.toContain('*Buster**')
    expect(html).not.toContain('SmashingMagzine')
    expect(html).not.toContain("it's pros")
    expect(html).not.toContain('Soalternative')
    expect(html).not.toContain('neocities.html')
  })

  test('the COPPA sentence reads again and the contact link is a live page', async () => {
    const html = await page('discord-and-their-new-policies-how-they-affect-you')
    expect(html).toContain(
      'in order to comply with <strong>COPPA</strong>, Discord will delete or not knowingly collect personal information.',
    )
    expect(html).toContain('href="https://support.discord.com"')
    expect(html).toContain('Discord modified their Privacy Policy')
    expect(html).toContain('report messages that have offended you')
    expect(html).not.toContain('their The Privacy Policy')
    expect(html).not.toContain('report message that have')
    expect(html).not.toContain('delete knowingly')
    expect(html).not.toContain('email-protection')
  })

  test('the LateralGM link points at the repository, not two concatenated URLs', async () => {
    const html = await page('lateralgm-an-open-source-alternative-to-gamemaker')
    expect(html).toContain('href="https://github.com/enigma-dev/enigma-dev"')
    expect(html).not.toContain('enigma-dev.html')
    expect(html).not.toContain('lateralgm-gamemaker-os-alt')
  })

  test('the slushie post cross-links to our own milkshake article', async () => {
    const html = await page('make-your-own-slushie-in-only-5-easy-steps')
    expect(html).toContain('href="/blog/vegan-dairy-free-oreo-milkshake-ice-cream-optional"')
    expect(html).not.toContain('web.archive.org/web/20210618174828')
  })

  test('the GPL excerpt names Cob:web-Aclevo and links the whole licence name', async () => {
    const html = await page('ensuring-software-remains-free-the-gpl-license')
    const post = POSTS.find((p) => p.slug === 'ensuring-software-remains-free-the-gpl-license')
    expect(post?.dek).toContain('Cob:web-Aclevo')
    expect(post?.dek).toContain('to the GNU General Public License…')
    expect(post?.dek).not.toContain('Cob:webAclevo')
    expect(post?.dek).not.toContain('th[e')
    expect(html).toContain('Cob:web-Aclevo')
    expect(html).toContain('href="https://opensource.org/license/gpl-3-0"')
    expect(html).toContain('>the GNU General Public License 3.0</a>')
    expect(html).not.toContain('Cob:webAclevo')
    expect(html).not.toContain('th[e')
  })

  test('the merger agreement uses the hyphenated brand in its excerpt and body', async () => {
    const post = POSTS.find((p) => p.slug === 'cobweb-development-aclevo-brand-merger-agreement')
    const html = await page('cobweb-development-aclevo-brand-merger-agreement')
    expect(post?.dek).toContain('Cob:web-Aclevo agreement')
    expect(post?.dek).not.toContain('Cob:webAclevo')
    expect(html).toContain('The Cobweb-Aclevo Twitter')
    expect(html).not.toContain('CobwebAclevo')
  })

  test('the pacman article restores emphasis spacing and missing words', async () => {
    const html = await page('arch-linux-experiments-1-removing-pacman')
    expect(html).toContain('try uninstalling <strong>pacman</strong> myself')
    expect(html).toContain('reinstalling <strong>pacman.</strong> Read all of the instructions')
    expect(html).toContain('warns that it is designated as a HoldPkg')
    expect(html).toContain('When you remove it, it will probably behave')
    expect(html).not.toContain('<strong>pacman</strong>myself')
    expect(html).not.toContain('<strong>pacman.</strong>Read')
    expect(html).not.toContain('that is designated at')
    expect(html).not.toContain('When do you remove it')
  })

  test('clear typos are repaired in the May, August, Final Fantasy and VPN posts', async () => {
    const may = await page('a-new-aclevo-the-may-update')
    const august = await page('aclevo-live-more-the-august-update')
    const finalFantasy = await page('game-review-final-fantasy-xv-first-impressions')
    const vpn = await page('how-to-be-anonymous-online-using-a-vpn')

    expect(may).toContain('on time and professionally')
    expect(may).toContain('feedback from our fans')
    expect(may).toContain('leaving their three official Owners')
    expect(may).not.toContain('profesionally')
    expect(may).not.toContain('feedback form our fans')
    expect(may).not.toContain('leaving there three')

    expect(august).toContain('for its President, Vice President, and its Board Members')
    expect(august).toContain('nearing its end')
    expect(august).not.toContain("for it's President")
    expect(august).not.toContain("nearing it's end")

    expect(finalFantasy).toContain('slightly dumbed down')
    expect(finalFantasy).not.toContain('dummed down')

    expect(vpn).toContain('Free VPNs are absolutely not trustworthy')
    expect(vpn).not.toContain("VPN's are")
  })

  test('the remaining clear grammar slips are repaired', async () => {
    const august = await page('aclevo-live-more-the-august-update')
    const lateralgm = await page('lateralgm-an-open-source-alternative-to-gamemaker')
    const maple = await page('maplestory-2-game-review')

    expect(august).toContain('it may be co-hosted as well')
    expect(august).not.toContain('it may co-hosted')
    expect(lateralgm).toContain('all of the features that Game Maker offers for free')
    expect(lateralgm).toContain('Consumers should try this alternative first')
    expect(lateralgm).not.toContain('features that Game Maker for free')
    expect(lateralgm).not.toContain('Consumers should this alternative')
    expect(maple).toContain('MapleStory 2 is an MMORPG')
    expect(maple).not.toContain('is a MMORPG')
  })

  test('link labels and surrounding words keep their spaces', async () => {
    const facebook = await page('how-to-remove-your-facebook-why-you-should')
    const mario = await page('mario-kart-tour-review')
    const discord = await page('discord-and-their-new-policies-how-they-affect-you')
    const freeoffice = await page('freeoffice-suite-review')

    expect(facebook).toContain('go to <a href="http://www.facebook.com/help/delete_account"')
    expect(facebook).toContain('the Delete Account Page</a>.')
    expect(facebook).not.toContain('Pag</a>e.')

    // The two FAQ destinations were removed under R10; the repaired spacing
    // still has to survive as plain text.
    expect(mario).toContain('paying coins or chancing')
    expect(mario).toContain('easy to get rubies')
    expect(mario).not.toContain('easy to<a href=')

    expect(discord).toContain('and the <a href="http://discord.com/terms"')
    expect(discord).not.toContain('and the<a href=')

    expect(freeoffice).toContain('features.</a> In the end')
    expect(freeoffice).not.toContain('</a>In the end')
  })

  test('dead media is removed without losing its captions', async () => {
    const html = await page('a-new-aclevo-the-may-update')
    expect(html.match(/Image not recovered/g)).toHaveLength(3)
    expect(html).toContain('<em>Image not recovered: Aclevo')
    expect(html).toContain('<em>Image not recovered: Screenshot of Our YouTube Channel')
    expect(html).toContain('<em>Image not recovered: Screenshot of Current Videos')
    expect(html).not.toContain('Aclevo2019Logo-4.png')
    expect(html).not.toContain('Screenshot_20190525_210525.png')
    expect(html).not.toContain('CurrentAclevoVideos.png')
    expect(html).not.toContain('[Image:')
  })

  test('the recovered external destinations are the live or archived pages', async () => {
    const vpn = await page('how-to-be-anonymous-online-using-a-vpn')
    const mario = await page('mario-kart-tour-review')
    const oreo = await page('vegan-dairy-free-oreo-milkshake-ice-cream-optional')
    const what = await page('what-is-aclevo-in-2021')
    const maple = await page('maplestory-2-game-review')
    const discord = await page('discord-and-their-new-policies-how-they-affect-you')
    const finalFantasy = POSTS.find((p) => p.slug === 'game-review-final-fantasy-xv-first-impressions')

    expect(vpn).toContain('href="https://addons.mozilla.org/en-US/firefox/addon/webrtc-control/"')
    expect(vpn).not.toContain('firefox...le-webrtc')

    // R10: the FAQ links were removed, not replaced; the text remains.
    expect(mario).not.toContain('faq.mariokarttour.com')
    expect(mario).not.toContain('-#)')
    expect(mario).toContain('paying coins')

    expect(oreo).toContain('href="https://www.oreo.com/products"')
    expect(oreo).not.toContain('oreo.com/oreo-cookies')
    expect(what).toContain('href="https://www.aclevo.com"')
    expect(what).not.toContain('href="https://aclevo.com/blog"')
    expect(maple).toContain('href="https://maplestory.nexon.net/ms2archive"')
    expect(discord).toContain('href="https://discord.com/safety/360044103651-reporting-abusive-behavior-to-discord"')
    expect(discord).not.toContain('support.discordapp.com/hc/en-us/articles/115000083792')
    expect(finalFantasy?.dek).toContain('https://finalfantasyxv.square-enix-games.com/')
    expect(finalFantasy?.dek).not.toContain('squareenixgames.com')
  })

  test('the archive covers and figures carry the corrected descriptions', () => {
    const alt = (slug: string) => POSTS.find((p) => p.slug === slug)?.cover.alt
    expect(alt('blogging-with-a-static-blog-static-vs-dynamic-websites')).toContain('blackboard covered in hand-drawn')
    expect(alt('cobweb-development-aclevo-brand-merger-agreement')).toContain('Two people seated at a table')
    expect(alt('discord-and-their-new-policies-how-they-affect-you')).toContain('three-dimensional blue Discord logo')
    expect(alt('what-is-aclevo-in-2021')).toContain('2021 written in sparkler light')
    expect(alt('ensuring-software-remains-free-the-gpl-license')).toContain('property list file')
    expect(alt('mario-kart-tour-review')).toBe('A screenshot of Mario Kart Tour on the Google Play Store')
    expect(alt('vegan-dairy-free-oreo-milkshake-ice-cream-optional')).toContain('chocolate-drizzled milkshake')
    expect(alt('is-neverware-cloudready-for-your-laptop')).toContain('CloudReady logo')
    expect(alt('lateralgm-an-open-source-alternative-to-gamemaker')).toContain('LateralGM interface')

    const freeoffice = POSTS.find((p) => p.slug === 'freeoffice-suite-review')
    const figures = freeoffice?.body.filter((b): b is { type: 'image'; cover: { alt: string }; caption?: string } => b.type === 'image')
    expect(figures?.map((figure) => figure.cover.alt)).toEqual([
      'Two desktop monitors on a desk, one showing Windows and the other a software review page',
      'Silhouettes of two people talking in chairs',
    ])
    expect(figures?.map((figure) => figure.caption)).toEqual([
      'Two desktop monitors on a desk, one showing Windows and the other a software review page',
      'Silhouettes of two people talking in chairs',
    ])
  })

  test('ARCHIVE.md records the repairs as made, and the link sweep as done with its fallout named', () => {
    const doc = readFileSync(new URL('../ARCHIVE.md', import.meta.url), 'utf8')
    expect(doc).toContain('## Repairs made to the archive text')
    expect(doc).not.toContain('A repair would')
    // C6 left link rot to C7 in a "What is still not repaired" note; C7 ran the
    // audit and replaced that note with the sweep and the handful of links that
    // genuinely need an owner's decision, which the doc has to keep saying.
    expect(doc).not.toContain('What is still not repaired')
    expect(doc).toContain('## External links')
    expect(doc).toContain('LINK-REPORT.md')
    expect(doc).toContain('Removed by owner decision (29 November 2026, R10)')
    expect(doc).not.toContain('Still needs a decision, not a guess')
  })

  test('the licensing decision is recorded and carried in every footer', () => {
    const doc = readFileSync(new URL('../ARCHIVE.md', import.meta.url), 'utf8')
    expect(doc).toContain('Website content is licensed under CC-BY-SA 4.0')
    expect(doc).toContain('web.archive.org/web/2021/https://aclevo.xyz/blog')
    expect(doc).toContain('the owner confirmed the grant')

    // The footer is on every route, so rendering it once covers the site.
    const footer = renderToStaticMarkup(
      React.createElement(UiProvider, null, React.createElement(MemoryRouter, null, React.createElement(Footer))),
    )
    expect(footer).toContain('CC BY-SA 4.0')
    expect(footer).toContain('https://creativecommons.org/licenses/by-sa/4.0/')
  })
})
