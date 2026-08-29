import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, Info, Settings2 } from 'lucide-react'
import { Badge, Button, Field, Input, Modal } from '@/components/ui'
import { makeStopRows } from '@/lib/api/project-seed'
import type { Elevator, ElevatorKind, ElevatorOption, StopRow, Suspension } from '@/lib/api/project-types'
import { SPEED_STEPS } from '@/lib/api/project-types'
import { elevatorKindLabel, elevatorOptionLabel } from '@/lib/labels'
import { cn, toEn, toFa } from '@/lib/utils'
import { papi } from '@/lib/api/project-api'
import { useToasts } from '@/store'

/* ══════════════════════════════════════════════════════════════
   فرم ثبت و ویرایش آسانسور

   دو رفتار مهم اینجا هست که در فایل نیازمندی تأکید شده:

   ۱) کورس حرکت یا دستی وارد می‌شود، یا خودکار از
      (تعداد توقف − ۱) × ارتفاع طبقات حساب می‌شود.
   ۲) جدول توقف‌ها با تغییر تعداد توقف بازسازی می‌شود، ولی مقادیری
      که کاربر پر کرده حفظ می‌شوند — وگرنه هر بار تغییر یک عدد،
      کل جدول پاک می‌شد.
   ══════════════════════════════════════════════════════════════ */

export function emptyElevator(projectId: string, index: number): Elevator {
  return {
    id: '', projectId, name: `L${index}`, description: '',
    kind: 'traction-gearless', stops: 4, travel: 9, travelManual: false, floorHeight: 300,
    stopRows: makeStopRows(4), capacityPersons: 6, capacityKg: 450,
    suspension: 2, speed: 1, options: [], stage: 'survey', technicians: [], createdAt: '',
  }
}

