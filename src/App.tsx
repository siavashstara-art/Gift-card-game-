import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bot,
  Cpu,
  HeartHandshake,
  KeyRound,
  Loader2,
  PlayCircle,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
  ShoppingCart,
  Globe,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AdminDashboard } from './components/AdminDashboard';
import { CheckoutModal } from './components/CheckoutModal';
import { CommunityBlogView } from './components/CommunityBlogView';
import { HelpCenterView } from './components/HelpCenterView';
import { LoyaltyClubView } from './components/LoyaltyClubView';
import { OrderTrackerModal } from './components/OrderTrackerModal';
import { ProductCard } from './components/ProductCard';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { SupportDrawer } from './components/SupportDrawer';
import { CartDrawer, CartItem } from './components/CartDrawer';
import { StarmakerCoinsView } from './components/StarmakerCoinsView';
import { CryptoServicesView } from './components/CryptoServicesView';
import { MetaverseAIStudioView } from './components/MetaverseAIStudioView';
import { PublicProduct } from './types';
import { t, Lang } from './i18n';

type ViewMode = 'storefront' | 'help' | 'club' | 'blog' | 'starmaker' | 'crypto' | 'studio' | 'admin';
type CatalogFilter = 'ALL' | 'API_TOPUP' | 'STOCK_ACCOUNT';

