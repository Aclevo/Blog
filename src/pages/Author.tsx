import { motion } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { PostListItem } from '../components/PostCard'
import { Reveal } from '../components/Reveal'
import { Avatar, Container, SectionHeading } from '../components/ui'
import { authorById, AUTHORS, byDateDesc, categoryLabel, PHOTOS, POSTS } from '../data'
import { useMeta } from '../lib/meta'
import { NotFound } from './NotFound'

export function Author() {
  const { id = '' } = useParams()
  const author = authorById(id)
  if (!author) return <NotFound />
  return <AuthorView key={author.id} id={author.id} />
}

function AuthorView({ id }: { id: string }) {
  const author = authorById(id)!
  useMeta({ title: author.name, description: author.bio, image: author.photo ? PHOTOS[author.photo] : undefined })
  const posts = POSTS.filter((p) => p.author === author.id).sort(byDateDesc)
  const topics = [...new Set(posts.map((p) => p.category))]
  const others = AUTHORS.filter((a) => a.id !== author.id)

  return (
    <Container className="pt-3 sm:pt-6">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="rounded-[2rem] glass p-5 sm:p-8">
          <motion.header initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <Avatar authorId={author.id} size={104} className="ring-4 ring-line shadow-card" />
            <div>
              <p className="font-display text-[12.5px] tracking-[0.12em] text-accent uppercase">{author.role}</p>
              <h1 className="mt-1.5 text-[34px] leading-[1.05] font-extrabold tracking-[-0.03em] sm:text-[44px]">{author.name}</h1>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[14.5px] text-muted">
                <span>
                  {posts.length} {posts.length === 1 ? 'post' : 'posts'}
                </span>
                <span>Writes about {topics.map(categoryLabel).join(', ')}</span>
              </div>
            </div>
          </motion.header>
          <p className="mt-7 max-w-[680px] text-[17.5px] leading-[1.7] text-ink-2">{author.bio}</p>
          <div className="mt-5 flex gap-2">
            {author.links.map((l) => (
              <a
                key={l.label}
                href={l.href}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex h-10 items-center gap-1 rounded-full border border-line bg-surface px-4 text-[14px] font-semibold text-ink transition-colors hover:bg-white hover:text-[#2b2f9e]"
              >
                {l.label} <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            ))}
          </div>

          <SectionHeading title={`Posts by ${author.name.split(' ')[0]}`} className="mt-10" />
          <div className="mt-6 space-y-4">
            {posts.map((p, i) => (
              <Reveal key={p.slug} delay={i * 0.04}>
                <PostListItem post={p} />
              </Reveal>
            ))}
          </div>
        </div>

        <aside>
          <div className="rounded-[2rem] glass p-5 lg:sticky lg:top-28">
            <h2 className="border-b border-line pb-4 text-[20px] font-extrabold tracking-[-0.02em]">More writers</h2>
            <ul>
              {others.map((a) => (
                <li key={a.id}>
                  <Link to={`/authors/${a.id}`} className="group flex items-center gap-3.5 border-b border-line py-4 last:border-b-0">
                    <Avatar authorId={a.id} size={44} />
                    <span className="min-w-0">
                      <span className="title-link block w-fit text-[15.5px] font-semibold text-ink">{a.name}</span>
                      <span className="block truncate text-[13.5px] text-muted">{a.role}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </Container>
  )
}
