/*
  Markdown + frontmatter -> Post. Pure functions, no filesystem: the generator
  (`scripts/build-content.ts`) runs this over content/posts/*.md, and the tests
  run it directly against the same files, so authoring rules are checked by the
  same code that builds the site.

  Frontmatter keys: title, dek, category, section, tags, author, date, draft,
  cover ({ photo | art, alt }), featured, hero, duration. The slug is the
  filename. `alt` is required on covers and figures: an image without usable
  alt text is a content error, not a default. `draft: true` and future dates are filtered by the generator (see
  publish.ts), so they parse here but never reach the site.

  Body syntax:
    ## Heading / ### Subheading
    Paragraph text (inline **bold**, `code`, [links](https://…)).
    - item / 1. item
    > quote, then an optional final line "> — cite"
    ```lang filename   … ```
    ::: tip Title      … :::
    ::: stats          value | label   … :::
    ::: figure photo:studio   alt line (required)   --- caption   ... :::
*/
import {
  CATEGORY_IDS,
  PHOTO_KEYS,
  SECTIONS,
  type Block,
  type CategoryId,
  type Cover,
  type PhotoKey,
  type Post,
  type Section,
} from './schema'

const fail = (slug: string, message: string): never => {
  throw new Error(`content/posts/${slug}.md: ${message}`)
}

const unquote = (value: string): string => {
  const v = value.trim()
  if (v.startsWith('"')) {
    try {
      return JSON.parse(v)
    } catch {
      return v.replace(/^"|"$/g, '')
    }
  }
  return v
}

/** A deliberately small YAML subset: scalars, inline arrays and one nested map. */
export function parseFrontmatter(src: string, slug: string): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  let open: Record<string, unknown> | null = null
  for (const rawLine of src.split('\n')) {
    const line = rawLine.replace(/\s+$/, '')
    if (!line.trim() || line.trim().startsWith('#')) continue
    const nested = /^\s{2,}/.test(line)
    const match = line.trim().match(/^([\w-]+):\s*(.*)$/)
    if (!match) throw new Error(`content/posts/${slug}.md: cannot read frontmatter line "${line}"`)
    const [, key, rawValue] = match
    const value = rawValue.trim()
    if (nested && open) {
      open[key] = coerce(key, value)
      continue
    }
    if (value === '') {
      const child: Record<string, unknown> = {}
      out[key] = child
      open = child
      continue
    }
    open = null
    out[key] = coerce(key, value)
  }
  return out
}

/** Split an inline array on commas that are outside double quotes. */
function splitList(value: string): string[] {
  const parts: string[] = []
  let current = ''
  let quoted = false
  for (const char of value) {
    if (char === '"') quoted = !quoted
    if (char === ',' && !quoted) {
      parts.push(current)
      current = ''
      continue
    }
    current += char
  }
  parts.push(current)
  return parts
}

function coerce(key: string, value: string): unknown {
  if (key === 'tags') {
    return splitList(value.replace(/^\[|\]$/g, ''))
      .map((v) => unquote(v))
      .filter(Boolean)
  }
  if (value === 'true') return true
  if (value === 'false') return false
  if (/^\d+$/.test(value)) return Number(value)
  return unquote(value)
}

/*
  Alt text is required. It used to default to '', which let an image a screen
  reader cannot describe ship through a parser that rejects everything else
  malformed; a missing, blank, placeholder or filename-looking value is now a
  content error naming the file. Every block that renders an <img> goes through
  this one rule.
*/
const ALT_PLACEHOLDER = /^(image|photo|picture|figure|screenshot|img|alt|thumbnail)$/i
const ALT_PATH = /^(https?:\/\/|\S+\.(jpe?g|png|gif|webp|avif)$)/i

export function requireAlt(value: unknown, slug: string, where: string): string {
  const alt = typeof value === 'string' ? value.trim() : ''
  if (!alt) fail(slug, `${where} needs alt text: a short description of what the image shows`)
  if (alt.length < 4 || ALT_PLACEHOLDER.test(alt) || ALT_PATH.test(alt)) {
    fail(slug, `${where} alt "${alt}" is not a description: write what the image shows, in a few words`)
  }
  return alt
}

