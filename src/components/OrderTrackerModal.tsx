import React, { useState } from 'react';
import { Check, Copy, Loader2, Search, X } from 'lucide-react';
import { PublicOrder } from '../types';

interface OrderTrackerModalProps {
  open: boolean;
  onClose: () => void;
  onResumePayment: (orderId: string) => void;
}

const STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: 'در انتظار پرداخت درگاه',
  PAID_PROCESSING: 'در حال پردازش خودکار',
  COMPLETED: 'تکمیل و تحویل داده‌شده',
  FAILED: 'خطا در تحویل (ارجاع به ادمین)',
  NEEDS_REVIEW: 'نیازمند بررسی ادمین',
};

export const OrderTrackerModal: React.FC<OrderTrackerModalProps> = ({
  open,
  onClose,
  onResumePayment,
}) => {
  const [orderIdInput, setOrderIdInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = orderIdInput.trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setError(null);
    setOrder(null);

    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(cleaned)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'سفارش یافت نشد.');
      }
      setOrder(data.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در جستجوی سفارش');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">پیگیری وضعیت و دریافت کد سفارش</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              dir="ltr"
              value={orderIdInput}
              onChange={(e) => setOrderIdInput(e.target.value)}
              placeholder="ORD-12345-AB12"
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono-tabular text-sm text-slate-900 text-left placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer whitespace-nowrap shrink-0"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              <span>جستجو</span>
            </button>
          </form>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {order && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">محصول</span>
                <span className="font-semibold text-slate-900">{order.productTitle}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">وضعیت</span>
                <span className="font-bold text-blue-600">
                  {STATUS_LABELS[order.status] || order.status}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">مبلغ</span>
                <span className="tabular-nums font-semibold text-slate-900">
                  {order.amountPaid.toLocaleString('fa-IR')} تومان
                </span>
              </div>
              {order.completedAt && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">زمان تحویل</span>
                  <span className="font-mono-tabular text-xs text-slate-700">
                    {order.completedAt}
                  </span>
                </div>
              )}

              {order.status === 'PENDING_PAYMENT' && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onResumePayment(order.id);
                  }}
                  className="mt-2 w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  تکمیل پرداخت در درگاه آنلاین
                </button>
              )}

              {order.status === 'COMPLETED' && order.deliveredItem && (
                <div className="border-t border-slate-200 pt-3">
                  <div className="mb-1.5 flex items-center justify-between text-xs text-slate-600">
                    <span className="font-semibold">کد / اطلاعات تحویلی</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(order.deliveredItem || '');
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-blue-600 cursor-pointer"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copied ? 'کپی شد' : 'کپی'}</span>
                    </button>
                  </div>
                  <pre
                    dir="ltr"
                    className="overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-white p-2.5 font-mono-tabular text-xs text-emerald-800 border border-emerald-200"
                  >
                    {order.deliveredItem}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
