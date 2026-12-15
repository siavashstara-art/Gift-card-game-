import 'dotenv/config';
import axios from 'axios';
import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { generateSupportReply } from './server/ai.js';
import {
  alertAdminTelegram,
  getBotStatus,
  sendTelegramCustomerMessage,
  startTelegramBot,
} from './server/bot.js';
import {
  acquireOrderForFulfillment,
  BlogPostStatus,
  claimAndLockStockAccount,
  claimSocialTask,
  claimLootboxPrize,
  createAdminAlert,
  createOrder,
  creditOrderReferralAndMembership,
  db,
  deleteBlogPost,
  getAdminBlogPosts,
  getAdminProducts,
  getAdminRewardsOverview,
  getAllClubMembersAdmin,
  getAutoRetryCandidates,
  getClubLeaderboard,
  getClubMemberByLookup,
  getLegendPatrons,
  getOrderById,
  getProductById,
  getPublicCatalog,
  getPublishedBlogPosts,
  getStreamerPartners,
  grantMonthlyStarToAllMembers,
  initDatabase,
  markCashPayoutPaid,
  maskContact,
  moderateBlogPost,
  moderateGiftcardSellback,
  moderateStreamerPartner,
  updateLegendPreference,
  OrderStatus,
  performDailyCheckin,
  ProductCategory,
  ProductType,
  redeemMemberRewardPoints,
  registerOrGetClubMember,
  registerStreamerPartner,
  SellbackStatus,
  spinDailyLootbox,
  submitBlogPost,
  submitGiftcardSellback,
  updateClubMemberAdmin,
  validateDiscountVoucher,
  VoucherRedemptionType,
} from './server/db.js';

const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

initDatabase();

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Safe response headers (iframe-compatible for preview environments)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=()');
  next();
});

// Lightweight in-memory sliding-window rate limiter
function createRateLimiter(opts: { windowMs: number; max: number; message: string }) {
  const hits = new Map<string, number[]>();
  const timer = setInterval(() => {
    const cutoff = Date.now() - opts.windowMs;
    for (const [key, timestamps] of hits.entries()) {
      const fresh = timestamps.filter((t) => t > cutoff);
      if (fresh.length === 0) hits.delete(key);
      else hits.set(key, fresh);
    }
  }, Math.max(opts.windowMs, 60_000));
  timer.unref();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const cutoff = now - opts.windowMs;
    const recent = (hits.get(key) || []).filter((t) => t > cutoff);
    if (recent.length >= opts.max) {
      res.setHeader('Retry-After', String(Math.ceil(opts.windowMs / 1000)));
      res.status(429).json({ error: opts.message });
      return;
    }
    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

const authLimiter = createRateLimiter({
  windowMs: 15 * 60_000,
  max: 12,
  message: 'تعداد تلاش‌های ورود بیش از حد مجاز است. لطفاً چند دقیقه صبر کنید.',
});

const aiSupportLimiter = createRateLimiter({
  windowMs: 5 * 60_000,
  max: 25,
  message: 'تعداد درخواست‌های پشتیبانی هوشمند بیش از حد مجاز است. لطفاً کمی بعد تلاش کنید.',
});

const publicApiLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 60,
  message: 'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً یک دقیقه صبر کنید.',
});

function isPrivateIpOrHost(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    lower === 'localhost' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  const ipType = net.isIP(lower);
  if (ipType === 4) {
    const parts = lower.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
  } else if (ipType === 6) {
    if (lower === '::1' || lower === '::' || lower.startsWith('fe80:') || lower.startsWith('fc') || lower.startsWith('fd')) {
      return true;
    }
  }
  return false;
}

function assertSafeExternalUrl(rawUrl: string): URL {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('پروتکل آدرس وب‌سرویس تامین‌کننده باید HTTP یا HTTPS باشد.');
  }
  if (isPrivateIpOrHost(parsed.hostname)) {
    throw new Error('آدرس وب‌سرویس تامین‌کننده مجاز نیست.');
  }
  return parsed;
}

