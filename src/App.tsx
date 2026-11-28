import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { lazy, Suspense, useEffect, useRef } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router'

import { Footer } from './components/Footer'
import { Nav } from './components/Nav'
import { NewsletterModal } from './components/Newsletter'
import { MiniPlayer } from './components/Podcast'
import { SearchOverlay } from './components/SearchOverlay'
import { Toaster } from './components/Toaster'
import { UiProvider } from './lib/ui'
import { Home } from './pages/Home'

// Every route but the landing page is split out, so the first visit only pays
// for the home page: the style guide, search-backed pages and the article
// renderer all arrive on navigation instead of in the entry chunk.
const Article = lazy(async () => ({ default: (await import('./pages/Article')).Article }))
const Author = lazy(async () => ({ default: (await import('./pages/Author')).Author }))
const Listing = lazy(async () => ({ default: (await import('./pages/Listing')).Listing }))
const Newsletters = lazy(async () => ({ default: (await import('./pages/Newsletters')).Newsletters }))
const NotFound = lazy(async () => ({ default: (await import('./pages/NotFound')).NotFound }))
const Podcasts = lazy(async () => ({ default: (await import('./pages/Podcasts')).Podcasts }))
const ShowPage = lazy(async () => ({ default: (await import('./pages/Podcasts')).ShowPage }))
const Resources = lazy(async () => ({ default: (await import('./pages/Resources')).Resources }))
const Saved = lazy(async () => ({ default: (await import('./pages/Saved')).Saved }))
const StyleGuide = lazy(async () => ({ default: (await import('./pages/StyleGuide')).StyleGuide }))
const Topic = lazy(async () => ({ default: (await import('./pages/Topic')).Topic }))

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0 })
  }, [pathname, hash])
  return null
}

// Page transitions: the outgoing page fades up and out, the next fades in.
// Keyed by pathname only, so filter and page changes (?page=) don't re-animate.
function Pages() {
  const location = useLocation()
  const main = useRef<HTMLElement>(null)
  // Send focus to the new page so keyboard and screen-reader users start at the
  // top of the content instead of back at the document body. Skip first paint.
  const mounted = useRef(false)
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    main.current?.focus({ preventScroll: true })
  }, [location.pathname])
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.main
        ref={main}
        id="main"
        tabIndex={-1}
        key={location.pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
        className="min-h-[70vh] pt-4 outline-none sm:pt-5"
      >
        <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
        <Routes location={location}>
          <Route index element={<Home />} />
          <Route path="blog" element={<Listing />} />
          <Route path="blog/:slug" element={<Article />} />
          <Route path="topics/:id" element={<Topic kind="topic" />} />
          <Route path="tags/:id" element={<Topic kind="tag" />} />
          <Route path="resources" element={<Resources />} />
          <Route path="podcasts" element={<Podcasts />} />
          <Route path="podcasts/:show" element={<ShowPage />} />
          <Route path="newsletters" element={<Newsletters />} />
          <Route path="authors/:id" element={<Author />} />
          <Route path="saved" element={<Saved />} />
          <Route path="styleguide" element={<StyleGuide />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
      </motion.main>
    </AnimatePresence>
  )
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <UiProvider>
          <ScrollToTop />
          <Nav />
          <Pages />
          <Footer />
          <MiniPlayer />
          <SearchOverlay />
          <NewsletterModal />
          <Toaster />
        </UiProvider>
      </BrowserRouter>
    </MotionConfig>
  )
}