export function ElevatorForm({
  value, onClose, onSaved,
}: {
  value: Elevator
  onClose: () => void
  onSaved: () => void
}) {
  const [form, setForm] = useState<Elevator>(value)
  const [more, setMore] = useState(false)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const push = useToasts((s) => s.push)

  const set = <K extends keyof Elevator>(k: K, v: Elevator[K]) => setForm((f) => ({ ...f, [k]: v }))
  const num = (v: string) => Number(toEn(v).replace(/[^\d.]/g, '')) || 0

  /* جدول توقف‌ها با تغییر تعداد توقف بازسازی می‌شود ولی مقادیر قبلی می‌مانند */
  useEffect(() => {
    setForm((f) => {
      if (f.stopRows.length === f.stops + 1) return f
      const fresh = makeStopRows(f.stops, f.floorHeight)
      const merged = fresh.map((row) => {
        const old = f.stopRows.find((r) => r.index === row.index)
        return old ? { ...row, ...old, index: row.index } : row
      })
      return { ...f, stopRows: merged }
    })
  }, [form.stops])

  /* کورس خودکار: (تعداد توقف − ۱) × ارتفاع طبقات */
  const autoTravel = useMemo(
    () => ((form.stops - 1) * form.floorHeight) / 100,
    [form.stops, form.floorHeight],
  )

  useEffect(() => {
    if (!form.travelManual) setForm((f) => ({ ...f, travel: autoTravel }))
  }, [autoTravel, form.travelManual])

  const setRow = (index: number, patch: Partial<StopRow>) =>
    set('stopRows', form.stopRows.map((r) => (r.index === index ? { ...r, ...patch } : r)))

  const toggleOption = (o: ElevatorOption) =>
    set('options', form.options.includes(o) ? form.options.filter((x) => x !== o) : [...form.options, o])

  const submit = async () => {
    const e: Record<string, string> = {}
    if (!form.name.trim()) e.name = 'نام آسانسور لازم است.'
    if (form.stops < 2) e.stops = 'حداقل تعداد توقف ۲ است.'
    if (form.travel <= 0) e.travel = 'کورس حرکت باید بزرگ‌تر از صفر باشد.'
    if (form.capacityKg <= 0) e.capacityKg = 'ظرفیت را وارد کنید.'
    setErrors(e)
    if (Object.keys(e).length) {
      push('چند فیلد نیاز به اصلاح دارد.', 'error')
      return
    }
    setBusy(true)
    try {
      await papi.saveElevator(form)
      push(form.id ? 'آسانسور به‌روز شد' : `آسانسور ${form.name} ثبت شد`)
      onSaved()
    } catch {
      push('ذخیره انجام نشد.', 'error')
      setBusy(false)
    }
  }

  /* ردیف‌ها از بالا به پایین نمایش داده می‌شوند: بالاترین توقف اول */
  const rowsTopDown = [...form.stopRows].sort((a, b) => b.index - a.index)

  return (
    <Modal
      open
      onClose={onClose}
      title={form.id ? `ویرایش ${form.name}` : 'ثبت آسانسور جدید'}
      subtitle={form.description || undefined}
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>انصراف</Button>
          <Button variant="signal" loading={busy} onClick={submit}>
            {form.id ? 'ذخیره تغییرات' : 'ثبت آسانسور'}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="نام آسانسور" required error={errors.name}>
            <Input value={form.name} onChange={(e) => set('name', e.target.value)} invalid={!!errors.name} />
          </Field>
          <Field label="توضیح مختصر" hint="محل قرارگیری" className="sm:col-span-2">
            <Input
              value={form.description ?? ''}
              onChange={(e) => set('description', e.target.value)}
              placeholder="مثلاً ضلع غربی ساختمان، سمت چپ"
            />
          </Field>
        </div>

        <Field label="نوع آسانسور" required group>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {(Object.keys(elevatorKindLabel) as ElevatorKind[]).map((k) => (
              <button
                key={k}
                onClick={() => set('kind', k)}
                className={cn(
                  'rounded-xl border px-3 py-2.5 text-[13px] font-semibold transition-colors',
                  form.kind === k
                    ? 'border-steel-800 bg-steel-800 text-white'
                    : 'border-line bg-paper text-steel-600 hover:border-steel-300',
                )}
              >
                {elevatorKindLabel[k]}
              </button>
            ))}
          </div>
        </Field>

        {/* توقف و کورس */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="تعداد توقف" required hint="حداقل ۲" error={errors.stops}>
            <Input
              value={toFa(form.stops)}
              onChange={(e) => set('stops', Math.max(2, num(e.target.value)))}
              inputMode="numeric"
              className="num"
              invalid={!!errors.stops}
            />
          </Field>

          <Field label="ارتفاع طبقات" hint="سانتی‌متر">
            <Input
              value={toFa(form.floorHeight)}
              onChange={(e) => set('floorHeight', num(e.target.value))}
              inputMode="numeric"
              className="num"
              disabled={form.travelManual}
            />
          </Field>

          <Field label="کورس حرکت" hint="متر" required error={errors.travel}>
            <Input
              value={toFa(form.travel)}
              onChange={(e) => set('travel', num(e.target.value))}
              inputMode="decimal"
              className="num"
              disabled={!form.travelManual}
              invalid={!!errors.travel}
            />
          </Field>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-steel-50 px-4 py-3">
          <input
            type="checkbox"
            checked={form.travelManual}
            onChange={(e) => set('travelManual', e.target.checked)}
            className="mt-1 h-4 w-4"
          />
          <span className="text-[13px] leading-7 text-steel-600">
            <span className="font-bold text-steel-800">ورود دستی کورس حرکت</span>
            <br />
            اگر تیک نخورده باشد، کورس از رابطه{' '}
            <span className="num font-semibold">(تعداد توقف − ۱) × ارتفاع طبقات</span> حساب می‌شود —
            الان <span className="num font-bold text-steel-900">{toFa(autoTravel)}</span> متر.
          </span>
        </label>

        {/* جدول توقف‌ها */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-[14px] font-bold text-steel-800">جدول توقف‌ها</p>
            <span className="flex items-center gap-1.5 text-[12.5px] text-steel-400">
              <Info size={13} />
              از چاهک به بالا؛ شاخص PIT ثابت است
            </span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-line">
            <table className="w-full min-w-[720px] text-right">
              <thead>
                <tr className="border-b border-line bg-steel-50 text-[12.5px] font-bold text-steel-500">
                  <th className="px-3 py-2.5">توقف</th>
                  <th className="px-3 py-2.5">شاخص</th>
                  <th className="px-3 py-2.5">ارتفاع سقف (cm)</th>
                  <th className="px-3 py-2.5">فاصله تا طبقه بعد (cm)</th>
                  <th className="px-3 py-2.5 text-center">ورودی جلو</th>
                  <th className="px-3 py-2.5 text-center">ورودی پشت</th>
                  <th className="px-3 py-2.5 text-center">ورودی جانبی</th>
                </tr>
              </thead>
              <tbody>
                {rowsTopDown.map((r) => {
                  const isPit = r.index === 0
                  return (
                    <tr key={r.index} className={cn('border-b border-line last:border-0', isPit && 'bg-steel-50/60')}>
                      <td className="num px-3 py-2 font-bold text-steel-800">
                        {isPit ? 'چاهک' : toFa(r.index)}
                      </td>
                      <td className="px-3 py-2">
                        {isPit ? (
                          <span className="code rounded-md bg-steel-200 px-2 py-1 text-[12px] font-bold text-steel-700">PIT</span>
                        ) : (
                          <Input
                            value={r.label}
                            onChange={(e) => setRow(r.index, { label: e.target.value })}
                            className="code h-9 w-20 text-center"
                          />
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={r.ceilingHeight != null ? toFa(r.ceilingHeight) : ''}
                          onChange={(e) => setRow(r.index, { ceilingHeight: num(e.target.value) || null })}
                          className="num h-9 w-24"
                          inputMode="numeric"
                          disabled={isPit}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={r.height != null ? toFa(r.height) : ''}
                          onChange={(e) => setRow(r.index, { height: num(e.target.value) || null })}
                          className="num h-9 w-24"
                          inputMode="numeric"
                          disabled={isPit || r.index === form.stops}
                        />
                      </td>
                      {([
                        ['entryFront', r.entryFront],
                        ['entryRear', r.entryRear],
                        ['entrySide', r.entrySide],
                      ] as const).map(([key, val]) => (
                        <td key={key} className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={val}
                            disabled={isPit}
                            onChange={(e) => setRow(r.index, { [key]: e.target.checked })}
                            className="h-4 w-4 disabled:opacity-30"
                          />
                        </td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* ظرفیت */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="ظرفیت" hint="نفر" required>
            <Input
              value={toFa(form.capacityPersons)}
              onChange={(e) => {
                const persons = num(e.target.value)
                // پیش‌فرض: هر نفر ۷۵ کیلوگرم — کاربر می‌تواند بعداً عدد را عوض کند
                setForm((f) => ({ ...f, capacityPersons: persons, capacityKg: persons * 75 }))
              }}
              inputMode="numeric"
              className="num"
            />
          </Field>
          <Field label="ظرفیت" hint="کیلوگرم — قابل تغییر" required error={errors.capacityKg}>
            <Input
              value={toFa(form.capacityKg)}
              onChange={(e) => set('capacityKg', num(e.target.value))}
              inputMode="numeric"
              className="num"
              invalid={!!errors.capacityKg}
            />
          </Field>
        </div>

        {/* تعلیق و سرعت */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="سیستم تعلیق" required group>
            <div className="grid grid-cols-4 gap-2">
              {([1, 2, 4, 8] as Suspension[]).map((s) => (
                <button
                  key={s}
                  onClick={() => set('suspension', s)}
                  className={cn(
                    'num rounded-xl border py-2.5 text-[13px] font-bold transition-colors',
                    form.suspension === s
                      ? 'border-steel-800 bg-steel-800 text-white'
                      : 'border-line bg-paper text-steel-600 hover:border-steel-300',
                  )}
                >
                  ۱:{toFa(s)}
                </button>
              ))}
            </div>
          </Field>

          <Field label="سرعت آسانسور" hint="متر بر ثانیه" required group>
            <div className="flex flex-wrap gap-1.5">
              {SPEED_STEPS.map((s) => (
                <button
                  key={s}
                  onClick={() => set('speed', s)}
                  className={cn(
                    'num rounded-full border px-3 py-1.5 text-[13px] font-bold transition-colors',
                    form.speed === s
                      ? 'border-signal-500 bg-signal-400 text-steel-900'
                      : 'border-line bg-paper text-steel-600 hover:border-steel-300',
                  )}
                >
                  {toFa(s)}
                </button>
              ))}
            </div>
          </Field>
        </div>

        {/* تنظیمات بیشتر */}
        <div className="rounded-2xl border border-line">
          <button
            onClick={() => setMore((v) => !v)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-right"
          >
            <span className="flex items-center gap-2 text-[14px] font-bold text-steel-800">
              <Settings2 size={16} className="text-steel-400" />
              تنظیمات بیشتر
              {form.options.length > 0 && <Badge tone="steel">{toFa(form.options.length)}</Badge>}
            </span>
            <ChevronDown size={16} className={cn('text-steel-400 transition-transform', more && 'rotate-180')} />
          </button>

          {more && (
            <div className="space-y-2 border-t border-line p-4">
              <p className="mb-2 text-[13px] text-steel-500">
                برای ثبت دقیق‌تر اطلاعات و آسانسورهای خاص:
              </p>
              {(Object.keys(elevatorOptionLabel) as ElevatorOption[]).map((o) => (
                <label
                  key={o}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors',
                    form.options.includes(o) ? 'border-steel-400 bg-steel-50' : 'border-line hover:border-steel-300',
                  )}
                >
                  <input
                    type="checkbox"
                    checked={form.options.includes(o)}
                    onChange={() => toggleOption(o)}
                    className="h-4 w-4"
                  />
                  <span className="text-[14px] font-medium text-steel-700">{elevatorOptionLabel[o]}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}
