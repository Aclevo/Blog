import { ChevronDown, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { motion } from 'motion/react'
import {
  forwardRef,
  useId,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react'
import { Link } from 'react-router'

import { authorById, PHOTOS } from '../data'
import { cx } from '../lib/cx'
import { initials } from '../lib/format'

// ---------------------------------------------------------------------------
// Container: the page column. `content-shell` (styles.css) is the measure and
// gutter the nav, footer and player bar share, so every edge lines up.
// ---------------------------------------------------------------------------
export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('content-shell', className)}>{children}</div>
}

// ---------------------------------------------------------------------------
// Button. Variants: primary (brand blue), secondary (outlined), ghost,
// inverse (white on the brand band), danger. Sizes sm 36 / md 41 / lg 48.
// `loading` shows a spinner and disables it. buttonClass() styles links.
// ---------------------------------------------------------------------------
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'inverse' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-[linear-gradient(135deg,#5b4bff,#3f8dff)] text-ink shadow-[0_16px_36px_-18px_rgb(64_68_255/0.95),inset_0_1px_0_rgb(255_255_255/0.3)] hover:brightness-110',
  secondary: 'border border-line bg-surface text-ink backdrop-blur-xl hover:border-line-strong hover:bg-surface-2',
  ghost: 'text-ink-2 hover:bg-surface-2 hover:text-ink',
  // Solid white, so its hover stays white-tinted: a surface token here would
  // turn it translucent and leave navy text on the backdrop.
  inverse: 'bg-white text-[#2b2f9e] shadow-[0_14px_34px_-18px_rgb(9_14_46/0.8)] hover:bg-white/90',
  danger: 'border border-danger/40 bg-danger-soft text-danger hover:bg-danger/25',
}
const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-[14px] max-sm:h-10',
  md: 'h-[41px] px-[18px] text-[15.5px]',
  lg: 'h-12 px-6 text-[16px]',
}

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string) {
  return cx(
    'inline-flex shrink-0 select-none items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap',
    'transition-[background-color,box-shadow,transform,color] duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-55',
    variants[variant],
    sizes[size],
    className,
  )
}

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize; loading?: boolean }
>(function Button({ variant, size, className, type = 'button', loading, disabled, children, ...rest }, ref) {
  return (
    <button ref={ref} type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={buttonClass(variant, size, className)} {...rest}>
      {loading && <Spinner className="size-4.5" />}
      {children}
    </button>
  )
})

// ---------------------------------------------------------------------------
// IconButton: round, 40px (the mobile tap-target minimum). Always labelled.
// `outline` adds a hairline ring (share rail); `pressed` for toggles.
// ---------------------------------------------------------------------------
export const IconButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { label: string; outline?: boolean; pressed?: boolean }
>(function IconButton({ label, className, children, outline, pressed, ...rest }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={cx(
        'grid size-10 shrink-0 place-items-center rounded-full text-ink transition-[background-color,color,transform] duration-200 active:scale-90 disabled:pointer-events-none disabled:opacity-45',
        outline ? 'text-ink-2 ring-1 ring-line ring-inset hover:bg-white hover:text-[#2b2f9e]' : 'hover:bg-surface-2',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
})

export function Spinner({ className }: { className?: string }) {
  return <Loader2 aria-hidden className={cx('size-4 animate-spin', className)} />
}

/** The GitHub mark (lucide dropped brand icons, so it ships as a path). */
export function GithubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  )
}

