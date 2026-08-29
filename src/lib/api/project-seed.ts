import type {
  Client, Elevator, Formula, HistoryEvent, InstructionTemplate, InventoryItem,
  Project, ProjectRequest, StopRow, Task,
} from './project-types'

/* دیتای نمونه لایه پروژه — ساختارش دقیقاً همانی است که بک‌اند باید بدهد */

export const clients: Client[] = [
  { id: 'cl1', name: 'مهندس رضا کریمی', company: 'ساختمانی آرین', phone: '۰۹۱۲۱۲۳۴۵۶۷', email: 'karimi@arian.ir' },
  { id: 'cl2', name: 'شرکت عمران نیاوران', company: 'عمران نیاوران', phone: '۰۲۱۲۲۳۳۴۴۵۵' },
  { id: 'cl3', name: 'حاج آقا موسوی', phone: '۰۹۱۲۳۳۴۴۵۵۶' },
]

/** ساخت جدول توقف‌ها از پایین به بالا: چاهک، P، G، ۱، ۲… */
export function makeStopRows(stops: number, floorHeight = 300): StopRow[] {
  const rows: StopRow[] = [
    { index: 0, label: 'PIT', ceilingHeight: null, height: null, entryFront: false, entryRear: false, entrySide: false },
  ]
  const labels = ['P', 'G']
  for (let i = 1; i <= stops; i++) {
    rows.push({
      index: i,
      label: labels[i - 1] ?? String(i - 2),
      ceilingHeight: 250,
      height: i === stops ? null : floorHeight,
      entryFront: true,
      entryRear: false,
      entrySide: false,
    })
  }
  return rows
}

export const elevators: Elevator[] = [
  {
    id: 'el1', projectId: 'pr1', name: 'L1', description: 'ضلع شمالی، لابی اصلی',
    kind: 'traction-gearless', stops: 8, travel: 21, travelManual: false, floorHeight: 300,
    stopRows: makeStopRows(8), capacityPersons: 8, capacityKg: 630, suspension: 2, speed: 1.6,
    options: ['machine-room-less'], stage: 'door-rail',
    technicians: [
      { role: 'نصاب آهنکشی', name: 'اکبر نوروزی', phone: '۰۹۱۲۴۴۵۵۶۶۷' },
      { role: 'نصاب ریل', name: 'اکبر نوروزی', phone: '۰۹۱۲۴۴۵۵۶۶۷' },
      { role: 'نصاب درب', name: 'مجید صفری', phone: '۰۹۱۳۲۲۳۳۴۴۵' },
      { role: 'نصاب مکانیک', name: 'سعید کاظمی', phone: '۰۹۱۲۷۷۸۸۹۹۰' },
      { role: 'شرکت بازرسی استاندارد', name: 'بازرسی پارس ایمن', phone: '۰۲۱۸۸۹۹۰۰۱۱' },
    ],
    createdAt: '۱۴۰۳/۰۸/۱۲',
  },
  {
    id: 'el2', projectId: 'pr1', name: 'L2', description: 'ضلع شمالی، کنار L1',
    kind: 'traction-gearless', stops: 8, travel: 21, travelManual: false, floorHeight: 300,
    stopRows: makeStopRows(8), capacityPersons: 8, capacityKg: 630, suspension: 2, speed: 1.6,
    options: ['machine-room-less'], stage: 'steelwork',
    technicians: [
      { role: 'نصاب آهنکشی', name: 'اکبر نوروزی', phone: '۰۹۱۲۴۴۵۵۶۶۷' },
    ],
    createdAt: '۱۴۰۳/۰۸/۱۲',
  },
  {
    id: 'el3', projectId: 'pr1', name: 'L3', description: 'آسانسور باری، ضلع جنوبی',
    kind: 'traction-geared', stops: 6, travel: 15, travelManual: true, floorHeight: 300,
    stopRows: makeStopRows(6), capacityPersons: 13, capacityKg: 1000, suspension: 2, speed: 1,
    options: ['cwt-safety-gear'], stage: 'survey', technicians: [], createdAt: '۱۴۰۳/۰۸/۱۵',
  },
  {
    id: 'el4', projectId: 'pr2', name: 'L1', description: 'آسانسور تک، حیاط مرکزی',
    kind: 'hydraulic-indirect', stops: 3, travel: 6, travelManual: false, floorHeight: 300,
    stopRows: makeStopRows(3), capacityPersons: 4, capacityKg: 320, suspension: 2, speed: 0.63,
    options: [], stage: 'mechanical', technicians: [
      { role: 'نصاب مکانیک', name: 'حسن فتحی', phone: '۰۹۳۵۱۱۲۲۳۳۴' },
    ], createdAt: '۱۴۰۳/۰۷/۰۳',
  },
]

