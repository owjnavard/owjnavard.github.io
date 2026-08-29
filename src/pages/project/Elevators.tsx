import { useState } from 'react'
import { useOutletContext, useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowRight, Check, Pencil, Phone, Plus, Trash2, UserPlus } from 'lucide-react'
import { Badge, Button, Card, Empty, Modal } from '@/components/ui'
import type { ProjectContext } from '@/layouts/ProjectLayout'
import { ElevatorForm, emptyElevator } from './ElevatorForm'
import { papi } from '@/lib/api/project-api'
import type { Elevator, Technician } from '@/lib/api/project-types'
import { TECHNICIAN_ROLES } from '@/lib/api/project-types'
import {
  ELEVATOR_STAGE_FLOW, elevatorKindLabel, elevatorOptionLabel, elevatorStageLabel,
} from '@/lib/labels'
import { cn, toFa } from '@/lib/utils'
import { useToasts } from '@/store'

/* ══════════════════════════════════════════════════════════════
   تب مشخصات آسانسورها
   ══════════════════════════════════════════════════════════════ */
export default function Elevators() {
  const { project, elevators, client, reload } = useOutletContext<ProjectContext>()
  const [editing, setEditing] = useState<Elevator | null>(null)
  const [deleting, setDeleting] = useState<Elevator | null>(null)
  const push = useToasts((s) => s.push)

  const remove = async () => {
    if (!deleting) return
    await papi.deleteElevator(deleting.id)
    push(`آسانسور ${deleting.name} حذف شد`)
    setDeleting(null)
    reload()
  }

  return (
    <>
      {/* اطلاعات عمومی پروژه */}
      <Card className="mb-5 p-5">
        <h2 className="mb-3 text-[15px] font-extrabold text-steel-900">اطلاعات پروژه</h2>
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { l: 'کارفرما', v: client?.company ?? client?.name ?? '—' },
            { l: 'نماینده کارفرما', v: project.clientRep },
            { l: 'مسئول پروژه', v: project.managerName },
            { l: 'تاریخ ایجاد', v: project.createdAt },
            { l: 'استان', v: project.address.province },
            { l: 'شهر', v: project.address.city },
            { l: 'نشانی', v: project.address.line || '—' },
            { l: 'تعداد آسانسور', v: toFa(elevators.length) },
          ].map((r) => (
            <div key={r.l} className="rounded-xl bg-steel-50 px-4 py-2.5">
              <dt className="text-[12px] text-steel-400">{r.l}</dt>
              <dd className="num mt-0.5 truncate text-[14px] font-bold text-steel-900">{r.v}</dd>
            </div>
          ))}
        </dl>
        {project.note && (
          <p className="mt-4 rounded-xl border border-line px-4 py-3 text-[13px] leading-7 text-steel-600">
            {project.note}
          </p>
        )}
      </Card>

      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-extrabold text-steel-900">
          آسانسورهای پروژه
          <span className="num mr-2 text-[14px] font-normal text-steel-400">({toFa(elevators.length)})</span>
        </h2>
        <Button
          variant="signal"
          onClick={() => setEditing(emptyElevator(project.id, elevators.length + 1))}
        >
          <Plus size={16} />
          ثبت آسانسور جدید
        </Button>
      </div>

      {elevators.length === 0 ? (
        <Empty
          title="هنوز آسانسوری ثبت نشده"
          description="مشخصات هر آسانسور مبنای محاسبات فنی، استعلام هوشمند و وظایف اجراست."
          action={
            <Button variant="signal" onClick={() => setEditing(emptyElevator(project.id, 1))}>
              ثبت اولین آسانسور
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {elevators.map((el) => {
            const stageIndex = ELEVATOR_STAGE_FLOW.indexOf(el.stage)
            const pct = ((stageIndex + 1) / ELEVATOR_STAGE_FLOW.length) * 100
            return (
              <Card key={el.id} className="surface-hover flex flex-col p-5">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link to={`elevator/${el.id}`} className="block">
                      <h3 className="text-[17px] font-extrabold text-steel-900 hover:text-signal-600">{el.name}</h3>
                    </Link>
                    {el.description && (
                      <p className="mt-1 line-clamp-1 text-[13px] text-steel-500">{el.description}</p>
                    )}
                  </div>
                  <Badge tone="steel">{elevatorStageLabel[el.stage]}</Badge>
                </div>

                <div className="mb-4">
                  <div className="mb-1.5 h-1.5 overflow-hidden rounded-full bg-steel-100">
                    <div className="h-full rounded-full bg-verify transition-[width]" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="num text-[12px] text-steel-400">
                    مرحله {toFa(stageIndex + 1)} از {toFa(ELEVATOR_STAGE_FLOW.length)}
                  </p>
                </div>

                <dl className="mb-4 grid grid-cols-2 gap-2 text-[13px]">
                  {[
                    { l: 'نوع', v: elevatorKindLabel[el.kind] },
                    { l: 'توقف', v: toFa(el.stops) },
                    { l: 'ظرفیت', v: `${toFa(el.capacityKg)} kg` },
                    { l: 'سرعت', v: `${toFa(el.speed)} m/s` },
                    { l: 'کورس', v: `${toFa(el.travel)} m` },
                    { l: 'تعلیق', v: `۱:${toFa(el.suspension)}` },
                  ].map((r) => (
                    <div key={r.l} className="flex items-baseline justify-between gap-2 rounded-lg bg-steel-50 px-2.5 py-1.5">
                      <dt className="text-steel-400">{r.l}</dt>
                      <dd className="num truncate font-bold text-steel-800">{r.v}</dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-auto flex gap-2">
                  <Link to={`elevator/${el.id}`} className="flex-1">
                    <Button variant="primary" size="sm" className="w-full">ورود به آسانسور</Button>
                  </Link>
                  <Button size="sm" variant="outline" onClick={() => setEditing(el)}>
                    <Pencil size={14} />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setDeleting(el)}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {editing && (
        <ElevatorForm
          value={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            reload()
          }}
        />
      )}

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="حذف آسانسور"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)}>انصراف</Button>
            <Button variant="danger" onClick={remove}>حذف کن</Button>
          </>
        }
      >
        <p className="text-[14px] leading-7 text-steel-600">
          آسانسور «{deleting?.name}» و مشخصاتش حذف می‌شود. وظایف و اقلام انبار مرتبط با آن
          بدون مرجع می‌مانند.
        </p>
      </Modal>
    </>
  )
}

/* ══════════════════════════════════════════════════════════════
   صفحه یک آسانسور
   ══════════════════════════════════════════════════════════════ */
export function ElevatorDetail() {
  const { elevatorId = '' } = useParams()
  const { elevators, reload } = useOutletContext<ProjectContext>()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [assigning, setAssigning] = useState(false)
  const el = elevators.find((e) => e.id === elevatorId)

  if (!el) {
    return <Empty title="این آسانسور پیدا نشد" action={<Button onClick={() => navigate('..')}>بازگشت</Button>} />
  }

  const stageIndex = ELEVATOR_STAGE_FLOW.indexOf(el.stage)

  return (
    <>
      <Link to=".." className="mb-3 inline-flex items-center gap-1.5 text-[14px] font-semibold text-steel-500 transition-colors hover:text-steel-900">
        <ArrowRight size={15} />
        مشخصات آسانسورها
      </Link>

      {/* هدر آسانسور */}
      <Card className="mb-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold text-steel-900">{el.name}</h1>
            {el.description && <p className="mt-1 text-[14px] text-steel-500">{el.description}</p>}
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge tone="steel">{elevatorKindLabel[el.kind]}</Badge>
              {el.options.map((o) => (
                <Badge key={o} tone="muted">{elevatorOptionLabel[o]}</Badge>
              ))}
            </div>
          </div>
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Pencil size={15} />
            ویرایش مشخصات
          </Button>
        </div>

        {/* مرحله آسانسور بر اساس وظایف طی‌شده */}
        <div className="mt-5">
          <p className="mb-2.5 text-[13px] font-bold text-steel-700">مرحله اجرا</p>
          <div className="flex flex-wrap items-center gap-2">
            {ELEVATOR_STAGE_FLOW.map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <span
                  className={cn(
                    'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-bold transition-colors',
                    i < stageIndex && 'bg-verify-soft text-verify',
                    i === stageIndex && 'bg-signal-400 text-steel-900',
                    i > stageIndex && 'bg-steel-100 text-steel-400',
                  )}
                >
                  {i < stageIndex && <Check size={12} />}
                  {elevatorStageLabel[s]}
                </span>
                {i < ELEVATOR_STAGE_FLOW.length - 1 && (
                  <span className={cn('h-px w-4', i < stageIndex ? 'bg-verify' : 'bg-steel-200')} />
                )}
              </div>
            ))}
          </div>
          <p className="mt-2.5 text-[12.5px] text-steel-400">
            مرحله از روی وظایف تکمیل‌شده در تب «وظایف و دستورالعمل‌ها» تعیین می‌شود.
          </p>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        {/* مشخصات ثبت‌شده */}
        <div className="space-y-5">
          <Card>
            <h2 className="border-b border-line px-5 py-3.5 text-[15px] font-extrabold text-steel-900">
              مشخصات ثبت‌شده
            </h2>
            <dl className="grid gap-3 p-5 sm:grid-cols-3">
              {[
                { l: 'نوع آسانسور', v: elevatorKindLabel[el.kind] },
                { l: 'تعداد توقف', v: toFa(el.stops) },
                { l: 'کورس حرکت', v: `${toFa(el.travel)} متر` },
                { l: 'ارتفاع طبقات', v: `${toFa(el.floorHeight)} cm` },
                { l: 'ظرفیت', v: `${toFa(el.capacityPersons)} نفر` },
                { l: 'ظرفیت', v: `${toFa(el.capacityKg)} kg` },
                { l: 'سیستم تعلیق', v: `۱:${toFa(el.suspension)}` },
                { l: 'سرعت نامی', v: `${toFa(el.speed)} m/s` },
                { l: 'محاسبه کورس', v: el.travelManual ? 'دستی' : 'خودکار' },
              ].map((r, i) => (
                <div key={i} className="rounded-xl bg-steel-50 px-4 py-2.5">
                  <dt className="text-[12px] text-steel-400">{r.l}</dt>
                  <dd className="num mt-0.5 text-[15px] font-bold text-steel-900">{r.v}</dd>
                </div>
              ))}
            </dl>
          </Card>

          {/* جدول توقف‌ها */}
          <Card>
            <h2 className="border-b border-line px-5 py-3.5 text-[15px] font-extrabold text-steel-900">
              جدول توقف‌ها
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-right">
                <thead>
                  <tr className="border-b border-line bg-steel-50 text-[12.5px] font-bold text-steel-500">
                    <th className="px-4 py-2.5">توقف</th>
                    <th className="px-4 py-2.5">شاخص</th>
                    <th className="px-4 py-2.5">ارتفاع سقف</th>
                    <th className="px-4 py-2.5">فاصله</th>
                    <th className="px-4 py-2.5">ورودی‌ها</th>
                  </tr>
                </thead>
                <tbody>
                  {[...el.stopRows].sort((a, b) => b.index - a.index).map((r) => (
                    <tr key={r.index} className={cn('border-b border-line last:border-0', r.index === 0 && 'bg-steel-50/60')}>
                      <td className="num px-4 py-2.5 font-bold text-steel-800">
                        {r.index === 0 ? 'چاهک' : toFa(r.index)}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="code text-[13px] font-bold text-steel-700">{r.label}</span>
                      </td>
                      <td className="num px-4 py-2.5 text-steel-600">
                        {r.ceilingHeight != null ? `${toFa(r.ceilingHeight)} cm` : '—'}
                      </td>
                      <td className="num px-4 py-2.5 text-steel-600">
                        {r.height != null ? `${toFa(r.height)} cm` : '—'}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1">
                          {r.entryFront && <Badge tone="muted">جلو</Badge>}
                          {r.entryRear && <Badge tone="muted">پشت</Badge>}
                          {r.entrySide && <Badge tone="muted">جانبی</Badge>}
                          {!r.entryFront && !r.entryRear && !r.entrySide && (
                            <span className="text-[13px] text-steel-300">—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* تکنسین‌ها */}
        <Card className="lg:sticky lg:top-6 lg:self-start">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="text-[15px] font-extrabold text-steel-900">عوامل اجرا</h2>
            <Button size="sm" variant="outline" onClick={() => setAssigning(true)}>
              <UserPlus size={14} />
              تخصیص
            </Button>
          </div>
          <div className="divide-y divide-line">
            {TECHNICIAN_ROLES.map((role) => {
              const t = el.technicians.find((x) => x.role === role)
              return (
                <div key={role} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="text-[13px] text-steel-400">{role}</p>
                    <p className={cn('truncate text-[14px] font-bold', t ? 'text-steel-900' : 'text-steel-300')}>
                      {t?.name ?? 'تخصیص داده نشده'}
                    </p>
                  </div>
                  {t && (
                    <a
                      href={`tel:${t.phone}`}
                      className="num flex shrink-0 items-center gap-1.5 rounded-full bg-steel-100 px-3 py-1.5 text-[12.5px] font-semibold text-steel-700 transition-colors hover:bg-steel-200"
                    >
                      <Phone size={12} />
                      {t.phone}
                    </a>
                  )}
                </div>
              )
            })}
          </div>
        </Card>
      </div>

      {editing && (
        <ElevatorForm
          value={el}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false)
            reload()
          }}
        />
      )}

      {assigning && (
        <AssignModal
          elevator={el}
          onClose={() => setAssigning(false)}
          onSaved={() => {
            setAssigning(false)
            reload()
          }}
        />
      )}
    </>
  )
}

/* ── تخصیص عوامل ────────────────────────────────────────────── */
function AssignModal({
  elevator, onClose, onSaved,
}: {
  elevator: Elevator; onClose: () => void; onSaved: () => void
}) {
  const [rows, setRows] = useState<Technician[]>(
    TECHNICIAN_ROLES.map(
      (role) => elevator.technicians.find((t) => t.role === role) ?? { role, name: '', phone: '' },
    ),
  )
  const [busy, setBusy] = useState(false)
  const push = useToasts((s) => s.push)

  const save = async () => {
    setBusy(true)
    await papi.saveElevator({
      ...elevator,
      technicians: rows.filter((r) => r.name.trim()),
    })
    push('عوامل اجرا ذخیره شد')
    onSaved()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="تخصیص عوامل اجرا"
      subtitle={elevator.name}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>انصراف</Button>
          <Button variant="signal" loading={busy} onClick={save}>ذخیره</Button>
        </>
      }
    >
      <p className="mb-4 text-[13px] leading-7 text-steel-500">
        نقش‌هایی که خالی بمانند، در صفحه آسانسور به‌صورت «تخصیص داده نشده» نمایش داده می‌شوند.
      </p>
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={r.role} className="grid items-center gap-2 rounded-xl border border-line p-3 sm:grid-cols-[1fr_1fr_140px]">
            <span className="text-[13.5px] font-semibold text-steel-700">{r.role}</span>
            <input
              value={r.name}
              onChange={(e) => setRows((rs) => rs.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
              placeholder="نام و نام خانوادگی"
              className="h-10 rounded-xl border border-line px-3 text-[14px] focus:border-steel-500 focus:outline-none"
            />
            <input
              value={r.phone}
              onChange={(e) => setRows((rs) => rs.map((x, j) => (j === i ? { ...x, phone: e.target.value } : x)))}
              placeholder="تلفن"
              className="num h-10 rounded-xl border border-line px-3 text-[14px] focus:border-steel-500 focus:outline-none"
            />
          </div>
        ))}
      </div>
    </Modal>
  )
}