// ---------------------------------------------------------------------------
// Inputs. Input is the bare control; Field adds label, hint and error and
// wires aria-describedby / aria-invalid. Select and Checkbox share the look.
// ---------------------------------------------------------------------------
const controlBase =
  'h-12 w-full rounded-control border bg-surface px-4 text-[15.5px] text-ink backdrop-blur-xl placeholder:text-faint transition-[border-color,box-shadow,background-color] duration-200 outline-none focus:border-line-strong focus:bg-surface-2 focus:shadow-[0_0_0_4px_rgb(255_255_255/0.16)] disabled:opacity-55'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(function Input(
  { className, invalid, ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cx(controlBase, invalid ? 'border-danger' : 'border-line-strong', className)}
      {...rest}
    />
  )
})

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { compact?: boolean }>(function Select(
  { className, compact, children, ...rest },
  ref,
) {
  return (
    <span className={cx('relative inline-flex', !compact && 'w-full', className)}>
      <select
        ref={ref}
        className={cx(
          'w-full cursor-pointer appearance-none rounded-control bg-surface text-ink outline-none backdrop-blur-xl',
          compact
            ? 'h-10 border border-line pr-8 pl-3 text-[14px] font-semibold hover:bg-surface-2 focus-visible:border-line-strong'
            : cx(controlBase, 'border-line-strong pr-10'),
        )}
        {...rest}
      >
        {children}
      </select>
      <ChevronDown aria-hidden className={cx('pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted', compact ? 'right-2.5' : 'right-4')} />
    </span>
  )
})

