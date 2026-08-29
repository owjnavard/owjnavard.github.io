import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Boxes, Building2, ClipboardCheck, History as HistoryIcon, LayersIcon,
  MessageSquareQuote, Wallet,
} from 'lucide-react'
import { Card, Empty, Select, Spinner } from '@/components/ui'
import type { ProjectContext } from '@/layouts/ProjectLayout'
import { papi } from '@/lib/api/project-api'
import type { HistoryEvent, HistoryKind } from '@/lib/api/project-types'
import { cn, toFa } from '@/lib/utils'

const KIND: Record<HistoryKind, { label: string; icon: React.ReactNode; tone: string }> = {
  project: { label: 'پروژه', icon: <Building2 size={14} />, tone: 'bg-steel-100 text-steel-700' },
  elevator: { label: 'آسانسور', icon: <LayersIcon size={14} />, tone: 'bg-steel-800 text-white' },
  request: { label: 'درخواست', icon: <MessageSquareQuote size={14} />, tone: 'bg-signal-100 text-signal-700' },
  offer: { label: 'پیشنهاد', icon: <Wallet size={14} />, tone: 'bg-verify-soft text-verify' },
  inventory: { label: 'انبار', icon: <Boxes size={14} />, tone: 'bg-notice-soft text-notice' },
  task: { label: 'وظیفه', icon: <ClipboardCheck size={14} />, tone: 'bg-steel-100 text-steel-700' },
}

export default function History() {
  const { project } = useOutletContext<ProjectContext>()
  const [events, setEvents] = useState<HistoryEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<HistoryKind | 'all'>('all')

  useEffect(() => {
    setLoading(true)
    void papi.history(project.id).then((h) => {
      setEvents(h)
      setLoading(false)
    })
  }, [project.id])

  if (loading) return <Spinner />

  const list = filter === 'all' ? events : events.filter((e) => e.kind === filter)

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[15px] font-extrabold text-steel-900">
          تاریخچه پروژه
          <span className="num mr-2 text-[14px] font-normal text-steel-400">({toFa(events.length)})</span>
        </h2>
        <Select
          value={filter}
          onChange={(e) => setFilter(e.target.value as HistoryKind | 'all')}
          className="h-10 max-w-44"
        >
          <option value="all">همه رویدادها</option>
          {(Object.keys(KIND) as HistoryKind[]).map((k) => (
            <option key={k} value={k}>{KIND[k].label}</option>
          ))}
        </Select>
      </div>

      {list.length === 0 ? (
        <Empty icon={<HistoryIcon size={20} />} title="رویدادی ثبت نشده است" />
      ) : (
        <Card className="p-5 sm:p-7">
          <ol className="relative space-y-6 pr-8">
            {/* خط عمودی تایم‌لاین */}
            <span className="absolute bottom-2 right-[15px] top-2 w-px bg-line" aria-hidden="true" />

            {list.map((e) => {
              const k = KIND[e.kind]
              return (
                <li key={e.id} className="relative">
                  <span
                    className={cn(
                      'absolute right-[-32px] flex h-8 w-8 items-center justify-center rounded-full ring-4 ring-paper',
                      k.tone,
                    )}
                  >
                    {k.icon}
                  </span>
                  <div className="rounded-2xl border border-line px-4 py-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-[14.5px] font-bold text-steel-900">{e.title}</p>
                      <span className="num shrink-0 text-[12.5px] text-steel-400">{e.at}</span>
                    </div>
                    {e.detail && <p className="mt-1 text-[13px] leading-7 text-steel-500">{e.detail}</p>}
                    <p className="mt-1.5 text-[12.5px] text-steel-400">توسط {e.actor}</p>
                  </div>
                </li>
              )
            })}
          </ol>
        </Card>
      )}
    </>
  )
}
