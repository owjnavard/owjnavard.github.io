import type {
  InquiryStatus, OrderStatus, PricingMode, ProductStatus, Role, SellerStatus, StockState,
} from './api/types'

/* برچسب‌های فارسی و رنگ وضعیت‌ها — تنها منبع حقیقت برای متن‌های UI */

export const pricingModeLabel: Record<PricingMode, string> = {
  fixed: 'قیمت مشخص',
  quote: 'استعلامی',
  tiered: 'قیمت همکاری',
}

export const stockLabel: Record<StockState, string> = {
  in_stock: 'موجود',
  low: 'موجودی کم',
  out: 'ناموجود',
  on_order: 'سفارشی',
}

export const stockTone: Record<StockState, 'verify' | 'notice' | 'alert' | 'muted'> = {
  in_stock: 'verify',
  low: 'notice',
  out: 'alert',
  on_order: 'muted',
}

export const orderStatusLabel: Record<OrderStatus, string> = {
  pending_payment: 'در انتظار پرداخت',
  processing: 'در حال آماده‌سازی',
  shipped: 'ارسال شده',
  delivered: 'تحویل شده',
  cancelled: 'لغو شده',
  refunded: 'مسترد شده',
}

export const orderStatusTone: Record<OrderStatus, 'verify' | 'notice' | 'alert' | 'muted' | 'steel'> = {
  pending_payment: 'notice',
  processing: 'steel',
  shipped: 'steel',
  delivered: 'verify',
  cancelled: 'alert',
  refunded: 'muted',
}

export const ORDER_FLOW: OrderStatus[] = ['pending_payment', 'processing', 'shipped', 'delivered']

export const inquiryStatusLabel: Record<InquiryStatus, string> = {
  open: 'در انتظار پیشنهاد',
  answered: 'پیشنهاد دریافت شد',
  accepted: 'پذیرفته شده',
  closed: 'بسته شده',
  expired: 'منقضی شده',
}

export const inquiryStatusTone: Record<InquiryStatus, 'verify' | 'notice' | 'alert' | 'muted' | 'steel'> = {
  open: 'notice',
  answered: 'steel',
  accepted: 'verify',
  closed: 'muted',
  expired: 'alert',
}

export const productStatusLabel: Record<ProductStatus, string> = {
  approved: 'تأیید شده',
  pending: 'در انتظار تأیید',
  rejected: 'رد شده',
  draft: 'پیش‌نویس',
}

export const productStatusTone: Record<ProductStatus, 'verify' | 'notice' | 'alert' | 'muted'> = {
  approved: 'verify',
  pending: 'notice',
  rejected: 'alert',
  draft: 'muted',
}

export const sellerStatusLabel: Record<SellerStatus, string> = {
  approved: 'تأیید شده',
  pending: 'در انتظار بررسی',
  suspended: 'معلق',
}

export const sellerStatusTone: Record<SellerStatus, 'verify' | 'notice' | 'alert'> = {
  approved: 'verify',
  pending: 'notice',
  suspended: 'alert',
}

export const roleLabel: Record<Role, string> = {
  buyer: 'خریدار',
  seller: 'فروشنده',
  admin: 'مدیر سامانه',
}

export const elevatorTypeLabel = {
  traction: 'کششی با موتورخانه',
  mrl: 'کششی بدون موتورخانه (MRL)',
  hydraulic: 'هیدرولیک',
} as const

export const doorTypeLabel = {
  auto: 'تمام اتوماتیک',
  'semi-auto': 'نیمه اتوماتیک',
  manual: 'دستی (لولایی)',
} as const

export const usageLabel = {
  residential: 'مسکونی',
  commercial: 'اداری و تجاری',
  hospital: 'بیمارستانی',
  cargo: 'باری',
} as const

/* ══════════════════════════════════════════════════════════════
   برچسب‌های نسخه ۲ — لایه پروژه
   ══════════════════════════════════════════════════════════════ */
import type {
  ElevatorKind, ElevatorStage, InventoryStatus, ProjectStatus,
  RequestKind, RequestStatus, TaskStatus,
} from './api/project-types'

