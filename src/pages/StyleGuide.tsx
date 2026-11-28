import { motion } from 'motion/react'
import { ArrowRight, Bell, Bookmark, Mail, RotateCcw, Search } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

import { Blocks } from '../components/Blocks'
import { BookmarkButton } from '../components/BookmarkButton'
import { Cover } from '../components/Cover'
import { Dialog } from '../components/Dialog'
import { NewsletterBand } from '../components/Newsletter'
import { EpisodeRow, Equalizer, PlayButton } from '../components/Podcast'
import { Byline, PostCard, PostListItem, PostRow } from '../components/PostCard'
import { ResourceCard, ResourceDownload } from '../components/Resource'
import { ThemeToggle } from '../components/ThemeToggle'
import { Toc } from '../components/Toc'
import {
  ArrowLink,
  Avatar,
  Badge,
  Button,
  Checkbox,
  Chip,
  ChipLink,
  Container,
  EmptyState,
  Eyebrow,
  Field,
  IconButton,
  Input,
  Kbd,
  PageHeader,
  Pagination,
  ProgressBar,
  SectionHeading,
  Select,
  Spinner,
  Tabs,
  type ButtonVariant,
} from '../components/ui'
import { EPISODES, POSTS, RESOURCES, type Block, type Post, type Resource } from '../data'
import { cx } from '../lib/cx'
import { useMeta } from '../lib/meta'
import { DUR, EASE_IN_OUT, EASE_OUT } from '../lib/motion'
import { useListParams } from '../lib/params'
import { saveProgress } from '../lib/reading'
import { useUi } from '../lib/ui'

/*
  /styleguide: the design system, rendered live by the real components.
  Every component in src/components appears here with its variants and
  states. Hover, focus and pressed states are forced with data-force so
  they can be seen side by side; everything is also interactive.
*/

const SECTIONS = [
  ['colors', 'Colour'],
  ['type', 'Type scale'],
  ['spacing', 'Spacing'],
  ['layout', 'Layout'],
  ['radii', 'Radii'],
  ['shadows', 'Elevation'],
  ['motion', 'Motion'],
  ['themes', 'Themes'],
  ['buttons', 'Buttons'],
  ['inputs', 'Inputs & fields'],
  ['chips', 'Chips, tabs, badges'],
  ['identity', 'Eyebrow, avatar, headings'],
  ['covers', 'Covers'],
  ['cards', 'Post cards'],
  ['blocks', 'Article blocks'],
  ['feedback', 'Feedback & states'],
  ['navigation', 'Pagination'],
  ['overlays', 'Dialogs & toasts'],
  ['resources', 'Resources'],
  ['podcast', 'Podcast'],
  ['bands', 'Bands'],
] as const

const COLORS: [string, string][] = [
  ['bg', 'Page canvas'],
  ['elevated', 'Cards, dialogs, inputs'],
  ['surface', 'Quiet panels, footer'],
  ['surface-2', 'Hover fills, tracks'],
  ['ink', 'Headlines, primary text'],
  ['ink-2', 'Body on surfaces'],
  ['ink-3', 'Idle nav links'],
  ['prose', 'Article paragraphs'],
  ['muted', 'Secondary text'],
  ['faint', 'Dates, meta (AA on bg)'],
  ['line', 'Hairlines'],
  ['line-strong', 'Input borders'],
  ['brand', 'Primary fills (both themes)'],
  ['brand-hover', 'Primary hover'],
  ['on-brand', 'Text on brand'],
  ['accent', 'Links, eyebrows, indicators'],
  ['accent-hover', 'Link hover'],
  ['accent-soft', 'Info callout, selection'],
  ['tip', 'Success, tip callout'],
  ['tip-soft', 'Tip background'],
  ['warn', 'Warning callout'],
  ['warn-soft', 'Warning background'],
  ['danger', 'Errors, destructive'],
  ['danger-soft', 'Error background'],
  ['code', 'Code blocks, episode card'],
]