export function Field({
  label,
  hint,
  error,
  optional,
  children,
  className,
}: {
  label: string
  hint?: string
  error?: string
  optional?: boolean
  /** Receives the ids to put on the control. */
  children: (ids: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode
  className?: string
}) {
  const id = useId()
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between text-[14px] font-semibold text-ink">
        {label}
        {optional && <span className="text-[12.5px] font-medium text-faint">Optional</span>}
      </label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {error ? (
        <p id={`${id}-err`} role="alert" className="mt-1.5 text-[13.5px] font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[13.5px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

/** A visual checkbox around a real (visually hidden) input. */
export function Check({ checked, className }: { checked: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cx(
        'grid size-5 shrink-0 place-items-center rounded-[6px] transition-colors duration-200',
        checked ? 'bg-brand text-on-brand' : 'ring-1 ring-line-strong ring-inset',
        className,
      )}
    >
      <svg viewBox="0 0 16 16" className={cx('size-3.5 transition-transform duration-200', checked ? 'scale-100' : 'scale-0')} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3.5 8.5l3 3 6-7" />
      </svg>
    </span>
  )
}

export function Checkbox({ checked, onChange, children, className }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; className?: string }) {
  return (
    <label className={cx('group flex cursor-pointer items-start gap-3 text-[14.5px] leading-snug text-ink-2', className)}>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <Check checked={checked} className="mt-px peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent" />
      <span>{children}</span>
    </label>
  )
}

// ---------------------------------------------------------------------------
// Chip: a tag or filter pill. Pass `active` for the selected state.
// ChipLink is the same pill as a link (article tags, topic lists).
// ---------------------------------------------------------------------------
const chipBase =
  'inline-flex h-9 max-sm:h-10 items-center gap-1.5 rounded-full px-4 text-[14px] font-medium whitespace-nowrap transition-[background-color,color,box-shadow,transform] duration-200 active:scale-95 disabled:pointer-events-none disabled:opacity-50'
const chipIdle = 'border border-line bg-surface text-ink-2 hover:border-line-strong hover:bg-surface-2 hover:text-ink'
const chipOn = 'bg-white text-[#2b2f9e] shadow-[0_12px_28px_-16px_rgb(9_14_46/0.95)]'

export function Chip({ active, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button type="button" aria-pressed={active} className={cx(chipBase, active ? chipOn : chipIdle, className)} {...rest}>
      {children}
    </button>
  )
}

export function ChipLink({ to, children, className, tone = 'outline' }: { to: string; children: ReactNode; className?: string; tone?: 'outline' | 'soft' }) {
  return (
    <Link
      to={to}
      className={cx(
        chipBase,
        tone === 'soft' ? 'h-8 bg-surface px-3.5 text-[13.5px] text-ink-2 hover:bg-surface-2 hover:text-ink' : chipIdle,
        className,
      )}
    >
      {children}
    </Link>
  )
}

// ---------------------------------------------------------------------------
// Tabs: the underlined category tabs. The indicator slides between tabs.
// ---------------------------------------------------------------------------
export function Tabs<T extends string | null>({
  items,
  value,
  onChange,
  label,
  id,
}: {
  items: { id: T; label: string; count?: number }[]
  value: T
  onChange: (id: T) => void
  label: string
  /** Unique per page, so two tab bars don't share an indicator. */
  id: string
}) {
  return (
    <div className="relative border-b border-line pb-4">
      <div role="tablist" aria-label={label} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {items.map((t) => {
          const on = value === t.id
          return (
            <button
              key={t.label}
              role="tab"
              aria-selected={on}
              type="button"
              onClick={() => onChange(t.id)}
              className={cx(
                'relative flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[15px] font-semibold whitespace-nowrap transition-colors',
                on ? 'text-ink' : 'text-muted hover:bg-surface-2 hover:text-ink',
              )}
            >
              {on && (
                <motion.span
                  layoutId={`tab-${id}`}
                  className="absolute inset-0 rounded-full border border-line bg-surface"
                  transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                />
              )}
              <span className="relative flex items-center gap-1.5">
                {t.label}
                {t.count != null && <span className="text-[12.5px] font-medium text-faint tabular-nums">{t.count}</span>}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Small uppercase category label, links to the topic page. */
export function Eyebrow({ to, children, className }: { to?: string; children: ReactNode; className?: string }) {
  const cls = cx('font-display text-[12.5px] tracking-[0.1em] text-accent uppercase', className)
  return to ? (
    <Link to={to} className={cx(cls, 'hit-y hover:text-accent-hover')}>
      {children}
    </Link>
  ) : (
    <span className={cls}>{children}</span>
  )
}

// ---------------------------------------------------------------------------
// Badge: small status pill. Tones: neutral, accent, tip (green), warn, solid
// (on top of imagery).
// ---------------------------------------------------------------------------
const badgeTones = {
  neutral: 'border border-line bg-surface text-ink-2',
  accent: 'border border-line bg-surface text-accent',
  tip: 'bg-tip-soft text-tip',
  warn: 'bg-warn-soft text-warn',
  solid: 'bg-white text-[#232a6b] shadow-card',
  brand: 'bg-brand text-on-brand shadow-[0_10px_24px_-14px_rgb(9_14_46/0.9)]',
}
export function Badge({ tone = 'neutral', children, className }: { tone?: keyof typeof badgeTones; children: ReactNode; className?: string }) {
  return (
    <span className={cx('inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[12.5px] font-semibold whitespace-nowrap', badgeTones[tone], className)}>
      {children}
    </span>
  )
}

// ---------------------------------------------------------------------------
// Avatar: photo when the author has one, otherwise tinted initials.
// ---------------------------------------------------------------------------
export function Avatar({ authorId, size = 40, className }: { authorId: string; size?: number; className?: string }) {
  const a = authorById(authorId)
  if (!a) return null
  return (
    <span
      className={cx('relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-bold text-[#111]/75', className)}
      style={{ width: size, height: size, background: a.tone, fontSize: Math.round(size * 0.36) }}
      aria-hidden
    >
      {a.photo ? <img src={PHOTOS[a.photo]} alt="" className="absolute inset-0 size-full object-cover" /> : initials(a.name)}
    </span>
  )
}

export function SectionHeading({ title, action, className, as: Tag = 'h2' }: { title: string; action?: ReactNode; className?: string; as?: 'h2' | 'h3' }) {
  return (
    <div className={cx('flex items-end justify-between gap-4 border-b border-line pb-4', className)}>
      <Tag className="text-[23px] leading-tight font-extrabold tracking-[-0.02em]">{title}</Tag>
      {action}
    </div>
  )
}

/** "View all ->" style link used beside section headings. */
export function ArrowLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="group inline-flex min-h-10 items-center gap-1.5 text-[15px] font-semibold text-accent transition-colors hover:text-ink">
      {children}
      <ChevronRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
    </Link>
  )
}

// ---------------------------------------------------------------------------
// PageHeader: the title block at the top of index pages, a glass hero panel.
// ---------------------------------------------------------------------------
export function PageHeader({ eyebrow, title, intro, children, className }: { eyebrow?: ReactNode; title: ReactNode; intro?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <header className={cx('relative overflow-hidden rounded-[2rem] glass px-6 py-8 sm:px-10 sm:py-10', className)}>
      <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-surface blur-3xl" />
      <div className="relative max-w-[820px]">
        {eyebrow && <div className="mb-3">{eyebrow}</div>}
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="text-[34px] leading-[1.06] font-extrabold tracking-[-0.03em] text-balance sm:text-[48px]"
        >
          {title}
        </motion.h1>
        {intro && <p className="mt-3 max-w-[640px] text-[16.5px] leading-relaxed text-muted sm:text-[18px]">{intro}</p>}
        {children}
      </div>
    </header>
  )
}

// ---------------------------------------------------------------------------
// EmptyState: nothing to show, plus the way out.
// ---------------------------------------------------------------------------
export function EmptyState({ icon, title, children, action, className }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx('rounded-[1.6rem] border border-line bg-surface px-6 py-14 text-center backdrop-blur-xl', className)}>
      {icon && <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-surface text-ink-2">{icon}</div>}
      <p className="text-[18px] font-semibold text-ink">{title}</p>
      {children && <div className="mx-auto mt-1.5 max-w-[420px] text-[15px] leading-relaxed text-muted">{children}</div>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}

/** Thin progress bar (reading progress, episode position). value 0..1 */
export function ProgressBar({ value, className, label }: { value: number; className?: string; label?: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      className={cx('h-1 overflow-hidden rounded-full bg-surface', className)}
    >
      <div className="h-full origin-left rounded-full bg-[linear-gradient(90deg,#8fb4ff,#ffffff)] transition-transform duration-500 ease-out-soft" style={{ transform: `scaleX(${value})` }} />
    </div>
  )
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="inline-grid h-5 min-w-5 place-items-center rounded-[5px] bg-surface px-1 font-sans text-[11px] font-semibold text-ink-2 ring-1 ring-line">{children}</kbd>
}

// ---------------------------------------------------------------------------
// Pagination: real links (crawlable, middle-clickable) to ?page=N.
// ---------------------------------------------------------------------------
export function pageRange(page: number, count: number): (number | '…')[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1)
  const out: (number | '…')[] = [1]
  const lo = Math.max(2, page - 1)
  const hi = Math.min(count - 1, page + 1)
  if (lo > 2) out.push('…')
  for (let i = lo; i <= hi; i++) out.push(i)
  if (hi < count - 1) out.push('…')
  out.push(count)
  return out
}

export function Pagination({ page, pageCount, hrefFor, className }: { page: number; pageCount: number; hrefFor: (page: number) => string; className?: string }) {
  if (pageCount <= 1) return null
  const cell = 'inline-flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-[14.5px] font-semibold tabular-nums transition-[background-color,color,transform] duration-200 active:scale-95'
  const edge = (to: number, label: string, icon: ReactNode, disabled: boolean) =>
    disabled ? (
      <span className={cx(cell, 'gap-1 text-faint')} aria-disabled="true">
        {icon}
        <span className="max-sm:sr-only">{label}</span>
      </span>
    ) : (
      <Link to={hrefFor(to)} preventScrollReset className={cx(cell, 'gap-1 text-ink hover:bg-surface-2')} rel={label === 'Next' ? 'next' : 'prev'}>
        {icon}
        <span className="max-sm:sr-only">{label}</span>
      </Link>
    )
  return (
    <nav aria-label="Pagination" className={cx('flex items-center justify-center gap-1 rounded-[1.4rem] border border-line bg-surface px-3 py-2.5 backdrop-blur-xl', className)}>
      {edge(page - 1, 'Previous', <ChevronLeft className="size-4" />, page <= 1)}
      <ul className="flex items-center gap-1">
        {pageRange(page, pageCount).map((n, i) =>
          n === '…' ? (
            <li key={`gap${i}`} className="px-1 text-faint" aria-hidden>
              …
            </li>
          ) : (
            <li key={n}>
              <Link
                to={hrefFor(n)}
                preventScrollReset
                aria-current={n === page ? 'page' : undefined}
                aria-label={`Page ${n}`}
                className={cx(cell, n === page ? 'bg-white text-[#2b2f9e] shadow-[0_12px_28px_-16px_rgb(9_14_46/0.95)]' : 'text-ink-2 hover:bg-surface-2')}
              >
                {n}
              </Link>
            </li>
          ),
        )}
      </ul>
      {edge(page + 1, 'Next', <ChevronRight className="size-4" />, page >= pageCount)}
    </nav>
  )
}
