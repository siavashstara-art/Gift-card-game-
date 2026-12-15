import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Loader2,
  Lock,
  ShieldAlert,
  X,
} from 'lucide-react';
import { PublicOrder, PublicProduct } from '../types';

interface CheckoutModalProps {
  product: PublicProduct | null;
  initialPayOrderId?: string | null;
  defaultReferralCode?: string | null;
  onClose: () => void;
  onOrderCompleted: () => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  product,
  initialPayOrderId,
  defaultReferralCode,
  onClose,
  onOrderCompleted,
}) => {
  const [step, setStep] = useState<'form' | 'gateway' | 'receipt'>('form');
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [referralCode, setReferralCode] = useState(defaultReferralCode || '');
  const [discountCodeInput, setDiscountCodeInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<{
    code: string;
    discountAmount: number;
  } | null>(null);
  const [discountError, setDiscountError] = useState<string | null>(null);
  const [checkingDiscount, setCheckingDiscount] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [activeOrder, setActiveOrder] = useState<{
    orderId: string;
    productTitle: string;
    productType: 'API_TOPUP' | 'STOCK_ACCOUNT';
    amountPaid: number;
    discountCode?: string | null;
    discountAmount?: number;
    checkoutToken: string;
    deliveredItem?: string | null;
    completedAt?: string | null;
    deliveryMode?: string | null;
  } | null>(null);

  useEffect(() => {
    if (!initialPayOrderId) return;
    setLoading(true);
    setError(null);
    fetch(`/api/orders/${encodeURIComponent(initialPayOrderId)}`)
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok || !d.order) {
          throw new Error(d.error || 'سفارش یافت نشد.');
        }
        const o: PublicOrder = d.order;
        setActiveOrder({
          orderId: o.id,
          productTitle: o.productTitle,
          productType: o.productType,
          amountPaid: o.amountPaid,
          discountCode: o.discountCode,
          discountAmount: o.discountAmount,
          checkoutToken: o.checkoutToken || '',
          deliveredItem: o.deliveredItem,
          completedAt: o.completedAt,
          deliveryMode: o.deliveryMode,
        });
        setStep(o.status === 'COMPLETED' ? 'receipt' : 'gateway');
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'خطا در بازیابی سفارش');
      })
      .finally(() => setLoading(false));
  }, [initialPayOrderId]);

  useEffect(() => {
    if (defaultReferralCode && !referralCode) {
      setReferralCode(defaultReferralCode);
    }
  }, [defaultReferralCode, referralCode]);

  if (!product && !initialPayOrderId) return null;

  async function handleValidateDiscount() {
    const clean = discountCodeInput.trim().toUpperCase();
    if (!clean) {
      setDiscountError('کد تخفیف را وارد کنید.');
      return;
    }
    setDiscountError(null);
    setCheckingDiscount(true);
    try {
      const res = await fetch(`/api/club/vouchers/validate?code=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'کد تخفیف معتبر نیست.');
      }
      setAppliedVoucher({ code: data.code, discountAmount: Number(data.discountAmount || 0) });
      setDiscountCodeInput(data.code);
    } catch (err) {
      setAppliedVoucher(null);
      setDiscountError(err instanceof Error ? err.message : 'خطا در بررسی کد تخفیف');
    } finally {
      setCheckingDiscount(false);
    }
  }

  async function handleCreateOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!product) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          customerName: customerName.trim(),
          customerContact: customerContact.trim(),
          referralCode: referralCode.trim() || undefined,
          discountCode: appliedVoucher?.code || discountCodeInput.trim() || undefined,
          channel: 'WEB',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'ثبت سفارش انجام نشد.');
      }
      setActiveOrder({
        orderId: data.orderId,
        productTitle: data.productTitle,
        productType: data.productType,
        amountPaid: data.amountPaid,
        discountCode: data.discountCode,
        discountAmount: data.discountAmount,
        checkoutToken: data.checkoutToken,
      });
      setStep('gateway');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ارتباط با سرور');
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmGatewayPayment() {
    if (!activeOrder) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/webhook/payment-success', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: activeOrder.orderId,
          amountPaid: activeOrder.amountPaid,
          paymentRef: `ZPL-${Math.floor(10000000 + Math.random() * 89999999)}`,
          checkoutToken: activeOrder.checkoutToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'تایید پرداخت با خطا مواجه شد.');
      }

      setActiveOrder((prev) =>
        prev
          ? {
              ...prev,
              deliveredItem: data.deliveredItem,
              completedAt: data.completedAt,
              deliveryMode: data.deliveryMode,
            }
          : null
      );
      setStep('receipt');
      onOrderCompleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در پردازش تحویل خودکار');
    } finally {
      setLoading(false);
    }
  }

  function handleCopyDelivery() {
    if (!activeOrder?.deliveredItem) return;
    navigator.clipboard.writeText(activeOrder.deliveredItem);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">
            {step === 'form' && 'ثبت سفارش و ورود به درگاه آنی'}
            {step === 'gateway' && 'درگاه پرداخت آنلاین (تایید خودکار Webhook)'}
            {step === 'receipt' && 'تحویل آنی سفارش تکمیل شد'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {step === 'form' && product && (
            <form onSubmit={handleCreateOrder} className="space-y-4">
              <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                <div className="text-xs font-medium text-blue-700">
                  {product.game_name} ·{' '}
                  {product.product_type === 'API_TOPUP'
                    ? 'ارسال کد از API تامین‌کننده'
                    : 'تحویل اکانت از انبار قفل‌شونده'}
                </div>
                <div className="mt-1 text-sm font-bold text-slate-900">{product.title}</div>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-base font-extrabold text-[#E84A27] tabular-nums">
                  <span>
                    {Math.max(
                      0,
                      product.price_toman - (appliedVoucher?.discountAmount || 0)
                    ).toLocaleString('fa-IR')}{' '}
                    تومان
                  </span>
                  {appliedVoucher && (
                    <span className="text-xs font-semibold text-emerald-700">
                      (با اعمال {appliedVoucher.discountAmount.toLocaleString('fa-IR')} تومان تخفیف {appliedVoucher.code})
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  نام و نام خانوادگی
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="مثلاً علی رضایی"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  شماره موبایل یا آیدی تلگرام جهت ثبت در رسید
                </label>
                <input
                  type="text"
                  required
                  value={customerContact}
                  onChange={(e) => setCustomerContact(e.target.value)}
                  placeholder="مثلاً 09123456789 یا @ali_gamer"
                  dir="ltr"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 text-left placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    کد معرف دوست (اختیاری)
                  </label>
                  <input
                    type="text"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value)}
                    placeholder="TKG-AMIR91"
                    dir="ltr"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-mono-tabular text-xs text-slate-900 text-left placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    کد تخفیف ۱۰۰ هزاری (اختیاری)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={discountCodeInput}
                      onChange={(e) => {
                        setDiscountCodeInput(e.target.value);
                        if (appliedVoucher && e.target.value.trim().toUpperCase() !== appliedVoucher.code) {
                          setAppliedVoucher(null);
                        }
                      }}
                      placeholder="OFF100K-XXXXXX"
                      dir="ltr"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-mono-tabular text-xs text-slate-900 text-left placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={checkingDiscount}
                      onClick={handleValidateDiscount}
                      className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs font-bold text-blue-700 hover:bg-blue-100 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {checkingDiscount ? '...' : 'اعمال'}
                    </button>
                  </div>
                  {discountError && (
                    <div className="mt-1 text-[11px] text-rose-600">{discountError}</div>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
                همراه گرامی، لطفاً پیش از انتقال به درگاه بانکی، VPN خود را خاموش فرمایید تا پرداخت بدون مغایرت انجام شود.
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#FF5A36] to-[#FF7849] px-4 py-3 text-sm font-bold text-white shadow-[0_8px_20px_-4px_rgba(255,90,54,0.45)] hover:brightness-105 disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
                <span>ادامه و انتقال به درگاه پرداخت</span>
              </button>
            </form>
          )}

          {step === 'gateway' && activeOrder && (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">شماره سفارش</span>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {activeOrder.orderId}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">محصول</span>
                  <span className="font-medium text-slate-900">{activeOrder.productTitle}</span>
                </div>
                {Boolean(activeOrder.discountAmount && activeOrder.discountAmount > 0) && (
                  <div className="flex items-center justify-between text-emerald-700">
                    <span>تخفیف اعمال‌شده ({activeOrder.discountCode})</span>
                    <span className="font-bold tabular-nums">
                      -{activeOrder.discountAmount?.toLocaleString('fa-IR')} تومان
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-slate-200 pt-2.5">
                  <span className="text-slate-500">مبلغ قابل پرداخت</span>
                  <span className="text-base font-extrabold text-blue-600 tabular-nums">
                    {activeOrder.amountPaid.toLocaleString('fa-IR')} تومان
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs leading-relaxed text-emerald-900 flex items-start gap-2.5">
                <Lock className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  با تایید پرداخت، وب‌هوک درگاه بلافاصله کد شارژ را از تامین‌کننده دریافت یا یک اکانت آماده را از انبار قفل کرده و در لحظه به شما تحویل می‌دهد.
                </span>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleConfirmGatewayPayment}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-[0_8px_20px_-4px_rgba(5,150,105,0.4)] hover:bg-emerald-500 disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                <span>پرداخت موفق و دریافت آنی محصول</span>
              </button>
            </div>
          )}

          {step === 'receipt' && activeOrder && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-emerald-900">
                    سفارش {activeOrder.orderId} با موفقیت تحویل شد
                  </div>
                  <div className="mt-0.5 text-xs text-emerald-700 font-mono-tabular">
                    زمان تحویل ثبت‌شده: {activeOrder.completedAt || 'هم‌اکنون'}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="mb-2 flex items-center justify-between text-xs text-slate-600">
                  <span className="font-semibold">اطلاعات تحویلی شما (محرمانه)</span>
                  <button
                    type="button"
                    onClick={handleCopyDelivery}
                    className="inline-flex items-center gap-1.5 font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'کپی شد' : 'کپی'}</span>
                  </button>
                </div>
                <pre
                  dir="ltr"
                  className="overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-white p-3 font-mono-tabular text-xs leading-relaxed text-slate-900 border border-slate-200"
                >
                  {activeOrder.deliveredItem}
                </pre>
              </div>

              {activeOrder.productType === 'STOCK_ACCOUNT' && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    نکته امنیتی مهم: لطفاً بلافاصله پس از ورود، رمز عبور و ایمیل بازیابی اکانت را تغییر دهید. لاگ دقیق زمان تحویل جهت پیگیری در سیستم ثبت شده است.
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-200 cursor-pointer"
              >
                بستن و بازگشت به فروشگاه
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
