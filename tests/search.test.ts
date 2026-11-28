/*
  Search has to reach the prose, not just the card: the archive's long posts are
  where a reader's word usually lives, and a result should show the sentence it
  matched. These tests run against the real 30-post corpus, so a regression in
  the index (a block type dropped, HTML instead of text) fails here rather than
  in front of a reader.
*/
import { describe, expect, test } from 'bun:test'

import type { Post } from '../src/content/schema'
import { POSTS } from '../src/data'
import { postBodyText, searchPosts, searchTerms } from '../src/lib/search'

const cardText = (post: Post) =>
  [post.title, post.dek, post.author, post.category, ...post.tags].join(' ').toLowerCase()

const words = (text: string) => text.toLowerCase().match(/[a-z][a-z'-]{6,}/g) ?? []

/** A long word that lives only in this post's body, never on its card. */
function bodyOnlyWord(post: Post): string | null {
  const card = cardText(post)
  // Skip words shared with the other cards, so the hit can only come from the body.
  const others = POSTS.filter((p) => p !== post).map(cardText).join(' ')
  return words(postBodyText(post)).find((w) => !card.includes(w) && !others.includes(w)) ?? null
}

describe('full-text search', () => {
  test('a word found only in a body is findable, with a snippet showing it', () => {
    const post = POSTS.find((p) => bodyOnlyWord(p) !== null)
    expect(post, 'the corpus needs at least one body-only word').toBeDefined()
    const word = bodyOnlyWord(post!)!

    const hits = searchPosts(POSTS, word)
    expect(hits.some((h) => h.post.slug === post!.slug)).toBe(true)
    const hit = hits.find((h) => h.post.slug === post!.slug)!
    expect(hit.snippet, `${word} matched only a body, so it needs a snippet`).not.toBeNull()
    expect(hit.snippet!.toLowerCase()).toContain(word)
    expect(hit.snippet!.length).toBeLessThanOrEqual(280)
  })

  test('the same body text works through the palette for a real archive word', () => {
    // "NeoCities" appears only in the prose of the static-blogging post.
    expect(cardText(POSTS.find((p) => p.slug === 'blogging-with-a-static-blog-static-vs-dynamic-websites')!)).not.toContain(
      'neocities',
    )
    const [first] = searchPosts(POSTS, 'neocities')
    expect(first.post.slug).toBe('blogging-with-a-static-blog-static-vs-dynamic-websites')
    expect(first.snippet).toContain('NeoCities')
  })

  test('a title match still outranks a body-only match', () => {
    // A word from one post's title that another post only mentions in its body.
    let found: { word: string; titled: Post; body: Post } | null = null
    for (const titled of POSTS) {
      for (const word of new Set(words(titled.title))) {
        const body = POSTS.find((p) => p !== titled && !cardText(p).includes(word) && words(postBodyText(p)).includes(word))
        if (body) {
          found = { word, titled, body }
          break
        }
      }
      if (found) break
    }
    expect(found, 'need a word shared between one title and another body').not.toBeNull()

    const hits = searchPosts(POSTS, found!.word)
    const titledAt = hits.findIndex((h) => h.post.slug === found!.titled.slug)
    const bodyAt = hits.findIndex((h) => h.post.slug === found!.body.slug)
    expect(titledAt).toBeGreaterThanOrEqual(0)
    expect(bodyAt).toBeGreaterThanOrEqual(0)
    expect(titledAt).toBeLessThan(bodyAt)
  })

  test('every term must appear somewhere, and case or spacing does not matter', () => {
    expect(searchPosts(POSTS, 'neocities zzzqqq')).toHaveLength(0)
    expect(searchPosts(POSTS, 'zzzqqq')).toHaveLength(0)

    const a = searchPosts(POSTS, 'NeoCities')
    const b = searchPosts(POSTS, '   neocities   ')
    expect(a.map((h) => h.post.slug)).toEqual(b.map((h) => h.post.slug))
  })

  test('terms still match topics, tags, authors and the dek', () => {
    expect(searchPosts(POSTS, 'Jessica Martinez').length).toBeGreaterThan(0)
    expect(searchPosts(POSTS, 'privacy').length).toBeGreaterThan(0)
    expect(searchTerms('  Two  Words ')).toEqual(['two', 'words'])
  })

  test('an empty query is the latest five, with no scores or snippets', () => {
    const latest = searchPosts(POSTS, '')
    expect(latest).toHaveLength(5)
    expect(latest.every((h) => h.score === 0 && h.snippet === null)).toBe(true)
    expect(latest.map((h) => h.post.date)).toEqual([...latest.map((h) => h.post.date)].sort().reverse())
  })

  test('the index is text, not markup, and hostile queries cannot break it', () => {
    const post = POSTS.find((p) => p.slug === 'blogging-with-a-static-blog-static-vs-dynamic-websites')!
    expect(postBodyText(post)).not.toContain('**')
    expect(postBodyText(post)).not.toContain('](')
    // A query with regex characters is just a string search — no throw, no match.
    expect(() => searchPosts(POSTS, '.*+?[')).not.toThrow()
    expect(searchPosts(POSTS, '.*+?[')).toHaveLength(0)
  })
})
