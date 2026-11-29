import { Hono } from 'hono'

import { ARTICLE_COVER_SIZES, avifFor, srcSetFor } from '../lib/images'
import { FEED_TARGET, LEGACY_CATEGORY_SLUGS, LEGACY_FEED_PATHS } from '../content/legacy-urls'
import { articleBodyHtml } from './article-html'
import { articleJsonLdTag } from './jsonld'

import {
  authorById,
  byDateDesc,
  categoryById,
  categoryLabel,
  CATEGORIES,
  LEGACY_POST_SLUGS,
  RETIRED_TOPICS,
  RETIRED_TAGS,
  POSTS,
  postBySlug,
  PHOTOS,
  shareImageFor,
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

/** The one origin the site claims; see `SITE.origin`. */
const CANONICAL = new URL(SITE.origin)
const isCanonicalHost = (url: string) => new URL(url).host === CANONICAL.host

/*
  Only the canonical host is indexable. The preview (and any future mirror)
  serves the same pages, so without this they compete with the real site for
  its own posts. The header is set on every response, assets included, because
  a crawler that ignores robots.txt still honours it.
*/
app.use('*', async (c, next) => {
  await next()
  if (!isCanonicalHost(c.req.url)) c.header('X-Robots-Tag', 'noindex, nofollow')
})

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

// The Nuxt incarnation of the blog served posts at /blog/post/<slug>/ before
// the WordPress permalink shape. Most old slugs equal the current one; the
// exceptions are listed in LEGACY_POST_SLUGS. Anything else falls through to
// the 404 instead of guessing at a near match.
app.use('/blog/post/*', async (c, next) => {
  const old = decodeURIComponent(c.req.path.replace(/^\/blog\/post\//, '').replace(/\/+$/, ''))
  if (!old || old.includes('/')) return next()
  const post = postBySlug(old) ?? postBySlug(LEGACY_POST_SLUGS[old] ?? '')
  if (!post) return next()
  return c.redirect(`/blog/${post.slug}`, 301)
})

// Topic URLs that changed when the blog was rebuilt around the archive:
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

/*
  R14. The old WordPress/Nuxt URL shapes that are not this site's routes:

    /feed/, /feed.xml, /feeds/all.atom.xml   -> /rss.xml
    /category/<slug>, /blog/category/<slug>  -> the topic that covers it
    /tag/<slug>, /blog/tag/<slug>            -> the live or merged tag page

  The category table is the one-time Wayback-derived list in
  src/content/legacy-urls.ts. Tags reuse RETIRED_TAGS, so `mario-kart-tour`
  reaches `Games` rather than 404ing. Unknown slugs still fall through to the
  real 404: a wrong guess is worse than a miss.
*/
const legacyTag = (slug: string) => {
  if (tagFromSlug(slug)) return `/tags/${slug}`
  const merged = RETIRED_TAGS[slug]
  return merged && tagFromSlug(merged) ? `/tags/${merged}` : null
}

app.use('*', async (c, next) => {
  if (c.req.method !== 'GET' && c.req.method !== 'HEAD') return next()
  // `/feed/` and `/blog/category/games/` are the same legacy URL as without the slash.
  const path = c.req.path.replace(/\/+$/, '') || '/'

  if (LEGACY_FEED_PATHS.includes(path)) return c.redirect(FEED_TARGET, 301)

  const category = path.match(/^\/(?:blog\/)?category\/([^/]+)$/)
  if (category) {
    let slug: string
    try {
      slug = decodeURIComponent(category[1]).toLowerCase()
    } catch {
      return next()
    }
    const target = LEGACY_CATEGORY_SLUGS[slug]
    return target ? c.redirect(target, 301) : next()
  }

  const tag = path.match(/^\/(?:blog\/)?tag\/([^/]+)$/)
  if (tag) {
    let slug: string
    try {
      slug = decodeURIComponent(tag[1]).toLowerCase()
    } catch {
      return next()
    }
    const target = legacyTag(slug)
    return target ? c.redirect(target, 301) : next()
  }

  return next()
})

app.get('/api/health', (c) => c.json({ ok: true }))

// The newsletter sign-up endpoint went with the form (R6, 29 Nov 2026). The
// site collects no addresses until a real provider is chosen.

// ---------------------------------------------------------------------------
// Feeds and sitemap
// ---------------------------------------------------------------------------
app.get('/rss.xml', (c) => {
  const origin = SITE.origin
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

app.get('/sitemap.xml', (c) => {
  const origin = SITE.origin
  const latest = [...POSTS].sort(byDateDesc)[0].date
  /*
    R15: an archive page changes when its newest post does, so topics, tags and
    authors get the same `lastmod` the posts already had. The value is the max
    date of the posts that page lists, computed from the same POSTS the page
    renders, not a build timestamp: a PageSpeed crawl should not see every
    archive page as changed on every deploy.
  */
  const newest = (posts: typeof POSTS) => [...posts].sort(byDateDesc)[0]?.date
  const urls: [string, string?][] = [
    ['/', latest],
    ['/blog', latest],
    ['/about'],
    ...POSTS.map((p): [string, string] => [`/blog/${p.slug}`, p.date]),
    ...CATEGORIES.map((x): [string, string?] => [`/topics/${x.id}`, newest(POSTS.filter((p) => p.category === x.id))]),
    ...allTags().map((t): [string, string?] => [`/tags/${tagSlug(t)}`, newest(POSTS.filter((p) => p.tags.includes(t)))]),
    ...AUTHORS.map((a): [string, string?] => [`/authors/${a.id}`, newest(POSTS.filter((p) => p.author === a.id))]),
  ]
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([path, mod]) => `<url><loc>${origin}${path}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>`
  return c.body(xml, 200, { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' })
})

/*
  robots.txt follows the canonical host: an indexable allow-list with the
  sitemap on www.blog.aclevo.com, and a full disallow everywhere else. The
  `X-Robots-Tag` above is the belt to this braces (R3).
*/
app.get('/robots.txt', (c) =>
  c.text(
    isCanonicalHost(c.req.url)
      ? `User-agent: *\nAllow: /\nSitemap: ${SITE.origin}/sitemap.xml\n`
      : `User-agent: *\nDisallow: /\n`,
  ),
)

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
  const statics: Record<string, string> = { blog: 'Blog', about: 'About', saved: 'Saved posts', styleguide: 'Style guide' }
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
  const image = new URL(m.image, SITE.origin).href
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
  const canonical = SITE.origin + url.pathname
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
    <meta property="og:url" content="${esc(canonical)}" />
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
