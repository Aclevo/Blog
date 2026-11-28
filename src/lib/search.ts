/*
  Search over the whole post, not just its card.

  The palette used to score title, dek, author, topic and tags, so the archive's
  long-form prose was invisible: "NeoCities" or "pacman" only matched if they
  happened to be a tag. This module indexes the body text (already in the bundle
  through posts.generated.ts, so nothing new ships) and returns a snippet around
  the first match, which the overlay highlights.

  Semantics are unchanged and deliberately simple: every term must appear
  somewhere (AND), a title match outranks a dek/tag/author match, and a
  body-only match ranks below both, with the newest post first on a tie.
*/
import type { Post } from '../content/schema'

export interface SearchHit {
  post: Post
  score: number
  /** Text around the first body match, `…`-trimmed; null when nothing in the body matched. */
  snippet: string | null
}

const newestFirst = (a: Post, b: Post) => b.date.localeCompare(a.date)

/** The parts of a body that are prose or prose-bearing: everything except generated art. */
export function postBodyText(post: Post): string {
  return post.body
    .map((b) => {
      switch (b.type) {
        case 'p':
        case 'h2':
        case 'h3':
          return b.text
        case 'quote':
          return b.cite ? `${b.text} — ${b.cite}` : b.text
        case 'list':
          return b.items.join(' ')
        case 'callout':
          return `${b.title}. ${b.text}`
        case 'code':
          return b.code
        case 'stat':
          return b.items.map((s) => `${s.value} ${s.label}`).join(' ')
        case 'image':
          return b.caption ?? ''
      }
    })
    .join(' ')
    // Index and show the words, not the Markdown markers that wrap them.
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[(.+?)\]\((.+?)\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

// Bodies never change during a session, and the same Post objects are reused.
const bodyCache = new WeakMap<Post, string>()
const bodyOf = (post: Post) => {
  const cached = bodyCache.get(post)
  if (cached !== undefined) return cached
  const text = postBodyText(post)
  bodyCache.set(post, text)
  return text
}

/** Terms as typed, lowercased, without blanks. */
export const searchTerms = (query: string) =>
  query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8)

/** A window around the earliest term match, trimmed and marked as clipped. */
function snippetFor(text: string, terms: string[]): string | null {
  const lower = text.toLowerCase()
  let at = -1
  for (const term of terms) {
    const index = lower.indexOf(term)
    if (index !== -1 && (at === -1 || index < at)) at = index
  }
  if (at === -1) return null

  const from = Math.max(0, at - 70)
  const to = Math.min(text.length, at + 130)
  let out = text.slice(from, to).replace(/\s+/g, ' ').trim()
  // Do not start on the tail of a word when the window cut one in half.
  if (from > 0) out = out.replace(/^\S+\s/, '')
  if (from > 0) out = `… ${out}`
  if (to < text.length) out = `${out} …`
  return out
}

/**
 * Ranked hits for a query. An empty query is the palette's "Latest" list: the
 * five newest posts, no scores and no snippets.
 */
export function searchPosts(posts: Post[], query: string): SearchHit[] {
  const terms = searchTerms(query)
  if (!terms.length) return [...posts].sort(newestFirst).slice(0, 5).map((post) => ({ post, score: 0, snippet: null }))

  const hits: SearchHit[] = []
  for (const post of posts) {
    const title = post.title.toLowerCase()
    const rest = [post.dek, post.author, post.category, ...post.tags].join(' ').toLowerCase()
    const body = bodyOf(post).toLowerCase()

    let score = 0
    for (const term of terms) {
      if (title.includes(term)) score += 3
      else if (rest.includes(term)) score += 1
      else if (body.includes(term)) score += 1
      else {
        score = 0
        break
      }
    }
    if (!score) continue

    // Only a body match needs a snippet; a title or tag hit already shows why.
    const bodyHit = terms.some((term) => !title.includes(term) && !rest.includes(term) && body.includes(term))
    hits.push({ post, score, snippet: bodyHit ? snippetFor(bodyOf(post), terms) : null })
  }

  return hits.sort((a, b) => b.score - a.score || newestFirst(a.post, b.post))
}
