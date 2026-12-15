import { GoogleGenAI } from '@google/genai';
import { createAdminAlert, getReadOnlyOrderContext } from './db.js';

let cachedAiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

const ACCOUNT_ISSUE_KEYWORDS = [
  'خراب',
  'کار نمیکنه',
  'کار نمی‌کنه',
  'رمز اشتباه',
  'پسورد اشتباه',
  'ایمیل اشتباه',
  'بن شده',
  'هک',
  'لاگین نمیشه',
  'لاگین نمی‌شه',
  'وارد نمیشه',
  'وارد نمی‌شه',
  'مرجوع',
  'مغایرت',
];

export function detectsAccountIssue(message: string): boolean {
  const normalized = message.trim().toLowerCase();
  return ACCOUNT_ISSUE_KEYWORDS.some((kw) => normalized.includes(kw));
}

export interface SupportReplyResult {
  reply: string;
  escalated: boolean;
  detectedOrderId: string | null;
  error?: string;
}

export async function generateSupportReply(params: {
  userMessage: string;
  orderId?: string | null;
  channel: 'WEB' | 'TELEGRAM';
  notifyAdminFn?: (msg: string) => Promise<void>;
}): Promise<SupportReplyResult> {
  const extractedOrderMatch = params.userMessage.match(/ORD-\d{4,6}-[A-Z0-9]{2,6}/i);
  const resolvedOrderId =
    params.orderId?.trim() || (extractedOrderMatch ? extractedOrderMatch[0].toUpperCase() : null);

  const isAccountFailureReport = detectsAccountIssue(params.userMessage);
  let escalated = false;

  if (isAccountFailureReport) {
    escalated = true;
    const alertText = `گزارش خرابی/مشکل اکانت از کانال ${
      params.channel === 'TELEGRAM' ? 'تلگرام' : 'وب‌سایت'
    }${resolvedOrderId ? ` برای سفارش ${resolvedOrderId}` : ''}: «${params.userMessage.slice(
      0,
      180
    )}»`;
    createAdminAlert({
      level: 'CRITICAL',
      title: 'ارجاع فوری گزارش خرابی اکانت',
      message: alertText,
      orderId: resolvedOrderId,
    });
    if (params.notifyAdminFn) {
      await params.notifyAdminFn(`🚨 ${alertText}`);
    }
  }

  const ai = getAiClient();
  if (!ai) {
    return {
      reply:
        'کلید سرویس هوش مصنوعی (GEMINI_API_KEY) در تنظیمات سرور ثبت نشده است. لطفاً کلید را در بخش Secrets تنظیم کنید.',
      escalated,
      detectedOrderId: resolvedOrderId,
      error: 'GEMINI_API_KEY_MISSING',
    };
  }

  const readOnlyContext = getReadOnlyOrderContext(resolvedOrderId || undefined);

  const systemInstruction = `تو پشتیبان هوشمند ۲۴ ساعته فروشگاه گیمینگ «تک‌گیم» هستی.
قوانین پاسخ‌گویی:
1. بسیار مودب، حرفه‌ای، کوتاه و دقیق به زبان فارسی پاسخ بده.
2. فقط بر اساس اطلاعات واقعی و خواندنی سیستم که در اختیار تو قرار گرفته پاسخ بده و هرگز اطلاعاتی را حدس نزن.
3. هرگز رمز عبور، کد گیفت‌کارت یا اطلاعات محرمانه اکانت را در چت تکرار یا افشا نکن.
4. درباره محصولات:
   - گیفت‌کارت و شارژ (API): بلافاصله پس از تایید درگاه، کد فعال‌سازی صادر و نمایش داده می‌شود.
   - اکانت‌های آماده: به محض پرداخت، مشخصات ورود همراه با زمان دقیق تحویل ثبت می‌شود و خریدار باید بلافاصله رمز عبور و ایمیل بازیابی را تغییر دهد.
5. اگر کاربر مشکل «خرابی اکانت، کار نکردن رمز یا مغایرت مشخصات» را گزارش کرده، صریحاً به او بگو که گزارش او همراه با لاگ زمانی سفارش به صورت فوری برای بررسی مستقیم به مدیریت (ادمین) ارجاع داده شد تا رسیدگی شود.
6. اگر شماره سفارش نداده و درباره سفارش خود می‌پرسد، از او بخواه شماره سفارش (مثلاً ORD-12345-AB12) را ارسال کند.
7. اگر کاربر درباره «باشگاه لیگ‌فان، اسطوره‌های وفاداری یا متاورس شهر توانا» پرسید، توضیح بده: اعضای باشگاه به ازای هر ماه حضور در ۷ ماه اول ستاره آبی، پس از آن ۷ ستاره نقره‌ای، سپس ۷ ستاره طلایی و بعد ستاره الماس‌نشان با آواتار متکامل دریافت می‌کنند؛ هر ۴ معرفی موفق یک ستاره زودتر می‌دهد و بیشترین معرفی فرد را در صدر جدول قرار می‌دهد؛ ۱۰ نفر اول صدر جدول زمین و مجوز ساخت‌وساز در متاورس شهر توانا دریافت کرده و به عضویت هیئت امنا، هیئت مدیره و شورای گیمینگ و بنیان‌گذاری بازی سه‌بعدی شهر توانا منصوب می‌شوند.`;

  const prompt = `اطلاعات خواندنی لحظه‌ای سیستم:
${readOnlyContext}
${
  isAccountFailureReport
    ? '\n[توجه سیستمی: پیام کاربر به عنوان گزارش خرابی یا مشکل ورود اکانت تشخیص داده شد و هم‌اکنون به ادمین ارجاع داده شده است.]'
    : ''
}

پیام کاربر (${params.channel === 'TELEGRAM' ? 'از ربات تلگرام' : 'از چت سایت'}):
${params.userMessage}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction,
      },
    });

    const text = response.text?.trim();
    if (!text) {
      throw new Error('Empty response from Gemini');
    }

    return {
      reply: text,
      escalated,
      detectedOrderId: resolvedOrderId,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown Gemini error';
    console.error('[Gemini Support Error]:', msg);
    return {
      reply: escalated
        ? 'گزارش شما با موفقیت برای ادمین ثبت و ارسال شد. هم‌اکنون سیستم هوش مصنوعی با خطای موقت مواجه شده است، اما ادمین پیام شما را دریافت کرد.'
        : 'در حال حاضر پاسخگویی هوشمند با خطای موقت مواجه است. لطفاً کمی بعد دوباره تلاش کنید یا شماره سفارش خود را برای بررسی ادمین ارسال نمایید.',
      escalated,
      detectedOrderId: resolvedOrderId,
      error: msg,
    };
  }
}
