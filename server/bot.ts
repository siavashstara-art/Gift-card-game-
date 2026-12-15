import { Markup, Telegraf } from 'telegraf';
import { generateSupportReply } from './ai.js';
import {
  createAdminAlert,
  createOrder,
  getOrderById,
  getPublicCatalog,
  registerOrGetClubMember,
} from './db.js';

let botInstance: Telegraf | null = null;
let botRunning = false;
let botUsername: string | null = null;

// Simple in-memory session state per Telegram chat for AI support & referral tracking
const chatAiMode = new Map<number, boolean>();
const chatReferralCode = new Map<number, string>();

export function getBotStatus() {
  return {
    configured: Boolean(process.env.TELEGRAM_BOT_TOKEN),
    running: botRunning,
    username: botUsername,
    adminChatConfigured: Boolean(process.env.ADMIN_TELEGRAM_CHAT_ID),
  };
}

export async function sendTelegramCustomerMessage(chatId: string, text: string): Promise<boolean> {
  if (!botInstance || !botRunning) {
    console.log(`[Telegram DM Preview -> ${chatId}]: ${text}`);
    return false;
  }
  try {
    await botInstance.telegram.sendMessage(chatId, text);
    return true;
  } catch (err) {
    console.error('[Telegram Send Customer Error]:', err);
    return false;
  }
}

export async function alertAdminTelegram(message: string): Promise<boolean> {
  const adminChatId = process.env.ADMIN_TELEGRAM_CHAT_ID;
  if (!botInstance || !botRunning || !adminChatId) {
    console.warn(`[Admin Alert]: ${message}`);
    return false;
  }
  try {
    await botInstance.telegram.sendMessage(adminChatId, `⚠️ هشدار سیستم تک‌گیم:\n${message}`);
    return true;
  } catch (err) {
    console.error('[Telegram Admin Alert Error]:', err);
    return false;
  }
}

function getAppBaseUrl(): string {
  return (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
    ? process.env.APP_URL
    : 'http://localhost:3000'
  ).replace(/\/$/, '');
}

function buildMainMenu() {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback('🎁 گیفت‌کارت و شارژ آنی', 'CAT_API'),
      Markup.button.callback('🎮 اکانت‌های آماده بازی', 'CAT_STOCK'),
    ],
    [
      Markup.button.callback('🏆 لیگ‌فان و کد دعوت من', 'CLUB_INFO'),
      Markup.button.callback('📦 پیگیری وضعیت سفارش', 'TRACK_ORDER'),
    ],
    [Markup.button.callback('🤖 پشتیبانی هوشمند ۲۴ ساعته', 'AI_SUPPORT')],
  ]);
}

