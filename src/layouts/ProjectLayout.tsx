import { Suspense, useEffect, useState } from 'react'
import { NavLink, Outlet, useParams, Link } from 'react-router-dom'
import {
  ArrowRight, Boxes, Building2, Calculator, ClipboardCheck,
  History, LayersIcon, MapPin, MessageSquareQuote, Phone, User,
} from 'lucide-react'
import { Badge, Spinner } from '@/components/ui'
import { PanelHead } from '@/layouts/PanelLayout'
import { papi } from '@/lib/api/project-api'
import type { Client, Elevator, Project } from '@/lib/api/project-types'
import { projectStatusLabel, projectStatusTone } from '@/lib/labels'
import { cn, toFa } from '@/lib/utils'

/* ══════════════════════════════════════════════════════════════
   فضای کاری پروژه

   بعد از ورود به یک پروژه، هدر ثابت می‌ماند و شش تب زیر آن جابه‌جا
   می‌شوند. هدر همیشه می‌گوید کاربر داخل کدام پروژه است — بدون آن،
   در صفحه‌های عمیق (مثل یک وظیفه داخل یک آسانسور) آدم گم می‌شود.
   ══════════════════════════════════════════════════════════════ */

const TABS = [
  { to: '', label: 'مشخصات آسانسورها', icon: <LayersIcon size={15} />, end: true },
  { to: 'calc', label: 'محاسبات فنی', icon: <Calculator size={15} /> },
  { to: 'requests', label: 'درخواست‌ها', icon: <MessageSquareQuote size={15} /> },
  { to: 'inventory', label: 'انبار پروژه', icon: <Boxes size={15} /> },
  { to: 'tasks', label: 'وظایف و دستورالعمل‌ها', icon: <ClipboardCheck size={15} /> },
  { to: 'history', label: 'تاریخچه', icon: <History size={15} /> },
]

export interface ProjectContext {
  project: Project
  elevators: Elevator[]
  client: Client | null
  reload: () => void
}

export default function ProjectLayout() {
  const { projectId = '' } = useParams()
  const [project, setProject] = useState<Project | null>(null)
  const [elevators, setElevators] = useState<Elevator[]>([])
  const [client, setClient] = useState<Client | null>(null)
  const [loading, setLoading] = useState(true)

  const reload = () => {
    void Promise.all([papi.project(projectId), papi.elevators(projectId), papi.clients()]).then(
      ([p, els, cls]) => {
        setProject(p)
        setElevators(els)
        setClient(cls.find((c) => c.id === p?.clientId) ?? null)
        setLoading(false)
      },
    )
  }

  useEffect(reload, [projectId])

  if (loading) return <Spinner />
  if (!project) {
    return (
      <PanelHead
        title="این پروژه پیدا نشد"
        description="ممکن است حذف یا آرشیو شده باشد."
      />
    )
  }

  return (
    <>
      {/* هدر ثابت پروژه */}
      <div className="surface mb-5 overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 p-5">
          <div className="min-w-0">
            <Link
              to="/panel/projects"
              className="mb-2 inline-flex items-center gap-1.5 text-[14px] font-semibold text-steel-500 transition-colors hover:text-steel-900"
            >
              <ArrowRight size={15} />
              پروژه‌های من
            </Link>
            <h1 className="flex flex-wrap items-center gap-2.5 text-xl font-extrabold text-steel-900">
              {project.name}
              <Badge tone={projectStatusTone[project.status]}>{projectStatusLabel[project.status]}</Badge>
            </h1>
            <p className="code mt-1 text-[13px] text-steel-400">{project.code}</p>
          </div>

          <dl className="grid gap-x-8 gap-y-2 text-[13px] sm:grid-cols-2">
            <Meta icon={<Building2 size={13} />} label="کارفرما" value={client?.company ?? client?.name ?? '—'} />
            <Meta icon={<User size={13} />} label="نماینده کارفرما" value={project.clientRep} />
            <Meta icon={<Phone size={13} />} label="تماس" value={project.clientRepPhone ?? '—'} mono />
            <Meta icon={<MapPin size={13} />} label="محل" value={`${project.address.city}`} />
          </dl>
        </div>

        {/* تب‌ها */}
        <nav className="flex gap-1 overflow-x-auto border-t border-line px-3 no-scrollbar">
          {TABS.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className={({ isActive }) =>
                cn(
                  'relative flex shrink-0 items-center gap-2 px-3.5 py-3 text-[14px] font-bold transition-colors',
                  isActive
                    ? 'text-steel-900 after:absolute after:inset-x-2 after:bottom-0 after:h-[3px] after:rounded-t-full after:bg-signal-400'
                    : 'text-steel-400 hover:text-steel-700',
                )
              }
            >
              {t.icon}
              {t.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <Suspense fallback={<Spinner />}>
        <Outlet context={{ project, elevators, client, reload } satisfies ProjectContext} />
      </Suspense>
    </>
  )
}

function Meta({
  icon, label, value, mono,
}: {
  icon: React.ReactNode; label: string; value: string; mono?: boolean
}) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="flex shrink-0 items-center gap-1.5 text-steel-400">
        {icon}
        {label}
      </dt>
      <dd className={cn('truncate font-semibold text-steel-800', mono && 'num')}>{value}</dd>
    </div>
  )
}

/* شمارنده کوچک برای استفاده در تب‌ها و کارت‌ها */
export function Count({ n }: { n: number }) {
  return <span className="num text-[13px] font-normal text-steel-400">({toFa(n)})</span>
}
