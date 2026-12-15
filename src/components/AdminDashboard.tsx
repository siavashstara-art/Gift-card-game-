import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Crown,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  PackagePlus,
  Plus,
  RefreshCw,
  RotateCcw,
  Server,
  ShieldCheck,
  Sparkles,
  Trash2,
  Tv,
  Video,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  AdminAlertItem,
  AdminBlogPost,
  AdminCashPayoutVoucher,
  AdminGiftcardSellback,
  AdminOrder,
  AdminOverview,
  AdminProduct,
  ClubMemberProfile,
  ProductCategory,
  ProductType,
  StockAccountItem,
  StreamerPartner,
} from '../types';
import { ReleaseStudioPanel } from './ReleaseStudioPanel';

interface AdminDashboardProps {
  initialTab?:
    | 'overview'
    | 'inventory'
    | 'automation'
    | 'rewards'
    | 'blog'
    | 'release'
    | 'alerts'
    | 'ubuntu';
  onCatalogChanged: () => void;
}

const ORDER_STATUS_FA: Record<string, string> = {
  PENDING_PAYMENT: 'در انتظار پرداخت',
  PAID_PROCESSING: 'در حال پردازش',
  COMPLETED: 'تکمیل و تحویل‌شده',
  FAILED: 'خطا در اتوماسیون',
  NEEDS_REVIEW: 'نیازمند بررسی',
};

