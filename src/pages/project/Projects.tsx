import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Archive, ArchiveRestore, Building2, LogIn, MapPin, Pencil, Plus, User,
} from 'lucide-react'
import { PanelHead } from '@/layouts/PanelLayout'
import { Badge, Button, Card, Empty, Field, Input, Modal, Select, Spinner, Textarea } from '@/components/ui'
import { papi } from '@/lib/api/project-api'
import { PROVINCES } from '@/lib/api/seed'
import type { Client, Project, ProjectStatus } from '@/lib/api/project-types'
import { projectStatusLabel, projectStatusTone } from '@/lib/labels'
import { cn, toFa } from '@/lib/utils'
import { useAuth, useToasts } from '@/store'

const EMPTY: Project = {
  id: '', code: '', name: '', clientId: '', clientRep: '', clientRepPhone: '',
  address: { province: 'تهران', city: '', line: '' },
  status: 'inquiry', managerId: '', managerName: '', elevatorIds: [],
  archived: false, createdAt: '',
}

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [showArchived, setShowArchived] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const user = useAuth((s) => s.user)
  const push = useToasts((s) => s.push)

  const load = () => {
    setLoading(true)
    void Promise.all([papi.projects(true), papi.clients()]).then(([p, c]) => {
      setProjects(p)
      setClients(c)
      setLoading(false)
    })
  }

  useEffect(load, [])

  if (loading) return <Spinner />

  const list = projects.filter((p) => p.archived === showArchived)
  const clientOf = (id: string) => clients.find((c) => c.id === id)

  const toggleArchive = async (p: Project) => {
    await papi.archiveProject(p.id, !p.archived)
    push(p.archived ? 'پروژه از آرشیو خارج شد' : 'پروژه آرشیو شد')
    load()
  }

  return (
    <>
      <PanelHead
        title="پروژه‌های من"
        description="هر پروژه می‌تواند چند آسانسور داشته باشد؛ محاسبات، درخواست‌ها و وظایف داخل خود پروژه مدیریت می‌شوند."
        action={
          <div className="flex items-center gap-2">
            <div className="flex overflow-hidden rounded-xl border border-line">
              {([[false, 'فعال'], [true, 'آرشیو']] as const).map(([v, l]) => (
                <button
                  key={l}
                  onClick={() => setShowArchived(v)}
                  className={cn(
                    'px-3.5 py-2 text-[13px] font-semibold transition-colors',
                    showArchived === v ? 'bg-steel-800 text-white' : 'bg-paper text-steel-600 hover:bg-steel-50',
                  )}
                >
                  {l}
                </button>
              ))}
            </div>
            <Button
              variant="signal"
              onClick={() =>
                setEditing({ ...EMPTY, managerId: user?.id ?? 'u1', managerName: user?.name ?? '' })
              }
            >
              <Plus size={16} />
              پروژه جدید
            </Button>
          </div>
        }
      />

      {list.length === 0 ? (
        <Empty
          icon={<Building2 size={20} />}
          title={showArchived ? 'پروژه آرشیوشده‌ای ندارید' : 'هنوز پروژه‌ای تعریف نکرده‌اید'}
          description={
            showArchived
              ? undefined
              : 'یک پروژه بسازید، آسانسورهایش را ثبت کنید و بعد از همان‌جا استعلام بگیرید.'
          }
          action={
            !showArchived && (
              <Button
                variant="signal"
                onClick={() => setEditing({ ...EMPTY, managerId: user?.id ?? 'u1', managerName: user?.name ?? '' })}
              >
                ساخت اولین پروژه
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((p) => {
            const client = clientOf(p.clientId)
            return (
              <Card key={p.id} className="surface-hover flex flex-col p-5">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-[17px] font-extrabold text-steel-900">{p.name}</h2>
                    <p className="code mt-1 text-[12px] text-steel-400">{p.code}</p>
                  </div>
                  <Badge tone={projectStatusTone[p.status]}>{projectStatusLabel[p.status]}</Badge>
                </div>

                <dl className="mb-4 space-y-2 text-[13px]">
                  <Row icon={<Building2 size={13} />} label="کارفرما" value={client?.company ?? client?.name ?? '—'} />
                  <Row icon={<User size={13} />} label="نماینده" value={p.clientRep || '—'} />
                  <Row icon={<MapPin size={13} />} label="محل" value={`${p.address.city || p.address.province} — ${p.address.line || '—'}`} />
                </dl>

                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-steel-100 px-3 py-1 text-[12.5px] font-semibold text-steel-700">
                    <span className="num">{toFa(p.elevatorIds.length)}</span> آسانسور
                  </span>
                  <span className="num text-[12.5px] text-steel-400">ایجاد در {p.createdAt}</span>
                </div>

                <div className="mt-auto flex flex-wrap gap-2">
                  <Link to={`/panel/projects/${p.id}`} className="flex-1">
                    <Button variant="signal" className="w-full">
                      <LogIn size={15} />
                      ورود به پروژه
                    </Button>
                  </Link>
                  <Button variant="outline" onClick={() => setEditing(p)}>
                    <Pencil size={15} />
                    ویرایش
                  </Button>
                  <Button variant="ghost" onClick={() => toggleArchive(p)}>
                    {p.archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {editing && (
        <ProjectForm
          value={editing}
          clients={clients}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            load()
          }}
        />
      )}
    </>
  )
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="flex shrink-0 items-center gap-1.5 text-steel-400">
        {icon}
        {label}
      </dt>
      <dd className="truncate font-medium text-steel-700">{value}</dd>
    </div>
  )
}

/* ── فرم ایجاد و ویرایش پروژه ───────────────────────────────── */
function ProjectForm({
  value, clients, onClose, onSaved,
}: {
  value: Project
  clients: Client[]
  onClose: () => void
  onSaved: () => void
}) {
  const [form, setForm] = useState<Project>(value)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [newClient, setNewClient] = useState(false)
  const [clientDraft, setClientDraft] = useState({ name: '', company: '', phone: '' })
  const push = useToasts((s) => s.push)

  const set = <K extends keyof Project>(k: K, v: Project[K]) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async () => {
    const e: Record<string, string> = {}
    if (form.name.trim().length < 3) e.name = 'نام پروژه را کامل بنویسید.'
    if (newClient) {
      if (clientDraft.name.trim().length < 3) e.clientName = 'نام مشتری را وارد کنید.'
      if (!clientDraft.phone.trim()) e.clientPhone = 'شماره تماس مشتری لازم است.'
    } else if (!form.clientId) {
      e.clientId = 'کارفرما را انتخاب کنید یا مشتری جدید بسازید.'
    }
    if (!form.clientRep.trim()) e.clientRep = 'نام نماینده کارفرما یا سرپرست کارگاه لازم است.'
    if (!form.address.city.trim()) e.city = 'شهر را وارد کنید.'
    setErrors(e)
    if (Object.keys(e).length) {
      push('چند فیلد نیاز به اصلاح دارد.', 'error')
      return
    }

    setBusy(true)
    try {
      let clientId = form.clientId
      if (newClient) {
        const c = await papi.saveClient({
          id: '', name: clientDraft.name.trim(),
          company: clientDraft.company.trim() || undefined,
          phone: clientDraft.phone.trim(),
        })
        clientId = c.id
      }
      await papi.saveProject({ ...form, clientId })
      push(form.id ? 'پروژه به‌روز شد' : 'پروژه ایجاد شد')
      onSaved()
    } catch {
      push('ذخیره انجام نشد.', 'error')
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={form.id ? 'ویرایش پروژه' : 'پروژه جدید'}
      subtitle={form.id ? form.code : 'اطلاعات پایه پروژه را وارد کنید'}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>انصراف</Button>
          <Button variant="signal" loading={busy} onClick={submit}>
            {form.id ? 'ذخیره تغییرات' : 'ایجاد پروژه'}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <Field label="نام پروژه" required error={errors.name}>
          <Input value={form.name} onChange={(e) => set('name', e.target.value)} invalid={!!errors.name} placeholder="مثلاً برج مسکونی نیاوران" />
        </Field>

        {/* کارفرما */}
        <div className="rounded-2xl border border-line p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-[14px] font-bold text-steel-800">کارفرما</p>
            <Button size="sm" variant="outline" onClick={() => setNewClient((v) => !v)}>
              {newClient ? 'انتخاب از لیست' : 'افزودن مشتری جدید'}
            </Button>
          </div>

          {newClient ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="نام مشتری" required error={errors.clientName}>
                <Input value={clientDraft.name} onChange={(e) => setClientDraft((c) => ({ ...c, name: e.target.value }))} invalid={!!errors.clientName} />
              </Field>
              <Field label="نام شرکت" hint="اختیاری">
                <Input value={clientDraft.company} onChange={(e) => setClientDraft((c) => ({ ...c, company: e.target.value }))} />
              </Field>
              <Field label="تلفن" required error={errors.clientPhone}>
                <Input value={clientDraft.phone} onChange={(e) => setClientDraft((c) => ({ ...c, phone: e.target.value }))} className="num" invalid={!!errors.clientPhone} />
              </Field>
            </div>
          ) : (
            <Field label="انتخاب از لیست مشتریان" required error={errors.clientId}>
              <Select value={form.clientId} onChange={(e) => set('clientId', e.target.value)}>
                <option value="">انتخاب کنید…</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company ? `${c.company} — ${c.name}` : c.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="نماینده کارفرما یا سرپرست کارگاه" required error={errors.clientRep}>
            <Input value={form.clientRep} onChange={(e) => set('clientRep', e.target.value)} invalid={!!errors.clientRep} />
          </Field>
          <Field label="تلفن نماینده">
            <Input value={form.clientRepPhone ?? ''} onChange={(e) => set('clientRepPhone', e.target.value)} className="num" />
          </Field>
        </div>

        {/* آدرس */}
        <div className="rounded-2xl border border-line p-4">
          <p className="mb-3 text-[14px] font-bold text-steel-800">آدرس پروژه</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="استان">
              <Select
                value={form.address.province}
                onChange={(e) => set('address', { ...form.address, province: e.target.value })}
              >
                {PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
              </Select>
            </Field>
            <Field label="شهر" required error={errors.city}>
              <Input
                value={form.address.city}
                onChange={(e) => set('address', { ...form.address, city: e.target.value })}
                invalid={!!errors.city}
              />
            </Field>
            <Field label="نشانی کامل" className="sm:col-span-2">
              <Input
                value={form.address.line}
                onChange={(e) => set('address', { ...form.address, line: e.target.value })}
                placeholder="خیابان، کوچه، پلاک"
              />
            </Field>
            <Field label="موقعیت روی نقشه" hint="عرض و طول جغرافیایی" className="sm:col-span-2">
              <div className="grid grid-cols-2 gap-3">
                <Input
                  value={form.address.lat ?? ''}
                  onChange={(e) => set('address', { ...form.address, lat: Number(e.target.value) || undefined })}
                  placeholder="۳۵٫۸۱"
                  className="num"
                  inputMode="decimal"
                />
                <Input
                  value={form.address.lng ?? ''}
                  onChange={(e) => set('address', { ...form.address, lng: Number(e.target.value) || undefined })}
                  placeholder="۵۱٫۴۷"
                  className="num"
                  inputMode="decimal"
                />
              </div>
            </Field>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="وضعیت پروژه" required>
            <Select value={form.status} onChange={(e) => set('status', e.target.value as ProjectStatus)}>
              {(Object.keys(projectStatusLabel) as ProjectStatus[]).map((s) => (
                <option key={s} value={s}>{projectStatusLabel[s]}</option>
              ))}
            </Select>
          </Field>
          <Field label="مسئول پروژه" required>
            <Input value={form.managerName} onChange={(e) => set('managerName', e.target.value)} />
          </Field>
        </div>

        <Field label="توضیحات" hint="اختیاری">
          <Textarea value={form.note ?? ''} onChange={(e) => set('note', e.target.value)} />
        </Field>

        {!form.id && (
          <p className="rounded-xl bg-steel-50 px-4 py-3 text-[13px] leading-7 text-steel-600">
            بعد از ساخت پروژه، وارد آن شوید و آسانسورها را ثبت کنید. محاسبات فنی و
            استعلام‌ها بر اساس مشخصات همان آسانسورها ساخته می‌شوند.
          </p>
        )}
      </div>
    </Modal>
  )
}