export const projects: Project[] = [
  {
    id: 'pr1', code: 'PRJ-۱۴۰۳۰۲۱', name: 'برج مسکونی نیاوران',
    clientId: 'cl2', clientRep: 'مهندس شهابی', clientRepPhone: '۰۹۱۲۵۵۶۶۷۷۸',
    address: { province: 'تهران', city: 'تهران', line: 'نیاوران، خیابان باهنر، پلاک ۱۴۲', lat: 35.81, lng: 51.47 },
    status: 'in_progress', managerId: 'u1', managerName: 'حامد رضایی',
    elevatorIds: ['el1', 'el2', 'el3'], archived: false, createdAt: '۱۴۰۳/۰۸/۱۰',
    note: 'تحویل مرحله‌ای مد نظر کارفرماست. سفت‌کاری بلوک شمالی تمام شده.',
  },
  {
    id: 'pr2', code: 'PRJ-۱۴۰۳۰۰۹', name: 'ساختمان اداری سعادت‌آباد',
    clientId: 'cl1', clientRep: 'مهندس رضا کریمی', clientRepPhone: '۰۹۱۲۱۲۳۴۵۶۷',
    address: { province: 'تهران', city: 'تهران', line: 'سعادت‌آباد، بلوار دریا، پلاک ۸۸' },
    status: 'in_progress', managerId: 'u1', managerName: 'حامد رضایی',
    elevatorIds: ['el4'], archived: false, createdAt: '۱۴۰۳/۰۷/۰۱',
  },
  {
    id: 'pr3', code: 'PRJ-۱۴۰۳۰۳۳', name: 'ویلای شخصی لواسان',
    clientId: 'cl3', clientRep: 'حاج آقا موسوی',
    address: { province: 'تهران', city: 'لواسان', line: 'لواسان بزرگ، کوچه چهارم' },
    status: 'inquiry', managerId: 'u1', managerName: 'حامد رضایی',
    elevatorIds: [], archived: false, createdAt: '۱۴۰۳/۰۹/۰۵',
  },
]

export const projectRequests: ProjectRequest[] = [
  {
    id: 'rq1', code: 'REQ-۴۴۱', projectId: 'pr1', elevatorId: 'el1', kind: 'smart',
    title: 'استعلام هوشمند قطعات L1',
    note: 'تحویل در دو مرحله. حمل تا درب پروژه.',
    lines: [
      { id: 'rl1', productId: 'p1', title: 'موتور کشش گیرلس ۶۳۰ کیلوگرم', spec: '۵٫۵ کیلووات', quantity: 1, unit: 'دستگاه' },
      { id: 'rl2', productId: 'p6', title: 'تابلو فرمان ۸ توقف VVVF', quantity: 1, unit: 'دستگاه' },
      { id: 'rl3', productId: 'p8', title: 'ریل راهنمای کابین T-89/B', quantity: 6, unit: 'شاخه' },
      { id: 'rl4', title: 'درب طبقه اتوماتیک ۹۰۰ میلی‌متر', quantity: 8, unit: 'دستگاه' },
    ],
    offers: [
      { id: 'of1', sellerId: 's1', total: 1_768_900_000, leadTimeDays: 18, validUntil: '۱۴۰۳/۰۹/۳۰', note: 'حمل تا درب پروژه رایگان.', status: 'pending', createdAt: '۱۴۰۳/۰۹/۰۲' },
      { id: 'of2', sellerId: 's3', total: 1_746_800_000, leadTimeDays: 12, validUntil: '۱۴۰۳/۰۹/۲۵', note: 'موجودی انبار تهران.', status: 'pending', createdAt: '۱۴۰۳/۰۹/۰۳' },
    ],
    status: 'offer_received', createdAt: '۱۴۰۳/۰۹/۰۱',
  },
  {
    id: 'rq2', code: 'REQ-۴۴۸', projectId: 'pr1', elevatorId: 'el2', kind: 'package',
    title: 'درخواست پکیج کامل L2',
    lines: [{ id: 'rl1', title: 'پکیج کامل ۸ توقف گیرلس ۶۳۰ کیلوگرم', quantity: 1, unit: 'پکیج' }],
    offers: [], status: 'awaiting_offer', createdAt: '۱۴۰۳/۰۹/۰۸',
  },
  {
    id: 'rq3', code: 'REQ-۴۵۲', projectId: 'pr1', kind: 'company',
    title: 'درخواست از شرکت آسانسوری — اجرای کامل L3',
    note: 'فقط مشخصات پروژه ارسال شود. زمان‌بندی مهم است.',
    lines: [], offers: [], status: 'sent', createdAt: '۱۴۰۳/۰۹/۱۰',
  },
  {
    id: 'rq4', code: 'REQ-۴۵۵', projectId: 'pr2', elevatorId: 'el4', kind: 'smart',
    title: 'استعلام قطعات هیدرولیک',
    lines: [
      { id: 'rl1', productId: 'p3', title: 'پاور یونیت هیدرولیک', quantity: 1, unit: 'دستگاه' },
      { id: 'rl2', title: 'سیلندر تک مرحله‌ای', quantity: 1, unit: 'دستگاه' },
    ],
    offers: [], status: 'draft', createdAt: '۱۴۰۳/۰۹/۱۲',
  },
]

