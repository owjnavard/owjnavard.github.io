import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Boxes, Lock } from 'lucide-react'
import { Badge, Card, Empty, Select, Spinner } from '@/components/ui'
import type { ProjectContext } from '@/layouts/ProjectLayout'
import { papi } from '@/lib/api/project-api'
import type { InventoryItem, InventoryStatus } from '@/lib/api/project-types'
import { INVENTORY_FLOW, inventoryStatusLabel, inventoryStatusTone } from '@/lib/labels'
import { cn, toFa } from '@/lib/utils'
import { useToasts } from '@/store'

/* ══════════════════════════════════════════════════════════════
   انبار پروژه

   اقلام اینجا مستقیم اضافه یا حذف نمی‌شوند — هر تغییر در ترکیب
   اقلام باید از مسیر «درخواست‌ها» بگذرد. این محدودیت عمدی است و
   در فایل نیازمندی تصریح شده؛ در رابط کاربری هم صریح گفته می‌شود
   تا کاربر دنبال دکمه‌ای بگردد که نباید وجود داشته باشد.
   ══════════════════════════════════════════════════════════════ */

export default function Inventory() {
  const { project, elevators } = useOutletContext<ProjectContext>()
  const [items, setItems] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<InventoryStatus | 'all'>('all')
  const [elevatorFilter, setElevatorFilter] = useState('')
  const push = useToasts((s) => s.push)

  const load = () => {
    setLoading(true)
    void papi.inventory(project.id).then((r) => {
      setItems(r)
      setLoading(false)
    })
  }

  useEffect(load, [project.id])

  if (loading) return <Spinner />

  const change = async (id: string, status: InventoryStatus) => {
    await papi.setInventoryStatus(id, status)
    push(`وضعیت به «${inventoryStatusLabel[status]}» تغییر کرد`)
    load()
  }

  const list = items.filter(
    (i) =>
      (filter === 'all' || i.status === filter) &&
      (!elevatorFilter || i.elevatorId === elevatorFilter),
  )

  const countOf = (s: InventoryStatus) => items.filter((i) => i.status === s).length
  const delivered = countOf('delivered')
  const progress = items.length ? (delivered / items.length) * 100 : 0

  return (
    <>
      {/* خلاصه وضعیت */}
      <Card className="mb-5 p-5">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-extrabold text-steel-900">وضعیت تأمین</h2>
            <p className="num mt-1 text-[13px] text-steel-500">
              {toFa(delivered)} از {toFa(items.length)} قلم تحویل پروژه شده
            </p>
          </div>
          <span className="num text-2xl font-extrabold text-steel-900">{toFa(Math.round(progress))}٪</span>
        </div>

        <div className="mb-5 h-2 overflow-hidden rounded-full bg-steel-100">
          <div className="h-full rounded-full bg-verify transition-[width] duration-500" style={{ width: `${progress}%` }} />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {(Object.keys(inventoryStatusLabel) as InventoryStatus[]).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(filter === s ? 'all' : s)}
              className={cn(
                'rounded-xl border px-3 py-2.5 text-right transition-colors',
                filter === s ? 'border-steel-800 bg-steel-50' : 'border-line hover:border-steel-300',
              )}
            >
              <p className="num text-[19px] font-extrabold text-steel-900">{toFa(countOf(s))}</p>
              <p className="mt-0.5 truncate text-[12px] text-steel-500">{inventoryStatusLabel[s]}</p>
            </button>
          ))}
        </div>
      </Card>

      {/* قانون تغییر اقلام */}
      <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-notice/25 bg-notice-soft px-4 py-3">
        <Lock size={15} className="mt-0.5 shrink-0 text-notice" />
        <p className="text-[13px] leading-7 text-notice">
          اقلام انبار پروژه مستقیم اضافه یا حذف نمی‌شوند. برای هر تغییر در ترکیب اقلام، باید از
          تب «درخواست‌ها» یک درخواست ثبت و تأیید شود. وضعیت تأمین هر قلم را می‌توانید همین‌جا
          به‌روز کنید.
        </p>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Select value={elevatorFilter} onChange={(e) => setElevatorFilter(e.target.value)} className="h-10 max-w-52">
          <option value="">همه آسانسورها</option>
          {elevators.map((e) => (
            <option key={e.id} value={e.id}>{e.name}</option>
          ))}
        </Select>
        {filter !== 'all' && (
          <button
            onClick={() => setFilter('all')}
            className="rounded-full bg-steel-100 px-3.5 py-2 text-[13px] font-semibold text-steel-700 transition-colors hover:bg-steel-200"
          >
            {inventoryStatusLabel[filter]} ✕
          </button>
        )}
      </div>

      {list.length === 0 ? (
        <Empty
          icon={<Boxes size={20} />}
          title="قلمی با این فیلتر نیست"
          description={
            items.length === 0
              ? 'پس از تأیید یک پیشنهاد در تب درخواست‌ها، اقلام آن به‌طور خودکار اینجا می‌آیند.'
              : undefined
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-right">
              <thead>
                <tr className="border-b border-line bg-steel-50 text-[12.5px] font-bold text-steel-500">
                  <th className="px-4 py-3">قلم</th>
                  <th className="px-4 py-3">آسانسور</th>
                  <th className="px-4 py-3">تعداد</th>
                  <th className="px-4 py-3">آخرین تغییر</th>
                  <th className="px-4 py-3">وضعیت</th>
                </tr>
              </thead>
              <tbody>
                {list.map((i) => {
                  const el = elevators.find((e) => e.id === i.elevatorId)
                  return (
                    <tr key={i.id} className="border-b border-line last:border-0 hover:bg-steel-50/60">
                      <td className="px-4 py-3">
                        <p className="text-[14px] font-bold text-steel-900">{i.title}</p>
                        {i.partNumber && (
                          <p className="code mt-0.5 text-[12px] text-steel-400">{i.partNumber}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[13.5px] text-steel-600">{el?.name ?? '—'}</td>
                      <td className="num px-4 py-3 font-bold text-steel-800">
                        {toFa(i.quantity)} {i.unit}
                      </td>
                      <td className="num px-4 py-3 text-[13px] text-steel-500">{i.updatedAt}</td>
                      <td className="px-4 py-3">
                        {i.status === 'not_approved' ? (
                          <Badge tone={inventoryStatusTone[i.status]}>{inventoryStatusLabel[i.status]}</Badge>
                        ) : (
                          <Select
                            value={i.status}
                            onChange={(e) => change(i.id, e.target.value as InventoryStatus)}
                            className="h-9 w-40 text-[13px]"
                          >
                            {INVENTORY_FLOW.map((s) => (
                              <option key={s} value={s}>{inventoryStatusLabel[s]}</option>
                            ))}
                          </Select>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  )
}