// ==========================================
// Security & Auth Helpers
// ==========================================
function hashPasswordScrypt(passcode: string, existingSalt?: string): string {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordScrypt(passcode: string, stored: string): boolean {
  const [salt, hashHex] = stored.split(':');
  if (!salt || !hashHex) return false;
  const candidateHex = crypto.scryptSync(passcode, salt, 64).toString('hex');
  const a = Buffer.from(hashHex, 'hex');
  const b = Buffer.from(candidateHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function timingSafeStringMatch(input: string, expected: string): boolean {
  const digestA = crypto.createHash('sha256').update(input).digest();
  const digestB = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function signToken(payload: object, ttlSeconds = 43200): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const data = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as Record<
      string,
      unknown
    >;
    if (typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const claims = token ? verifyToken(token) : null;
  if (!claims || claims.role !== 'admin') {
    res.status(401).json({ error: 'احراز هویت مدیر انجام نشده یا نشست منقضی شده است.' });
    return;
  }
  next();
}

function getStoredAdminHash(): string | null {
  const row = db
    .prepare(`SELECT value FROM admin_config WHERE key = 'admin_password_hash'`)
    .get() as { value: string } | undefined;
  return row ? row.value : null;
}

app.get('/api/health', (_req, res) => {
  try {
    db.prepare('SELECT 1 as ok').get();
    const journalMode = db.pragma('journal_mode', { simple: true });
    res.json({
      ok: true,
      db: journalMode === 'wal' ? 'sqlite-wal' : 'sqlite',
      uptimeSec: Math.floor(process.uptime()),
    });
  } catch {
    res.status(503).json({ ok: false, error: 'Database unavailable' });
  }
});

// ==========================================
// Admin Auth Endpoints
// ==========================================
app.get('/api/admin/auth-status', (_req, res) => {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  const dbHash = getStoredAdminHash();
  res.json({
    configured: Boolean(envPasscode || dbHash),
    envOverride: Boolean(envPasscode),
  });
});

app.post('/api/admin/setup', authLimiter, (req, res) => {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode) {
    res.status(403).json({ error: 'رمز عبور مدیر از طریق متغیر محیطی تنظیم شده است.' });
    return;
  }
  const existingHash = getStoredAdminHash();
  if (existingHash) {
    res.status(409).json({ error: 'رمز عبور مدیر قبلاً ثبت شده است. لطفاً وارد شوید.' });
    return;
  }

  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (passcode.length < 6) {
    res.status(400).json({ error: 'رمز عبور مدیر باید حداقل ۶ کاراکتر باشد.' });
    return;
  }

  const hashed = hashPasswordScrypt(passcode);
  db.prepare(
    `INSERT INTO admin_config (key, value) VALUES ('admin_password_hash', ?)`
  ).run(hashed);

  const token = signToken({ role: 'admin' });
  res.status(201).json({ token });
});

app.post('/api/admin/login', authLimiter, (req, res) => {
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (!passcode) {
    res.status(400).json({ error: 'لطفاً رمز عبور را وارد کنید.' });
    return;
  }

  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  const dbHash = getStoredAdminHash();

  let valid = false;
  if (envPasscode) {
    valid = timingSafeStringMatch(passcode, envPasscode);
  } else if (dbHash) {
    valid = verifyPasswordScrypt(passcode, dbHash);
  } else {
    res.status(400).json({ error: 'ابتدا رمز عبور اولیه مدیریت را تنظیم کنید.' });
    return;
  }

  if (!valid) {
    res.status(401).json({ error: 'رمز عبور اشتباه است.' });
    return;
  }

  const token = signToken({ role: 'admin' });
  res.json({ token });
});

// ==========================================
// Public Storefront APIs
// ==========================================
app.get('/api/products', (_req, res) => {
  const products = getPublicCatalog();
  res.json({ products });
});

app.post('/api/orders', publicApiLimiter, (req, res) => {
  const productId = Number(req.body?.productId);
  const customerName =
    typeof req.body?.customerName === 'string' ? req.body.customerName.trim().slice(0, 80) : '';
  const customerContact =
    typeof req.body?.customerContact === 'string' ? req.body.customerContact.trim().slice(0, 120) : '';
  const channel = req.body?.channel === 'TELEGRAM' ? 'TELEGRAM' : 'WEB';
  const referralCode =
    typeof req.body?.referralCode === 'string' ? req.body.referralCode.trim().slice(0, 32) : null;
  const discountCode =
    typeof req.body?.discountCode === 'string' ? req.body.discountCode.trim().slice(0, 32) : null;

  if (!Number.isInteger(productId) || productId <= 0) {
    res.status(400).json({ error: 'شناسه محصول معتبر نیست.' });
    return;
  }
  if (customerContact.length < 3) {
    res.status(400).json({ error: 'لطفاً آیدی تلگرام یا ایمیل/شماره تماس معتبر وارد کنید.' });
    return;
  }

  try {
    const order = createOrder({
      productId,
      channel,
      customerName: customerName || 'خریدار وب‌سایت',
      customerContact,
      telegramChatId: null,
      referralCode,
      discountCode,
    });

    const sandboxCheckoutEnabled = !(process.env.PAYMENT_WEBHOOK_SECRET || '').trim();
    const checkoutToken = sandboxCheckoutEnabled
      ? signToken({ type: 'checkout', orderId: order.id }, 1800)
      : '';

    res.status(201).json({
      orderId: order.id,
      productTitle: order.product_title,
      productType: order.product_type,
      amountPaid: order.amount_paid,
      discountCode: order.discount_code,
      discountAmount: order.discount_amount,
      status: order.status,
      checkoutToken,
      sandboxCheckoutEnabled,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'خطا در ایجاد سفارش';
    res.status(400).json({ error: msg });
  }
});

app.get('/api/orders/:orderId', publicApiLimiter, (req, res) => {
  const orderId = req.params.orderId.trim().toUpperCase();
  const order = getOrderById(orderId);
  if (!order) {
    res.status(404).json({ error: 'سفارشی با این شناسه یافت نشد.' });
    return;
  }

  const sandboxCheckoutEnabled = !(process.env.PAYMENT_WEBHOOK_SECRET || '').trim();
  const checkoutToken =
    sandboxCheckoutEnabled && order.status === 'PENDING_PAYMENT'
      ? signToken({ type: 'checkout', orderId: order.id }, 1800)
      : null;

  // Mask customer contact & never expose supplier_cost or net_profit on public lookup
  res.json({
    order: {
      id: order.id,
      productId: order.product_id,
      productTitle: order.product_title,
      productType: order.product_type,
      channel: order.channel,
      customerName: maskContact(order.customer_name),
      customerContact: maskContact(order.customer_contact),
      amountPaid: order.amount_paid,
      discountCode: order.discount_code,
      discountAmount: order.discount_amount,
      status: order.status,
      deliveredItem: order.status === 'COMPLETED' ? order.delivered_item : null,
      deliveryMode: order.delivery_mode,
      paymentRef: order.payment_ref,
      createdAt: order.created_at,
      completedAt: order.completed_at,
      checkoutToken,
      sandboxCheckoutEnabled,
    },
  });
});

// ==========================================
// Zero-Touch Fulfillment & Payment Webhook
// ==========================================
async function fulfillOrder(params: {
  orderId: string;
  amountPaid: number;
  paymentRef: string;
}) {
  const acquired = acquireOrderForFulfillment(params.orderId, params.paymentRef);
  if (acquired.status === 'NOT_FOUND') {
    return { statusCode: 404, body: { error: 'سفارش یافت نشد.' } };
  }

  if (acquired.status === 'ALREADY_COMPLETED' && acquired.order) {
    return {
      statusCode: 200,
      body: {
        ok: true,
        alreadyCompleted: true,
        orderId: acquired.order.id,
        deliveredItem: acquired.order.delivered_item,
        completedAt: acquired.order.completed_at,
      },
    };
  }

  if (acquired.status === 'IN_PROGRESS') {
    return {
      statusCode: 409,
      body: { error: 'سفارش هم‌اکنون در حال پردازش است. لطفاً چند لحظه بعد وضعیت را بررسی کنید.' },
    };
  }

  const order = acquired.order!;

  if (!Number.isFinite(params.amountPaid) || params.amountPaid < order.amount_paid) {
    db.prepare(
      `UPDATE orders SET status = 'NEEDS_REVIEW', error_message = ? WHERE id = ?`
    ).run('مبلغ پرداختی کمتر از مبلغ سفارش است.', order.id);

    const msg = `مغایرت مبلغ در سفارش ${order.id}: پرداختی ${params.amountPaid} کمتر از ${order.amount_paid}`;
    createAdminAlert({ level: 'CRITICAL', title: 'مغایرت مبلغ واریزی', message: msg, orderId: order.id });
    await alertAdminTelegram(msg);

    return { statusCode: 400, body: { error: 'مبلغ پرداختی با فاکتور مطابقت ندارد.' } };
  }

  const product = getProductById(order.product_id);
  if (!product) {
    db.prepare(`UPDATE orders SET status = 'FAILED', error_message = ? WHERE id = ?`).run(
      'محصول مرتبط با سفارش یافت نشد.',
      order.id
    );
    return { statusCode: 404, body: { error: 'محصول مرتبط با سفارش یافت نشد.' } };
  }

  try {
    let deliveredItem = '';
    let supplierCost = 0;
    let deliveryMode = '';

    if (order.product_type === 'API_TOPUP') {
      const supplierUrl = (process.env.SUPPLIER_API_URL || '').trim();
      const supplierKey = (process.env.SUPPLIER_API_KEY || '').trim();

      if (supplierUrl) {
        const validatedUrl = assertSafeExternalUrl(supplierUrl);
        const supplierResponse = await axios.post(
          validatedUrl.toString(),
          {
            product_code: product.supplier_code,
            reference_id: order.id,
          },
          {
            headers: {
              Authorization: `Bearer ${supplierKey}`,
              'Content-Type': 'application/json',
            },
            timeout: 15000,
          }
        );

        deliveredItem = String(
          supplierResponse.data?.redeem_code || supplierResponse.data?.code || ''
        ).trim();
        const parsedCost = Number(supplierResponse.data?.cost ?? product.cost_toman);
        supplierCost =
          Number.isFinite(parsedCost) && parsedCost >= 0 ? Math.round(parsedCost) : product.cost_toman;

        if (!deliveredItem) {
          throw new Error('پاسخ وب‌سرویس تامین‌کننده فاقد کد تحویل است.');
        }
        deliveryMode = 'LIVE_SUPPLIER_API';
      } else {
        // Test mode when external supplier URL is not yet configured in .env
        const seg1 = crypto.randomBytes(2).toString('hex').toUpperCase();
        const seg2 = crypto.randomBytes(2).toString('hex').toUpperCase();
        const seg3 = crypto.randomBytes(2).toString('hex').toUpperCase();
        deliveredItem = `DEMO-${product.supplier_code || 'CODE'}-${seg1}-${seg2}-${seg3}`;
        supplierCost = product.cost_toman;
        deliveryMode = 'SANDBOX_API';
      }
    } else if (order.product_type === 'STOCK_ACCOUNT') {
      const claimed = claimAndLockStockAccount(product.id, order.id, product.cost_toman);
      deliveredItem = claimed.credentialPayload;
      supplierCost = claimed.costToman;
      deliveryMode = 'STOCK_VAULT';

      if (claimed.remainingStock === 0) {
        const alertMsg = `اتمام موجودی محصول «${product.title}» پس از تکمیل سفارش ${order.id}. لطفاً انبار را شارژ کنید.`;
        createAdminAlert({
          level: 'CRITICAL',
          title: 'اتمام موجودی انبار اکانت',
          message: alertMsg,
          orderId: order.id,
        });
        await alertAdminTelegram(alertMsg);
      } else if (claimed.remainingStock <= 2) {
        const warnMsg = `هشدار کاهش موجودی «${product.title}»: تنها ${claimed.remainingStock} اکانت در انبار باقی مانده است.`;
        createAdminAlert({
          level: 'WARNING',
          title: 'هشدار کاهش موجودی انبار',
          message: warnMsg,
          orderId: order.id,
        });
        await alertAdminTelegram(warnMsg);
      }
    }

    const netProfit = order.amount_paid - supplierCost;
    const completedAt = new Date().toISOString().replace('T', ' ').slice(0, 19);

    db.prepare(
      `
      UPDATE orders
      SET status = 'COMPLETED',
          delivered_item = ?,
          delivery_mode = ?,
          supplier_cost = ?,
          net_profit = ?,
          completed_at = ?
      WHERE id = ?
    `
    ).run(deliveredItem, deliveryMode, supplierCost, netProfit, completedAt, order.id);

    // Strictly idempotent credit per orderId toward Loyalty Star Club & $1 USD EXP
    creditOrderReferralAndMembership({
      orderId: order.id,
      customerName: order.customer_name,
      customerContact: order.customer_contact,
      referralCode: order.referral_code,
      amountPaid: order.amount_paid,
    });

    // Send automatic delivery message to Telegram DM if the order originated in Telegram
    if (order.telegram_chat_id) {
      const securityNote =
        order.product_type === 'STOCK_ACCOUNT'
          ? '\n\n⚠️ نکته امنیتی مهم: لطفاً بلافاصله پس از ورود، رمز عبور و ایمیل بازیابی اکانت را تغییر دهید. لاگ دقیق زمان تحویل جهت پیگیری در سیستم ثبت شد.'
          : '\n\n✅ این کد به صورت انحصاری برای سفارش شما صادر شده است.';
      await sendTelegramCustomerMessage(
        order.telegram_chat_id,
        `🎉 سفارش ${order.id} با موفقیت تکمیل شد!\n📦 محصول: ${order.product_title}\n⏱ زمان تحویل: ${completedAt}\n\n🔐 اطلاعات تحویلی شما:\n${deliveredItem}${securityNote}`
      );
    }

    return {
      statusCode: 200,
      body: {
        ok: true,
        orderId: order.id,
        productType: order.product_type,
        deliveredItem,
        deliveryMode,
        completedAt,
      },
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'خطای نامشخص در تحویل خودکار';
    db.prepare(
      `UPDATE orders SET status = 'FAILED', error_message = ? WHERE id = ?`
    ).run(errMsg, order.id);

    const alertText = `خطای بحرانی در تحویل خودکار سفارش ${order.id} (${order.product_title}): ${errMsg}`;
    createAdminAlert({
      level: 'CRITICAL',
      title: 'خطای اتوماسیون تحویل سفارش',
      message: alertText,
      orderId: order.id,
    });
    await alertAdminTelegram(alertText);

    return {
      statusCode: 500,
      body: {
        error: 'پرداخت ثبت شد اما در تحویل خودکار خطا رخ داد. هشدار فوری برای ادمین ارسال شد.',
      },
    };
  }
}

// External Payment Gateway Webhook (Zarinpal / Zibal / Custom Gateway)
app.post('/webhook/payment-success', async (req, res) => {
  const webhookSecret = (process.env.PAYMENT_WEBHOOK_SECRET || '').trim();
  const orderId = String(req.body?.orderId || '').trim().toUpperCase();
  const amountPaid = Number(req.body?.amountPaid || 0);
  const paymentRef = String(req.body?.paymentRef || `GW-${Date.now()}`).trim().slice(0, 80);
  const checkoutToken =
    typeof req.body?.checkoutToken === 'string' ? req.body.checkoutToken.trim() : '';

  if (!orderId) {
    res.status(400).json({ error: 'orderId الزامی است.' });
    return;
  }

  let authorized = false;

  if (webhookSecret) {
    // Live mode: strictly enforce cryptographic HMAC signature from payment gateway
    const signature = String(req.headers['x-webhook-signature'] || '');
    const expected = crypto
      .createHmac('sha256', webhookSecret)
      .update(`${orderId}:${amountPaid}`)
      .digest('hex');
    if (signature && timingSafeStringMatch(signature, expected)) {
      authorized = true;
    }
  } else if (checkoutToken) {
    // Sandbox mode (when PAYMENT_WEBHOOK_SECRET is not configured): accept server-issued checkout token
    const claims = verifyToken(checkoutToken);
    if (claims && claims.type === 'checkout' && claims.orderId === orderId) {
      authorized = true;
    }
  }

  if (!authorized) {
    res.status(401).json({ error: 'امضای وب‌هوک یا توکن پرداخت معتبر نیست.' });
    return;
  }

  const result = await fulfillOrder({ orderId, amountPaid, paymentRef });
  res.status(result.statusCode).json(result.body);
});

// ==========================================
// 24/7 Gemini AI Support Route
// ==========================================
app.post('/api/ai-support', aiSupportLimiter, async (req, res) => {
  const userMessage =
    typeof req.body?.userMessage === 'string' ? req.body.userMessage.trim().slice(0, 1500) : '';
  const orderId = typeof req.body?.orderId === 'string' ? req.body.orderId.trim().slice(0, 40) : null;

  if (!userMessage) {
    res.status(400).json({ error: 'متن پیام نمی‌تواند خالی باشد.' });
    return;
  }

  const result = await generateSupportReply({
    userMessage,
    orderId,
    channel: 'WEB',
    notifyAdminFn: async (msg) => {
      await alertAdminTelegram(msg);
    },
  });

  res.json(result);
});

// ==========================================
// Loyalty Star Club & Shahr-e Tavana Metaverse APIs
// ==========================================
app.get('/api/club/leaderboard', (_req, res) => {
  const leaderboard = getClubLeaderboard(20);
  res.json({ leaderboard });
});

app.get('/api/club/member', (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!query) {
    res.status(400).json({ error: 'شماره تماس، آیدی تلگرام یا کد دعوت را وارد کنید.' });
    return;
  }
  const member = getClubMemberByLookup(query);
  if (!member) {
    res.status(404).json({ error: 'عضویت با این مشخصات یافت نشد. می‌توانید هم‌اکنون ثبت‌نام کنید.' });
    return;
  }
  res.json({ member });
});

app.post('/api/club/register', publicApiLimiter, (req, res) => {
  const memberName =
    typeof req.body?.memberName === 'string' ? req.body.memberName.trim().slice(0, 80) : '';
  const contact = typeof req.body?.contact === 'string' ? req.body.contact.trim().slice(0, 120) : '';
  const referredByCode =
    typeof req.body?.referredByCode === 'string' ? req.body.referredByCode.trim().slice(0, 32) : null;

  try {
    const member = registerOrGetClubMember({
      memberName: memberName || 'همراه ارزشمند',
      contact,
      referredByCode,
    });
    res.status(201).json({ member });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'خطا در عضویت باشگاه' });
  }
});

app.post('/api/club/checkin', publicApiLimiter, (req, res) => {
  const query = typeof req.body?.query === 'string' ? req.body.query.trim().slice(0, 120) : '';
  if (!query) {
    res.status(400).json({ error: 'شماره تماس، آیدی تلگرام یا کد دعوت را وارد کنید.' });
    return;
  }
  try {
    const result = performDailyCheckin(query);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'خطا در ثبت حضور روزانه' });
  }
});

app.post('/api/club/social-task', publicApiLimiter, (req, res) => {
  const query = typeof req.body?.query === 'string' ? req.body.query.trim().slice(0, 120) : '';
  const platform = typeof req.body?.platform === 'string' ? req.body.platform.trim().toUpperCase() : '';
  if (!query || !platform) {
    res.status(400).json({ error: 'اطلاعات عضویت و پلتفرم اجتماعی الزامی است.' });
    return;
  }
  try {
    const result = claimSocialTask({ query, platform });
    res.status(201).json({ ok: true, ...result });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'خطا در ثبت پاداش شبکه اجتماعی' });
  }
});

