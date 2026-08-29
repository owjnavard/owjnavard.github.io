import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  ChevronDown, FileAudio, ImageIcon, Paperclip, Plus, Send, User,
} from 'lucide-react'
import { Badge, Button, Card, Empty, Field, Input, Modal, Select, Spinner, Textarea } from '@/components/ui'
import type { ProjectContext } from '@/layouts/ProjectLayout'
import { papi } from '@/lib/api/project-api'
import type { Task, TaskStageKey, TaskStatus } from '@/lib/api/project-types'
import { TASK_STAGES } from '@/lib/api/project-types'
import { taskStatusLabel, taskStatusTone } from '@/lib/labels'
import { cn, toFa } from '@/lib/utils'
import { useAuth, useToasts } from '@/store'

export default function Tasks() {
  const { project, elevators } = useOutletContext<ProjectContext>()
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState<TaskStageKey | null>('door-rail')
  const [elevatorFilter, setElevatorFilter] = useState('')
  const [editing, setEditing] = useState<Task | null>(null)
  const [detail, setDetail] = useState<Task | null>(null)

  const load = () => {
    setLoading(true)
    void papi.tasks(project.id).then((t) => {
      setTasks(t)
      setLoading(false)
    })
  }

  useEffect(load, [project.id])

  if (loading) return <Spinner />

  const visible = tasks.filter((t) => !elevatorFilter || t.elevatorId === elevatorFilter)

  const newTask = (stage: TaskStageKey): Task => ({
    id: '', projectId: project.id, elevatorId: elevatorFilter || elevators[0]?.id,
    stage, title: '', assignee: '', status: 'not_started', dueDate: '',
    description: '', attachments: [], ticket: [],
  })

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Select
          value={elevatorFilter}
          onChange={(e) => setElevatorFilter(e.target.value)}
          className="h-10 max-w-52"
        >
          <option value="">همه آسانسورها</option>
          {elevators.map((e) => (
            <option key={e.id} value={e.id}>{e.name}</option>
          ))}
        </Select>
        <Button variant="signal" onClick={() => setEditing(newTask(open ?? 'survey'))}>
          <Plus size={16} />
          ایجاد وظیفه
        </Button>
      </div>

      <div className="space-y-3">
        {TASK_STAGES.map((stage) => {
          const rows = visible.filter((t) => t.stage === stage.key)
          const done = rows.filter((t) => t.status === 'done').length
          const isOpen = open === stage.key
          const pct = rows.length ? (done / rows.length) * 100 : 0

          return (
            <Card key={stage.key} className="overflow-hidden">
              <button
                onClick={() => setOpen(isOpen ? null : stage.key)}
                className="flex w-full items-center gap-4 p-4 text-right transition-colors hover:bg-steel-50"
              >
                <ChevronDown
                  size={18}
                  className={cn('shrink-0 text-steel-400 transition-transform', isOpen && 'rotate-180')}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-[15px] font-extrabold text-steel-900">{stage.label}</h3>
                    {rows.length > 0 && (
                      <Badge tone={done === rows.length ? 'verify' : 'muted'}>
                        {toFa(done)} از {toFa(rows.length)}
                      </Badge>
                    )}
                  </div>
                  {rows.length > 0 && (
                    <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-steel-100">
                      <div className="h-full rounded-full bg-verify transition-[width]" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                </div>
              </button>

              {isOpen && (
                <div className="border-t border-line">
                  {rows.length === 0 ? (
                    <div className="p-5">
                      <Empty
                        title="وظیفه‌ای در این مرحله نیست"
                        action={
                          <Button size="sm" variant="outline" onClick={() => setEditing(newTask(stage.key))}>
                            ایجاد وظیفه
                          </Button>
                        }
                      />
                    </div>
                  ) : (
                    <div className="divide-y divide-line">
                      {rows.map((t) => {
                        const el = elevators.find((e) => e.id === t.elevatorId)
                        return (
                          <button
                            key={t.id}
                            onClick={() => setDetail(t)}
                            className="flex w-full flex-wrap items-center gap-3 p-4 text-right transition-colors hover:bg-steel-50"
                          >
                            <div className="min-w-48 flex-1">
                              <p className="text-[14.5px] font-bold text-steel-900">{t.title}</p>
                              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-steel-400">
                                <span className="flex items-center gap-1.5">
                                  <User size={12} />
                                  {t.assignee || 'بدون مسئول'}
                                </span>
                                {el && <span>{el.name}</span>}
                                {t.dueDate && <span className="num">سررسید {t.dueDate}</span>}
                                {t.attachments.length > 0 && (
                                  <span className="num flex items-center gap-1">
                                    <Paperclip size={11} />
                                    {toFa(t.attachments.length)}
                                  </span>
                                )}
                                {t.ticket.length > 0 && (
                                  <span className="num">{toFa(t.ticket.length)} پیام</span>
                                )}
                              </div>
                            </div>
                            <Badge tone={taskStatusTone[t.status]}>{taskStatusLabel[t.status]}</Badge>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </Card>
          )
        })}
      </div>

      {editing && (
        <TaskForm
          value={editing}
          elevators={elevators}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            load()
          }}
        />
      )}

      {detail && (
        <TaskDetail
          task={detail}
          onClose={() => setDetail(null)}
          onEdit={() => {
            setEditing(detail)
            setDetail(null)
          }}
          onChanged={load}
        />
      )}
    </>
  )
}

/* ── فرم وظیفه ──────────────────────────────────────────────── */
function TaskForm({
  value, elevators, onClose, onSaved,
}: {
  value: Task
  elevators: ProjectContext['elevators']
  onClose: () => void
  onSaved: () => void
}) {
  const [form, setForm] = useState<Task>(value)
  const [busy, setBusy] = useState(false)
  const push = useToasts((s) => s.push)
  const set = <K extends keyof Task>(k: K, v: Task[K]) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async () => {
    if (form.title.trim().length < 3) {
      push('عنوان وظیفه را وارد کنید.', 'error')
      return
    }
    setBusy(true)
    await papi.saveTask(form)
    push(form.id ? 'وظیفه به‌روز شد' : 'وظیفه ایجاد شد')
    onSaved()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={form.id ? 'ویرایش وظیفه' : 'ایجاد وظیفه'}
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>انصراف</Button>
          <Button variant="signal" loading={busy} onClick={submit}>ذخیره</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="عنوان وظیفه" required>
          <Input value={form.title} onChange={(e) => set('title', e.target.value)} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="مرحله" required>
            <Select value={form.stage} onChange={(e) => set('stage', e.target.value as TaskStageKey)}>
              {TASK_STAGES.map((s) => (
                <option key={s.key} value={s.key}>{s.label}</option>
              ))}
            </Select>
          </Field>
          <Field label="آسانسور">
            <Select value={form.elevatorId ?? ''} onChange={(e) => set('elevatorId', e.target.value || undefined)}>
              <option value="">کل پروژه</option>
              {elevators.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="مسئول" required>
            <Input value={form.assignee} onChange={(e) => set('assignee', e.target.value)} />
          </Field>
          <Field label="تاریخ سررسید">
            <Input
              value={form.dueDate}
              onChange={(e) => set('dueDate', e.target.value)}
              placeholder="۱۴۰۳/۰۹/۲۵"
              className="num"
            />
          </Field>
        </div>

        <Field label="وضعیت" required group>
          <div className="grid grid-cols-3 gap-2">
            {(['not_started', 'in_progress', 'done'] as TaskStatus[]).map((s) => (
              <button
                key={s}
                onClick={() => set('status', s)}
                className={cn(
                  'rounded-xl border py-2.5 text-[13px] font-semibold transition-colors',
                  form.status === s
                    ? 'border-steel-800 bg-steel-800 text-white'
                    : 'border-line bg-paper text-steel-600 hover:border-steel-300',
                )}
              >
                {taskStatusLabel[s]}
              </button>
            ))}
          </div>
        </Field>

        <Field label="توضیحات" hint="متن، عکس و فایل صوتی">
          <Textarea value={form.description ?? ''} onChange={(e) => set('description', e.target.value)} />
        </Field>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => set('attachments', [...form.attachments, { kind: 'image', name: `عکس-${form.attachments.length + 1}.jpg` }])}
          >
            <ImageIcon size={14} />
            افزودن عکس
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => set('attachments', [...form.attachments, { kind: 'audio', name: `صوت-${form.attachments.length + 1}.m4a` }])}
          >
            <FileAudio size={14} />
            افزودن فایل صوتی
          </Button>
        </div>

        {form.attachments.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {form.attachments.map((a, i) => (
              <span key={i} className="flex items-center gap-2 rounded-full bg-steel-100 px-3 py-1.5 text-[12.5px] text-steel-700">
                {a.kind === 'audio' ? <FileAudio size={12} /> : <ImageIcon size={12} />}
                {a.name}
                <button
                  onClick={() => set('attachments', form.attachments.filter((_, j) => j !== i))}
                  className="text-steel-400 hover:text-alert"
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}

/* ── جزئیات وظیفه و تیکت ────────────────────────────────────── */
function TaskDetail({
  task, onClose, onEdit, onChanged,
}: {
  task: Task
  onClose: () => void
  onEdit: () => void
  onChanged: () => void
}) {
  const [messages, setMessages] = useState(task.ticket)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const user = useAuth((s) => s.user)

  const send = async () => {
    if (!draft.trim()) return
    setBusy(true)
    await papi.addTicketMessage(
      task.id,
      draft.trim(),
      user?.name ?? 'شما',
      user?.role === 'admin' ? 'admin' : user?.role === 'seller' ? 'seller' : 'buyer',
    )
    setMessages((m) => [
      ...m,
      { id: `m${m.length + 1}`, author: user?.name ?? 'شما', role: 'buyer', body: draft.trim(), at: 'همین حالا' },
    ])
    setDraft('')
    setBusy(false)
    onChanged()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={task.title}
      subtitle={`مسئول: ${task.assignee || '—'}`}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>بستن</Button>
          <Button variant="outline" onClick={onEdit}>ویرایش وظیفه</Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          <Badge tone={taskStatusTone[task.status]}>{taskStatusLabel[task.status]}</Badge>
          {task.dueDate && <span className="num text-[13px] text-steel-400">سررسید {task.dueDate}</span>}
        </div>

        {task.description && (
          <p className="rounded-2xl border border-line px-4 py-3.5 text-[14px] leading-8 text-steel-600">
            {task.description}
          </p>
        )}

        {task.attachments.length > 0 && (
          <div>
            <p className="mb-2 text-[13px] font-bold text-steel-700">پیوست‌ها</p>
            <div className="flex flex-wrap gap-2">
              {task.attachments.map((a, i) => (
                <span key={i} className="flex items-center gap-2 rounded-xl border border-line px-3.5 py-2 text-[13px] text-steel-700">
                  {a.kind === 'audio' ? <FileAudio size={14} className="text-steel-400" /> : <ImageIcon size={14} className="text-steel-400" />}
                  {a.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* تیکت */}
        <div>
          <p className="mb-2.5 text-[13px] font-bold text-steel-700">
            گفتگو
            <span className="num mr-2 font-normal text-steel-400">({toFa(messages.length)})</span>
          </p>

          <div className="mb-3 max-h-64 space-y-2.5 overflow-y-auto">
            {messages.length === 0 && (
              <p className="rounded-xl bg-steel-50 px-4 py-3 text-[13px] text-steel-500">
                هنوز پیامی رد و بدل نشده است.
              </p>
            )}
            {messages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  'rounded-2xl px-4 py-3',
                  m.role === 'buyer' ? 'bg-steel-50' : 'border border-signal-300 bg-signal-50',
                )}
              >
                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <span className="text-[13px] font-bold text-steel-800">{m.author}</span>
                  <span className="num text-[12px] text-steel-400">{m.at}</span>
                </div>
                <p className="text-[13.5px] leading-7 text-steel-600">{m.body}</p>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder="پیام خود را بنویسید…"
              className="flex-1"
            />
            <Button variant="signal" loading={busy} onClick={send}>
              <Send size={15} />
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