export const projectStatusLabel: Record<ProjectStatus, string> = {
  inquiry: 'در حال استعلام',
  in_progress: 'در حال انجام',
  done: 'تمام شده',
  halted: 'متوقف شده',
}

export const projectStatusTone: Record<ProjectStatus, 'verify' | 'notice' | 'alert' | 'muted' | 'steel'> = {
  inquiry: 'notice',
  in_progress: 'steel',
  done: 'verify',
  halted: 'alert',
}

export const elevatorKindLabel: Record<ElevatorKind, string> = {
  'traction-gearless': 'کششی گیرلس',
  'traction-geared': 'کششی گیربکس',
  'hydraulic-indirect': 'هیدرولیک غیرمستقیم',
  'hydraulic-direct': 'هیدرولیک مستقیم',
}

export const elevatorStageLabel: Record<ElevatorStage, string> = {
  survey: 'برداشت اطلاعات',
  steelwork: 'آهنکشی',
  'door-rail': 'درب و ریل',
  mechanical: 'مکانیک و راه‌اندازی',
  standard: 'استاندارد',
  delivered: 'تحویل شده',
}

export const ELEVATOR_STAGE_FLOW: ElevatorStage[] = [
  'survey', 'steelwork', 'door-rail', 'mechanical', 'standard', 'delivered',
]

export const elevatorOptionLabel = {
  'kara-sling': 'سیستم کارا سلینگی',
  'machine-room-less': 'بدون موتورخانه',
  'cwt-safety-gear': 'کادر وزنه پاراشوت‌دار',
} as const

export const requestKindLabel: Record<RequestKind, string> = {
  company: 'درخواست از شرکت آسانسوری',
  package: 'درخواست پکیج',
  smart: 'استعلام هوشمند',
}

export const requestKindHint: Record<RequestKind, string> = {
  company: 'فقط مشخصات پروژه برای شرکت‌های آسانسوری ارسال می‌شود.',
  package: 'سیستم بر اساس مشخصات پروژه، پکیج‌های مناسب را پیشنهاد می‌دهد.',
  smart: 'سیستم قطعات موردنیاز را محاسبه می‌کند و شما آن را ویرایش می‌کنید.',
}

export const requestStatusLabel: Record<RequestStatus, string> = {
  draft: 'پیش‌نویس',
  sent: 'ارسال شده',
  awaiting_offer: 'در انتظار پیشنهاد',
  offer_received: 'پیشنهاد دریافت شد',
  approved: 'تأیید شد',
}

export const requestStatusTone: Record<RequestStatus, 'verify' | 'notice' | 'alert' | 'muted' | 'steel' | 'signal'> = {
  draft: 'muted',
  sent: 'steel',
  awaiting_offer: 'notice',
  offer_received: 'signal',
  approved: 'verify',
}

export const REQUEST_FLOW: RequestStatus[] = ['draft', 'sent', 'awaiting_offer', 'offer_received', 'approved']

export const inventoryStatusLabel: Record<InventoryStatus, string> = {
  approved: 'تأیید شده',
  not_approved: 'تأیید نشده',
  ordered: 'سفارش داده شده',
  supplying: 'در حال تأمین',
  ready: 'آماده ارسال',
  shipped: 'ارسال شده',
  delivered: 'تحویل پروژه',
}

export const inventoryStatusTone: Record<InventoryStatus, 'verify' | 'notice' | 'alert' | 'muted' | 'steel' | 'signal'> = {
  approved: 'steel',
  not_approved: 'alert',
  ordered: 'notice',
  supplying: 'notice',
  ready: 'signal',
  shipped: 'steel',
  delivered: 'verify',
}

export const INVENTORY_FLOW: InventoryStatus[] = [
  'approved', 'ordered', 'supplying', 'ready', 'shipped', 'delivered',
]

export const taskStatusLabel: Record<TaskStatus, string> = {
  not_started: 'شروع نشده',
  in_progress: 'در حال انجام',
  done: 'تکمیل شده',
}

export const taskStatusTone: Record<TaskStatus, 'verify' | 'notice' | 'muted'> = {
  not_started: 'muted',
  in_progress: 'notice',
  done: 'verify',
}