export const inventory: InventoryItem[] = [
  { id: 'iv1', projectId: 'pr1', elevatorId: 'el1', productId: 'p8', title: 'ریل راهنمای کابین T-89/B', partNumber: 'FRZ-T89B-5000', quantity: 6, unit: 'شاخه', status: 'delivered', requestId: 'rq1', updatedAt: '۱۴۰۳/۰۹/۰۴' },
  { id: 'iv2', projectId: 'pr1', elevatorId: 'el1', productId: 'p9', title: 'ریل وزنه تعادل T-70', partNumber: 'FRZ-T70-5000', quantity: 6, unit: 'شاخه', status: 'shipped', requestId: 'rq1', updatedAt: '۱۴۰۳/۰۹/۰۶' },
  { id: 'iv3', projectId: 'pr1', elevatorId: 'el1', productId: 'p1', title: 'موتور کشش گیرلس ۶۳۰ کیلوگرم', partNumber: 'MNT-WYJ-630', quantity: 1, unit: 'دستگاه', status: 'supplying', requestId: 'rq1', updatedAt: '۱۴۰۳/۰۹/۰۷' },
  { id: 'iv4', projectId: 'pr1', elevatorId: 'el1', productId: 'p6', title: 'تابلو فرمان ۸ توقف VVVF', partNumber: 'ARK-ADR-08', quantity: 1, unit: 'دستگاه', status: 'ordered', requestId: 'rq1', updatedAt: '۱۴۰۳/۰۹/۰۷' },
  { id: 'iv5', projectId: 'pr1', elevatorId: 'el1', title: 'درب طبقه اتوماتیک ۹۰۰ میلی‌متر', quantity: 8, unit: 'دستگاه', status: 'approved', requestId: 'rq1', updatedAt: '۱۴۰۳/۰۹/۰۳' },
  { id: 'iv6', projectId: 'pr1', elevatorId: 'el1', productId: 'p11', title: 'پاراشوت تدریجی دوطرفه', partNumber: 'DYN-PB-16', quantity: 1, unit: 'ست', status: 'ready', updatedAt: '۱۴۰۳/۰۹/۰۸' },
  { id: 'iv7', projectId: 'pr1', elevatorId: 'el2', title: 'پکیج کامل L2', quantity: 1, unit: 'پکیج', status: 'not_approved', requestId: 'rq2', updatedAt: '۱۴۰۳/۰۹/۰۸' },
  { id: 'iv8', projectId: 'pr2', elevatorId: 'el4', productId: 'p3', title: 'پاور یونیت هیدرولیک', partNumber: 'GMV-3010-1600', quantity: 1, unit: 'دستگاه', status: 'delivered', updatedAt: '۱۴۰۳/۰۸/۰۱' },
]

