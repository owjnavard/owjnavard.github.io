import * as seed from './project-seed'
import type {
  Client, Elevator, Formula, HistoryEvent, InstructionTemplate, InventoryItem,
  Project, ProjectRequest, RequestOffer, Task,
} from './project-types'
import type { ID } from './types'

/* ══════════════════════════════════════════════════════════════
   لایه دیتای پروژه

   همان الگوی api مارکت‌پلیس: اگر VITE_API_URL خالی باشد روی دیتای
   نمونه و localStorage کار می‌کند، وگرنه روی REST لاراول.
   نگاشت مسیرها در docs/API-V2.md آمده است.
   ══════════════════════════════════════════════════════════════ */

const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
const LIVE = BASE.length > 0

async function http<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  })
  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.message ?? 'ارتباط با سرور برقرار نشد.')
  return (data?.data ?? data) as T
}

/* ── حالت دمو ───────────────────────────────────────────────── */
const KEY = 'am.v2.db'

interface DB {
  clients: Client[]
  projects: Project[]
  elevators: Elevator[]
  requests: ProjectRequest[]
  inventory: InventoryItem[]
  tasks: Task[]
  history: HistoryEvent[]
  formulas: Formula[]
  instructions: InstructionTemplate[]
}

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as DB
  } catch {
    /* دیتای خراب را نادیده بگیر */
  }
  return {
    clients: seed.clients,
    projects: seed.projects,
    elevators: seed.elevators,
    requests: seed.projectRequests,
    inventory: seed.inventory,
    tasks: seed.tasks,
    history: seed.history,
    formulas: seed.formulas,
    instructions: seed.instructions,
  }
}

let db: DB = load()

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch {
    /* سهمیه پر است — در دمو مهم نیست */
  }
}

export function resetProjectData() {
  localStorage.removeItem(KEY)
  db = load()
}

const wait = (ms = 120) => new Promise((r) => setTimeout(r, ms))
const uid = () => Math.random().toString(36).slice(2, 9)
const now = 'همین حالا'

function log(projectId: ID, kind: HistoryEvent['kind'], title: string, detail?: string, actor = 'شما') {
  db.history = [
    { id: `h${uid()}`, projectId, kind, title, detail, actor, at: now },
    ...db.history,
  ]
}

