/*
  WordPress (extracted from a disk image) -> content/posts/*.md

  Reads the tab-separated, base64-encoded export produced from the archive's
  MariaDB datadir (`restore/out/*.tsv`), converts each published post to the
  site's Markdown, copies its images into media/images/articles, and writes
  src/content/media.generated.ts plus an import report.

    bun scripts/import-wordpress.ts            # import
    bun scripts/import-wordpress.ts --dry-run  # report only, writes nothing

  The nine placeholder blog posts are removed; the resource and podcast posts
  are left alone because /resources and /podcasts link to them.
*/
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'

import { htmlToMarkdown, decodeEntities } from './wp-html'

const ROOT = new URL('../', import.meta.url).pathname
/*
  The extracted archive lives outside the project on purpose: it contains a
  whole WordPress tree (including plugin test files), and leaving it in the
  repo makes `bun test` and typecheck pick it up. Point WP_RESTORE at it.
*/
const RESTORE = process.env.WP_RESTORE ?? '/tmp/wp-restore'
const OUT = join(RESTORE, 'out')
const UPLOADS = join(RESTORE, 'wp/var/www/wordpress/wp-content/uploads')
const POSTS_DIR = join(ROOT, 'content/posts')
const IMAGES_DIR = join(ROOT, 'media/images/articles')
const MEDIA_FILE = join(ROOT, 'src/content/media.generated.ts')
const REPORT = join(RESTORE, 'import-report.md')
const DRY = process.argv.includes('--dry-run')

/**
  The site's own posts. Everything else in content/posts came from the archive,
  so the importer owns it: it replaces those files on every run and leaves
  these five alone (`RESOURCES`, `SHOWS` and /podcasts link to them).
*/
const SITE_POSTS = [
  'campaign-launch-checklist',
  'cold-email-templates',
  'prompt-library-for-marketers',
  'loop-podcast-human-touch',
  'support-is-the-new-marketing',
]

const dec = (s: string | undefined) => (s ? Buffer.from(s, 'base64').toString('utf8') : '')
const rows = (file: string) =>
  readFileSync(join(OUT, file), 'utf8').trim().split('\n').map((line) => line.split('\t'))

// Columns: ID, post_type, post_status, post_date, post_modified, post_author, title, slug, excerpt, content.
const posts = rows('posts.tsv').map(([id, type, status, date, _modified, author, title, slug, excerpt, content]) => ({
  id,
  type,
  status,
  date,
  author,
  title: decodeEntities(dec(title)),
  slug: dec(slug),
  excerpt: dec(excerpt),
  content: dec(content),
}))
const attachments = rows('attachments.tsv').map(([id, mime, parent, title, slug, caption, desc]) => ({
  id,
  mime,
  parent,
  title: decodeEntities(dec(title)),
  caption: dec(caption),
  desc: dec(desc),
}))
const meta = rows('meta.tsv').map(([post, key, value]) => ({ post, key: dec(key), value: dec(value) }))
const terms = rows('terms.tsv').map(([object, taxonomy, name, slug]) => ({ object, taxonomy: dec(taxonomy), name: decodeEntities(dec(name)) }))
const users = rows('users.tsv').map(([id, login, name]) => ({ id, login: dec(login), name: decodeEntities(dec(name)) }))

const thumbnail = new Map<string, string>()
const attachedFile = new Map<string, string>()
const imageAlt = new Map<string, string>()
for (const m of meta) {
  if (m.key === '_thumbnail_id') thumbnail.set(m.post, m.value)
  if (m.key === '_wp_attached_file') attachedFile.set(m.post, m.value)
  if (m.key === '_wp_attachment_image_alt') imageAlt.set(m.post, m.value)
}

const tagsByPost = new Map<string, string[]>()
for (const t of terms) {
  if (t.taxonomy !== 'post_tag') continue
  const list = tagsByPost.get(t.object) ?? []
  list.push(t.name)
  tagsByPost.set(t.object, list)
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60)

