import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, Info,
  Package, Send, Sparkles, X,
} from 'lucide-react'
import { PartSchematic, schematicFor } from '@/components/PartSchematic'
import { PriceBlock } from '@/components/PriceBlock'
import { Badge, Button, Card, Field, Input, Modal, Select, Stars, Textarea } from '@/components/ui'
import { ShaftDiagram } from '@/features/rfq/ShaftDiagram'
import { generateParts, matchProducts, type PartRequirement, type Priority } from '@/features/rfq/parts'
import { api } from '@/lib/api'
import { products as allProducts } from '@/lib/api/seed'
import type { ElevatorSpec, InquiryLine, Product } from '@/lib/api/types'
import { doorTypeLabel, elevatorTypeLabel, usageLabel } from '@/lib/labels'
import { cn, toFa } from '@/lib/utils'
import { useAuth, useToasts } from '@/store'

/* ══════════════════════════════════════════════════════════════
   ویزارد استعلام پروژه

   سه گام: مشخصات → لیست قطعات → انتخاب و ارسال.
   نقشه برش چاه در تمام گام‌ها کنار دست کاربر می‌ماند و با هر
   تغییر مشخصات به‌روز می‌شود؛ همان چیزی که این جریان را از یک
   فرم معمولی جدا می‌کند.
   ══════════════════════════════════════════════════════════════ */

const STEPS = ['مشخصات پروژه', 'لیست قطعات', 'انتخاب و ارسال']

const DEFAULT_SPEC: ElevatorSpec = {
  type: 'mrl',
  stops: 6,
  capacity: 630,
  speed: 1,
  doorCount: 1,
  doorType: 'auto',
  usage: 'residential',
  travelHeight: 18,
}

const priorityTone: Record<Priority, 'alert' | 'signal' | 'muted'> = {
  'ضروری': 'alert',
  'توصیه‌شده': 'signal',
  'اختیاری': 'muted',
}

const priorityIcon: Record<Priority, React.ReactNode> = {
  'ضروری': <AlertCircle size={11} />,
  'توصیه‌شده': <Info size={11} />,
  'اختیاری': <Package size={11} />,
}

