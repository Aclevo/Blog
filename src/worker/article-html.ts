/*
  The article body as static HTML, for the Worker's rewrite of an article URL.

  Posts are rendered by React, so the HTML a client gets before the bundle runs
  used to be the share-card <head> plus an empty `<div id="root">`: a crawler
  that does not execute JavaScript, a text browser or a reader with JS off saw
  the title and nothing else. This module turns the same `Post` the app renders
  into semantic HTML — title, byline, date, then every block — and the Worker
  puts it inside `#root`. `createRoot()` clears that container on first render,
  so the hydrated page replaces it rather than duplicating it.

  Everything lands in the archive's body text, links and alt text, so it is
  escaped here: the HTML is injected as raw markup and a post is untrusted
  input, even when the writer is us. The small <style> block is scoped to
  `[data-ssr="article"]` and uses the theme's CSS variables, so the no-JS page
  keeps the site's palette in light and dark instead of inheriting Tailwind's
  zeroed margins.
*/
import { archiveNote } from '../content/archive'
import type { Block, Post } from '../content/schema'
import { authorById, categoryLabel, PHOTOS, slugify } from '../data'
import { ARTICLE_COVER_SIZES, srcSetFor } from '../lib/images'
import { longDate } from '../lib/format'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')

/* The same four inline forms `Blocks.Inline` renders: **bold**, *italic*, `code`, [text](href). */
const INLINE = /\*\*(.+?)\*\*|`(.+?)`|\[(.+?)\]\((.+?)\)|\*([^*\n]+?)\*/g

function inline(text: string): string {
  let out = ''
  let last = 0
  let m: RegExpExecArray | null
  INLINE.lastIndex = 0
  while ((m = INLINE.exec(text))) {
    out += esc(text.slice(last, m.index))
    if (m[1]) out += `<strong>${esc(m[1])}</strong>`
    else if (m[2]) out += `<code>${esc(m[2])}</code>`
    else if (m[3]) out += `<a href="${esc(m[4])}" rel="noreferrer">${esc(m[3])}</a>`
    else out += `<em>${esc(m[5])}</em>`
    last = INLINE.lastIndex
  }
  return out + esc(text.slice(last))
}

const STYLE = `<style>
[data-ssr="article"]{max-width:720px;margin:0 auto;padding:32px 20px 72px;font-family:var(--font-sans);font-size:18px;line-height:1.65;color:var(--prose)}
[data-ssr="article"] h1{font-size:clamp(1.9rem,4vw,2.5rem);line-height:1.12;letter-spacing:-0.02em;color:var(--ink);margin:0 0 12px}
[data-ssr="article"] h2{font-size:1.6rem;line-height:1.2;color:var(--ink);margin:40px 0 12px}
[data-ssr="article"] h3{font-size:1.25rem;line-height:1.3;color:var(--ink);margin:28px 0 10px}
[data-ssr="article"] p{margin:0 0 18px}
[data-ssr="article"] a{color:var(--accent)}
[data-ssr="article"] ul,[data-ssr="article"] ol{margin:0 0 18px;padding-left:24px}
[data-ssr="article"] li{margin:0 0 8px}
[data-ssr="article"] blockquote{margin:0;padding-left:20px;border-left:3px solid var(--line-strong);font-size:1.15em;color:var(--ink)}
[data-ssr="article"] figure{margin:28px 0}
[data-ssr="article"] img{max-width:100%;height:auto;border-radius:12px}
[data-ssr="article"] figcaption{font-size:.85em;color:var(--muted);margin-top:8px}
[data-ssr="article"] pre{background:var(--code);color:#e6e8ee;padding:16px;border-radius:12px;overflow-x:auto;font-size:.82em}
[data-ssr="article"] code{font-family:var(--font-mono,monospace)}
[data-ssr="article"] aside{border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin:28px 0}
[data-ssr="article"] aside p:last-child{margin:0}
[data-ssr="article"] dl{display:flex;flex-wrap:wrap;gap:16px;margin:28px 0}
[data-ssr="article"] dl div{border:1px solid var(--line);border-radius:12px;padding:12px 16px}
[data-ssr="article"] dt{font-size:1.5em;font-weight:800;color:var(--accent);line-height:1.1}
[data-ssr="article"] dd{margin:2px 0 0;font-size:.85em;color:var(--muted)}
[data-ssr="article"] .dek{font-size:1.15em;color:var(--muted);margin-bottom:20px}
[data-ssr="article"] .byline{font-size:.9em;color:var(--muted)}
[data-ssr="article"] .archive{display:inline-block;margin:0 0 4px;padding:6px 12px;border:1px solid var(--line);border-radius:999px;font-size:.85em;color:var(--muted)}
</style>`

/** One block, as the HTML the article should carry without JavaScript. */
function block(b: Block): string {
  switch (b.type) {
    case 'p':
      return `<p>${inline(b.text)}</p>`
    case 'h2':
      // Same id as the client renderer, so `#anchor` links resolve either way.
      return `<h2 id="${esc(slugify(b.text))}">${esc(b.text)}</h2>`
    case 'h3':
      return `<h3 id="${esc(slugify(b.text))}">${esc(b.text)}</h3>`
    case 'quote':
      return `<figure><blockquote><p>${inline(b.text)}</p></blockquote>${b.cite ? `<figcaption>— ${esc(b.cite)}</figcaption>` : ''}</figure>`
    case 'list': {
      const tag = b.ordered ? 'ol' : 'ul'
      return `<${tag}>${b.items.map((item) => `<li>${inline(item)}</li>`).join('')}</${tag}>`
    }
    case 'code':
      return `<figure><figcaption>${esc(b.filename ?? b.lang)}</figcaption><pre><code>${esc(b.code)}</code></pre></figure>`
    case 'callout':
      return `<aside role="note"><p><strong>${esc(b.title)}</strong></p><p>${inline(b.text)}</p></aside>`
    case 'image': {
      // Generated art has no file to point at; the hydrated page draws it.
      if (!('photo' in b.cover)) return ''
      const src = PHOTOS[b.cover.photo]
      return `<figure><img src="${esc(src)}" srcset="${esc(srcSetFor(src))}" sizes="${esc(ARTICLE_COVER_SIZES)}" alt="${esc(b.cover.alt)}" loading="lazy" decoding="async" />${b.caption ? `<figcaption>${inline(b.caption)}</figcaption>` : ''}</figure>`
    }
    case 'stat':
      return `<dl>${b.items.map((s) => `<div><dt>${esc(s.value)}</dt><dd>${esc(s.label)}</dd></div>`).join('')}</dl>`
  }
}

/** The whole article for a post: header (title, dek, byline, date) plus body blocks. */
export function articleBodyHtml(post: Post): string {
  const author = authorById(post.author)
  const byline = [
    author ? `<a href="/authors/${esc(author.id)}">${esc(author.name)}</a>` : '',
    `<time datetime="${esc(post.date)}">${esc(longDate(post.date))}</time>`,
    `<a href="/topics/${esc(post.category)}">${esc(categoryLabel(post.category))}</a>`,
  ]
    .filter(Boolean)
    .join(' · ')

  const note = archiveNote(post)

  return `<article data-ssr="article">${STYLE}<header><h1>${esc(post.title)}</h1>${
    post.dek ? `<p class="dek">${esc(post.dek)}</p>` : ''
  }${note ? `<p class="archive">${esc(note)}</p>` : ''}<p class="byline">${byline}</p></header>${post.body.map(block).join('')}</article>`
}