export const tasks: Task[] = [
  {
    id: 'tk1', projectId: 'pr1', elevatorId: 'el1', stage: 'survey', title: 'برداشت ابعاد چاه و اورهد',
    assignee: 'حامد رضایی', status: 'done', dueDate: '۱۴۰۳/۰۸/۱۴',
    description: 'ابعاد چاه ۱۸۰×۲۰۰، اورهد ۴٫۲ متر، چاهک ۱٫۶ متر. عکس‌ها پیوست شد.',
    attachments: [{ kind: 'image', name: 'chah-01.jpg' }, { kind: 'image', name: 'overhead.jpg' }],
    ticket: [
      { id: 'm1', author: 'مهندس شهابی', role: 'buyer', body: 'اورهد را دوباره چک کنید، نقشه ۴ متر می‌گفت.', at: '۱۴۰۳/۰۸/۱۴' },
      { id: 'm2', author: 'حامد رضایی', role: 'seller', body: 'اندازه‌گیری شد، ۴٫۲ متر است. عکس متر پیوست شد.', at: '۱۴۰۳/۰۸/۱۵' },
    ],
  },
  {
    id: 'tk2', projectId: 'pr1', elevatorId: 'el1', stage: 'steelwork', title: 'نصب براکت و آهنکشی چاه',
    assignee: 'اکبر نوروزی', status: 'done', dueDate: '۱۴۰۳/۰۸/۲۵',
    description: 'براکت‌ها با فاصله ۲ متر نصب شد.', attachments: [], ticket: [],
  },
  {
    id: 'tk3', projectId: 'pr1', elevatorId: 'el1', stage: 'door-rail', title: 'ریل‌گذاری و شاقول‌کشی',
    assignee: 'اکبر نوروزی', status: 'in_progress', dueDate: '۱۴۰۳/۰۹/۱۸',
    description: 'تا طبقه پنجم انجام شده. تلورانس شاقولی کنترل شد.',
    attachments: [{ kind: 'audio', name: 'گزارش-صوتی-روز۳.m4a' }], ticket: [],
  },
  {
    id: 'tk4', projectId: 'pr1', elevatorId: 'el1', stage: 'door-rail', title: 'نصب درب‌های طبقه',
    assignee: 'مجید صفری', status: 'not_started', dueDate: '۱۴۰۳/۰۹/۲۵',
    description: 'پس از تحویل درب‌ها آغاز می‌شود.', attachments: [], ticket: [],
  },
  {
    id: 'tk5', projectId: 'pr1', elevatorId: 'el1', stage: 'mechanical', title: 'مونتاژ کابین و وزنه تعادل',
    assignee: 'سعید کاظمی', status: 'not_started', dueDate: '۱۴۰۳/۱۰/۰۵',
    attachments: [], ticket: [],
  },
  {
    id: 'tk6', projectId: 'pr1', elevatorId: 'el1', stage: 'standard', title: 'تست بار و اخذ تأییدیه',
    assignee: 'بازرسی پارس ایمن', status: 'not_started', dueDate: '۱۴۰۳/۱۰/۲۰',
    description: 'نیازمند تکمیل مدارک: نقشه مدار تابلو، گواهی پاراشوت و گاورنر.',
    attachments: [], ticket: [],
  },
  {
    id: 'tk7', projectId: 'pr1', elevatorId: 'el2', stage: 'steelwork', title: 'آهنکشی چاه L2',
    assignee: 'اکبر نوروزی', status: 'in_progress', dueDate: '۱۴۰۳/۰۹/۲۰',
    attachments: [], ticket: [],
  },
]