export async function startTelegramBot(): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.log('[Telegram Bot] TELEGRAM_BOT_TOKEN not set — bot running in standby mode.');
    return;
  }

  try {
    const bot = new Telegraf(token);

    bot.start(async (ctx) => {
      chatAiMode.set(ctx.chat.id, false);
      const startPayload =
        typeof ctx.payload === 'string' ? ctx.payload.trim().toUpperCase() : '';
      if (startPayload.startsWith('TKG-')) {
        chatReferralCode.set(ctx.chat.id, startPayload);
      }
      const refBanner = chatReferralCode.has(ctx.chat.id)
        ? `\n🤝 کد معرف ${chatReferralCode.get(ctx.chat.id)} برای سفارش شما ثبت شد.`
        : '';
      await ctx.reply(
        `سلام ${ctx.from.first_name || 'گیمر عزیز'}! به فروشگاه تمام‌اتوماتیک تک‌گیم خوش آمدید.${refBanner}\n\nتمامی خریدها بدون نیاز به تایید دستی، بلافاصله پس از پرداخت در همین صفحه پی‌وی تحویل داده می‌شوند.\n\nلطفاً بخش مورد نظر را انتخاب کنید:`,
        buildMainMenu()
      );
    });

    bot.action('MAIN_MENU', async (ctx) => {
      await ctx.answerCbQuery();
      if (ctx.chat) chatAiMode.set(ctx.chat.id, false);
      await ctx.editMessageText(
        'منوی اصلی فروشگاه تک‌گیم — لطفاً انتخاب کنید:',
        buildMainMenu()
      );
    });

    bot.action('CLUB_INFO', async (ctx) => {
      await ctx.answerCbQuery();
      const chatId = ctx.chat?.id ?? ctx.from.id;
      const contact = ctx.from.username ? `@${ctx.from.username}` : `tg:${chatId}`;
      const member = registerOrGetClubMember({
        memberName: ctx.from.first_name || ctx.from.username || 'گیمر تلگرام',
        contact,
        referredByCode: chatReferralCode.get(chatId) || null,
      });
      const shareUrl = `${getAppBaseUrl()}/?ref=${encodeURIComponent(member.referral_code)}`;
      await ctx.editMessageText(
        `🏆 باشگاه لیگ‌فان و اسطوره‌های وفاداری\n\n👤 نام: ${member.member_name}\n⭐ سطح فعلی: ${member.league_title} (${member.total_stars} ستاره کل)\n🤝 معرفی‌های موفق: ${member.qualified_referrals} نفر\n🥇 رتبه در جدول: #${member.monthly_rank}\n${
          member.tavana_eligible
            ? '🏙️ شما جزو ۱۰ نفر صدر جدول هستید (واجد شرایط زمین و مجوز ساخت‌وساز شهر توانا + کرسی هیئت امنا و شورای گیمینگ)!'
            : '🚀 با اشتراک‌گذاری لینک دعوت خود به صدر جدول ۱۰ نفره صعود کنید.'
        }\n\n🔗 لینک دعوت اختصاصی شما:\n${shareUrl}`,
        Markup.inlineKeyboard([[Markup.button.callback('🔙 منوی اصلی', 'MAIN_MENU')]])
      );
    });

    bot.action('CAT_API', async (ctx) => {
      await ctx.answerCbQuery();
      const products = getPublicCatalog().filter((p) => p.product_type === 'API_TOPUP');
      const buttons = products.map((p) => [
        Markup.button.callback(
          `${p.title} — ${p.price_toman.toLocaleString('fa-IR')} تومان`,
          `BUY_${p.id}`
        ),
      ]);
      buttons.push([Markup.button.callback('🔙 بازگشت به منو', 'MAIN_MENU')]);

      await ctx.editMessageText(
        '🎁 لیست گیفت‌کارت‌ها و شارژهای آنی (تحویل خودکار با API):',
        Markup.inlineKeyboard(buttons)
      );
    });

    bot.action('CAT_STOCK', async (ctx) => {
      await ctx.answerCbQuery();
      const products = getPublicCatalog().filter((p) => p.product_type === 'STOCK_ACCOUNT');
      const buttons = products.map((p) => [
        Markup.button.callback(
          `${p.title} (${p.available_stock > 0 ? `موجود: ${p.available_stock}` : 'ناموجود'}) — ${p.price_toman.toLocaleString('fa-IR')} ت`,
          `BUY_${p.id}`
        ),
      ]);
      buttons.push([Markup.button.callback('🔙 بازگشت به منو', 'MAIN_MENU')]);

      await ctx.editMessageText(
        '🎮 لیست اکانت‌های آماده بازی (تحویل آنی از انبار دیجیتال):',
        Markup.inlineKeyboard(buttons)
      );
    });

    bot.action(/^BUY_(\d+)$/, async (ctx) => {
      await ctx.answerCbQuery();
      const productId = Number(ctx.match[1]);
      const chatId = ctx.chat?.id ?? ctx.from.id;
      try {
        const order = createOrder({
          productId,
          channel: 'TELEGRAM',
          customerName: ctx.from.first_name || ctx.from.username || 'کاربر تلگرام',
          customerContact: ctx.from.username ? `@${ctx.from.username}` : `tg:${chatId}`,
          telegramChatId: String(chatId),
          referralCode: chatReferralCode.get(chatId) || null,
        });

        const payUrl = `${getAppBaseUrl()}/?pay=${encodeURIComponent(order.id)}`;
        await ctx.reply(
          `✅ سفارش شما ثبت شد!\n\n🆔 کد سفارش: ${order.id}\n📦 محصول: ${order.product_title}\n💳 مبلغ قابل پرداخت: ${order.amount_paid.toLocaleString('fa-IR')} تومان\n\nپس از پرداخت موفق از طریق دکمه زیر، کد یا مشخصات اکانت به صورت خودکار همین‌جا برای شما ارسال می‌شود:`,
          Markup.inlineKeyboard([
            [Markup.button.url('💳 ورود به درگاه پرداخت آنلاین', payUrl)],
            [Markup.button.callback('🔄 بررسی وضعیت سفارش', `CHECK_${order.id}`)],
            [Markup.button.callback('🔙 منوی اصلی', 'MAIN_MENU')],
          ])
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'خطا در ثبت سفارش';
        await ctx.reply(`❌ ${msg}`, buildMainMenu());
      }
    });

    bot.action(/^CHECK_(ORD-[A-Z0-9-]+)$/, async (ctx) => {
      await ctx.answerCbQuery();
      const orderId = ctx.match[1];
      const order = getOrderById(orderId);
      if (!order) {
        await ctx.reply('سفارش یافت نشد.');
        return;
      }
      if (order.status === 'COMPLETED') {
        await ctx.reply(
          `✅ سفارش ${order.id} تکمیل شده است.\n⏱ زمان تحویل: ${order.completed_at}\n🔐 اطلاعات تحویلی:\n${order.delivered_item}`
        );
      } else {
        await ctx.reply(`وضعیت فعلی سفارش ${order.id}: ${order.status}`);
      }
    });

    bot.action('TRACK_ORDER', async (ctx) => {
      await ctx.answerCbQuery();
      if (ctx.chat) chatAiMode.set(ctx.chat.id, true);
      await ctx.reply(
        'لطفاً شماره سفارش خود (مثلاً ORD-12345-AB12) را ارسال کنید تا وضعیت دقیق آن توسط هوش مصنوعی بررسی شود:'
      );
    });

    bot.action('AI_SUPPORT', async (ctx) => {
      await ctx.answerCbQuery();
      if (ctx.chat) chatAiMode.set(ctx.chat.id, true);
      await ctx.reply(
        '🤖 پشتیبان هوشمند ۲۴ ساعته فعال شد.\nسوال خود یا شماره سفارش (ORD-...) را بنویسید. در صورت گزارش خرابی اکانت، تیکت شما مستقیماً به مدیر ارسال می‌شود:'
      );
    });

    bot.on('text', async (ctx) => {
      const text = ctx.message.text.trim();
      if (text.startsWith('/')) return;

      const result = await generateSupportReply({
        userMessage: text,
        channel: 'TELEGRAM',
        notifyAdminFn: async (msg) => {
          await alertAdminTelegram(msg);
        },
      });

      await ctx.reply(result.reply, Markup.inlineKeyboard([[Markup.button.callback('🏠 منوی اصلی', 'MAIN_MENU')]]));
    });

    bot.catch((err) => {
      console.error('[Telegraf Error]:', err);
      createAdminAlert({
        level: 'WARNING',
        title: 'خطای داخلی ربات تلگرام',
        message: err instanceof Error ? err.message : String(err),
      });
    });

    const me = await bot.telegram.getMe();
    botUsername = me.username || null;
    await bot.launch();
    botInstance = bot;
    botRunning = true;
    console.log(`[Telegram Bot] Launched successfully as @${botUsername}`);

    process.once('SIGINT', () => bot.stop('SIGINT'));
    process.once('SIGTERM', () => bot.stop('SIGTERM'));
  } catch (err) {
    botRunning = false;
    console.error('[Telegram Bot] Failed to start:', err instanceof Error ? err.message : err);
  }
}
