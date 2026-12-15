import React, { useState } from 'react';
import { Bot, Loader2, Send, ShieldAlert, X } from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  escalated?: boolean;
}

interface SupportDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const SupportDrawer: React.FC<SupportDrawerProps> = ({ open, onClose }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'سلام! پشتیبان هوشمند ۲۴ ساعته تک‌گیم هستم. برای پیگیری وضعیت سفارش، شماره سفارش (مثلاً ORD-12345-AB12) را بنویسید یا سوال خود درباره نحوه فعال‌سازی را بپرسید.',
    },
  ]);
  const [orderId, setOrderId] = useState('');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  if (!open) return null;

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/ai-support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userMessage: trimmed,
          orderId: orderId.trim() || undefined,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply || 'پاسخی دریافت نشد.',
          escalated: Boolean(data.escalated),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: 'ارتباط با سرور پشتیبانی برقرار نشد. لطفاً دوباره تلاش کنید.',
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex h-full w-full max-w-md flex-col border-r border-slate-200 bg-white text-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-l from-blue-600 to-indigo-600 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Bot className="h-5 w-5 text-white" />
            <div>
              <h2 className="text-sm font-bold">پشتیبانی هوشمند ۲۴ ساعته</h2>
              <p className="text-xs text-blue-100">متصل به وضعیت لحظه‌ای سفارش‌ها</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پشتیبانی"
            className="rounded-lg p-1.5 text-blue-100 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-100 bg-slate-50 px-5 py-3">
          <label className="mb-1 block text-xs font-medium text-slate-600">
            شماره سفارش جهت بررسی خودکار (اختیاری)
          </label>
          <input
            type="text"
            dir="ltr"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="ORD-12345-AB12"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono-tabular text-xs text-slate-900 text-left placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="flex-1 overflow-y-auto bg-[#F8FAFD] p-5 space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === 'user' ? 'items-start' : 'items-end'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white font-medium'
                    : 'border border-slate-200 bg-white text-slate-800'
                }`}
              >
                <p className="whitespace-pre-wrap">{m.text}</p>
                {m.escalated && (
                  <div className="mt-2.5 flex items-center gap-1.5 border-t border-slate-100 pt-2 text-xs font-semibold text-[#E84A27]">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                    <span>تیکت با اولویت فوری به تلگرام مدیر ارجاع داده شد</span>
                  </div>
                )}
              </div>
            </div>
          ))}
          {sending && (
            <div className="flex items-end justify-end">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-500 shadow-sm">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                <span>در حال بررسی سیستم و پاسخ‌گویی...</span>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSend} className="border-t border-slate-200 p-4 flex gap-2 bg-white">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="پیام یا شماره سفارش خود را بنویسید..."
            className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer shrink-0"
            aria-label="ارسال پیام"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
