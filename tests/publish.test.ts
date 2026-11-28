/*
  The publishing rule (B2): a post is live unless it is a draft or its date is
  still in the future. The generator uses this same function, so these tests
  describe exactly what ships.
*/
import { describe, expect, test } from 'bun:test'
import { isPublished, today } from '../src/content/publish'

const at = (date: string, draft?: boolean) => ({ date, draft })

describe('scheduling', () => {
  test('today is a UTC calendar day', () => {
    expect(today(new Date('2026-03-07T23:30:00Z'))).toBe('2026-03-07')
    expect(today(new Date('2026-03-08T00:30:00Z'))).toBe('2026-03-08')
  })

  test('a post dated today is live', () => {
    expect(isPublished(at('2026-03-07'), '2026-03-07')).toBe(true)
  })

  test('a past post is live', () => {
    expect(isPublished(at('2019-08-04'), '2026-03-07')).toBe(true)
  })

  test('a future post waits for its day, then publishes', () => {
    expect(isPublished(at('2026-03-08'), '2026-03-07')).toBe(false)
    expect(isPublished(at('2026-03-08'), '2026-03-08')).toBe(true)
  })

  test('a draft never publishes, even in the past', () => {
    expect(isPublished(at('2019-08-04', true), '2026-03-07')).toBe(false)
    expect(isPublished(at('2026-03-07', true), '2026-03-07')).toBe(false)
  })
})