app.post('/api/club/lootbox/spin', publicApiLimiter, (req, res) => {
  const query = typeof req.body?.query === 'string' ? req.body.query.trim().slice(0, 120) : '';
  if (!query) {
    res.status(400).json({ error: 'شماره تماس، آیدی تلگرام یا کد دعوت را وارد کنید.' });
    return;
  }
  try {
    const result = spinDailyLootbox(query);
    res.status(201).json({ ok: true, ...result });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'خطا در چرخاندن گردونه شانس' });
  }
});

app.post('/api/club/lootbox/claim', publicApiLimiter, (req, res) => {
  const query = typeof req.body?.query === 'string' ? req.body.query.trim().slice(0, 120) : '';
  const spinId = Number(req.body?.spinId);
  if (!query || !spinId) {
    res.status(400).json({ error: 'اطلاعات درخواست دریافت جایزه ناقص است.' });
    return;
  }
  try {
    const result = claimLootboxPrize({ query, spinId });
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'خطا در دریافت جایزه' });
  }
});

app.post('/api/streamers/register', publicApiLimiter, (req, res) => {
  const streamerName = typeof req.body?.streamerName === 'string' ? req.body.streamerName.trim().slice(0, 80) : '';
  const channelUrl = typeof req.body?.channelUrl === 'string' ? req.body.channelUrl.trim().slice(0, 250) : '';
  const channelPlatform = req.body?.channelPlatform as 'APARAT' | 'YOUTUBE' | 'TWITCH';
  const memberQuery = typeof req.body?.memberQuery === 'string' ? req.body.memberQuery.trim().slice(0, 120) : null;

  if (!streamerName || !channelUrl || !['APARAT', 'YOUTUBE', 'TWITCH'].includes(channelPlatform)) {
    res.status(400).json({ error: 'نام استریمر، آدرس کانال و پلتفرم معتبر الزامی است.' });
    return;
  }

  try {
    const partner = registerStreamerPartner({ streamerName, channelUrl, channelPlatform, memberQuery });
    createAdminAlert({
      level: 'INFO',
      title: 'ثبت‌نام همکار استریمر جدید',
      message: `استریمر «${streamerName}» در پلتفرم ${channelPlatform} با کد تبلیغاتی ثبت‌نام کرد.`,
    });
    res.status(201).json({ ok: true, partner });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'خطا در ثبت‌نام استریمر' });
  }
});

