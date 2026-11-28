import { featuredPosts, mostReadPosts, postBySlug, type Post } from '../data'
import { PostCard } from './PostCard'
import { SectionHeading } from './ui'

/**
 * The rail under the 404 page.
 *
 * It is a ranking only when there is a ranking to show: `MOST_READ` in
 * `src/data.ts` is a list of slugs in read order, filled from real analytics.
 * While that list is empty the site does not know what is read most, so the
 * rail says "Start here", shows editor picks and says they are picks — the old
 * "Popular right now" heading claimed reader numbers nobody had.
 *
 * `entries` is a parameter so the ranked state can be rendered and tested
 * without shipping invented numbers.
 */
export function MostReadRail({ limit = 3, entries }: { limit?: number; entries?: string[] }) {
  const ranked = entries ? rank(entries, limit) : mostReadPosts(limit)
  const posts = ranked.length ? ranked : featuredPosts(limit)
  const isRanking = ranked.length > 0
  return (
    <section className="mt-5 rounded-[2rem] glass p-5 sm:p-8">
      <SectionHeading title={isRanking ? 'Most read' : 'Start here'} />
      <p className="mt-3 max-w-[560px] text-[15px] leading-relaxed text-muted">
        {isRanking
          ? 'The pieces readers open most, according to the site’s analytics.'
          : 'A few pieces we would hand a first-time reader. The site does not track readers, so this is not a ranking.'}
      </p>
      <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((p) => (
          <PostCard key={p.slug} post={p} />
        ))}
      </div>
    </section>
  )
}

/** Published posts named by `slugs`, in that order, without duplicates. */
function rank(slugs: string[], limit: number): Post[] {
  const posts: Post[] = []
  for (const slug of slugs) {
    const post = postBySlug(slug)
    if (post && !posts.includes(post)) posts.push(post)
    if (posts.length === limit) break
  }
  return posts
}
