import { SlidersHorizontal, X } from 'lucide-react'
import { useMemo } from 'react'

import { PostGrid } from '../components/PostGrid'
import { Button, Chip, Container, EmptyState, PageHeader, Pagination, Select, Tabs } from '../components/ui'
import { allTags, byDateDesc, CATEGORIES, paginate, POSTS, type CategoryId } from '../data'
import { useMeta } from '../lib/meta'
import { useListParams } from '../lib/params'

/**
 * The blog: every post, filterable by category tab, tag chips and sort, all
 * kept in the URL (?category=ai&tag=Templates&sort=oldest&page=2) so any
 * filtered view can be linked to.
 */
export function Listing() {
  const { params, setParams, page, hrefFor, update } = useListParams()
  const category = params.get('category') as CategoryId | null
  const tags = params.getAll('tag')
  const sort = params.get('sort') === 'oldest' ? 'oldest' : 'newest'
  const activeCategory = CATEGORIES.find((c) => c.id === category)

  useMeta({ title: activeCategory ? `${activeCategory.label} articles` : 'Blog', description: activeCategory?.blurb })

  const filtered = useMemo(() => {
    const list = POSTS.filter((p) => (!category || p.category === category) && tags.every((t) => p.tags.includes(t))).sort(byDateDesc)
    return sort === 'oldest' ? list.reverse() : list
  }, [category, tags.join('|'), sort]) // eslint-disable-line react-hooks/exhaustive-deps
  const view = paginate(filtered, page)

  const toggleTag = (t: string) =>
    update((p) => {
      const cur = p.getAll('tag')
      p.delete('tag')
      ;(cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]).forEach((x) => p.append('tag', x))
    })
  const clear = () => setParams(new URLSearchParams(), { replace: true, preventScrollReset: true })

  return (
    <Container className="pt-3 sm:pt-6">
      <PageHeader
        title={activeCategory ? activeCategory.label : 'The Aclevo Blog'}
        intro={activeCategory ? activeCategory.blurb : 'Playbooks, research and examples for marketing, sales, service and design teams.'}
      />

      <div className="mt-5 rounded-[1.5rem] glass px-5 py-5 sm:px-7">
        <Tabs
          id="blog"
          label="Categories"
          value={category}
          onChange={(id) => update((p) => (id ? p.set('category', id) : p.delete('category')))}
          items={[{ id: null as CategoryId | null, label: 'All' }, ...CATEGORIES]}
        />
      </div>

      <div className="mt-3 flex flex-col gap-4 rounded-[1.5rem] glass px-5 py-5 sm:px-7 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-3">
          <SlidersHorizontal className="mt-3 size-4 shrink-0 text-muted" aria-hidden />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by tag">
            {allTags().map((t) => (
              <Chip key={t} active={tags.includes(t)} onClick={() => toggleTag(t)} className="h-10 px-3.5 text-[13.5px]">
                {t}
                {tags.includes(t) && <X className="-mr-1 size-3.5" aria-hidden />}
              </Chip>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3 text-[14px] text-muted">
          <span aria-live="polite">
            {filtered.length} {filtered.length === 1 ? 'post' : 'posts'}
            {view.pageCount > 1 && ` · page ${view.page} of ${view.pageCount}`}
          </span>
          <span className="h-4 w-px bg-line" />
          <Select compact aria-label="Sort" value={sort} onChange={(e) => update((p) => (e.target.value === 'oldest' ? p.set('sort', 'oldest') : p.delete('sort')))}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </Select>
        </div>
      </div>

      <div className="mt-8">
        {view.items.length ? (
          <PostGrid posts={view.items} page={view.page} />
        ) : (
          <EmptyState title="Nothing matches those filters" action={<Button variant="secondary" onClick={clear}>Clear all filters</Button>}>
            Try removing a tag or picking another topic.
          </EmptyState>
        )}
      </div>
      <Pagination page={view.page} pageCount={view.pageCount} hrefFor={hrefFor} className="mt-14" />
    </Container>
  )
}