app.get('/api/streamers', (_req, res) => {
  res.json({ streamers: getStreamerPartners() });
});

app.patch('/api/admin/streamers/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const status = req.body?.status as 'ACTIVE' | 'PAUSED' | 'PENDING';
  if (!Number.isInteger(id) || !['ACTIVE', 'PAUSED', 'PENDING'].includes(status)) {
    res.status(400).json({ error: 'شناسه یا وضعیت نامعتبر است.' });
    return;
  }
  const updated = moderateStreamerPartner(id, status);
  res.json({ ok: true, partner: updated });
});

app.get('/api/admin/gateway-config', requireAdmin, (_req, res) => {
  const configs = db.prepare(`SELECT key, value FROM admin_config WHERE key LIKE 'gateway_%'`).all() as Array<{ key: string; value: string }>;
  const configMap: Record<string, string> = {};
  for (const c of configs) {
    configMap[c.key] = c.value;
  }
  res.json({
    provider: configMap['gateway_provider'] || 'zarinpal',
    merchantId: configMap['gateway_merchant_id'] || '',
    sandbox: configMap['gateway_sandbox'] !== 'false',
    webhookSecret: configMap['gateway_webhook_secret'] || '',
  });
});

app.patch('/api/admin/gateway-config', requireAdmin, (req, res) => {
  const provider = typeof req.body?.provider === 'string' ? req.body.provider.trim().slice(0, 40) : 'zarinpal';
  const merchantId = typeof req.body?.merchantId === 'string' ? req.body.merchantId.trim().slice(0, 120) : '';
  const sandbox = Boolean(req.body?.sandbox);
  const webhookSecret = typeof req.body?.webhookSecret === 'string' ? req.body.webhookSecret.trim().slice(0, 120) : '';

  const upsert = db.prepare(`INSERT INTO admin_config (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`);
  
  db.transaction(() => {
    upsert.run('gateway_provider', provider);
    upsert.run('gateway_merchant_id', merchantId);
    upsert.run('gateway_sandbox', sandbox ? 'true' : 'false');
    upsert.run('gateway_webhook_secret', webhookSecret);
  })();

  res.json({ ok: true });
});

