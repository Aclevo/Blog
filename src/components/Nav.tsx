import { motion } from 'motion/react'
import { Bookmark, Menu, Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'

import { SITE } from '../data'
import { useBookmarks } from '../lib/bookmarks'
import { cx } from '../lib/cx'
import { useUi } from '../lib/ui'
import { Dialog } from './Dialog'
import { ThemeToggle } from './ThemeToggle'
import { Button, GithubMark, IconButton } from './ui'

const GITHUB = 'https://github.com/Aclevo'

/**
 * The wordmark: "Aclevo" in white, "Blog" in the pale brand tint. Set in Anta.
 *
 * The two spans are separate for the colour, and the space between them is a
 * real text node, so the link's own text is "Aclevo Blog" — its accessible name
 * comes from what is on screen. An `aria-label` saying "Aclevo Blog home" used
 * to override it, and "AclevoBlog" is not inside that string, which axe reports
 * as a WCAG 2.5.3 label-in-name mismatch and which stops voice control from
 * matching the visible text. Bare "Aclevo Blog" needs no "home" suffix to be
 * understood next to the nav.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={cx('hit-y inline-flex items-baseline gap-1.5 font-display text-[26px] leading-none text-ink transition-opacity hover:opacity-90', className)}
    >
      <span>{SITE.wordmark[0]}</span>{' '}
      <span className="text-accent">{SITE.wordmark[1]}</span>
    </Link>
  )
}

function SavedLink({ className }: { className?: string }) {
  const { slugs } = useBookmarks()
  return (
    <Link
      to="/saved"
      aria-label={`Saved posts${slugs.length ? ` (${slugs.length})` : ''}`}
      title="Saved posts"
      className={cx('relative grid size-10 place-items-center rounded-full text-ink-2 transition-[background-color,color,transform] duration-200 hover:bg-surface-2 hover:text-ink active:scale-90', className)}
    >
      <Bookmark className="size-[21px]" strokeWidth={1.9} />
      {slugs.length > 0 && (
        <motion.span
          key={slugs.length}
          initial={{ scale: 0.4 }}
          animate={{ scale: 1 }}
          className="absolute top-1 right-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-white px-1 text-[10.5px] font-bold text-[#2b2f9e] tabular-nums"
        >
          {slugs.length}
        </motion.span>
      )}
    </Link>
  )
}

export function Nav() {
  const { openSearch, openNewsletter } = useUi()
  const [menu, setMenu] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()

  useEffect(() => setMenu(false), [location.pathname])
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className="content-shell sticky top-3 z-40 sm:top-4">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-[#2b2f9e]"
      >
        Skip to content
      </a>
      <div
        className={cx(
          'flex h-[68px] w-full items-center gap-1 rounded-[1.6rem] border border-line bg-[var(--glass)] px-3 backdrop-blur-xl transition-shadow duration-300 sm:px-4',
          scrolled && 'shadow-[0_24px_60px_-30px_rgb(9_14_46/0.95)]',
        )}
      >
        <Logo />
        <nav aria-label="Primary" className="ml-5 hidden items-center gap-0.5 rounded-2xl border border-line bg-surface p-1 lg:flex">
          {SITE.nav.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                cx(
                  'rounded-xl px-3 py-2 font-display text-[15.5px] tracking-[0.01em] whitespace-nowrap transition-colors duration-200',
                  isActive ? 'bg-surface text-ink' : 'text-ink-2 hover:bg-surface-2 hover:text-ink',
                )
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <a
            href={GITHUB}
            target="_blank"
            rel="noreferrer"
            aria-label="Star on GitHub"
            className="mr-1 hidden h-10 items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-[14px] font-semibold text-ink backdrop-blur-xl transition-colors hover:border-line-strong hover:bg-surface-2 sm:inline-flex">
            <GithubMark className="size-4" />
            <span className="hidden xl:inline">Star on GitHub</span>
          </a>
          <ThemeToggle className="max-sm:hidden" />
          <SavedLink className="max-sm:hidden" />
          <IconButton label="Search (Ctrl K)" onClick={openSearch}>
            <Search className="size-[23px]" strokeWidth={1.9} />
          </IconButton>
          {/* Below sm the bar cannot hold the wordmark, search? and a labelled
              CTA; the mobile menu carries a full-width Newsletter button instead. */}
          <Button onClick={() => openNewsletter()} className="ml-1 max-sm:hidden">
            Newsletter
          </Button>
          <IconButton label="Menu" aria-expanded={menu} onClick={() => setMenu(true)} className="lg:hidden">
            <Menu className="size-[22px]" />
          </IconButton>
        </div>
      </div>

      <Dialog open={menu} onClose={() => setMenu(false)} placement="right" label="Menu" className="glass-dark lg:hidden">
        <div className="flex items-center justify-between">
          <Logo className="text-[23px]" />
          <IconButton label="Close menu" onClick={() => setMenu(false)}>
            <X className="size-5" />
          </IconButton>
        </div>
        <nav aria-label="Mobile" className="mt-8 flex flex-col">
          {[...SITE.nav, { to: '/saved', label: 'Saved' }].map((l, i) => (
            <motion.div key={l.to} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + i * 0.04 }}>
              <NavLink
                to={l.to}
                className={({ isActive }) =>
                  cx('block border-b border-line py-4 font-display text-[19px]', isActive ? 'text-accent' : 'text-ink')
                }
              >
                {l.label}
              </NavLink>
            </motion.div>
          ))}
        </nav>
        <a
          href={GITHUB}
          target="_blank"
          rel="noreferrer"
          className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-control border border-line bg-surface text-[15px] font-semibold text-ink"
        >
          <GithubMark className="size-4" /> Star on GitHub
        </a>
        <div className="mt-5 flex items-center justify-between rounded-2xl bg-surface py-1 pr-1 pl-4 text-[15px] font-semibold">
          Appearance
          <ThemeToggle />
        </div>
        <Button size="lg" className="mt-auto w-full" onClick={() => openNewsletter()}>
          Newsletter
        </Button>
      </Dialog>
    </header>
  )
}