const UBUNTU_COMMANDS = `# ۱. نصب Node.js 20 و ابزارهای پایه روی سرور اوبونتو (Ubuntu 22.04 / 24.04)
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs build-essential nginx certbot python3-certbot-nginx

# ۲. نصب PM2 برای اجرای همیشگی و خودکار هسته مرکزی
sudo npm install -g pm2

# ۳. کلون کردن پروژه و نصب وابستگی‌ها
cd /var/www/takgame-store
npm install
npm run build

# ۴. ساخت فایل .env بر اساس .env.example
cp .env.example .env
nano .env
# در فایل .env مقادیر زیر را تنظیم کنید:
# GEMINI_API_KEY=...
# TELEGRAM_BOT_TOKEN=...
# ADMIN_TELEGRAM_CHAT_ID=...
# SUPPLIER_API_URL=...
# SUPPLIER_API_KEY=...
# PAYMENT_WEBHOOK_SECRET=...
# ADMIN_PASSCODE=...
# APP_URL=https://yourdomain.com

# ۵. اجرای دائمی سرور با PM2
pm2 start "npm run start" --name takgame-core
pm2 save
pm2 startup

# ۶. تنظیم Nginx Reverse Proxy روی پورت 3000 و فعال‌سازی SSL رایگان
# server {
#   listen 80;
#   server_name yourdomain.com;
#   location / {
#     proxy_pass http://127.0.0.1:3000;
#     proxy_http_version 1.1;
#     proxy_set_header Upgrade $http_upgrade;
#     proxy_set_header Connection 'upgrade';
#     proxy_set_header Host $host;
#     proxy_set_header X-Forwarded-Proto $scheme;
#   }
# }
sudo certbot --nginx -d yourdomain.com`;

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  initialTab = 'overview',
  onCatalogChanged,
}) => {
  const [authStatus, setAuthStatus] = useState<{
    loaded: boolean;
    configured: boolean;
    envOverride: boolean;
  }>({ loaded: false, configured: false, envOverride: false });

  const [token, setToken] = useState<string | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<
    'overview' | 'inventory' | 'automation' | 'rewards' | 'blog' | 'release' | 'alerts' | 'ubuntu'
  >(initialTab);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [stockItems, setStockItems] = useState<StockAccountItem[]>([]);
  const [alerts, setAlerts] = useState<AdminAlertItem[]>([]);
  const [clubMembers, setClubMembers] = useState<ClubMemberProfile[]>([]);
  const [blogPosts, setBlogPosts] = useState<AdminBlogPost[]>([]);
  const [sellbacks, setSellbacks] = useState<AdminGiftcardSellback[]>([]);
  const [cashouts, setCashouts] = useState<AdminCashPayoutVoucher[]>([]);
  const [streamers, setStreamers] = useState<StreamerPartner[]>([]);
  const [plotDrafts, setPlotDrafts] = useState<Record<number, string>>({});
  const [loadingData, setLoadingData] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const [envBotToken, setEnvBotToken] = useState('');
  const [envAdminChatId, setEnvAdminChatId] = useState('');
  const [envSupplierUrl, setEnvSupplierUrl] = useState('');
  const [envSupplierKey, setEnvSupplierKey] = useState('');
  const [envWebhookSecret, setEnvWebhookSecret] = useState('');
  const [envAppUrl, setEnvAppUrl] = useState('https://yourdomain.com');
  const [copiedEnv, setCopiedEnv] = useState(false);
  const [copiedUbuntu, setCopiedUbuntu] = useState(false);

  const [selectedStockProductId, setSelectedStockProductId] = useState<number>(0);
  const [bulkCredentialsText, setBulkCredentialsText] = useState('');
  const [bulkCostOverride, setBulkCostOverride] = useState('');

  const [newProdTitle, setNewProdTitle] = useState('');
  const [newProdGame, setNewProdGame] = useState('');
  const [newProdLevel, setNewProdLevel] = useState('');
  const [newProdCategory, setNewProdCategory] = useState<ProductCategory>('GIFTCARD');
  const [newProdType, setNewProdType] = useState<ProductType>('API_TOPUP');
  const [newProdSupplierCode, setNewProdSupplierCode] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdCost, setNewProdCost] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    fetch('/api/admin/auth-status')
      .then((r) => r.json())
      .then((d) =>
        setAuthStatus({
          loaded: true,
          configured: Boolean(d.configured),
          envOverride: Boolean(d.envOverride),
        })
      )
      .catch(() => setAuthStatus({ loaded: true, configured: true, envOverride: false }));
  }, []);

  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const res = await fetch(url, {
        ...options,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (res.status === 401) {
        setToken(null);
        throw new Error('نشست مدیریت منقضی شده است. دوباره وارد شوید.');
      }
      return res;
    },
    [token]
  );

  const loadAdminData = useCallback(async () => {
    if (!token) return;
    setLoadingData(true);
    try {
      const [ovRes, ordRes, prodRes, stockRes, alertRes, clubRes, blogRes, rewardsRes, streamRes] = await Promise.all([
        authFetch('/api/admin/overview'),
        authFetch('/api/admin/orders'),
        authFetch('/api/admin/products'),
        authFetch('/api/admin/stock'),
        authFetch('/api/admin/alerts'),
        authFetch('/api/admin/club/members'),
        authFetch('/api/admin/blog'),
        authFetch('/api/admin/rewards'),
        fetch('/api/streamers'),
      ]);

      const [ovData, ordData, prodData, stockData, alertData, clubData, blogData, rewardsData, streamData] = await Promise.all([
        ovRes.json(),
        ordRes.json(),
        prodRes.json(),
        stockRes.json(),
        alertRes.json(),
        clubRes.json(),
        blogRes.json(),
        rewardsRes.json(),
        streamRes.json(),
      ]);

      setOverview(ovData);
      setOrders(ordData.orders || []);
      const prods: AdminProduct[] = prodData.products || [];
      setProducts(prods);
      const firstStockProd = prods.find((p) => p.product_type === 'STOCK_ACCOUNT');
      if (firstStockProd && selectedStockProductId === 0) {
        setSelectedStockProductId(firstStockProd.id);
      }
      setStockItems(stockData.stock || []);
      setAlerts(alertData.alerts || []);
      const members: ClubMemberProfile[] = clubData.members || [];
      setClubMembers(members);
      setBlogPosts(blogData.posts || []);
      setSellbacks(rewardsData.sellbacks || []);
      setCashouts(rewardsData.cashouts || []);
      setStreamers(streamData.streamers || []);
      const drafts: Record<number, string> = {};
      for (const m of members) {
        drafts[m.id] = m.tavana_plot_code || '';
      }
      setPlotDrafts(drafts);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'خطا در بارگذاری اطلاعات');
    } finally {
      setLoadingData(false);
    }
  }, [token, authFetch, selectedStockProductId]);

  useEffect(() => {
    if (token) {
      loadAdminData();
    }
  }, [token, loadAdminData]);

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    const endpoint = authStatus.configured ? '/api/admin/login' : '/api/admin/setup';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'خطا در احراز هویت');
      }
      setToken(data.token);
      setPasscodeInput('');
      setAuthStatus((prev) => ({ ...prev, configured: true }));
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'خطا در ورود');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleBulkStockSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedStockProductId || !bulkCredentialsText.trim()) return;
    setActionMessage(null);
    try {
      const res = await authFetch('/api/admin/stock', {
        method: 'POST',
        body: JSON.stringify({
          productId: selectedStockProductId,
          credentialsText: bulkCredentialsText,
          costToman: bulkCostOverride ? Number(bulkCostOverride) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در افزودن به انبار');
      setBulkCredentialsText('');
      setBulkCostOverride('');
      setActionMessage(`${data.addedCount.toLocaleString('fa-IR')} اکانت جدید به انبار اضافه شد.`);
      await loadAdminData();
      onCatalogChanged();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'خطا در ذخیره انبار');
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setActionMessage(null);
    try {
      const res = await authFetch('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          title: newProdTitle,
          gameName: newProdGame,
          levelInfo: newProdLevel,
          category: newProdCategory,
          productType: newProdType,
          supplierCode: newProdSupplierCode,
          priceToman: Number(newProdPrice),
          costToman: Number(newProdCost),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در ثبت محصول');
      setNewProdTitle('');
      setNewProdGame('');
      setNewProdLevel('');
      setNewProdSupplierCode('');
      setNewProdPrice('');
      setNewProdCost('');
      setActionMessage('محصول جدید با موفقیت به کاتالوگ اضافه شد.');
      await loadAdminData();
      onCatalogChanged();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'خطا در ثبت محصول');
    }
  }

  async function handleDeleteStock(stockId: number) {
    try {
      const res = await authFetch(`/api/admin/stock/${stockId}`, { method: 'DELETE' });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'حذف انجام نشد');
      }
      await loadAdminData();
      onCatalogChanged();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'خطا در حذف');
    }
  }

  async function handleToggleProductActive(product: AdminProduct) {
    setActionMessage(null);
    try {
      const res = await authFetch(`/api/admin/products/${product.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !product.is_active }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'تغییر وضعیت محصول انجام نشد');
      }
      await loadAdminData();
      onCatalogChanged();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'خطا در بروزرسانی محصول');
    }
  }

  async function handleMarkAllAlertsRead() {
    setActionMessage(null);
    try {
      const res = await authFetch('/api/admin/alerts/read-all', { method: 'POST' });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'علامت‌گذاری انجام نشد');
      }
      await loadAdminData();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'خطا در بروزرسانی هشدارها');
    }
  }

  async function handleSendTestAlert() {
    setActionMessage(null);
    try {
      const res = await authFetch('/api/admin/test-alert', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'ارسال هشدار ناموفق بود');
      }
      setActionMessage(
        data.telegramSent
          ? 'هشدار آزمایشی در داشبورد ثبت و به تلگرام ادمین ارسال شد.'
          : 'هشدار آزمایشی در داشبورد ثبت شد (برای ارسال به تلگرام، TELEGRAM_BOT_TOKEN و ADMIN_TELEGRAM_CHAT_ID را در تنظیمات سرور قرار دهید).'
      );
      await loadAdminData();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'خطا در ارسال هشدار آزمایشی');
    }
  }

  async function handleRetryOrder(orderId: string) {
    setActionMessage(null);
    try {
      const res = await authFetch(`/api/admin/orders/${encodeURIComponent(orderId)}/retry`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'تلاش مجدد ناموفق بود');
      }
      setActionMessage(`سفارش ${orderId} با موفقیت پردازش و تحویل داده شد.`);
      await loadAdminData();
      onCatalogChanged();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'خطا در پردازش مجدد سفارش');
    }
  }

  async function handleGrantMonthAll() {
    setActionMessage(null);
    try {
      const res = await authFetch('/api/admin/club/grant-month-all', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'ثبت ستاره ماه جدید انجام نشد');
      }
      setActionMessage(
        `۱ ستاره ماه جدید بدون نیاز به کدنویسی برای همه ${Number(
          data.updatedCount || 0
        ).toLocaleString('fa-IR')} عضو باشگاه ثبت شد.`
      );
      await loadAdminData();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'خطا در ثبت ستاره ماهانه');
    }
  }

  async function handleUpdateClubMember(memberId: number, addMonths: number) {
    setActionMessage(null);
    try {
      const res = await authFetch(`/api/admin/club/members/${memberId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          addMonths,
          tavanaPlotCode: plotDrafts[memberId] ?? '',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'ذخیره اطلاعات عضو انجام نشد');
      }
      if (data.member) {
        setActionMessage(`وضعیت ${data.member.member_name} و کد زمین متاورس ذخیره شد.`);
        await loadAdminData();
      }
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'خطا در بروزرسانی عضو باشگاه');
    }
  }

  async function handleModerateBlog(postId: number, status: 'PUBLISHED' | 'REJECTED') {
    setActionMessage(null);
    try {
      const res = await authFetch(`/api/admin/blog/${postId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'تغییر وضعیت مقاله انجام نشد');
      }
      if (status === 'PUBLISHED') {
        setActionMessage(
          data.expGrantedToMember
            ? 'مقاله در وبلاگ عمومی چاپ شد و ۴۰ امتیاز EXP به پروفایل نویسنده در لیگ‌فان اضافه گردید.'
            : 'مقاله با موفقیت انتخاب و در وبلاگ عمومی چاپ شد.'
        );
      } else {
        setActionMessage('مقاله در وضعیت ردشده قرار گرفت.');
      }
      await loadAdminData();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'خطا در بررسی مقاله وبلاگ');
    }
  }

  async function handleDeleteBlog(postId: number) {
    setActionMessage(null);
    try {
      const res = await authFetch(`/api/admin/blog/${postId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'حذف مقاله انجام نشد');
      }
      setActionMessage('مقاله از وبلاگ حذف شد.');
      await loadAdminData();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'خطا در حذف مقاله');
    }
  }

  async function handleModerateSellback(sellbackId: number, status: 'APPROVED_PAID' | 'REJECTED') {
    setActionMessage(null);
    try {
      const res = await authFetch(`/api/admin/sellbacks/${sellbackId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'تغییر وضعیت کد ارسالی انجام نشد');
      }
      setActionMessage(
        status === 'APPROVED_PAID'
          ? 'کد تایید و در وضعیت تسویه‌شده ثبت گردید.'
          : 'درخواست فروش رد شد و سهمیه ۵۰ دلاری به کاربر برگشت داده شد.'
      );
      await loadAdminData();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'خطا در بررسی کد ارسالی');
    }
  }

  async function handleMarkCashoutPaid(voucherId: number) {
    setActionMessage(null);
    try {
      const res = await authFetch(`/api/admin/vouchers/${voucherId}/pay`, { method: 'PATCH' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'ثبت واریز انجام نشد');
      }
      setActionMessage('درخواست واریز نقدی ۱۰۰ هزار تومان با موفقیت تسویه شد.');
      await loadAdminData();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'خطا در ثبت تسویه نقدی');
    }
  }

  async function handleModerateStreamer(id: number, status: 'ACTIVE' | 'PAUSED' | 'PENDING') {
    setActionMessage(null);
    try {
      const res = await authFetch(`/api/admin/streamers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در تغییر وضعیت استریمر');
      setActionMessage(
        `وضعیت استریمر به «${status === 'ACTIVE' ? 'تایید و فعال' : status === 'PAUSED' ? 'متوقف' : 'در انتظار'}» به‌روزرسانی شد.`
      );
      await loadAdminData();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'خطا در ثبت وضعیت استریمر');
    }
  }

  function buildGeneratedEnv(): string {
    return [
      `APP_URL="${envAppUrl.trim() || 'https://yourdomain.com'}"`,
      `GEMINI_API_KEY="کلید_جمینی_شما"`,
      `TELEGRAM_BOT_TOKEN="${envBotToken.trim()}"`,
      `ADMIN_TELEGRAM_CHAT_ID="${envAdminChatId.trim()}"`,
      `SUPPLIER_API_URL="${envSupplierUrl.trim()}"`,
      `SUPPLIER_API_KEY="${envSupplierKey.trim()}"`,
      `PAYMENT_WEBHOOK_SECRET="${envWebhookSecret.trim()}"`,
    ].join('\n');
  }

  function handleCopyEnv() {
    navigator.clipboard.writeText(buildGeneratedEnv());
    setCopiedEnv(true);
    setTimeout(() => setCopiedEnv(false), 2000);
  }

  function handleCopyUbuntu() {
    navigator.clipboard.writeText(UBUNTU_COMMANDS);
    setCopiedUbuntu(true);
    setTimeout(() => setCopiedUbuntu(false), 2000);
  }

  if (!token && tab === 'ubuntu') {
    return (
      <section className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              راهنمای نصب سرور اوبونتو و ساختار پروژه
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              دستورالعمل قدم‌به‌قدم اجرای هسته مرکزی Node.js، دیتابیس SQLite، ربات تلگرام و درگاه پرداخت روی VPS اوبونتو
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTab('overview')}
            className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer whitespace-nowrap shrink-0"
          >
            ورود به پنل مدیریت
          </button>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-3">
              ساختار پوشه‌بندی هسته یکپارچه
            </h2>
            <pre
              dir="ltr"
              className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-900 p-4 font-mono-tabular text-xs leading-relaxed text-slate-100"
            >{`takgame-automation/
├── server.ts            # هسته Express + وب‌هوک درگاه + APIهای مدیریت و فروشگاه
├── server/
│   ├── db.ts            # دیتابیس SQLite (سفارش‌ها، محصولات، انبار قفل‌شونده اکانت)
│   ├── bot.ts           # ربات تلگرام Telegraf (منوی شیشه‌ای، لینک پرداخت، تحویل پی‌وی)
│   └── ai.ts            # پشتیبان هوشمند Gemini 2.5 Flash با دسترسی خواندنی سفارش
├── src/
│   ├── App.tsx          # ویترین فروشگاه RTL روشن و چشم‌نواز
│   └── components/      # سبد/درگاه آنی، چت هوش مصنوعی و داشبورد مدیریت یک‌نفره
├── data/store.db        # فایل دیتابیس SQLite (تولید خودکار در اولین اجرا)
├── .env.example         # الگوی کلیدهای محرمانه سرور
└── package.json`}</pre>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-3">
              دستورات نصب و راه‌اندازی روی Ubuntu VPS
            </h2>
            <pre
              dir="ltr"
              className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-900 p-4 font-mono-tabular text-xs leading-relaxed text-emerald-300"
            >
              {UBUNTU_COMMANDS}
            </pre>
          </div>
        </div>
      </section>
    );
  }

  if (!token) {
    return (
      <section className="mx-auto max-w-md px-6 py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.1)]">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              {authStatus.configured ? (
                <Lock className="h-5 w-5" />
              ) : (
                <KeyRound className="h-5 w-5" />
              )}
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                {authStatus.configured
                  ? 'ورود به پنل مدیریت یک‌نفره'
                  : 'راه‌اندازی اولیه رمز عبور مدیر'}
              </h1>
              <p className="text-xs text-slate-500">
                {authStatus.configured
                  ? 'برای مشاهده سود خالص، انبار اکانت و هشدارها وارد شوید.'
                  : 'این فروشگاه هنوز رمز عبور مدیر ندارد. یک رمز امن (حداقل ۶ کاراکتر) تعیین کنید.'}
              </p>
            </div>
          </div>

          {!authStatus.loaded ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                  {authError}
                </div>
              )}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  {authStatus.configured ? 'رمز عبور مدیریت' : 'تعیین رمز عبور مدیریت'}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  dir="ltr"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 text-left focus:border-blue-600 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 cursor-pointer"
              >
                {authLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{authStatus.configured ? 'ورود به داشبورد' : 'ثبت رمز و ورود'}</span>
              </button>
            </form>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-6 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            داشبورد مدیریت یک‌نفره و انبار دیجیتال
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            مدیریت متمرکز کانال وب و ربات تلگرام · محاسبه خودکار سود خالص
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            {(
              [
                ['overview', 'گزارش مالی و سفارش‌ها'],
                ['inventory', 'انبار اکانت و محصولات'],
                ['automation', 'اتوماسیون یک‌نفره و لیگ‌فان'],
                [
                  'rewards',
                  `خرید کد ۵۰$ و نقدی (${
                    sellbacks.filter((s) => s.status === 'PENDING').length +
                    cashouts.filter((c) => c.status === 'PENDING_PAYOUT').length
                  })`,
                ],
                ['blog', `وبلاگ و چاپ منتخبان (${blogPosts.filter((p) => p.status === 'PENDING').length})`],
                ['release', 'بازارچه، مایکت و آپارات'],
                ['alerts', `هشدارها (${overview?.stats.unreadAlerts ?? 0})`],
                ['ubuntu', 'نصب بدون کدنویسی روی سرور'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  tab === key
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={loadAdminData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>بروزرسانی</span>
          </button>

          <button
            type="button"
            onClick={() => setToken(null)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {actionMessage && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{actionMessage}</span>
          <button
            type="button"
            onClick={() => setActionMessage(null)}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer"
          >
            بستن
          </button>
        </div>
      )}

      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="text-xs font-medium text-slate-500">
                سود خالص کل (پس از کسر هزینه تامین)
              </div>
              <div className="mt-2 text-2xl font-extrabold text-emerald-600 tabular-nums">
                {(overview?.stats.totalNetProfit ?? 0).toLocaleString('fa-IR')}{' '}
                <span className="text-xs font-normal text-slate-500">تومان</span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="text-xs font-medium text-slate-500">فروش کل تکمیل‌شده</div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">
                {(overview?.stats.totalRevenue ?? 0).toLocaleString('fa-IR')}{' '}
                <span className="text-xs font-normal text-slate-500">تومان</span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="text-xs font-medium text-slate-500">
                سفارش‌های تحویل‌داده / در انتظار
              </div>
              <div className="mt-2 text-2xl font-extrabold text-blue-600 tabular-nums">
                {(overview?.stats.completedOrders ?? 0).toLocaleString('fa-IR')}{' '}
                <span className="text-sm font-normal text-slate-400">
                  / {(overview?.stats.pendingOrders ?? 0).toLocaleString('fa-IR')} در انتظار
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="text-xs font-medium text-slate-500">موجودی اکانت‌های آزاد انبار</div>
              <div className="mt-2 text-2xl font-extrabold text-[#E84A27] tabular-nums">
                {(overview?.stats.availableAccountsCount ?? 0).toLocaleString('fa-IR')}{' '}
                <span className="text-xs font-normal text-slate-500">اکانت آماده</span>
              </div>
            </div>
          </div>

          {overview && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 rounded-2xl border border-slate-200 bg-white p-4 text-xs shadow-sm">
              <div className="flex items-center justify-between px-2">
                <span className="text-slate-500">ربات تلگرام Telegraf</span>
                <span
                  className={`font-semibold ${
                    overview.integrations.bot.running ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                >
                  {overview.integrations.bot.running
                    ? `فعال (@${overview.integrations.bot.username})`
                    : 'نیازمند TELEGRAM_BOT_TOKEN'}
                </span>
              </div>
              <div className="flex items-center justify-between px-2">
                <span className="text-slate-500">وب‌سرویس تامین‌کننده</span>
                <span
                  className={`font-semibold ${
                    overview.integrations.supplierConfigured ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                >
                  {overview.integrations.supplierConfigured
                    ? 'متصل به API واقعی'
                    : 'حالت آزمایشی (Sandbox)'}
                </span>
              </div>
              <div className="flex items-center justify-between px-2">
                <span className="text-slate-500">پشتیبان Gemini 2.5 Flash</span>
                <span
                  className={`font-semibold ${
                    overview.integrations.geminiConfigured ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {overview.integrations.geminiConfigured ? 'متصل و آماده' : 'کلید API تنظیم نشده'}
                </span>
              </div>
              <div className="flex items-center justify-between px-2">
                <span className="text-slate-500">موتور خودترمیمی (Watchdog)</span>
                <span className="font-semibold text-emerald-600">
                  فعال · بازیابی خودکار: {(overview.integrations.watchdogRecoveredCount ?? 0).toLocaleString('fa-IR')}
                </span>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4 flex items-center justify-between bg-slate-50/70">
              <h2 className="text-sm font-bold text-slate-900">
                دفتر کل سفارش‌ها و محاسبه سود خالص
              </h2>
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                {orders.length.toLocaleString('fa-IR')} تراکنش
              </span>
            </div>

            {orders.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                هنوز سفارشی ثبت نشده است.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">شناسه</th>
                      <th className="px-4 py-3 font-semibold">محصول</th>
                      <th className="px-4 py-3 font-semibold">کانال / خریدار</th>
                      <th className="px-4 py-3 font-semibold">وضعیت</th>
                      <th className="px-4 py-3 font-semibold text-left">فروش (تومان)</th>
                      <th className="px-4 py-3 font-semibold text-left">تامین (تومان)</th>
                      <th className="px-4 py-3 font-semibold text-left">سود خالص</th>
                      <th className="px-4 py-3 font-semibold">عملیات اتوماسیون</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.map((o) => (
                      <tr key={o.id} className="hover:bg-blue-50/30">
                        <td className="px-4 py-3 font-mono-tabular font-medium text-slate-900 whitespace-nowrap">
                          {o.id}
                        </td>
                        <td className="px-4 py-3 text-slate-800">
                          <div className="font-semibold">{o.product_title}</div>
                          <div className="text-[11px] text-slate-500">
                            {o.product_type === 'API_TOPUP' ? 'تحویل API' : 'انبار اکانت'} ·{' '}
                            {o.completed_at || o.created_at}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          <div>{o.channel === 'TELEGRAM' ? 'تلگرام' : 'وب‌سایت'}</div>
                          <div className="text-[11px] text-slate-500" dir="ltr">
                            {o.customer_contact}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={
                              o.status === 'COMPLETED'
                                ? 'text-emerald-600 font-semibold'
                                : o.status === 'PENDING_PAYMENT'
                                  ? 'text-amber-600 font-semibold'
                                  : 'text-rose-600 font-semibold'
                            }
                          >
                            {ORDER_STATUS_FA[o.status] || o.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-left font-mono-tabular text-slate-900">
                          {o.amount_paid.toLocaleString('fa-IR')}
                        </td>
                        <td className="px-4 py-3 text-left font-mono-tabular text-slate-500">
                          {o.supplier_cost.toLocaleString('fa-IR')}
                        </td>
                        <td className="px-4 py-3 text-left font-mono-tabular font-bold text-emerald-600">
                          {o.status === 'COMPLETED'
                            ? `+${o.net_profit.toLocaleString('fa-IR')}`
                            : '—'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {(o.status === 'FAILED' ||
                            o.status === 'NEEDS_REVIEW' ||
                            o.status === 'PAID_PROCESSING') && (
                            <button
                              type="button"
                              onClick={() => handleRetryOrder(o.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100 cursor-pointer"
                            >
                              <RotateCcw className="h-3 w-3" />
                              <span>تحویل مجدد</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Streamer Affiliate Partner Network Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <Video className="h-5 w-5 text-indigo-600" />
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    شبکه استریمرها و همکاران تولید محتوا (Rev-Share ۵٪ بدون پیش‌پرداخت)
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    استریمرهای آپارات، یوتیوب و توییچ به ازای خریدهای واقعی ۵٪ پورسانت نقدی دریافت می‌کنند. بدون ریسک مالی اولیه برای بنیان‌گذار.
                  </p>
                </div>
              </div>
              <div className="text-xs font-bold text-slate-600 tabular-nums">
                {streamers.length.toLocaleString('fa-IR')} استریمر ثبت‌شده
              </div>
            </div>

            {streamers.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">
                هنوز استریمری درخواست همکاری ثبت نکرده است.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">استریمر / کانال</th>
                      <th className="px-4 py-3 font-semibold">پلتفرم</th>
                      <th className="px-4 py-3 font-semibold">کد تخفیف اختصاصی</th>
                      <th className="px-4 py-3 font-semibold">سفارش‌های معرفی‌شده</th>
                      <th className="px-4 py-3 font-semibold">مجموع پورسانت کسب‌شده</th>
                      <th className="px-4 py-3 font-semibold">وضعیت / اقدام</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {streamers.map((st) => (
                      <tr key={st.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{st.streamer_name}</div>
                          <a
                            href={st.channel_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-blue-600 hover:underline truncate max-w-xs block font-mono-tabular"
                            dir="ltr"
                          >
                            {st.channel_url}
                          </a>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                              st.channel_platform === 'APARAT'
                                ? 'bg-pink-50 text-pink-700'
                                : st.channel_platform === 'YOUTUBE'
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-purple-50 text-purple-700'
                            }`}
                          >
                            {st.channel_platform === 'APARAT' ? 'آپارات' : st.channel_platform === 'YOUTUBE' ? 'یوتیوب' : 'توییچ'}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono-tabular font-bold text-indigo-700" dir="ltr">
                          {st.promo_code}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-800 tabular-nums">
                          {st.total_referred_orders.toLocaleString('fa-IR')} سفارش
                        </td>
                        <td className="px-4 py-3 font-extrabold text-emerald-600 tabular-nums">
                          {st.total_earned_toman.toLocaleString('fa-IR')} تومان
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[11px] font-bold ${
                                st.status === 'ACTIVE'
                                  ? 'text-emerald-700'
                                  : st.status === 'PENDING'
                                    ? 'text-amber-600'
                                    : 'text-slate-400'
                              }`}
                            >
                              {st.status === 'ACTIVE' ? 'فعال' : st.status === 'PENDING' ? 'در انتظار' : 'متوقف'}
                            </span>
                            {st.status !== 'ACTIVE' && (
                              <button
                                type="button"
                                onClick={() => handleModerateStreamer(st.id, 'ACTIVE')}
                                className="rounded bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                              >
                                تایید
                              </button>
                            )}
                            {st.status !== 'PAUSED' && (
                              <button
                                type="button"
                                onClick={() => handleModerateStreamer(st.id, 'PAUSED')}
                                className="rounded bg-slate-200 px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-300 cursor-pointer"
                              >
                                تعلیق
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'inventory' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <form
              onSubmit={handleBulkStockSubmit}
              className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <PackagePlus className="h-4 w-4 text-blue-600" />
                <span>افزودن اکانت آماده به انبار (تکی یا گروهی)</span>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  انتخاب محصول انباری
                </label>
                <select
                  value={selectedStockProductId}
                  onChange={(e) => setSelectedStockProductId(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {products
                    .filter((p) => p.product_type === 'STOCK_ACCOUNT')
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} (آزاد: {p.available_stock})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  مشخصات اکانت‌ها (هر خط یک اکانت کامل — ایمیل، رمز، کد بکاپ)
                </label>
                <textarea
                  rows={4}
                  required
                  dir="ltr"
                  value={bulkCredentialsText}
                  onChange={(e) => setBulkCredentialsText(e.target.value)}
                  placeholder="Email: user1@mail.com | Pass: Pass123! | Backup: 9910-2211"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono-tabular text-xs text-slate-900 text-left placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  هزینه خرید این دسته از تامین‌کننده به تومان (اختیاری)
                </label>
                <input
                  type="number"
                  dir="ltr"
                  value={bulkCostOverride}
                  onChange={(e) => setBulkCostOverride(e.target.value)}
                  placeholder="در صورت خالی بودن، قیمت خرید پایه محصول لحاظ می‌شود"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 text-left placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
              >
                ذخیره در انبار دیجیتال
              </button>
            </form>

            <form
              onSubmit={handleCreateProduct}
              className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3.5 shadow-sm"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Plus className="h-4 w-4 text-emerald-600" />
                <span>افزودن محصول جدید به فروشگاه</span>
              </div>

              <input
                type="text"
                required
                value={newProdTitle}
                onChange={(e) => setNewProdTitle(e.target.value)}
                placeholder="عنوان محصول (مثلاً گیفت‌کارت ۱۰ دلاری استیم)"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={newProdGame}
                  onChange={(e) => setNewProdGame(e.target.value)}
                  placeholder="نام بازی / پلتفرم"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
                <input
                  type="text"
                  value={newProdLevel}
                  onChange={(e) => setNewProdLevel(e.target.value)}
                  placeholder="سطح یا ویژگی (مثلاً لول ۱۵۰)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={newProdCategory}
                  onChange={(e) => setNewProdCategory(e.target.value as ProductCategory)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                >
                  <option value="GIFTCARD">گیفت‌کارت</option>
                  <option value="TOPUP">شارژ درون‌برنامه‌ای</option>
                  <option value="ACCOUNT">اکانت آماده بازی</option>
                </select>
                <select
                  value={newProdType}
                  onChange={(e) => setNewProdType(e.target.value as ProductType)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                >
                  <option value="API_TOPUP">تحویل از API تامین‌کننده</option>
                  <option value="STOCK_ACCOUNT">برداشت از انبار دیتابیس</option>
                </select>
              </div>

              {newProdType === 'API_TOPUP' && (
                <input
                  type="text"
                  dir="ltr"
                  value={newProdSupplierCode}
                  onChange={(e) => setNewProdSupplierCode(e.target.value)}
                  placeholder="کد محصول در API تامین‌کننده (مثلاً STEAM_USD_10)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono-tabular text-xs text-slate-900 text-left placeholder:text-slate-400"
                />
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  required
                  dir="ltr"
                  value={newProdPrice}
                  onChange={(e) => setNewProdPrice(e.target.value)}
                  placeholder="قیمت فروش به مشتری (تومان)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 text-left placeholder:text-slate-400"
                />
                <input
                  type="number"
                  required
                  dir="ltr"
                  value={newProdCost}
                  onChange={(e) => setNewProdCost(e.target.value)}
                  placeholder="قیمت خرید از تامین‌کننده (مخفی)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 text-left placeholder:text-slate-400"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
              >
                ثبت محصول در فروشگاه
              </button>
            </form>
          </div>

          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
              <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
                <h2 className="text-sm font-bold text-slate-900">
                  کاتالوگ محصولات و حاشیه سود (هزینه تامین مخفی از مشتری)
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">محصول</th>
                      <th className="px-4 py-3 font-semibold">نوع تحویل</th>
                      <th className="px-4 py-3 font-semibold text-left">فروش</th>
                      <th className="px-4 py-3 font-semibold text-left">خرید تامین‌کننده</th>
                      <th className="px-4 py-3 font-semibold text-left">سود واحد</th>
                      <th className="px-4 py-3 font-semibold">وضعیت</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map((p) => (
                      <tr key={p.id} className="hover:bg-blue-50/30">
                        <td className="px-4 py-3 text-slate-900">
                          <div className="font-semibold">{p.title}</div>
                          <div className="text-[11px] text-slate-500">
                            {p.product_type === 'STOCK_ACCOUNT'
                              ? `انبار آزاد: ${p.available_stock} · فروخته: ${p.sold_stock}`
                              : `کد تامین‌کننده: ${p.supplier_code}`}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {p.product_type === 'API_TOPUP' ? 'API آنی' : 'انبار اکانت'}
                        </td>
                        <td className="px-4 py-3 text-left font-mono-tabular text-slate-900">
                          {p.price_toman.toLocaleString('fa-IR')}
                        </td>
                        <td className="px-4 py-3 text-left font-mono-tabular text-slate-500">
                          {p.cost_toman.toLocaleString('fa-IR')}
                        </td>
                        <td className="px-4 py-3 text-left font-mono-tabular font-bold text-emerald-600">
                          +{(p.price_toman - p.cost_toman).toLocaleString('fa-IR')}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleToggleProductActive(p)}
                            className={`text-xs font-semibold cursor-pointer ${
                              p.is_active ? 'text-emerald-600' : 'text-slate-400'
                            }`}
                          >
                            {p.is_active ? 'فعال (مخفی‌سازی)' : 'غیرفعال (فعالسازی)'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
              <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
                <h2 className="text-sm font-bold text-slate-900">
                  محتوای انبار اکانت‌های آماده (جدول stock_accounts)
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">محصول</th>
                      <th className="px-4 py-3 font-semibold">اطلاعات ورود</th>
                      <th className="px-4 py-3 font-semibold">وضعیت</th>
                      <th className="px-4 py-3 font-semibold">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stockItems.map((s) => (
                      <tr key={s.id} className="hover:bg-blue-50/30">
                        <td className="px-4 py-3 text-slate-800 font-medium">{s.product_title}</td>
                        <td
                          dir="ltr"
                          className="px-4 py-3 font-mono-tabular text-[11px] text-slate-600 max-w-xs truncate"
                        >
                          {s.credential_payload}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {s.status === 'AVAILABLE' ? (
                            <span className="font-semibold text-emerald-600">آزاد برای فروش</span>
                          ) : (
                            <span className="text-slate-500">فروخته‌شده ({s.order_id})</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {s.status === 'AVAILABLE' && (
                            <button
                              type="button"
                              onClick={() => handleDeleteStock(s.id)}
                              aria-label="حذف از انبار"
                              className="text-rose-600 hover:text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'alerts' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900">
              هشدارهای اضطراری سیستم (اتمام موجودی، خطای API، گزارش خرابی اکانت)
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSendTestAlert}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A36] px-3.5 py-2 text-xs font-bold text-white hover:brightness-105 cursor-pointer"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>ارسال هشدار آزمایشی به تلگرام مدیر</span>
              </button>
              <button
                type="button"
                onClick={handleMarkAllAlertsRead}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>علامت‌گذاری همه به عنوان خوانده‌شده</span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-sm">
            {alerts.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                هیچ هشداری ثبت نشده است.
              </div>
            ) : (
              alerts.map((a) => (
                <div key={a.id} className="flex items-start justify-between gap-4 p-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle
                      className={`h-5 w-5 shrink-0 mt-0.5 ${
                        a.level === 'CRITICAL'
                          ? 'text-rose-600'
                          : a.level === 'WARNING'
                            ? 'text-amber-600'
                            : 'text-emerald-600'
                      }`}
                    />
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {a.title}
                        {!a.is_read && (
                          <span className="mr-2 text-xs font-semibold text-[#FF5A36]">· جدید</span>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{a.message}</p>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-slate-400 whitespace-nowrap">
                    {a.created_at}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'automation' && (
        <div className="space-y-6">
          {/* Solo-Operator Army Telemetry Summary */}
          <div className="rounded-2xl border border-blue-200/80 bg-gradient-to-l from-white via-blue-50/40 to-emerald-50/40 p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-bold text-blue-600">
                  <ShieldCheck className="h-4 w-4" />
                  <span>حالت ارتش یک‌نفره (Zero-Touch Autonomous Mode)</span>
                </div>
                <h2 className="mt-1 text-lg font-extrabold text-slate-900">
                  ۶ ربات و ماژول خودکار جایگزین تیم پشتیبانی، فروش، انبارداری و تبلیغات
                </h2>
                <p className="mt-1 text-xs leading-6 text-slate-600">
                  بدون نیاز به استخدام یا نوشتن حتی یک خط کد، سیستم ۲۴ ساعته سفارش‌ها را تحویل می‌دهد، خطاهای موقت API را هر ۶۰ ثانیه خودکار بازیابی می‌کند و از طریق لینک دعوت لیگ‌فان مشتری جدید می‌آورد.
                </p>
              </div>
              <button
                type="button"
                onClick={handleGrantMonthAll}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-[#FF5A36] to-[#FF7849] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:brightness-105 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-4 w-4" />
                <span>ثبت ماه جدید (+۱ ستاره برای همه اعضا)</span>
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="font-bold text-slate-900">۱. تحویل آنی API و قفل اتمیک انبار</div>
                <div className="mt-1 text-slate-600">
                  محافظت همزمان در برابر فروش تکراری با تراکنش SQLite WAL و هشدار خودکار اتمام موجودی.
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="font-bold text-slate-900">۲. خودترمیمی سفارش‌های خطادار (Watchdog)</div>
                <div className="mt-1 text-slate-600">
                  بررسی هر ۶۰ ثانیه سفارش‌های API ناموفق و تحویل مجدد خودکار پس از رفع اختلال تامین‌کننده.
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="font-bold text-slate-900">۳. ربات تلگرام + پشتیبان ۲۴ ساعته Gemini</div>
                <div className="mt-1 text-slate-600">
                  پاسخ‌گویی آنی در وب و تلگرام همراه با ارجاع فوری تیکت‌های خرابی اکانت به تلگرام شما.
                </div>
              </div>
            </div>
          </div>

          {/* Transparent Real vs Sandbox Capability Report */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">
              گزارش شفافیت اتوماسیون و وضعیت واقعی / آزمایشی
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              تفکیک دقیق قابلیت‌هایی که هم‌اکنون روی هسته مرکزی به‌صورت واقعی کار می‌کنند و سرویس‌هایی که برای فروش تجاری نیازمند اتصال کلیدهای اختصاصی شما هستند:
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
                <div className="font-bold text-emerald-900">
                  عملیاتی و واقعی همین لحظه (Production Core)
                </div>
                <ul className="space-y-1.5 text-emerald-900/90 list-disc list-inside leading-relaxed">
                  <li>قفل اتمیک سفارش‌ها و انبار اکانت در SQLite WAL بدون فروش همزمان تکراری</li>
                  <li>محاسبه خودکار فروش، هزینه تامین و سود خالص در پنل تک‌نفره</li>
                  <li>باشگاه لیگ‌فان، لینک دعوت اختصاصی، ترفیع ستاره‌ها و تخصیص زمین شهر توانا</li>
                  <li>موتور خودترمیمی ۶۰ ثانیه‌ای (Watchdog) و رصد سلامت سرور (/api/health)</li>
                  <li>PWA نصب‌شونده + تولید ویدیوی ۴۲ ثانیه‌ای آپارات و assetlinks.json</li>
                </ul>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-2">
                <div className="font-bold text-amber-900">
                  حالت آزمایشی تا زمان اتصال کلید واقعی (.env)
                </div>
                <ul className="space-y-1.5 text-amber-900/90 list-disc list-inside leading-relaxed">
                  <li>
                    درگاه پرداخت: تا زمان تنظیم <span className="font-mono-tabular">PAYMENT_WEBHOOK_SECRET</span> درگاه داخلی امن اجرا می‌شود؛ با ثبت کلید، امضای HMAC درگاه بانکی اجباری می‌شود.
                  </li>
                  <li>
                    شارژ آنی API: بدون <span className="font-mono-tabular">SUPPLIER_API_URL</span> کد آزمایشی صادر می‌شود؛ پس از ثبت آدرس تامین‌کننده، درخواست واقعی با محافظ ضد-SSRF ارسال می‌شود.
                  </li>
                  <li>
                    ربات تلگرام و هوش مصنوعی: با قرار دادن <span className="font-mono-tabular">TELEGRAM_BOT_TOKEN</span> و <span className="font-mono-tabular">GEMINI_API_KEY</span> در آن واحد فعال می‌شوند.
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* No-Code LeagueFun & Shahr-e Tavana Governance Management */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-amber-500" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    مدیریت بدون کدنویسی باشگاه لیگ‌فان و زمین‌های متاورس شهر توانا
                  </h2>
                  <p className="text-xs text-slate-500">
                    اعضای برتر بر اساس معرفی موفق رتبه‌بندی شده‌اند · ثبت ستاره و کد زمین با یک کلیک
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-slate-600 tabular-nums">
                {clubMembers.length.toLocaleString('fa-IR')} عضو ثبت‌شده
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">رتبه</th>
                    <th className="px-4 py-3 font-semibold">عضو / کد دعوت</th>
                    <th className="px-4 py-3 font-semibold">معرفی موفق</th>
                    <th className="px-4 py-3 font-semibold">سطح و ستاره</th>
                    <th className="px-4 py-3 font-semibold">کد زمین متاورس شهر توانا</th>
                    <th className="px-4 py-3 font-semibold">عملیات سریع</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {clubMembers.map((m) => (
                    <tr key={m.id} className={m.tavana_eligible ? 'bg-amber-50/20' : ''}>
                      <td className="px-4 py-3 font-mono-tabular font-bold text-slate-900">
                        #{m.monthly_rank.toLocaleString('fa-IR')}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{m.member_name}</div>
                        <div className="text-[11px] font-mono-tabular text-slate-500">
                          {m.referral_code} · {m.contact}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-bold text-emerald-600 tabular-nums">
                        {m.qualified_referrals.toLocaleString('fa-IR')} نفر
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{m.league_title}</div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {m.total_stars.toLocaleString('fa-IR')} ستاره · {m.exp_points.toLocaleString('fa-IR')} EXP ·{' '}
                          {m.reward_points.toLocaleString('fa-IR')} امتیاز خرید (${m.total_usd_spent.toLocaleString('fa-IR')})
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          dir="ltr"
                          value={plotDrafts[m.id] ?? ''}
                          onChange={(e) =>
                            setPlotDrafts((prev) => ({ ...prev, [m.id]: e.target.value }))
                          }
                          placeholder="TAVANA-SECTOR-A01"
                          className="w-40 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono-tabular text-[11px] text-slate-900 text-left focus:border-blue-600 focus:outline-none"
                        />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleUpdateClubMember(m.id, 0)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            ذخیره زمین
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateClubMember(m.id, 1)}
                            className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700 cursor-pointer"
                          >
                            +۱ ماه وفاداری
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'blog' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-5 w-5 text-blue-600" />
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    انتخاب و چاپ منتخبان وبلاگ تجربیات تیم‌های گیمرها
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    مطالب ارسال‌شده توسط کاربران را بررسی کنید. با انتخاب «چاپ در وبلاگ»، تجربه در صفحه عمومی منتشر شده و به‌صورت خودکار ۴۰ امتیاز EXP به عضو باشگاه نویسنده اضافه می‌شود.
                  </p>
                </div>
              </div>
              <div className="text-xs font-bold text-slate-600 tabular-nums">
                {blogPosts.filter((p) => p.status === 'PENDING').length.toLocaleString('fa-IR')} در انتظار بررسی ·{' '}
                {blogPosts.filter((p) => p.status === 'PUBLISHED').length.toLocaleString('fa-IR')} چاپ‌شده
              </div>
            </div>

            {blogPosts.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                هنوز هیچ مقاله‌ای ارسال نشده است.
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {blogPosts.map((post) => {
                  const statusLabel =
                    post.status === 'PUBLISHED'
                      ? 'چاپ‌شده در وبلاگ'
                      : post.status === 'PENDING'
                        ? 'در انتظار بررسی'
                        : 'ردشده';
                  const statusColor =
                    post.status === 'PUBLISHED'
                      ? 'text-emerald-600'
                      : post.status === 'PENDING'
                        ? 'text-[#FF5A36]'
                        : 'text-rose-600';

                  return (
                    <article
                      key={post.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className={`font-bold ${statusColor}`}>{statusLabel}</span>
                            <span className="text-slate-300">·</span>
                            <span className="font-semibold text-blue-600">{post.game_or_team}</span>
                            <span className="text-slate-300">·</span>
                            <span className="text-slate-600">نویسنده: {post.author_name}</span>
                            {post.author_contact && (
                              <>
                                <span className="text-slate-300">·</span>
                                <span className="font-mono-tabular text-slate-500" dir="ltr">
                                  {post.author_contact}
                                </span>
                              </>
                            )}
                          </div>
                          <h3 className="mt-2 text-base font-extrabold text-slate-900">
                            {post.title}
                          </h3>
                        </div>

                        <div className="text-[11px] font-mono-tabular text-slate-400">
                          {post.created_at}
                        </div>
                      </div>

                      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                        {post.content}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-3">
                        <div className="text-xs font-semibold text-emerald-700 tabular-nums">
                          {post.exp_awarded > 0
                            ? `پاداش ثبت‌شده: +${post.exp_awarded.toLocaleString('fa-IR')} EXP`
                            : 'پس از چاپ: +۴۰ EXP به نویسنده (در صورت عضویت در لیگ‌فان)'}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {post.status !== 'PUBLISHED' && (
                            <button
                              type="button"
                              onClick={() => handleModerateBlog(post.id, 'PUBLISHED')}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>انتخاب، چاپ در وبلاگ و اعطای ۴۰ EXP</span>
                            </button>
                          )}
                          {post.status !== 'REJECTED' && (
                            <button
                              type="button"
                              onClick={() => handleModerateBlog(post.id, 'REJECTED')}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              <XCircle className="h-3.5 w-3.5 text-amber-600" />
                              <span>رد کردن</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteBlog(post.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>حذف</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'rewards' && (
        <div className="space-y-6">
          {/* $50 Fair Giftcard Sellback Queue */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <Coins className="h-5 w-5 text-emerald-600" />
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    صف خرید منصفانه کدها و گیفت‌کارت‌های ویژه (سهمیه هر ۵۰ دلار خرید)
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    کد ارسالی کاربر را بررسی و در صورت صحت، مبلغ منصفانه را واریز و تایید کنید. با رد کردن، سهمیه ۵۰ دلاری به کاربر بازمی‌گردد.
                  </p>
                </div>
              </div>
              <div className="text-xs font-bold text-slate-600 tabular-nums">
                {sellbacks.filter((s) => s.status === 'PENDING').length.toLocaleString('fa-IR')} در انتظار تایید
              </div>
            </div>

            {sellbacks.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                هنوز درخواست فروش کدی از سوی کاربران ثبت نشده است.
              </div>
            ) : (
              <div className="space-y-4">
                {sellbacks.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={`font-bold ${
                              s.status === 'APPROVED_PAID'
                                ? 'text-emerald-700'
                                : s.status === 'PENDING'
                                  ? 'text-[#FF5A36]'
                                  : 'text-rose-600'
                            }`}
                          >
                            {s.status === 'APPROVED_PAID'
                              ? 'تایید و تسویه شده'
                              : s.status === 'PENDING'
                                ? 'در انتظار بررسی'
                                : 'ردشده'}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="font-bold text-slate-900">{s.brand_title}</span>
                          <span className="text-slate-300">·</span>
                          <span className="text-slate-600">
                            {s.member_name} ({s.member_contact})
                          </span>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-4 text-xs">
                          <span className="font-mono-tabular font-bold text-slate-900" dir="ltr">
                            کد: {s.code_payload}
                          </span>
                          <span className="text-slate-500" dir="ltr">
                            مقصد واریز: {s.payout_method}
                          </span>
                        </div>
                      </div>

                      <div className="text-left">
                        <div className="text-sm font-extrabold text-emerald-700 tabular-nums">
                          {s.offered_payout_toman.toLocaleString('fa-IR')} تومان
                        </div>
                        <div className="text-[11px] font-mono-tabular text-slate-400">
                          {s.created_at}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200/80 pt-3">
                      {s.status !== 'APPROVED_PAID' && (
                        <button
                          type="button"
                          onClick={() => handleModerateSellback(s.id, 'APPROVED_PAID')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>تایید کد و تسویه منصفانه</span>
                        </button>
                      )}
                      {s.status !== 'REJECTED' && (
                        <button
                          type="button"
                          onClick={() => handleModerateSellback(s.id, 'REJECTED')}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>رد و بازگشت سهمیه</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* $25 -> 100k Cash Payout Requests */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <Wallet className="h-5 w-5 text-blue-600" />
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    درخواست‌های تسویه نقدی ۱۰۰,۰۰۰ تومان (تبدیل ۲۵۰ امتیاز خرید)
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    پس از واریز مبلغ ۱۰۰ هزار تومان به شماره کارت/شبای کاربر، وضعیت را تکمیل کنید.
                  </p>
                </div>
              </div>
              <div className="text-xs font-bold text-slate-600 tabular-nums">
                {cashouts.filter((c) => c.status === 'PENDING_PAYOUT').length.toLocaleString('fa-IR')} در صف واریز
              </div>
            </div>

            {cashouts.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">
                هنوز درخواست واریز نقدی ثبت نشده است.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">کد پیگیری</th>
                      <th className="px-4 py-3 font-semibold">کاربر</th>
                      <th className="px-4 py-3 font-semibold">شماره کارت / شبا</th>
                      <th className="px-4 py-3 font-semibold">مبلغ</th>
                      <th className="px-4 py-3 font-semibold">وضعیت / اقدام</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cashouts.map((c) => (
                      <tr key={c.id}>
                        <td className="px-4 py-3 font-mono-tabular font-bold text-slate-900">
                          {c.code}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{c.member_name}</div>
                          <div className="text-[11px] font-mono-tabular text-slate-500">
                            {c.member_contact}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono-tabular text-slate-700" dir="ltr">
                          {c.payout_destination}
                        </td>
                        <td className="px-4 py-3 font-bold text-emerald-700 tabular-nums">
                          {c.amount_toman.toLocaleString('fa-IR')} تومان
                        </td>
                        <td className="px-4 py-3">
                          {c.status === 'PAID' ? (
                            <span className="font-bold text-emerald-700">واریز انجام شد</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleMarkCashoutPaid(c.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700 cursor-pointer"
                            >
                              <Check className="h-3 w-3" />
                              <span>ثبت واریز ۱۰۰ هزار تومان</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'release' && <ReleaseStudioPanel authFetch={authFetch} />}

      {tab === 'ubuntu' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  ساخت فایل .env بدون کدنویسی (پر کردن فیلدها و کپی یک‌کلیک)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  مقادیر خود را وارد کنید تا فایل تنظیمات سرور بدون خطای تایپی آماده کپی شود.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyEnv}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
              >
                {copiedEnv ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedEnv ? 'کپی شد' : 'کپی فایل .env آماده'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
              <input
                type="text"
                dir="ltr"
                value={envAppUrl}
                onChange={(e) => setEnvAppUrl(e.target.value)}
                placeholder="آدرس سایت (https://yourdomain.com)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-left font-mono-tabular"
              />
              <input
                type="text"
                dir="ltr"
                value={envBotToken}
                onChange={(e) => setEnvBotToken(e.target.value)}
                placeholder="TELEGRAM_BOT_TOKEN"
                className="rounded-xl border border-slate-300 px-3 py-2 text-left font-mono-tabular"
              />
              <input
                type="text"
                dir="ltr"
                value={envAdminChatId}
                onChange={(e) => setEnvAdminChatId(e.target.value)}
                placeholder="ADMIN_TELEGRAM_CHAT_ID"
                className="rounded-xl border border-slate-300 px-3 py-2 text-left font-mono-tabular"
              />
              <input
                type="text"
                dir="ltr"
                value={envSupplierUrl}
                onChange={(e) => setEnvSupplierUrl(e.target.value)}
                placeholder="SUPPLIER_API_URL"
                className="rounded-xl border border-slate-300 px-3 py-2 text-left font-mono-tabular"
              />
              <input
                type="text"
                dir="ltr"
                value={envSupplierKey}
                onChange={(e) => setEnvSupplierKey(e.target.value)}
                placeholder="SUPPLIER_API_KEY"
                className="rounded-xl border border-slate-300 px-3 py-2 text-left font-mono-tabular"
              />
              <input
                type="text"
                dir="ltr"
                value={envWebhookSecret}
                onChange={(e) => setEnvWebhookSecret(e.target.value)}
                placeholder="PAYMENT_WEBHOOK_SECRET"
                className="rounded-xl border border-slate-300 px-3 py-2 text-left font-mono-tabular"
              />
            </div>

            <pre
              dir="ltr"
              className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-900 p-4 font-mono-tabular text-xs leading-relaxed text-sky-300"
            >
              {buildGeneratedEnv()}
            </pre>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Server className="h-4 w-4 text-blue-600" />
                <span>دستورالعمل نصب و اجرای تولیدی روی سرور اوبونتو (Ubuntu VPS)</span>
              </div>
              <button
                type="button"
                onClick={handleCopyUbuntu}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {copiedUbuntu ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedUbuntu ? 'کپی شد' : 'کپی دستورات'}</span>
              </button>
            </div>
            <pre
              dir="ltr"
              className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-900 p-4 font-mono-tabular text-xs leading-relaxed text-emerald-300"
            >
              {UBUNTU_COMMANDS}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
};
