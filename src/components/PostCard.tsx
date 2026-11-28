import { Headphones } from 'lucide-react'
import { Link } from 'react-router'

import { authorById, categoryLabel, hasPlayableAudio, readMinutes, topicHref, type Post } from '../data'
import { cx } from '../lib/cx'
import { shortDate } from '../lib/format'
import { BookmarkButton } from './BookmarkButton'
import { Cover } from './Cover'
import { Badge, Eyebrow } from './ui'

export const postHref = (post: Post) => `/blog/${post.slug}`

export const readLabel = (post: Post) =>
  `${readMinutes(post)} min ${post.section === 'podcasts' && hasPlayableAudio() ? 'listen' : 'read'}`

/** "Jessica Martinez  2/15/26" — author links to their page. `readTime` appends "· 6 min read". */
export function Byline({ post, className, spread, readTime }: { post: Post; className?: string; spread?: boolean; readTime?: boolean }) {
  const author = authorById(post.author)
  return (
    <div className={cx('flex items-center gap-[14px] text-[14px]', spread && 'justify-between', className)}>
      <Link to={`/authors/${post.author}`} className="hit-y relative z-10 text-ink-2 transition-colors hover:text-accent">
        {author?.name}
      </Link>
      <time dateTime={post.date} className="text-faint tabular-nums">
        {shortDate(post.date)}
      </time>
      {readTime && <span className="text-faint">· {readLabel(post)}</span>}
    </div>
  )
}

/**
 * Grid card: cover, category, title, optional dek and byline. The whole card
 * is clickable via a stretched link on the title; the author link sits above it.
 */
export function PostCard({
  post,
  showDek = true,
  size = 'md',
  feature = false,
  className,
}: {
  post: Post
  showDek?: boolean
  size?: 'md' | 'lg'
  /** Wide lead card: the cover sits beside the text on large screens. */
  feature?: boolean
  className?: string
}) {
  return (
    <article
      className={cx(
        'group relative flex h-full flex-col rounded-[1.6rem] border border-line bg-surface p-3 shadow-[0_24px_60px_-42px_rgb(9_14_46/0.9)] backdrop-blur-xl transition-[background-color,border-color,transform,box-shadow] duration-300 hover:-translate-y-1 hover:border-line-strong hover:bg-surface-2 hover:shadow-[0_32px_70px_-36px_rgb(9_14_46/0.95)]',
        feature && 'lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-6 lg:p-4',
        className,
      )}
    >
      <div className="relative">
        <Cover
          cover={post.cover}
          rounded="rounded-[1.1rem]"
          className={cx(size === 'lg' ? 'aspect-[16/10]' : 'aspect-[3/2]', feature && 'lg:aspect-[4/3]')}
        />
        {post.section === 'podcasts' && (
          <Badge tone="solid" className="absolute bottom-3 left-3">
            <Headphones className="size-3.5" /> {post.duration}
          </Badge>
        )}
        <BookmarkButton slug={post.slug} variant="card" className="absolute top-3 right-3" />
      </div>
      <div className={cx('flex flex-1 flex-col', feature && 'lg:justify-center')}>
        <div className={cx('mt-4 flex items-center gap-2.5 px-1', feature && 'lg:mt-0')}>
          <Eyebrow to={topicHref(post.category)} className="relative z-10">
            {categoryLabel(post.category)}
          </Eyebrow>
          <span className="text-[12.5px] text-faint">{readLabel(post)}</span>
        </div>
        <h3 className={cx('mt-2 px-1 font-bold tracking-[-0.012em] text-ink', size === 'lg' ? 'text-[23px] leading-[1.22]' : 'text-[18px] leading-[1.32]')}>
          <Link to={postHref(post)} className="title-link after:absolute after:inset-0 after:content-['']">
            {post.title}
          </Link>
        </h3>
        {showDek && <p className="mt-2 line-clamp-2 px-1 text-[14.5px] leading-[1.6] text-muted">{post.dek}</p>}
        <Byline post={post} className="mt-3 px-1 pb-1" />
      </div>
    </article>
  )
}

/** A row in the "Featured Posts" rail: bold title, author left, date right, hairline below. */
export function PostRow({ post, className }: { post: Post; className?: string }) {
  return (
    <article className={cx('group relative border-b border-line py-[15px]', className)}>
      <h3 className="text-[16px] leading-[1.38] font-semibold tracking-[-0.005em] text-ink">
        <Link to={postHref(post)} className="title-link after:absolute after:inset-0 after:content-['']">
          {post.title}
        </Link>
      </h3>
      <Byline post={post} spread className="mt-[10px] text-[13.5px] [&_a]:text-muted [&_time]:text-muted" />
    </article>
  )
}

/** Horizontal item: thumbnail left, text right. Used on author pages and lists. */
export function PostListItem({ post, className }: { post: Post; className?: string }) {
  return (
    <article
      className={cx(
        'group relative grid grid-cols-[104px_1fr] gap-4 rounded-[1.4rem] border border-line bg-surface p-3 backdrop-blur-lg transition-[background-color,border-color] duration-300 hover:border-line-strong hover:bg-surface-2 sm:grid-cols-[168px_1fr] sm:gap-5',
        className,
      )}
    >
      <Cover cover={post.cover} rounded="rounded-[1rem]" className="aspect-[4/3]" />
      <div className="min-w-0 self-center">
        <Eyebrow to={topicHref(post.category)} className="relative z-10">
          {categoryLabel(post.category)}
        </Eyebrow>
        <h3 className="mt-1.5 text-[16px] leading-[1.35] font-bold tracking-[-0.01em] sm:text-[19px]">
          <Link to={postHref(post)} className="title-link after:absolute after:inset-0 after:content-['']">
            {post.title}
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[14.5px] leading-[1.55] text-muted max-sm:hidden">{post.dek}</p>
        <Byline post={post} className="mt-2" />
      </div>
    </article>
  )
}
