/* ══════════════════════════════════════════════════════════════
   مدل دامنه نسخه ۲ — لایه مدیریت پروژه

   نسخه ۱ یک مارکت‌پلیس بود: محصول، فروشنده، سفارش.
   نسخه ۲ روی آن، «پروژه» را می‌نشاند: هر پروژه چند آسانسور دارد،
   هر آسانسور مشخصات فنی و محاسبات و وظایف خودش را دارد، و
   درخواست‌های خرید از دل همین پروژه بیرون می‌آیند.

   این فایل جدا از types.ts نگه داشته شده تا مدل مارکت‌پلیس
   دست‌نخورده بماند.
   ══════════════════════════════════════════════════════════════ */

import type { ID } from './types'

/* ── مشتری / کارفرما ────────────────────────────────────────── */
export interface Client {
  id: ID
  name: string
  company?: string
  phone: string
  email?: string
}

/* ── پروژه ──────────────────────────────────────────────────── */
export type ProjectStatus = 'inquiry' | 'in_progress' | 'done' | 'halted'

export interface ProjectAddress {
  province: string
  city: string
  line: string
  /** موقعیت روی نقشه */
  lat?: number
  lng?: number
}

export interface Project {
  id: ID
  code: string
  name: string
  clientId: ID
  /** نماینده کارفرما یا سرپرست کارگاه */
  clientRep: string
  clientRepPhone?: string
  address: ProjectAddress
  status: ProjectStatus
  /** مسئول پروژه از سمت مجری */
  managerId: ID
  managerName: string
  elevatorIds: ID[]
  archived: boolean
  createdAt: string
  note?: string
}

/* ── آسانسور ────────────────────────────────────────────────── */
export type ElevatorKind =
  | 'traction-gearless'
  | 'traction-geared'
  | 'hydraulic-indirect'
  | 'hydraulic-direct'

export type Suspension = 1 | 2 | 4 | 8

/** سرعت‌های استاندارد که اسلایدر روی آن‌ها می‌چسبد */
export const SPEED_STEPS = [0.2, 0.63, 1, 1.6, 2.5, 4, 6, 10] as const

export type ElevatorOption = 'kara-sling' | 'machine-room-less' | 'cwt-safety-gear'

/** یک ردیف از جدول توقف‌ها — از چاهک تا بالاترین توقف */
export interface StopRow {
  /** ترتیب از پایین: ۰ = چاهک، ۱ = اولین توقف */
  index: number
  /** شاخص طبقه: PIT، P، G، 1، 2… — به‌جز PIT را کاربر تعیین می‌کند */
  label: string
  /** ارتفاع سقف بر حسب سانتی‌متر */
  ceilingHeight: number | null
  /** فاصله تا طبقه بعد بر حسب سانتی‌متر */
  height: number | null
  entryFront: boolean
  entryRear: boolean
  entrySide: boolean
}

export type ElevatorStage =
  | 'survey'
  | 'steelwork'
  | 'door-rail'
  | 'mechanical'
  | 'standard'
  | 'delivered'

/** نقش‌های اجرایی که به هر آسانسور تخصیص داده می‌شوند */
export const TECHNICIAN_ROLES = [
  'نصاب آهنکشی',
  'نصاب ریل',
  'نصاب درب',
  'نصاب مکانیک',
  'نصاب ریویزیون',
  'نصاب راه‌انداز',
  'استانداردساز آسانسور',
  'استانداردساز ساختمانی',
  'شرکت بازرسی استاندارد',
] as const

export type TechnicianRole = (typeof TECHNICIAN_ROLES)[number]

export interface Technician {
  role: TechnicianRole
  name: string
  phone: string
}

export interface Elevator {
  id: ID
  projectId: ID
  /** پیش‌فرض L1، L2، … و قابل ویرایش */
  name: string
  /** مثلاً: ضلع غربی ساختمان، سمت چپ */
  description?: string
  kind: ElevatorKind
  stops: number
  /** کورس حرکت بر حسب متر */
  travel: number
  /** اگر true باشد کورس دستی وارد شده، وگرنه از ارتفاع طبقات حساب می‌شود */
  travelManual: boolean
  /** ارتفاع یکنواخت طبقات بر حسب سانتی‌متر — مبنای محاسبه خودکار کورس */
  floorHeight: number
  stopRows: StopRow[]
  capacityPersons: number
  /** پیش‌فرض نفر × ۷۵، قابل تغییر */
  capacityKg: number
  suspension: Suspension
  speed: number
  options: ElevatorOption[]
  stage: ElevatorStage
  technicians: Technician[]
  createdAt: string
}

