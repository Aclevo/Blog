/*
  Reading and classifying the external links in a post's Markdown.

  The build-time link check (B12) only resolves internal routes; an external URL
  is taken on trust. This module is the piece the on-demand audit
  (`scripts/audit-links.ts`) shares with the tests, so "which links exist",
  "which ones are wrapped in the Wayback Machine" and "which wrapper is
  malformed" are answered in one place.

  A wrapped link looks like

    https://web.archive.org/web/20210618170829/https://support.discordapp.com/…

  and the original is everything after the timestamp. Some of those originals
  are themselves broken: the old site's link shortener concatenated two URLs, so
  the path can contain a second host (`…/lateralgm-gamemaker-os-alt/github.com/…`).
  Those cannot be unwrapped by stripping the prefix — the destination has to be
  read off the archived page, which is a repair, not a mechanical rewrite.
*/

export interface ExternalLink {
  url: string
  /** Set when the URL points at the Wayback Machine's copy of something else. */
  archived?: { timestamp: string; original: string; malformed: boolean }
}

const ARCHIVE = /^https?:\/\/web\.archive\.org\/web\/(\d{4,14})(?:[a-z_]{2,6})?\/(.+)$/i
/** A second host inside the path: `…/lateralgm-gamemaker-os-alt/github.com/enigma-dev/…`. */
const HOST_IN_PATH = /(?:^|\/)(?:www\.)?[a-z0-9-]+\.(?:com|org|net|io|co|uk|de|to|info|dev|app|xyz)(?::\d+)?\//i

/**
 * The URL after a Wayback timestamp, or null when the URL is not a wrapped one.
 * A `malformed` original carries a second host inside its path, which the old
 * shortener produced and which no prefix-stripping can fix.
 */
export function unwrapArchiveUrl(url: string): ExternalLink['archived'] | null {
  const match = ARCHIVE.exec(url)
  if (!match) return null
  const original = match[2]
  const path = original.replace(/^https?:\/\/[^/]+/i, '')
  return { timestamp: match[1], original, malformed: HOST_IN_PATH.test(path) }
}

/** External http(s) links in a Markdown file, in document order, de-duplicated. */
export function externalLinksIn(markdown: string): ExternalLink[] {
  const urls = new Set<string>()
  for (const match of markdown.matchAll(/\]\((https?:\/\/[^)\s]+)\)/gi)) urls.add(match[1])
  // Bare URLs in prose are links too (the archive has a few). Wrapped URLs are
  // blanked first: their payload is not a separate link, it is the destination
  // of the wrapper, and counting it twice made the report look worse than it is.
  const bare = markdown.replace(/\]\((https?:\/\/web\.archive\.org\/[^)\s]+)\)/gi, ']()')
  for (const match of bare.matchAll(/(?<!\]\()(?<![="'])\bhttps?:\/\/[^\s<>()[\]"'`]+/gi)) {
    // A URL at the end of a sentence keeps its period in the match ("see
    // https://example.org."), which is not part of the address.
    urls.add(match[0].replace(/[.,;:!?]+$/, ''))
  }

  return [...urls].map((url) => {
    const archived = unwrapArchiveUrl(url)
    return archived ? { url, archived } : { url }
  })
}

/** True for an internal route from this site (`/blog/…`), false for anything with a host. */
export const isInternalHref = (href: string) => href.startsWith('/') && !href.startsWith('//')
