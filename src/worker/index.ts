import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'

import { ARTICLE_COVER_SIZES, avifFor, srcSetFor } from '../lib/images'
import { articleBodyHtml } from './article-html'
import { articleJsonLdTag } from './jsonld'

import {
  authorById,
  byDateDesc,
  categoryById,
  categoryLabel,
  CATEGORIES,
  episodesOf,
  hasPlayableAudio,
  RETIRED_TOPICS,
  RETIRED_TAGS,
  POSTS,
  postBySlug,
  PHOTOS,
  resourceById,
  shareImageFor,
  SHOWS,
  showById,
  SITE,
  tagFromSlug,
  allTags,
  tagSlug,
  AUTHORS,
} from '../data'

// The Worker in front of the static site. API routes, feeds and the sitemap
// live here; everything else falls through to the built assets (single-page
// application mode), with per-URL share-card meta tags and a real 404 status.
type Env = {
  ASSETS: Fetcher
}

const app = new Hono<{ Bindings: Env }>()

app.use('/api/*', bodyLimit({ maxSize: 16 * 1024, onError: (c) => c.json({ error: 'Request is too large.' }, 413) }))

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
const rfc822 = (iso: string) => new Date(`${iso}T12:00:00Z`).toUTCString()

// The archive's permalink shape was /blog/%year%/%monthnum%/%day%/%postname%/.
// Those URLs are still linked and indexed, so send them to the flat post URL
// when the slug matches a real post; anything else falls through to the 404.
app.use('/blog/:year/:month/:day/:slug', async (c, next) => {
  const { year, month, day, slug } = c.req.param()
  if (!/^\d{4}$/.test(year ?? '') || !/^\d{2}$/.test(month ?? '') || !/^\d{2}$/.test(day ?? '')) return next()
  const post = slug ? postBySlug(decodeURIComponent(slug)) : undefined
  if (!post) return next()
  return c.redirect(`/blog/${post.slug}`, 301)
})

// Topic URLs that changed when the archive replaced the marketing taxonomy:
// a permanent redirect keeps old links and search results working.
app.use('/topics/:id', async (c, next) => {
  const to = RETIRED_TOPICS[c.req.param('id') ?? '']
  if (to) return c.redirect(`/topics/${to}`, 301)
  return next()
})

// Same for tags: the archive's 75 one-off tags were merged into the small
// vocabulary in TAG_ALIASES, so their old URLs redirect to the tag page that
// now lists the same posts instead of 404ing.
app.use('/tags/:id', async (c, next) => {
  const to = RETIRED_TAGS[c.req.param('id') ?? '']
  if (to) return c.redirect(`/tags/${to}`, 301)
  return next()
})

app.get('/api/health', (c) => c.json({ ok: true }))

// Newsletter sign-up. Connect this to your email provider (keep its key in
// Sites -> Secrets) or a D1 table; it currently validates and acknowledges.
app.post('/api/subscribe', async (c) => {
  type Body = { email?: string; lists?: string[] }
  const body = await c.req.json<Body>().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim() : ''
  if (!EMAIL.test(email)) {
    return c.json({ error: 'Enter a valid email address.' }, 400)
  }
  const lists = Array.isArray(body?.lists) ? body.lists.filter((l) => typeof l === 'string').slice(0, 10) : []
  return c.json({ ok: true, demo: true, email, lists })
})

// ---------------------------------------------------------------------------
// Public demo downloads. The lead form validates input but does not save it.
// For private resources, use Sites auth and owner-scoped storage; an encoded
// resource id or expiry is not an authorization credential.
// ---------------------------------------------------------------------------
app.post('/api/resources/:id/download', async (c) => {
  const resource = resourceById(c.req.param('id'))
  if (!resource) return c.json({ error: 'That resource does not exist.' }, 404)
  type Body = { name?: unknown; email?: unknown; role?: unknown; optIn?: unknown }
  const body = await c.req.json<Body>().catch(() => null)
  if (!body || typeof body !== 'object') return c.json({ error: 'Send a JSON body.' }, 400)
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const email = typeof body?.email === 'string' ? body.email.trim() : ''
  if (!name || name.length > 120) return c.json({ error: 'Tell us your name.', field: 'name' }, 400)
  if (!EMAIL.test(email) || email.length > 254) return c.json({ error: 'Enter a valid email address.', field: 'email' }, 400)
  return c.json({ ok: true, demo: true, url: `/api/resources/${resource.id}/file`, filename: resource.file.name })
})