/*
  The archive only uses "Uncategorized" (23 posts) or nothing, so the category
  is inferred from the title and tags. The five ids are the site's; a real
  archive/blog mismatch is called out in the report.
*/
function categoryFor(title: string, tags: string[]): string {
  const hay = `${title} ${tags.join(' ')}`
  // Order matters: the specific tokens (office, linux, lateralgm) must win
  // before the broad ones (game, review). "Review" alone never decides a topic:
  // a game review is Games, a software review is Software.
  const rules: [string, RegExp][] = [
    ['kitchen', /\b(slushie|milkshake|recipe|ice cream|vegan|dairy)\b/i],
    ['privacy', /\b(vpn|anonymous|privacy|surveillance|facebook|discord|polic(y|ies)|tracking)\b/i],
    ['software', /\b(office|linux|arch|cloudready|neverware|gpl|licen[cs]e|open source|lateralgm|suite)\b/i],
    ['games', /\b(game|games|trailer|minecraft|gameplay|gamemaker|kart|smash|maplestory|final fantasy|landy|baylandia)\b/i],
    ['company', /\b(aclevo|cobweb|merger|update|youtube|blog|2019|2021|community|livestreams?)\b/i],
  ]
  for (const [id, re] of rules) if (re.test(hay)) return id
  return 'company'
}

/** Copy one image to media/images/articles as a sane JPEG; returns its PHOTOS key. */
const media: Record<string, string> = {}
function importImage(file: string, key: string): string | null {
  const source = join(UPLOADS, file)
  if (!existsSync(source)) return null
  if (DRY) return key
  mkdirSync(IMAGES_DIR, { recursive: true })
  const dest = join(IMAGES_DIR, `${key}.jpg`)
  if (!existsSync(dest)) {
    execFileSync('magick', [source, '-auto-orient', '-resize', '1600x>', '-strip', '-quality', '82', dest])
  }
  media[key] = `/images/articles/${key}.jpg`
  return key
}

/*
  Remote images referenced by URL. The Unsplash photo was downloaded once from
  `?w=1600&q=80&fm=jpg` into media/images/articles; keeping the mapping here
  means a re-import keeps it local instead of turning it back into a link.
*/
const REMOTE_MEDIA: Record<string, string> = {
  'https://images.unsplash.com/photo-1523575166472-a83a0ed1d522': 'wp-a-new-aclevo-may-update-unsplash',
}

/*
  Posts the archive has no image for at all: no featured image, no attachment
  and no in-body picture. Their covers live in media/images/articles and are
  used before falling back to generated art, so a re-import keeps them.
  (Adding a file here without the JPEG on disk falls back to art, safely.)
*/
const COVER_OVERRIDES: Record<string, { file: string; alt: string }> = {
  'baylandia-trailer-minecraft-town-by-scythal': {
    file: 'wp-baylandia-trailer-minecraft-town-by-scythal-cover',
    alt: 'A still from the Baylandia Minecraft town trailer',
  },
  'review-gamemaker-studio-2': {
    file: 'wp-review-gamemaker-studio-2-cover',
    alt: 'A game-development workspace with a pixel-art editor on screen',
  },
  'aclevo-is-leaving-youtube-but-why-outdated': {
    file: 'wp-aclevo-is-leaving-youtube-but-why-outdated-cover',
    alt: 'An empty video studio with a camera on a tripod',
  },
  'arch-linux-experiments-1-removing-pacman': {
    file: 'wp-arch-linux-experiments-1-removing-pacman-cover',
    alt: 'A laptop showing a terminal in a dim room',
  },
  'artificial-intelligence-surveillance-is-on-the-rise': {
    file: 'wp-artificial-intelligence-surveillance-is-on-the-rise-cover',
    alt: 'CCTV cameras above a city street at dusk',
  },
  'how-to-be-anonymous-online-using-a-vpn': {
    file: 'wp-how-to-be-anonymous-online-using-a-vpn-cover',
    alt: 'A padlock on a laptop keyboard beside a network cable',
  },
  'landys-farm-the-trailer': {
    file: 'wp-landys-farm-the-trailer-cover',
    alt: 'A voxel farm landscape at sunrise',
  },
  'aclevos-2019': {
    file: 'wp-aclevos-2019-cover',
    alt: 'A wall of notes and plans for the year',
  },
}