/* ── محاسبات فنی ────────────────────────────────────────────── */
export interface CalcField {
  key: string
  label: string
  unit?: string
  /** مقدار پیش‌فرض یا مقداری که از مشخصات آسانسور پر می‌شود */
  from?: keyof Elevator
  hint?: string
}

export interface CalcDef {
  key: string
  title: string
  description: string
  inputs: CalcField[]
  /** خروجی‌ها را از ورودی‌ها حساب می‌کند */
  compute: (v: Record<string, number>) => { label: string; value: string; unit?: string; note?: string }[]
}

/* ── درخواست‌ها ─────────────────────────────────────────────── */
export type RequestKind = 'company' | 'package' | 'smart'

export type RequestStatus =
  | 'draft'
  | 'sent'
  | 'awaiting_offer'
  | 'offer_received'
  | 'approved'

export interface RequestLine {
  id: ID
  productId?: ID
  title: string
  spec?: string
  quantity: number
  unit: string
}

export interface RequestOffer {
  id: ID
  sellerId: ID
  total: number
  leadTimeDays: number
  validUntil: string
  note?: string
  status: 'pending' | 'accepted' | 'rejected'
  createdAt: string
}

export interface ProjectRequest {
  id: ID
  code: string
  projectId: ID
  elevatorId?: ID
  kind: RequestKind
  title: string
  note?: string
  lines: RequestLine[]
  offers: RequestOffer[]
  status: RequestStatus
  createdAt: string
}

/* ── انبار پروژه ────────────────────────────────────────────── */
export type InventoryStatus =
  | 'approved'
  | 'not_approved'
  | 'ordered'
  | 'supplying'
  | 'ready'
  | 'shipped'
  | 'delivered'

export interface InventoryItem {
  id: ID
  projectId: ID
  elevatorId?: ID
  productId?: ID
  title: string
  partNumber?: string
  quantity: number
  unit: string
  status: InventoryStatus
  requestId?: ID
  updatedAt: string
}

/* ── وظایف و دستورالعمل‌ها ──────────────────────────────────── */
export const TASK_STAGES = [
  { key: 'survey', label: 'برداشت اطلاعات' },
  { key: 'steelwork', label: 'آهنکشی' },
  { key: 'door-rail', label: 'درب و ریل' },
  { key: 'mechanical', label: 'مکانیک و راه‌اندازی' },
  { key: 'standard', label: 'استاندارد' },
] as const

export type TaskStageKey = (typeof TASK_STAGES)[number]['key']
export type TaskStatus = 'not_started' | 'in_progress' | 'done'

export interface TaskAttachment {
  kind: 'image' | 'file' | 'audio'
  name: string
}

export interface TicketMessage {
  id: ID
  author: string
  role: 'buyer' | 'seller' | 'admin'
  body: string
  at: string
}

export interface Task {
  id: ID
  projectId: ID
  elevatorId?: ID
  stage: TaskStageKey
  title: string
  assignee: string
  status: TaskStatus
  dueDate: string
  description?: string
  attachments: TaskAttachment[]
  ticket: TicketMessage[]
}

/* ── تاریخچه ────────────────────────────────────────────────── */
export type HistoryKind =
  | 'project'
  | 'elevator'
  | 'request'
  | 'offer'
  | 'inventory'
  | 'task'

export interface HistoryEvent {
  id: ID
  projectId: ID
  kind: HistoryKind
  title: string
  detail?: string
  actor: string
  at: string
}

/* ── فرمول‌نویسی (پنل مدیر) ─────────────────────────────────── */
export interface Formula {
  id: ID
  name: string
  category: string
  /** برای کدام نوع آسانسور معتبر است؛ خالی = همه */
  appliesTo: ElevatorKind[]
  expression: string
  variables: { key: string; label: string; unit?: string }[]
  output: string
  outputUnit?: string
  note?: string
  active: boolean
}

/* ── دستورالعمل (پنل مدیر) ──────────────────────────────────── */
export interface InstructionTemplate {
  id: ID
  stage: TaskStageKey
  title: string
  appliesTo: ElevatorKind[]
  defaultAssigneeRole: TechnicianRole | ''
  /** روز پس از شروع مرحله */
  offsetDays: number
  body: string
}
