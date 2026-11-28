/*
  Guards for the accessibility fixes C8 made.

  The one defect axe found on the built site was the wordmark: the link carried
  `aria-label="Aclevo Blog home"` while its visible text is "Aclevo" + "Blog"
  with no space between the spans, so the computed visible text ("AclevoBlog")
  was not part of the accessible name. That is a WCAG 2.5.3 label-in-name
  mismatch and it breaks voice control ("click Aclevo Blog" matches nothing).

  The shell is rendered by React, not by the Worker's static HTML, so the
  assertion that belongs here is on the markup React actually produces — the
  same component the browser runs — rather than on the served document, which
  never contained the nav. The browser-side proof is `bun run audit:a11y`, which
  the gate runs against `vite preview`; these tests keep the fix from being
  undone between gate runs.
*/
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'

import { Logo } from '../src/components/Nav'

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const renderLogo = () => renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(Logo)))
const visibleText = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim()

describe('the wordmark', () => {
  test('takes its accessible name from the text on screen', () => {
    const html = renderLogo()
    expect(html).toContain('href="/"')
    // The old override: an aria-label the visible text was not part of.
    expect(html).not.toContain('aria-label')
    expect(visibleText(html)).toBe('Aclevo Blog')
  })

  test('keeps the two-colour wordmark: "Aclevo" in ink, "Blog" in the accent', () => {
    const html = renderLogo()
    expect(html).toMatch(/<span>Aclevo<\/span> <span class="text-accent">Blog<\/span>/)
  })
})

describe('the audit', () => {
  test('runs axe-core at WCAG 2.x plus the structural landmark rules', () => {
    const script = read('scripts/audit-a11y.mjs')
    expect(script).toContain("axe.run(document")
    expect(script).toContain("'page-has-heading-one'")
    expect(script).toContain("'landmark-one-main'")
    expect(script).toContain("'region'")
    // Both themes and a phone width, not just a desktop light page.
    expect(script).toContain("const widths = [1440, 390]")
    expect(script).toContain("const themes = ['light', 'dark']")
  })

  test('is a gate step, and axe-core stays a devDependency', () => {
    const pkg = JSON.parse(read('package.json'))
    expect(pkg.scripts['audit:a11y']).toBe('node scripts/audit-a11y.mjs')
    expect(read('scripts/verify.mjs')).toContain("step('audit:a11y'")
    // It reads the page, it is not shipped to it: anything in `dependencies`
    // lands in the client bundle and counts against the Sites cap.
    expect(pkg.devDependencies['axe-core']).toBeDefined()
    expect(pkg.dependencies['axe-core']).toBeUndefined()
  })
})