/** Resolve a WordPress upload URL to a local file, trying the usual -scaled variants. */
function localFileFor(url: string): string | null {
  const clean = decodeURIComponent(url.split('?')[0])
  const marker = '/wp-content/uploads/'
  const at = clean.indexOf(marker)
  if (at === -1) return null
  const rel = clean.slice(at + marker.length)
  const candidates = [rel, rel.replace(/-\d+x\d+(\.\w+)$/, '$1'), rel.replace(/(\.\w+)$/, '-scaled$1')]
  for (const candidate of candidates) if (existsSync(join(UPLOADS, candidate))) return candidate
  return null
}

/** A one-line summary cut at a word boundary, never mid-word. */
const shorten = (text: string, limit = 200) => {
  const t = text.trim()
  if (t.length <= limit) return t
  const cut = t.lastIndexOf(' ', limit)
  return `${t.slice(0, cut > 40 ? cut : limit).trimEnd()}…`
}

const usedAuthors = new Map<string, string>() // id -> display name
const report: string[] = ['# WordPress import report', '']
const written: { slug: string; title: string; date: string; warnings: number; images: number }[] = []

const published = posts
  .filter((p) => p.type === 'post' && p.status === 'publish')
  .sort((a, b) => b.date.localeCompare(a.date))

// Idempotent: drop every previously imported file up front, keep the site's
// own posts. Anything written below is the current archive.
if (!DRY) {
  for (const file of readdirSync(POSTS_DIR)) {
    if (!file.endsWith('.md')) continue
    if (SITE_POSTS.includes(file.replace(/\.md$/, ''))) continue
    rmSync(join(POSTS_DIR, file), { force: true })
  }
}

