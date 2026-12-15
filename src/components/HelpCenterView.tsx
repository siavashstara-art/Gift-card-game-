import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileCheck2,
  HeartHandshake,
  KeyRound,
  Pause,
  Play,
  Search,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';

interface GuideStep {
  title: string;
  caption: string;
  checklist: string[];
  visualType: 'vpn_off' | 'shaparak_receipt' | 'region_check' | 'order_lookup' | 'account_lock';
}

interface GuideTopic {
  id: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  steps: GuideStep[];
}

const GUIDE_TOPICS: GuideTopic[] = [
  {
    id: 'vpn-bank-mismatch',
    title: 'کسر وجه با VPN روشن و دریافت فرم عدم مغایرت بانکی',
    subtitle: 'راهنمای کامل رفع خطای درگاه شاپرک در زمان روشن ماندن فیلترشکن',
    durationLabel: '۴ گام عملی · حدود ۲ دقیقه',
    steps: [
      {
        title: 'گام اول: قطع کامل VPN پیش از انتقال به درگاه بانکی',
        caption:
          'درگاه‌های شاپرک تنها با آی‌پی ایران اجازه تکمیل تراکنش امن را می‌دهند. اگر VPN ناخواسته روشن بماند، ممکن است اتصال صفحه بانک در لحظه بازگشت قطع شود.',
        checklist: [
          'پیش از کلیک روی دکمه پرداخت آنلاین، VPN سیستم یا گوشی را خاموش کنید.',
          'از مرورگر اصلی (Chrome یا Safari) بدون پروکسی استفاده نمایید.',
        ],
        visualType: 'vpn_off',
      },
      {
        title: 'گام دوم: بررسی پیامک بانکی و بازگشت خودکار وجه (تا ۷۲ ساعت)',
        caption:
          'اگر وجه از حساب کسر شد اما کد سفارش صادر نگردید، در ۸۰٪ مواقع سیستم شاپرک طی ۱۵ دقیقه تا نهایت ۷۲ ساعت مبلغ را خودکار به حسابتان برمی‌گرداند.',
        checklist: [
          'کد سفارش خود (مانند ORD-48219-A1B2) را یادداشت یا از صفحه پیگیری بررسی کنید.',
          'اگر پس از ۲۰ دقیقه مبلغ برنگشت، وارد گام سوم شوید.',
        ],
        visualType: 'order_lookup',
      },
      {
        title: 'گام سوم: دریافت رسید و شماره مرجع شاپرک / ثبت عدم مغایرت',
        caption:
          'وارد همراه بانک یا اینترنت‌بانک خود شوید، آخرین تراکنش ناموفق را باز کنید و «شماره مرجع (RRN)» و «شماره پیگیری» را بردارید؛ در صورت نیاز گزینه ثبت عدم مغایرت بانکی را بزنید.',
        checklist: [
          'اسکرین‌شات کامل رسید بانکی شامل ساعت، مبلغ، ۶ رقم اول و ۴ رقم آخر کارت را ذخیره کنید.',
          'شماره پیگیری و کد سفارش ORD-... را در چت پشتیبانی هوشمند ارسال کنید تا فوری به مدیر ارجاع و تسویه شود.',
        ],
        visualType: 'shaparak_receipt',
      },
    ],
  },
  {
    id: 'buy-walkthrough',
    title: 'آموزش گام‌به‌گام خرید موفق تا تحویل آنی کد یا اکانت',
    subtitle: 'مسیر ساده و استاندارد ثبت سفارش در وب‌سایت و ربات تلگرام',
    durationLabel: '۳ گام سریع · حدود ۱ دقیقه',
    steps: [
      {
        title: 'گام اول: انتخاب محصول و بررسی ریجن یا مشخصات',
        caption:
          'پیش از خرید گیفت‌کارت یا اکانت آماده، حتماً ریجن (مانند آمریکا US یا گلوبال) و سطح اکانت را با نیاز خود مطابقت دهید.',
        checklist: [
          'کد معرف دوست خود را در فرم سفارش وارد کنید تا امتیاز صعود او در باشگاه لیگ‌فان ثبت شود.',
          'شماره موبایل یا آیدی تلگرام دقیق را جهت ذخیره در رسید سفارش بنویسید.',
        ],
        visualType: 'region_check',
      },
      {
        title: 'گام دوم: پرداخت در درگاه و بازگشت کامل به سایت',
        caption:
          'پس از زدن دکمه تایید پرداخت در صفحه بانک، حتماً چند ثانیه صبر کنید تا صفحه به فروشگاه توانا تک‌گیم برگردد و وب‌هوک تحویل اجرا شود.',
        checklist: [
          'پنجره مرورگر را تا زمان نمایش صفحه رسید سبز نبندید.',
          'در خرید از ربات تلگرام، محصول بلافاصله در پی‌وی شما ارسال می‌شود.',
        ],
        visualType: 'shaparak_receipt',
      },
      {
        title: 'گام سوم: کپی اطلاعات تحویلی و نگهداری ایمن',
        caption:
          'کد فعال‌سازی یا اطلاعات ورود اکانت همراه با ساعت دقیق تحویل روی صفحه نمایش داده می‌شود و با دکمه کپی آماده استفاده است.',
        checklist: [
          'شماره سفارش ORD-... را برای پیگیری‌های بعدی ذخیره کنید.',
          'در صورت نیاز به راهنمایی فعال‌سازی، از پشتیبان هوشمند کمک بگیرید.',
        ],
        visualType: 'order_lookup',
      },
    ],
  },
  {
    id: 'code-mismatch',
    title: 'خطای عدم تطابق ریجن یا کار نکردن کد تحویلی',
    subtitle: 'چگونه مشکل ریجن و کدهای ناسازگار را سریع حل کنیم؟',
    durationLabel: '۳ گام بررسی · تضمینی',
    steps: [
      {
        title: 'گام اول: تطبیق ریجن اکانت بازی با ریجن گیفت‌کارت',
        caption:
          'بیشترین دلیل خطای ردیم (Redeem Error) تفاوت کشور حساب استیم یا پلی‌استیشن با کشور گیفت‌کارت است (مثلاً ریجن ترکیه روی اکانت آمریکا).',
        checklist: [
          'در تنظیمات اکانت بازی بخش Country/Region را بررسی کنید.',
          'فاصله یا خط تیره‌های اضافی هنگام کپی کد را چک نمایید.',
        ],
        visualType: 'region_check',
      },
      {
        title: 'گام دوم: ثبت خطای کد در پشتیبانی هوشمند برای ارجاع مستقیم',
        caption:
          'اگر از تطابق ریجن مطمئن هستید اما کد خطا می‌دهد، شماره سفارش ORD-... و متن خطا را در چت پشتیبانی ارسال کنید تا تیکت فوری به مدیر ارسال شود.',
        checklist: [
          'حتماً شماره سفارش را در کادر چت وارد کنید.',
          'پاسخ‌گویی مدیر با بررسی مستقیم لاگ تامین‌کننده انجام می‌شود.',
        ],
        visualType: 'order_lookup',
      },
    ],
  },
  {
    id: 'account-security',
    title: 'نکات طلایی تحویل اکانت آماده و تغییر فوری رمز عبور',
    subtitle: 'محافظت ۱۰۰٪ از مالکیت اکانت بلافاصله پس از تحویل',
    durationLabel: '۲ گام حیاتی · امنیت کامل',
    steps: [
      {
        title: 'گام اول: ورود فوری و تغییر رمز عبور و ایمیل بازیابی',
        caption:
          'در لحظه تحویل اکانت آماده، ساعت و ثانیه دقیق تحویل در سیستم ثبت می‌شود. بلافاصله وارد اکانت شوید و رمز عبور و ایمیل بازیابی (Recovery Email) را تغییر دهید.',
        checklist: [
          'تایید دومرحله‌ای (2FA) اختصاصی خودتان را فعال کنید.',
          'سایر نشست‌های باز قبلی (Log out all devices) را ببندید.',
        ],
        visualType: 'account_lock',
      },
      {
        title: 'گام دوم: ارجاع فوری مغایرت در صورت عدم ورود اولیه',
        caption:
          'اگر در همان دقایق اولیه پس از تحویل، رمز عبور یا کد بکاپ وارد نشد، فوراً شماره سفارش را در پشتیبانی ثبت کنید تا مدیر با لاگ زمانی تحویل بررسی و جایگزین کند.',
        checklist: [
          'گزارش خرابی اکانت در چت هوشمند به صورت خودکار با هشدار فوری به تلگرام مدیر ارسال می‌شود.',
        ],
        visualType: 'order_lookup',
      },
    ],
  },
];