const TYPE: { name: string; spec: string; cls: string; sample: string }[] = [
  { name: 'Topic display', spec: '56 / 1.04 · 700 · -0.03em', cls: 'text-[56px] leading-[1.04] font-bold tracking-[-0.03em]', sample: 'Marketing' },
  { name: 'Article title', spec: '48 / 1.06 · 700 · -0.025em', cls: 'text-[48px] leading-[1.06] font-bold tracking-[-0.025em]', sample: 'Humans with AI' },
  { name: 'Page title', spec: '46 / 1.08 · 700 · -0.025em', cls: 'text-[46px] leading-[1.08] font-bold tracking-[-0.025em]', sample: 'Resources' },
  { name: 'Hero headline', spec: '45 / 1.04 · 700 · -0.012em', cls: 'text-[45px] leading-[1.04] font-bold tracking-[-0.012em]', sample: 'The future of marketing' },
  { name: 'Article h2', spec: '30 / 1.2 · 700 · -0.02em', cls: 'text-[30px] leading-[1.2] font-bold tracking-[-0.02em]', sample: 'Start with tokens' },
  { name: 'Section heading', spec: '24 / 1.25 · 600 · -0.01em', cls: 'text-[24px] leading-tight font-semibold tracking-[-0.01em]', sample: 'Featured Posts' },
  { name: 'Card title (lg)', spec: '24 / 1.22 · 700', cls: 'text-[24px] leading-[1.22] font-bold tracking-[-0.01em]', sample: 'Design systems at scale' },
  { name: 'Card title', spec: '18 / 1.32 · 700', cls: 'text-[18px] leading-[1.32] font-bold tracking-[-0.01em]', sample: 'How to create a sales plan' },
  { name: 'Lead', spec: '18.5 / 1.5 · 400 · muted', cls: 'text-[18.5px] leading-[1.5] text-muted', sample: "Aclevo's CMO breaks down the new Loop playbook." },
  { name: 'Prose', spec: '18 / 1.75 · 400 · prose', cls: 'text-[18px] leading-[1.75] text-prose', sample: 'Start small, measure honestly, and write it down.' },
  { name: 'Rail title', spec: '16.5 / 1.36 · 600', cls: 'text-[16.5px] leading-[1.36] font-semibold', sample: "Here's how marketers are using AI" },
  { name: 'UI body', spec: '15.5 / 1.6 · 400–600', cls: 'text-[15.5px] leading-[1.6]', sample: 'Pick your newsletters. Free, and one click to unsubscribe.' },
  { name: 'Small', spec: '14 / 1.5 · 400–600', cls: 'text-[14px]', sample: 'Jessica Martinez  2/15/26' },
  { name: 'Meta', spec: '13.5 / 1.4 · 400 · muted', cls: 'text-[13.5px] text-muted', sample: 'Google Sheets · 48K downloads' },
  { name: 'Eyebrow', spec: '12 · 700 · +0.08em · caps', cls: 'text-[12px] font-bold tracking-[0.08em] text-accent uppercase', sample: 'Marketing' },
  { name: 'Mono', spec: 'JetBrains Mono 13.5 / 1.7', cls: 'font-mono text-[13.5px] leading-[1.7]', sample: '--color-accent: #0b6cf2;' },
]

const SPACING = [1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 24]
const RADII: [string, string, string][] = [
  ['control', '12px · buttons, inputs', 'rounded-control'],
  ['card', '20px · cards, callouts', 'rounded-card'],
  ['media', '22px · covers, panels', 'rounded-media'],
  ['dialog', '28px · dialogs, bands', 'rounded-dialog'],
  ['full', 'pills, chips, avatars', 'rounded-full'],
]
const SHADOWS: [string, string, string][] = [
  ['card', 'Resting cards, hover lift', 'shadow-card'],
  ['nav', 'Header once scrolled', 'shadow-nav'],
  ['player', 'Sticky mini player', 'shadow-player'],
  ['pop', 'Dialogs, toasts, menus', 'shadow-pop'],
]

const SAMPLE_BLOCKS: Block[] = [
  { type: 'h2', text: 'Sample heading' },
  { type: 'p', text: 'Paragraph text with **bold**, `inline code` and [a link](https://example.com).' },
  { type: 'quote', text: 'We automated the typing, not the thinking.', cite: 'Guest, Loop Ep. 42' },
  { type: 'h3', text: 'A smaller heading' },
  { type: 'list', items: ['Unordered item one', 'Unordered item two'] },
  { type: 'list', ordered: true, items: ['Ordered step', 'Another step'] },
  { type: 'stat', items: [{ value: '84%', label: 'screens on-system' }, { value: '12', label: 'teams' }, { value: '400', label: 'components' }] },
  { type: 'callout', tone: 'info', title: 'Info', text: 'Neutral context, methodology, definitions.' },
  { type: 'callout', tone: 'tip', title: 'Tip', text: 'A shortcut or best practice.' },
  { type: 'callout', tone: 'warning', title: 'Warning', text: 'Something that will bite if ignored.' },
  { type: 'code', lang: 'css', filename: 'tokens.css', code: '@theme inline {\n  --color-accent: var(--accent); /* swaps in dark mode */\n  --radius-card: 12px;\n}' },
]