export default function Rfq() {
  const [step, setStep] = useState(0)
  const [spec, setSpec] = useState<ElevatorSpec>(DEFAULT_SPEC)
  const [excluded, setExcluded] = useState<Set<string>>(new Set())
  const [picked, setPicked] = useState<Record<string, Product>>({})
  const [activeMarker, setActiveMarker] = useState<number | undefined>()
  const [pickerFor, setPickerFor] = useState<PartRequirement | null>(null)
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [doneCode, setDoneCode] = useState<string | null>(null)

  const user = useAuth((s) => s.user)
  const push = useToasts((s) => s.push)
  const navigate = useNavigate()

  const parts = useMemo(() => generateParts(spec), [spec])
  const included = parts.filter((p) => !excluded.has(p.key))

  const set = <K extends keyof ElevatorSpec>(key: K, value: ElevatorSpec[K]) =>
    setSpec((s) => ({ ...s, [key]: value }))

  const toggleExclude = (key: string) =>
    setExcluded((s) => {
      const next = new Set(s)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })

  const submit = async () => {
    if (!user) {
      navigate('/login?next=/rfq')
      return
    }
    setBusy(true)
    try {
      const lines: InquiryLine[] = included.map((p, i) => ({
        id: `l${i + 1}`,
        productId: picked[p.key]?.id,
        partKey: p.key,
        title: picked[p.key]?.name ?? p.name,
        description: p.detail,
        quantity: p.quantity,
        unit: p.unit,
      }))
      const inquiry = await api.createInquiry({
        kind: 'project',
        buyerId: user.id,
        title: title.trim() || `آسانسور ${elevatorTypeLabel[spec.type]} — ${toFa(spec.stops)} توقف`,
        note: note || undefined,
        spec,
        lines,
      })
      setDoneCode(inquiry.code)
    } catch {
      push('ثبت استعلام انجام نشد. دوباره تلاش کنید.', 'error')
    } finally {
      setBusy(false)
    }
  }

  /* ── صفحه موفقیت ──────────────────────────────────────────── */
  if (doneCode) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card className="p-8 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-verify-soft text-verify">
            <CheckCircle2 size={28} />
          </span>
          <h1 className="text-xl font-extrabold text-steel-900">استعلام پروژه ثبت شد</h1>
          <p className="mt-2 text-[15px] leading-7 text-steel-500">
            کد پیگیری <span className="code font-bold text-steel-900">{doneCode}</span> است.
            فروشندگان مرتبط با هر قطعه، پیشنهاد قیمت خود را ثبت می‌کنند و شما آن‌ها را در پنل
            خریدار کنار هم مقایسه می‌کنید.
          </p>
          <div className="mt-6 flex gap-2">
            <Link to="/panel/inquiries" className="flex-1">
              <Button variant="signal" className="w-full">دیدن استعلام‌های من</Button>
            </Link>
            <Link to="/products" className="flex-1">
              <Button variant="outline" className="w-full">ادامه گشت‌وگذار</Button>
            </Link>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6">
      {/* سربرگ و گام‌ها */}
      <div className="mb-6">
        <p className="mb-1.5 text-[13px] font-bold uppercase tracking-[0.2em] text-signal-600">
          استعلام پکیج پروژه
        </p>
        <h1 className="text-xl font-extrabold text-steel-900 md:text-2xl">
          مشخصات آسانسور را بدهید، لیست قطعات را بگیرید
        </h1>
        <p className="mt-1.5 max-w-2xl text-[15px] leading-7 text-steel-500">
          نقشه برش چاه همراه با تغییرات شما به‌روز می‌شود و برای هر قطعه، دلیل فنی انتخاب نوشته
          می‌شود. در پایان، یک استعلام برای همه اقلام می‌فرستید.
        </p>
      </div>

      <ol className="mb-6 flex overflow-hidden rounded-2xl border border-line bg-paper">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 items-center">
            <button
              onClick={() => i < step && setStep(i)}
              disabled={i > step}
              className={cn(
                'flex w-full items-center gap-2.5 px-4 py-3 text-right transition-colors',
                i === step ? 'bg-steel-800 text-white' : i < step ? 'text-steel-700 hover:bg-steel-50' : 'text-steel-300',
                i < step && 'cursor-pointer',
              )}
            >
              <span
                className={cn(
                  'num flex h-6 w-6 shrink-0 items-center justify-center rounded-3xl text-[14px] font-bold',
                  i === step ? 'bg-signal-400 text-steel-900' : i < step ? 'bg-verify text-white' : 'bg-steel-100',
                )}
              >
                {i < step ? <Check size={13} /> : toFa(i + 1)}
              </span>
              <span className="hidden text-[15px] font-bold sm:block">{label}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          {step === 0 && <SpecForm spec={spec} set={set} />}
          {step === 1 && (
            <PartsList
              parts={parts}
              excluded={excluded}
              onToggle={toggleExclude}
              onHover={setActiveMarker}
            />
          )}
          {step === 2 && (
            <SelectAndSend
              parts={included}
              picked={picked}
              onPick={(part) => setPickerFor(part)}
              onClear={(key) => setPicked((p) => { const n = { ...p }; delete n[key]; return n })}
              title={title}
              setTitle={setTitle}
              note={note}
              setNote={setNote}
              spec={spec}
            />
          )}

          {/* ناوبری */}
          <div className="mt-5 flex items-center justify-between gap-3">
            <Button variant="outline" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
              <ArrowRight size={15} />
              مرحله قبل
            </Button>
            {step < 2 ? (
              <Button variant="signal" size="lg" onClick={() => setStep((s) => s + 1)}>
                {step === 0 ? 'ساخت لیست قطعات' : 'انتخاب محصولات'}
                <ArrowLeft size={16} />
              </Button>
            ) : (
              <Button variant="signal" size="lg" loading={busy} onClick={submit}>
                <Send size={16} />
                {user ? 'ارسال استعلام' : 'ورود و ارسال استعلام'}
              </Button>
            )}
          </div>
        </div>

        {/* نقشه چاه — همیشه در دسترس */}
        <aside className="lg:sticky lg:top-32 lg:self-start">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <h2 className="text-[15px] font-bold text-steel-900">نمای برش چاه</h2>
              <Badge tone="muted">{elevatorTypeLabel[spec.type]}</Badge>
            </div>
            <div className="bg-steel-50/50 p-3">
              <ShaftDiagram spec={spec} activeMarker={activeMarker} />
            </div>
            <dl className="grid grid-cols-2 gap-2 border-t border-line p-3 text-[14px]">
              {[
                { l: 'توقف', v: toFa(spec.stops) },
                { l: 'ظرفیت', v: `${toFa(spec.capacity)} kg` },
                { l: 'سرعت', v: `${toFa(spec.speed)} m/s` },
                { l: 'ارتفاع سفر', v: `${toFa(spec.travelHeight)} m` },
              ].map((s) => (
                <div key={s.l} className="rounded-xl bg-steel-50 px-3 py-2">
                  <dt className="text-[13px] text-steel-400">{s.l}</dt>
                  <dd className="num mt-0.5 font-bold text-steel-900">{s.v}</dd>
                </div>
              ))}
            </dl>
            <p className="border-t border-line bg-steel-50 px-3 py-2 text-[13px] leading-5 text-steel-500">
              شماره‌های روی نقشه با ردیف‌های لیست قطعات یکی است. با بردن نشانگر روی هر ردیف،
              جای آن قطعه در چاه روشن می‌شود.
            </p>
          </Card>
        </aside>
      </div>

      {pickerFor && (
        <ProductPicker
          part={pickerFor}
          onClose={() => setPickerFor(null)}
          onSelect={(p) => {
            setPicked((prev) => ({ ...prev, [pickerFor.key]: p }))
            setPickerFor(null)
          }}
        />
      )}
    </div>
  )
}