export const papi = {
  /* ── مشتریان ──────────────────────────────────────────────── */
  async clients(): Promise<Client[]> {
    if (LIVE) return http('/clients')
    await wait(60)
    return db.clients
  },

  async saveClient(c: Client): Promise<Client> {
    if (LIVE) return http('/clients', { method: 'POST', body: JSON.stringify(c) })
    await wait(120)
    const rec = c.id ? c : { ...c, id: `cl${uid()}` }
    db.clients = c.id ? db.clients.map((x) => (x.id === rec.id ? rec : x)) : [...db.clients, rec]
    save()
    return rec
  },

  /* ── پروژه‌ها ─────────────────────────────────────────────── */
  async projects(includeArchived = false): Promise<Project[]> {
    if (LIVE) return http(`/projects?archived=${includeArchived ? 1 : 0}`)
    await wait(120)
    return includeArchived ? db.projects : db.projects.filter((p) => !p.archived)
  },

  async project(id: ID): Promise<Project | null> {
    if (LIVE) return http(`/projects/${id}`)
    await wait(90)
    return db.projects.find((p) => p.id === id || p.code === id) ?? null
  },

  async saveProject(input: Project): Promise<Project> {
    if (LIVE) {
      return input.id
        ? http(`/projects/${input.id}`, { method: 'PUT', body: JSON.stringify(input) })
        : http('/projects', { method: 'POST', body: JSON.stringify(input) })
    }
    await wait(220)
    const exists = db.projects.some((p) => p.id === input.id)
    const rec: Project = exists
      ? input
      : {
          ...input,
          id: `pr${uid()}`,
          code: `PRJ-${Math.floor(1_403_000 + Math.random() * 999)}`,
          createdAt: now,
        }
    db.projects = exists ? db.projects.map((p) => (p.id === rec.id ? rec : p)) : [rec, ...db.projects]
    log(rec.id, 'project', exists ? 'اطلاعات پروژه ویرایش شد' : 'پروژه ایجاد شد')
    save()
    return rec
  },

  async archiveProject(id: ID, archived: boolean): Promise<void> {
    if (LIVE) return http(`/projects/${id}/archive`, { method: 'PATCH', body: JSON.stringify({ archived }) })
    await wait(140)
    db.projects = db.projects.map((p) => (p.id === id ? { ...p, archived } : p))
    log(id, 'project', archived ? 'پروژه آرشیو شد' : 'پروژه از آرشیو خارج شد')
    save()
  },

  /* ── آسانسورها ────────────────────────────────────────────── */
  async elevators(projectId: ID): Promise<Elevator[]> {
    if (LIVE) return http(`/projects/${projectId}/elevators`)
    await wait(100)
    return db.elevators.filter((e) => e.projectId === projectId)
  },

  async elevator(id: ID): Promise<Elevator | null> {
    if (LIVE) return http(`/elevators/${id}`)
    await wait(80)
    return db.elevators.find((e) => e.id === id) ?? null
  },

  async saveElevator(input: Elevator): Promise<Elevator> {
    if (LIVE) {
      return input.id
        ? http(`/elevators/${input.id}`, { method: 'PUT', body: JSON.stringify(input) })
        : http(`/projects/${input.projectId}/elevators`, { method: 'POST', body: JSON.stringify(input) })
    }
    await wait(200)
    const exists = db.elevators.some((e) => e.id === input.id)
    const rec: Elevator = exists ? input : { ...input, id: `el${uid()}`, createdAt: now }
    db.elevators = exists ? db.elevators.map((e) => (e.id === rec.id ? rec : e)) : [...db.elevators, rec]
    if (!exists) {
      db.projects = db.projects.map((p) =>
        p.id === rec.projectId ? { ...p, elevatorIds: [...p.elevatorIds, rec.id] } : p,
      )
    }
    log(rec.projectId, 'elevator', exists ? `آسانسور ${rec.name} ویرایش شد` : `آسانسور ${rec.name} ثبت شد`)
    save()
    return rec
  },

  async deleteElevator(id: ID): Promise<void> {
    if (LIVE) return http(`/elevators/${id}`, { method: 'DELETE' })
    await wait(140)
    const el = db.elevators.find((e) => e.id === id)
    db.elevators = db.elevators.filter((e) => e.id !== id)
    db.projects = db.projects.map((p) => ({ ...p, elevatorIds: p.elevatorIds.filter((x) => x !== id) }))
    if (el) log(el.projectId, 'elevator', `آسانسور ${el.name} حذف شد`)
    save()
  },

  /* ── درخواست‌ها ───────────────────────────────────────────── */
  async requests(projectId?: ID): Promise<ProjectRequest[]> {
    if (LIVE) return http(projectId ? `/projects/${projectId}/requests` : '/requests')
    await wait(120)
    return projectId ? db.requests.filter((r) => r.projectId === projectId) : db.requests
  },

  async request(id: ID): Promise<ProjectRequest | null> {
    if (LIVE) return http(`/requests/${id}`)
    await wait(80)
    return db.requests.find((r) => r.id === id) ?? null
  },

  async saveRequest(input: ProjectRequest): Promise<ProjectRequest> {
    if (LIVE) {
      return input.id
        ? http(`/requests/${input.id}`, { method: 'PUT', body: JSON.stringify(input) })
        : http('/requests', { method: 'POST', body: JSON.stringify(input) })
    }
    await wait(220)
    const exists = db.requests.some((r) => r.id === input.id)
    const rec: ProjectRequest = exists
      ? input
      : {
          ...input,
          id: `rq${uid()}`,
          code: `REQ-${Math.floor(400 + Math.random() * 599)}`,
          createdAt: now,
        }
    db.requests = exists ? db.requests.map((r) => (r.id === rec.id ? rec : r)) : [rec, ...db.requests]
    log(rec.projectId, 'request', exists ? `درخواست ${rec.code} ویرایش شد` : `درخواست ${rec.code} ثبت شد`, rec.title)
    save()
    return rec
  },

  async deleteRequest(id: ID): Promise<void> {
    if (LIVE) return http(`/requests/${id}`, { method: 'DELETE' })
    await wait(140)
    const r = db.requests.find((x) => x.id === id)
    db.requests = db.requests.filter((x) => x.id !== id)
    if (r) log(r.projectId, 'request', `درخواست ${r.code} حذف شد`)
    save()
  },

  async decideOffer(requestId: ID, offerId: ID, accept: boolean): Promise<void> {
    if (LIVE) {
      return http(`/requests/${requestId}/offers/${offerId}/${accept ? 'accept' : 'reject'}`, { method: 'POST' })
    }
    await wait(240)
    const req = db.requests.find((r) => r.id === requestId)
    if (!req) return

    db.requests = db.requests.map((r) => {
      if (r.id !== requestId) return r
      const offers: RequestOffer[] = r.offers.map((o) =>
        o.id === offerId
          ? { ...o, status: accept ? ('accepted' as const) : ('rejected' as const) }
          : accept
            ? { ...o, status: 'rejected' as const }
            : o,
      )
      return { ...r, offers, status: accept ? 'approved' : r.status }
    })

    // با تأیید پیشنهاد، اقلام درخواست به انبار پروژه می‌روند
    if (accept) {
      const items: InventoryItem[] = req.lines.map((l) => ({
        id: `iv${uid()}`,
        projectId: req.projectId,
        elevatorId: req.elevatorId,
        productId: l.productId,
        title: l.title,
        quantity: l.quantity,
        unit: l.unit,
        status: 'approved',
        requestId: req.id,
        updatedAt: now,
      }))
      db.inventory = [...items, ...db.inventory]
      log(req.projectId, 'offer', `پیشنهاد ${req.code} تأیید شد`, `${items.length} قلم به انبار پروژه اضافه شد`)
    } else {
      log(req.projectId, 'offer', `یک پیشنهاد ${req.code} رد شد`)
    }
    save()
  },

  /* ── انبار پروژه ──────────────────────────────────────────── */
  async inventory(projectId: ID): Promise<InventoryItem[]> {
    if (LIVE) return http(`/projects/${projectId}/inventory`)
    await wait(110)
    return db.inventory.filter((i) => i.projectId === projectId)
  },

  async setInventoryStatus(id: ID, status: InventoryItem['status']): Promise<void> {
    if (LIVE) return http(`/inventory/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) })
    await wait(140)
    const item = db.inventory.find((i) => i.id === id)
    db.inventory = db.inventory.map((i) => (i.id === id ? { ...i, status, updatedAt: now } : i))
    if (item) log(item.projectId, 'inventory', `وضعیت «${item.title}» تغییر کرد`)
    save()
  },

  /* ── وظایف ────────────────────────────────────────────────── */
  async tasks(projectId: ID, elevatorId?: ID): Promise<Task[]> {
    if (LIVE) return http(`/projects/${projectId}/tasks${elevatorId ? `?elevator=${elevatorId}` : ''}`)
    await wait(110)
    return db.tasks.filter((t) => t.projectId === projectId && (!elevatorId || t.elevatorId === elevatorId))
  },

  async saveTask(input: Task): Promise<Task> {
    if (LIVE) {
      return input.id
        ? http(`/tasks/${input.id}`, { method: 'PUT', body: JSON.stringify(input) })
        : http('/tasks', { method: 'POST', body: JSON.stringify(input) })
    }
    await wait(180)
    const exists = db.tasks.some((t) => t.id === input.id)
    const rec: Task = exists ? input : { ...input, id: `tk${uid()}` }
    db.tasks = exists ? db.tasks.map((t) => (t.id === rec.id ? rec : t)) : [...db.tasks, rec]
    log(rec.projectId, 'task', exists ? `وظیفه «${rec.title}» به‌روز شد` : `وظیفه «${rec.title}» ایجاد شد`)
    save()
    return rec
  },

  async addTicketMessage(taskId: ID, body: string, author: string, role: 'buyer' | 'seller' | 'admin'): Promise<void> {
    if (LIVE) return http(`/tasks/${taskId}/ticket`, { method: 'POST', body: JSON.stringify({ body }) })
    await wait(160)
    db.tasks = db.tasks.map((t) =>
      t.id === taskId
        ? { ...t, ticket: [...t.ticket, { id: `m${uid()}`, author, role, body, at: now }] }
        : t,
    )
    save()
  },

  /* ── تاریخچه ──────────────────────────────────────────────── */
  async history(projectId: ID): Promise<HistoryEvent[]> {
    if (LIVE) return http(`/projects/${projectId}/history`)
    await wait(100)
    return db.history.filter((h) => h.projectId === projectId)
  },

  /* ── فرمول‌ها و دستورالعمل‌ها (ادمین) ─────────────────────── */
  async formulas(): Promise<Formula[]> {
    if (LIVE) return http('/admin/formulas')
    await wait(90)
    return db.formulas
  },

  async saveFormula(f: Formula): Promise<Formula> {
    if (LIVE) {
      return f.id
        ? http(`/admin/formulas/${f.id}`, { method: 'PUT', body: JSON.stringify(f) })
        : http('/admin/formulas', { method: 'POST', body: JSON.stringify(f) })
    }
    await wait(160)
    const exists = db.formulas.some((x) => x.id === f.id)
    const rec = exists ? f : { ...f, id: `f${uid()}` }
    db.formulas = exists ? db.formulas.map((x) => (x.id === rec.id ? rec : x)) : [...db.formulas, rec]
    save()
    return rec
  },

  async deleteFormula(id: ID): Promise<void> {
    if (LIVE) return http(`/admin/formulas/${id}`, { method: 'DELETE' })
    await wait(120)
    db.formulas = db.formulas.filter((f) => f.id !== id)
    save()
  },

  async instructions(): Promise<InstructionTemplate[]> {
    if (LIVE) return http('/admin/instructions')
    await wait(90)
    return db.instructions
  },

  async saveInstruction(i: InstructionTemplate): Promise<InstructionTemplate> {
    if (LIVE) {
      return i.id
        ? http(`/admin/instructions/${i.id}`, { method: 'PUT', body: JSON.stringify(i) })
        : http('/admin/instructions', { method: 'POST', body: JSON.stringify(i) })
    }
    await wait(160)
    const exists = db.instructions.some((x) => x.id === i.id)
    const rec = exists ? i : { ...i, id: `in${uid()}` }
    db.instructions = exists ? db.instructions.map((x) => (x.id === rec.id ? rec : x)) : [...db.instructions, rec]
    save()
    return rec
  },

  async deleteInstruction(id: ID): Promise<void> {
    if (LIVE) return http(`/admin/instructions/${id}`, { method: 'DELETE' })
    await wait(120)
    db.instructions = db.instructions.filter((i) => i.id !== id)
    save()
  },
}
