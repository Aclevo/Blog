import { motion } from 'motion/react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'

import { ContinueReading } from '../components/ContinueReading'
import { Cover } from '../components/Cover'
import { NewsletterBand } from '../components/Newsletter'
import { Byline, PostCard, PostRow, postHref } from '../components/PostCard'
import { Reveal } from '../components/Reveal'
import { ArrowLink, buttonClass, Chip, Container, SectionHeading } from '../components/ui'
import { isArchivePost } from '../content/archive'
import { byDateDesc, CATEGORIES, featuredPosts, heroPost, POSTS, SITE, topicHref, type CategoryId } from '../data'
import { useMeta } from '../lib/meta'

const rise = (i: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay: 0.06 * i, ease: [0.22, 1, 0.36, 1] as const },
})

export function Home() {
  useMeta({})
  const hero = heroPost()
  const featured = featuredPosts()
  const latest = POSTS.filter((p) => p !== hero).sort(byDateDesc).slice(0, 6)
  const [cat, setCat] = useState<CategoryId>(CATEGORIES[0].id)
  const inCat = POSTS.filter((p) => p.category === cat).sort(byDateDesc).slice(0, 4)

  return (
    <>
      {/* Hero: the lead story in one glass panel, the featured rail in another. */}
      <Container className="pt-3 sm:pt-6">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <motion.section aria-labelledby="hero-heading" className="relative overflow-hidden rounded-[2rem] glass p-5 sm:p-8">
            <div aria-hidden className="pointer-events-none absolute -top-28 -right-16 size-80 rounded-full bg-surface blur-3xl" />
            <motion.div {...rise(0)} className="relative">
              <span className="inline-flex h-7 items-center rounded-full border border-line bg-surface px-3 font-display text-[12.5px] tracking-[0.12em] text-ink uppercase">
                {isArchivePost(hero) ? 'From the archive' : 'Top story'}
              </span>
            </motion.div>
            <motion.h1
              id="hero-heading"
              {...rise(1)}
              className="relative mt-4 text-[31px] leading-[1.06] font-extrabold tracking-[-0.03em] text-balance sm:text-[44px]"
            >
              <Link to={postHref(hero)} className="title-link after:absolute after:inset-0 after:content-[''] [--ul:3px]">
                {hero.title}
              </Link>
            </motion.h1>
            <motion.p {...rise(2)} className="relative mt-4 max-w-[640px] text-[16px] leading-[1.65] text-muted sm:text-[17.5px]">
              {hero.dek}
            </motion.p>
            <motion.div {...rise(3)} className="relative mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Byline post={hero} readTime className="text-[15px] [&_a]:text-ink-2" />
            </motion.div>
            <motion.div {...rise(3)} className="relative mt-6 flex flex-wrap gap-2.5">
              <Link to={postHref(hero)} className={buttonClass('primary')}>
                Read the story <ArrowRight className="size-4" />
              </Link>
              <Link to="/blog" className={buttonClass('secondary')}>
                All articles
              </Link>
            </motion.div>
            <motion.div {...rise(4)} className="relative mt-7">
              <Cover cover={hero.cover} eager rounded="rounded-[1.4rem]" className="aspect-[16/9]" sizes="(min-width: 1024px) 730px, 92vw" />
            </motion.div>
          </motion.section>

          <motion.aside {...rise(2)} aria-labelledby="featured-heading" className="rounded-[2rem] glass p-5 sm:p-6 lg:self-start">
            <h2 id="featured-heading" className="border-b border-line pb-4 font-display text-[19px] tracking-[0.01em] text-ink">
              Featured posts
            </h2>
            <div>
              {featured.map((post, i) => (
                <motion.div key={post.slug} {...rise(3 + i)}>
                  <PostRow post={post} className={i === featured.length - 1 ? 'border-b-0 pb-1' : undefined} />
                </motion.div>
              ))}
            </div>
            <div className="mt-4">
              <ArrowLink to="/blog">View all posts</ArrowLink>
            </div>
          </motion.aside>
        </div>
      </Container>

      <ContinueReading />

      {/* Latest */}
      <Container className="mt-6 sm:mt-8">
        <Reveal>
          <section className="rounded-[2rem] glass p-5 sm:p-8">
            <SectionHeading title="Latest" action={<ArrowLink to="/blog">View all</ArrowLink>} className="[&_a]:text-accent" />
            {/* `[&>*]:min-w-0`: a card's cover has an intrinsic width, which otherwise
                stretches the single-column track past a narrow viewport. */}
            <div className="mt-7 grid gap-5 [&>*]:min-w-0 sm:grid-cols-2 lg:grid-cols-3">
              {latest.map((post, i) => (
                <Reveal key={post.slug} delay={(i % 3) * 0.06}>
                  <PostCard post={post} />
                </Reveal>
              ))}
            </div>
          </section>
        </Reveal>
      </Container>

      {/* Browse by topic */}
      <Container className="mt-6 sm:mt-8">
        <Reveal>
          <section className="rounded-[2rem] glass p-5 sm:p-8">
            <SectionHeading title="Browse by topic" />
            <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto px-0 sm:flex-wrap">
              {CATEGORIES.map((c) => (
                <Chip key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>
                  {c.label}
                </Chip>
              ))}
            </div>
            <motion.div
              key={cat}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
            >
              {inCat[0] && <PostCard post={inCat[0]} size="lg" />}
              <div className="flex h-full flex-col gap-4">
                <p className="text-[15.5px] leading-relaxed text-muted">{CATEGORIES.find((c) => c.id === cat)?.blurb}</p>
                <div className="flex flex-col">
                  {inCat.slice(1).map((post) => (
                    <PostRow key={post.slug} post={post} />
                  ))}
                </div>
                <Link to={topicHref(cat)} className={buttonClass('secondary', 'sm', 'mt-auto h-10 w-fit')}>
                  Browse the {CATEGORIES.find((c) => c.id === cat)?.label} hub
                  <ArrowUpRight className="size-4" />
                </Link>
              </div>
            </motion.div>
          </section>
        </Reveal>
      </Container>

      {/* About: the real Aclevo, with the destinations its own site links to. */}
      <Container className="mt-6 sm:mt-8">
        <Reveal>
          <section className="rounded-[2rem] glass p-5 sm:p-8">
            <SectionHeading title="About Aclevo" />
            <p className="mt-4 max-w-[760px] text-[16px] leading-relaxed text-muted">{SITE.about}</p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {SITE.links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonClass('secondary', 'sm', 'h-10')}
                >
                  {link.label} <ArrowUpRight className="size-3.5" />
                </a>
              ))}
            </div>
          </section>
        </Reveal>
      </Container>

      {/* Newsletter (a clearly labelled demo: there is no list yet) */}
      <Container className="mt-6 sm:mt-8">
        <Reveal>
          <NewsletterBand />
        </Reveal>
      </Container>
    </>
  )
}
