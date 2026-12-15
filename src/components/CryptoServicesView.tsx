import React, { useState } from 'react';
import { Cpu, ShoppingCart, Zap, CheckCircle2, ShieldCheck, Globe, Key } from 'lucide-react';
import { PublicProduct } from '../types';

interface CryptoServicesViewProps {
  onAddToCart: (product: PublicProduct, quantity: number, destinationInfo: string) => void;
  onDirectCheckout: (product: PublicProduct, destinationInfo: string) => void;
}

export function CryptoServicesView({ onAddToCart, onDirectCheckout }: CryptoServicesViewProps) {
  const [destinationContact, setDestinationContact] = useState('');
  const [inputError, setInputError] = useState('');

  const cryptoProducts: PublicProduct[] = [
    {
      id: 9101,
      slug: 'crypto-esim-10gb-global',
      title: 'سیم‌کارت بین‌المللی eSIM دیتا ۱۰ گیگابایت (جهانی)',
      subtitle: 'فعال‌سازی آنی روی ایمیل · پشتیبانی 5G',
      category: 'TOPUP',
      product_type: 'API_TOPUP',
      game_name: 'Digital Services',
      level_info: 'تحویل QR Code آنی · پرداخت با کریپتو/تومان',
      price_toman: 980000,
      description: 'کد QR سیم‌کارت الکترونیکی eSIM با حجم ۱۰ گیگابایت اینترنت بین‌المللی بدون محدودیت فیلترینگ، قابل استفاده در تمامی گوشی‌های سازگار.',
      image_url: '/src/assets/images/bright_topup_coral_1796893785313.jpg',
      is_active: 1,
      available_stock: 999,
    },
    {
      id: 9102,
      slug: 'crypto-telegram-premium-1y',
      title: 'اشتراک یک‌ساله تلگرام پریمیوم + ۵۰۰ استار هدیه',
      subtitle: 'ارسال مستقیم با آیدی یا شماره اکانت',
      category: 'TOPUP',
      product_type: 'API_TOPUP',
      game_name: 'Telegram',
      level_info: 'تحویل خودکار · بدون نیاز به رمز ورود',
      price_toman: 2450000,
      description: 'فعال‌سازی رسمی اشتراک 1-Year Telegram Premium به همراه ۵۰۰ ستاره هدیه برای کانال و ربات‌ها، قابل پرداخت با رمزارز یا درگاه بانکی.',
      image_url: '/src/assets/images/bright_giftcard_cobalt_1796893784087.jpg',
      is_active: 1,
      available_stock: 999,
    },
    {
      id: 9103,
      slug: 'crypto-ai-api-topup-50usd',
      title: 'شارژ اعتبار ۵۰ دلاری API هوش مصنوعی (OpenAI / Claude)',
      subtitle: 'تحویل کلید اختصاصی یا شارژ مستقیم اکانت',
      category: 'GIFTCARD',
      product_type: 'API_TOPUP',
      game_name: 'AI & Developer',
      level_info: 'تحویل فوری · مناسب برنامه‌نویسان و ارتش تک‌نفره',
      price_toman: 3650000,
      description: 'شارژ اعتبار ۵۰ دلاری اکانت‌های توسعه‌دهندگان هوش مصنوعی (OpenAI ChatGPT, Anthropic Claude, Midjourney) با پرداخت رمزارز یا ریال.',
      image_url: '/src/assets/images/bright_account_emerald_1796893785740.jpg',
      is_active: 1,
      available_stock: 999,
    },
  ];

  function validateAndAction(product: PublicProduct, mode: 'cart' | 'direct') {
    const cleanContact = destinationContact.trim();
    if (!cleanContact || cleanContact.length < 3) {
      setInputError('لطفاً ایمیل، آیدی تلگرام یا کیف پول جهت دریافت سرویس را وارد کنید.');
      return;
    }
    setInputError('');
    if (mode === 'cart') {
      onAddToCart(product, 1, `Target: ${cleanContact}`);
    } else {
      onDirectCheckout(product, `Target: ${cleanContact}`);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-10 rounded-3xl border border-cyan-200/80 bg-gradient-to-l from-cyan-50 via-white to-blue-50 p-8 shadow-sm">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-cyan-700">
              <Globe className="h-4 w-4" />
              <span>خدمات ارزی، eSIM و رمزارز برای کاربران ایرانی</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">
              سرویس‌های دیجیتال بین‌المللی با پرداخت ساده
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 max-w-2xl">
              بسیاری از همراهان ما به خدمات بین‌المللی نظیر سیم‌کارت eSIM دیتا، تلگرام پریمیوم، و شارژ حساب‌های API هوش مصنوعی نیاز دارند. این بخش به‌طور ویژه جهت تسهیل دسترسی به این خدمات با پشتیبانی از پرداخت ریالی و رمزارز راه‌اندازی شده است.
            </p>
          </div>

          <div className="rounded-2xl border border-cyan-200 bg-white p-5 shadow-sm lg:w-80 shrink-0">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 mb-2">
              <Key className="h-4 w-4 text-cyan-600" />
              <span>ایمیل یا آیدی دریافت سرویس</span>
            </div>
            <input
              type="text"
              value={destinationContact}
              onChange={(e) => {
                setDestinationContact(e.target.value);
                if (inputError) setInputError('');
              }}
              placeholder="مثال: user@gmail.com یا @telegram_id"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-900 focus:border-cyan-600 focus:outline-none"
            />
            {inputError && <div className="mt-1 text-[11px] text-red-600 font-medium">{inputError}</div>}
            <div className="mt-2 text-[11px] text-slate-500">
              * جزئیات تحویل یا QR Code به این آدرس ارسال می‌شود.
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {cryptoProducts.map((p) => (
          <div
            key={p.id}
            className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-7 shadow-sm transition-all hover:shadow-md"
          >
            <div>
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-cyan-50 px-3 py-1 text-xs font-bold text-cyan-800">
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
                  <ShoppingCart className="h-3.5 w-3.5 text-cyan-600" />
                  <span>افزودن به سبد</span>
                </button>
                <button
                  type="button"
                  onClick={() => validateAndAction(p, 'direct')}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-cyan-600 to-blue-600 py-2.5 text-xs font-bold text-white shadow-md hover:brightness-105 transition-all cursor-pointer"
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
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900">پشتیبانی پرداخت تتر (USDT) و رمزارز</div>
            <p className="mt-0.5 text-xs text-slate-600">
              جهت پرداخت با رمزارز یا بیت‌کوین/تتر می‌توانید پس از ثبت سفارش، فاکتور ارزی را از طریق پشتیبانی آنلاین دریافت کنید.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