export const history: HistoryEvent[] = [
  { id: 'h1', projectId: 'pr1', kind: 'project', title: 'پروژه ایجاد شد', actor: 'حامد رضایی', at: '۱۴۰۳/۰۸/۱۰' },
  { id: 'h2', projectId: 'pr1', kind: 'elevator', title: 'آسانسور L1 ثبت شد', detail: 'گیرلس، ۸ توقف، ۶۳۰ کیلوگرم', actor: 'حامد رضایی', at: '۱۴۰۳/۰۸/۱۲' },
  { id: 'h3', projectId: 'pr1', kind: 'elevator', title: 'آسانسور L2 ثبت شد', actor: 'حامد رضایی', at: '۱۴۰۳/۰۸/۱۲' },
  { id: 'h4', projectId: 'pr1', kind: 'task', title: 'وظیفه «برداشت ابعاد چاه» تکمیل شد', actor: 'حامد رضایی', at: '۱۴۰۳/۰۸/۱۵' },
  { id: 'h5', projectId: 'pr1', kind: 'elevator', title: 'آسانسور L3 ثبت شد', detail: 'باری، ۱۰۰۰ کیلوگرم', actor: 'حامد رضایی', at: '۱۴۰۳/۰۸/۱۵' },
  { id: 'h6', projectId: 'pr1', kind: 'task', title: 'وظیفه «آهنکشی چاه» تکمیل شد', actor: 'اکبر نوروزی', at: '۱۴۰۳/۰۸/۲۵' },
  { id: 'h7', projectId: 'pr1', kind: 'request', title: 'استعلام هوشمند REQ-۴۴۱ ارسال شد', detail: '۴ قلم برای L1', actor: 'حامد رضایی', at: '۱۴۰۳/۰۹/۰۱' },
  { id: 'h8', projectId: 'pr1', kind: 'offer', title: 'پیشنهاد آریا لیفت دریافت شد', detail: '۱٫۷۶۸ میلیارد تومان — ۱۸ روز', actor: 'آریا لیفت', at: '۱۴۰۳/۰۹/۰۲' },
  { id: 'h9', projectId: 'pr1', kind: 'offer', title: 'پیشنهاد پارس درخشان دریافت شد', detail: '۱٫۷۴۶ میلیارد تومان — ۱۲ روز', actor: 'پارس درخشان', at: '۱۴۰۳/۰۹/۰۳' },
  { id: 'h10', projectId: 'pr1', kind: 'inventory', title: 'ریل کابین تحویل پروژه شد', detail: '۶ شاخه T-89/B', actor: 'انبار', at: '۱۴۰۳/۰۹/۰۴' },
  { id: 'h11', projectId: 'pr1', kind: 'request', title: 'درخواست پکیج REQ-۴۴۸ ثبت شد', actor: 'حامد رضایی', at: '۱۴۰۳/۰۹/۰۸' },
  { id: 'h12', projectId: 'pr1', kind: 'task', title: 'وظیفه «ریل‌گذاری» شروع شد', actor: 'اکبر نوروزی', at: '۱۴۰۳/۰۹/۱۰' },
]

/* ── فرمول‌ها و دستورالعمل‌ها (مدیریت‌شده توسط ادمین) ────────── */
export const formulas: Formula[] = [
  {
    id: 'f1', name: 'حداقل اورهد', category: 'ابعاد چاه', appliesTo: ['traction-gearless', 'traction-geared'],
    expression: 'cabinHeight + guardHeight + 0.035 * speed^2 + 0.4',
    variables: [
      { key: 'cabinHeight', label: 'ارتفاع کابین', unit: 'm' },
      { key: 'guardHeight', label: 'ارتفاع نرده', unit: 'm' },
      { key: 'speed', label: 'سرعت نامی', unit: 'm/s' },
    ],
    output: 'حداقل اورهد', outputUnit: 'm', active: true,
    note: 'مبنای EN 81-20. برای هیدرولیک رابطه متفاوت است.',
  },
  {
    id: 'f2', name: 'تعداد شاخه ریل', category: 'قطعات', appliesTo: [],
    expression: 'ceil(travel / 5) + 1',
    variables: [{ key: 'travel', label: 'کورس حرکت', unit: 'm' }],
    output: 'تعداد شاخه ۵ متری', outputUnit: 'شاخه', active: true,
  },
  {
    id: 'f3', name: 'وزن وزنه تعادل', category: 'مکانیک', appliesTo: ['traction-gearless', 'traction-geared'],
    expression: 'cabinWeight + balance * capacity',
    variables: [
      { key: 'cabinWeight', label: 'وزن کابین', unit: 'kg' },
      { key: 'balance', label: 'ضریب تعادل' },
      { key: 'capacity', label: 'ظرفیت نامی', unit: 'kg' },
    ],
    output: 'وزن وزنه تعادل', outputUnit: 'kg', active: true,
  },
  {
    id: 'f4', name: 'توان موتور', category: 'مکانیک', appliesTo: ['traction-gearless', 'traction-geared'],
    expression: '(capacity * (1 - balance) * 9.81 * speed) / (1000 * efficiency)',
    variables: [
      { key: 'capacity', label: 'ظرفیت نامی', unit: 'kg' },
      { key: 'balance', label: 'ضریب تعادل' },
      { key: 'speed', label: 'سرعت نامی', unit: 'm/s' },
      { key: 'efficiency', label: 'بازده' },
    ],
    output: 'توان موتور', outputUnit: 'kW', active: true,
  },
  {
    id: 'f5', name: 'ظرفیت از مساحت کابین', category: 'استاندارد', appliesTo: [],
    expression: '(area - 0.9) / 0.0016',
    variables: [{ key: 'area', label: 'مساحت داخلی کابین', unit: 'm²' }],
    output: 'حداکثر ظرفیت مجاز', outputUnit: 'kg', active: false,
    note: 'تقریب خطی جدول EN 81-20. برای ظرفیت‌های زیر ۴۰۰ کیلوگرم دقت کمتری دارد.',
  },
]