/* ── گام ۱: مشخصات ──────────────────────────────────────────── */
function SpecForm({
  spec,
  set,
}: {
  spec: ElevatorSpec
  set: <K extends keyof ElevatorSpec>(k: K, v: ElevatorSpec[K]) => void
}) {
  return (
    <Card>
      <h2 className="border-b border-line px-5 py-3 text-[15px] font-bold text-steel-900">
        مشخصات فنی آسانسور
      </h2>
      <div className="grid gap-5 p-5 sm:grid-cols-2">
        <Field label="نوع آسانسور" required group className="sm:col-span-2">
          <div className="grid gap-2 sm:grid-cols-3">
            {(Object.keys(elevatorTypeLabel) as (keyof typeof elevatorTypeLabel)[]).map((t) => (
              <button
                key={t}
                onClick={() => set('type', t)}
                className={cn(
                  'rounded-xl border px-3 py-2.5 text-[14px] font-semibold transition-colors',
                  spec.type === t
                    ? 'border-steel-800 bg-steel-800 text-white'
                    : 'border-line bg-paper text-steel-600 hover:border-steel-300',
                )}
              >
                {elevatorTypeLabel[t]}
              </button>
            ))}
          </div>
        </Field>

        <Field label="کاربری ساختمان" required>
          <Select value={spec.usage} onChange={(e) => set('usage', e.target.value as ElevatorSpec['usage'])}>
            {(Object.keys(usageLabel) as (keyof typeof usageLabel)[]).map((u) => (
              <option key={u} value={u}>{usageLabel[u]}</option>
            ))}
          </Select>
        </Field>

        <Field label="نوع درب" required>
          <Select value={spec.doorType} onChange={(e) => set('doorType', e.target.value as ElevatorSpec['doorType'])}>
            {(Object.keys(doorTypeLabel) as (keyof typeof doorTypeLabel)[]).map((d) => (
              <option key={d} value={d}>{doorTypeLabel[d]}</option>
            ))}
          </Select>
        </Field>

        <SliderField
          label="تعداد توقف"
          value={spec.stops}
          min={2}
          max={20}
          unit="توقف"
          onChange={(n) => {
            set('stops', n)
            set('travelHeight', n * 3)
          }}
        />

        <SliderField
          label="ارتفاع سفر"
          value={spec.travelHeight}
          min={4}
          max={70}
          unit="متر"
          onChange={(n) => set('travelHeight', n)}
          hint="فاصله کف پایین‌ترین تا بالاترین توقف"
        />

        <Field label="ظرفیت" required hint="کیلوگرم">
          <Select value={spec.capacity} onChange={(e) => set('capacity', Number(e.target.value))}>
            {[320, 450, 630, 800, 1000, 1275, 1600, 2000].map((c) => (
              <option key={c} value={c}>
                {toFa(c)} کیلوگرم ({toFa(Math.round(c / 75))} نفر)
              </option>
            ))}
          </Select>
        </Field>

        <Field label="سرعت نامی" required hint="متر بر ثانیه">
          <Select value={spec.speed} onChange={(e) => set('speed', Number(e.target.value))}>
            {[0.5, 0.63, 1, 1.6, 2, 2.5].map((s) => (
              <option key={s} value={s}>{toFa(s)} m/s</option>
            ))}
          </Select>
        </Field>

        <Field label="تعداد ورودی کابین" required group className="sm:col-span-2">
          <div className="flex gap-2">
            {[1, 2].map((n) => (
              <button
                key={n}
                onClick={() => set('doorCount', n)}
                className={cn(
                  'flex-1 rounded-xl border px-3 py-2.5 text-[14px] font-semibold transition-colors',
                  spec.doorCount === n
                    ? 'border-steel-800 bg-steel-800 text-white'
                    : 'border-line bg-paper text-steel-600 hover:border-steel-300',
                )}
              >
                {n === 1 ? 'یک ورودی' : 'دو ورودی (روبه‌رو)'}
              </button>
            ))}
          </div>
        </Field>
      </div>

      <div className="flex items-start gap-2.5 border-t border-line bg-steel-50 px-5 py-3">
        <Sparkles size={15} className="mt-0.5 shrink-0 text-signal-600" />
        <p className="text-[14px] leading-6 text-steel-600">
          اگر عددی را نمی‌دانید، پیش‌فرض را نگه دارید. لیست قطعات تخمینی است و فروشندگان هنگام
          ارائه پیشنهاد آن را با شما نهایی می‌کنند.
        </p>
      </div>
    </Card>
  )
}

