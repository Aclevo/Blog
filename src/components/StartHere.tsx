import { featuredPosts } from '../data'
import { PostCard } from './PostCard'
import { SectionHeading } from './ui'

/**
 * The rail under the 404 page.
 *
 * It is a reading suggestion, not a ranking. The site ships no analytics and
 * the owner declined one (R12, 29 November 2026), so it has no reader numbers
 * and must not imply any: the heading is "Start here" and the copy says the
 * picks are editorial.
 */
export function StartHereRail({ limit = 3 }: { limit?: number }) {
  const posts = featuredPosts(limit)
  return (
    <section className="mt-5 rounded-[2rem] glass p-5 sm:p-8">
      <SectionHeading title="Start here" />
      <p className="mt-3 max-w-[560px] text-[15px] leading-relaxed text-muted">
        A few pieces we would hand a first-time reader. The site does not track readers, so this is not a ranking.
      </p>
      <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((p) => (
          <PostCard key={p.slug} post={p} />
        ))}
      </div>
    </section>
  )
}