export function parseCover(raw: unknown, slug: string): Cover {
  if (!raw || typeof raw !== 'object') fail(slug, 'frontmatter needs a cover')
  const cover = raw as Record<string, unknown>
  const alt = requireAlt(cover.alt, slug, 'cover')
  if (cover.photo != null) {
    const photo = String(cover.photo)
    if (!PHOTO_KEYS.includes(photo as PhotoKey)) fail(slug, `unknown photo "${photo}" (add it to PHOTOS)`)
    return { photo: photo as PhotoKey, alt }
  }
  if (cover.art != null) {
    const art = Number(cover.art)
    if (!Number.isFinite(art) || art < 1) fail(slug, `cover art must be a positive number, got "${cover.art}"`)
    return { art, alt }
  }
  return fail(slug, 'cover needs either photo: <key> or art: <n>')
}

export function parsePost(slug: string, source: string): Post {
  // Files written on Windows must parse the same as LF ones.
  const raw = source.replace(/\r\n/g, '\n')
  if (!raw.startsWith('---\n')) fail(slug, 'must start with a frontmatter block (---)')
  const end = raw.indexOf('\n---\n', 3)
  if (end === -1) fail(slug, 'frontmatter block is never closed with ---')
  const fm = parseFrontmatter(raw.slice(4, end), slug)
  const body = parseBody(raw.slice(end + 5), slug)

  const str = (key: string): string => {
    const value = fm[key]
    return typeof value === 'string' ? value.trim() : ''
  }

  const title = str('title')
  if (!title) fail(slug, 'frontmatter needs a title')
  const category = str('category') as CategoryId
  if (!CATEGORY_IDS.includes(category)) fail(slug, `category "${category}" is not one of ${CATEGORY_IDS.join(', ')}`)
  const section = (str('section') || 'blog') as Section
  if (!SECTIONS.includes(section)) fail(slug, `section "${section}" is not one of ${SECTIONS.join(', ')}`)
  const date = str('date')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(slug, `date must be YYYY-MM-DD, got "${date}"`)
  const author = str('author')
  if (!author) fail(slug, 'frontmatter needs an author id')
  if (!body.length) fail(slug, 'body is empty')

  const tags = Array.isArray(fm.tags) ? (fm.tags as string[]) : []
  const post: Post = {
    slug,
    title,
    dek: str('dek'),
    category,
    section,
    tags,
    author,
    date,
    cover: parseCover(fm.cover, slug),
    body,
  }
  if (fm.draft === true) post.draft = true
  if (fm.featured != null) post.featured = Number(fm.featured)
  if (fm.hero === true) post.hero = true
  if (str('duration')) post.duration = str('duration')
  return post
}

const QUOTE_CITE = /^—\s+(.*)$/

