import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Calculator, ChevronLeft, Info } from 'lucide-react'
import { Card, Field, Input, Select } from '@/components/ui'
import type { ProjectContext } from '@/layouts/ProjectLayout'
import { CALCULATIONS } from '@/features/calc/definitions'
import { cn, toEn, toFa } from '@/lib/utils'

/* ══════════════════════════════════════════════════════════════
   تب محاسبات فنی

   دو ستونه: سمت راست فهرست محاسبات، سمت چپ فرم همان محاسبه.
   ورودی‌هایی که در مشخصات آسانسور وجود دارند (سرعت، ظرفیت، کورس،
   تعلیق) خودکار پر می‌شوند تا کاربر دوباره تایپ نکند.
   ══════════════════════════════════════════════════════════════ */

/** مقادیر پیش‌فرض برای ورودی‌هایی که از مشخصات آسانسور نمی‌آیند */
const FALLBACK: Record<string, number> = {
  cabinHeight: 2.3, guardHeight: 1.1, available: 4.2, depth: 1.6,
  rpm: 1400, sheave: 320, gearRatio: 1,
  cabinWeight: 800, balance: 0.5, soilPressure: 2,
  breaking: 54, ropeCount: 4, ropeWeight: 0.35,
  panelHeight: 1.2, frameWeight: 180, blockWeight: 25,
  railSection: 15.5, bracketSpan: 2.5, cwtWeight: 1115,
  efficiency: 0.85, distance: 1600, diverter: 0,
  width: 110, depthCabin: 140, pq: 1430,
}

export default function Calculations() {
  const { elevators } = useOutletContext<ProjectContext>()
  const [elevatorId, setElevatorId] = useState(elevators[0]?.id ?? '')
  const [active, setActive] = useState(CALCULATIONS[0].key)
  const [values, setValues] = useState<Record<string, number>>({})

  const elevator = elevators.find((e) => e.id === elevatorId)
  const calc = CALCULATIONS.find((c) => c.key === active)!

  /* با تغییر آسانسور یا محاسبه، ورودی‌ها از مشخصات آسانسور پر می‌شوند */
  useEffect(() => {
    const next: Record<string, number> = {}
    for (const f of calc.inputs) {
      if (f.from && elevator) {
        const v = elevator[f.from]
        next[f.key] = typeof v === 'number' ? v : FALLBACK[f.key] ?? 0
      } else {
        next[f.key] = FALLBACK[f.key] ?? 0
      }
    }
    // چند مقدار مشتق‌شده که پیش‌فرض بهتری از روی آسانسور دارند
    if (elevator) {
      if ('pq' in next) next.pq = FALLBACK.cabinWeight + elevator.capacityKg
      if ('cwtWeight' in next) next.cwtWeight = FALLBACK.cabinWeight + 0.5 * elevator.capacityKg
      if ('efficiency' in next) {
        next.efficiency = elevator.kind === 'traction-gearless' ? 0.85 : 0.6
      }
    }
    setValues(next)
  }, [active, elevatorId, elevator?.id])

  const results = useMemo(() => {
    try {
      return calc.compute(values)
    } catch {
      return []
    }
  }, [calc, values])

  if (elevators.length === 0) {
    return (
      <Card className="p-10 text-center">
        <Calculator size={22} className="mx-auto mb-3 text-steel-300" />
        <p className="font-bold text-steel-800">اول یک آسانسور ثبت کنید</p>
        <p className="mt-1.5 text-[14px] text-steel-500">
          محاسبات از روی مشخصات آسانسور انجام می‌شوند.
        </p>
      </Card>
    )
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
      {/* فهرست محاسبات */}
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <Card className="overflow-hidden">
          <div className="border-b border-line p-4">
            <Field label="آسانسور">
              <Select value={elevatorId} onChange={(e) => setElevatorId(e.target.value)}>
                {elevators.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                    {e.description ? ` — ${e.description}` : ''}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <nav className="max-h-[60vh] overflow-y-auto">
            {CALCULATIONS.map((c) => (
              <button
                key={c.key}
                onClick={() => setActive(c.key)}
                className={cn(
                  'flex w-full items-center justify-between gap-2 border-b border-line px-4 py-3 text-right text-[13.5px] transition-colors last:border-0',
                  active === c.key
                    ? 'bg-steel-800 font-bold text-white'
                    : 'text-steel-600 hover:bg-steel-50 hover:text-steel-900',
                )}
              >
                <span className="min-w-0 truncate">{c.title}</span>
                <ChevronLeft
                  size={14}
                  className={cn('shrink-0', active === c.key ? 'text-signal-400' : 'text-steel-300')}
                />
              </button>
            ))}
          </nav>
        </Card>
      </aside>

      {/* فرم محاسبه */}
      <div className="min-w-0 space-y-5">
        <Card>
          <div className="border-b border-line p-5">
            <h2 className="text-[17px] font-extrabold text-steel-900">{calc.title}</h2>
            <p className="mt-1.5 text-[14px] leading-7 text-steel-500">{calc.description}</p>
          </div>

          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {calc.inputs.map((f) => (
              <Field
                key={f.key}
                label={f.label}
                hint={[f.unit, f.hint].filter(Boolean).join(' — ') || undefined}
              >
                <div className="relative">
                  <Input
                    value={toFa(values[f.key] ?? '')}
                    onChange={(e) =>
                      setValues((v) => ({
                        ...v,
                        [f.key]: Number(toEn(e.target.value).replace(/[^\d.]/g, '')) || 0,
                      }))
                    }
                    inputMode="decimal"
                    className="num pl-14"
                  />
                  {f.unit && (
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12.5px] text-steel-400">
                      {f.unit}
                    </span>
                  )}
                </div>
                {f.from && elevator && (
                  <span className="mt-1 block text-[12px] text-verify">از مشخصات {elevator.name} پر شد</span>
                )}
              </Field>
            ))}
          </div>
        </Card>

        {/* نتیجه */}
        <Card className="overflow-hidden border-signal-300">
          <h3 className="border-b border-signal-300 bg-signal-50 px-5 py-3 text-[15px] font-extrabold text-steel-900">
            نتیجه محاسبه
          </h3>
          <dl className="divide-y divide-line">
            {results.map((r, i) => (
              <div key={i} className="px-5 py-3.5">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <dt className="text-[14px] text-steel-600">{r.label}</dt>
                  <dd className="num text-[17px] font-extrabold text-steel-900">
                    {r.value}
                    {r.unit && <span className="mr-1.5 text-[12.5px] font-normal text-steel-400">{r.unit}</span>}
                  </dd>
                </div>
                {r.note && (
                  <p className="mt-2 flex items-start gap-2 rounded-xl bg-notice-soft px-3 py-2 text-[13px] leading-6 text-notice">
                    <Info size={14} className="mt-0.5 shrink-0" />
                    {r.note}
                  </p>
                )}
              </div>
            ))}
          </dl>
          <p className="border-t border-line bg-steel-50 px-5 py-3 text-[12.5px] leading-6 text-steel-500">
            نتایج تخمینی و برای کنترل اولیه‌اند. تأیید نهایی با محاسبات مهندس ناظر و شرکت
            بازرسی است.
          </p>
        </Card>
      </div>
    </div>
  )
}
