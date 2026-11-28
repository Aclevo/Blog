/*
  WordPress HTML -> this site's Markdown subset.

  Input is post_content from a WordPress database (Gutenberg block comments,
  classic HTML, or a mix). Output is the body syntax `parse.ts` understands:
  paragraphs, ##/###, lists, quotes, fenced code, ::: figure / tip / info /
  warning / stats. Anything the block model cannot represent (embeds, tables,
  iframes, galleries) becomes a link or a paragraph plus a warning, never a
  silent deletion.

  Image sources are resolved through a callback so the caller decides where the
  file lands and under which PHOTOS key; returning null keeps the original URL
  as a plain link.
*/
import { parse } from 'node-html-parser'
import type { HTMLElement, Node } from 'node-html-parser'

export type ImageResolver = (src: string, alt: string) => { key: string; alt: string } | null

export interface ConvertResult {
  markdown: string
  warnings: string[]
}

const BLOCK_PREFIX = /^(#{1,6}\s|[-*]\s|\d+\.\s|>\s|:::|-$)/

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&apos;': "'",
  '&#8217;': '’',
  '&#8216;': '‘',
  '&#8220;': '“',
  '&#8221;': '”',
  '&#8211;': '–',
  '&#8212;': '—',
  '&#8230;': '…',
  '&nbsp;': ' ',
  '&hellip;': '…',
  '&mdash;': '—',
  '&ndash;': '–',
  '&rsquo;': '’',
  '&lsquo;': '‘',
  '&ldquo;': '“',
  '&rdquo;': '”',
}

export function decodeEntities(input: string): string {
  return input
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&[a-z]+;|&#\d+;/gi, (m) => ENTITIES[m.toLowerCase()] ?? m)
}