export default function App() {
  const [lang, setLang] = useState<Lang>('FA');
  const tr = t[lang];

  const [view, setView] = useState<ViewMode>('storefront');
  const [adminInitialTab, setAdminInitialTab] = useState<
    'overview' | 'inventory' | 'automation' | 'release' | 'alerts' | 'ubuntu'
  >('overview');

  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [filter, setFilter] = useState<CatalogFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedProduct, setSelectedProduct] = useState<PublicProduct | null>(null);
  const [payOrderId, setPayOrderId] = useState<string | null>(null);
  const [capturedRefCode, setCapturedRefCode] = useState<string | null>(null);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  // Cart State
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  const loadCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/products');
      const data = await res.json();
      setProducts(data.products || []);
    } catch {
      setProducts([]);
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
    const params = new URLSearchParams(window.location.search);
    const payParam = params.get('pay');
    if (payParam) {
      setPayOrderId(payParam.trim().toUpperCase());
    }
    const refParam = params.get('ref');
    if (refParam) {
      const cleanRef = refParam.trim().toUpperCase();
      sessionStorage.setItem('takgame_ref_code', cleanRef);
      setCapturedRefCode(cleanRef);
    } else {
      const storedRef = sessionStorage.getItem('takgame_ref_code');
      if (storedRef) setCapturedRefCode(storedRef);
    }
  }, [loadCatalog]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (filter !== 'ALL' && p.product_type !== filter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.game_name.toLowerCase().includes(q) ||
        p.level_info.toLowerCase().includes(q)
      );
    });
  }, [products, filter, searchQuery]);

  function openAdmin(
    tab: 'overview' | 'inventory' | 'automation' | 'release' | 'alerts' | 'ubuntu'
  ) {
    setAdminInitialTab(tab);
    setView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function navigateTo(nextView: ViewMode) {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleAddToCart(product: PublicProduct, quantity = 1, customPayload?: string) {
    setCartItems((prev) => {
      const existingIdx = prev.findIndex((i) => i.product.id === product.id);
      if (existingIdx >= 0) {
        const copy = [...prev];
        copy[existingIdx] = {
          ...copy[existingIdx],
          quantity: copy[existingIdx].quantity + quantity,
          customPayload: customPayload || copy[existingIdx].customPayload,
        };
        return copy;
      }
      return [...prev, { product, quantity, customPayload }];
    });
    setCartOpen(true);
  }

  function handleUpdateCartQuantity(productId: number, qty: number) {
    if (qty <= 0) {
      handleRemoveCartItem(productId);
      return;
    }
    setCartItems((prev) =>
      prev.map((item) => (item.product.id === productId ? { ...item, quantity: qty } : item))
    );
  }

  function handleRemoveCartItem(productId: number) {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
  }

  function handleClearCart() {
    setCartItems([]);
  }

  function handleDirectCheckout(product: PublicProduct, customPayload?: string) {
    // If custom payload provided, we can attach info in checkout modal or select product
    setSelectedProduct(product);
    setPayOrderId(null);
  }

  async function handleCheckoutCart(discountCode: string) {
    if (cartItems.length === 0) return;
    // For primary item in cart or batch checkout, let's open checkout modal for the first item with discount
    const primary = cartItems[0];
    if (primary) {
      setSelectedProduct(primary.product);
      setCartOpen(false);
    }
  }

  const totalCartCount = cartItems.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col sunlit-canvas text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 py-4">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('storefront')}
            className="bg-gradient-to-l from-blue-600 via-indigo-600 to-[#FF5A36] bg-clip-text text-2xl font-black tracking-tight text-transparent whitespace-nowrap shrink-0 cursor-pointer"
          >
            توانا تک‌گیم
          </button>

          {/* Zone 2: Navigation links */}
          <nav className="hidden xl:flex items-center gap-5 text-sm font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => navigateTo('storefront')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'storefront' ? 'text-blue-600' : 'hover:text-blue-600'
              }`}
            >
              فروشگاه
            </button>
            <button
              type="button"
              onClick={() => navigateTo('starmaker')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'starmaker' ? 'text-pink-600 font-bold' : 'hover:text-pink-600'
              }`}
            >
              سکه استارمیکر
            </button>
            <button
              type="button"
              onClick={() => navigateTo('crypto')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'crypto' ? 'text-cyan-600 font-bold' : 'hover:text-cyan-600'
              }`}
            >
              خدمات ارزی و کریپتو
            </button>
            <button
              type="button"
              onClick={() => navigateTo('club')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'club' ? 'text-blue-600' : 'hover:text-blue-600'
              }`}
            >
              لیگ‌فان و EXP
            </button>
            <button
              type="button"
              onClick={() => navigateTo('blog')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'blog' ? 'text-blue-600' : 'hover:text-blue-600'
              }`}
            >
              وبلاگ تجربیات
            </button>
            <button
              type="button"
              onClick={() => navigateTo('studio')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'studio' ? 'text-indigo-600 font-bold' : 'hover:text-indigo-600'
              }`}
            >
              استودیوی متاورس و هوش مصنوعی
            </button>
            <button
              type="button"
              onClick={() => navigateTo('help')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'help' ? 'text-blue-600' : 'hover:text-blue-600'
              }`}
            >
              راهنمای خرید
            </button>
            <button
              type="button"
              onClick={() => setTrackerOpen(true)}
              className="hover:text-blue-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              پیگیری سفارش
            </button>
          </nav>

          {/* Zone 3: Actions (Cart & Admin) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setLang(lang === 'FA' ? 'EN' : 'FA')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {lang === 'FA' ? 'English (EN)' : 'فارسی (FA)'}
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative rounded-xl border border-slate-200 bg-white p-2.5 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              title="سبد خرید"
            >
              <ShoppingCart className="h-5 w-5" />
              {totalCartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white shadow">
                  {totalCartCount}
                </span>
              )}
            </button>

            {view !== 'admin' ? (
              <button
                type="button"
                onClick={() => openAdmin('overview')}
                className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-[0_6px_16px_-4px_rgba(37,99,235,0.4)] hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                پنل مدیریت
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigateTo('storefront')}
                className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                بازگشت به فروشگاه
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {view === 'admin' ? (
          <AdminDashboard initialTab={adminInitialTab} onCatalogChanged={loadCatalog} />
        ) : view === 'help' ? (
          <HelpCenterView
            onOpenTracker={() => setTrackerOpen(true)}
            onOpenSupport={() => setSupportOpen(true)}
          />
        ) : view === 'club' ? (
          <LoyaltyClubView initialReferralCode={capturedRefCode} />
        ) : view === 'blog' ? (
          <CommunityBlogView />
        ) : view === 'starmaker' ? (
          <StarmakerCoinsView
            onAddToCart={handleAddToCart}
            onDirectCheckout={(p, payload) => handleDirectCheckout(p, payload)}
          />
        ) : view === 'crypto' ? (
          <CryptoServicesView
            onAddToCart={handleAddToCart}
            onDirectCheckout={(p, payload) => handleDirectCheckout(p, payload)}
          />
        ) : view === 'studio' ? (
          <MetaverseAIStudioView />
        ) : (
          <>
            {/* Radiant Hero Section (2-column balanced split) */}
            <section className="mx-auto max-w-7xl px-6 pt-10 pb-8">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col justify-center rounded-3xl border border-slate-200/80 bg-white/95 p-8 lg:col-span-6 lg:p-11 shadow-[0_24px_60px_-20px_rgba(37,99,235,0.14)]"
                >
                  <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-bold text-blue-700">
                    <HeartHandshake className="h-4 w-4 text-[#FF5A36] shrink-0" />
                    <span>اکوسیستم آفرینا</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-[#E84A27]">شهر نیومتاورسی جدید جهان AbleCity</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-slate-800">برنامه توانا تک‌گیم</span>
                  </div>
                  <h1 className="text-3xl font-black leading-[1.35] text-slate-900 sm:text-4xl lg:text-[2.65rem] text-balance">
                    خرید امن گیفت‌کارت، اکانت و سکه استارمیکر با{' '}
                    <span className="bg-gradient-to-l from-[#FF5A36] to-blue-600 bg-clip-text text-transparent">
                      تحویل لحظه‌ای و شفاف
                    </span>
                  </h1>
                  <p className="mt-4 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">
                    خوش آمدید همراه گرامی؛ حضور شما باعث افتخار و پایداری ماست. علاوه بر گیفت‌کارت‌های رایج، اکنون بخش‌های اختصاصی «سکه استارمیکر» (ویژه خانواده ۱۰ هزار نفری کارائوکه) و «خدمات ارزی و کریپتو» فعال شده است.
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-3.5">
                    <a
                      href="#catalog"
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-[#FF5A36] to-[#FF7849] px-6 py-3.5 text-sm font-bold text-white shadow-[0_12px_26px_-6px_rgba(255,90,54,0.48)] hover:brightness-105 transition-all whitespace-nowrap shrink-0"
                    >
                      <Zap className="h-4 w-4" />
                      <span>مشاهده محصولات آنی</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => navigateTo('starmaker')}
                      className="inline-flex items-center gap-2 rounded-xl border border-pink-200 bg-pink-50 px-5 py-3.5 text-sm font-bold text-pink-700 hover:bg-pink-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Sparkles className="h-4 w-4 text-pink-600" />
                      <span>فروشگاه سکه استارمیکر</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('crypto')}
                      className="inline-flex items-center gap-2 rounded-xl border border-cyan-200 bg-cyan-50 px-5 py-3.5 text-sm font-bold text-cyan-800 hover:bg-cyan-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Globe className="h-4 w-4 text-cyan-600" />
                      <span>خدمات ارزی و کریپتو</span>
                    </button>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="relative min-h-[280px] overflow-hidden rounded-3xl border border-slate-200/80 bg-white lg:col-span-6 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.14)]"
                >
                  <img
                    src="/src/assets/images/bright_hero_gaming_1796893783805.jpg"
                    alt="میز گیمینگ مدرن و پرانرژی توانا تک‌گیم — اکوسیستم آفرینا"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover lg:h-full"
                  />
                </motion.div>
              </div>

              {/* 4-column Feature Strip below hero */}
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-5 shadow-sm">
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-pink-50 text-pink-600">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div className="text-sm font-bold text-slate-900">سکه منصفانه استارمیکر</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    شارژ مستقیم سکه با آیدی کارائوکه برای بیش از ۱۰,۰۰۰ کاربر آشنا.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-5 shadow-sm">
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div className="text-sm font-bold text-slate-900">سیم‌کارت eSIM و کریپتو</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    ارائه خدمات بین‌المللی اینترنت و تلگرام پریمیوم با پرداخت آسان.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-5 shadow-sm">
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <div className="text-sm font-bold text-slate-900">انبار قفل‌شونده اکانت</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    برداشت اتمیک از SQLite با قفل خودکار اکانت فروخته‌شده.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-5 shadow-sm">
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <Star className="h-5 w-5" />
                  </div>
                  <div className="text-sm font-bold text-slate-900">لیگ‌فان و شهر متاورس</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    زمین شهر توانا (AbleCity) و کرسی هیئت امنا برای صدر جدول.
                  </p>
                </div>
              </div>
            </section>

            {/* Product Catalog */}
            <section id="catalog" className="mx-auto max-w-7xl px-6 py-10">
              <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-2xl font-black text-slate-900">کاتالوگ محصولات دیجیتال</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    گیفت‌کارت‌ها، شارژ مستقیم و اکانت‌های آماده با تحویل لحظه‌ای
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
                    {(
                      [
                        ['ALL', 'همه محصولات'],
                        ['API_TOPUP', 'گیفت‌کارت و شارژ آنی'],
                        ['STOCK_ACCOUNT', 'اکانت آماده بازی'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setFilter(key)}
                        className={`rounded-lg px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          filter === key
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="جستجوی بازی یا محصول..."
                      className="w-56 rounded-xl border border-slate-200 bg-white pr-9 pl-3 py-2.5 text-xs text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {loadingProducts ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 shadow-sm">
                  محصولی مطابق فیلتر انتخابی یافت نشد.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredProducts.map((product) => (
                    <div key={product.id} className="relative flex flex-col">
                      <ProductCard
                        product={product}
                        onSelect={(p) => {
                          setPayOrderId(null);
                          setSelectedProduct(p);
                        }}
                      />
                      <div className="mt-2 px-1">
                        <button
                          type="button"
                          onClick={() => handleAddToCart(product, 1)}
                          className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
                        >
                          <ShoppingCart className="h-3.5 w-3.5 text-blue-600" />
                          <span>افزودن به سبد خرید</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Floating AI Support & Cart Buttons */}
      <div className="fixed bottom-5 left-5 z-40 flex items-center gap-3">
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="relative inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-bold text-white shadow-[0_12px_28px_-6px_rgba(15,23,42,0.4)] hover:bg-slate-800 transition-all cursor-pointer"
        >
          <ShoppingCart className="h-4 w-4" />
          <span>سبد خرید</span>
          {totalCartCount > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
              {totalCartCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setSupportOpen(true)}
          className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-l from-blue-600 to-indigo-600 px-4 py-3 text-xs font-bold text-white shadow-[0_12px_28px_-6px_rgba(37,99,235,0.5)] hover:brightness-110 transition-all cursor-pointer"
        >
          <Bot className="h-4 w-4" />
          <span>پشتیبانی هوشمند ۲۴ ساعته</span>
        </button>
      </div>

      {/* Footer & Social Links */}
      <footer className="border-t border-slate-200/80 bg-white/90">
        <div className="mx-auto max-w-7xl px-6 py-8 space-y-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-slate-100 pb-6">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              <span>اکوسیستم آفرینا · شهر نیومتاورسی جدید جهان AbleCity · برنامه توانا تک‌گیم</span>
            </div>
            {/* Social Links Bar */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold text-slate-500">ما را در شبکه‌های اجتماعی دنبال کنید:</span>
              <a
                href="https://t.me/takgame_official"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100 transition-colors"
              >
                <span>تلگرام</span>
              </a>
              <a
                href="https://wa.me/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition-colors"
              >
                <span>واتساپ</span>
              </a>
              <a
                href="https://youtube.com/@takgame"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-colors"
              >
                <span>یوتیوب</span>
              </a>
              <a
                href="https://aparat.com/takgame"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-50 px-3 py-1.5 text-xs font-bold text-[#FF5A36] hover:bg-orange-100 transition-colors"
              >
                <span>آپارات</span>
              </a>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-4 text-xs text-slate-500 sm:flex-row">
            <div>© کلیه حقوق محفوظ و متعلق به برنامه توانا تک‌گیم (AbleCity) است.</div>
            <div className="flex items-center gap-6 font-medium flex-wrap">
              <button
                type="button"
                onClick={() => navigateTo('starmaker')}
                className="hover:text-pink-600 cursor-pointer text-pink-700 font-bold"
              >
                سکه استارمیکر
              </button>
              <button
                type="button"
                onClick={() => navigateTo('crypto')}
                className="hover:text-cyan-600 cursor-pointer text-cyan-800 font-bold"
              >
                خدمات ارزی و کریپتو
              </button>
              <button
                type="button"
                onClick={() => navigateTo('help')}
                className="hover:text-blue-600 cursor-pointer"
              >
                راهنمای خرید و رفع خطا
              </button>
              <button
                type="button"
                onClick={() => navigateTo('club')}
                className="hover:text-blue-600 cursor-pointer"
              >
                لیگ‌فان و امتیاز EXP
              </button>
              <button
                type="button"
                onClick={() => navigateTo('blog')}
                className="hover:text-blue-600 cursor-pointer"
              >
                وبلاگ تجربیات گیمرها
              </button>
              <button
                type="button"
                onClick={() => openAdmin('ubuntu')}
                className="hover:text-blue-600 cursor-pointer"
              >
                مستندات نصب سرور
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <CheckoutModal
        product={selectedProduct}
        initialPayOrderId={payOrderId}
        defaultReferralCode={capturedRefCode}
        onClose={() => {
          setSelectedProduct(null);
          setPayOrderId(null);
          if (window.location.search.includes('pay=')) {
            window.history.replaceState({}, '', '/');
          }
        }}
        onOrderCompleted={loadCatalog}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        onCheckoutCart={handleCheckoutCart}
      />

      <OrderTrackerModal
        open={trackerOpen}
        onClose={() => setTrackerOpen(false)}
        onResumePayment={(id) => setPayOrderId(id)}
      />

      <SupportDrawer open={supportOpen} onClose={() => setSupportOpen(false)} />
      <OfflineIndicator />
    </div>
  );
}
