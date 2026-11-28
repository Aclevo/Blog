/*
  Article structured data for crawlers.

  The site is a single-page app, so the HTML a crawler receives is the shell
  plus whatever this Worker injects (title, description, share tags, cover
  preload). The JSON-LD therefore lives here, next to that metadata, instead of
  being added by React after hydration. Every value comes from the same Post the
  page renders, and a field the content does not carry is omitted rather than
  emitted empty — a schema with a blank description is worse than one without.
*/
import type { Post } from '../content/schema'
import { authorById, categoryLabel, PHOTOS, SITE } from '../data'

/** Frontmatter dates are `YYYY-MM-DD`; schema.org wants an ISO 8601 timestamp. */
const iso = (date: string) => new Date(`${date}T12:00:00Z`).toISOString()

export function articleJsonLd(post: Post, canonical: string): Record<string, unknown> {
  const author = authorById(post.author)
  const cover = 'photo' in post.cover ? new URL(PHOTOS[post.cover.photo], canonical).href : ''
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    ...(post.dek ? { description: post.dek } : {}),
    datePublished: iso(post.date),
    ...(author?.name
      ? { author: { '@type': 'Person', name: author.name, url: new URL(`/authors/${author.id}`, canonical).href } }
      : {}),
    // Art covers are generated SVG, not a file, so there is nothing to point at.
    ...(cover ? { image: cover } : {}),
    ...(post.tags.length ? { keywords: post.tags.join(', ') } : {}),
    articleSection: categoryLabel(post.category),
    inLanguage: 'en',
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    url: canonical,
    publisher: { '@type': 'Organization', name: SITE.name, url: new URL('/', canonical).href },
  }
}

/** A `<script type="application/ld+json">` tag; `<` is escaped so the JSON can never close it. */
export function articleJsonLdTag(post: Post, canonical: string): string {
  const json = JSON.stringify(articleJsonLd(post, canonical)).replace(/</g, '\\u003c')
  return `<script type="application/ld+json">${json}</script>`
}