/** Inline markup: bold, italic, code and links. */
function inline(node: Node): string {
  if (node.nodeType === 3) return decodeEntities(node.rawText ?? '').replace(/\s+/g, ' ')
  const el = node as HTMLElement
  const tag = (el.rawTagName ?? '').toLowerCase()
  const kids = () => (el.childNodes ?? []).map(inline).join('')
  switch (tag) {
    case 'strong':
    case 'b':
      return wrap('**', kids())
    case 'em':
    case 'i':
      return wrap('*', kids())
    case 'code':
      return wrap('`', kids())
    case 'a': {
      const href = el.getAttribute('href') ?? ''
      const text = kids().trim()
      if (!text) return ''
      /*
        WordPress block anchors (`#<uuid>`) point at block ids this converter
        does not carry, so they would become dead in-page links. The archive
        only uses them for footnote markers whose footnotes were dropped as
        well, so the marker goes with the target.
      */
      if (/^#[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-/i.test(href)) return ''
      return href ? `[${text}](${href})` : text
    }
    case 'br':
      return ' '
    case 'img':
      return '' // handled at block level
    default:
      return kids()
  }
}

const wrap = (marker: string, text: string) => {
  const t = text.trim()
  if (!t) return ''
  return `${marker}${t}${marker}`
}

const text = (el: HTMLElement) => (el.childNodes ?? []).map(inline).join('').replace(/\s+/g, ' ').trim()

/** A paragraph line that would otherwise be read as a block marker. */
const escapeLine = (line: string) => (BLOCK_PREFIX.test(line) ? `\\${line}` : line)

export function htmlToMarkdown(html: string, resolveImage: ImageResolver): ConvertResult {
  const warnings: string[] = []
  const out: string[] = []

  const walk = (node: Node) => {
    if (node.nodeType === 3) {
      const t = decodeEntities(node.rawText ?? '').replace(/\s+/g, ' ').trim()
      if (t) out.push(escapeLine(t))
      return
    }
    if (node.nodeType === 8) return // comment: Gutenberg markers live here
    const el = node as HTMLElement
    const tag = (el.rawTagName ?? '').toLowerCase()

    switch (tag) {
      case 'script':
      case 'style':
      case 'noscript':
        return
      case 'h1':
      case 'h2': {
        const t = text(el)
        if (t) out.push(`## ${t}`)
        return
      }
      case 'h3':
      case 'h4':
      case 'h5':
      case 'h6': {
        const t = text(el)
        if (t) out.push(`### ${t}`)
        return
      }
      case 'p': {
        const t = text(el)
        if (t) out.push(escapeLine(t))
        return
      }
      case 'ul':
      case 'ol': {
        const items = el.querySelectorAll(':scope > li')
        const ordered = tag === 'ol'
        const lines: string[] = []
        items.forEach((li, i) => {
          const t = text(li)
          if (t) lines.push(`${ordered ? `${i + 1}.` : '-'} ${t}`)
        })
        if (lines.length) out.push(lines.join('\n'))
        return
      }
      case 'blockquote': {
        const t = text(el)
        const cite = el.querySelector('cite')?.textContent?.trim()
        if (t) out.push(`> ${t}${cite ? `\n> — ${cite}` : ''}`)
        return
      }
      case 'pre': {
        const code = el.querySelector('code')
        const cls = code?.getAttribute('class') ?? ''
        const lang = /language-([\w-]+)/.exec(cls)?.[1] ?? 'text'
        const body = (code ?? el).textContent.replace(/^\n+|\n+$/g, '')
        if (body.trim()) out.push('```' + lang + '\n' + body + '\n```')
        return
      }
      case 'figure': {
        const img = el.querySelector('img')
        const iframe = el.querySelector('iframe')
        const caption = el.querySelector('figcaption')?.textContent?.replace(/\s+/g, ' ').trim() ?? ''
        const embed = el.querySelector('.wp-block-embed__wrapper')?.textContent?.trim()
        if (img) {
          const src = img.getAttribute('src') ?? ''
          const alt = img.getAttribute('alt') ?? ''
          const resolved = resolveImage(src, alt)
          if (resolved) {
            out.push(
              // No "Image" placeholder: an image without alt text is written
              // empty so `bun run content` rejects it for a real description.
              `::: figure photo:${resolved.key}\n${resolved.alt || caption || ''}\n---\n${caption || resolved.alt || ''}\n:::`,
            )
          } else {
            warnings.push(`image kept as a link (not local): ${src}`)
            out.push(`[Image: ${alt || caption || src}](${src})`)
          }
          return
        }
        const url = iframe?.getAttribute('src') ?? embed ?? ''
        if (url) {
          warnings.push(`embed converted to a link: ${url}`)
          out.push(`[${caption || 'Watch on YouTube'}](${url})`)
          return
        }
        // A paragraph-wrapped figure (e.g. a gallery) — recurse.
        el.childNodes.forEach(walk)
        return
      }
      case 'img': {
        const src = el.getAttribute('src') ?? ''
        const alt = el.getAttribute('alt') ?? ''
        const resolved = resolveImage(src, alt)
        if (resolved) out.push(`::: figure photo:${resolved.key}\n${resolved.alt || ''}\n---\n${resolved.alt || ''}\n:::`)
        else {
          warnings.push(`image kept as a link (not local): ${src}`)
          out.push(`[Image: ${alt || src}](${src})`)
        }
        return
      }
      case 'table':
        warnings.push('table flattened to a paragraph')
        out.push(escapeLine(text(el)))
        return
      case 'iframe': {
        const src = el.getAttribute('src') ?? ''
        warnings.push(`iframe converted to a link: ${src}`)
        if (src) out.push(`[Embedded content](${src})`)
        return
      }
      case 'hr':
        warnings.push('horizontal rule dropped (no block type)')
        return
      case 'br':
        return
      default:
        ;(el.childNodes ?? []).forEach(walk)
    }
  }

  walk(parse(html, { comment: true, blockTextElements: { script: false, style: false, pre: true } }))
  return { markdown: out.join('\n\n').replace(/\n{3,}/g, '\n\n').trim(), warnings }
}