export const instructions: InstructionTemplate[] = [
  { id: 'in1', stage: 'survey', title: 'برداشت ابعاد چاه و اورهد', appliesTo: [], defaultAssigneeRole: '', offsetDays: 0, body: 'ابعاد داخلی چاه، عمق چاهک، اورهد و محل درب‌ها اندازه‌گیری و با عکس مستند شود.' },
  { id: 'in2', stage: 'survey', title: 'کنترل شاقولی چاه', appliesTo: [], defaultAssigneeRole: 'نصاب آهنکشی', offsetDays: 2, body: 'انحراف شاقولی در کل ارتفاع نباید از ۰٫۵ میلی‌متر در هر ۵ متر بیشتر شود.' },
  { id: 'in3', stage: 'steelwork', title: 'نصب براکت و آهنکشی', appliesTo: [], defaultAssigneeRole: 'نصاب آهنکشی', offsetDays: 5, body: 'فاصله استاندارد براکت ۲٫۵ متر؛ در سرعت بالای ۱٫۶ یا ظرفیت بالای ۱۰۰۰ کیلوگرم به ۲ متر کاهش یابد.' },
  { id: 'in4', stage: 'door-rail', title: 'ریل‌گذاری و پرداخت محل اتصال', appliesTo: [], defaultAssigneeRole: 'نصاب ریل', offsetDays: 10, body: 'اختلاف سطح محل اتصال دو شاخه باید زیر ۰٫۰۵ میلی‌متر بماند؛ با سوهان تخت پرداخت شود.' },
  { id: 'in5', stage: 'door-rail', title: 'نصب درب‌های طبقه', appliesTo: [], defaultAssigneeRole: 'نصاب درب', offsetDays: 14, body: 'فاصله رولر تا قلاب قفل بین ۵ تا ۷ میلی‌متر تنظیم شود.' },
  { id: 'in6', stage: 'mechanical', title: 'مونتاژ کابین و وزنه تعادل', appliesTo: [], defaultAssigneeRole: 'نصاب مکانیک', offsetDays: 20, body: 'ضریب تعادل پس از مونتاژ کنترل و در صورت نیاز بلوک اضافه یا کم شود.' },
  { id: 'in7', stage: 'mechanical', title: 'سیم‌کشی و تنظیم درایو', appliesTo: [], defaultAssigneeRole: 'نصاب راه‌انداز', offsetDays: 25, body: 'پارامترهای شتاب و ترمز تنظیم و لاگ خطا بررسی شود.' },
  { id: 'in8', stage: 'standard', title: 'تست بار و اخذ تأییدیه', appliesTo: [], defaultAssigneeRole: 'شرکت بازرسی استاندارد', offsetDays: 35, body: 'مدارک لازم: دفترچه فارسی، نقشه مدار تابلو، گواهی تأیید نوع پاراشوت و گاورنر، گزارش تست بار.' },
]