// The sample file is public on purpose. The form on /resources is a demo that
// stores nothing server-side, so this route has no gate to bypass and the UI
// says so. A real gate needs Sites auth plus R2, with the owner checked here.
app.get('/api/resources/:id/file', (c) => {
  const resource = resourceById(c.req.param('id'))
  if (!resource) return c.json({ error: 'That resource does not exist.' }, 404)
  const isText = resource.file.mime === 'text/markdown'
  const body = isText
    ? [`# ${resource.title}`, '', resource.description, '', ...resource.outline.map((l) => `- ${l}`), '', `From ${SITE.name}.`].join('\n')
    : resource.outline.join('\n')
  return new Response(body, {
    headers: {
      'content-type': `${resource.file.mime}; charset=utf-8`,
      'content-disposition': `attachment; filename="${resource.file.name}"`,
      'cache-control': 'private, no-store',
    },
  })
})

// ---------------------------------------------------------------------------
// Feeds and sitemap
// ---------------------------------------------------------------------------
app.get('/rss.xml', (c) => {
  const origin = new URL(c.req.url).origin
  const topic = c.req.query('topic')
  const category = topic ? categoryById(topic) : undefined
  if (topic && !category) return c.text('Unknown topic', 404)
  const posts = POSTS.filter((p) => !category || p.category === category.id)
    .sort(byDateDesc)
    .slice(0, 30)
  const title = category ? `${SITE.name}: ${category.label}` : SITE.name
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(title)}</title>
<link>${origin}${category ? `/topics/${category.id}` : '/'}</link>
<description>${esc(category?.blurb ?? SITE.tagline)}</description>
<language>en-us</language>
<atom:link href="${origin}/rss.xml${category ? `?topic=${category.id}` : ''}" rel="self" type="application/rss+xml"/>
${posts
  .map(
    (p) => `<item>
<title>${esc(p.title)}</title>
<link>${origin}/blog/${p.slug}</link>
<guid isPermaLink="true">${origin}/blog/${p.slug}</guid>
<pubDate>${rfc822(p.date)}</pubDate>
<dc:creator xmlns:dc="http://purl.org/dc/elements/1.1/">${esc(authorById(p.author)?.name ?? '')}</dc:creator>
<category>${esc(categoryLabel(p.category))}</category>
<description>${esc(p.dek)}</description>
</item>`,
  )
  .join('\n')}
</channel>
</rss>`
  return c.body(xml, 200, { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=600' })
})

app.get('/feeds/:file', (c) => {
  const origin = new URL(c.req.url).origin
  const file = c.req.param('file')
  const show = file.endsWith('.xml') ? showById(file.slice(0, -4)) : undefined
  if (!show) return c.text('Unknown feed', 404)
  const image = 'photo' in show.cover ? `${origin}${PHOTOS[show.cover.photo]}` : `${origin}${SITE.shareImage}`
  /*
    No episode has an `audio` URL, so this is not a podcast feed: the iTunes
    namespace, `itunes:image` and per-item durations would promise directories
    audio they cannot play. Until audio ships it stays a plain RSS list of the
    episodes, saying so in the channel description; the podcast tags and
    enclosures come back together when `hasPlayableAudio()` is true.
  */
  const playable = hasPlayableAudio()
  const channel = playable
    ? `<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">
<channel>
<title>${esc(show.name)}</title>
<link>${origin}/podcasts/${show.id}</link>
<description>${esc(show.description)}</description>
<language>en-us</language>
<itunes:author>${esc(show.hosts.map((h) => authorById(h)?.name).join(' & '))}</itunes:author>
<itunes:image href="${image}"/>`
    : `<rss version="2.0">
<channel>
<title>${esc(show.name)}</title>
<link>${origin}/podcasts/${show.id}</link>
<description>${esc(show.description)} Audio is not published yet: this feed lists the episodes only.</description>
<language>en-us</language>`
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
${channel}
${episodesOf(show.id)
  .map(
    (e) => `<item>
<title>Ep. ${e.number}: ${esc(e.title)}</title>
<guid isPermaLink="false">${e.id}</guid>
<pubDate>${rfc822(e.date)}</pubDate>
<description>${esc(e.description)}</description>${playable ? `\n<itunes:duration>${e.minutes * 60}</itunes:duration>\n<itunes:episode>${e.number}</itunes:episode>` : ''}${e.audio ? `\n<enclosure url="${esc(e.audio)}" type="audio/mpeg" length="0"/>` : ''}
</item>`,
  )
  .join('\n')}
</channel>
</rss>`
  return c.body(xml, 200, { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=600' })
})

app.get('/sitemap.xml', (c) => {
  const origin = new URL(c.req.url).origin
  const latest = [...POSTS].sort(byDateDesc)[0].date
  const urls: [string, string?][] = [
    ['/', latest],
    ['/blog', latest],
    ['/resources'],
    ['/podcasts'],
    ['/newsletters'],
    ...POSTS.map((p): [string, string] => [`/blog/${p.slug}`, p.date]),
    ...CATEGORIES.map((x): [string] => [`/topics/${x.id}`]),
    ...allTags().map((t): [string] => [`/tags/${tagSlug(t)}`]),
    ...SHOWS.map((s): [string, string] => [`/podcasts/${s.id}`, episodesOf(s.id)[0]?.date]),
    ...AUTHORS.map((a): [string] => [`/authors/${a.id}`]),
  ]
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([path, mod]) => `<url><loc>${origin}${path}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>`
  return c.body(xml, 200, { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' })
})

app.get('/robots.txt', (c) => c.text(`User-agent: *\nAllow: /\nSitemap: ${new URL(c.req.url).origin}/sitemap.xml\n`))

// ---------------------------------------------------------------------------
// HTML: share-card meta per URL, and a 404 status for unknown pages.
// ---------------------------------------------------------------------------
interface PageMeta {
  title: string
  description: string
  image: string
  type: 'website' | 'article'
}

function metaFor(path: string): PageMeta | null {
  const base = { description: SITE.tagline, image: SITE.shareImage, type: 'website' as const }
  const parts = path.replace(/\/+$/, '').split('/').filter(Boolean).map(decodeURIComponent)
  const [a, b, extra] = parts
  if (extra) return null
  if (!a) return { ...base, title: SITE.name }
  const statics: Record<string, string> = { blog: 'Blog', resources: 'Free resources', podcasts: 'Podcasts', newsletters: 'Newsletters', saved: 'Saved posts', styleguide: 'Style guide' }
  if (!b) return statics[a] ? { ...base, title: statics[a] } : null
  if (a === 'blog') {
    const post = postBySlug(b)
    return post ? { title: post.title, description: post.dek, image: shareImageFor(post), type: 'article' } : null
  }
  if (a === 'topics') {
    const cat = categoryById(b)
    return cat ? { ...base, title: cat.label, description: cat.blurb } : null
  }
  if (a === 'tags') {
    const tag = tagFromSlug(b)
    return tag ? { ...base, title: `#${tag}` } : null
  }
  if (a === 'podcasts') {
    const show = showById(b)
    return show ? { ...base, title: `${show.name} podcast`, description: show.description, image: 'photo' in show.cover ? PHOTOS[show.cover.photo] : SITE.shareImage } : null
  }
  if (a === 'authors') {
    const author = authorById(b)
    return author ? { ...base, title: author.name, description: author.bio, image: author.photo ? PHOTOS[author.photo] : SITE.shareImage } : null
  }
  return null
}

class SetAttr {
  constructor(
    private attr: string,
    private value: string,
  ) {}
  element(el: Element) {
    el.setAttribute(this.attr, this.value)
  }
}
class SetText {
  constructor(private value: string) {}
  element(el: Element) {
    el.setInnerContent(this.value)
  }
}

app.all('/api/*', (c) => c.json({ error: 'Not found.' }, 404))

app.all('*', async (c) => {
  const res = await c.env.ASSETS.fetch(c.req.raw)
  if (c.req.method !== 'GET' || res.status === 304 || !(res.headers.get('content-type') ?? '').includes('text/html')) return res

  const url = new URL(c.req.url)
  const meta = metaFor(url.pathname)
  const m: PageMeta = meta ?? { title: 'Page not found', description: SITE.tagline, image: SITE.shareImage, type: 'website' }
  const title = meta && url.pathname !== '/' ? `${m.title} | ${SITE.name}` : meta ? `${SITE.name}: ${SITE.tagline}` : `Page not found | ${SITE.name}`
  const image = new URL(m.image, url.origin).href
  /*
    Preload the article cover: the LCP image would otherwise only be discovered
    once the client bundle renders. `type="image/avif"` keeps browsers without
    AVIF from fetching a preload they cannot decode (their <picture> picks WebP
    instead), and the srcset/sizes come from src/lib/images, the same helpers
    `Cover` uses, so the preload cannot name a different candidate than the
    <source>. Art covers (no file) and non-article URLs emit nothing rather
    than a link to a 404.
  */
  const article = url.pathname.startsWith('/blog/')
    ? postBySlug(decodeURIComponent(url.pathname.replace(/^\/blog\//, '').replace(/\/+$/, '')))
    : undefined
  const canonical = url.origin + url.pathname
  /*
    Article JSON-LD, injected here because a crawler never runs the bundle.
    It is built from the same Post as the meta tags above, so the headline,
    date, author and cover cannot drift from what the page shows.
  */
  const jsonLd = article ? articleJsonLdTag(article, canonical) : ''
  /*
    The article body itself, so the page is readable before (or without) the
    bundle: crawlers that do not execute JavaScript, text browsers and readers
    with JS off all see the title, byline, date and every paragraph. It goes
    inside #root, which `createRoot()` clears on first render, so hydration
    replaces this markup instead of duplicating it.
  */
  const articleHtml = article ? articleBodyHtml(article) : ''
  const coverSrc = article && 'photo' in article.cover ? new URL(PHOTOS[article.cover.photo], url.origin).href : ''
  const coverPreload = coverSrc
    ? `<link rel="preload" as="image" type="image/avif" href="${esc(avifFor(coverSrc))}" imagesrcset="${esc(srcSetFor(coverSrc, 'avif'))}" imagesizes="${esc(ARTICLE_COVER_SIZES)}" fetchpriority="high" />`
    : ''

  const tags = `
    ${coverPreload}
    <meta property="og:url" content="${esc(url.href)}" />
    <meta name="twitter:title" content="${esc(m.title)}" />
    <meta name="twitter:description" content="${esc(m.description)}" />
    <meta name="twitter:image" content="${esc(image)}" />
    <link rel="canonical" href="${esc(canonical)}" />
    ${jsonLd}`

  const rewritten = new HTMLRewriter()
    .on('title', new SetText(title))
    .on('meta[name="description"]', new SetAttr('content', m.description))
    .on('meta[property="og:title"]', new SetAttr('content', m.title))
    .on('meta[property="og:description"]', new SetAttr('content', m.description))
    .on('meta[property="og:type"]', new SetAttr('content', m.type))
    .on('meta[property="og:image"]', new SetAttr('content', image))
    .on('head', { element: (el) => void el.append(tags, { html: true }) })
    .on('#root', {
      element: (el) => {
        if (articleHtml) el.setInnerContent(articleHtml, { html: true })
      },
    })
    .transform(res)

  const headers = new Headers(rewritten.headers)
  headers.delete('content-length')
  return new Response(rewritten.body, { status: meta ? res.status : 404, headers })
})

export default app
