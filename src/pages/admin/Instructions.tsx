import { useEffect, useState } from 'react'
import { ClipboardList, Pencil, Plus, Trash2 } from 'lucide-react'
import { PanelHead } from '@/layouts/PanelLayout'
import { Badge, Button, Card, Empty, Field, Input, Modal, Select, Spinner, Textarea } from '@/components/ui'
import { papi } from '@/lib/api/project-api'
import type { ElevatorKind, InstructionTemplate, TaskStageKey, TechnicianRole } from '@/lib/api/project-types'
import { TASK_STAGES, TECHNICIAN_ROLES } from '@/lib/api/project-types'
import { elevatorKindLabel } from '@/lib/labels'
import { cn, toFa } from '@/lib/utils'
import { useToasts } from '@/store'

const EMPTY: InstructionTemplate = {
  id: '', stage: 'survey', title: '', appliesTo: [], defaultAssigneeRole: '', offsetDays: 0, body: '',
}

/* دستورالعمل‌های هر مرحله. وقتی پروژه‌ای ساخته می‌شود، وظایف از روی
   همین قالب‌ها ایجاد می‌شوند. */
export default function Instructions() {
  const [rows, setRows] = useState<InstructionTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<InstructionTemplate | null>(null)
  const push = useToasts((s) => s.push)

  const load = () => {
    setLoading(true)
    void papi.instructions().then((r) => { setRows(r); setLoading(false) })
  }
  useEffect(load, [])
  if (loading) return <Spinner />

  const remove = async (i: InstructionTemplate) => {
    await papi.deleteInstruction(i.id)
    push('دستورالعمل حذف شد')
    load()
  }

  return (
    <>
      <PanelHead
        title="وظایف و دستورالعمل‌ها"
        description="قالب وظایف هر مرحله برای انواع آسانسور. این قالب‌ها مبنای ساخت وظایف در پروژه‌ها هستند."
        action={<Button variant="signal" onClick={() => setEditing({ ...EMPTY })}><Plus size={16} />دستورالعمل جدید</Button>}
      />

      {rows.length === 0 ? (
        <Empty icon={<ClipboardList size={20} />} title="هنوز دستورالعملی ثبت نشده" />
      ) : (
        <div className="space-y-6">
          {TASK_STAGES.map((stage) => {
            const list = rows.filter((r) => r.stage === stage.key)
            if (!list.length) return null
            return (
              <div key={stage.key}>
                <h2 className="mb-3 flex items-center gap-2 text-[14px] font-bold text-steel-600">
                  {stage.label}
                  <Badge tone="muted">{toFa(list.length)}</Badge>
                </h2>
                <div className="grid gap-3 lg:grid-cols-2">
                  {list.map((i) => (
                    <Card key={i.id} className="p-5">
                      <div className="mb-2 flex items-start justify-between gap-3">
                        <h3 className="text-[15px] font-extrabold text-steel-900">{i.title}</h3>
                        <div className="flex shrink-0 gap-1.5">
                          <button onClick={() => setEditing(i)} className="rounded-lg p-1.5 text-steel-400 hover:bg-steel-100 hover:text-steel-800" aria-label="ویرایش">
                            <Pencil size={14} />
                          </button>
                          <button onClick={() => remove(i)} className="rounded-lg p-1.5 text-steel-400 hover:bg-alert-soft hover:text-alert" aria-label="حذف">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      <p className="mb-3 text-[13.5px] leading-7 text-steel-600">{i.body}</p>
                      <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-steel-400">
                        {i.defaultAssigneeRole && <Badge tone="steel">{i.defaultAssigneeRole}</Badge>}
                        <span className="num">شروع: روز {toFa(i.offsetDays)}</span>
                        <span>
                          {i.appliesTo.length === 0 ? 'همه انواع' : i.appliesTo.map((k) => elevatorKindLabel[k]).join('، ')}
                        </span>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {editing && (
        <InstructionForm value={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
      )}
    </>
  )
}

function InstructionForm({ value, onClose, onSaved }: { value: InstructionTemplate; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState(value)
  const [busy, setBusy] = useState(false)
  const push = useToasts((s) => s.push)
  const set = <K extends keyof InstructionTemplate>(k: K, v: InstructionTemplate[K]) => setForm((f) => ({ ...f, [k]: v }))

  const toggleKind = (k: ElevatorKind) =>
    set('appliesTo', form.appliesTo.includes(k) ? form.appliesTo.filter((x) => x !== k) : [...form.appliesTo, k])

  const submit = async () => {
    if (form.title.trim().length < 3) { push('عنوان لازم است.', 'error'); return }
    setBusy(true)
    await papi.saveInstruction(form)
    push(form.id ? 'دستورالعمل به‌روز شد' : 'دستورالعمل ثبت شد')
    onSaved()
  }

  return (
    <Modal
      open onClose={onClose} size="md"
      title={form.id ? 'ویرایش دستورالعمل' : 'دستورالعمل جدید'}
      footer={<>
        <Button variant="ghost" onClick={onClose}>انصراف</Button>
        <Button variant="signal" loading={busy} onClick={submit}>ذخیره</Button>
      </>}
    >
      <div className="space-y-4">
        <Field label="عنوان وظیفه" required>
          <Input value={form.title} onChange={(e) => set('title', e.target.value)} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="مرحله" required>
            <Select value={form.stage} onChange={(e) => set('stage', e.target.value as TaskStageKey)}>
              {TASK_STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </Select>
          </Field>
          <Field label="مسئول پیش‌فرض">
            <Select value={form.defaultAssigneeRole} onChange={(e) => set('defaultAssigneeRole', e.target.value as TechnicianRole | '')}>
              <option value="">تعیین نشده</option>
              {TECHNICIAN_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </Select>
          </Field>
          <Field label="روز شروع" hint="از آغاز مرحله">
            <Input
              value={toFa(form.offsetDays)}
              onChange={(e) => set('offsetDays', Number(e.target.value.replace(/\D/g, '')) || 0)}
              className="num" inputMode="numeric"
            />
          </Field>
        </div>

        <Field label="متن دستورالعمل" required>
          <Textarea value={form.body} onChange={(e) => set('body', e.target.value)} className="min-h-28" />
        </Field>

        <Field label="برای کدام انواع آسانسور؟" hint="هیچ‌کدام = همه" group>
          <div className="grid gap-2 sm:grid-cols-2">
            {(Object.keys(elevatorKindLabel) as ElevatorKind[]).map((k) => (
              <button key={k} onClick={() => toggleKind(k)}
                className={cn('rounded-xl border px-3 py-2.5 text-[13px] font-semibold transition-colors',
                  form.appliesTo.includes(k) ? 'border-steel-800 bg-steel-800 text-white' : 'border-line bg-paper text-steel-600 hover:border-steel-300')}>
                {elevatorKindLabel[k]}
              </button>
            ))}
          </div>
        </Field>
      </div>
    </Modal>
  )
}