export function parseBody(src: string, slug = 'post'): Block[] {
  const lines = src.replace(/\r\n/g, '\n').split('\n')
  const blocks: Block[] = []
  let paragraph: string[] = []
  const flush = () => {
    if (paragraph.length) blocks.push({ type: 'p', text: paragraph.join(' ') })
    paragraph = []
  }

  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      flush()
      i++
      continue
    }

    const fence = line.match(/^(`{3,}|~{3,})\s*(.*)$/)
    if (fence) {
      flush()
      const char = fence[1][0]
      const length = fence[1].length
      i++
      const code: string[] = []
      let closed = false
      while (i < lines.length) {
        const marker = lines[i].trim()
        // A closing fence is the same character and at least as long as the opener.
        if (marker.length >= length && marker === char.repeat(marker.length)) {
          closed = true
          break
        }
        code.push(lines[i])
        i++
      }
      if (!closed) return fail(slug, `code fence opened with ${fence[1]} is never closed`)
      i++ // closing fence
      const info = fence[2].trim().split(/\s+/).filter(Boolean)
      const block: Block = { type: 'code', lang: info[0] || 'text', code: code.join('\n') }
      if (info[1]) block.filename = info[1]
      blocks.push(block)
      continue
    }

    // A backslash escapes a line that would otherwise read as a block (used by
    // the WordPress importer for paragraphs that start with `-`, `#`, `>`…).
    if (line.startsWith('\\')) {
      paragraph.push(line.slice(1).trim())
      i++
      continue
    }

    if (line.startsWith('## ')) {
      flush()
      blocks.push({ type: 'h2', text: line.slice(3).trim() })
      i++
      continue
    }
    if (line.startsWith('### ')) {
      flush()
      blocks.push({ type: 'h3', text: line.slice(4).trim() })
      i++
      continue
    }

    if (line.startsWith(':::')) {
      flush()
      const open = line.slice(3).trim()
      const [kind, ...rest] = open.split(/\s+/)
      const inner: string[] = []
      i++
      while (i < lines.length && lines[i].trim() !== ':::') {
        inner.push(lines[i])
        i++
      }
      i++ // closing :::
      if (kind === 'stats') {
        blocks.push({
          type: 'stat',
          items: inner
            .filter((l) => l.trim())
            .map((l) => {
              const [value, ...label] = l.split('|')
              return { value: value.trim(), label: label.join('|').trim() }
            }),
        })
        continue
      }
      if (kind === 'figure') {
        const source = rest.join(' ').trim()
        const split = inner.findIndex((l) => l.trim() === '---')
        // The first inner line is the alt text; a figure that opens with the
        // caption divider has no alt line at all, and must not treat "---" as one.
        const alt = requireAlt(split === 0 ? '' : inner[0], slug, 'a figure')
        const caption = split === -1 ? '' : inner.slice(split + 1).join(' ').trim()
        let cover: Cover
        if (source.startsWith('photo:')) {
          const photo = source.slice(6).trim()
          if (!PHOTO_KEYS.includes(photo as PhotoKey)) fail(slug, `unknown photo "${photo}" in a figure`)
          cover = { photo: photo as PhotoKey, alt }
        } else if (source.startsWith('art:')) {
          const rawArt = source.slice(4).trim()
          const art = Number(rawArt)
          if (!Number.isFinite(art) || art < 1) {
            return fail(slug, `figure art must be a positive number, got "${rawArt}"`)
          }
          cover = { art, alt }
        } else {
          return fail(slug, `figure needs a photo:<key> or art:<n> source, got "${source}"`)
        }
        const block: Block = { type: 'image', cover }
        if (caption) block.caption = caption
        blocks.push(block)
        continue
      }
      if (kind === 'info' || kind === 'tip' || kind === 'warning') {
        blocks.push({ type: 'callout', tone: kind, title: rest.join(' ').trim(), text: inner.join(' ').trim() })
        continue
      }
      return fail(slug, `unknown directive "::: ${kind}"`)
    }

    if (line.startsWith('> ')) {
      flush()
      const quote: string[] = []
      while (i < lines.length && lines[i].startsWith('> ')) {
        quote.push(lines[i].slice(2))
        i++
      }
      const last = quote[quote.length - 1] ?? ''
      const cite = last.match(QUOTE_CITE)
      if (cite) quote.pop()
      const block: Block = { type: 'quote', text: quote.join(' ').trim() }
      if (cite) block.cite = cite[1].trim()
      blocks.push(block)
      continue
    }

    const bullet = line.match(/^[-*] (.*)$/)
    const numbered = line.match(/^\d+\. (.*)$/)
    if (bullet || numbered) {
      flush()
      const ordered = Boolean(numbered)
      const items: string[] = []
      while (i < lines.length) {
        const m = ordered ? lines[i].match(/^\d+\. (.*)$/) : lines[i].match(/^[-*] (.*)$/)
        if (!m) break
        items.push(m[1].trim())
        i++
      }
      blocks.push({ type: 'list', items, ordered })
      continue
    }

    paragraph.push(line.trim())
    i++
  }
  flush()
  return blocks
}
