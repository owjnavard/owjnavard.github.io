import { useEffect, useState } from 'react'
import { Building2, Boxes, ClipboardCheck, MessageSquareQuote } from 'lucide-react'
import { BarChart, StatCard } from '@/components/DataTable'
import { PanelHead } from '@/layouts/PanelLayout'
import { Badge, Card, Spinner } from '@/components/ui'
import { papi } from '@/lib/api/project-api'
import type { Project, ProjectRequest, Task } from '@/lib/api/project-types'
import { projectStatusLabel, projectStatusTone, requestStatusLabel, taskStatusLabel } from '@/lib/labels'
import { toFa } from '@/lib/utils'

export default function Reports() {
  const [projects, setProjects] = useState<Project[]>([])
  const [requests, setRequests] = useState<ProjectRequest[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void papi.projects(true).then(async (ps) => {
      setProjects(ps)
      setRequests(await papi.requests())
      const all = await Promise.all(ps.map((p) => papi.tasks(p.id)))
      setTasks(all.flat())
      setLoading(false)
    })
  }, [])

  if (loading) return <Spinner />

  const active = projects.filter((p) => p.status === 'in_progress').length
  const openRequests = requests.filter((r) => r.status !== 'approved').length
  const doneTasks = tasks.filter((t) => t.status === 'done').length

  return (
    <>
      <PanelHead title="گزارش‌ها" description="نمای کلی پروژه‌ها، درخواست‌ها و پیشرفت اجرا" />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="پروژه‌های فعال" value={toFa(active)} unit="پروژه" icon={<Building2 size={15} />} />
        <StatCard label="کل پروژه‌ها" value={toFa(projects.length)} unit="پروژه" icon={<Boxes size={15} />} />
        <StatCard label="درخواست باز" value={toFa(openRequests)} unit="مورد" icon={<MessageSquareQuote size={15} />} tone="signal" />
        <StatCard label="وظایف تکمیل‌شده" value={toFa(doneTasks)} unit={`از ${toFa(tasks.length)}`} icon={<ClipboardCheck size={15} />} tone="verify" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 text-[15px] font-extrabold text-steel-900">وضعیت پروژه‌ها</h2>
          <div className="space-y-2">
            {(['inquiry', 'in_progress', 'done', 'halted'] as const).map((s) => (
              <div key={s} className="flex items-center justify-between rounded-xl border border-line px-4 py-2.5">
                <Badge tone={projectStatusTone[s]}>{projectStatusLabel[s]}</Badge>
                <span className="num text-[17px] font-extrabold text-steel-900">
                  {toFa(projects.filter((p) => p.status === s).length)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 text-[15px] font-extrabold text-steel-900">وضعیت درخواست‌ها</h2>
          <BarChart
            data={(['draft', 'sent', 'awaiting_offer', 'offer_received', 'approved'] as const).map((s) => ({
              label: requestStatusLabel[s],
              value: requests.filter((r) => r.status === s).length,
            }))}
          />
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h2 className="mb-4 text-[15px] font-extrabold text-steel-900">پیشرفت وظایف</h2>
          <BarChart
            data={(['not_started', 'in_progress', 'done'] as const).map((s) => ({
              label: taskStatusLabel[s],
              value: tasks.filter((t) => t.status === s).length,
            }))}
          />
        </Card>
      </div>
    </>
  )
}
