import { ArrowRight, Mail } from 'lucide-react'

import { Reveal } from '../components/Reveal'
import { Button, Container, PageHeader } from '../components/ui'
import { NEWSLETTERS } from '../data'
import { useMeta } from '../lib/meta'
import { useUi } from '../lib/ui'

export function Newsletters() {
  const { openNewsletter } = useUi()
  useMeta({ title: 'Newsletters', description: 'Four free newsletters, each with one job.' })
  return (
    <Container className="pt-3 sm:pt-6">
      <PageHeader title="Newsletters" intro="Four free newsletters, each with one job. Pick the ones that fit your week; unsubscribe from any of them in one click." />
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {NEWSLETTERS.map((n, i) => (
          <Reveal key={n.id} delay={(i % 2) * 0.06}>
            <article className="group relative flex h-full flex-col overflow-hidden rounded-[1.8rem] border border-line bg-surface p-6 shadow-[0_24px_60px_-42px_rgb(9_14_46/0.9)] backdrop-blur-xl transition-[background-color,border-color,transform] duration-300 hover:-translate-y-1 hover:border-line-strong hover:bg-surface-2 sm:p-8">
              <div className="absolute inset-x-0 top-0 h-1.5 origin-left scale-x-[0.18] transition-transform duration-500 ease-out-soft group-hover:scale-x-100" style={{ background: n.tone }} />
              <div className="flex items-center gap-3.5">
                <span className="grid size-12 place-items-center rounded-2xl text-ink" style={{ background: n.tone }}>
                  <Mail className="size-5.5" />
                </span>
                <div>
                  <h2 className="text-[22px] leading-tight font-bold tracking-[-0.015em]">{n.name}</h2>
                  <p className="text-[14px] text-muted">{n.cadence}</p>
                </div>
              </div>
              <p className="mt-5 flex-1 text-[16px] leading-relaxed text-ink-2">{n.description}</p>
              <div className="mt-7 flex items-center justify-between">
                <span className="text-[14px] font-medium text-muted">{n.readers}</span>
                <Button variant="secondary" size="sm" onClick={() => openNewsletter(n.id)} className="group/btn h-10">
                  Subscribe <ArrowRight className="size-4 transition-transform duration-300 group-hover/btn:translate-x-0.5" />
                </Button>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </Container>
  )
}
