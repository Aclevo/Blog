/*
  Every image the site can render must exist on disk with its responsive
  variants.

  `Cover` derives `<name>-480/-960/-1600.webp` from the JPEG path by itself, so
  a photo added to PHOTOS without running `bun run images` silently ships a
  cover whose srcset 404s. Imported WordPress media lands in the same registry,
  which makes this the guard for that path too.
*/
import { describe, expect, test } from 'bun:test'
import { existsSync, statSync } from 'node:fs'

import { PHOTOS } from '../src/data'

const publicDir = new URL('../public/', import.meta.url)
const WIDTHS = [480, 960, 1600]

const file = (path: string) => new URL(path.replace(/^\//, ''), publicDir)

describe('photos', () => {
  for (const [key, src] of Object.entries(PHOTOS)) {
    test(`${key} has a source file and every responsive variant`, () => {
      expect(existsSync(file(src)), `${key}: ${src} is missing`).toBe(true)
      expect(statSync(file(src)).size, `${key}: ${src} is empty`).toBeGreaterThan(0)

      const base = src.replace(/^\//, '').replace(/\.\w+$/, '')
      for (const width of WIDTHS) {
        const variant = `${base}-${width}.webp`
        expect(existsSync(file(variant)), `${variant} is missing — run \`bun run images\``).toBe(true)
        expect(statSync(file(variant)).size, `${variant} is empty`).toBeGreaterThan(0)
      }
    })
  }
})
