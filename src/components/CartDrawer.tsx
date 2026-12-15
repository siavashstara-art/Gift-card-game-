import React, { useState } from 'react';
import { X, Trash2, ShoppingCart, ArrowLeft, CheckCircle2, Tag, ShieldCheck } from 'lucide-react';
import { PublicProduct } from '../types';

export interface CartItem {
  product: PublicProduct;
  quantity: number;
  customPayload?: string; // e.g. Starmaker ID or crypto email/wallet
}

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (productId: number, qty: number) => void;
  onRemoveItem: (productId: number) => void;
  onClearCart: () => void;
  onCheckoutCart: (discountCode: string, appliedDiscountAmount: number) => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onCheckoutCart,
}: CartDrawerProps) {
  const [discountInput, setDiscountInput] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState<{ code: string; amount: number } | null>(null);
  const [validatingVoucher, setValidatingVoucher] = useState(false);
  const [voucherError, setVoucherError] = useState('');

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.product.price_toman * item.quantity, 0);
  const discountAmount = appliedDiscount ? appliedDiscount.amount : 0;
  const finalTotal = Math.max(0, subtotal - discountAmount);

  async function handleValidateVoucher() {
    const code = discountInput.trim().toUpperCase();
    if (!code) return;
    setValidatingVoucher(true);
    setVoucherError('');
    try {
      const res = await fetch(`/api/club/vouchers/validate?code=${encodeURIComponent(code)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'کد تخفیف معتبر نیست.');
      }
      setAppliedDiscount({ code: data.code, amount: data.amount_toman });
      setDiscountInput('');
    } catch (err) {
      setVoucherError(err instanceof Error ? err.message : 'خطا در بررسی کد تخفیف');
    } finally {
      setValidatingVoucher(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/50 backdrop-blur-sm transition-opacity">
      <div className="absolute inset-y-0 left-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
            <div className="flex items-center gap-2 font-black text-slate-900 text-lg">
              <ShoppingCart className="h-5 w-5 text-blue-600" />
              <span>سبد خرید توانا تک‌گیم</span>
              <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-700 font-bold">
                {items.reduce((s, i) => s + i.quantity, 0)}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Items List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {items.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-16 text-slate-500">
                <ShoppingCart className="h-14 w-14 text-slate-300 mb-4" />
                <div className="text-base font-bold text-slate-800">سبد خرید شما خالی است</div>
                <p className="mt-1 text-xs text-slate-500 max-w-xs">
                  محصولات دیجیتال، گیفت‌کارت‌ها، سکه‌های استارمیکر یا خدمات ارزی و کریپتو را به سبد خرید اضافه کنید.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-xs text-slate-500 pb-2 border-b border-slate-100">
                  <span>اقلام انتخابی</span>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="text-red-600 hover:underline cursor-pointer font-medium"
                  >
                    خالی کردن سبد
                  </button>
                </div>

                {items.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm"
                  >
                    <img
                      src={item.product.image_url}
                      alt={item.product.title}
                      className="h-14 w-14 rounded-xl object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{item.product.title}</div>
                      <div className="text-[11px] text-blue-600 font-medium mt-0.5">
                        {item.product.price_toman.toLocaleString('fa-IR')} تومان
                      </div>
                      {item.customPayload && (
                        <div className="text-[10px] text-slate-500 truncate mt-0.5 bg-slate-50 px-1.5 py-0.5 rounded">
                          آیدی/مقصد: {item.customPayload}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.product.id)}
                        className="text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <div className="flex items-center gap-1 border border-slate-200 rounded-lg overflow-hidden bg-slate-50 text-xs">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.product.id, item.quantity - 1)}
                          className="px-2 py-0.5 hover:bg-slate-200 font-bold text-slate-700 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="px-1.5 font-bold text-slate-900">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.product.id, item.quantity + 1)}
                          className="px-2 py-0.5 hover:bg-slate-200 font-bold text-slate-700 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Discount Voucher Section */}
                <div className="rounded-2xl border border-dashed border-blue-200 bg-blue-50/50 p-4 mt-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-800 mb-2">
                    <Tag className="h-4 w-4" />
                    <span>کد تخفیف یا پاداش باشگاه لیگ‌فان</span>
                  </div>
                  {appliedDiscount ? (
                    <div className="flex items-center justify-between rounded-xl bg-white border border-emerald-200 p-2.5 text-xs">
                      <div className="flex items-center gap-1.5 text-emerald-700 font-bold">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>کد {appliedDiscount.code} ({appliedDiscount.amount.toLocaleString('fa-IR')} تومان تخفیف)</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAppliedDiscount(null)}
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        حذف
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={discountInput}
                        onChange={(e) => setDiscountInput(e.target.value)}
                        placeholder="مثال: OFF-ABC1234"
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none uppercase font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleValidateVoucher}
                        disabled={validatingVoucher || !discountInput.trim()}
                        className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                      >
                        اعمال
                      </button>
                    </div>
                  )}
                  {voucherError && <div className="mt-1.5 text-[11px] text-red-600 font-medium">{voucherError}</div>}
                </div>
              </>
            )}
          </div>

          {/* Footer Summary & Checkout */}
          {items.length > 0 && (
            <div className="border-t border-slate-200 bg-slate-50 p-6 space-y-3">
              <div className="space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>جمع اقلام:</span>
                  <span className="font-bold text-slate-900">{subtotal.toLocaleString('fa-IR')} تومان</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>تخفیف اعمال‌شده:</span>
                    <span>-{discountAmount.toLocaleString('fa-IR')} تومان</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-black text-slate-900 pt-2 border-t border-slate-200">
                  <span>مبلغ قابل پرداخت نهایی:</span>
                  <span className="text-blue-600 text-base">{finalTotal.toLocaleString('fa-IR')} تومان</span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>تحویل خودکار آنی پس از تایید پرداخت درگاه بانکی شاپرک</span>
              </div>

              <button
                type="button"
                onClick={() => onCheckoutCart(appliedDiscount?.code || '', discountAmount)}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-indigo-600 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/25 hover:brightness-105 transition-all cursor-pointer"
              >
                <span>تکمیل خرید و ورود به درگاه</span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
