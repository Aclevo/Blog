import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Check as CheckIcon, Download, FileText } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'

import { categoryLabel, resourceTypeLabel, topicHref, type Resource } from '../data'
import { cx } from '../lib/cx'
import { downloadedStore, leadStore, type Lead } from '../lib/lead'
import { useStore } from '../lib/storage'
import { Cover } from './Cover'
import { Dialog } from './Dialog'
import { Badge, Button, Eyebrow, Field, Input, Select } from './ui'

const fmt = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

/** A downloadable resource: cover with type badge, title, format and a Download button. */
export function ResourceCard({ resource: r, onDownload, className }: { resource: Resource; onDownload: (r: Resource) => void; className?: string }) {
  const downloaded = useStore(downloadedStore).includes(r.id)
  return (
    <article
      className={cx(
        'group relative flex h-full flex-col rounded-[1.6rem] border border-line bg-surface p-3 shadow-[0_24px_60px_-42px_rgb(9_14_46/0.9)] backdrop-blur-xl transition-[background-color,border-color,transform] duration-300 hover:-translate-y-1 hover:border-line-strong hover:bg-surface-2',
        className,
      )}
    >
      <div className="relative">
        <Cover cover={r.cover} rounded="rounded-[1.1rem]" className="aspect-[16/9]" />
        <div className="absolute top-3 left-3 flex gap-1.5">
          <Badge tone="solid">
            <FileText className="size-3.5" /> {resourceTypeLabel(r.type)}
          </Badge>
          {r.isNew && <Badge tone="brand">New</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col px-2 pt-4 pb-1">
        <Eyebrow to={topicHref(r.category)}>{categoryLabel(r.category)}</Eyebrow>
        <h3 className="mt-2 text-[19px] leading-[1.3] font-bold tracking-[-0.01em] text-ink">{r.title}</h3>
        <p className="mt-2 line-clamp-3 flex-1 text-[15px] leading-[1.6] text-muted">{r.description}</p>
        <p className="mt-4 text-[13.5px] text-muted">
          {r.format} · {fmt.format(r.downloads)} downloads
        </p>
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
          <Button size="sm" variant={downloaded ? 'secondary' : 'primary'} onClick={() => onDownload(r)} className="h-10">
            {downloaded ? <CheckIcon className="size-4" /> : <Download className="size-4" />}
            {downloaded ? 'Download again' : 'Free download'}
            <span className="sr-only">: {r.title}</span>
          </Button>
          {r.post && (
            <Link to={`/blog/${r.post}`} className="group/l inline-flex min-h-10 items-center gap-1 text-[14px] font-semibold text-accent">
              Read the guide<span className="sr-only"> for {r.title}</span> <ArrowRight className="size-3.5 transition-transform duration-300 group-hover/l:translate-x-0.5" />
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}

type Status = 'idle' | 'loading' | 'done' | 'error'
type Errors = Partial<Record<'name' | 'email' | 'form', string>>

const ROLES = ['Marketing', 'Sales', 'Customer service', 'Design', 'Founder / leadership', 'Other']

/** Starts a browser download of a URL without leaving the page. */
function startDownload(url: string, filename: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}

/**
 * The sample-download dialog. The file itself is public (/api/resources/:id/file)
 * and downloads without asking anyone for anything, so this dialog says so and
 * links it directly. The form is a demo: it POSTs to the Worker, which validates
 * the details and echoes the same public link back, and the browser remembers
 * them only locally.
 */
export function ResourceDownload({ resource, onClose }: { resource: Resource | null; onClose: () => void }) {
  return (
    <Dialog open={!!resource} onClose={onClose} labelledBy="download-title">
      {resource && <DownloadBody key={resource.id} resource={resource} onClose={onClose} />}
    </Dialog>
  )
}

function DownloadBody({ resource: r, onClose }: { resource: Resource; onClose: () => void }) {
  const saved = useStore(leadStore)
  const [editing, setEditing] = useState(!saved)
  const [lead, setLead] = useState<Lead>(saved ?? { name: '', email: '', role: '' })
  const [status, setStatus] = useState<Status>('idle')
  const [errors, setErrors] = useState<Errors>({})
  const [file, setFile] = useState<{ url: string; filename: string } | null>(null)
  const fileUrl = `/api/resources/${r.id}/file`

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const next: Errors = {}
    if (!lead.name.trim()) next.name = 'Tell us your name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email.trim())) next.email = 'Enter a valid email address.'
    setErrors(next)
    if (next.name || next.email) return
    setStatus('loading')
    try {
      const res = await fetch(`/api/resources/${r.id}/download`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(lead),
      })
      const data = (await res.json().catch(() => ({}))) as { url?: string; filename?: string; error?: string; field?: 'name' | 'email' }
      if (!res.ok || !data.url) {
        setErrors(data.field ? { [data.field]: data.error } : { form: data.error ?? 'Something went wrong. Try again.' })
        setStatus('error')
        return
      }
      leadStore.set({ name: lead.name.trim(), email: lead.email.trim(), role: lead.role })
      downloadedStore.set((ids) => [...new Set([...ids, r.id])])
      setFile({ url: data.url, filename: data.filename ?? r.file.name })
      setStatus('done')
      startDownload(data.url, data.filename ?? r.file.name)
    } catch {
      setErrors({ form: 'Network error. Check your connection and try again.' })
      setStatus('error')
    }
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {status === 'done' && file ? (
        <motion.div key="done" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="px-7 pt-12 pb-9 text-center sm:px-10">
          <motion.div className="mx-auto grid size-16 place-items-center rounded-full bg-tip text-[#04301f]" initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }}>
            <Download className="size-7" strokeWidth={2.4} />
          </motion.div>
          <h2 id="download-title" className="mt-6 text-[24px] font-bold tracking-[-0.02em]">
            Your download has started
          </h2>
          <p className="mx-auto mt-2 max-w-[360px] text-[15.5px] leading-relaxed text-muted">
            <span className="font-semibold text-ink">{file.filename}</span>. No email was sent.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-2.5">
            <a href={file.url} download={file.filename} className="inline-flex h-[41px] items-center gap-2 rounded-control border border-line bg-surface px-[18px] text-[15.5px] font-semibold text-ink backdrop-blur-xl hover:bg-surface-2">
              <Download className="size-4" /> Download again
            </a>
            <Button onClick={onClose} data-autofocus>
              Done
            </Button>
          </div>
        </motion.div>
      ) : (
        <motion.form key="form" onSubmit={submit} noValidate exit={{ opacity: 0, y: -8 }} className="px-6 pt-8 pb-7 sm:px-9 sm:pt-9">
          <div className="flex items-center gap-3.5 pr-10">
            <Cover cover={r.cover} rounded="rounded-[10px]" className="size-14 shrink-0" />
            <div className="min-w-0">
              <p className="text-[12px] font-bold tracking-[0.08em] text-accent uppercase">
                Free {resourceTypeLabel(r.type).toLowerCase()} · {r.format}
              </p>
              <h2 id="download-title" className="mt-1 text-[21px] leading-tight font-bold tracking-[-0.015em]">
                {r.title}
              </h2>
            </div>
          </div>

          {!editing && saved ? (
            <div className="mt-6 rounded-2xl border border-line bg-surface p-4">
              <p className="text-[15px] text-ink-2">
                Download as <span className="font-semibold text-ink">{saved.email}</span>
              </p>
              <button type="button" onClick={() => setEditing(true)} className="mt-1 min-h-10 text-[14px] font-semibold text-accent hover:underline">
                Not you? Use different details
              </button>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              <p className="text-[14.5px] leading-relaxed text-muted">
                Demo form: the sample file is public and downloads without these details. They are remembered only in this browser.
              </p>
              <Field label="Full name" error={errors.name}>
                {(ids) => <Input {...ids} invalid={!!errors.name} autoComplete="name" value={lead.name} onChange={(e) => setLead({ ...lead, name: e.target.value })} placeholder="Alex Rivera" data-autofocus />}
              </Field>
              <Field label="Work email" error={errors.email}>
                {(ids) => <Input {...ids} invalid={!!errors.email} type="email" autoComplete="email" value={lead.email} onChange={(e) => setLead({ ...lead, email: e.target.value })} placeholder="you@company.com" />}
              </Field>
              <Field label="Your team" optional>
                {(ids) => (
                  <Select {...ids} value={lead.role} onChange={(e) => setLead({ ...lead, role: e.target.value })}>
                    <option value="">Choose one</option>
                    {ROLES.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>
          )}

          {errors.form && (
            <p role="alert" className="mt-4 rounded-control bg-danger-soft px-3.5 py-2.5 text-[14px] font-medium text-danger">
              {errors.form}
            </p>
          )}
          <Button type="submit" size="lg" loading={status === 'loading'} className="mt-6 w-full" data-autofocus={!editing || undefined}>
            {status !== 'loading' && <Download className="size-4.5" />} {status === 'loading' ? 'Preparing your file' : 'Get the free download'}
          </Button>
          <p className="mt-3 text-center text-[12.5px] leading-relaxed text-muted">
            Public sample download: no subscription is saved and no email is sent.{' '}
            <a href={fileUrl} download={r.file.name} className="font-semibold text-accent hover:underline">
              Download without the form
            </a>
            .
          </p>
        </motion.form>
      )}
    </AnimatePresence>
  )
}
