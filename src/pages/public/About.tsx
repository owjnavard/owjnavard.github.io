import { Link } from 'react-router-dom'
import { ArrowLeft, Building2, ClipboardCheck, ShieldCheck, Sparkles, Users, Wrench } from 'lucide-react'
import { Button, Card } from '@/components/ui'

export default function About() {
  return (
    <div className="mx-auto max-w-[1240px] px-5 py-14">
      <div className="mx-auto max-w-2xl text-center">
        <p className="mb-3 text-[12px] font-bold uppercase tracking-[0.22em] text-signal-600">درباره ما</p>
        <h1 className="text-[30px] font-black leading-[1.35] text-steel-900 md:text-[38px]">
          از استعلام قطعه تا تحویل پروژه، در یک جا
        </h1>
        <p className="mt-5 text-[16px] leading-9 text-steel-500">
          آسانسور مارکت برای کسانی ساخته شده که واقعاً پای کار آسانسور هستند — نصاب، پیمانکار،
          تأمین‌کننده. نه یک فروشگاه عمومی، بلکه ابزاری که زبان فنی این صنعت را می‌فهمد.
        </p>
      </div>

      <div className="mt-14 grid gap-5 md:grid-cols-3">
        {[
          {
            icon: <Building2 size={20} />,
            title: 'پروژه‌محور',
            body: 'هر کاری از یک پروژه شروع می‌شود: آسانسورها، مشخصاتشان، محاسبات، و بعد خرید. قطعه بی‌ارتباط با پروژه معنا ندارد.',
          },
          {
            icon: <Sparkles size={20} />,
            title: 'استعلام هوشمند',
            body: 'مشخصات آسانسور را می‌دهید، سیستم فهرست قطعات را با تعداد محاسبه‌شده می‌سازد و شما فقط ویرایش می‌کنید.',
          },
          {
            icon: <ClipboardCheck size={20} />,
            title: 'پیگیری اجرا',
            body: 'از برداشت اطلاعات تا اخذ استاندارد، هر مرحله وظایف و مسئول خودش را دارد و تاریخچه‌اش ثبت می‌شود.',
          },
        ].map((c) => (
          <Card key={c.title} className="p-6">
            <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-signal-100 text-signal-700">
              {c.icon}
            </span>
            <h2 className="text-[17px] font-extrabold text-steel-900">{c.title}</h2>
            <p className="mt-2 text-[14px] leading-8 text-steel-500">{c.body}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-8 overflow-hidden">
        <div className="blueprint bg-steel-900 px-8 py-10">
          <h2 className="text-xl font-extrabold text-white">چرا این سایت را ساختیم</h2>
          <p className="mt-4 max-w-3xl text-[15px] leading-9 text-steel-300">
            در صنعت آسانسور، خرید قطعه با یک تماس تلفنی شروع می‌شود و با چند روز رفت‌وبرگشت
            پیامک ادامه پیدا می‌کند. قیمت‌ها شفاف نیست، مشخصات فنی جا می‌افتد، و وقتی قطعه
            می‌رسد معلوم می‌شود با چاه نمی‌خواند. ما این چرخه را روی یک بستر آوردیم: مشخصات
            پروژه یک‌بار ثبت می‌شود و بقیه چیزها — محاسبات، لیست قطعات، استعلام، پیگیری —
            از همان یک منبع بیرون می‌آیند.
          </p>
        </div>

        <dl className="grid gap-px bg-line sm:grid-cols-4">
          {[
            { v: '۱۰,۴۰۰+', l: 'کد کالای فعال' },
            { v: '۵۱۲', l: 'فروشنده تأییدشده' },
            { v: '۴ ساعت', l: 'میانگین پاسخ به استعلام' },
            { v: '۳۱', l: 'استان تحت پوشش' },
          ].map((s) => (
            <div key={s.l} className="bg-paper px-6 py-5 text-center">
              <dt className="num text-2xl font-extrabold text-steel-900">{s.v}</dt>
              <dd className="mt-1 text-[13px] text-steel-500">{s.l}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <Card className="p-6">
          <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-steel-100 text-steel-700">
            <Users size={20} />
          </span>
          <h2 className="text-[17px] font-extrabold text-steel-900">برای خریداران</h2>
          <p className="mt-2 text-[14px] leading-8 text-steel-500">
            پروژه بسازید، آسانسورها را ثبت کنید و از همان‌جا استعلام بگیرید. پیشنهادها را کنار
            هم مقایسه کنید و بعد از تأیید، تأمین قطعات را تا تحویل پروژه دنبال کنید.
          </p>
          <Link to="/panel/projects" className="mt-4 inline-block">
            <Button variant="signal">ثبت پروژه<ArrowLeft size={16} /></Button>
          </Link>
        </Card>

        <Card className="p-6">
          <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-steel-100 text-steel-700">
            <Wrench size={20} />
          </span>
          <h2 className="text-[17px] font-extrabold text-steel-900">برای فروشندگان</h2>
          <p className="mt-2 text-[14px] leading-8 text-steel-500">
            محصولاتتان را ثبت کنید، به استعلام‌های پروژه‌ای پاسخ بدهید و فقط بابت فروش موفق
            کمیسیون بپردازید. تأیید مدارک معمولاً کمتر از دو روز کاری طول می‌کشد.
          </p>
          <Link to="/login?role=seller" className="mt-4 inline-block">
            <Button variant="outline">فروشنده شوید<ArrowLeft size={16} /></Button>
          </Link>
        </Card>
      </div>

      <Card className="mt-8 flex flex-wrap items-center gap-4 p-6">
        <ShieldCheck size={22} className="shrink-0 text-verify" />
        <p className="flex-1 text-[14px] leading-8 text-steel-600">
          پرداخت‌ها نزد مارکت‌پلیس امانت می‌ماند و پس از تأیید تحویل به فروشنده پرداخت می‌شود.
          مدارک ثبتی همه فروشندگان پیش از انتشار محصول بررسی می‌شود.
        </p>
      </Card>
    </div>
  )
}
