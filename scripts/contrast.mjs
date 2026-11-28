// Contrast check for text on the glass, in both themes.
//
//   bun run contrast
//
// The panels are translucent over a gradient, so the background under a label
// is not a fixed colour: it depends on where the panel sits over the canvas and
// on the scroll position. No automated axe/Lighthouse run can resolve that, so
// this script does the compositing by hand and checks the worst case — the
// lightest part of each canvas (the white glow at the top right), under the
// panel, under the text token.
//
// Ratios use the WCAG 2.1 formula; 4.5:1 is the floor for body text, 3:1 for
// large text (>=24px, or >=18.66px bold).
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
const block = (re) => {
  const m = css.match(re)
  if (!m) throw new Error(`no palette for ${re}`)
  return Object.fromEntries([...m[1].matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim()]))
}

const light = block(/:root \{([\s\S]*?)\n\}/)
const dark = block(/\[data-theme='dark'\] \{([\s\S]*?)\n\}/)

const hex = (h) => {
  const n = h.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16))
}
/** `rgb(r g b / a)` or `#rrggbb` -> [r, g, b, a]. */
const parse = (v) => {
  if (v.startsWith('#')) return [...hex(v), 1]
  const m = v.match(/rgba?\(([^)]+)\)/)
  if (!m) throw new Error(`cannot parse ${v}`)
  const [rgb, alpha = '1'] = m[1].split('/')
  return [...rgb.trim().split(/\s+/).map(Number), Number(alpha)]
}
const over = (top, bottom) => {
  const a = top[3]
  return [0, 1, 2].map((i) => Math.round(top[i] * a + bottom[i] * (1 - a)))
}
const channel = (c) => {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}
const luminance = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
const ratio = (fg, bg) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x)
  return (a + 0.05) / (b + 0.05)
}

// Worst case canvas: the white radial glow over the page gradient's lightest end.
const CANVAS = {
  light: [246, 249, 255],
  dark: [79, 93, 150],
}

const rows = []
for (const [name, tokens] of Object.entries({ light, dark })) {
  const glass = parse(tokens.glass)
  const panel = over(glass, CANVAS[name])
  for (const token of ['ink', 'ink-2', 'muted', 'faint', 'accent']) {
    const fg = parse(tokens[token])
    rows.push({ theme: name, token, fg: tokens[token], bg: `rgb(${panel.join(' ')})`, ratio: ratio(fg, panel).toFixed(2) })
  }
}

console.table(rows)
const failing = rows.filter((r) => Number(r.ratio) < 4.5)
if (failing.length) {
  console.error(`\n${failing.length} token(s) below 4.5:1 on the worst-case glass:`)
  for (const f of failing) console.error(`  ${f.theme} ${f.token} = ${f.ratio}:1`)
  process.exit(1)
}
console.log('\nall text tokens clear 4.5:1 on the worst-case panel, both themes')
