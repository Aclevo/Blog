import { describe, expect, test } from 'bun:test'

import { ARCHIVE_AUDIT_DATE, ARCHIVE_SOURCES, LEGACY_POST_SLUGS } from '../src/content/archive-sources'
import { POSTS, postBySlug } from '../src/data'

describe('archive source manifest', () => {
  test('has one unique source for every published post', () => {
    expect(ARCHIVE_SOURCES).toHaveLength(25)
    expect(new Set(ARCHIVE_SOURCES.map((source) => source.slug)).size).toBe(25)
    expect(new Set(ARCHIVE_SOURCES.map((source) => source.wpId)).size).toBe(25)
    for (const post of POSTS) {
      const source = ARCHIVE_SOURCES.find((entry) => entry.slug === post.slug)
      expect(source, `${post.slug} is missing from the source manifest`).toBeDefined()
      expect(source?.date).toBe(post.date)
    }
  })

  test('the audit totals match ARCHIVE-SOURCES.md', () => {
    expect(ARCHIVE_AUDIT_DATE).toBe('2026-11-28')
    expect(ARCHIVE_SOURCES.reduce((total, source) => total + source.sourceBlocks, 0)).toBe(275)
    expect(ARCHIVE_SOURCES.reduce((total, source) => total + source.weakBlocks, 0)).toBe(9)
    expect(ARCHIVE_SOURCES.filter((source) => source.review === 'clean')).toHaveLength(18)
  })

  test('every legacy slug still reaches its current post', () => {
    for (const [old, current] of Object.entries(LEGACY_POST_SLUGS)) {
      expect(postBySlug(current), `${old} points at a missing post`).toBeDefined()
      expect(ARCHIVE_SOURCES.some((source) => source.slug === current && source.legacySlugs.includes(old))).toBe(true)
    }
    expect(LEGACY_POST_SLUGS['lateralgm-gamemaker-os-alt']).toBe('lateralgm-an-open-source-alternative-to-gamemaker')
  })
})
