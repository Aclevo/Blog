import { AnimatePresence, motion } from 'motion/react'
import { Check as CheckIcon, Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { NEWSLETTERS } from '../data'
import { cx } from '../lib/cx'
import { useUi } from '../lib/ui'
import { Dialog } from './Dialog'
import { Button, Check, Input } from './ui'

type Status = 'idle' | 'loading' | 'done' | 'error'

/** The one list the site has: a placeholder, not a running newsletter. */
const DEFAULT_LIST = NEWSLETTERS[0]?.id ?? ''

/** POSTs to the Worker's /api/subscribe. Shared by the modal and inline forms. */
export function useSubscribe() {
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')
  const subscribe = async (email: string, lists: string[]) => {
    setStatus('loading')
    setError('')
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, lists }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) throw new Error(data.error ?? 'Something went wrong. Try again.')
      setStatus('done')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.')
      setStatus('error')
    }
  }
  return { status, error, subscribe, reset: () => setStatus('idle') }
}

export function NewsletterModal() {
  const { newsletter, closeNewsletter } = useUi()
  return (
    <Dialog open={newsletter.open} onClose={closeNewsletter} labelledBy="newsletter-title">
      <ModalBody preselect={newsletter.preselect} onClose={closeNewsletter} />
    </Dialog>
  )
}

function ModalBody({ preselect, onClose }: { preselect?: string; onClose: () => void }) {
  const [email, setEmail] = useState('')
  const [lists, setLists] = useState<string[]>(preselect ? [preselect] : DEFAULT_LIST ? [DEFAULT_LIST] : [])
  const { status, error, subscribe } = useSubscribe()

  const toggle = (id: string) => setLists((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (lists.length) void subscribe(email, lists)
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {status === 'done' ? (
        <motion.div key="done" className="px-7 pt-12 pb-9 text-center sm:px-10" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <motion.div
            className="mx-auto grid size-16 place-items-center rounded-full bg-brand text-on-brand"
            initial={{ scale: 0.4 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 380, damping: 18 }}
          >
            <CheckIcon className="size-8" strokeWidth={2.6} />
          </motion.div>
          <h2 id="newsletter-title" className="mt-6 text-[26px] font-bold tracking-[-0.02em]">
            Demo complete
          </h2>
          <p className="mx-auto mt-2 max-w-[340px] text-[15.5px] leading-relaxed text-muted">
            Your address was validated, but no subscription was saved and no email was sent.
          </p>
          <Button className="mt-7" onClick={onClose} data-autofocus>
            Back to reading
          </Button>
        </motion.div>
      ) : (
        <motion.form key="form" onSubmit={submit} noValidate={false} className="px-6 pt-8 pb-7 sm:px-9 sm:pt-9" exit={{ opacity: 0, y: -8 }}>
          <span className="grid size-12 place-items-center rounded-card bg-accent-soft text-accent">
            <Mail className="size-6" />
          </span>
          <h2 id="newsletter-title" className="mt-5 text-[26px] leading-tight font-bold tracking-[-0.02em]">
            Get Aclevo Blog by email
          </h2>
          <p className="mt-2 text-[15.5px] leading-relaxed text-muted">
            There is no newsletter yet. This demo validates an address, saves no subscription and sends no email.
          </p>

          <fieldset className="mt-6 space-y-2.5">
            <legend className="sr-only">Newsletters</legend>
            {NEWSLETTERS.map((n) => {
              const on = lists.includes(n.id)
              return (
                <label
                  key={n.id}
                  className={cx(
                    'flex cursor-pointer items-start gap-3.5 rounded-card px-4 py-3.5 ring-1 transition-[box-shadow,background-color] duration-200 ring-inset has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent',
                    on ? 'bg-surface-2 ring-accent' : 'ring-line hover:ring-line-strong',
                  )}
                >
                  <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(n.id)} />
                  <Check checked={on} className="mt-0.5" />
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-[15.5px] font-semibold text-ink">{n.name}</span>
                      <span className="text-[13px] text-muted">{n.cadence}</span>
                    </span>
                    <span className="mt-0.5 block text-[14px] leading-snug text-muted">{n.description}</span>
                  </span>
                </label>
              )
            })}
          </fieldset>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <Input
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-label="Email address"
              invalid={status === 'error'}
              aria-describedby="newsletter-status"
            />
            <Button type="submit" size="lg" loading={status === 'loading'} disabled={!lists.length} className="sm:w-auto">
              Subscribe
            </Button>
          </div>
          <p id="newsletter-status" className={cx('mt-2.5 min-h-5 text-[13.5px]', status === 'error' ? 'font-medium text-danger' : 'text-muted')} role={status === 'error' ? 'alert' : undefined}>
            {status === 'error' ? error : !lists.length ? 'Choose at least one newsletter.' : `${lists.length} selected`}
          </p>
        </motion.form>
      )}
    </AnimatePresence>
  )
}

/** Full-width blue band with an inline email form. */
export function NewsletterBand() {
  const [email, setEmail] = useState('')
  const { status, error, subscribe } = useSubscribe()
  return (
    // Opaque, deeper stops: in the light theme the band sits on a light canvas,
    // so translucent stops washed the white copy out. `.on-dark` pins the
    // palette for the token-based controls inside.
    <section className="on-dark relative overflow-hidden rounded-[2rem] border border-white/20 bg-[linear-gradient(135deg,#4b3bf5,#1f4fb8)] px-6 py-10 text-white shadow-[0_32px_80px_-44px_rgb(9_14_46/0.5)] sm:px-10 sm:py-12">
      <svg aria-hidden className="pointer-events-none absolute -top-24 -right-20 h-[420px] w-[420px] opacity-25" viewBox="0 0 200 200">
        {[90, 70, 50, 30].map((r) => (
          <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="white" strokeWidth="1" />
        ))}
      </svg>
      <div className="relative grid items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="font-display text-[12.5px] tracking-[0.12em] text-white/80 uppercase">Aclevo Blog newsletter</p>
          <h2 className="mt-3 text-[29px] leading-[1.1] font-extrabold tracking-[-0.03em] sm:text-[36px]">A note when there is something worth sharing.</h2>
          <p className="mt-3 max-w-[520px] text-[16px] leading-relaxed text-white/85">
            No issues have been sent yet. This form is a demo: your address is not saved and no email is sent.
          </p>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          {status === 'done' ? (
            <motion.p key="ok" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 text-[18px] font-semibold">
              <span className="grid size-9 place-items-center rounded-full bg-white text-[#2b2f9e]">
                <CheckIcon className="size-5" strokeWidth={3} />
              </span>
              Demo complete. No subscription was saved.
            </motion.p>
          ) : (
            <motion.form
              key="form"
              exit={{ opacity: 0, y: -6 }}
              onSubmit={(e) => {
                e.preventDefault()
                if (DEFAULT_LIST) void subscribe(email, [DEFAULT_LIST])
              }}
            >
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Input
                  type="email"
                  required
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-label="Email address"
                  className="!border-transparent !bg-white !text-[#111] placeholder:!text-[#737373] focus:border-white focus:shadow-[0_0_0_4px_rgb(255_255_255/0.3)]"
                />
                <Button type="submit" size="lg" variant="inverse" loading={status === 'loading'}>
                  Subscribe
                </Button>
              </div>
              <p className="mt-2.5 min-h-5 text-[13.5px] text-white" role={status === 'error' ? 'alert' : undefined}>
                {status === 'error' ? error : 'Demo form. Addresses are not saved and no email is sent.'}
              </p>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}
