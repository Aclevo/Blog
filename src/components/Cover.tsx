import { useId } from 'react'

import { PHOTOS, type Cover as CoverData } from '../data'
import { cx } from '../lib/cx'
import { srcSetFor } from '../lib/images'

/*
  A post cover. Photos come from PHOTOS in data.ts; `{ art: n }` renders one of
  the generated compositions below, so a post never needs an image file.
  The parent decides the aspect ratio; the image fills it and zooms when a
  surrounding `.group` is hovered.
*/
export function Cover({
  cover,
  className,
  rounded = 'rounded-media',
  eager,
  sizes = '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 92vw',
}: {
  cover: CoverData
  className?: string
  rounded?: string
  eager?: boolean
  /** Pass the rendered width so the browser picks the smallest variant. */
  sizes?: string
}) {
  return (
    <div className={cx('relative isolate overflow-hidden bg-surface', rounded, className)}>
      {'photo' in cover ? (
        <picture>
          <source type="image/avif" srcSet={srcSetFor(PHOTOS[cover.photo], 'avif')} sizes={sizes} />
          <source type="image/webp" srcSet={srcSetFor(PHOTOS[cover.photo])} sizes={sizes} />
          <img
            src={PHOTOS[cover.photo]}
            alt={cover.alt}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            className="zoom-media absolute inset-0 size-full object-cover"
          />
        </picture>
      ) : (
        <Art n={cover.art} label={cover.alt} />
      )}
    </div>
  )
}

const PALETTES = [
  ['#5b4bff', '#8fb4ff', '#eaf1ff', '#241a7a'],
  ['#38bdf8', '#93c5fd', '#eaf6ff', '#0b3b6f'],
  ['#7c5cff', '#c4b5fd', '#f3efff', '#2b1466'],
  ['#2563eb', '#7dd3fc', '#e0f2fe', '#0a2f6b'],
  ['#6366f1', '#a5b4fc', '#eef2ff', '#231a6b'],
]

function Art({ n, label }: { n: number; label: string }) {
  const id = useId().replace(/:/g, '')
  const [a, b, c, d] = PALETTES[(n - 1 + PALETTES.length) % PALETTES.length]
  const kind = (n - 1) % 4
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} className="zoom-media absolute inset-0 size-full">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
        <radialGradient id={`${id}r`} cx="0.7" cy="0.3" r="0.7">
          <stop offset="0" stopColor={a} stopOpacity="0.9" />
          <stop offset="1" stopColor={a} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id}g)`} />
      <rect width="400" height="300" fill={`url(#${id}r)`} />
      {kind === 0 &&
        Array.from({ length: 6 }).map((_, row) =>
          Array.from({ length: 8 }).map((_, col) => (
            <rect
              key={`${row}-${col}`}
              x={24 + col * 46}
              y={24 + row * 44}
              width="36"
              height="34"
              rx="8"
              fill={(row + col) % 5 === 0 ? a : (row * col) % 3 === 0 ? d : '#fff'}
              opacity={(row + col) % 5 === 0 ? 0.95 : (row * col) % 3 === 0 ? 0.18 : 0.55}
            />
          )),
        )}
      {kind === 1 && (
        <g fill="none" strokeLinecap="round">
          <path d="M-20 230 C 80 120, 160 260, 240 150 S 380 60, 430 110" stroke={d} strokeOpacity="0.35" strokeWidth="2" strokeDasharray="4 8" />
          <path d="M-20 200 C 90 90, 170 230, 250 120 S 370 40, 430 70" stroke="#fff" strokeWidth="10" />
          {[60, 150, 250, 340].map((x, i) => (
            <circle key={x} cx={x} cy={[150, 165, 118, 64][i]} r="11" fill={i === 2 ? a : '#fff'} stroke={a} strokeWidth="4" />
          ))}
        </g>
      )}
      {kind === 2 &&
        Array.from({ length: 9 }).map((_, i) => (
          <path
            key={i}
            d={`M-20 ${70 + i * 22} C 90 ${20 + i * 26}, 220 ${150 + i * 14}, 420 ${40 + i * 24}`}
            fill="none"
            stroke={i % 3 === 0 ? a : '#fff'}
            strokeOpacity={i % 3 === 0 ? 0.9 : 0.55}
            strokeWidth={i % 3 === 0 ? 6 : 2.5}
          />
        ))}
      {kind === 3 && (
        <g>
          <line x1="40" y1="250" x2="360" y2="250" stroke={d} strokeOpacity="0.25" strokeWidth="2" />
          {[90, 130, 110, 170, 150, 210, 190].map((h, i) => (
            <rect key={i} x={52 + i * 44} y={250 - h} width="28" height={h} rx="6" fill={i === 5 ? a : '#fff'} opacity={i === 5 ? 1 : 0.7} />
          ))}
          <path d="M66 150 L110 118 L154 136 L198 84 L242 100 L286 40 L330 58" fill="none" stroke={d} strokeWidth="3" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  )
}