function SliderField({
  label, value, min, max, unit, onChange, hint,
}: {
  label: string; value: number; min: number; max: number; unit: string
  onChange: (n: number) => void; hint?: string
}) {
  return (
    <Field label={label} hint={hint} required>
      <div className="flex items-center gap-3">
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-steel-200 accent-steel-800"
          aria-label={label}
        />
        <span className="num flex h-9 min-w-16 items-center justify-center rounded-xl border border-line bg-paper px-2 text-[15px] font-bold text-steel-900">
          {toFa(value)}
          <span className="mr-1 text-[13px] font-normal text-steel-400">{unit}</span>
        </span>
      </div>
    </Field>
  )
}

/* ── گام ۲: لیست قطعات ──────────────────────────────────────── */
function PartsList({
  parts, excluded, onToggle, onHover,
}: {
  parts: PartRequirement[]
  excluded: Set<string>
  onToggle: (key: string) => void
  onHover: (n: number | undefined) => void
}) {
  const groups: Priority[] = ['ضروری', 'توصیه‌شده', 'اختیاری']

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <p className="text-[15px] font-bold text-steel-900">
            <span className="num">{toFa(parts.length - excluded.size)}</span> قلم در لیست شما
          </p>
          <p className="mt-0.5 text-[14px] text-steel-500">
            اقلامی که لازم ندارید را بردارید. برای هر ردیف، دلیل انتخاب نوشته شده است.
          </p>
        </div>
        <Badge tone="signal">تعدادها بر اساس مشخصات شما محاسبه شده</Badge>
      </Card>

      {groups.map((g) => {
        const rows = parts.filter((p) => p.priority === g)
        if (rows.length === 0) return null
        return (
          <div key={g}>
            <h3 className="mb-2 flex items-center gap-2 text-[15px] font-bold text-steel-700">
              <Badge tone={priorityTone[g]}>
                {priorityIcon[g]}
                {g}
              </Badge>
              <span className="num text-[14px] font-normal text-steel-400">{toFa(rows.length)} قلم</span>
            </h3>
            <Card className="divide-y divide-line">
              {rows.map((p) => {
                const off = excluded.has(p.key)
                return (
                  <div
                    key={p.key}
                    onMouseEnter={() => onHover(p.marker)}
                    onMouseLeave={() => onHover(undefined)}
                    className={cn('flex gap-3 p-4 transition-colors', off ? 'bg-steel-50/70 opacity-55' : 'hover:bg-steel-50/50')}
                  >
                    <span className="mt-0.5 h-9 w-9 shrink-0 text-steel-300">
                      <PartSchematic kind={schematicFor(p.categoryId)} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {p.marker && (
                          <span className="num flex h-5 w-5 items-center justify-center rounded-full bg-steel-800 text-[12px] font-bold text-white">
                            {toFa(p.marker)}
                          </span>
                        )}
                        <h4 className={cn('text-[15px] font-bold text-steel-900', off && 'line-through')}>{p.name}</h4>
                        <span className="num rounded-2xl bg-steel-100 px-1.5 py-0.5 text-[13px] font-bold text-steel-700">
                          {toFa(p.quantity)} {p.unit}
                        </span>
                      </div>
                      <p className="mt-1 text-[14px] text-steel-600">{p.detail}</p>
                      <p className="mt-1.5 flex items-start gap-1.5 text-[14px] leading-5 text-steel-400">
                        <Info size={12} className="mt-0.5 shrink-0" />
                        {p.reason}
                      </p>
                    </div>

                    <button
                      onClick={() => onToggle(p.key)}
                      className={cn(
                        'h-8 shrink-0 self-start rounded-3xl border px-2.5 text-[14px] font-semibold transition-colors',
                        off
                          ? 'border-steel-300 text-steel-600 hover:border-steel-500'
                          : 'border-line text-steel-400 hover:border-alert hover:text-alert',
                      )}
                    >
                      {off ? 'افزودن' : 'حذف'}
                    </button>
                  </div>
                )
              })}
            </Card>
          </div>
        )
      })}
    </div>
  )
}