export function StyleGuide() {
  useMeta({ title: 'Style guide', description: 'The Aclevo Blog design system: tokens and every component, rendered live.' })
  return (
    <Container className="pt-3 sm:pt-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageHeader eyebrow={<Eyebrow>Design system</Eyebrow>} title="Style guide" intro="Tokens and every component, rendered by the real code. Hover, focus and pressed states are pinned so you can compare them; everything is also live." />
        <div className="flex shrink-0 items-center gap-2 rounded-full border border-line bg-surface py-1 pr-1 pl-4 text-[14px] font-semibold backdrop-blur-xl">
          Theme <ThemeToggle />
        </div>
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Style guide sections" className="hidden lg:block">
          <ul className="sticky top-28 space-y-0.5 border-l border-line text-[14px]">
            {SECTIONS.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="-ml-px block border-l-2 border-transparent py-1.5 pl-4 text-muted transition-colors hover:border-ink hover:text-ink">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 space-y-24">
          <Tokens />
          <Components />
        </div>
      </div>
    </Container>
  )
}

// ---------------------------------------------------------------------------
// Layout helpers for this page.
// ---------------------------------------------------------------------------
function Section({ id, title, notes, children }: { id: string; title: string; notes?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28">
      <SectionHeading title={title} />
      {notes && <div className="mt-4 max-w-[720px] text-[15px] leading-relaxed text-muted [&_code]:rounded [&_code]:bg-surface-2 [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.86em] [&_code]:text-ink-2">{notes}</div>}
      <div className="mt-8 space-y-8">{children}</div>
    </section>
  )
}

function Specimen({ label, children, className, pad = true }: { label: string; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <figure className="min-w-0">
      <figcaption className="mb-2.5 text-[12px] font-bold tracking-[0.08em] text-muted uppercase">{label}</figcaption>
      <div className={cx('rounded-card ring-1 ring-line ring-inset', pad && 'p-5 sm:p-6', className)}>{children}</div>
    </figure>
  )
}

function State({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2">
      {children}
      <span className="text-[12px] text-muted">{label}</span>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Tokens
// ---------------------------------------------------------------------------
function Swatches({ theme }: { theme: 'light' | 'dark' }) {
  const ref = useRef<HTMLDivElement>(null)
  const [hex, setHex] = useState<Record<string, string>>({})
  useLayoutEffect(() => {
    const cs = getComputedStyle(ref.current!)
    setHex(Object.fromEntries(COLORS.map(([n]) => [n, cs.getPropertyValue(`--${n}`).trim()])))
  }, [])
  return (
    <div ref={ref} data-theme={theme} className="rounded-card bg-bg p-4 text-ink ring-1 ring-line sm:p-5">
      <p className="mb-4 text-[13px] font-bold tracking-[0.08em] text-muted uppercase">{theme}</p>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
        {COLORS.map(([name, use]) => (
          <li key={name} className="min-w-0">
            <div className="h-14 rounded-control ring-1 ring-line ring-inset" style={{ background: `var(--${name})` }} />
            <p className="mt-1.5 truncate text-[13px] font-semibold">{name}</p>
            <p className="font-mono text-[12px] text-muted">{hex[name] ?? ''}</p>
            <p className="text-[12px] leading-snug text-muted">{use}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

function MotionDemo() {
  const [run, setRun] = useState(0)
  const rows: { name: string; spec: string; transition: object }[] = [
    { name: 'fast', spec: `${DUR.fast * 1000}ms · ease-out-soft`, transition: { duration: DUR.fast, ease: EASE_OUT } },
    { name: 'base', spec: `${DUR.base * 1000}ms · ease-out-soft`, transition: { duration: DUR.base, ease: EASE_OUT } },
    { name: 'slow', spec: `${DUR.slow * 1000}ms · ease-out-soft`, transition: { duration: DUR.slow, ease: EASE_OUT } },
    { name: 'slower', spec: `${DUR.slower * 1000}ms · ease-out-soft`, transition: { duration: DUR.slower, ease: EASE_OUT } },
    { name: 'in-out', spec: `${DUR.slow * 1000}ms · ease-in-out-soft`, transition: { duration: DUR.slow, ease: EASE_IN_OUT } },
    { name: 'spring', spec: 'stiffness 380 · damping 32', transition: { type: 'spring', stiffness: 380, damping: 32 } },
  ]
  return (
    <Specimen label="Durations and easings">
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.name} className="grid grid-cols-[88px_1fr] items-center gap-4 sm:grid-cols-[88px_190px_1fr]">
            <span className="text-[14px] font-semibold">{r.name}</span>
            <span className="font-mono text-[12.5px] text-muted max-sm:hidden">{r.spec}</span>
            <div className="relative h-8 rounded-full bg-surface">
              <motion.span
                key={run}
                className="absolute top-1 left-1 size-6 rounded-full bg-brand"
                initial={{ left: '4px' }}
                animate={{ left: 'calc(100% - 28px)' }}
                transition={r.transition}
              />
            </div>
          </div>
        ))}
      </div>
      <Button variant="secondary" size="sm" className="mt-5 h-10" onClick={() => setRun((n) => n + 1)}>
        <RotateCcw className="size-4" /> Replay
      </Button>
      <p className="mt-3 text-[13.5px] text-muted">With “reduce motion” on, these jump straight to the end: MotionConfig respects the OS setting, and CSS transitions collapse to 0.01ms.</p>
    </Specimen>
  )
}

function Tokens() {
  return (
    <>
      <Section
        id="colors"
        title="Colour"
        notes={
          <p>
            Raw tokens live in <code>styles.css</code> as <code>--bg</code>, <code>--ink</code>... in a light block and a <code>[data-theme='dark']</code> block. <code>@theme inline</code> maps them to utilities
            (<code>bg-bg</code>, <code>text-ink</code>), so any element with <code>data-theme</code> re-themes its subtree. Use <code>brand</code> for filled buttons (white text in both themes) and <code>accent</code> for
            links and indicators (lighter in dark mode for contrast).
          </p>
        }
      >
        <div className="grid gap-4 xl:grid-cols-2">
          <Swatches theme="light" />
          <Swatches theme="dark" />
        </div>
      </Section>

      <Section id="type" title="Type scale" notes={<p>Manrope (one variable file, 200–800) for text and headings; Anta for the wordmark, navigation and small caps labels; JetBrains Mono 400 for code. All three are self-hosted from <code>/fonts</code> and preloaded, so there is no third-party stylesheet in the critical path. Sizes are exact pixels taken from the reference, not a ratio scale.</p>}>
        <div className="divide-y divide-line rounded-card ring-1 ring-line ring-inset">
          {TYPE.map((t) => (
            <div key={t.name} className="grid gap-2 px-5 py-4 sm:grid-cols-[170px_1fr] sm:items-baseline sm:gap-6">
              <div>
                <p className="text-[14px] font-semibold">{t.name}</p>
                <p className="font-mono text-[12px] text-muted">{t.spec}</p>
              </div>
              <p className={cx('min-w-0 truncate max-sm:text-[28px]', t.cls)}>{t.sample}</p>
            </div>
          ))}
        </div>
        <Specimen label="Weights">
          <div className="flex flex-wrap gap-x-8 gap-y-3 text-[22px]">
            {[400, 500, 600, 700, 800].map((w) => (
              <span key={w} style={{ fontWeight: w }}>
                Aa {w}
              </span>
            ))}
          </div>
        </Specimen>
      </Section>

      <Section id="spacing" title="Spacing" notes={<p>Tailwind’s 4px grid. Page gutter: 16 / 24 / 32px, built into the shared shell. Section rhythm: 96px between home sections, 48px between cards in a grid.</p>}>
        <Specimen label="Scale (×4px)">
          <div className="space-y-2">
            {SPACING.map((n) => (
              <div key={n} className="flex items-center gap-4">
                <span className="w-16 font-mono text-[12.5px] text-muted">{n * 4}px</span>
                <span className="h-3 rounded-sm bg-accent" style={{ width: n * 4 }} />
                <span className="font-mono text-[12.5px] text-muted">{n}</span>
              </div>
            ))}
          </div>
        </Specimen>
      </Section>

      <Section
        id="layout"
        title="Layout"
        notes={
          <p>
            One shell, one gutter. <code>.content-shell</code> is the measure and inner gutter the nav, footer, page column and player bar all share, so their edges line up at every width.
            Inside a panel, <code>.panel-gutter</code> gives the article headline, cover and prose the same left edge. The article grid adds its columns only where they fit beside the prose.
          </p>
        }
      >
        <Specimen label="The shell">
          <dl className="grid gap-3 text-[14px] sm:grid-cols-[190px_1fr]">
            {[
              ['.content-shell width', 'min(100%, max(72rem, 70vw)) — full below 1168px, 1152px to 1646px, then 70vw'],
              ['.content-shell gutter', '16px · 24px ≥40rem · 32px ≥64rem'],
              ['.panel-gutter', '20px · 32px ≥40rem (inside a glass panel)'],
              ['article grid', '64px · 1fr (720px max) · 240px, 40px gaps, 1168px cap'],
              ['share rail', 'vertical column at ≥1792px (3xl); inline row below that'],
            ].map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="font-mono text-[12.5px] text-muted">{k}</dt>
                <dd className="min-w-0">{v}</dd>
              </div>
            ))}
          </dl>
        </Specimen>
        <Specimen label="Article grid at ≥1792px (proportions to scale)">
          <div className="grid grid-cols-[64fr_720fr_240fr] gap-2 text-center text-[12.5px] font-semibold">
            <div className="grid place-items-center rounded-[8px] bg-surface-2 py-8 ring-1 ring-line ring-inset">64</div>
            <div className="grid place-items-center rounded-[8px] bg-accent-soft py-8 text-accent ring-1 ring-line ring-inset">prose · 720 max</div>
            <div className="grid place-items-center rounded-[8px] bg-surface-2 py-8 ring-1 ring-line ring-inset">240</div>
          </div>
          <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
            Below 1792px the rail sits inline under the article, so the prose never narrows to make room for it. That is the trade-off that keeps the reading column at 720px from 1168px up.
          </p>
        </Specimen>
      </Section>

      <Section id="radii" title="Radii">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {RADII.map(([name, use, cls]) => (
            <div key={name}>
              <div className={cx('aspect-square bg-surface-2 ring-1 ring-line', cls)} />
              <p className="mt-2 text-[14px] font-semibold">{name}</p>
              <p className="text-[12.5px] text-muted">{use}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="shadows" title="Elevation" notes={<p>Panels are translucent and blurred (the <code>glass</code> and <code>glass-soft</code> utilities); shadows are tinted with <code>--shadow-color</code>, which deepens in the dark theme so elevation still reads.</p>}>
        <div className="grid grid-cols-2 gap-6 rounded-[1.4rem] border border-line bg-surface p-6 sm:grid-cols-4">
          {SHADOWS.map(([name, use, cls]) => (
            <div key={name}>
              <div className={cx('h-24 rounded-card border border-line bg-[var(--glass)]', cls)} />
              <p className="mt-3 text-[14px] font-semibold">shadow-{name}</p>
              <p className="text-[12.5px] text-muted">{use}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        id="motion"
        title="Motion"
        notes={
          <p>
            CSS: <code>--dur-fast|base|slow|slower</code> and <code>ease-out-soft</code>. JS: <code>lib/motion.ts</code> exports the same values plus <code>rise(i)</code> for staggered entrances. Hover lifts use 200–300ms;
            entrances 550–600ms; page transitions 260ms.
          </p>
        }
      >
        <MotionDemo />
      </Section>

      <Section id="themes" title="Themes" notes={<p>The same components inside a forced light and a forced dark subtree. The site toggle (sun/moon in the header) swaps the whole page and is remembered in localStorage; until it is used the OS preference applies.</p>}>
        <div className="grid gap-4 xl:grid-cols-2">
          {(['light', 'dark'] as const).map((t) => (
            <div key={t} data-theme={t} className="rounded-card bg-bg p-5 text-ink ring-1 ring-line">
              <p className="mb-4 text-[13px] font-bold tracking-[0.08em] text-muted uppercase">{t}</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm">Primary</Button>
                <Button size="sm" variant="secondary">
                  Secondary
                </Button>
                <Chip active>Active</Chip>
                <Chip>Chip</Chip>
                <Badge tone="accent">Badge</Badge>
              </div>
              <div className="mt-5 max-w-[420px]">
                <PostRow post={at(0)} />
              </div>
              <div className="prose-body mt-2">
                <Blocks blocks={[{ type: 'callout', tone: 'tip', title: 'Tip', text: 'Callouts keep their meaning in both themes.' }]} />
              </div>
            </div>
          ))}
        </div>
      </Section>
    </>
  )
}

// ---------------------------------------------------------------------------
// Components
// ---------------------------------------------------------------------------
const VARIANTS: ButtonVariant[] = ['primary', 'secondary', 'ghost', 'danger']

/*
  Specimens are chosen by position, never by slug: swapping the sample content
  for a real archive must not break the style guide.
*/
const at = (i: number): Post => POSTS[i] ?? POSTS[0]
const podcastSample = (): Post => POSTS.find((p) => p.section === 'podcasts') ?? POSTS[0]

function Components() {
  const { toast } = useUi()
  const { page, hrefFor } = useListParams()
  const [dialog, setDialog] = useState(false)
  const [sampleDownload, setSampleDownload] = useState<Resource | null>(null)
  const [tab, setTab] = useState<string | null>(null)
  const [chips, setChips] = useState<string[]>(['AI'])
  const [check, setCheck] = useState(true)
  const [email, setEmail] = useState('')
  const sample = at(0)
  const podcastPost = podcastSample()

  return (
    <>
      <Section
        id="buttons"
        title="Buttons"
        notes={
          <p>
            <code>Button</code> variants: primary (one per view), secondary, ghost, danger (destructive confirm), inverse (on the brand band). Sizes sm 36 / md 41 / lg 48. <code>loading</code> shows a spinner and disables. Use{' '}
            <code>buttonClass()</code> to style a link as a button. <code>IconButton</code> is always 40px and labelled.
          </p>
        }
      >
        <Specimen label="Variants × states">
          <div className="space-y-6">
            {VARIANTS.map((v) => (
              <div key={v} className="flex flex-wrap items-start gap-4">
                <span className="w-20 pt-2.5 text-[13px] font-semibold text-muted capitalize">{v}</span>
                <State label="default">
                  <Button variant={v}>Subscribe</Button>
                </State>
                <State label="hover">
                  <Button variant={v} data-force="hover">
                    Subscribe
                  </Button>
                </State>
                <State label="focus-visible">
                  <Button variant={v} data-force="focus">
                    Subscribe
                  </Button>
                </State>
                <State label="pressed">
                  <Button variant={v} data-force="active">
                    Subscribe
                  </Button>
                </State>
                <State label="disabled">
                  <Button variant={v} disabled>
                    Subscribe
                  </Button>
                </State>
                <State label="loading">
                  <Button variant={v} loading>
                    Subscribe
                  </Button>
                </State>
              </div>
            ))}
          </div>
        </Specimen>
        <div className="grid gap-6 md:grid-cols-2">
          <Specimen label="Sizes">
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm">Small</Button>
              <Button size="md">Medium</Button>
              <Button size="lg">
                Large <ArrowRight className="size-4" />
              </Button>
            </div>
          </Specimen>
          <Specimen label="Inverse (on brand)" className="bg-brand">
            <div className="flex flex-wrap gap-3">
              <Button variant="inverse">Subscribe</Button>
              <Button variant="inverse" data-force="hover">
                Hover
              </Button>
              <Button variant="inverse" loading>
                Loading
              </Button>
            </div>
          </Specimen>
        </div>
        <Specimen label="IconButton">
          <div className="flex flex-wrap items-start gap-5">
            <State label="default">
              <IconButton label="Search">
                <Search className="size-5" />
              </IconButton>
            </State>
            <State label="hover">
              <IconButton label="Search (hover)" data-force="hover">
                <Search className="size-5" />
              </IconButton>
            </State>
            <State label="focus">
              <IconButton label="Search (focus)" data-force="focus">
                <Search className="size-5" />
              </IconButton>
            </State>
            <State label="outline">
              <IconButton outline label="Email">
                <Mail className="size-4.5" />
              </IconButton>
            </State>
            <State label="outline hover">
              <IconButton outline label="Email (hover)" data-force="hover">
                <Mail className="size-4.5" />
              </IconButton>
            </State>
            <State label="disabled">
              <IconButton label="Notifications" disabled>
                <Bell className="size-5" />
              </IconButton>
            </State>
            <State label="theme toggle">
              <ThemeToggle />
            </State>
            <State label="bookmark (plain)">
              <BookmarkButton slug={sample.slug} />
            </State>
            <State label="bookmark (outline)">
              <BookmarkButton slug={sample.slug} variant="outline" />
            </State>
            <State label="bookmark (card)">
              <div className="rounded-card bg-surface-2 p-2">
                <BookmarkButton slug={sample.slug} variant="card" />
              </div>
            </State>
          </div>
        </Specimen>
      </Section>

      <Section
        id="inputs"
        title="Inputs & fields"
        notes={
          <p>
            <code>Input</code> is the bare 48px control; <code>Field</code> adds the label, an optional hint or error, and wires <code>aria-describedby</code>/<code>aria-invalid</code>. <code>Select</code> has a full and a
            compact (40px, toolbar) size. <code>Checkbox</code> wraps a real, visually hidden input.
          </p>
        }
      >
        <div className="grid gap-6 md:grid-cols-2">
          <Specimen label="Field states">
            <div className="space-y-5">
              <Field label="Default" hint="Hints sit under the control.">
                {(ids) => <Input {...ids} placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />}
              </Field>
              <Field label="Focused">{(ids) => <Input {...ids} defaultValue="alex@" className="border-accent shadow-[0_0_0_4px_color-mix(in_oklab,var(--accent)_18%,transparent)]" />}</Field>
              <Field label="Error" error="Enter a valid email address.">
                {(ids) => <Input {...ids} invalid defaultValue="alex@company" />}
              </Field>
              <Field label="Disabled" optional>
                {(ids) => <Input {...ids} disabled placeholder="Not editable" />}
              </Field>
            </div>
          </Specimen>
          <Specimen label="Select & checkbox">
            <div className="space-y-5">
              <Field label="Your team" optional>
                {(ids) => (
                  <Select {...ids} defaultValue="">
                    <option value="">Choose one</option>
                    <option>Marketing</option>
                    <option>Sales</option>
                  </Select>
                )}
              </Field>
              <div className="flex items-center gap-3">
                <Select compact aria-label="Sort (compact)" defaultValue="newest">
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                </Select>
                <span className="text-[13px] text-muted">compact</span>
              </div>
              <Checkbox checked={check} onChange={setCheck}>
                Also send me The Hub
              </Checkbox>
              <Checkbox checked={!check} onChange={(v) => setCheck(!v)}>
                Unchecked state
              </Checkbox>
            </div>
          </Specimen>
        </div>
      </Section>

      <Section
        id="chips"
        title="Chips, tabs, badges"
        notes={
          <p>
            <code>Chip</code> toggles a filter (<code>aria-pressed</code>); <code>ChipLink</code> is the same pill as a link (outline, or soft for article tags). <code>Tabs</code> switch a listing; the underline slides.{' '}
            <code>Badge</code> labels status; use <code>solid</code> on top of imagery.
          </p>
        }
      >
        <Specimen label="Chip states">
          <div className="flex flex-wrap items-start gap-4">
            <State label="default">
              <Chip>Marketing</Chip>
            </State>
            <State label="hover">
              <Chip data-force="hover">Marketing</Chip>
            </State>
            <State label="focus">
              <Chip data-force="focus">Marketing</Chip>
            </State>
            <State label="active">
              <Chip active>Marketing</Chip>
            </State>
            <State label="disabled">
              <Chip disabled>Marketing</Chip>
            </State>
            <State label="link (outline)">
              <ChipLink to="/topics/ai">AI</ChipLink>
            </State>
            <State label="link (soft)">
              <ChipLink to="/tags/templates" tone="soft">
                #Templates
              </ChipLink>
            </State>
          </div>
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Demo tag filter">
            {['AI', 'Sales', 'Templates', 'UX'].map((t) => (
              <Chip key={t} active={chips.includes(t)} onClick={() => setChips((c) => (c.includes(t) ? c.filter((x) => x !== t) : [...c, t]))}>
                {t}
              </Chip>
            ))}
          </div>
        </Specimen>
        <Specimen label="Tabs (live)">
          <Tabs
            id="styleguide"
            label="Demo tabs"
            value={tab}
            onChange={setTab}
            items={[
              { id: null, label: 'All', count: 12 },
              { id: 'templates', label: 'Templates', count: 5 },
              { id: 'guides', label: 'Guides', count: 2 },
              { id: 'ebooks', label: 'Ebooks', count: 2 },
            ]}
          />
        </Specimen>
        <Specimen label="Badges">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Neutral</Badge>
            <Badge tone="accent">Accent</Badge>
            <Badge tone="tip">Tip</Badge>
            <Badge tone="warn">Warn</Badge>
            <span className="rounded-control bg-surface-2 p-2">
              <Badge tone="solid">Solid on image</Badge>
            </span>
            <Badge tone="brand">New</Badge>
          </div>
        </Specimen>
      </Section>

      <Section id="identity" title="Eyebrow, avatar, headings" notes={<p><code>Eyebrow</code> is the uppercase category label (a link to its topic). <code>Avatar</code> shows the author’s photo or tinted initials. <code>SectionHeading</code> is the 2px ink rule with an optional action such as <code>ArrowLink</code>. <code>Kbd</code> shows a key.</p>}>
        <Specimen label="Eyebrow · Avatar · Kbd">
          <div className="flex flex-wrap items-center gap-6">
            <Eyebrow to="/topics/marketing">Marketing</Eyebrow>
            <Eyebrow>Static eyebrow</Eyebrow>
            <Avatar authorId="jessica-martinez" size={56} />
            <Avatar authorId="lipsa-das" size={44} />
            <Avatar authorId="jay-fuchs" size={32} />
            <span className="flex items-center gap-1.5 text-[13px] text-muted">
              <Kbd>⌘</Kbd>
              <Kbd>K</Kbd> search
            </span>
          </div>
        </Specimen>
        <Specimen label="SectionHeading · PageHeader">
          <SectionHeading title="Featured Posts" action={<ArrowLink to="/blog">View all</ArrowLink>} />
          <PageHeader title="Page title" intro="Intro copy sits under the title in the muted lead style." className="mt-8" />
        </Specimen>
      </Section>

      <Section id="covers" title="Covers" notes={<p>A cover is a photo (<code>PHOTOS</code> in <code>src/content/schema.ts</code>) or <code>{'{ art: n }'}</code>, a generated SVG composition, so a post never needs an image file. Posts pick one in their frontmatter (<code>cover.photo</code> / <code>cover.art</code>), and in-body figures use the same shape. Photos emit <code>srcset</code>/<code>sizes</code>; the parent sets the aspect ratio and clips the hover zoom.</p>}>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {[1, 2, 3, 4, 5].map((n) => (
            <figure key={n} className="group">
              <Cover cover={{ art: n, alt: `Generated cover ${n}` }} rounded="rounded-card" className="aspect-[4/3]" />
              <figcaption className="mt-1.5 text-[12.5px] text-muted">art: {n}</figcaption>
            </figure>
          ))}
          <figure className="group">
            <Cover cover={{ photo: 'office', alt: 'Office lobby photo' }} rounded="rounded-card" className="aspect-[4/3]" />
            <figcaption className="mt-1.5 text-[12.5px] text-muted">photo: office</figcaption>
          </figure>
        </div>
      </Section>

      <Section id="cards" title="Post cards" notes={<p><code>PostCard</code> (md and lg) is the grid card: the whole card is one link via a stretched title link; the category, author and bookmark sit above it. <code>PostRow</code> is the Featured rail row, <code>PostListItem</code> the horizontal list item, <code>Byline</code> the author/date line (optionally with read time).</p>}>
        <div className="grid gap-8 md:grid-cols-3">
          <Specimen label="PostCard · default" pad={false} className="p-4 ring-0">
            <PostCard post={sample} />
          </Specimen>
          <Specimen label="PostCard · hover" pad={false} className="p-4 ring-0">
            <div className="group" data-force="hover">
              <PostCard post={at(1)} />
            </div>
          </Specimen>
          <Specimen label="PostCard · podcast" pad={false} className="p-4 ring-0">
            <PostCard post={podcastPost} />
          </Specimen>
        </div>
        <Specimen label="PostCard · lg">
          <div className="max-w-[640px]">
            <PostCard post={at(2)} size="lg" />
          </div>
        </Specimen>
        <div className="grid gap-6 md:grid-cols-2">
          <Specimen label="PostRow">
            <PostRow post={at(3)} />
            <PostRow post={at(4)} className="border-b-0" />
          </Specimen>
          <Specimen label="PostListItem · Byline">
            <PostListItem post={at(5)} />
            <Byline post={sample} readTime className="mt-6" />
          </Specimen>
        </div>
      </Section>

      <Section id="blocks" title="Article blocks" notes={<p>A post body is a list of typed blocks rendered by <code>Blocks</code>: p, h2, h3, quote, image, code (with copy), callout (info/tip/warning), list (ordered or not) and stat. <code>Toc</code> lists the h2/h3 and highlights the one in view.</p>}>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_220px]">
          <Specimen label="Blocks">
            <Blocks blocks={SAMPLE_BLOCKS} />
          </Specimen>
          <Specimen label="Toc">
            <Toc blocks={SAMPLE_BLOCKS} />
          </Specimen>
        </div>
      </Section>

      <Section id="feedback" title="Feedback & states" notes={<p><code>EmptyState</code> for nothing-to-show (with the way out), <code>ProgressBar</code> for reading and listening progress, <code>Spinner</code> inside loading buttons. “Continue reading” appears on the home page once an article is part-read.</p>}>
        <div className="grid gap-6 md:grid-cols-2">
          <Specimen label="EmptyState">
            <EmptyState icon={<Bookmark className="size-5" />} title="Nothing saved yet" action={<Button variant="secondary">Browse the blog</Button>}>
              Tap the bookmark on any article to keep it here.
            </EmptyState>
          </Specimen>
          <Specimen label="Progress · spinner">
            <div className="space-y-4">
              {[0, 0.35, 0.8, 1].map((v) => (
                <div key={v} className="flex items-center gap-3">
                  <ProgressBar value={v} label={`${v * 100}% demo`} className="flex-1" />
                  <span className="w-10 text-right text-[12.5px] text-muted tabular-nums">{v * 100}%</span>
                </div>
              ))}
              <div className="flex items-center gap-3 text-[14px] text-muted">
                <Spinner className="size-5 text-accent" /> Loading
              </div>
              <Button
                variant="secondary"
                size="sm"
                className="h-10"
                onClick={() => {
                  saveProgress(at(0).slug, 0.42)
                  saveProgress(at(1).slug, 0.18)
                  toast('Two articles marked part-read', { label: 'See home', to: '/' })
                }}
              >
                Simulate “continue reading”
              </Button>
            </div>
          </Specimen>
        </div>
      </Section>

      <Section id="navigation" title="Pagination" notes={<p>Real links to <code>?page=N</code> (crawlable, keeps other filters). Previous/Next disable at the ends; long ranges collapse with an ellipsis. Hidden when there is one page.</p>}>
        <Specimen label="Live (this page’s URL)">
          <Pagination page={Math.min(page, 12)} pageCount={12} hrefFor={(p) => `${hrefFor(p)}#navigation`} className="border-t-0 pt-0" />
        </Specimen>
      </Section>

      <Section id="overlays" title="Dialogs & toasts" notes={<p><code>Dialog</code> is the one overlay: centre modal (sheet on phones), top palette or right drawer. Esc and the scrim close it, focus is trapped inside and restored to the opener. Toasts confirm small actions in a polite live region.</p>}>
        <Specimen label="Try them">
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => setDialog(true)}>
              Open dialog
            </Button>
            <Button variant="secondary" onClick={() => toast('Saved to your reading list', { label: 'View', to: '/saved' })}>
              Show toast
            </Button>
          </div>
        </Specimen>
        <Dialog open={dialog} onClose={() => setDialog(false)} labelledBy="demo-dialog-title">
          <div className="px-6 pt-8 pb-7 sm:px-9">
            <h2 id="demo-dialog-title" className="pr-10 text-[22px] font-bold tracking-[-0.015em]">
              A dialog
            </h2>
            <p className="mt-2 text-[15.5px] leading-relaxed text-muted">Press Tab: focus stays inside. Press Esc or click outside to close; focus returns to the button.</p>
            <Field label="A field" className="mt-5">
              {(ids) => <Input {...ids} placeholder="Type here" data-autofocus />}
            </Field>
            <div className="mt-6 flex justify-end gap-2.5">
              <Button variant="secondary" onClick={() => setDialog(false)}>
                Cancel
              </Button>
              <Button onClick={() => setDialog(false)}>Confirm</Button>
            </div>
          </div>
        </Dialog>
      </Section>

      <Section id="resources" title="Resources" notes={<p><code>ResourceCard</code> shows a downloadable: type badge, format, downloads and the download button (it switches to “Download again” once downloaded). <code>ResourceDownload</code> is a demo form: the sample file is public and the dialog links it directly, so nothing is actually gated; the form POSTs to the Worker and remembers details only in this browser. No email is sent.</p>}>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {RESOURCES.slice(0, 3).map((r) => (
            <ResourceCard key={r.id} resource={r} onDownload={setSampleDownload} />
          ))}
        </div>
        <ResourceDownload resource={sampleDownload} onClose={() => setSampleDownload(null)} />
      </Section>

      <Section id="podcast" title="Podcast" notes={<p><code>PlayButton</code> and <code>EpisodeRow</code> drive the global player; <code>MiniPlayer</code> docks at the bottom and keeps its preview clock across pages. No audio file ships, so every playback surface is labelled a preview. <code>Equalizer</code> marks what is running.</p>}>
        <Specimen label="PlayButton sizes · Equalizer">
          <div className="flex items-center gap-4">
            <PlayButton episode={EPISODES[1]} size="sm" />
            <PlayButton episode={EPISODES[1]} size="md" />
            <PlayButton episode={EPISODES[1]} size="lg" />
            <Equalizer className="text-accent" />
          </div>
        </Specimen>
        <Specimen label="EpisodeRow" pad={false} className="px-5">
          <EpisodeRow episode={EPISODES[0]} showName />
          <EpisodeRow episode={EPISODES[8]} showName />
        </Specimen>
      </Section>

      <Section id="bands" title="Bands" notes={<p>The newsletter band: the one full-bleed brand moment per page. It posts to <code>/api/subscribe</code> and swaps to a confirmation.</p>}>
        <NewsletterBand />
      </Section>
      <ScrollSpyFix />
    </>
  )
}

/** Jump to the hash target once the page has rendered (deep links like /styleguide#motion). */
function ScrollSpyFix() {
  useEffect(() => {
    if (location.hash) document.querySelector(location.hash)?.scrollIntoView()
  }, [])
  return null
}
