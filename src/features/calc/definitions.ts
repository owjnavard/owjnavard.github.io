import type { CalcDef } from '@/lib/api/project-types'
import { toFa } from '@/lib/utils'

/* ══════════════════════════════════════════════════════════════
   محاسبات فنی آسانسور

   هر محاسبه یک تعریف مستقل است: عنوان، ورودی‌ها و تابع محاسبه.
   صفحه محاسبات فقط این فهرست را می‌خواند، پس افزودن محاسبه جدید
   نیازی به دست زدن به رابط کاربری ندارد.

   اعداد و ضرایب مطابق رویه رایج اجرا و مبانی EN 81 آورده شده‌اند.
   خروجی‌ها تخمینی و برای کنترل اولیه‌اند، نه جایگزین محاسبات
   تأییدشده مهندس ناظر.
   ══════════════════════════════════════════════════════════════ */

const n = (x: number, digits = 2) =>
  toFa(Number.isFinite(x) ? Number(x.toFixed(digits)).toLocaleString('en-US') : '—')

export const CALCULATIONS: CalcDef[] = [
  {
    key: 'overhead',
    title: 'محاسبه اورهد',
    description:
      'حداقل ارتفاع لازم از کف آخرین توقف تا زیر سقف چاه. اگر عدد موجود کمتر از حداقل محاسبه‌شده باشد، بازرسی تأیید نمی‌کند.',
    inputs: [
      { key: 'speed', label: 'سرعت نامی', unit: 'm/s', from: 'speed' },
      { key: 'cabinHeight', label: 'ارتفاع کابین', unit: 'm', hint: 'معمولاً ۲٫۲ تا ۲٫۴' },
      { key: 'guardHeight', label: 'ارتفاع نرده روی کابین', unit: 'm' },
      { key: 'available', label: 'اورهد موجود در چاه', unit: 'm' },
    ],
    compute: (v) => {
      // مسیر پرش آزاد: ۰٫۰۳۵ × v²، مطابق مبنای EN 81
      const jump = 0.035 * v.speed * v.speed
      const min = v.cabinHeight + v.guardHeight + jump + 0.3 + 0.1
      const diff = v.available - min
      return [
        { label: 'مسیر پرش (۰٫۰۳۵v²)', value: n(jump, 3), unit: 'm' },
        { label: 'حداقل اورهد لازم', value: n(min), unit: 'm' },
        {
          label: 'وضعیت',
          value: diff >= 0 ? `مجاز — ${n(diff)} متر اضافه` : `کسری ${n(Math.abs(diff))} متر`,
          note: diff >= 0 ? undefined : 'اورهد کافی نیست؛ یا سرعت را کم کنید یا ارتفاع چاه را اصلاح.',
        },
      ]
    },
  },

  {
    key: 'pit',
    title: 'شروط چاهک',
    description:
      'عمق چاهک باید فضای امن زیر کابین و کورس بافر را تأمین کند. کمبود عمق چاهک، پرتکرارترین علت رد شدن بازرسی در بازسازی‌هاست.',
    inputs: [
      { key: 'speed', label: 'سرعت نامی', unit: 'm/s', from: 'speed' },
      { key: 'depth', label: 'عمق چاهک موجود', unit: 'm' },
    ],
    compute: (v) => {
      const oil = v.speed > 1
      // کورس بافر روغنی: ۰٫۰۶۷۴ × v²، حداقل ۰٫۴۲ متر
      const stroke = oil ? Math.max(0.0674 * v.speed * v.speed, 0.42) : 0.15
      const min = stroke + 0.5 + 0.1
      const diff = v.depth - min
      return [
        { label: 'نوع بافر لازم', value: oil ? 'روغنی' : 'فنری (پلی‌اورتان)' },
        { label: 'کورس بافر', value: n(stroke), unit: 'm' },
        { label: 'حداقل عمق چاهک', value: n(min), unit: 'm' },
        {
          label: 'وضعیت',
          value: diff >= 0 ? `مجاز — ${n(diff)} متر اضافه` : `کسری ${n(Math.abs(diff))} متر`,
        },
      ]
    },
  },

  {
    key: 'linear-speed',
    title: 'محاسبه سرعت خطی از rpm موتور',
    description: 'سرعت واقعی کابین از دور موتور، قطر فلکه و ضریب تعلیق به دست می‌آید.',
    inputs: [
      { key: 'rpm', label: 'دور موتور', unit: 'rpm' },
      { key: 'sheave', label: 'قطر فلکه کشش', unit: 'mm' },
      { key: 'suspension', label: 'ضریب تعلیق (۱ به ...)', from: 'suspension' },
      { key: 'gearRatio', label: 'نسبت گیربکس', hint: 'برای گیرلس عدد ۱' },
    ],
    compute: (v) => {
      const d = v.sheave / 1000
      const out = (Math.PI * d * (v.rpm / Math.max(v.gearRatio, 1))) / 60 / Math.max(v.suspension, 1)
      return [
        { label: 'سرعت خطی کابین', value: n(out, 3), unit: 'm/s' },
        { label: 'سرعت بر حسب متر بر دقیقه', value: n(out * 60, 1), unit: 'm/min' },
      ]
    },
  },

  {
    key: 'pq',
    title: 'محاسبه P + Q',
    description:
      'P وزن کابین خالی و Q بار نامی است. جمع این دو مبنای انتخاب ریل، پاراشوت، بافر و موتور است.',
    inputs: [
      { key: 'cabinWeight', label: 'وزن کابین خالی (P)', unit: 'kg' },
      { key: 'capacityKg', label: 'ظرفیت نامی (Q)', unit: 'kg', from: 'capacityKg' },
      { key: 'balance', label: 'ضریب تعادل', hint: 'معمولاً ۰٫۴۵ تا ۰٫۵' },
    ],
    compute: (v) => {
      const pq = v.cabinWeight + v.capacityKg
      const cwt = v.cabinWeight + v.balance * v.capacityKg
      return [
        { label: 'P + Q', value: n(pq, 0), unit: 'kg' },
        { label: 'وزن وزنه تعادل', value: n(cwt, 0), unit: 'kg' },
        { label: 'بار روی فلکه (بار کامل)', value: n(pq + cwt, 0), unit: 'kg' },
      ]
    },
  },

  {
    key: 'jack-base',
    title: 'محاسبه پایه زیر جک',
    description: 'برای آسانسور هیدرولیک، بار وارد بر کف چاهک و ابعاد پایه بتنی زیر سیلندر.',
    inputs: [
      { key: 'pq', label: 'P + Q', unit: 'kg' },
      { key: 'suspension', label: 'ضریب تعلیق', from: 'suspension' },
      { key: 'soilPressure', label: 'تنش مجاز خاک', unit: 'kg/cm²', hint: 'معمولاً ۱٫۵ تا ۲٫۵' },
    ],
    compute: (v) => {
      const load = (v.pq / Math.max(v.suspension, 1)) * 1.4
      const area = load / Math.max(v.soilPressure, 0.1)
      const side = Math.sqrt(area)
      return [
        { label: 'بار طراحی روی پایه', value: n(load, 0), unit: 'kg' },
        { label: 'سطح لازم پایه', value: n(area, 0), unit: 'cm²' },
        { label: 'ابعاد مربع پیشنهادی', value: `${n(side, 0)} × ${n(side, 0)}`, unit: 'cm' },
      ]
    },
  },

  {
    key: 'rope',
    title: 'محاسبه سیم‌بکسل',
    description: 'تعداد و قطر رشته‌ها بر اساس بار کل و ضریب اطمینان الزامی استاندارد.',
    inputs: [
      { key: 'pq', label: 'P + Q', unit: 'kg' },
      { key: 'suspension', label: 'ضریب تعلیق', from: 'suspension' },
      { key: 'breaking', label: 'بار گسیختگی هر رشته', unit: 'kN' },
      { key: 'travel', label: 'کورس حرکت', unit: 'm', from: 'travel' },
    ],
    compute: (v) => {
      const loadN = (v.pq * 9.81) / Math.max(v.suspension, 1)
      const need = (loadN * 12) / (v.breaking * 1000)
      const count = Math.max(3, Math.ceil(need))
      const length = (v.travel + 10) * count
      return [
        { label: 'حداقل تعداد رشته (ضریب ۱۲)', value: n(need, 2) },
        { label: 'تعداد پیشنهادی', value: toFa(count), unit: 'رشته' },
        { label: 'طول کل مورد نیاز', value: n(length, 0), unit: 'm' },
      ]
    },
  },

  {
    key: 'travel-cable',
    title: 'محاسبه تراول کابل',
    description: 'طول کابل رابط بین کابین و تابلو، با احتساب حلقه آویز و اضافه‌طول اتصال.',
    inputs: [
      { key: 'travel', label: 'کورس حرکت', unit: 'm', from: 'travel' },
      { key: 'panelHeight', label: 'ارتفاع تابلو از کف چاهک', unit: 'm' },
    ],
    compute: (v) => {
      const half = v.travel / 2
      const len = half + v.panelHeight + 0.15 * v.travel + 4
      return [
        { label: 'نقطه آویز (نصف کورس)', value: n(half), unit: 'm' },
        { label: 'طول تراول کابل', value: n(len, 1), unit: 'm' },
        { label: 'با ۱۰٪ احتیاط', value: n(len * 1.1, 1), unit: 'm' },
      ]
    },
  },

  {
    key: 'compensation',
    title: 'محاسبه زنجیر جبران',
    description:
      'در کورس‌های بلند، وزن سیم‌بکسل تعادل را به هم می‌زند. زنجیر جبران این اختلاف را خنثی می‌کند.',
    inputs: [
      { key: 'travel', label: 'کورس حرکت', unit: 'm', from: 'travel' },
      { key: 'ropeCount', label: 'تعداد رشته سیم‌بکسل' },
      { key: 'ropeWeight', label: 'وزن خطی هر رشته', unit: 'kg/m' },
    ],
    compute: (v) => {
      const total = v.ropeCount * v.ropeWeight
      const needed = v.travel > 30
      return [
        { label: 'وزن خطی کل سیم‌بکسل', value: n(total), unit: 'kg/m' },
        {
          label: 'نیاز به جبران',
          value: needed ? 'لازم است' : 'لازم نیست',
          note: needed
            ? 'کورس بالای ۳۰ متر است؛ بدون جبران، جریان موتور در دو انتهای مسیر محسوس فرق می‌کند.'
            : 'در کورس‌های کوتاه اختلاف وزن ناچیز است.',
        },
        { label: 'وزن خطی زنجیر پیشنهادی', value: needed ? n(total * 0.95) : '—', unit: needed ? 'kg/m' : undefined },
        { label: 'طول زنجیر', value: needed ? n(v.travel + 2, 1) : '—', unit: needed ? 'm' : undefined },
      ]
    },
  },

  {
    key: 'counterweight',
    title: 'وزن وزنه تعادل و تعداد وزنه‌ها',
    description: 'وزنه تعادل، کابین خالی به‌علاوه کسری از بار نامی را جبران می‌کند.',
    inputs: [
      { key: 'cabinWeight', label: 'وزن کابین خالی', unit: 'kg' },
      { key: 'capacityKg', label: 'ظرفیت نامی', unit: 'kg', from: 'capacityKg' },
      { key: 'balance', label: 'ضریب تعادل', hint: '۰٫۴۵ تا ۰٫۵' },
      { key: 'frameWeight', label: 'وزن یوک وزنه', unit: 'kg' },
      { key: 'blockWeight', label: 'وزن هر بلوک', unit: 'kg' },
    ],
    compute: (v) => {
      const total = v.cabinWeight + v.balance * v.capacityKg
      const blocks = Math.max(0, (total - v.frameWeight) / Math.max(v.blockWeight, 1))
      return [
        { label: 'وزن کل وزنه تعادل', value: n(total, 0), unit: 'kg' },
        { label: 'وزن بلوک‌ها (بدون یوک)', value: n(total - v.frameWeight, 0), unit: 'kg' },
        { label: 'تعداد بلوک', value: toFa(Math.round(blocks)), unit: 'عدد' },
        { label: 'وزن نهایی با گرد کردن', value: n(v.frameWeight + Math.round(blocks) * v.blockWeight, 0), unit: 'kg' },
      ]
    },
  },

  {
    key: 'rail-stress',
    title: 'محاسبه نیرو و تنش در ریل',
    description:
      'هنگام عملکرد پاراشوت، بیشترین نیرو به ریل وارد می‌شود. تنش حاصل نباید از حد مجاز فولاد ریل بگذرد.',
    inputs: [
      { key: 'pq', label: 'P + Q', unit: 'kg' },
      { key: 'railSection', label: 'سطح مقطع ریل', unit: 'cm²', hint: 'T-89 حدود ۱۵٫۵' },
      { key: 'bracketSpan', label: 'فاصله براکت‌ها', unit: 'm' },
    ],
    compute: (v) => {
      // ضربه پاراشوت تدریجی حدود ۳ برابر بار استاتیک
      const force = v.pq * 9.81 * 3
      const stressMpa = force / (v.railSection * 100)
      const ok = stressMpa <= 205
      return [
        { label: 'نیروی ترمزگیری', value: n(force / 1000, 1), unit: 'kN' },
        { label: 'تنش در ریل', value: n(stressMpa, 1), unit: 'MPa' },
        {
          label: 'وضعیت (حد مجاز ۲۰۵ مگاپاسکال)',
          value: ok ? 'مجاز' : 'بیش از حد مجاز',
          note: ok
            ? undefined
            : 'مقطع ریل بزرگ‌تر انتخاب کنید یا فاصله براکت‌ها را کم کنید.',
        },
        { label: 'فاصله براکت پیشنهادی', value: v.bracketSpan > 2.5 ? '۲٫۵ متر یا کمتر' : 'قابل قبول' },
      ]
    },
  },

  {
    key: 'rope-tension',
    title: 'محاسبه کشش سیم‌بکسل‌ها',
    description: 'کشش هر رشته در بدترین حالت بارگذاری، مبنای کنترل شیار فلکه و اصطکاک است.',
    inputs: [
      { key: 'pq', label: 'P + Q', unit: 'kg' },
      { key: 'cwtWeight', label: 'وزن وزنه تعادل', unit: 'kg' },
      { key: 'ropeCount', label: 'تعداد رشته' },
      { key: 'suspension', label: 'ضریب تعلیق', from: 'suspension' },
    ],
    compute: (v) => {
      const cabinSide = (v.pq * 9.81) / Math.max(v.suspension, 1)
      const cwtSide = (v.cwtWeight * 9.81) / Math.max(v.suspension, 1)
      const per = cabinSide / Math.max(v.ropeCount, 1)
      const ratio = cabinSide / Math.max(cwtSide, 1)
      return [
        { label: 'کشش سمت کابین', value: n(cabinSide / 1000, 2), unit: 'kN' },
        { label: 'کشش سمت وزنه', value: n(cwtSide / 1000, 2), unit: 'kN' },
        { label: 'کشش هر رشته', value: n(per / 1000, 3), unit: 'kN' },
        {
          label: 'نسبت T1/T2',
          value: n(ratio, 3),
          note: ratio > 1.7 ? 'نسبت بالاست؛ خطر لغزش سیم‌بکسل روی فلکه.' : undefined,
        },
      ]
    },
  },

  {
    key: 'rope-safety',
    title: 'ضریب اطمینان سیم‌بکسل‌ها',
    description: 'نسبت بار گسیختگی مجموع رشته‌ها به بیشترین کشش وارده. استاندارد حداقل ۱۲ می‌خواهد.',
    inputs: [
      { key: 'breaking', label: 'بار گسیختگی هر رشته', unit: 'kN' },
      { key: 'ropeCount', label: 'تعداد رشته' },
      { key: 'pq', label: 'P + Q', unit: 'kg' },
      { key: 'suspension', label: 'ضریب تعلیق', from: 'suspension' },
    ],
    compute: (v) => {
      const load = (v.pq * 9.81) / Math.max(v.suspension, 1) / 1000
      const sf = (v.breaking * v.ropeCount) / Math.max(load, 0.001)
      return [
        { label: 'بار گسیختگی مجموع', value: n(v.breaking * v.ropeCount, 1), unit: 'kN' },
        { label: 'بیشترین کشش', value: n(load, 2), unit: 'kN' },
        {
          label: 'ضریب اطمینان',
          value: n(sf, 1),
          note: sf >= 12 ? 'بالاتر از حداقل استاندارد.' : 'کمتر از ۱۲ — تعداد یا قطر رشته را بالا ببرید.',
        },
      ]
    },
  },

  {
    key: 'motor-power',
    title: 'محاسبه توان موتور',
    description: 'توان لازم از بار نامتعادل، سرعت و بازده سیستم به دست می‌آید.',
    inputs: [
      { key: 'capacityKg', label: 'ظرفیت نامی', unit: 'kg', from: 'capacityKg' },
      { key: 'balance', label: 'ضریب تعادل', hint: '۰٫۴۵ تا ۰٫۵' },
      { key: 'speed', label: 'سرعت نامی', unit: 'm/s', from: 'speed' },
      { key: 'efficiency', label: 'بازده کل', hint: 'گیرلس ۰٫۸۵ / گیربکسی ۰٫۶' },
    ],
    compute: (v) => {
      const unbalanced = v.capacityKg * (1 - v.balance)
      const kw = (unbalanced * 9.81 * v.speed) / (1000 * Math.max(v.efficiency, 0.1))
      const steps = [2.2, 3, 4, 5.5, 7.5, 11, 15, 18.5, 22]
      const pick = steps.find((s) => s >= kw) ?? kw
      return [
        { label: 'بار نامتعادل', value: n(unbalanced, 0), unit: 'kg' },
        { label: 'توان محاسبه‌شده', value: n(kw, 2), unit: 'kW' },
        { label: 'توان استاندارد پیشنهادی', value: n(pick, 1), unit: 'kW' },
      ]
    },
  },

  {
    key: 'alpha',
    title: 'محاسبه زاویه آلفا',
    description:
      'زاویه دربرگیری سیم‌بکسل روی فلکه کشش. هرچه بیشتر باشد، اصطکاک و ظرفیت انتقال نیرو بالاتر است.',
    inputs: [
      { key: 'sheave', label: 'قطر فلکه کشش', unit: 'mm' },
      { key: 'distance', label: 'فاصله مرکز کابین تا وزنه', unit: 'mm' },
      { key: 'diverter', label: 'قطر فلکه هرزگرد', unit: 'mm', hint: 'اگر ندارد صفر' },
    ],
    compute: (v) => {
      const base = v.diverter > 0 ? 180 : 150
      const corr = Math.min(30, (v.sheave / Math.max(v.distance, 1)) * 100)
      const alpha = base + (v.diverter > 0 ? corr : -corr)
      return [
        { label: 'زاویه دربرگیری تقریبی', value: n(alpha, 0), unit: 'درجه' },
        { label: 'آرایش', value: v.diverter > 0 ? 'با فلکه هرزگرد' : 'بدون هرزگرد' },
        {
          label: 'ارزیابی',
          value: alpha >= 150 ? 'مناسب' : 'کم',
          note: alpha >= 150 ? undefined : 'زاویه کم است؛ احتمال لغزش بالا می‌رود.',
        },
      ]
    },
  },

  {
    key: 'cabin-area',
    title: 'محاسبه مساحت داخل کابین',
    description:
      'استاندارد برای هر ظرفیت، حداکثر مساحت مجاز تعیین می‌کند تا از ورود بار بیش از حد جلوگیری شود.',
    inputs: [
      { key: 'width', label: 'عرض داخلی کابین', unit: 'cm' },
      { key: 'depth', label: 'عمق داخلی کابین', unit: 'cm' },
      { key: 'capacityKg', label: 'ظرفیت نامی', unit: 'kg', from: 'capacityKg' },
    ],
    compute: (v) => {
      const area = (v.width * v.depth) / 10000
      // جدول EN 81-20 به‌صورت خطی تقریب زده شده
      const maxArea = 0.9 + v.capacityKg * 0.0016
      const ok = area <= maxArea
      return [
        { label: 'مساحت کابین', value: n(area, 3), unit: 'm²' },
        { label: 'حداکثر مجاز برای این ظرفیت', value: n(maxArea, 3), unit: 'm²' },
        {
          label: 'وضعیت',
          value: ok ? 'مجاز' : 'بیش از حد مجاز',
          note: ok ? undefined : 'یا ابعاد را کم کنید یا ظرفیت نامی را بالا ببرید.',
        },
        { label: 'ظرفیت متناظر با این مساحت', value: n(Math.max(0, (area - 0.9) / 0.0016), 0), unit: 'kg' },
      ]
    },
  },
]

export function calcByKey(key: string) {
  return CALCULATIONS.find((c) => c.key === key)
}
