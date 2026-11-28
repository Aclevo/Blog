// Turns the original photos in media/images into the files the site ships, in
// public/images: a compressed JPEG fallback plus `<name>-480/-960/-1600` WebP
// and AVIF variants. Cover.tsx offers AVIF first, then WebP, then the JPEG, so
// no browser is left without a picture.
//
// Originals stay in media/ instead of public/ because every file under public/
// is uploaded: the imported photos are quality-95 originals that would eat the
// whole 10 MiB Sites budget on their own.
//
//   bun run images        # needs ImageMagick (`magick`)
//
// Run it again whenever a source photo changes or is added.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'

const src = new URL('../media/images/', import.meta.url).pathname
const out = new URL('../public/images/', import.meta.url).pathname
const WIDTHS = [480, 960, 1600]
/** Fallback JPEG: social cards and browsers with neither AVIF nor WebP. */
const FALLBACK = ['-resize', '1200x>', '-quality', '82', '-strip']
const FORMATS = [
  { ext: 'avif', args: ['-quality', '40'] },
  { ext: 'webp', args: ['-quality', '70', '-define', 'webp:method=6'] },
]

if (!existsSync(src)) {
  console.error(`no image source directory at ${src}`)
  process.exit(1)
}

/** Every JPEG under media/images, including imported subfolders like articles/. */
function sources(current) {
  const found = []
  for (const entry of readdirSync(current, { withFileTypes: true })) {
    const path = join(current, entry.name)
    if (entry.isDirectory()) found.push(...sources(path))
    else if (/\.(jpe?g)$/i.test(entry.name)) found.push(path)
  }
  return found
}

for (const source of sources(src)) {
  const rel = source.slice(src.length) // articles/foo.jpg
  const base = rel.replace(/\.(jpe?g)$/i, '')
  const dest = join(out, rel)
  mkdirSync(dirname(dest), { recursive: true })

  execFileSync('magick', [source, ...FALLBACK, dest])
  console.log(`${dest} fallback`)

  for (const width of WIDTHS) {
    for (const { ext, args } of FORMATS) {
      const variant = join(out, `${base}-${width}.${ext}`)
      execFileSync('magick', [source, '-resize', `${width}x>`, ...args, variant])
      console.log(`${variant} ${width}w ${statSync(variant).size}b`)
    }
  }
}
