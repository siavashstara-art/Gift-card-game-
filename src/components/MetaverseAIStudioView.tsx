import React, { useState } from 'react';
import { Sparkles, Cpu, Bot, Gamepad2, Building2, Send, CheckCircle2, ShieldCheck, Zap, Globe, Smartphone, Code } from 'lucide-react';

export function MetaverseAIStudioView() {
  const [requestName, setRequestName] = useState('');
  const [requestContact, setRequestContact] = useState('');
  const [projectType, setProjectType] = useState<'WEB_DESIGN' | 'GAME_TOPUP_APP' | 'METAVERSE' | 'ENTERPRISE_AI' | 'GAME_3D' | 'AUTOMATION'>('WEB_DESIGN');
  const [projectDesc, setProjectDesc] = useState('');
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!requestName.trim() || !requestContact.trim() || !projectDesc.trim()) return;
    setSubmitted(true);
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 space-y-10">
      {/* Hero Banner */}
      <div className="rounded-3xl border border-indigo-200/80 bg-gradient-to-l from-indigo-900 via-blue-900 to-slate-900 p-8 sm:p-12 text-white shadow-xl">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/20 px-3.5 py-1 text-xs font-bold text-blue-300 border border-blue-400/30">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <span>اکوسیستم آفرینا · شهر نیومتاورسی AbleCity · استودیوی سازندگان، وب‌سایت و هوش مصنوعی</span>
          </div>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl leading-tight">
            طراحی و ساخت وب‌سایت‌های حرفه‌ای، اپلیکیشن فروش شارژ و سیستم‌های ابری
          </h1>
          <p className="text-sm sm:text-base leading-relaxed text-slate-300">
            آیا می‌خواهید وب‌سایت حرفه‌ای، فروشگاه آنلاین، اپلیکیشن فروش شارژ بازی‌ها و اینترنت، یا پلتفرم‌های ابری و متاورسی خود را بسازید؟ استودیوی تخصصی توانا تک‌گیم (AbleCity) آماده است تا به عنوان مشاور و مجری فنی، ایده‌های شما را با بالاترین کیفیت، سرعت و بدون باگ پیاده‌سازی کند.
          </p>
        </div>
      </div>

      {/* 4 Pillars Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-blue-200/80 bg-white p-7 shadow-sm flex flex-col justify-between">
          <div>
            <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Code className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">طراحی و ساخت وب‌سایت حرفه‌ای</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              توسعه وب‌سایت‌های شرکتی، فروشگاهی، پورتفولیو و پلتفرم‌های اختصاصی با استانداردهای مدرن سئو، سرعت بالا و ریسپانسیو کامل.
            </p>
          </div>
          <div className="mt-6 text-xs font-bold text-blue-600">طراحی اختصاصی و بهینه</div>
        </div>

        <div className="rounded-3xl border border-blue-200/80 bg-white p-7 shadow-sm flex flex-col justify-between">
          <div>
            <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-600">
              <Smartphone className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">اپلیکیشن فروش شارژ و اینترنت</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              ساخت پلتفرم کامل فروش شارژ بازی‌ها (یوسی، سی‌پی، گیفت‌کارت) و بسته‌های اینترنتی با اتصال به درگاه بانکی و تحویل خودکار.
            </p>
          </div>
          <div className="mt-6 text-xs font-bold text-cyan-700">اتوماسیون کامل فروشگاه</div>
        </div>

        <div className="rounded-3xl border border-blue-200/80 bg-white p-7 shadow-sm flex flex-col justify-between">
          <div>
            <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Building2 className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">متاورس AbleCity & اکوسیستم‌ها</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              طراحی قلمروها و زمین‌های متاورسی، اقتصاد درون‌برنامه‌ای و لیدربرد لیگ‌فان برای وفادارسازی کاربران و گیمرها.
            </p>
          </div>
          <div className="mt-6 text-xs font-bold text-indigo-600">اقتصاد دیجیتال و متاورس</div>
        </div>

        <div className="rounded-3xl border border-blue-200/80 bg-white p-7 shadow-sm flex flex-col justify-between">
          <div>
            <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-50 text-pink-600">
              <Bot className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">هوش مصنوعی تخصصی کسب‌وکار</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              پیاده‌سازی دستیاران هوشمند سازمانی، چت‌بات‌های پشتیبانی ۲۴ ساعته و ابزارهای تحلیلی مبتنی بر هوش مصنوعی.
            </p>
          </div>
          <div className="mt-6 text-xs font-bold text-pink-600">هوش مصنوعی اختصاصی</div>
        </div>
      </div>

      {/* Consultation & Custom Project Request Form */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-8 sm:p-10 shadow-sm">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-black text-slate-900">درخواست مشاوره، ساخت وب‌سایت و اپلیکیشن اختصاصی</h2>
            <p className="text-sm text-slate-600">
              فرم زیر را تکمیل کنید تا برای طراحی وب‌سایت، اپلیکیشن فروش شارژ یا پروژه هوش مصنوعی با شما تماس بگیریم.
            </p>
          </div>

          {submitted ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-3">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <div className="text-base font-bold text-emerald-900">درخواست شما با موفقیت ثبت شد!</div>
              <p className="text-xs text-emerald-700 max-w-md mx-auto">
                متخصصان فنی ما به‌زودی برای بررسی جزئیات وب‌سایت یا پروژه شما ارتباط برقرار خواهند کرد.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                ثبت درخواست جدید
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">نام و نام خانوادگی / نام کسب‌وکار</label>
                  <input
                    type="text"
                    required
                    value={requestName}
                    onChange={(e) => setRequestName(e.target.value)}
                    placeholder="مثلاً شرکت یا برند شما"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">شماره تماس یا آیدی تلگرام</label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={requestContact}
                    onChange={(e) => setRequestContact(e.target.value)}
                    placeholder="09123456789 یا @username"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs text-slate-900 text-left focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">موضوع پروژه</label>
                <select
                  value={projectType}
                  onChange={(e) => setProjectType(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="WEB_DESIGN">طراحی و ساخت وب‌سایت حرفه‌ای (شرکتی / فروشگاهی)</option>
                  <option value="GAME_TOPUP_APP">ساخت اپلیکیشن فروش شارژ بازی‌ها و خدمات اینترنتی</option>
                  <option value="METAVERSE">ساخت قلمرو و اکوسیستم متاورس (AbleCity)</option>
                  <option value="ENTERPRISE_AI">هوش مصنوعی تخصصی کسب‌وکار و سازمان</option>
                  <option value="AUTOMATION">اتوماسیون کامل فروشگاه دیجیتال (ارتش تک‌نفره)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">شرح جزئیات وب‌سایت یا پروژه</label>
                <textarea
                  rows={4}
                  required
                  value={projectDesc}
                  onChange={(e) => setProjectDesc(e.target.value)}
                  placeholder="توضیح دهید چه نوع وب‌سایت یا اپلیکیشنی مد نظرتان است..."
                  className="w-full rounded-xl border border-slate-300 bg-white p-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-indigo-600 py-3.5 text-sm font-bold text-white shadow-md hover:brightness-110 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>درخواست مشاوره تخصصی و طراحی وب‌سایت</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
