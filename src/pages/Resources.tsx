import { AnimatePresence, motion } from 'motion/react'
import { Download } from 'lucide-react'
import { useMemo, useState } from 'react'

import { ResourceCard, ResourceDownload } from '../components/Resource'
import { Button, Container, EmptyState, PageHeader, Pagination, Select, Tabs } from '../components/ui'
import { CATEGORIES, paginate, RESOURCE_TYPES, RESOURCES, type CategoryId, type Resource, type ResourceType } from '../data'
import { useMeta } from '../lib/meta'
import { useListParams } from '../lib/params'

const total = RESOURCES.reduce((n, r) => n + r.downloads, 0)

/**
 * Resources hub: free templates, guides, checklists, ebooks and toolkits.
 * Type tabs, topic and sort filters live in the URL. Cards open the demo
 * download dialog (components/Resource.tsx), which links the public sample
 * file directly — the form collects nothing real and gates nothing.
 */
export function Resources() {
  useMeta({ title: 'Free resources', description: 'Templates, guides, checklists and ebooks for marketing, sales, service and design teams. Free to download.' })
  const { params, setParams, page, hrefFor, update } = useListParams()
  const type = (params.get('type') as ResourceType | null) ?? null
  const topic = (params.get('topic') as CategoryId | null) ?? null
  const sort = params.get('sort') === 'newest' ? 'newest' : 'popular'
  const [active, setActive] = useState<Resource | null>(null)

  const inTopic = RESOURCES.filter((r) => !topic || r.category === topic)
  const filtered = useMemo(
    () =>
      inTopic
        .filter((r) => !type || r.type === type)
        .sort((a, b) => (sort === 'newest' ? b.date.localeCompare(a.date) : b.downloads - a.downloads)),
    [type, topic, sort], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const view = paginate(filtered, page)

  return (
    <Container className="pt-3 sm:pt-6">
      <PageHeader
        title="Resources"
        intro="Free templates, guides and checklists from our editors. Copy them, adapt them, ship faster."
      >
        <p className="mt-5 inline-flex items-center gap-2 text-[14.5px] text-muted">
          <Download className="size-4 text-accent" aria-hidden />
          <span>
            <strong className="font-bold text-ink tabular-nums">{RESOURCES.length}</strong> resources ·{' '}
            <strong className="font-bold text-ink tabular-nums">{new Intl.NumberFormat('en-US').format(total)}</strong> downloads
          </span>
        </p>
      </PageHeader>

      <div className="mt-5 rounded-[1.5rem] glass px-5 py-5 sm:px-7">
        <Tabs
          id="resources"
          label="Resource type"
          value={type}
          onChange={(id) => update((p) => (id ? p.set('type', id) : p.delete('type')))}
          items={[
            { id: null as ResourceType | null, label: 'All', count: inTopic.length },
            ...RESOURCE_TYPES.map((t) => ({ id: t.id as ResourceType | null, label: t.plural, count: inTopic.filter((r) => r.type === t.id).length })),
          ]}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] glass px-5 py-4 text-[14px] text-muted sm:px-7">
        <span aria-live="polite">
          {filtered.length} {filtered.length === 1 ? 'resource' : 'resources'}
          {view.pageCount > 1 && ` · page ${view.page} of ${view.pageCount}`}
        </span>
        <div className="flex items-center gap-2">
          <Select compact aria-label="Topic" value={topic ?? ''} onChange={(e) => update((p) => (e.target.value ? p.set('topic', e.target.value) : p.delete('topic')))}>
            <option value="">All topics</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </Select>
          <Select compact aria-label="Sort" value={sort} onChange={(e) => update((p) => (e.target.value === 'newest' ? p.set('sort', 'newest') : p.delete('sort')))}>
            <option value="popular">Most popular</option>
            <option value="newest">Newest</option>
          </Select>
        </div>
      </div>

      <div className="mt-5">
        {view.items.length ? (
          <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout" initial={false}>
              {view.items.map((r) => (
                <motion.div key={r.id} layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
                  <ResourceCard resource={r} onDownload={setActive} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <EmptyState
            title="No resources match"
            action={
              <Button variant="secondary" onClick={() => setParams(new URLSearchParams(), { replace: true, preventScrollReset: true })}>
                Show all resources
              </Button>
            }
          >
            There is nothing of that type in this topic yet. Try another type or topic.
          </EmptyState>
        )}
      </div>
      <Pagination page={view.page} pageCount={view.pageCount} hrefFor={hrefFor} className="mt-14" />
      <ResourceDownload resource={active} onClose={() => setActive(null)} />
    </Container>
  )
}
