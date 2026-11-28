import { motion } from 'motion/react'
import { Hash, Rss } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router'

import { Cover } from '../components/Cover'
import { PostCard } from '../components/PostCard'
import { PostGrid } from '../components/PostGrid'
import { Reveal } from '../components/Reveal'
import { ResourceCard, ResourceDownload } from '../components/Resource'
import { Avatar, Badge, ChipLink, Container, Pagination, SectionHeading } from '../components/ui'
import {
  CATEGORIES,
  categoryById,
  paginate,
  postsInCategory,
  postsWithTag,
  RESOURCES,
  tagFromSlug,
  tagHref,
  topicHref,
  type Post,
  type Resource,
} from '../data'
import { useMeta } from '../lib/meta'
import { rise } from '../lib/motion'
import { useListParams } from '../lib/params'
import { NotFound } from './NotFound'

const TOPIC_ART: Record<string, number> = { marketing: 2, sales: 4, ai: 3, design: 1, service: 5 }

/** Landing page for a category (/topics/:id) or a tag (/tags/:tag). */
export function Topic({ kind }: { kind: 'topic' | 'tag' }) {
  const { id = '' } = useParams()
  const category = kind === 'topic' ? categoryById(id) : undefined
  const tag = kind === 'tag' ? tagFromSlug(id) : undefined
  if (!category && !tag) return <NotFound />

  const posts = category ? postsInCategory(category.id) : postsWithTag(tag!)
  const resources = RESOURCES.filter((r) => (category ? r.category === category.id : posts.some((p) => p.slug === r.post)))
  return (
    <TopicView
      key={id}
      kind={kind}
      title={category?.label ?? tag!}
      blurb={category?.blurb ?? `Everything we have published tagged “${tag}”: articles, episodes and templates.`}
      art={category ? TOPIC_ART[category.id] : (id.length % 5) + 1}
      posts={posts}
      resources={resources}
      feed={category ? `/rss.xml?topic=${category.id}` : undefined}
      related={
        category
          ? CATEGORIES.filter((c) => c.id !== category.id).map((c) => ({ to: topicHref(c.id), label: c.label }))
          : [...new Set(posts.flatMap((p) => p.tags))].filter((t) => t !== tag).slice(0, 8).map((t) => ({ to: tagHref(t), label: `#${t}` }))
      }
    />
  )
}

function TopicView({
  kind,
  title,
  blurb,
  art,
  posts,
  resources,
  feed,
  related,
}: {
  kind: 'topic' | 'tag'
  title: string
  blurb: string
  art: number
  posts: Post[]
  resources: Resource[]
  feed?: string
  related: { to: string; label: string }[]
}) {
  const { page, hrefFor } = useListParams()
  const [active, setActive] = useState<Resource | null>(null)
  useMeta({ title: kind === 'tag' ? `#${title}` : title, description: blurb })

  const [lead, ...rest] = posts
  const showLead = page === 1 && lead
  const view = paginate(showLead ? rest : posts.slice(1), page)
  const authors = [...new Set(posts.map((p) => p.author))]

  return (
    <>
      <Container className="pt-3 sm:pt-6">
        <header className="relative grid overflow-hidden rounded-[2rem] glass lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="relative z-10 p-6 sm:p-10 lg:p-12">
            <motion.div {...rise(0)}>
              <Badge tone="accent">
                {kind === 'tag' ? <Hash className="size-3.5" /> : null}
                {kind === 'tag' ? 'Tag' : 'Topic'}
              </Badge>
            </motion.div>
            <motion.h1 {...rise(1)} className="mt-4 text-[38px] leading-[1.04] font-bold tracking-[-0.03em] text-balance sm:text-[56px]">
              {kind === 'tag' ? `#${title}` : title}
            </motion.h1>
            <motion.p {...rise(2)} className="mt-4 max-w-[520px] text-[17px] leading-relaxed text-muted sm:text-[18.5px]">
              {blurb}
            </motion.p>
            <motion.div {...rise(3)} className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-[14.5px] text-muted">
              <span>
                <strong className="text-[20px] font-bold text-ink tabular-nums">{posts.length}</strong> {posts.length === 1 ? 'article' : 'articles'}
              </span>
              {resources.length > 0 && (
                <span>
                  <strong className="text-[20px] font-bold text-ink tabular-nums">{resources.length}</strong> free {resources.length === 1 ? 'download' : 'downloads'}
                </span>
              )}
              <span className="flex items-center gap-2">
                <span className="flex -space-x-2">
                  {authors.slice(0, 4).map((a) => (
                    <Avatar key={a} authorId={a} size={30} className="ring-2 ring-line" />
                  ))}
                </span>
                {authors.length} {authors.length === 1 ? 'writer' : 'writers'}
              </span>
              {feed && (
                <a href={feed} className="inline-flex min-h-10 items-center gap-1.5 font-semibold text-accent hover:text-accent-hover">
                  <Rss className="size-4" /> RSS
                </a>
              )}
            </motion.div>
          </div>
          <motion.div initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} className="relative max-lg:hidden">
            <div className="absolute inset-0">
              <Cover cover={{ art, alt: '' }} rounded="rounded-none" className="size-full" />
            </div>
          </motion.div>
        </header>

        {related.length > 0 && (
          <nav aria-label={kind === 'tag' ? 'Related tags' : 'Other topics'} className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-3 backdrop-blur-xl">
            <span className="mr-1 font-display text-[12.5px] tracking-[0.1em] text-ink-2 uppercase">{kind === 'tag' ? 'Related' : 'Also explore'}</span>
            {related.map((r) => (
              <ChipLink key={r.to} to={r.to} className="h-10">
                {r.label}
              </ChipLink>
            ))}
          </nav>
        )}
      </Container>

      {showLead && (
        <Container className="mt-5">
          <section className="rounded-[2rem] glass p-5 sm:p-8">
            <SectionHeading title="Start here" />
            <div className="mt-7">
              <PostCard post={lead} size="lg" feature />
            </div>
          </section>
        </Container>
      )}

      {view.total > 0 && (
        <Container className="mt-5">
          <section className="rounded-[2rem] glass p-5 sm:p-8">
            <SectionHeading title={page === 1 ? 'More articles' : `Articles, page ${view.page}`} />
            <div className="mt-7">
              <PostGrid posts={view.items} page={view.page} />
            </div>
          </section>
          <Pagination page={view.page} pageCount={view.pageCount} hrefFor={hrefFor} className="mt-8" />
        </Container>
      )}

      {resources.length > 0 && page === 1 && (
        <Container className="mt-5">
          <Reveal>
            <section className="rounded-[2rem] glass p-5 sm:p-8">
              <SectionHeading title="Free downloads" />
              <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {resources.slice(0, 3).map((r, i) => (
                  <Reveal key={r.id} delay={i * 0.06}>
                    <ResourceCard resource={r} onDownload={setActive} />
                  </Reveal>
                ))}
              </div>
            </section>
          </Reveal>
        </Container>
      )}
      <ResourceDownload resource={active} onClose={() => setActive(null)} />
    </>
  )
}

