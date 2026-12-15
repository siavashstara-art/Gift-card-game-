import React, { useState } from 'react';
import { Sparkles, ShoppingCart, Zap, CheckCircle2, ShieldCheck, User } from 'lucide-react';
import { PublicProduct } from '../types';

interface StarmakerCoinsViewProps {
  onAddToCart: (product: PublicProduct, quantity: number, starmakerId: string) => void;
  onDirectCheckout: (product: PublicProduct, starmakerId: string) => void;
}

export function StarmakerCoinsView({ onAddToCart, onDirectCheckout }: StarmakerCoinsViewProps) {
  const [starmakerId, setStarmakerId] = useState('');
  const [idError, setIdError] = useState('');

  const starmakerProducts: PublicProduct[] = [
    {
      id: 9001,
      slug: 'starmaker-coins-1k',
      title: 'پکیج ۱,۰۰۰ سکه استارمیکر (سکه کارائوکه)',
      subtitle: 'شارژ مستقیم با آیدی عددی استارمیکر',
      category: 'TOPUP',
      product_type: 'API_TOPUP',
      game_name: 'StarMaker',
      level_info: 'تحویل زیر ۳۰ ثانیه · قیمت منصفانه جامعه',
      price_toman: 420000,
      description: 'ارسال مستقیم ۱,۰۰۰ سکه استارمیکر به آیدی کاربری شما بدون نیاز به پسورد اکانت با نرخ حداقلی جامعه وفاداران.',
      image_url: '/src/assets/images/bright_topup_coral_1796893785313.jpg',
      is_active: 1,
      available_stock: 999,
    },
    {
      id: 9002,
      slug: 'starmaker-coins-5k',
      title: 'پکیج ۵,۰۰۰ سکه استارمیکر (تخفیف ویژه)',
      subtitle: 'شارژ مستقیم با آیدی عددی استارمیکر',
      category: 'TOPUP',
      product_type: 'API_TOPUP',
      game_name: 'StarMaker',
      level_info: 'تحویل فوری · بیشترین میزان صرفه‌جویی',
      price_toman: 1950000,
      description: 'بسته اقتصادی ۵,۰۰۰ سکه رسمی استارمیکر مناسب اجرای اتاق‌های کارائوکه و ارسال هدیه لایو با تخفیف ویژه اعضای توانا تک‌گیم.',
      image_url: '/src/assets/images/bright_topup_coral_1796893785313.jpg',
      is_active: 1,
      available_stock: 999,
    },
    {
      id: 9003,
      slug: 'starmaker-coins-10k',
      title: 'پکیج ۱۰,۰۰۰ سکه استارمیکر (اسطوره لایو)',
      subtitle: 'شارژ مستقیم با آیدی عددی استارمیکر',
      category: 'TOPUP',
      product_type: 'API_TOPUP',
      game_name: 'StarMaker',
      level_info: 'تحویل آنی · بالاترین امتیاز EXP باشگاه',
      price_toman: 3750000,
      description: 'پکیج طلایی ۱۰,۰۰۰ سکه استارمیکر برای کاربران حرفه‌ای و اتاق‌های پرجمعیت با تحویل اتوماتیک و ثبت امتیاز EXP مضاعف.',
      image_url: '/src/assets/images/bright_topup_coral_1796893785313.jpg',
      is_active: 1,
      available_stock: 999,
    },
  ];

  function validateAndAction(product: PublicProduct, mode: 'cart' | 'direct') {
    const cleanId = starmakerId.trim();
    if (!cleanId || cleanId.length < 4) {
      setIdError('لطفاً آیدی عددی یا یوزرنیم دقیق حساب استارمیکر خود را وارد کنید.');
      return;
    }
    setIdError('');
    if (mode === 'cart') {
      onAddToCart(product, 1, `StarMaker ID: ${cleanId}`);
    } else {
      onDirectCheckout(product, `StarMaker ID: ${cleanId}`);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-10 rounded-3xl border border-pink-200/80 bg-gradient-to-l from-pink-50 via-white to-purple-50 p-8 shadow-sm">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-pink-600">
              <Sparkles className="h-4 w-4" />
              <span>فروشگاه اختصاصی جامعه استارمیکر (StarMaker Coins)</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">
              سکه استارمیکر به قیمت منصفانه و حداقلی
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 max-w-2xl">
              با توجه به اینکه بیش از ۱۰,۰۰۰ نفر از کاربران عزیز ما را از دوران اجرای اتاق‌های کارائوکه در استارمیکر می‌شناسند، این بخش اختصاصی جهت تامین سکه با منصفانه‌ترین قیمت ممکن راه‌اندازی شده است. تنها کافی است آیدی استارمیکر خود را وارد کرده و پکیج دلخواه را با تحویل اتوماتیک دریافت کنید.
            </p>
          </div>

          <div className="rounded-2xl border border-pink-200 bg-white p-5 shadow-sm lg:w-80 shrink-0">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 mb-2">
              <User className="h-4 w-4 text-pink-600" />
              <span>آیدی استارمیکر شما (StarMaker ID)</span>
            </div>
            <input
              type="text"
              value={starmakerId}
              onChange={(e) => {
                setStarmakerId(e.target.value);
                if (idError) setIdError('');
              }}
              placeholder="مثال: 619284019 یا @user_id"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-900 focus:border-pink-600 focus:outline-none"
            />
            {idError && <div className="mt-1 text-[11px] text-red-600 font-medium">{idError}</div>}
            <div className="mt-2 text-[11px] text-slate-500">
              * سکه‌ها مستقیماً به این آیدی واریز می‌شوند و نیاز به رمز عبور نیست.
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {starmakerProducts.map((p) => (
          <div
            key={p.id}
            className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-7 shadow-sm transition-all hover:shadow-md"
          >
            <div>
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-pink-50 px-3 py-1 text-xs font-bold text-pink-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{p.level_info}</span>
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">{p.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">{p.description}</p>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs text-slate-500">مبلغ نهایی:</span>
                <span className="text-lg font-black text-slate-900">
                  {p.price_toman.toLocaleString('fa-IR')} <span className="text-xs font-bold text-slate-500">تومان</span>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => validateAndAction(p, 'cart')}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <ShoppingCart className="h-3.5 w-3.5 text-pink-600" />
                  <span>افزودن به سبد</span>
                </button>
                <button
                  type="button"
                  onClick={() => validateAndAction(p, 'direct')}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-pink-600 to-purple-600 py-2.5 text-xs font-bold text-white shadow-md hover:brightness-105 transition-all cursor-pointer"
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>خرید آنی</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-12 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900">ضمانت استرداد و پشتیبانی ۱۰,۰۰۰ کاربر استارمیکر</div>
            <p className="mt-0.5 text-xs text-slate-600">
              تمامی سکه‌های استارمیکر ارسالی دارای ضمانت صحت شماره حساب و تاییدیه رسمی سیستم هستند.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