app.get('/api/club/vouchers/validate', publicApiLimiter, (req, res) => {
  const code = typeof req.query.code === 'string' ? req.query.code.trim().slice(0, 40) : '';
  if (!code) {
    res.status(400).json({ error: 'کد تخفیف را وارد کنید.' });
    return;
  }
  const validated = validateDiscountVoucher(code);
  if (!validated) {
    res.status(404).json({ error: 'کد تخفیف معتبر نیست یا قبلاً استفاده شده است.' });
    return;
  }
  res.json(validated);
});

app.post('/api/club/redeem-reward', publicApiLimiter, (req, res) => {
  const query = typeof req.body?.query === 'string' ? req.body.query.trim().slice(0, 120) : '';
  const mode = req.body?.mode as VoucherRedemptionType;
  const payoutDestination =
    typeof req.body?.payoutDestination === 'string'
      ? req.body.payoutDestination.trim().slice(0, 120)
      : null;

  if (!query) {
    res.status(400).json({ error: 'لطفاً شماره تماس، آیدی یا کد دعوت خود را وارد کنید.' });
    return;
  }
  if (!['DISCOUNT_CODE', 'CASH_PAYOUT'].includes(mode)) {
    res.status(400).json({ error: 'نوع تبدیل امتیاز معتبر نیست.' });
    return;
  }

  try {
    const result = redeemMemberRewardPoints({ query, mode, payoutDestination });
    if (mode === 'CASH_PAYOUT') {
      createAdminAlert({
        level: 'INFO',
        title: 'درخواست واریز نقدی ۱۰۰ هزار تومان امتیاز خرید',
        message: `کاربر ${result.member.member_name} درخواست تسویه نقدی ۱۰۰,۰۰۰ تومان به کد ${result.voucher.code} ثبت کرد.`,
      });
    }
    res.status(201).json({ ok: true, ...result });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'خطا در تبدیل امتیاز خرید' });
  }
});

app.post('/api/club/sellback', publicApiLimiter, (req, res) => {
  const query = typeof req.body?.query === 'string' ? req.body.query.trim().slice(0, 120) : '';
  const productId = Number(req.body?.productId);
  const codePayload =
    typeof req.body?.codePayload === 'string' ? req.body.codePayload.trim().slice(0, 140) : '';
  const payoutMethod =
    typeof req.body?.payoutMethod === 'string' ? req.body.payoutMethod.trim().slice(0, 120) : '';

  if (!query || !Number.isInteger(productId) || productId <= 0) {
    res.status(400).json({ error: 'اطلاعات عضویت و انتخاب نوع گیفت‌کارت الزامی است.' });
    return;
  }

  try {
    const result = submitGiftcardSellback({
      query,
      productId,
      codePayload,
      payoutMethod,
    });
    createAdminAlert({
      level: 'INFO',
      title: 'ثبت فروش کد/گیفت‌کارت ویژه (سهمیه ۵۰ دلاری)',
      message: `کاربر ${result.member.member_name} یک کد «${result.sellback.brand_title}» برای فروش منصفانه (${result.sellback.offered_payout_toman.toLocaleString(
        'fa-IR'
      )} تومان) ثبت کرد.`,
    });
    res.status(201).json({ ok: true, ...result });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'خطا در ثبت فروش کد به سیستم' });
  }
});

// ==========================================
// Community Gaming Experiences Blog APIs
// ==========================================
app.get('/api/blog/posts', (_req, res) => {
  const posts = getPublishedBlogPosts(30);
  res.json({ posts });
});

app.post('/api/blog/posts', publicApiLimiter, (req, res) => {
  const authorName =
    typeof req.body?.authorName === 'string' ? req.body.authorName.trim().slice(0, 80) : '';
  const authorContact =
    typeof req.body?.authorContact === 'string' ? req.body.authorContact.trim().slice(0, 120) : '';
  const gameOrTeam =
    typeof req.body?.gameOrTeam === 'string' ? req.body.gameOrTeam.trim().slice(0, 80) : '';
  const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 140) : '';
  const content =
    typeof req.body?.content === 'string' ? req.body.content.trim().slice(0, 3000) : '';

  try {
    const created = submitBlogPost({ authorName, authorContact, gameOrTeam, title, content });
    createAdminAlert({
      level: 'INFO',
      title: 'مطلب جدید برای بررسی چاپ در وبلاگ',
      message: `تجربه جدید با عنوان «${created.title}» توسط ${created.author_name} (${created.game_or_team}) ارسال شد و در انتظار تایید شماست.`,
    });
    res.status(201).json({ ok: true, postId: created.id, status: created.status });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'خطا در ارسال تجربه' });
  }
});

app.get('/api/admin/blog', requireAdmin, (_req, res) => {
  res.json({ posts: getAdminBlogPosts() });
});

