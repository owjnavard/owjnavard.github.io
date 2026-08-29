import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Building2, Check, Eye, Package, Pencil, Plus, Send, Sparkles, Trash2, X,
} from 'lucide-react'
import { Badge, Button, Card, Empty, Field, Input, Modal, Select, Spinner, Textarea } from '@/components/ui'
import type { ProjectContext } from '@/layouts/ProjectLayout'
import { papi } from '@/lib/api/project-api'
import { api } from '@/lib/api'
import { generateParts } from '@/features/rfq/parts'
import type { ProjectRequest, RequestKind, RequestLine, RequestStatus } from '@/lib/api/project-types'
import type { Seller } from '@/lib/api/types'
import {
  requestKindHint, requestKindLabel, requestStatusLabel, requestStatusTone,
} from '@/lib/labels'
import { cn, toEn, toFa, toman } from '@/lib/utils'
import { useToasts } from '@/store'

const KIND_ICON: Record<RequestKind, React.ReactNode> = {
  company: <Building2 size={16} />,
  package: <Package size={16} />,
  smart: <Sparkles size={16} />,
}

export default function Requests() {
  const { project, elevators } = useOutletContext<ProjectContext>()
  const [requests, setRequests] = useState<ProjectRequest[]>([])
  const [sellers, setSellers] = useState<Seller[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState<RequestKind | null>(null)
  const [editing, setEditing] = useState<ProjectRequest | null>(null)
  const [viewing, setViewing] = useState<ProjectRequest | null>(null)
  const [offersOf, setOffersOf] = useState<ProjectRequest | null>(null)
  const push = useToasts((s) => s.push)

  const load = () => {
    setLoading(true)
    void Promise.all([papi.requests(project.id), api.sellers()]).then(([r, s]) => {
      setRequests(r)
      setSellers(s)
      setLoading(false)
    })
  }

  useEffect(load, [project.id])

  if (loading) return <Spinner />

  const remove = async (r: ProjectRequest) => {
    await papi.deleteRequest(r.id)
    push(`درخواست ${r.code} حذف شد`)
    load()
  }

  return (
    <>
      {/* سه نوع درخواست */}
      <div className="mb-5 grid gap-4 md:grid-cols-3">
        {(['company', 'package', 'smart'] as RequestKind[]).map((k) => (
          <Card key={k} className="surface-hover flex flex-col p-5">
            <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-steel-100 text-steel-700">
              {KIND_ICON[k]}
            </span>
            <h3 className="text-[15px] font-extrabold text-steel-900">{requestKindLabel[k]}</h3>
            <p className="mt-1.5 flex-1 text-[13px] leading-7 text-steel-500">{requestKindHint[k]}</p>
            <Button variant="outline" className="mt-4 w-full" onClick={() => setCreating(k)}>
              <Plus size={15} />
              ثبت درخواست
            </Button>
          </Card>
        ))}
      </div>

      <h2 className="mb-3 text-[15px] font-extrabold text-steel-900">
        درخواست‌های این پروژه
        <span className="num mr-2 text-[14px] font-normal text-steel-400">({toFa(requests.length)})</span>
      </h2>

      {requests.length === 0 ? (
        <Empty title="هنوز درخواستی ثبت نشده" description="از یکی از سه گزینه بالا شروع کنید." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {requests.map((r) => {
            const el = elevators.find((e) => e.id === r.elevatorId)
            const best = r.offers.length ? Math.min(...r.offers.map((o) => o.total)) : 0
            return (
              <Card key={r.id} className="flex flex-col p-5">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className="code text-[12px] font-bold text-steel-500">{r.code}</span>
                      <Badge tone={requestStatusTone[r.status]}>{requestStatusLabel[r.status]}</Badge>
                      <Badge tone="muted">{requestKindLabel[r.kind]}</Badge>
                    </div>
                    <h3 className="text-[15px] font-extrabold text-steel-900">{r.title}</h3>
                    <p className="num mt-1 text-[12.5px] text-steel-400">
                      {el ? `${el.name} — ` : ''}
                      {toFa(r.lines.length)} قلم — ثبت {r.createdAt}
                    </p>
                  </div>
                </div>

                {r.offers.length > 0 && (
                  <div className="mb-3 rounded-xl bg-signal-50 px-4 py-2.5">
                    <p className="text-[13px] text-steel-700">
                      <span className="num font-extrabold">{toFa(r.offers.length)}</span> پیشنهاد دریافت شد
                      {best > 0 && (
                        <>
                          {' '}— از <span className="num font-extrabold">{toman(best)}</span> تومان
                        </>
                      )}
                    </p>
                  </div>
                )}

                <div className="mt-auto flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setViewing(r)}>
                    <Eye size={14} />
                    مشاهده درخواست
                  </Button>
                  <Button
                    size="sm"
                    variant={r.offers.length ? 'signal' : 'quiet'}
                    disabled={!r.offers.length}
                    onClick={() => setOffersOf(r)}
                  >
                    مشاهده پیشنهادها
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(r)}>
                    <Pencil size={14} />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(r)}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {(creating || editing) && (
        <RequestForm
          kind={creating ?? editing!.kind}
          existing={editing}
          projectId={project.id}
          elevators={elevators}
          onClose={() => {
            setCreating(null)
            setEditing(null)
          }}
          onSaved={() => {
            setCreating(null)
            setEditing(null)
            load()
          }}
        />
      )}

      {viewing && <ViewRequest request={viewing} onClose={() => setViewing(null)} />}

      {offersOf && (
        <OffersModal
          request={offersOf}
          sellers={sellers}
          onClose={() => setOffersOf(null)}
          onDone={() => {
            setOffersOf(null)
            load()
          }}
        />
      )}
    </>
  )
}

/* ── فرم ثبت درخواست ────────────────────────────────────────── */
function RequestForm({
  kind, existing, projectId, elevators, onClose, onSaved,
}: {
  kind: RequestKind
  existing: ProjectRequest | null
  projectId: string
  elevators: ProjectContext['elevators']
  onClose: () => void
  onSaved: () => void
}) {
  const [elevatorId, setElevatorId] = useState(existing?.elevatorId ?? elevators[0]?.id ?? '')
  const [title, setTitle] = useState(existing?.title ?? '')
  const [note, setNote] = useState(existing?.note ?? '')
  const [lines, setLines] = useState<RequestLine[]>(existing?.lines ?? [])
  const status: RequestStatus = existing?.status ?? 'draft'
  const [busy, setBusy] = useState(false)
  const push = useToasts((s) => s.push)

  const elevator = elevators.find((e) => e.id === elevatorId)

  /* استعلام هوشمند: قطعات از مشخصات آسانسور محاسبه می‌شوند */
  const generate = () => {
    if (!elevator) return
    const parts = generateParts({
      type: elevator.kind === 'traction-gearless'
        ? 'mrl'
        : elevator.kind === 'traction-geared'
          ? 'traction'
          : 'hydraulic',
      stops: elevator.stops,
      capacity: elevator.capacityKg,
      speed: elevator.speed,
      doorCount: 1,
      doorType: 'auto',
      usage: 'residential',
      travelHeight: elevator.travel,
    })
    setLines(
      parts.map((p, i) => ({
        id: `rl${i + 1}`,
        title: p.name,
        spec: p.detail,
        quantity: p.quantity,
        unit: p.unit,
      })),
    )
    push(`${toFa(parts.length)} قلم محاسبه شد`)
  }

  useEffect(() => {
    if (kind === 'smart' && !existing && elevator && lines.length === 0) generate()
    if (kind === 'package' && !existing && lines.length === 0 && elevator) {
      setLines([
        {
          id: 'rl1',
          title: `پکیج کامل ${toFa(elevator.stops)} توقف — ${toFa(elevator.capacityKg)} کیلوگرم`,
          quantity: 1,
          unit: 'پکیج',
        },
      ])
    }
  }, [kind, elevator?.id])

  const setLine = (i: number, patch: Partial<RequestLine>) =>
    setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)))

  const addLine = () =>
    setLines((ls) => [...ls, { id: `rl${ls.length + 1}`, title: '', quantity: 1, unit: 'عدد' }])

  const submit = async (send: boolean) => {
    if (!title.trim() && kind !== 'company') {
      push('عنوان درخواست را وارد کنید.', 'error')
      return
    }
    setBusy(true)
    try {
      await papi.saveRequest({
        id: existing?.id ?? '',
        code: existing?.code ?? '',
        projectId,
        elevatorId: elevatorId || undefined,
        kind,
        title: title.trim() || requestKindLabel[kind],
        note: note || undefined,
        lines: kind === 'company' ? [] : lines.filter((l) => l.title.trim()),
        offers: existing?.offers ?? [],
        status: send ? 'sent' : status,
        createdAt: existing?.createdAt ?? '',
      })
      push(send ? 'درخواست ارسال شد' : 'پیش‌نویس ذخیره شد')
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
      title={existing ? `ویرایش ${existing.code}` : requestKindLabel[kind]}
      subtitle={requestKindHint[kind]}
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>انصراف</Button>
          <Button variant="outline" loading={busy} onClick={() => submit(false)}>ذخیره پیش‌نویس</Button>
          <Button variant="signal" loading={busy} onClick={() => submit(true)}>
            <Send size={15} />
            ارسال درخواست
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="آسانسور مرتبط" hint={kind === 'company' ? 'اختیاری' : undefined}>
            <Select value={elevatorId} onChange={(e) => setElevatorId(e.target.value)}>
              <option value="">کل پروژه</option>
              {elevators.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="عنوان درخواست" required>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={requestKindLabel[kind]} />
          </Field>
        </div>

        {kind === 'company' ? (
          <div className="rounded-2xl bg-steel-50 px-4 py-4 text-[13.5px] leading-7 text-steel-600">
            در این حالت فقط <span className="font-bold text-steel-800">مشخصات پروژه</span> برای
            شرکت‌های آسانسوری ارسال می‌شود — نام پروژه، آدرس، و مشخصات فنی آسانسورها.
            فهرست قطعات ارسال نمی‌شود.
          </div>
        ) : (
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[14px] font-bold text-steel-800">
                اقلام درخواست
                <span className="num mr-2 font-normal text-steel-400">({toFa(lines.length)})</span>
              </p>
              <div className="flex gap-2">
                {kind === 'smart' && (
                  <Button size="sm" variant="outline" onClick={generate} disabled={!elevator}>
                    <Sparkles size={14} />
                    محاسبه دوباره
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={addLine}>
                  <Plus size={14} />
                  افزودن قلم
                </Button>
              </div>
            </div>

            {lines.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-line py-8 text-center text-[13.5px] text-steel-400">
                قلمی اضافه نشده است.
              </p>
            ) : (
              <div className="max-h-80 space-y-2 overflow-y-auto rounded-2xl border border-line p-3">
                {lines.map((l, i) => (
                  <div key={i} className="grid items-center gap-2 rounded-xl bg-steel-50 p-2.5 sm:grid-cols-[1fr_90px_90px_36px]">
                    <div className="min-w-0">
                      <input
                        value={l.title}
                        onChange={(e) => setLine(i, { title: e.target.value })}
                        placeholder="نام قلم"
                        className="h-9 w-full rounded-lg border border-line bg-paper px-3 text-[13.5px] font-semibold focus:border-steel-500 focus:outline-none"
                      />
                      {l.spec && <p className="mt-1 truncate px-1 text-[12px] text-steel-400">{l.spec}</p>}
                    </div>
                    <input
                      value={toFa(l.quantity)}
                      onChange={(e) =>
                        setLine(i, { quantity: Number(toEn(e.target.value).replace(/\D/g, '')) || 1 })
                      }
                      className="num h-9 rounded-lg border border-line bg-paper px-2 text-center text-[13.5px] focus:border-steel-500 focus:outline-none"
                      inputMode="numeric"
                    />
                    <input
                      value={l.unit}
                      onChange={(e) => setLine(i, { unit: e.target.value })}
                      className="h-9 rounded-lg border border-line bg-paper px-2 text-center text-[13px] focus:border-steel-500 focus:outline-none"
                    />
                    <button
                      onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-steel-400 transition-colors hover:bg-alert-soft hover:text-alert"
                      aria-label="حذف قلم"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {kind === 'smart' && (
              <p className="mt-2 text-[12.5px] leading-6 text-steel-500">
                اقلام از مشخصات آسانسور محاسبه شده‌اند. می‌توانید تعداد را ویرایش کنید، قلمی را
                حذف کنید یا از فهرست محصولات سایت قلم جدید اضافه کنید.
              </p>
            )}
          </div>
        )}

        <Field label="توضیحات" hint="اختیاری">
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="زمان‌بندی تحویل، شرایط حمل، نکات خاص پروژه…"
          />
        </Field>
      </div>
    </Modal>
  )
}

/* ── مشاهده درخواست ─────────────────────────────────────────── */
function ViewRequest({ request, onClose }: { request: ProjectRequest; onClose: () => void }) {
  return (
    <Modal open onClose={onClose} title={request.title} subtitle={request.code} size="lg">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Badge tone={requestStatusTone[request.status]}>{requestStatusLabel[request.status]}</Badge>
          <Badge tone="muted">{requestKindLabel[request.kind]}</Badge>
          <span className="num text-[13px] text-steel-400">ثبت {request.createdAt}</span>
        </div>

        {request.lines.length > 0 ? (
          <div className="overflow-hidden rounded-2xl border border-line">
            {request.lines.map((l, i) => (
              <div key={l.id} className="flex items-start justify-between gap-3 border-b border-line p-3.5 last:border-0">
                <div className="flex min-w-0 gap-3">
                  <span className="num flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-steel-100 text-[12px] font-bold text-steel-600">
                    {toFa(i + 1)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold text-steel-900">{l.title}</p>
                    {l.spec && <p className="mt-0.5 text-[13px] text-steel-500">{l.spec}</p>}
                  </div>
                </div>
                <span className="num shrink-0 rounded-full bg-steel-100 px-3 py-1 text-[13px] font-bold text-steel-700">
                  {toFa(l.quantity)} {l.unit}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-2xl bg-steel-50 px-4 py-4 text-[13.5px] leading-7 text-steel-600">
            این درخواست فهرست قطعات ندارد؛ فقط مشخصات پروژه برای شرکت‌های آسانسوری ارسال شده است.
          </p>
        )}

        {request.note && (
          <div>
            <p className="mb-1.5 text-[13px] font-bold text-steel-700">توضیحات</p>
            <p className="rounded-xl border border-line px-4 py-3 text-[13.5px] leading-7 text-steel-600">
              {request.note}
            </p>
          </div>
        )}
      </div>
    </Modal>
  )
}

/* ── پیشنهادها ──────────────────────────────────────────────── */
function OffersModal({
  request, sellers, onClose, onDone,
}: {
  request: ProjectRequest
  sellers: Seller[]
  onClose: () => void
  onDone: () => void
}) {
  const [busy, setBusy] = useState('')
  const push = useToasts((s) => s.push)
  const cheapest = Math.min(...request.offers.map((o) => o.total))

  const decide = async (offerId: string, accept: boolean) => {
    setBusy(offerId)
    await papi.decideOffer(request.id, offerId, accept)
    push(
      accept
        ? 'پیشنهاد تأیید شد و اقلام به انبار پروژه اضافه شدند'
        : 'پیشنهاد رد شد — می‌توانید درخواست جدید صادر کنید',
    )
    onDone()
  }

  return (
    <Modal open onClose={onClose} title="پیشنهادهای دریافتی" subtitle={`${request.code} — ${request.title}`} size="lg">
      <div className="grid gap-3 md:grid-cols-2">
        {request.offers.map((o) => {
          const seller = sellers.find((s) => s.id === o.sellerId)
          const isCheapest = o.total === cheapest
          const decided = o.status !== 'pending'
          return (
            <Card
              key={o.id}
              className={cn(
                'flex flex-col overflow-hidden',
                o.status === 'accepted' && 'border-verify ring-1 ring-verify/25',
                o.status === 'rejected' && 'opacity-55',
              )}
            >
              {isCheapest && o.status === 'pending' && (
                <div className="bg-signal-50 px-4 py-1.5">
                  <Badge tone="signal">کمترین قیمت</Badge>
                </div>
              )}
              <div className="flex-1 p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="truncate text-[14px] font-extrabold text-steel-900">
                    {seller?.name ?? 'فروشنده'}
                  </p>
                  {o.status === 'accepted' && <Badge tone="verify"><Check size={11} />تأیید شد</Badge>}
                  {o.status === 'rejected' && <Badge tone="alert">رد شد</Badge>}
                </div>

                <p className="text-[12.5px] text-steel-400">مبلغ کل</p>
                <p className="num mb-3 text-xl font-extrabold text-steel-900">
                  {toman(o.total)}
                  <span className="mr-1.5 text-[12px] font-normal text-steel-400">تومان</span>
                </p>

                <dl className="space-y-1.5 text-[13px]">
                  <div className="flex justify-between">
                    <dt className="text-steel-500">زمان تحویل</dt>
                    <dd className="num font-bold">{toFa(o.leadTimeDays)} روز</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-steel-500">اعتبار تا</dt>
                    <dd className="num font-bold">{o.validUntil}</dd>
                  </div>
                </dl>

                {o.note && (
                  <p className="mt-3 rounded-xl bg-steel-50 px-3 py-2 text-[12.5px] leading-6 text-steel-600">
                    {o.note}
                  </p>
                )}
              </div>

              {!decided && request.status !== 'approved' && (
                <div className="flex gap-2 border-t border-line p-3">
                  <Button
                    size="sm"
                    variant={isCheapest ? 'signal' : 'primary'}
                    className="flex-1"
                    loading={busy === o.id}
                    onClick={() => decide(o.id, true)}
                  >
                    <Check size={14} />
                    تأیید
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => decide(o.id, false)}>
                    <X size={14} />
                    رد
                  </Button>
                </div>
              )}
            </Card>
          )
        })}
      </div>

      <p className="mt-4 rounded-xl bg-steel-50 px-4 py-3 text-[13px] leading-7 text-steel-600">
        با تأیید یک پیشنهاد، اقلام آن به <span className="font-bold">انبار پروژه</span> اضافه
        می‌شوند و بقیه پیشنهادها رد می‌شوند. با رد کردن، می‌توانید درخواست جدیدی صادر کنید.
      </p>
    </Modal>
  )
}
