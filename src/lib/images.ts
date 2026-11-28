/*
  One definition of a cover's responsive sources.

  `Cover` renders them in a `<picture>`: AVIF first, then WebP, then the JPEG
  `<img>` fallback. The Worker's HTML rewrite puts the same AVIF candidates on
  the article's `<link rel="preload" as="image" type="image/avif">`. Sharing the
  code is what keeps the preload from pointing at a different candidate than the
  image the page actually renders (a mismatch would download twice or not at
  all).

  `magick` writes the JPEG fallback plus `<name>-480/-960/-1600` WebP and AVIF
  files into public/images from the originals in media/images
  (scripts/images.mjs).
*/
export const COVER_WIDTHS = [480, 960, 1600] as const

export type CoverFormat = 'avif' | 'webp'

/** `…-480.avif 480w, …-960.avif 960w, …-1600.avif 1600w` for a JPEG path. */
export const srcSetFor = (src: string, format: CoverFormat = 'webp'): string =>
  COVER_WIDTHS.map((w) => `${src.replace(/\.\w+$/, '')}-${w}.${format} ${w}w`).join(', ')

/** The single AVIF file the preload names as its `href`; the srcset wins when supported. */
export const avifFor = (src: string): string => `${src.replace(/\.\w+$/, '')}-960.avif`

/** The `sizes` the article hero declares — the preload must repeat it exactly. */
export const ARTICLE_COVER_SIZES = '(min-width: 896px) 1024px, 92vw'
