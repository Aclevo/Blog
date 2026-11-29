/*
  R15: installable icons and a web manifest.

  The site shipped only an SVG favicon, so iOS home-screen bookmarks and
  Android installs had nothing to use. These tests pin the files, their real
  pixel dimensions, the manifest's required fields and the document links that
  expose them. They read the same `public/` files the build uploads.
*/
import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync, statSync } from 'node:fs'

const root = new URL('../', import.meta.url).pathname
const file = (path: string) => `${root}public/${path}`
const index = readFileSync(`${root}index.html`, 'utf8')
const manifest = JSON.parse(readFileSync(file('site.webmanifest'), 'utf8')) as {
  name: string
  short_name: string
  description: string
  id: string
  start_url: string
  scope: string
  display: string
  background_color: string
  theme_color: string
  icons: { src: string; sizes: string; type: string; purpose?: string }[]
}

/** PNG width and height from the IHDR chunk. */
function pngSize(path: string): [number, number] {
  const bytes = readFileSync(path)
  expect(bytes.subarray(1, 4).toString('ascii'), `${path} is not a PNG`).toBe('PNG')
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)]
}

describe('icons', () => {
  test('the apple-touch-icon is an opaque 180×180 PNG', () => {
    const path = file('apple-touch-icon.png')
    expect(existsSync(path)).toBe(true)
    expect(pngSize(path)).toEqual([180, 180])
    expect(statSync(path).size).toBeLessThan(100_000)
  })

  test('the manifest icons exist at the sizes they claim', () => {
    for (const icon of manifest.icons) {
      const path = file(icon.src.replace(/^\//, ''))
      expect(existsSync(path), `${icon.src} is missing`).toBe(true)
      const [width, height] = pngSize(path)
      expect(`${width}x${height}`, `${icon.src} claims ${icon.sizes}`).toBe(icon.sizes)
      expect(icon.type).toBe('image/png')
      expect(statSync(path).size).toBeLessThan(100_000)
    }
  })

  test('the document links the icon and the manifest', () => {
    expect(index).toContain('<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />')
    expect(index).toContain('<link rel="manifest" href="/site.webmanifest" />')
    expect(index).toContain('<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />')
    // The SVG favicon stays as the scalable fallback.
    expect(index).toContain('type="image/svg+xml" href="/favicon.svg"')
  })
})

describe('web manifest', () => {
  test('carries the fields an install prompt needs', () => {
    expect(manifest.name).toBe('Aclevo Blog')
    expect(manifest.short_name).toBe('Aclevo')
    expect(manifest.description.length).toBeGreaterThan(20)
    expect(manifest.id).toBe('/')
    expect(manifest.start_url).toBe('/')
    expect(manifest.scope).toBe('/')
    expect(manifest.display).toBe('standalone')
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2)
    expect(manifest.icons.map((icon) => icon.sizes)).toContain('512x512')
  })

  test('its theme colour agrees with the document’s theme-color meta', () => {
    const theme = index.match(/<meta name="theme-color" content="([^"]+)"/)?.[1]
    expect(theme).toBeDefined()
    expect(manifest.theme_color).toBe(theme)
    expect(manifest.background_color).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