const seen = new Set<string>()
for (const post of published) {
  const base = slugify(post.slug || post.title)
  let slug = base
  let n = 2
  // Only collisions inside this run matter: previous output is replaced below.
  while (seen.has(slug)) slug = `${base}-${n++}`
  seen.add(slug)

  const tags = (tagsByPost.get(post.id) ?? []).map((t) => t.trim()).filter(Boolean).slice(0, 4)
  const category = categoryFor(post.title, tags)

  const user = users.find((u) => u.id === post.author)
  const authorId = slugify(user?.login ?? 'aclevo')
  usedAuthors.set(authorId, user?.name ?? 'Aclevo')

  let images = 0
  let firstImage: string | null = null
  const resolve = (src: string, alt: string) => {
    // Hot-linked images that no longer exist on the archive itself. The one
    // Unsplash photo still serves and is cached under media/images/articles;
    // the three aclevo.xyz originals are 404 in every Wayback snapshot, so
    // they stay links (and stay reported).
    // The archived markup wraps originals in a Wayback URL
    // (`https://web.archive.org/web/…im_/https://images.unsplash.com/…`), so
    // match on the original anywhere in the src.
    const remote = Object.entries(REMOTE_MEDIA).find(([url]) => src.includes(url))
    if (remote) {
      const key = remote[1]
      if (!existsSync(join(IMAGES_DIR, `${key}.jpg`))) return null
      media[key] = `/images/articles/${key}.jpg`
      images++
      if (!firstImage) firstImage = key
      return { key, alt: alt || 'A desk with a laptop and a notebook' }
    }

    const file = localFileFor(src)
    if (!file) return null
    const key = `wp-${slug}-${images + 1}`
    const imported = importImage(file, key)
    if (!imported) return null
    images++
    if (!firstImage) firstImage = imported
    const mapped = attachments.find((a) => attachedFile.get(a.id) === file)
    const altText = (alt || (mapped ? imageAlt.get(mapped.id) ?? '' : '')).trim()
    if (!altText) {
      report.push(
        `- **${slug}**: image \`${imported}\` has no alt text; add one to \`content/posts/${slug}.md\` or \`bun run content\` will reject the post`,
      )
    }
    return { key: imported, alt: altText }
  }

  const { markdown, warnings } = htmlToMarkdown(post.content, resolve)
  if (!markdown) report.push(`- **${slug}**: skipped, body was empty after conversion`)

  /*
    Cover, in order: the featured image, an override for a post the archive has
    no image for, the post's own first in-body picture, and only then the
    generated art. Only the site's own posts end up with art covers.
  */
  let coverLine = `  art: ${(Number(post.id) % 5) + 1}`
  let coverAlt: string = decodeEntities(post.title)
  const thumbId = thumbnail.get(post.id)
  const thumbFile = thumbId ? attachedFile.get(thumbId) : undefined
  const override = COVER_OVERRIDES[slug]
  if (thumbFile) {
    const key = importImage(thumbFile, `wp-${slug}-cover`)
    if (key) {
      coverLine = `  photo: ${key}`
      coverAlt = (thumbId && imageAlt.get(thumbId)) || coverAlt
    }
  } else if (override && existsSync(join(IMAGES_DIR, `${override.file}.jpg`))) {
    media[override.file] = `/images/articles/${override.file}.jpg`
    coverLine = `  photo: ${override.file}`
    coverAlt = override.alt
  } else if (firstImage) {
    coverLine = `  photo: ${firstImage}`
  }

  const clean = (post.excerpt || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const dek = shorten(clean || markdown.replace(/[#>*`\-]/g, '').split('\n')[0]
  )

  const frontmatter = [
    '---',
    `title: ${JSON.stringify(post.title.replace(/\s+/g, ' ').trim())}`,
    `dek: ${JSON.stringify(dek)}`,
    `category: ${category}`,
    'section: blog',
    `tags: [${tags.map((t) => JSON.stringify(t)).join(', ')}]`,
    `author: ${authorId}`,
    `date: ${post.date.slice(0, 10)}`,
    'cover:',
    coverLine,
    `  alt: ${JSON.stringify(coverAlt)}`,
    '---',
    '',
  ].join('\n')

  if (!DRY) writeFileSync(join(POSTS_DIR, `${slug}.md`), frontmatter + markdown + '\n')
  written.push({ slug, title: post.title, date: post.date.slice(0, 10), warnings: warnings.length, images })
  for (const w of warnings) report.push(`- **${slug}**: ${w}`)
}

/*
  The importer deliberately sets neither `hero` nor `featured`: both queries in
  src/data.ts fall back to date order across every post, so the homepage follows
  the newest content on the site rather than the newest *imported* content.
  Add the flags by hand to pin a specific lead story.
*/

if (!DRY) {
  mkdirSync(join(ROOT, 'src/content'), { recursive: true })
  writeFileSync(
    MEDIA_FILE,
    `// Generated by scripts/import-wordpress.ts from the imported media.\n// Do not edit by hand: rerun the importer.\n//\n// Each entry is a PHOTOS key -> shipped path under /public. \`Cover.tsx\` derives\n// the -480/-960/-1600 WebP and AVIF variants from the path; \`bun run images\`\n// writes those and the JPEG fallback from the originals in media/images.\nexport const MEDIA: Record<string, string> = ${JSON.stringify(media, null, 2)}\n`,
  )
}

report.unshift(
  `# WordPress import report`,
  '',
  `${written.length} published posts imported, ${Object.keys(media).length} images copied, ${posts.length - published.length} non-published rows skipped.`,
  '',
  '| slug | date | images | warnings |',
  '| --- | --- | --- | --- |',
  ...written.map((w) => `| ${w.slug} | ${w.date} | ${w.images} | ${w.warnings} |`),
  '',
  '## Authors',
  '',
  ...[...usedAuthors].map(([id, name]) => `- ${id} — ${name}`),
  '',
  '## Warnings',
  '',
)
writeFileSync(REPORT, report.join('\n') + '\n')
console.log(`imported ${written.length} posts, ${Object.keys(media).length} images${DRY ? ' (dry run)' : ''}`)