app.patch('/api/admin/blog/:id', requireAdmin, (req, res) => {
  const postId = Number(req.params.id);
  const status = req.body?.status as BlogPostStatus;
  if (!Number.isInteger(postId) || postId <= 0) {
    res.status(400).json({ error: 'شناسه مطلب معتبر نیست.' });
    return;
  }
  if (!['PENDING', 'PUBLISHED', 'REJECTED'].includes(status)) {
    res.status(400).json({ error: 'وضعیت مطلب نامعتبر است.' });
    return;
  }
  const result = moderateBlogPost({ postId, status });
  if (!result.post) {
    res.status(404).json({ error: 'مطلب یافت نشد.' });
    return;
  }
  res.json({ ok: true, ...result });
});

app.delete('/api/admin/blog/:id', requireAdmin, (req, res) => {
  const postId = Number(req.params.id);
  if (!Number.isInteger(postId) || postId <= 0) {
    res.status(400).json({ error: 'شناسه مطلب معتبر نیست.' });
    return;
  }
  const deleted = deleteBlogPost(postId);
  if (!deleted) {
    res.status(404).json({ error: 'مطلب یافت نشد.' });
    return;
  }
  res.json({ ok: true });
});

app.post('/api/admin/club/grant-month', requireAdmin, (req, res) => {
  const memberId = Number(req.body?.memberId);
  const plotCode = typeof req.body?.plotCode === 'string' ? req.body.plotCode.trim() : null;
  if (!Number.isInteger(memberId) || memberId <= 0) {
    res.status(400).json({ error: 'شناسه عضو معتبر نیست.' });
    return;
  }
  const updated = updateClubMemberAdmin({
    memberId,
    addMonths: 1,
    tavanaPlotCode: plotCode || undefined,
  });
  if (!updated) {
    res.status(404).json({ error: 'عضو یافت نشد.' });
    return;
  }
  res.json({ ok: true, member: updated });
});

app.get('/api/admin/club/members', requireAdmin, (_req, res) => {
  res.json({ members: getAllClubMembersAdmin(100) });
});

app.post('/api/admin/club/grant-month-all', requireAdmin, (_req, res) => {
  const updatedCount = grantMonthlyStarToAllMembers();
  res.json({ ok: true, updatedCount });
});

app.patch('/api/admin/club/members/:id', requireAdmin, (req, res) => {
  const memberId = Number(req.params.id);
  if (!Number.isInteger(memberId) || memberId <= 0) {
    res.status(400).json({ error: 'شناسه عضو معتبر نیست.' });
    return;
  }
  const addMonths =
    req.body?.addMonths !== undefined ? Number(req.body.addMonths) : 0;
  const tavanaPlotCode =
    req.body?.tavanaPlotCode !== undefined
      ? typeof req.body.tavanaPlotCode === 'string'
        ? req.body.tavanaPlotCode
        : null
      : undefined;

  const updated = updateClubMemberAdmin({ memberId, addMonths, tavanaPlotCode });
  if (!updated) {
    res.status(404).json({ error: 'عضو یافت نشد.' });
    return;
  }
  res.json({ ok: true, member: updated });
});

app.get('/api/admin/rewards', requireAdmin, (_req, res) => {
  res.json(getAdminRewardsOverview());
});

app.patch('/api/admin/sellbacks/:id', requireAdmin, (req, res) => {
  const sellbackId = Number(req.params.id);
  const status = req.body?.status as SellbackStatus;
  const adminNote =
    typeof req.body?.adminNote === 'string' ? req.body.adminNote.trim().slice(0, 300) : undefined;

  if (!Number.isInteger(sellbackId) || sellbackId <= 0) {
    res.status(400).json({ error: 'شناسه درخواست فروش معتبر نیست.' });
    return;
  }
  if (!['PENDING', 'APPROVED_PAID', 'REJECTED'].includes(status)) {
    res.status(400).json({ error: 'وضعیت بررسی نامعتبر است.' });
    return;
  }

  try {
    const updated = moderateGiftcardSellback({ sellbackId, status, adminNote });
    if (!updated) {
      res.status(404).json({ error: 'درخواست فروش کد یافت نشد.' });
      return;
    }
    res.json({ ok: true, sellback: updated });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'خطا در بررسی درخواست فروش' });
  }
});

app.patch('/api/admin/vouchers/:id/pay', requireAdmin, (req, res) => {
  const voucherId = Number(req.params.id);
  if (!Number.isInteger(voucherId) || voucherId <= 0) {
    res.status(400).json({ error: 'شناسه درخواست واریز معتبر نیست.' });
    return;
  }
  const updated = markCashPayoutPaid(voucherId);
  if (!updated) {
    res.status(404).json({ error: 'درخواست واریز نقدی یافت نشد.' });
    return;
  }
  res.json({ ok: true, voucher: updated });
});

let watchdogRecoveredCount = 0;
let lastWatchdogCheckAt: string | null = null;

// ==========================================
// Admin Protected Dashboard APIs
// ==========================================
app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const stats = db
    .prepare(
      `
      SELECT
        COALESCE(SUM(CASE WHEN status = 'COMPLETED' THEN amount_paid ELSE 0 END), 0) as totalRevenue,
        COALESCE(SUM(CASE WHEN status = 'COMPLETED' THEN supplier_cost ELSE 0 END), 0) as totalCost,
        COALESCE(SUM(CASE WHEN status = 'COMPLETED' THEN net_profit ELSE 0 END), 0) as totalNetProfit,
        COALESCE(SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END), 0) as completedOrders,
        COALESCE(SUM(CASE WHEN status = 'PENDING_PAYMENT' THEN 1 ELSE 0 END), 0) as pendingOrders,
        COALESCE(SUM(CASE WHEN status IN ('FAILED', 'NEEDS_REVIEW') THEN 1 ELSE 0 END), 0) as attentionOrders
      FROM orders
    `
    )
    .get() as {
    totalRevenue: number;
    totalCost: number;
    totalNetProfit: number;
    completedOrders: number;
    pendingOrders: number;
    attentionOrders: number;
  };

  const unreadAlerts = db
    .prepare(`SELECT COUNT(*) as cnt FROM admin_alerts WHERE is_read = 0`)
    .get() as { cnt: number };

  const availableAccountsCount = db
    .prepare(`SELECT COUNT(*) as cnt FROM stock_accounts WHERE status = 'AVAILABLE'`)
    .get() as { cnt: number };

  const clubMembersCount = db
    .prepare(`SELECT COUNT(*) as cnt FROM club_members`)
    .get() as { cnt: number };

  res.json({
    stats: {
      ...stats,
      unreadAlerts: unreadAlerts.cnt,
      availableAccountsCount: availableAccountsCount.cnt,
      clubMembersCount: clubMembersCount.cnt,
    },
    integrations: {
      bot: getBotStatus(),
      supplierConfigured: Boolean((process.env.SUPPLIER_API_URL || '').trim()),
      geminiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
      webhookSecretConfigured: Boolean((process.env.PAYMENT_WEBHOOK_SECRET || '').trim()),
      watchdogActive: true,
      watchdogRecoveredCount,
      lastWatchdogCheckAt,
    },
  });
});