/* ── گام ۳: انتخاب محصول و ارسال ────────────────────────────── */
function SelectAndSend({
  parts, picked, onPick, onClear, title, setTitle, note, setNote, spec,
}: {
  parts: PartRequirement[]
  picked: Record<string, Product>
  onPick: (p: PartRequirement) => void
  onClear: (key: string) => void
  title: string
  setTitle: (v: string) => void
  note: string
  setNote: (v: string) => void
  spec: ElevatorSpec
}) {
  const pickedCount = parts.filter((p) => picked[p.key]).length

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[15px] font-bold text-steel-900">انتخاب محصول برای هر ردیف</p>
          <Badge tone={pickedCount === parts.length ? 'verify' : 'muted'}>
            {toFa(pickedCount)} از {toFa(parts.length)} انتخاب شده
          </Badge>
        </div>
        <p className="text-[14px] leading-6 text-steel-500">
          انتخاب محصول اختیاری است. ردیف‌هایی که محصول مشخص نکنید، به‌صورت «مشخصات فنی» برای
          فروشندگان ارسال می‌شود و آن‌ها پیشنهاد خودشان را می‌دهند.
        </p>
      </Card>

      <Card className="divide-y divide-line">
        {parts.map((p) => {
          const sel = picked[p.key]
          return (
            <div key={p.key} className="flex flex-wrap items-center gap-3 p-3.5">
              <span className="h-8 w-8 shrink-0 text-steel-300">
                <PartSchematic kind={schematicFor(p.categoryId)} />
              </span>
              <div className="min-w-40 flex-1">
                <p className="text-[15px] font-bold text-steel-900">{p.name}</p>
                <p className="num text-[13px] text-steel-400">{toFa(p.quantity)} {p.unit}</p>
              </div>

              {sel ? (
                <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-verify/30 bg-verify-soft px-2.5 py-1.5">
                  <Check size={13} className="shrink-0 text-verify" />
                  <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-steel-800">{sel.name}</span>
                  <button onClick={() => onClear(p.key)} className="shrink-0 text-steel-400 hover:text-alert" aria-label="حذف انتخاب">
                    <X size={13} />
                  </button>
                </div>
              ) : (
                <Button size="sm" variant="outline" onClick={() => onPick(p)}>
                  انتخاب محصول
                </Button>
              )}
            </div>
          )
        })}
      </Card>

      <Card className="space-y-4 p-4">
        <Field label="عنوان پروژه" hint="برای پیدا کردن راحت‌تر در پنل">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={`آسانسور ${elevatorTypeLabel[spec.type]} — ${toFa(spec.stops)} توقف`}
          />
        </Field>
        <Field label="توضیح برای فروشندگان" hint="اختیاری">
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="مثلاً: شهر محل پروژه، زمان‌بندی تحویل مرحله‌ای، محدودیت ابعاد چاه…"
          />
        </Field>
      </Card>
    </div>
  )
}

