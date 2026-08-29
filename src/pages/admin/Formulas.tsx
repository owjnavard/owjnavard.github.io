import { useEffect, useState } from 'react'
import { FunctionSquare, Pencil, Plus, Trash2 } from 'lucide-react'
import { PanelHead } from '@/layouts/PanelLayout'
import { Badge, Button, Card, Empty, Field, Input, Modal, Spinner, Textarea } from '@/components/ui'
import { papi } from '@/lib/api/project-api'
import type { ElevatorKind, Formula } from '@/lib/api/project-types'
import { elevatorKindLabel } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { useToasts } from '@/store'

const EMPTY: Formula = {
  id: '', name: '', category: '', appliesTo: [], expression: '',
  variables: [], output: '', outputUnit: '', active: true,
}

/* فرمول‌های محاسبه قطعات و استاندارد — مدیر اینجا تعریفشان می‌کند
   و صفحه محاسبات فنی از همین‌ها تغذیه می‌شود. */
export default function Formulas() {
  const [rows, setRows] = useState<Formula[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Formula | null>(null)
  const push = useToasts((s) => s.push)

  const load = () => {
    setLoading(true)
    void papi.formulas().then((r) => { setRows(r); setLoading(false) })
  }
  useEffect(load, [])
  if (loading) return <Spinner />

  const remove = async (f: Formula) => {
    await papi.deleteFormula(f.id)
    push(`فرمول «${f.name}» حذف شد`)
    load()
  }

  const groups = [...new Set(rows.map((r) => r.category))]

  return (
    <>
      <PanelHead
        title="فرمول‌نویسی"
        description="فرمول‌های محاسبه قطعات و استاندارد برای انواع آسانسور. صفحه محاسبات فنی پروژه‌ها از همین تعریف‌ها استفاده می‌کند."
        action={<Button variant="signal" onClick={() => setEditing({ ...EMPTY })}><Plus size={16} />فرمول جدید</Button>}
      />

      {rows.length === 0 ? (
        <Empty icon={<FunctionSquare size={20} />} title="هنوز فرمولی ثبت نشده" />
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <div key={g}>
              <h2 className="mb-3 text-[14px] font-bold text-steel-600">{g}</h2>
              <div className="grid gap-4 lg:grid-cols-2">
                {rows.filter((r) => r.category === g).map((f) => (
                  <Card key={f.id} className="p-5">
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-extrabold text-steel-900">{f.name}</h3>
                        <p className="mt-1 text-[13px] text-steel-500">
                          خروجی: {f.output}{f.outputUnit ? ` (${f.outputUnit})` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge tone={f.active ? 'verify' : 'muted'}>{f.active ? 'فعال' : 'غیرفعال'}</Badge>
                        <button onClick={() => setEditing(f)} className="rounded-lg p-1.5 text-steel-400 hover:bg-steel-100 hover:text-steel-800" aria-label="ویرایش">
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => remove(f)} className="rounded-lg p-1.5 text-steel-400 hover:bg-alert-soft hover:text-alert" aria-label="حذف">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <code className="code mb-3 block overflow-x-auto rounded-xl bg-steel-900 px-4 py-3 text-[13px] text-signal-300">
                      {f.expression}
                    </code>

                    <div className="mb-3 flex flex-wrap gap-1.5">
                      {f.variables.map((v) => (
                        <span key={v.key} className="rounded-full bg-steel-100 px-2.5 py-1 text-[12px] text-steel-700">
                          <span className="code font-bold">{v.key}</span> — {v.label}
                        </span>
                      ))}
                    </div>

                    <p className="text-[12.5px] text-steel-400">
                      {f.appliesTo.length === 0
                        ? 'برای همه انواع آسانسور'
                        : f.appliesTo.map((k) => elevatorKindLabel[k]).join('، ')}
                    </p>
                    {f.note && <p className="mt-2 text-[12.5px] leading-6 text-steel-500">{f.note}</p>}
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <FormulaForm
          value={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load() }}
        />
      )}
    </>
  )
}

function FormulaForm({ value, onClose, onSaved }: { value: Formula; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<Formula>(value)
  const [busy, setBusy] = useState(false)
  const push = useToasts((s) => s.push)
  const set = <K extends keyof Formula>(k: K, v: Formula[K]) => setForm((f) => ({ ...f, [k]: v }))

  const toggleKind = (k: ElevatorKind) =>
    set('appliesTo', form.appliesTo.includes(k) ? form.appliesTo.filter((x) => x !== k) : [...form.appliesTo, k])

  const submit = async () => {
    if (form.name.trim().length < 3 || !form.expression.trim()) {
      push('نام و عبارت فرمول لازم است.', 'error')
      return
    }
    setBusy(true)
    await papi.saveFormula(form)
    push(form.id ? 'فرمول به‌روز شد' : 'فرمول ثبت شد')
    onSaved()
  }

  return (
    <Modal
      open onClose={onClose}
      title={form.id ? 'ویرایش فرمول' : 'فرمول جدید'} size="lg"
      footer={<>
        <Button variant="ghost" onClick={onClose}>انصراف</Button>
        <Button variant="signal" loading={busy} onClick={submit}>ذخیره</Button>
      </>}
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="نام فرمول" required>
            <Input value={form.name} onChange={(e) => set('name', e.target.value)} />
          </Field>
          <Field label="دسته" required>
            <Input value={form.category} onChange={(e) => set('category', e.target.value)} placeholder="مثلاً مکانیک" />
          </Field>
        </div>

        <Field label="عبارت فرمول" required hint="از نام متغیرها استفاده کنید">
          <Textarea
            value={form.expression}
            onChange={(e) => set('expression', e.target.value)}
            dir="ltr"
            className="code min-h-20"
            placeholder="cabinWeight + balance * capacity"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="نام خروجی" required>
            <Input value={form.output} onChange={(e) => set('output', e.target.value)} />
          </Field>
          <Field label="واحد خروجی">
            <Input value={form.outputUnit ?? ''} onChange={(e) => set('outputUnit', e.target.value)} dir="ltr" />
          </Field>
        </div>

        <Field label="متغیرها" group>
          <div className="space-y-2">
            {form.variables.map((v, i) => (
              <div key={i} className="grid gap-2 rounded-xl border border-line p-2.5 sm:grid-cols-[110px_1fr_90px_36px]">
                <Input value={v.key} onChange={(e) => set('variables', form.variables.map((x, j) => j === i ? { ...x, key: e.target.value } : x))} dir="ltr" className="code h-9" placeholder="key" />
                <Input value={v.label} onChange={(e) => set('variables', form.variables.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} className="h-9" placeholder="عنوان" />
                <Input value={v.unit ?? ''} onChange={(e) => set('variables', form.variables.map((x, j) => j === i ? { ...x, unit: e.target.value } : x))} className="h-9" dir="ltr" placeholder="واحد" />
                <button onClick={() => set('variables', form.variables.filter((_, j) => j !== i))} className="flex h-9 w-9 items-center justify-center rounded-lg text-steel-400 hover:bg-alert-soft hover:text-alert">
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
            <Button size="sm" variant="outline" onClick={() => set('variables', [...form.variables, { key: '', label: '' }])}>
              <Plus size={14} />افزودن متغیر
            </Button>
          </div>
        </Field>

        <Field label="برای کدام انواع آسانسور معتبر است؟" hint="هیچ‌کدام = همه" group>
          <div className="grid gap-2 sm:grid-cols-2">
            {(Object.keys(elevatorKindLabel) as ElevatorKind[]).map((k) => (
              <button
                key={k}
                onClick={() => toggleKind(k)}
                className={cn(
                  'rounded-xl border px-3 py-2.5 text-[13px] font-semibold transition-colors',
                  form.appliesTo.includes(k)
                    ? 'border-steel-800 bg-steel-800 text-white'
                    : 'border-line bg-paper text-steel-600 hover:border-steel-300',
                )}
              >
                {elevatorKindLabel[k]}
              </button>
            ))}
          </div>
        </Field>

        <Field label="یادداشت" hint="اختیاری">
          <Textarea value={form.note ?? ''} onChange={(e) => set('note', e.target.value)} />
        </Field>

        <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-steel-50 px-4 py-3">
          <input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} className="h-4 w-4" />
          <span className="text-[14px] font-medium text-steel-700">فرمول فعال باشد</span>
        </label>
      </div>
    </Modal>
  )
}
