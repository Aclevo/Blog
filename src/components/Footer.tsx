import { Rss } from 'lucide-react'
import { Link } from 'react-router'

import { CATEGORIES, SITE, topicHref } from '../data'
import { useUi } from '../lib/ui'
import { Logo } from './Nav'
import { GithubMark } from './ui'

export function Footer() {
  const { openSearch } = useUi()
  const cols = [
    { title: 'Topics', links: CATEGORIES.map((c) => ({ to: topicHref(c.id), label: c.label })) },
    { title: 'Explore', links: [...SITE.nav, { to: '/saved', label: 'Saved posts' }] },
  ]
  return (
    <footer className="content-shell mt-20 pb-6">
      <div className="overflow-hidden rounded-[2rem] glass px-6 py-10 sm:px-10 sm:py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Logo />
            <p className="mt-4 max-w-[320px] text-[15px] leading-relaxed text-muted">{SITE.tagline}</p>
            <p className="mt-3 max-w-[320px] text-[14px] leading-relaxed text-faint">
              An archive of the Aclevo community’s writing, 2017–2021.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={openSearch}
                className="inline-flex h-10 items-center gap-2 rounded-control border border-line bg-surface px-4 text-[14px] font-semibold text-ink transition-colors hover:border-line-strong hover:bg-surface-2"
              >
                Search the archive
              </button>
            </div>
          </div>
          {cols.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <p className="font-display text-[12.5px] tracking-[0.12em] text-ink uppercase">{c.title}</p>
              <ul className="mt-3 space-y-0.5">
                {c.links.map((l) => (
                  <li key={l.to + l.label}>
                    <Link to={l.to} className="inline-flex min-h-10 items-center text-[15px] text-muted transition-colors hover:text-ink">
                      <span className="title-link">{l.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <nav aria-label="Aclevo">
            <p className="font-display text-[12.5px] tracking-[0.12em] text-ink uppercase">Aclevo</p>
            <ul className="mt-3 space-y-0.5">
              {SITE.links.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-10 items-center gap-1.5 text-[15px] text-muted transition-colors hover:text-ink"
                  >
                    {l.label === 'GitHub' && <GithubMark className="size-4" />}
                    <span className="title-link">{l.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="mt-10 flex flex-col gap-5 border-t border-line pt-6 text-[13.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p>
              © {new Date().getFullYear()} {SITE.name}. The posts remain the property of their authors and are
              licensed under{' '}
              <a href={SITE.licence.href} target="_blank" rel="noreferrer" className="font-medium text-ink underline decoration-line-strong underline-offset-2 hover:text-accent">
                {SITE.licence.label}
              </a>
              .
            </p>
            <p className="mt-1 text-[13px] text-faint">Aclevo is a community building open-source software together.</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <a href="/rss.xml" className="inline-flex min-h-10 items-center gap-1.5 hover:text-ink">
              <Rss className="size-4" /> RSS
            </a>
            <a href="/sitemap.xml" className="inline-flex min-h-10 items-center hover:text-ink">
              Sitemap
            </a>
            <Link to="/styleguide" className="inline-flex min-h-10 items-center hover:text-ink">
              Style guide
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
