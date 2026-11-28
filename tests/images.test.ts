/*
  The image ladder B7 ships: every photo has a JPEG fallback plus AVIF and WebP
  at all three widths, AVIF is genuinely the smaller choice, and the originals
  stay out of the uploaded tree.

  These read public/images from disk (the files `bun run images` writes), so a
  pipeline change that stops emitting a variant, or a photo added without
  regenerating, fails here before it can ship a broken srcset.
*/
import { describe, expect, test } from 'bun:test'
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

import { PHOTOS } from '../src/data'
import { COVER_WIDTHS, avifFor, srcSetFor } from '../src/lib/images'

const shipped = new URL('../public/', import.meta.url).pathname
const originals = new URL('../media/images/', import.meta.url).pathname
const path = (src: string) => join(shipped, src)
const variant = (src: string, width: number, ext: string) => src.replace(/\.\w+$/, `-${width}.${ext}`)
const size = (src: string) => statSync(path(src)).size

const photos = Object.values(PHOTOS)

/** Every file under public/, for the budget check. */
function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const child = join(dir, entry.name)
    return entry.isDirectory() ? walk(child) : [child]
  })
}

describe('image ladder', () => {
  test('every photo ships its JPEG fallback and both ladders at every width', () => {
    expect(photos.length).toBeGreaterThan(10)
    for (const src of photos) {
      expect(existsSync(path(src)), `${src} fallback missing`).toBe(true)
      for (const width of COVER_WIDTHS) {
        for (const ext of ['avif', 'webp']) {
          const file = path(variant(src, width, ext))
          expect(existsSync(file), `${file} missing`).toBe(true)
          expect(statSync(file).size, `${file} is empty`).toBeGreaterThan(500)
        }
      }
    }
  })

  test('AVIF is smaller than WebP at the same width', () => {
    for (const src of photos) {
      expect(size(variant(src, 1600, 'avif')), src).toBeLessThan(size(variant(src, 1600, 'webp')))
    }
  })

  test('the srcset and preload helpers name the generated files', () => {
    expect(srcSetFor('/images/office.jpg', 'avif')).toBe(
      '/images/office-480.avif 480w, /images/office-960.avif 960w, /images/office-1600.avif 1600w',
    )
    expect(srcSetFor('/images/office.jpg')).toContain('/images/office-960.webp 960w')
    expect(avifFor('https://example.test/images/office.jpg')).toBe('https://example.test/images/office-960.avif')
  })

  test('originals stay out of public/ and the shipped set fits the upload budget', () => {
    // The quality-95 imports live in media/, which the deploy never uploads.
    expect(existsSync(originals)).toBe(true)
    expect(walk(shipped).some((file) => file.includes(`${join('/', 'media')}/`))).toBe(false)

    const bytes = walk(shipped).reduce((sum, file) => sum + statSync(file).size, 0)
    // Sites rejects uploads over 10 MiB; leave room for pages and the bundle.
    expect(bytes).toBeLessThan(9.6 * 1024 * 1024)
    // The fallback JPEGs are re-encodes of those originals, so they are smaller.
    const fallbacks = photos.reduce((sum, src) => sum + size(src), 0)
    const sources = photos.reduce((sum, src) => sum + statSync(join(originals, src.replace(/^\/images\//, ''))).size, 0)
    expect(fallbacks).toBeLessThan(sources)
  })
})