interface HelpCenterViewProps {
  onOpenTracker: () => void;
  onOpenSupport: () => void;
}

export const HelpCenterView: React.FC<HelpCenterViewProps> = ({
  onOpenTracker,
  onOpenSupport,
}) => {
  const [activeTopicId, setActiveTopicId] = useState<string>(GUIDE_TOPICS[0].id);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const activeTopic = GUIDE_TOPICS.find((t) => t.id === activeTopicId) || GUIDE_TOPICS[0];
  const currentStep = activeTopic.steps[stepIndex] || activeTopic.steps[0];

  useEffect(() => {
    setStepIndex(0);
    setIsPlaying(false);
  }, [activeTopicId]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setStepIndex((prev) => {
        if (prev + 1 >= activeTopic.steps.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 4500);
    return () => clearInterval(timer);
  }, [isPlaying, activeTopic.steps.length]);

  return (
    <section className="mx-auto max-w-7xl px-6 py-10 space-y-8">
      {/* Respectful Appreciation Banner */}
      <div className="rounded-3xl border border-blue-200/80 bg-gradient-to-l from-white via-blue-50/60 to-orange-50/50 p-7 sm:p-9 shadow-[0_20px_50px_-20px_rgba(37,99,235,0.14)]">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="max-w-3xl">
            <div className="mb-2 inline-flex items-center gap-2 text-xs font-bold text-blue-700">
              <HeartHandshake className="h-4 w-4 text-[#FF5A36]" />
              <span>قدردانی از اعتماد و همراهی ارزشمند شما</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 sm:text-3xl text-balance">
              مرکز راهنمای تصویری و ویدیویی گام‌به‌گام خرید و رفع خطا
            </h1>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              همراه گرامی، حضور و اعتماد شما ارزشمندترین سرمایه برای پایداری و سلامت این سامانه است. تمام سناریوهای واقعی از قطع VPN تا دریافت رسید عدم مغایرت شاپرک و بررسی کدهای تحویلی را با احترام کامل، گام‌به‌گام و به شکل تصویری در اینجا برای شما آماده کرده‌ایم.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenTracker}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Search className="h-4 w-4 text-blue-600" />
              <span>پیگیری سریع سفارش</span>
            </button>
            <button
              type="button"
              onClick={onOpenSupport}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer whitespace-nowrap"
            >
              <Bot className="h-4 w-4" />
              <span>گفتگو با پشتیبان هوشمند</span>
            </button>
          </div>
        </div>
      </div>

      {/* Topic Selector + Interactive Video-Style Walkthrough Player */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left Topic List */}
        <div className="space-y-3 lg:col-span-4">
          {GUIDE_TOPICS.map((topic) => {
            const active = topic.id === activeTopic.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setActiveTopicId(topic.id)}
                className={`w-full rounded-2xl border p-4 text-right transition-all cursor-pointer ${
                  active
                    ? 'border-blue-500 bg-white shadow-[0_12px_30px_-10px_rgba(37,99,235,0.2)]'
                    : 'border-slate-200 bg-white/80 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="text-xs font-bold text-[#E84A27]">{topic.durationLabel}</div>
                <div className="mt-1 text-sm font-bold text-slate-900">{topic.title}</div>
                <div className="mt-1 text-xs text-slate-500">{topic.subtitle}</div>
              </button>
            );
          })}
        </div>

        {/* Right Visual & Animated Video Walkthrough Player */}
        <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-[0_20px_50px_-20px_rgba(15,23,42,0.12)] lg:col-span-8">
          {/* Interactive Visual Stage */}
          <div className="relative bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-6 sm:p-8 text-white">
            <div className="mb-4 flex items-center justify-between text-xs text-blue-200">
              <span className="font-semibold">{activeTopic.title}</span>
              <span className="font-mono-tabular">
                گام {(stepIndex + 1).toLocaleString('fa-IR')} از{' '}
                {activeTopic.steps.length.toLocaleString('fa-IR')}
              </span>
            </div>

            {/* Visual Simulation Frame matching each real-world scenario */}
            <div className="min-h-[210px] rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-sm flex items-center justify-center">
              {currentStep.visualType === 'vpn_off' && (
                <div className="flex flex-col items-center gap-4 text-center">
                  <div className="flex items-center gap-5">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/20 border border-rose-400/40 text-rose-300">
                      <WifiOff className="h-8 w-8" />
                    </div>
                    <span className="text-xl font-bold text-slate-300">←</span>
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
                      <CreditCard className="h-8 w-8" />
                    </div>
                  </div>
                  <div className="text-sm font-bold text-white">
                    ابتدا VPN را خاموش کنید، سپس وارد درگاه امن شاپرک شوید
                  </div>
                  <div className="text-xs text-blue-200">
                    آی‌پی مستقیم ایران = تایید آنی تراکنش و جلوگیری از خطای بازگشت بانک
                  </div>
                </div>
              )}

              {currentStep.visualType === 'shaparak_receipt' && (
                <div className="w-full max-w-md rounded-xl border border-emerald-400/30 bg-slate-950/60 p-4 text-xs space-y-2.5">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="flex items-center gap-1.5 font-bold text-emerald-300">
                      <FileCheck2 className="h-4 w-4" />
                      نمونه اطلاعات مورد نیاز رسید شاپرک
                    </span>
                    <span className="text-slate-400">در صورت کسر وجه</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">شماره مرجع (RRN):</span>
                    <span className="font-mono-tabular text-amber-300">004918273645</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">شماره پیگیری تراکنش:</span>
                    <span className="font-mono-tabular text-amber-300">849201</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">وضعیت در اپلیکیشن بانک:</span>
                    <span className="text-emerald-300">ثبت فرم عدم مغایرت / عودت خودکار</span>
                  </div>
                </div>
              )}

              {currentStep.visualType === 'region_check' && (
                <div className="flex flex-col items-center gap-3 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/25 border border-blue-400/40 text-blue-200">
                    <AlertCircle className="h-8 w-8" />
                  </div>
                  <div className="text-sm font-bold text-white">
                    تطبیق کشور اکانت (US / Global / Turkey) پیش از فعال‌سازی کد
                  </div>
                  <div className="text-xs text-blue-200">
                    Steam: Account Details ← Store Country · PSN: Account Region
                  </div>
                </div>
              )}

              {currentStep.visualType === 'order_lookup' && (
                <div className="w-full max-w-md rounded-xl border border-blue-400/30 bg-slate-950/60 p-4 text-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-200">مسیر پیگیری سریع سفارش</span>
                    <span className="font-mono-tabular text-emerald-300">ORD-48219-A1B2</span>
                  </div>
                  <div className="rounded-lg bg-white/10 p-2.5 text-slate-200 leading-relaxed">
                    ۱. کد سفارش را در بخش «پیگیری سفارش» وارد کنید → ۲. در صورت نیاز شماره پیگیری شاپرک را برای پشتیبان هوشمند بفرستید تا مستقیم به مدیر ارجاع شود.
                  </div>
                </div>
              )}

              {currentStep.visualType === 'account_lock' && (
                <div className="flex flex-col items-center gap-3 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/25 border border-emerald-400/40 text-emerald-200">
                    <KeyRound className="h-8 w-8" />
                  </div>
                  <div className="text-sm font-bold text-white">
                    تغییر فوری رمز عبور + فعال‌سازی 2FA + ثبت لاگ زمان تحویل
                  </div>
                  <div className="text-xs text-emerald-200">
                    ساعت دقیق تحویل برای حفظ حقوق شما در دیتابیس قفل و ذخیره می‌شود
                  </div>
                </div>
              )}
            </div>

            {/* Video-like Playback Controls & Scrubber */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A36] px-4 py-2 text-xs font-bold text-white hover:brightness-110 cursor-pointer"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{isPlaying ? 'توقف راهنما' : 'پخش خودکار راهنما'}</span>
                </button>
                <button
                  type="button"
                  disabled={stepIndex === 0}
                  onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                  className="rounded-xl border border-white/20 bg-white/10 p-2 text-white hover:bg-white/20 disabled:opacity-40 cursor-pointer"
                  aria-label="گام قبلی"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={stepIndex + 1 >= activeTopic.steps.length}
                  onClick={() =>
                    setStepIndex((i) => Math.min(activeTopic.steps.length - 1, i + 1))
                  }
                  className="rounded-xl border border-white/20 bg-white/10 p-2 text-white hover:bg-white/20 disabled:opacity-40 cursor-pointer"
                  aria-label="گام بعدی"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {activeTopic.steps.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setStepIndex(idx)}
                    aria-label={`گام ${idx + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === stepIndex ? 'w-8 bg-[#FF5A36]' : 'w-2.5 bg-white/30 hover:bg-white/50'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Step Details & Actionable Checklist */}
          <div className="p-6 sm:p-8 space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900">{currentStep.title}</h2>
            <p className="text-sm leading-7 text-slate-600">{currentStep.caption}</p>

            <div className="space-y-2.5 pt-2">
              {currentStep.checklist.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-700"
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                <span>تضمین پیگیری تا رفع کامل مشکل توسط مدیریت فروشگاه</span>
              </div>
              <button
                type="button"
                onClick={onOpenSupport}
                className="inline-flex items-center gap-1.5 font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                <ShieldAlert className="h-4 w-4" />
                <span>ارسال مستقیم مورد به پشتیبانی هوشمند</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
