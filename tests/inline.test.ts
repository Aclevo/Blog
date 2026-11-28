import { describe, expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { Inline } from '../src/components/Blocks'

const render = (text: string) => renderToStaticMarkup(createElement(Inline, { text }))

describe('inline markdown', () => {
  test('the React renderer handles bold, italic, code and links', () => {
    const html = render('*italic* **bold** `code` [link](https://example.com)')
    expect(html).toContain('<em>italic</em>')
    expect(html).toContain('<strong>bold</strong>')
    expect(html).toContain('<code>code</code>')
    expect(html).toContain('<a href="https://example.com" target="_blank" rel="noreferrer">link</a>')
    expect(html).not.toContain('*italic*')
  })

  test('bold wins over italic at the same marker', () => {
    expect(render('**static** website')).toBe('<strong>static</strong> website')
  })
})