app.get('/api/admin/products', requireAdmin, (_req, res) => {
  res.json({ products: getAdminProducts() });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const subtitle = typeof req.body?.subtitle === 'string' ? req.body.subtitle.trim() : '';
  const category = req.body?.category as ProductCategory;
  const productType = req.body?.productType as ProductType;
  const supplierCode =
    typeof req.body?.supplierCode === 'string' ? req.body.supplierCode.trim() : '';
  const gameName = typeof req.body?.gameName === 'string' ? req.body.gameName.trim() : '';
  const levelInfo = typeof req.body?.levelInfo === 'string' ? req.body.levelInfo.trim() : '';
  const priceToman = Number(req.body?.priceToman);
  const costToman = Number(req.body?.costToman);
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';

  if (!title || !['GIFTCARD', 'TOPUP', 'ACCOUNT'].includes(category)) {
    res.status(400).json({ error: 'عنوان و دسته‌بندی محصول الزامی است.' });
    return;
  }
  if (!['API_TOPUP', 'STOCK_ACCOUNT'].includes(productType)) {
    res.status(400).json({ error: 'نوع تحویل محصول نامعتبر است.' });
    return;
  }
  if (!Number.isFinite(priceToman) || priceToman <= 0 || !Number.isFinite(costToman) || costToman < 0) {
    res.status(400).json({ error: 'قیمت فروش و هزینه تامین باید اعداد معتبر باشند.' });
    return;
  }

  const defaultImage =
    productType === 'STOCK_ACCOUNT'
      ? '/src/assets/images/bright_account_emerald_1796893785740.jpg'
      : category === 'TOPUP'
        ? '/src/assets/images/bright_topup_coral_1796893785313.jpg'
        : '/src/assets/images/bright_giftcard_cobalt_1796893784087.jpg';

  const slug = `prod-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
  const info = db
    .prepare(
      `
      INSERT INTO products (
        slug, title, subtitle, category, product_type, supplier_code,
        game_name, level_info, price_toman, cost_toman, description, image_url, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `
    )
    .run(
      slug,
      title,
      subtitle || (productType === 'API_TOPUP' ? 'تحویل کد آنی API' : 'اکانت آماده انبار'),
      category,
      productType,
      supplierCode || slug.toUpperCase(),
      gameName || 'Gaming',
      levelInfo || 'تحویل آنی',
      Math.round(priceToman),
      Math.round(costToman),
      description || title,
      defaultImage
    );

  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

app.patch('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'شناسه محصول معتبر نیست.' });
    return;
  }
  const existing = getProductById(id);
  if (!existing) {
    res.status(404).json({ error: 'محصول یافت نشد.' });
    return;
  }

  const priceToman =
    req.body?.priceToman !== undefined ? Number(req.body.priceToman) : existing.price_toman;
  const costToman =
    req.body?.costToman !== undefined ? Number(req.body.costToman) : existing.cost_toman;
  const isActive =
    req.body?.isActive !== undefined ? (req.body.isActive ? 1 : 0) : existing.is_active;

  if (!Number.isFinite(priceToman) || priceToman <= 0 || !Number.isFinite(costToman) || costToman < 0) {
    res.status(400).json({ error: 'قیمت فروش باید مثبت و هزینه تامین باید عددی غیرمنفی باشد.' });
    return;
  }

  db.prepare(
    `UPDATE products SET price_toman = ?, cost_toman = ?, is_active = ? WHERE id = ?`
  ).run(Math.round(priceToman), Math.round(costToman), isActive, id);

  res.json({ ok: true });
});

app.get('/api/admin/stock', requireAdmin, (req, res) => {
  const productId = req.query.productId ? Number(req.query.productId) : null;
  const rows = productId
    ? db
        .prepare(
          `SELECT s.*, p.title as product_title
           FROM stock_accounts s
           JOIN products p ON p.id = s.product_id
           WHERE s.product_id = ?
           ORDER BY s.id DESC`
        )
        .all(productId)
    : db
        .prepare(
          `SELECT s.*, p.title as product_title
           FROM stock_accounts s
           JOIN products p ON p.id = s.product_id
           ORDER BY s.id DESC
           LIMIT 200`
        )
        .all();

  res.json({ stock: rows });
});

app.post('/api/admin/stock', requireAdmin, (req, res) => {
  const productId = Number(req.body?.productId);
  const rawBulk = typeof req.body?.credentialsText === 'string' ? req.body.credentialsText : '';
  const customCost = req.body?.costToman !== undefined ? Number(req.body.costToman) : null;

  const product = getProductById(productId);
  if (!product || product.product_type !== 'STOCK_ACCOUNT') {
    res.status(400).json({ error: 'محصول انتخاب‌شده باید از نوع اکانت آماده انبار باشد.' });
    return;
  }

  const lines = rawBulk
    .split(/\r?\n/)
    .map((line: string) => line.trim())
    .filter((line: string) => line.length > 0);

  if (lines.length === 0) {
    res.status(400).json({ error: 'حداقل یک اکانت وارد کنید.' });
    return;
  }

  const costToUse =
    customCost !== null && Number.isFinite(customCost) && customCost >= 0
      ? Math.round(customCost)
      : product.cost_toman;

  const insertStmt = db.prepare(
    `INSERT INTO stock_accounts (product_id, credential_payload, cost_toman, status) VALUES (?, ?, ?, 'AVAILABLE')`
  );

  const insertTx = db.transaction((items: string[]) => {
    for (const line of items) {
      insertStmt.run(productId, line, costToUse);
    }
  });

  insertTx(lines);
  res.status(201).json({ addedCount: lines.length });
});

app.delete('/api/admin/stock/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'شناسه انبار معتبر نیست.' });
    return;
  }
  const info = db
    .prepare(`DELETE FROM stock_accounts WHERE id = ? AND status = 'AVAILABLE'`)
    .run(id);
  if (info.changes === 0) {
    res.status(400).json({ error: 'فقط اکانت‌های آزاد (فروخته‌نشده) قابل حذف هستند.' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const orders = db.prepare(`SELECT * FROM orders ORDER BY created_at DESC LIMIT 200`).all();
  res.json({ orders });
});

app.post('/api/admin/orders/:orderId/retry', requireAdmin, async (req, res) => {
  const orderId = req.params.orderId.trim().toUpperCase();
  const order = getOrderById(orderId);
  if (!order) {
    res.status(404).json({ error: 'سفارش یافت نشد.' });
    return;
  }
  if (order.status === 'COMPLETED') {
    res.json({ ok: true, alreadyCompleted: true, deliveredItem: order.delivered_item });
    return;
  }

  const result = await fulfillOrder({
    orderId: order.id,
    amountPaid: order.amount_paid,
    paymentRef: order.payment_ref || `ADMIN-RETRY-${Date.now()}`,
  });
  res.status(result.statusCode).json(result.body);
});

app.patch('/api/admin/orders/:orderId/status', requireAdmin, (req, res) => {
  const orderId = req.params.orderId.trim().toUpperCase();
  const status = req.body?.status as OrderStatus;
  if (!['PENDING_PAYMENT', 'PAID_PROCESSING', 'COMPLETED', 'FAILED', 'NEEDS_REVIEW'].includes(status)) {
    res.status(400).json({ error: 'وضعیت سفارش نامعتبر است.' });
    return;
  }
  const info = db.prepare(`UPDATE orders SET status = ? WHERE id = ?`).run(status, orderId);
  if (info.changes === 0) {
    res.status(404).json({ error: 'سفارش یافت نشد.' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/admin/alerts', requireAdmin, (_req, res) => {
  const alerts = db.prepare(`SELECT * FROM admin_alerts ORDER BY id DESC LIMIT 100`).all();
  res.json({ alerts });
});

app.post('/api/admin/alerts/read-all', requireAdmin, (_req, res) => {
  db.prepare(`UPDATE admin_alerts SET is_read = 1 WHERE is_read = 0`).run();
  res.json({ ok: true });
});

app.post('/api/admin/test-alert', requireAdmin, async (_req, res) => {
  const msg = 'تست ارسال هشدار اضطراری از داشبورد مدیریت تک‌گیم با موفقیت انجام شد.';
  createAdminAlert({ level: 'INFO', title: 'تست سیستم هشدار', message: msg });
  const telegramSent = await alertAdminTelegram(msg);
  res.json({ ok: true, telegramSent });
});

// ==========================================
// Android TWA (Cafe Bazaar / Myket) Digital Asset Links & Config
// ==========================================
function getAndroidReleaseConfig() {
  const rows = db
    .prepare(`SELECT key, value FROM admin_config WHERE key LIKE 'android_%'`)
    .all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;

  return {
    packageId: map.android_package_id || process.env.ANDROID_PACKAGE_NAME || 'ir.takgame.store',
    host: map.android_host || 'yourdomain.com',
    appName: map.android_app_name || 'تک‌گیم',
    keyAlias: map.android_key_alias || 'takgame-release',
    sha256:
      map.android_sha256 ||
      process.env.ANDROID_SHA256_FINGERPRINT ||
      'AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99',
  };
}

app.get('/.well-known/assetlinks.json', (_req, res) => {
  const cfg = getAndroidReleaseConfig();
  const fingerprints = cfg.sha256
    .split(/[\n,]+/)
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);

  res.setHeader('Content-Type', 'application/json');
  res.json([
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: cfg.packageId,
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ]);
});

app.get('/api/admin/android-release', requireAdmin, (_req, res) => {
  res.json({ config: getAndroidReleaseConfig() });
});

app.post('/api/admin/android-release', requireAdmin, (req, res) => {
  const packageId = typeof req.body?.packageId === 'string' ? req.body.packageId.trim() : '';
  const host = typeof req.body?.host === 'string' ? req.body.host.trim() : '';
  const appName = typeof req.body?.appName === 'string' ? req.body.appName.trim() : '';
  const keyAlias = typeof req.body?.keyAlias === 'string' ? req.body.keyAlias.trim() : '';
  const sha256 = typeof req.body?.sha256 === 'string' ? req.body.sha256.trim().toUpperCase() : '';

  if (!packageId || !/^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/.test(packageId)) {
    res.status(400).json({ error: 'شناسه بسته اندروید معتبر نیست (مثلاً ir.takgame.store).' });
    return;
  }

  const upsert = db.prepare(
    `INSERT INTO admin_config (key, value, updated_at) VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  );

  db.transaction(() => {
    upsert.run('android_package_id', packageId);
    if (host) upsert.run('android_host', host.replace(/^https?:\/\//, '').replace(/\/.*$/, ''));
    if (appName) upsert.run('android_app_name', appName);
    if (keyAlias) upsert.run('android_key_alias', keyAlias);
    if (sha256) upsert.run('android_sha256', sha256);
  })();

  res.json({ ok: true, config: getAndroidReleaseConfig() });
});

// ==========================================
// Zero-Touch Self-Healing Watchdog (Every 60s)
// Automatically retries transient API_TOPUP failures
// ==========================================
let watchdogBusy = false;
async function runAutomationWatchdog() {
  if (watchdogBusy) return;
  watchdogBusy = true;
  try {
    lastWatchdogCheckAt = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const candidates = getAutoRetryCandidates();
    for (const order of candidates) {
      const result = await fulfillOrder({
        orderId: order.id,
        amountPaid: order.amount_paid,
        paymentRef: order.payment_ref || `AUTO-HEAL-${Date.now()}`,
      });
      if (result.statusCode === 200) {
        watchdogRecoveredCount += 1;
        createAdminAlert({
          level: 'INFO',
          title: 'بازیابی خودکار سفارش توسط سیستم',
          message: `سفارش ${order.id} پس از خطای موقت به‌صورت خودکار مجدداً پردازش و با موفقیت تحویل شد.`,
          orderId: order.id,
        });
      }
    }
  } catch (err) {
    console.error('[Watchdog Error]:', err);
  } finally {
    watchdogBusy = false;
  }
}

// Centralized JSON & error handling middleware (prevents stack trace leaks)
app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    res.status(400).json({ error: 'فرمت JSON بدنه درخواست نامعتبر است.' });
    return;
  }
  console.error('[Express Unhandled Error]:', err);
  res.status(500).json({ error: 'خطای داخلی سرور رخ داد.' });
});

// ==========================================
// Server Startup (Vite Dev or Static Prod)
// ==========================================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[TakGame Core] Server running on http://0.0.0.0:${PORT}`);
    startTelegramBot().catch((err) => console.error('[Telegram Bot Init Error]:', err));
    setInterval(() => {
      runAutomationWatchdog().catch(() => {});
    }, 60_000);
  });
}

startServer();