/* ── انتخاب‌گر محصول ────────────────────────────────────────── */
function ProductPicker({
  part, onClose, onSelect,
}: {
  part: PartRequirement
  onClose: () => void
  onSelect: (p: Product) => void
}) {
  const matches = matchProducts(part, allProducts)

  return (
    <Modal open onClose={onClose} title="انتخاب محصول" subtitle={part.name} size="lg">
      {matches.length === 0 ? (
        <p className="py-8 text-center text-[15px] text-steel-500">
          هنوز محصولی در این دسته ثبت نشده است. این ردیف را بدون انتخاب بفرستید تا فروشندگان
          پیشنهاد خودشان را بدهند.
        </p>
      ) : (
        <div className="space-y-2">
          {matches.map((p) => (
            <button
              key={p.id}
              onClick={() => onSelect(p)}
              className="flex w-full items-center gap-3 rounded-xl border border-line p-3 text-right transition-colors hover:border-steel-400 hover:bg-steel-50"
            >
              <span className="h-12 w-12 shrink-0 text-steel-300">
                <PartSchematic kind={schematicFor(p.categoryId)} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-bold text-steel-900">{p.name}</p>
                <p className="mt-0.5 text-[13px] text-steel-400"><span className="code">{p.partNumber}</span> — {p.brand}</p>
                <span className="mt-1 flex items-center gap-1.5">
                  <Stars value={p.rating} size={11} />
                  <span className="num text-[13px] text-steel-400">({toFa(p.reviewCount)})</span>
                </span>
              </div>
              <div className="shrink-0 text-left">
                <PriceBlock product={p} size="sm" />
              </div>
            </button>
          ))}
        </div>
      )}
    </Modal>
  )
}
