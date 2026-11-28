/*
  Direct tests for the Markdown parser.

  The 14 real posts exercise the happy path only, so these pin the edges that a
  hand-written parser gets wrong: fence lengths, an unclosed fence, a `---` line
  inside a figure, a pipe inside a stat label, CRLF input, quoted commas in the
  tag list, and a non-numeric figure art id.
*/
import { describe, expect, test } from 'bun:test'

import { parseBody, parsePost } from '../src/content/parse'

const frontmatter = (extra = '') => `---
title: Test post
dek: A test.
category: games
section: blog
tags: [Design, "Research, ops"]
author: theoceanbreeze
date: 2026-01-01
cover:
  art: 1
  alt: Abstract art
${extra}---
The body.

## A heading

- one
- two
`

describe('code fences', () => {
  test('a longer opening fence is not closed by a shorter line of backticks', () => {
    const blocks = parseBody('````md\n```\ninner\n````\n', 'test')
    expect(blocks).toEqual([{ type: 'code', lang: 'md', code: '```\ninner' }])
  })

  test('a shorter line of backticks inside a fence stays in the code', () => {
    const blocks = parseBody('```ts\nconst a = 1\n``\nconst b = 2\n```\n', 'test')
    expect(blocks).toEqual([{ type: 'code', lang: 'ts', code: 'const a = 1\n``\nconst b = 2' }])
  })

  test('a longer closing fence closes it', () => {
    expect(parseBody('```ts\nx\n`````\n', 'test')).toEqual([{ type: 'code', lang: 'ts', code: 'x' }])
  })

  test('an unclosed fence is an error rather than a silent block', () => {
    expect(() => parseBody('```ts\nconst a = 1\n', 'test')).toThrow('code fence opened with ``` is never closed')
  })
})

describe('directives', () => {
  test('the first --- line splits the alt text from the caption', () => {
    const blocks = parseBody('::: figure photo:office\nWhat it shows\n---\nThe caption\n:::\n', 'test')
    expect(blocks).toEqual([
      { type: 'image', cover: { photo: 'office', alt: 'What it shows' }, caption: 'The caption' },
    ])
  })

  test('a later --- line stays in the caption instead of splitting again', () => {
    const blocks = parseBody('::: figure art:2\nAlt text\n---\nFirst\n---\nSecond\n:::\n', 'test')
    expect(blocks).toEqual([{ type: 'image', cover: { art: 2, alt: 'Alt text' }, caption: 'First --- Second' }])
  })

  test('a non-numeric figure art id is rejected like parseCover rejects it', () => {
    expect(() => parseBody('::: figure art:not-a-number\nAlt text\n:::\n', 'test')).toThrow(
      'figure art must be a positive number, got "not-a-number"',
    )
    expect(() => parseBody('::: figure art:0\nAlt text\n:::\n', 'test')).toThrow(
      'figure art must be a positive number, got "0"',
    )
  })

  test('a pipe inside a stat label is kept in the label', () => {
    const blocks = parseBody('::: stats\n64% | AI use | weekly\n3.1x | more drafts\n:::\n', 'test')
    expect(blocks).toEqual([
      {
        type: 'stat',
        items: [
          { value: '64%', label: 'AI use | weekly' },
          { value: '3.1x', label: 'more drafts' },
        ],
      },
    ])
  })
})

describe('frontmatter', () => {
  test('a quoted comma stays inside its tag', () => {
    expect(parsePost('test', frontmatter()).tags).toEqual(['Design', 'Research, ops'])
  })
})

describe('line endings', () => {
  test('a CRLF document parses identically to the same document with LF', () => {
    const lf = frontmatter()
    const crlf = lf.replace(/\n/g, '\r\n')
    const fromLf = parsePost('test', lf)
    const fromCrlf = parsePost('test', crlf)
    expect(fromCrlf).toEqual(fromLf)
    expect(fromCrlf.body.length).toBeGreaterThan(0)
    expect(fromCrlf.tags).toEqual(['Design', 'Research, ops'])
  })
})
