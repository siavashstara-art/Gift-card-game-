import Database from 'better-sqlite3';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const rawDbPath = process.env.SQLITE_DB_PATH || './data/store.db';
const resolvedDbPath = path.resolve(process.cwd(), rawDbPath);
const dbDir = path.dirname(resolvedDbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new Database(resolvedDbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export type ProductType = 'API_TOPUP' | 'STOCK_ACCOUNT';
export type ProductCategory = 'GIFTCARD' | 'TOPUP' | 'ACCOUNT';
export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID_PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'NEEDS_REVIEW';
export type SalesChannel = 'WEB' | 'TELEGRAM';

export interface ProductRow {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  category: ProductCategory;
  product_type: ProductType;
  supplier_code: string;
  game_name: string;
  level_info: string;
  price_toman: number;
  cost_toman: number;
  description: string;
  image_url: string;
  is_active: number;
  created_at: string;
}

export interface StockAccountRow {
  id: number;
  product_id: number;
  credential_payload: string;
  cost_toman: number;
  status: 'AVAILABLE' | 'SOLD';
  order_id: string | null;
  added_at: string;
  sold_at: string | null;
}

export interface OrderRow {
  id: string;
  product_id: number;
  product_title: string;
  product_type: ProductType;
  channel: SalesChannel;
  customer_name: string;
  customer_contact: string;
  telegram_chat_id: string | null;
  amount_paid: number;
  discount_code: string | null;
  discount_amount: number;
  supplier_cost: number;
  net_profit: number;
  status: OrderStatus;
  delivered_item: string | null;
  delivery_mode: string | null;
  payment_ref: string | null;
  referral_code: string | null;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface ClubMemberRow {
  id: number;
  member_name: string;
  contact: string;
  referral_code: string;
  referred_by_code: string | null;
  base_months: number;
  qualified_referrals: number;
  total_purchases: number;
  exp_points: number;
  reward_points: number;
  total_usd_spent: number;
  sellback_used_slots: number;
  checkin_streak: number;
  last_checkin_date: string | null;
  tavana_plot_code: string | null;
  wallet_balance_toman: number;
  legend_display_pref?: 'PHOTO' | 'GMAIL';
  joined_at: string;
}

export type LeagueTier = 'BLUE' | 'SILVER' | 'GOLD' | 'DIAMOND';

export type VoucherStatus = 'ACTIVE' | 'USED' | 'PENDING_PAYOUT' | 'PAID';
export type VoucherRedemptionType = 'DISCOUNT_CODE' | 'CASH_PAYOUT';
export type SellbackStatus = 'PENDING' | 'APPROVED_PAID' | 'REJECTED';

export interface DiscountVoucherRow {
  id: number;
  code: string;
  member_id: number;
  amount_toman: number;
  points_spent: number;
  redemption_type: VoucherRedemptionType;
  payout_destination: string | null;
  status: VoucherStatus;
  used_order_id: string | null;
  created_at: string;
  used_at: string | null;
}

export interface GiftcardSellbackRow {
  id: number;
  member_id: number;
  member_name: string;
  member_contact: string;
  product_id: number | null;
  brand_title: string;
  code_payload: string;
  face_value_toman: number;
  offered_payout_toman: number;
  payout_method: string;
  status: SellbackStatus;
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
}

export interface MemberVoucherSummary {
  id: number;
  code: string;
  amount_toman: number;
  points_spent: number;
  redemption_type: VoucherRedemptionType;
  payout_destination: string | null;
  status: VoucherStatus;
  used_order_id: string | null;
  created_at: string;
}

export interface MemberSellbackSummary {
  id: number;
  product_id: number | null;
  brand_title: string;
  masked_code: string;
  offered_payout_toman: number;
  payout_method: string;
  status: SellbackStatus;
  admin_note: string | null;
  created_at: string;
}

export interface ClubMemberProfile extends ClubMemberRow {
  available_sellback_slots: number;
  usd_to_next_sellback_slot: number;
  redeemable_100k_count: number;
  reward_to_next_100k: number;
  accelerated_stars: number;
  exp_stars: number;
  exp_to_next_star: number;
  checked_in_today: boolean;
  total_stars: number;
  blue_stars: number;
  silver_stars: number;
  gold_stars: number;
  diamond_stars: number;
  has_diamond_star: boolean;
  league_tier: LeagueTier;
  league_title: string;
  tier_stars: number;
  tier_target: number;
  avatar_url: string;
  referrals_to_next_star: number;
  monthly_rank: number;
  tavana_eligible: boolean;
  board_eligible: boolean;
  governance_role: string | null;
  vouchers?: MemberVoucherSummary[];
  sellbacks?: MemberSellbackSummary[];
}

export type BlogPostStatus = 'PENDING' | 'PUBLISHED' | 'REJECTED';

export interface BlogPostRow {
  id: number;
  author_name: string;
  author_contact: string;
  game_or_team: string;
  title: string;
  content: string;
  status: BlogPostStatus;
  exp_awarded: number;
  created_at: string;
  published_at: string | null;
}

export interface PublicBlogPost {
  id: number;
  author_name: string;
  game_or_team: string;
  title: string;
  content: string;
  exp_awarded: number;
  created_at: string;
  published_at: string | null;
  author_tier: LeagueTier | null;
  author_avatar: string | null;
}

export interface AdminAlertRow {
  id: number;
  level: 'INFO' | 'WARNING' | 'CRITICAL';
  title: string;
  message: string;
  order_id: string | null;
  is_read: number;
  created_at: string;
}

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL CHECK (category IN ('GIFTCARD', 'TOPUP', 'ACCOUNT')),
      product_type TEXT NOT NULL CHECK (product_type IN ('API_TOPUP', 'STOCK_ACCOUNT')),
      supplier_code TEXT NOT NULL DEFAULT '',
      game_name TEXT NOT NULL DEFAULT '',
      level_info TEXT NOT NULL DEFAULT '',
      price_toman INTEGER NOT NULL,
      cost_toman INTEGER NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS stock_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      credential_payload TEXT NOT NULL,
      cost_toman INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'SOLD')),
      order_id TEXT,
      added_at TEXT NOT NULL DEFAULT (datetime('now')),
      sold_at TEXT,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      product_id INTEGER NOT NULL,
      product_title TEXT NOT NULL,
      product_type TEXT NOT NULL CHECK (product_type IN ('API_TOPUP', 'STOCK_ACCOUNT')),
      channel TEXT NOT NULL CHECK (channel IN ('WEB', 'TELEGRAM')),
      customer_name TEXT NOT NULL DEFAULT 'مشتری گرامی',
      customer_contact TEXT NOT NULL,
      telegram_chat_id TEXT,
      amount_paid INTEGER NOT NULL,
      discount_code TEXT,
      discount_amount INTEGER NOT NULL DEFAULT 0,
      supplier_cost INTEGER NOT NULL DEFAULT 0,
      net_profit INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'PENDING_PAYMENT',
      delivered_item TEXT,
      delivery_mode TEXT,
      payment_ref TEXT,
      referral_code TEXT,
      referral_credited INTEGER NOT NULL DEFAULT 0,
      error_message TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS club_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_name TEXT NOT NULL,
      contact TEXT UNIQUE NOT NULL,
      referral_code TEXT UNIQUE NOT NULL,
      referred_by_code TEXT,
      base_months INTEGER NOT NULL DEFAULT 1,
      qualified_referrals INTEGER NOT NULL DEFAULT 0,
      total_purchases INTEGER NOT NULL DEFAULT 0,
      exp_points INTEGER NOT NULL DEFAULT 0,
      reward_points INTEGER NOT NULL DEFAULT 0,
      total_usd_spent INTEGER NOT NULL DEFAULT 0,
      sellback_used_slots INTEGER NOT NULL DEFAULT 0,
      checkin_streak INTEGER NOT NULL DEFAULT 0,
      last_checkin_date TEXT,
      tavana_plot_code TEXT,
      wallet_balance_toman INTEGER NOT NULL DEFAULT 0,
      joined_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS discount_vouchers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      member_id INTEGER NOT NULL,
      amount_toman INTEGER NOT NULL,
      points_spent INTEGER NOT NULL,
      redemption_type TEXT NOT NULL CHECK (redemption_type IN ('DISCOUNT_CODE', 'CASH_PAYOUT')),
      payout_destination TEXT,
      status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'USED', 'PENDING_PAYOUT', 'PAID')),
      used_order_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      used_at TEXT,
      FOREIGN KEY (member_id) REFERENCES club_members(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS giftcard_sellbacks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      member_name TEXT NOT NULL,
      member_contact TEXT NOT NULL,
      product_id INTEGER,
      brand_title TEXT NOT NULL,
      code_payload TEXT NOT NULL,
      face_value_toman INTEGER NOT NULL,
      offered_payout_toman INTEGER NOT NULL,
      payout_method TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED_PAID', 'REJECTED')),
      admin_note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      reviewed_at TEXT,
      FOREIGN KEY (member_id) REFERENCES club_members(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS blog_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_name TEXT NOT NULL,
      author_contact TEXT NOT NULL DEFAULT '',
      game_or_team TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PUBLISHED', 'REJECTED')),
      exp_awarded INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      published_at TEXT
    );

    CREATE TABLE IF NOT EXISTS admin_alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      level TEXT NOT NULL CHECK (level IN ('INFO', 'WARNING', 'CRITICAL')),
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      order_id TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_config (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS social_claims (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      platform TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(member_id, platform),
      FOREIGN KEY (member_id) REFERENCES club_members(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lootbox_spins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      prize_type TEXT NOT NULL,
      prize_label TEXT NOT NULL,
      prize_value INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'LOCKED_45_DAYS' CHECK (status IN ('LOCKED_45_DAYS', 'UNLOCKED', 'CLAIMED')),
      unlock_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      claimed_at TEXT,
      FOREIGN KEY (member_id) REFERENCES club_members(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS streamer_partners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      streamer_name TEXT NOT NULL,
      channel_url TEXT NOT NULL,
      channel_platform TEXT NOT NULL CHECK (channel_platform IN ('APARAT', 'YOUTUBE', 'TWITCH')),
      promo_code TEXT UNIQUE NOT NULL,
      member_id INTEGER,
      commission_percent INTEGER NOT NULL DEFAULT 5,
      total_referred_orders INTEGER NOT NULL DEFAULT 0,
      total_earned_toman INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACTIVE', 'PAUSED')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_stock_product_status ON stock_accounts(product_id, status);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, created_at);
    CREATE INDEX IF NOT EXISTS idx_club_contact ON club_members(contact);
    CREATE INDEX IF NOT EXISTS idx_blog_status ON blog_posts(status, published_at);
    CREATE INDEX IF NOT EXISTS idx_vouchers_member ON discount_vouchers(member_id, status);
    CREATE INDEX IF NOT EXISTS idx_sellbacks_status ON giftcard_sellbacks(status, id);
    CREATE INDEX IF NOT EXISTS idx_social_claims ON social_claims(member_id, platform);
    CREATE INDEX IF NOT EXISTS idx_lootbox_member ON lootbox_spins(member_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_streamer_code ON streamer_partners(promo_code);
  `);

  // Safe migrations for pre-existing databases
  const orderCols = db.prepare(`PRAGMA table_info(orders)`).all() as Array<{ name: string }>;
  if (!orderCols.some((c) => c.name === 'referral_code')) {
    db.exec(`ALTER TABLE orders ADD COLUMN referral_code TEXT`);
  }
  if (!orderCols.some((c) => c.name === 'referral_credited')) {
    db.exec(`ALTER TABLE orders ADD COLUMN referral_credited INTEGER NOT NULL DEFAULT 0`);
  }
  if (!orderCols.some((c) => c.name === 'discount_code')) {
    db.exec(`ALTER TABLE orders ADD COLUMN discount_code TEXT`);
  }
  if (!orderCols.some((c) => c.name === 'discount_amount')) {
    db.exec(`ALTER TABLE orders ADD COLUMN discount_amount INTEGER NOT NULL DEFAULT 0`);
  }

  const clubCols = db.prepare(`PRAGMA table_info(club_members)`).all() as Array<{ name: string }>;
  if (!clubCols.some((c) => c.name === 'exp_points')) {
    db.exec(`ALTER TABLE club_members ADD COLUMN exp_points INTEGER NOT NULL DEFAULT 0`);
  }
  if (!clubCols.some((c) => c.name === 'reward_points')) {
    db.exec(`ALTER TABLE club_members ADD COLUMN reward_points INTEGER NOT NULL DEFAULT 0`);
  }
  if (!clubCols.some((c) => c.name === 'total_usd_spent')) {
    db.exec(`ALTER TABLE club_members ADD COLUMN total_usd_spent INTEGER NOT NULL DEFAULT 0`);
  }
  if (!clubCols.some((c) => c.name === 'sellback_used_slots')) {
    db.exec(`ALTER TABLE club_members ADD COLUMN sellback_used_slots INTEGER NOT NULL DEFAULT 0`);
  }
  if (!clubCols.some((c) => c.name === 'checkin_streak')) {
    db.exec(`ALTER TABLE club_members ADD COLUMN checkin_streak INTEGER NOT NULL DEFAULT 0`);
  }
  if (!clubCols.some((c) => c.name === 'last_checkin_date')) {
    db.exec(`ALTER TABLE club_members ADD COLUMN last_checkin_date TEXT`);
  }
  if (!clubCols.some((c) => c.name === 'wallet_balance_toman')) {
    db.exec(`ALTER TABLE club_members ADD COLUMN wallet_balance_toman INTEGER NOT NULL DEFAULT 0`);
  }
  if (!clubCols.some((c) => c.name === 'legend_display_pref')) {
    db.exec(`ALTER TABLE club_members ADD COLUMN legend_display_pref TEXT NOT NULL DEFAULT 'PHOTO'`);
  }

  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM products').get() as { cnt: number };
  if (countRow.cnt === 0) {
    seedInitialCatalog();
  } else {
    // Upgrade legacy dark image paths to bright studio visuals if present
    const imageUpgrades: Array<[string, string]> = [
      [
        '/src/assets/images/product_giftcard_steam_1796892836674.jpg',
        '/src/assets/images/bright_giftcard_cobalt_1796893784087.jpg',
      ],
      [
        '/src/assets/images/product_uc_pubg_1796892837770.jpg',
        '/src/assets/images/bright_topup_coral_1796893785313.jpg',
      ],
      [
        '/src/assets/images/product_psn_plus_1796892837275.jpg',
        '/src/assets/images/bright_console_pass_1796893784916.jpg',
      ],
      [
        '/src/assets/images/product_account_vault_1796892838993.jpg',
        '/src/assets/images/bright_account_emerald_1796893785740.jpg',
      ],
    ];
    const updateImg = db.prepare('UPDATE products SET image_url = ? WHERE image_url = ?');
    for (const [oldUrl, newUrl] of imageUpgrades) {
      updateImg.run(newUrl, oldUrl);
    }
  }

  const clubCount = db.prepare('SELECT COUNT(*) as cnt FROM club_members').get() as { cnt: number };
  if (clubCount.cnt === 0) {
    seedInitialClubMembers();
  } else {
    upgradeSeededClubTiersIfNeeded();
  }

  const blogCount = db.prepare('SELECT COUNT(*) as cnt FROM blog_posts').get() as { cnt: number };
  if (blogCount.cnt === 0) {
    seedInitialBlogPosts();
  }
}

function upgradeSeededClubTiersIfNeeded(): void {
  const amir = db
    .prepare(`SELECT id, base_months, exp_points FROM club_members WHERE referral_code = 'TKG-AMIR91'`)
    .get() as { id: number; base_months: number; exp_points: number } | undefined;

  if (!amir) return;

  if (amir.base_months <= 7) {
    const updates: Array<[string, number, number, number, string]> = [
      ['TKG-AMIR91', 20, 26, 42, 'TAVANA-SECTOR-A01'],
      ['TKG-SARA88', 18, 21, 34, 'TAVANA-SECTOR-A02'],
      ['TKG-TABESH7', 15, 16, 25, 'TAVANA-SECTOR-A03'],
      ['TKG-NIMA44', 12, 13, 19, 'TAVANA-SECTOR-A04'],
      ['TKG-KIAN21', 10, 10, 15, 'TAVANA-SECTOR-A05'],
      ['TKG-MAHSA5', 8, 8, 12, 'TAVANA-SECTOR-A06'],
      ['TKG-PARSA9', 6, 6, 9, 'TAVANA-SECTOR-A07'],
      ['TKG-ARMIN3', 4, 5, 7, 'TAVANA-SECTOR-A08'],
    ];

    const updateStmt = db.prepare(
      `UPDATE club_members
       SET base_months = ?, qualified_referrals = ?, total_purchases = ?, tavana_plot_code = ?
       WHERE referral_code = ?`
    );
    const insertExtra = db.prepare(
      `INSERT OR IGNORE INTO club_members (
        member_name, contact, referral_code, base_months, qualified_referrals, total_purchases, tavana_plot_code
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`
    );

    db.transaction(() => {
      for (const [code, months, refs, purchases, plot] of updates) {
        updateStmt.run(months, refs, purchases, plot, code);
      }
      insertExtra.run('الناز شفیعی', '@elnaz_valorant', 'TKG-ELNAZ2', 3, 4, 6, 'TAVANA-SECTOR-A09');
      insertExtra.run('دانیال حسینی', '0938***6042', 'TKG-DANI10', 2, 3, 5, 'TAVANA-SECTOR-A10');
    })();
  }

  if ((amir.exp_points || 0) === 0) {
    const expSeeds: Array<[string, number, number]> = [
      ['TKG-AMIR91', 1420, 14],
      ['TKG-SARA88', 1180, 11],
      ['TKG-TABESH7', 960, 9],
      ['TKG-NIMA44', 790, 7],
      ['TKG-KIAN21', 640, 6],
      ['TKG-MAHSA5', 490, 5],
      ['TKG-PARSA9', 360, 4],
      ['TKG-ARMIN3', 250, 3],
      ['TKG-ELNAZ2', 180, 2],
      ['TKG-DANI10', 120, 2],
    ];
    const stmt = db.prepare(
      `UPDATE club_members SET exp_points = ?, checkin_streak = ? WHERE referral_code = ?`
    );
    db.transaction(() => {
      for (const [code, exp, streak] of expSeeds) {
        stmt.run(exp, streak, code);
      }
    })();
  }

  const amirRewardRow = db
    .prepare(`SELECT reward_points, total_usd_spent FROM club_members WHERE referral_code = 'TKG-AMIR91'`)
    .get() as { reward_points: number; total_usd_spent: number } | undefined;

  if (amirRewardRow && (amirRewardRow.total_usd_spent || 0) === 0) {
    const rewardSeeds: Array<[string, number, number]> = [
      ['TKG-AMIR91', 620, 162],
      ['TKG-SARA88', 510, 128],
      ['TKG-TABESH7', 410, 95],
      ['TKG-NIMA44', 320, 76],
      ['TKG-KIAN21', 270, 54],
      ['TKG-MAHSA5', 190, 40],
      ['TKG-PARSA9', 140, 28],
      ['TKG-ARMIN3', 90, 19],
      ['TKG-ELNAZ2', 60, 12],
      ['TKG-DANI10', 40, 8],
    ];
    const rStmt = db.prepare(
      `UPDATE club_members SET reward_points = ?, total_usd_spent = ? WHERE referral_code = ?`
    );
    db.transaction(() => {
      for (const [code, rPts, usd] of rewardSeeds) {
        rStmt.run(rPts, usd, code);
      }
    })();
  }
}

function seedInitialClubMembers(): void {
  const insertMember = db.prepare(`
    INSERT INTO club_members (
      member_name, contact, referral_code, base_months, qualified_referrals, total_purchases,
      exp_points, reward_points, total_usd_spent, checkin_streak, tavana_plot_code
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const seedClubTx = db.transaction(() => {
    const initialMembers: Array<
      [string, string, string, number, number, number, number, number, number, number, string | null]
    > = [
      ['امیرحسین مرادی', '@amir_moradi_pro', 'TKG-AMIR91', 20, 26, 42, 1420, 620, 162, 14, 'TAVANA-SECTOR-A01'],
      ['سارا کریمی', '@sara_karimi_gg', 'TKG-SARA88', 18, 21, 34, 1180, 510, 128, 11, 'TAVANA-SECTOR-A02'],
      ['محمدرضا تابش', '0912***4810', 'TKG-TABESH7', 15, 16, 25, 960, 410, 95, 9, 'TAVANA-SECTOR-A03'],
      ['نیما فرهادی', '@nima_codm', 'TKG-NIMA44', 12, 13, 19, 790, 320, 76, 7, 'TAVANA-SECTOR-A04'],
      ['کیانوش زارع', '0935***2190', 'TKG-KIAN21', 10, 10, 15, 640, 270, 54, 6, 'TAVANA-SECTOR-A05'],
      ['مهسا نادری', '@mahsa_pubg', 'TKG-MAHSA5', 8, 8, 12, 490, 190, 40, 5, 'TAVANA-SECTOR-A06'],
      ['پارسا شریفی', '0919***7731', 'TKG-PARSA9', 6, 6, 9, 360, 140, 28, 4, 'TAVANA-SECTOR-A07'],
      ['آرمین جلالی', '@armin_steam', 'TKG-ARMIN3', 4, 5, 7, 250, 90, 19, 3, 'TAVANA-SECTOR-A08'],
      ['الناز شفیعی', '@elnaz_valorant', 'TKG-ELNAZ2', 3, 4, 6, 180, 60, 12, 2, 'TAVANA-SECTOR-A09'],
      ['دانیال حسینی', '0938***6042', 'TKG-DANI10', 2, 3, 5, 120, 40, 8, 2, 'TAVANA-SECTOR-A10'],
    ];

    for (const row of initialMembers) {
      insertMember.run(...row);
    }
  });

  seedClubTx();
}

function seedInitialBlogPosts(): void {
  const insertPost = db.prepare(`
    INSERT INTO blog_posts (author_name, author_contact, game_or_team, title, content, status, exp_awarded, published_at)
    VALUES (?, ?, ?, ?, ?, 'PUBLISHED', 40, datetime('now'))
  `);

  db.transaction(() => {
    insertPost.run(
      'امیرحسین مرادی',
      '@amir_moradi_pro',
      'Call of Duty Mobile · تیم آلفا',
      'چطور با هماهنگی ۴ نفره در رنک لجندری کالاف موبایل وین‌استریک بگیریم؟',
      'تجربه ۶ فصل بازی در تیم ۴ نفره ما نشان داد مهم‌تر از ایم تکی، تقسیم نقش دقیق است: یک نفر Entry با SMG سبک، دو نفر Anchor برای کنترل نقاط اسپاون در هاردپوینت، و یک ساپورت با Trophy System. حتماً پیش از هر رنک ۵ دقیقه در مپ تمرینی ریکویل سلاح متا را چک کنید.'
    );
    insertPost.run(
      'سارا کریمی',
      '@sara_karimi_gg',
      'Clash of Clans · کلن پارسیان',
      'استراتژی ۳ ستاره کردن تاون‌هال ۱۵ در وار لیگ کلن‌ها',
      'در کلن ما بعد از ده‌ها وار، ترکیب Root Rider + Valkyrie همراه با Queen Charge بیشترین نرخ ۳ ستاره را روی مپ‌های ضدالکترو داشته است. راز موفقیت این است که Funnel را زود ببندید و اسپل فریزر را برای تک‌تارگت اینفرنو و مونو‌لیت ذخیره کنید.'
    );
    insertPost.run(
      'نیما فرهادی',
      '@nima_codm',
      'PUBG Mobile · اسکواد ایرانی',
      'مدیریت زون آخر و لوت سریع بدون درگیری بیهوده در ارنگل',
      'تیم ما قبلاً همیشه در پوچینکی حذف می‌شد؛ اما از وقتی فرود هوشمند روی گاراژهای اطراف جاده اصلی و چرخش زودهنگام به لبه زون چهارم را تمرین کردیم، نرخ Top-3 تیم به بالای ۷۵ درصد رسید. برای خرید یوسی بتل‌پس هم همیشه بدون VPN پرداخت را انجام می‌دهیم.'
    );
  })();
}

function seedInitialCatalog(): void {
  const insertProduct = db.prepare(`
    INSERT INTO products (
      slug, title, subtitle, category, product_type, supplier_code,
      game_name, level_info, price_toman, cost_toman, description, image_url, is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  const insertStock = db.prepare(`
    INSERT INTO stock_accounts (product_id, credential_payload, cost_toman, status)
    VALUES (?, ?, ?, 'AVAILABLE')
  `);

  const seedTx = db.transaction(() => {
    const p1 = insertProduct.run(
      'steam-wallet-20-usd',
      'گیفت‌کارت ۲۰ دلاری استیم (ریجن آمریکا)',
      'تحویل کد آنی از API تامین‌کننده',
      'GIFTCARD',
      'API_TOPUP',
      'STEAM_USD_20',
      'Steam',
      'تحویل آنی · بدون نیاز به رمز',
      1480000,
      1340000,
      'کد دیجیتال اورجینال استیم ولت ۲۰ دلاری برای شارژ آنی حساب کاربری ریجن آمریکا. بلافاصله پس از تایید درگاه صادر می‌شود.',
      '/src/assets/images/bright_giftcard_cobalt_1796893784087.jpg'
    );

    const p2 = insertProduct.run(
      'pubg-660-uc-voucher',
      'پکیج ۶۶۰ یوسی پابجی موبایل (کد Midasbuy)',
      'شارژ مستقیم و آنی کد وُچر',
      'TOPUP',
      'API_TOPUP',
      'PUBG_UC_660',
      'PUBG Mobile',
      'کد معتبر جهانی · فعال‌سازی آنی',
      740000,
      655000,
      'کد شارژ ۶۶۰ یوسی پابجی موبایل قابل استفاده در سایت رسمی Midasbuy بدون نیاز به اطلاعات ورود اکانت شما.',
      '/src/assets/images/bright_topup_coral_1796893785313.jpg'
    );

    const p3 = insertProduct.run(
      'psn-plus-extra-1y',
      'اشتراک یک‌ساله پلی‌استیشن پلاس اکسترا',
      'کد ریجن آمریکا · تحویل خودکار',
      'GIFTCARD',
      'API_TOPUP',
      'PSN_EXTRA_12M',
      'PlayStation',
      'ریجن ۱ (US) · دسترسی به کاتالوگ بازی‌ها',
      5950000,
      5420000,
      'کد فعال‌سازی ۱۲ ماهه سرویس PlayStation Plus Extra مناسب کنسول‌های PS4 و PS5 با ضمانت اصالت.',
      '/src/assets/images/bright_console_pass_1796893784916.jpg'
    );

    const p4 = insertProduct.run(
      'codm-mythic-account-lvl300',
      'اکانت آماده کالاف دیوتی موبایل (متیک و لجند)',
      'اکانت آماده انبار · تحویل آنی مشخصات',
      'ACCOUNT',
      'STOCK_ACCOUNT',
      'STOCK_CODM_300',
      'Call of Duty Mobile',
      'لول ۳۰۰ · دارای ۲ گان متیک و ۶ بتل‌پس',
      4650000,
      3850000,
      'اکانت تک‌سیو اکتیویژن با دسترسی کامل ایمیل و رمز عبور. بلافاصله پس از خرید، اطلاعات ورود نمایش داده شده و از انبار قفل می‌شود.',
      '/src/assets/images/bright_account_emerald_1796893785740.jpg'
    );

    const p5 = insertProduct.run(
      'coc-th15-max-account',
      'اکانت آماده کلش آف کلنز تاون‌هال ۱۵ مکس',
      'اکانت سوپرسل آیدی · تحویل خودکار',
      'ACCOUNT',
      'STOCK_ACCOUNT',
      'STOCK_COC_TH15',
      'Clash of Clans',
      'لول ۲۱۸ · تاون‌هال ۱۵ و هیروهای مکس',
      3250000,
      2680000,
      'اکانت کلش آف کلنز متصل به سوپرسل آیدی اختصاصی همراه با ایمیل کامل و امکان تغییر سریع اطلاعات بازیابی.',
      '/src/assets/images/bright_account_emerald_1796893785740.jpg'
    );

    const p6 = insertProduct.run(
      'codm-cp-2400-instant',
      'پکیج ۲۴۰۰ سی‌پی کالاف دیوتی موبایل',
      'شارژ مستقیم API · بدون ورود به اکانت',
      'TOPUP',
      'API_TOPUP',
      'CODM_CP_2400',
      'Call of Duty Mobile',
      'تحویل زیر ۳۰ ثانیه · کد ریجن گلوبال',
      1890000,
      1690000,
      'بسته ۲۴۰۰ سی‌پی رسمی کالاف دیوتی موبایل با تایید آنی تراکنش و ارسال کد فعال‌سازی مستقیم.',
      '/src/assets/images/bright_topup_coral_1796893785313.jpg'
    );

    // Seed ready stock accounts in the inventory table for p4 and p5
    const codmId = Number(p4.lastInsertRowid);
    insertStock.run(
      codmId,
      'Email: codm.vault.01@example-mail.test | Pass: K9#mX2026!Vault | BackupCode: 8841-9920',
      3850000
    );
    insertStock.run(
      codmId,
      'Email: codm.vault.02@example-mail.test | Pass: R7$pL4419!Tak | BackupCode: 3304-7712',
      3850000
    );
    insertStock.run(
      codmId,
      'Email: codm.vault.03@example-mail.test | Pass: Z4&qW8821!Pro | BackupCode: 5519-1048',
      3850000
    );

    const cocId = Number(p5.lastInsertRowid);
    insertStock.run(
      cocId,
      'Supercell ID: coc.th15.01@example-mail.test | MailPass: Th15#Clash99! | Recovery: Sec-4410',
      2680000
    );
    insertStock.run(
      cocId,
      'Supercell ID: coc.th15.02@example-mail.test | MailPass: MaxBase#2026! | Recovery: Sec-7825',
      2680000
    );
  });

  seedTx();
}

export function generateOrderId(): string {
  const num = crypto.randomInt(10000, 99999);
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `ORD-${num}-${suffix}`;
}

export function getPublicCatalog() {
  const rows = db
    .prepare(
      `
      SELECT
        p.id,
        p.slug,
        p.title,
        p.subtitle,
        p.category,
        p.product_type,
        p.game_name,
        p.level_info,
        p.price_toman,
        p.description,
        p.image_url,
        p.is_active,
        CASE
          WHEN p.product_type = 'API_TOPUP' THEN 999
          ELSE (
            SELECT COUNT(*) FROM stock_accounts s
            WHERE s.product_id = p.id AND s.status = 'AVAILABLE'
          )
        END as available_stock
      FROM products p
      WHERE p.is_active = 1
      ORDER BY p.id ASC
    `
    )
    .all() as Array<
    Omit<ProductRow, 'cost_toman' | 'supplier_code' | 'created_at'> & {
      available_stock: number;
    }
  >;
  return rows;
}

export function getAdminProducts() {
  return db
    .prepare(
      `
      SELECT
        p.*,
        (
          SELECT COUNT(*) FROM stock_accounts s
          WHERE s.product_id = p.id AND s.status = 'AVAILABLE'
        ) as available_stock,
        (
          SELECT COUNT(*) FROM stock_accounts s
          WHERE s.product_id = p.id AND s.status = 'SOLD'
        ) as sold_stock
      FROM products p
      ORDER BY p.id DESC
    `
    )
    .all() as Array<ProductRow & { available_stock: number; sold_stock: number }>;
}

export function getProductById(productId: number): ProductRow | undefined {
  return db.prepare('SELECT * FROM products WHERE id = ?').get(productId) as
    | ProductRow
    | undefined;
}

export const createOrder = db.transaction(
  (params: {
    productId: number;
    channel: SalesChannel;
    customerName: string;
    customerContact: string;
    telegramChatId?: string | null;
    referralCode?: string | null;
    discountCode?: string | null;
  }): OrderRow => {
    const product = getProductById(params.productId);
    if (!product || !product.is_active) {
      throw new Error('محصول انتخاب‌شده در دسترس نیست.');
    }

    if (product.product_type === 'STOCK_ACCOUNT') {
      const stockCheck = db
        .prepare(
          `SELECT COUNT(*) as cnt FROM stock_accounts WHERE product_id = ? AND status = 'AVAILABLE'`
        )
        .get(product.id) as { cnt: number };
      if (stockCheck.cnt <= 0) {
        throw new Error('موجودی انبار این اکانت در حال حاضر به اتمام رسیده است.');
      }
    }

    const normalizedRef = params.referralCode ? params.referralCode.trim().toUpperCase() : null;
    const cleanDiscountCode = params.discountCode ? params.discountCode.trim().toUpperCase() : null;
    const orderId = generateOrderId();

    let appliedDiscountCode: string | null = null;
    let discountAmount = 0;

    if (cleanDiscountCode) {
      const voucher = db
        .prepare(
          `SELECT * FROM discount_vouchers WHERE code = ? AND status = 'ACTIVE' AND redemption_type = 'DISCOUNT_CODE'`
        )
        .get(cleanDiscountCode) as DiscountVoucherRow | undefined;

      if (!voucher) {
        throw new Error('کد تخفیف واردشده معتبر نیست یا قبلاً استفاده شده است.');
      }

      const consumeRes = db
        .prepare(
          `UPDATE discount_vouchers
           SET status = 'USED', used_order_id = ?, used_at = datetime('now')
           WHERE id = ? AND status = 'ACTIVE' AND redemption_type = 'DISCOUNT_CODE'`
        )
        .run(orderId, voucher.id);

      if (consumeRes.changes !== 1) {
        throw new Error('کد تخفیف هم‌اکنون در سفارش دیگری مصرف شده است.');
      }

      appliedDiscountCode = voucher.code;
      discountAmount = Math.min(product.price_toman, voucher.amount_toman);
    }

    const finalAmount = Math.max(0, product.price_toman - discountAmount);

    db.prepare(
      `
      INSERT INTO orders (
        id, product_id, product_title, product_type, channel,
        customer_name, customer_contact, telegram_chat_id,
        amount_paid, discount_code, discount_amount, supplier_cost, net_profit, referral_code, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, 'PENDING_PAYMENT')
    `
    ).run(
      orderId,
      product.id,
      product.title,
      product.product_type,
      params.channel,
      params.customerName.trim() || 'خریدار گرامی',
      params.customerContact.trim(),
      params.telegramChatId || null,
      finalAmount,
      appliedDiscountCode,
      discountAmount,
      normalizedRef
    );

    return getOrderById(orderId)!;
  }
);

export function getOrderById(orderId: string): OrderRow | undefined {
  return db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as OrderRow | undefined;
}

export function maskContact(raw: string): string {
  const s = raw.trim();
  if (s.length <= 4) return '****';
  return `${s.slice(0, 2)}***${s.slice(-2)}`;
}

/**
 * Atomic compare-and-swap lock for order fulfillment.
 * Guarantees two concurrent webhooks or retries can never process the same order simultaneously.
 */
export const acquireOrderForFulfillment = db.transaction(
  (orderId: string, paymentRef: string): {
    status: 'ACQUIRED' | 'ALREADY_COMPLETED' | 'IN_PROGRESS' | 'NOT_FOUND';
    order?: OrderRow;
  } => {
    const existing = getOrderById(orderId);
    if (!existing) {
      return { status: 'NOT_FOUND' };
    }
    if (existing.status === 'COMPLETED') {
      return { status: 'ALREADY_COMPLETED', order: existing };
    }
    if (existing.status === 'PAID_PROCESSING') {
      return { status: 'IN_PROGRESS', order: existing };
    }

    const res = db
      .prepare(
        `
        UPDATE orders
        SET status = 'PAID_PROCESSING', payment_ref = ?
        WHERE id = ? AND status IN ('PENDING_PAYMENT', 'FAILED', 'NEEDS_REVIEW')
      `
      )
      .run(paymentRef, orderId);

    if (res.changes !== 1) {
      return { status: 'IN_PROGRESS', order: getOrderById(orderId) };
    }
    return { status: 'ACQUIRED', order: getOrderById(orderId)! };
  }
);

/**
 * Atomic stock locking for STOCK_ACCOUNT orders.
 * Guarantees no two orders ever claim the same ready account.
 */
export const claimAndLockStockAccount = db.transaction(
  (productId: number, orderId: string, defaultCost: number) => {
    const row = db
      .prepare(
        `
      SELECT id, credential_payload, cost_toman
      FROM stock_accounts
      WHERE product_id = ? AND status = 'AVAILABLE'
      ORDER BY id ASC
      LIMIT 1
    `
      )
      .get(productId) as
      | { id: number; credential_payload: string; cost_toman: number }
      | undefined;

    if (!row) {
      throw new Error('OUT_OF_STOCK');
    }

    const updateResult = db
      .prepare(
        `
      UPDATE stock_accounts
      SET status = 'SOLD', order_id = ?, sold_at = datetime('now')
      WHERE id = ? AND status = 'AVAILABLE'
    `
      )
      .run(orderId, row.id);

    if (updateResult.changes !== 1) {
      throw new Error('STOCK_LOCK_CONFLICT');
    }

    const remainingRow = db
      .prepare(
        `SELECT COUNT(*) as cnt FROM stock_accounts WHERE product_id = ? AND status = 'AVAILABLE'`
      )
      .get(productId) as { cnt: number };

    return {
      stockId: row.id,
      credentialPayload: row.credential_payload,
      costToman: row.cost_toman > 0 ? row.cost_toman : defaultCost,
      remainingStock: remainingRow.cnt,
    };
  }
);

export function createAdminAlert(params: {
  level: 'INFO' | 'WARNING' | 'CRITICAL';
  title: string;
  message: string;
  orderId?: string | null;
}): AdminAlertRow {
  const info = db
    .prepare(
      `
    INSERT INTO admin_alerts (level, title, message, order_id)
    VALUES (?, ?, ?, ?)
  `
    )
    .run(params.level, params.title, params.message, params.orderId || null);

  return db
    .prepare('SELECT * FROM admin_alerts WHERE id = ?')
    .get(Number(info.lastInsertRowid)) as AdminAlertRow;
}

export function getReadOnlyOrderContext(orderId?: string): string {
  if (orderId) {
    const cleanId = orderId.trim().toUpperCase();
    const order = db
      .prepare(
        `SELECT id, product_title, product_type, channel, amount_paid, status, created_at, completed_at
         FROM orders WHERE id = ?`
      )
      .get(cleanId) as
      | {
          id: string;
          product_title: string;
          product_type: string;
          channel: string;
          amount_paid: number;
          status: string;
          created_at: string;
          completed_at: string | null;
        }
      | undefined;

    if (!order) {
      return `سفارشی با شناسه ${cleanId} در سیستم یافت نشد.`;
    }

    const statusFaMap: Record<string, string> = {
      PENDING_PAYMENT: 'در انتظار پرداخت درگاه',
      PAID_PROCESSING: 'پرداخت شده · در حال پردازش خودکار',
      COMPLETED: 'تکمیل و تحویل داده‌شده',
      FAILED: 'خطا در تحویل خودکار (در صف بررسی ادمین)',
      NEEDS_REVIEW: 'نیازمند بررسی ادمین',
    };

    return `اطلاعات خواندنی سفارش ${order.id}: محصول «${order.product_title}»، نوع تحویل ${
      order.product_type === 'API_TOPUP' ? 'شارژ/کد آنی API' : 'اکانت آماده انبار'
    }، کانال خرید ${order.channel === 'TELEGRAM' ? 'ربات تلگرام' : 'وب‌سایت'}، مبلغ ${order.amount_paid.toLocaleString(
      'fa-IR'
    )} تومان، وضعیت فعلی: ${statusFaMap[order.status] || order.status}، زمان ثبت: ${
      order.created_at
    }${order.completed_at ? `، زمان تحویل: ${order.completed_at}` : ''}.`;
  }

  const catalog = getPublicCatalog();
  const catalogSummary = catalog
    .map(
      (p) =>
        `- ${p.title} (${p.price_toman.toLocaleString('fa-IR')} تومان | ${
          p.product_type === 'API_TOPUP'
            ? 'تحویل کد آنی'
            : p.available_stock > 0
              ? `موجود در انبار: ${p.available_stock} عدد`
              : 'ناموجود'
        })`
    )
    .join('\n');

  return `کاتالوگ فعلی فروشگاه:\n${catalogSummary}`;
}

// ==========================================
// LeagueFun & Legends of Loyalty + EXP Habit + Community Blog
// ==========================================
export const USD_TO_TOMAN_RATE = 75000;
export const XP_PER_USD = 10;
export const XP_PER_DAILY_CHECKIN = 20;
export const XP_PER_REFERRAL = 50;
export const XP_PER_PUBLISHED_BLOG = 40;
export const XP_PER_BONUS_STAR = 500;

export const REWARD_POINTS_PER_USD = 10; // $1 purchase = 10 purchase reward points (separate from EXP)
export const REWARD_REDEEM_POINTS = 250; // $25 = 250 points -> 100,000 Toman discount or cashout
export const REWARD_VOUCHER_TOMAN = 100000;
export const USD_PER_SELLBACK_SLOT = 50; // Every $50 spent unlocks 1 fair buyback sell slot for supported system codes

const STAGE_AVATARS: Record<LeagueTier, string> = {
  BLUE: '/src/assets/images/avatar_blue_league_1796895013510.jpg',
  SILVER: '/src/assets/images/avatar_silver_league_1796895014250.jpg',
  GOLD: '/src/assets/images/avatar_gold_league_1796895014399.jpg',
  DIAMOND: '/src/assets/images/avatar_diamond_legend_1796895014141.jpg',
};

function normalizeContact(raw: string): string {
  return raw.trim().toLowerCase();
}

function generateReferralCode(): string {
  return `TKG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function generateDiscountVoucherCode(prefix = 'OFF100K'): string {
  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export function maskSellbackCode(raw: string): string {
  const clean = raw.trim();
  if (clean.length <= 6) return '****';
  return `${clean.slice(0, 3)}****${clean.slice(-3)}`;
}

export function getTehranDateString(offsetDays = 0): string {
  const date = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran' }).format(date);
}

export function computeClubProfile(row: ClubMemberRow, monthlyRank: number): ClubMemberProfile {
  const exp_points = row.exp_points || 0;
  const reward_points = row.reward_points || 0;
  const total_usd_spent = row.total_usd_spent || 0;
  const sellback_used_slots = row.sellback_used_slots || 0;
  const totalEarnedSellbackSlots = Math.floor(total_usd_spent / USD_PER_SELLBACK_SLOT);
  const available_sellback_slots = Math.max(0, totalEarnedSellbackSlots - sellback_used_slots);
  const usd_to_next_sellback_slot =
    USD_PER_SELLBACK_SLOT - (total_usd_spent % USD_PER_SELLBACK_SLOT);
  const redeemable_100k_count = Math.floor(reward_points / REWARD_REDEEM_POINTS);
  const reward_to_next_100k = REWARD_REDEEM_POINTS - (reward_points % REWARD_REDEEM_POINTS);

  const accelerated_stars = Math.floor(row.qualified_referrals / 4);
  const exp_stars = Math.floor(exp_points / XP_PER_BONUS_STAR);
  const exp_to_next_star = XP_PER_BONUS_STAR - (exp_points % XP_PER_BONUS_STAR);
  const checked_in_today = row.last_checkin_date === getTehranDateString();
  const total_stars = Math.max(1, row.base_months + accelerated_stars + exp_stars);

  // 4-Tier LeagueFun Progression:
  // 1..7 -> Blue Stars (1/month)
  // 8..14 -> Silver Stars (after 7 Blue)
  // 15..21 -> Gold Stars (after 7 Silver)
  // >= 22 -> Diamond Legend Star (after 7 Gold)
  const blue_stars = Math.min(total_stars, 7);
  const silver_stars = Math.max(0, Math.min(total_stars - 7, 7));
  const gold_stars = Math.max(0, Math.min(total_stars - 14, 7));
  const has_diamond_star = total_stars >= 22;
  const diamond_stars = has_diamond_star ? total_stars - 21 : 0;

  let league_tier: LeagueTier = 'BLUE';
  let league_title = 'ستاره آبی';
  let tier_stars = blue_stars;

  if (has_diamond_star) {
    league_tier = 'DIAMOND';
    league_title = 'اسطوره الماس‌نشان';
    tier_stars = diamond_stars;
  } else if (total_stars >= 15) {
    league_tier = 'GOLD';
    league_title = 'ستاره طلایی';
    tier_stars = gold_stars;
  } else if (total_stars >= 8) {
    league_tier = 'SILVER';
    league_title = 'ستاره نقره‌ای';
    tier_stars = silver_stars;
  }

  const referrals_to_next_star = 4 - (row.qualified_referrals % 4);
  const tavana_eligible = monthlyRank > 0 && monthlyRank <= 10;
  const board_eligible = monthlyRank > 0 && monthlyRank <= 10;

  let governance_role: string | null = null;
  if (monthlyRank >= 1 && monthlyRank <= 3) {
    governance_role =
      'هیئت امنا و هیئت مدیره برنامه + رئیس شورای گیمینگ و بنیان‌گذار بازی سه‌بعدی شهر توانا';
  } else if (monthlyRank >= 4 && monthlyRank <= 10) {
    governance_role =
      'مالک زمین با مجوز ساخت‌وساز متاورس شهر توانا (AbleCity) + نامزد کرسی شورای شهر توانا و هیئت امنا';
  } else if (monthlyRank >= 11 && monthlyRank <= 20) {
    governance_role = 'در صف صعود به صدر جدول ۱۰ نفره شهر توانا';
  }

  return {
    ...row,
    exp_points,
    reward_points,
    total_usd_spent,
    sellback_used_slots,
    available_sellback_slots,
    usd_to_next_sellback_slot,
    redeemable_100k_count,
    reward_to_next_100k,
    checkin_streak: row.checkin_streak || 0,
    last_checkin_date: row.last_checkin_date || null,
    accelerated_stars,
    exp_stars,
    exp_to_next_star,
    checked_in_today,
    total_stars,
    blue_stars,
    silver_stars,
    gold_stars,
    diamond_stars,
    has_diamond_star,
    league_tier,
    league_title,
    tier_stars,
    tier_target: 7,
    avatar_url: STAGE_AVATARS[league_tier],
    referrals_to_next_star,
    monthly_rank: monthlyRank,
    tavana_eligible,
    board_eligible,
    governance_role,
    is_legend_patron: total_usd_spent >= 100,
    legend_title:
      total_usd_spent >= 100
        ? 'اسطوره حمایت و حامی کوثر (Legend Patron - صندلی ۶ ماهه)'
        : null,
    legend_display_pref: (row.legend_display_pref || 'PHOTO') as 'PHOTO' | 'GMAIL',
    legend_entrance_unlocked: total_usd_spent >= 100,
    legend_seat_code:
      total_usd_spent >= 100 ? `KOWSAR-LEGEND-${String(row.id).padStart(3, '0')}` : null,
    legend_tenure_months: total_usd_spent >= 100 ? 6 : undefined,
  };
}

export function getClubLeaderboard(limit = 20): ClubMemberProfile[] {
  const rows = db
    .prepare(
      `
      SELECT *,
        (base_months + (qualified_referrals / 4) + (exp_points / 500)) as computed_stars
      FROM club_members
      ORDER BY qualified_referrals DESC, computed_stars DESC, exp_points DESC, total_purchases DESC, id ASC
      LIMIT ?
    `
    )
    .all(limit) as ClubMemberRow[];

  return rows.map((row, idx) => computeClubProfile(row, idx + 1));
}

function getMemberRank(memberId: number): number {
  const allOrdered = db
    .prepare(
      `
      SELECT id
      FROM club_members
      ORDER BY qualified_referrals DESC, (base_months + (qualified_referrals / 4) + (exp_points / 500)) DESC, exp_points DESC, total_purchases DESC, id ASC
    `
    )
    .all() as Array<{ id: number }>;

  const idx = allOrdered.findIndex((r) => r.id === memberId);
  return idx >= 0 ? idx + 1 : 0;
}

export function registerOrGetClubMember(params: {
  memberName: string;
  contact: string;
  referredByCode?: string | null;
}): ClubMemberProfile {
  const contact = normalizeContact(params.contact);
  if (contact.length < 3) {
    throw new Error('لطفاً شماره موبایل یا آیدی تلگرام معتبر وارد کنید.');
  }

  let existing = db
    .prepare(`SELECT * FROM club_members WHERE contact = ?`)
    .get(contact) as ClubMemberRow | undefined;

  if (!existing) {
    const cleanRef = params.referredByCode ? params.referredByCode.trim().toUpperCase() : null;
    const validReferrer = cleanRef
      ? (db
          .prepare(`SELECT referral_code FROM club_members WHERE referral_code = ?`)
          .get(cleanRef) as { referral_code: string } | undefined)
      : undefined;

    const myCode = generateReferralCode();
    const info = db
      .prepare(
        `
        INSERT INTO club_members (member_name, contact, referral_code, referred_by_code, base_months, exp_points)
        VALUES (?, ?, ?, ?, 1, 20)
      `
      )
      .run(
        params.memberName.trim() || 'همراه گرامی',
        contact,
        myCode,
        validReferrer ? validReferrer.referral_code : null
      );

    existing = db
      .prepare(`SELECT * FROM club_members WHERE id = ?`)
      .get(Number(info.lastInsertRowid)) as ClubMemberRow;
  }

  return attachMemberRewardsHistory(computeClubProfile(existing, getMemberRank(existing.id)));
}

function attachMemberRewardsHistory(profile: ClubMemberProfile): ClubMemberProfile {
  const voucherRows = db
    .prepare(
      `SELECT id, code, amount_toman, points_spent, redemption_type, payout_destination, status, used_order_id, created_at
       FROM discount_vouchers
       WHERE member_id = ?
       ORDER BY id DESC
       LIMIT 15`
    )
    .all(profile.id) as DiscountVoucherRow[];

  const sellbackRows = db
    .prepare(
      `SELECT id, product_id, brand_title, code_payload, offered_payout_toman, payout_method, status, admin_note, created_at
       FROM giftcard_sellbacks
       WHERE member_id = ?
       ORDER BY id DESC
       LIMIT 15`
    )
    .all(profile.id) as GiftcardSellbackRow[];

  const lootboxRows = db
    .prepare(
      `SELECT id, prize_type, prize_label, prize_value, status, unlock_date, created_at, claimed_at
       FROM lootbox_spins
       WHERE member_id = ?
       ORDER BY id DESC
       LIMIT 20`
    )
    .all(profile.id) as Array<{
      id: number;
      prize_type: any;
      prize_label: string;
      prize_value: number;
      status: any;
      unlock_date: string;
      created_at: string;
      claimed_at: string | null;
    }>;

  const nowMs = Date.now();
  const lootboxPrizes = lootboxRows.map((item) => {
    const unlockMs = new Date(item.unlock_date).getTime();
    const daysRemaining = Math.max(0, Math.ceil((unlockMs - nowMs) / (1000 * 60 * 60 * 24)));
    let currentStatus = item.status;
    if (currentStatus === 'LOCKED_45_DAYS' && daysRemaining <= 0) {
      currentStatus = 'UNLOCKED';
      db.prepare(`UPDATE lootbox_spins SET status = 'UNLOCKED' WHERE id = ?`).run(item.id);
    }
    return {
      ...item,
      status: currentStatus,
      days_remaining: daysRemaining,
    };
  });

  return {
    ...profile,
    vouchers: voucherRows.map((v) => ({
      id: v.id,
      code: v.code,
      amount_toman: v.amount_toman,
      points_spent: v.points_spent,
      redemption_type: v.redemption_type,
      payout_destination: v.payout_destination ? maskContact(v.payout_destination) : null,
      status: v.status,
      used_order_id: v.used_order_id,
      created_at: v.created_at,
    })),
    sellbacks: sellbackRows.map((s) => ({
      id: s.id,
      product_id: s.product_id,
      brand_title: s.brand_title,
      masked_code: maskSellbackCode(s.code_payload),
      offered_payout_toman: s.offered_payout_toman,
      payout_method: maskContact(s.payout_method),
      status: s.status,
      admin_note: s.admin_note,
      created_at: s.created_at,
    })),
    lootbox_prizes: lootboxPrizes,
  };
}

export function getClubMemberByLookup(query: string): ClubMemberProfile | null {
  const trimmed = query.trim();
  if (!trimmed) return null;
  const row = db
    .prepare(`SELECT * FROM club_members WHERE contact = ? OR referral_code = ?`)
    .get(normalizeContact(trimmed), trimmed.toUpperCase()) as ClubMemberRow | undefined;

  if (!row) return null;
  const profile = computeClubProfile(row, getMemberRank(row.id));
  return attachMemberRewardsHistory(profile);
}

export const performDailyCheckin = db.transaction((lookupQuery: string) => {
  const trimmed = lookupQuery.trim();
  if (trimmed.length < 3) {
    throw new Error('لطفاً شماره تماس، آیدی تلگرام یا کد دعوت معتبر وارد کنید.');
  }

  const row = db
    .prepare(`SELECT * FROM club_members WHERE contact = ? OR referral_code = ?`)
    .get(normalizeContact(trimmed), trimmed.toUpperCase()) as ClubMemberRow | undefined;

  if (!row) {
    throw new Error('ابتدا کارت عضویت لیگ‌فان خود را بسازید تا امتیاز EXP حضور روزانه برایتان ثبت شود.');
  }

  const today = getTehranDateString(0);
  const yesterday = getTehranDateString(-1);

  if (row.last_checkin_date === today) {
    return {
      alreadyCheckedIn: true,
      earnedExp: 0,
      member: attachMemberRewardsHistory(computeClubProfile(row, getMemberRank(row.id))),
    };
  }

  const nextStreak = row.last_checkin_date === yesterday ? (row.checkin_streak || 0) + 1 : 1;
  const streakBonus = Math.min(15, (nextStreak - 1) * 5);
  const earnedExp = XP_PER_DAILY_CHECKIN + streakBonus;

  const updateRes = db
    .prepare(
      `
      UPDATE club_members
      SET exp_points = exp_points + ?,
          checkin_streak = ?,
          last_checkin_date = ?
      WHERE id = ? AND (last_checkin_date IS NULL OR last_checkin_date != ?)
    `
    )
    .run(earnedExp, nextStreak, today, row.id, today);

  if (updateRes.changes !== 1) {
    const fresh = db.prepare(`SELECT * FROM club_members WHERE id = ?`).get(row.id) as ClubMemberRow;
    return {
      alreadyCheckedIn: true,
      earnedExp: 0,
      member: attachMemberRewardsHistory(computeClubProfile(fresh, getMemberRank(fresh.id))),
    };
  }

  const updated = db.prepare(`SELECT * FROM club_members WHERE id = ?`).get(row.id) as ClubMemberRow;
  return {
    alreadyCheckedIn: false,
    earnedExp,
    member: attachMemberRewardsHistory(computeClubProfile(updated, getMemberRank(updated.id))),
  };
});

export const creditOrderReferralAndMembership = db.transaction(
  (params: {
    orderId: string;
    customerName: string;
    customerContact: string;
    referralCode?: string | null;
    amountPaid?: number;
  }) => {
    // Strictly idempotent per orderId: prevent double referral/purchase credits
    const markRes = db
      .prepare(`UPDATE orders SET referral_credited = 1 WHERE id = ? AND referral_credited = 0`)
      .run(params.orderId);
    if (markRes.changes !== 1) {
      return;
    }

    const paidAmount = Math.max(0, params.amountPaid ?? USD_TO_TOMAN_RATE);
    const usdUnits = Math.floor(paidAmount / USD_TO_TOMAN_RATE);
    const purchaseExp = usdUnits * XP_PER_USD;
    const purchaseRewardPts = usdUnits * REWARD_POINTS_PER_USD;

    const contact = normalizeContact(params.customerContact);
    let buyer = db
      .prepare(`SELECT * FROM club_members WHERE contact = ?`)
      .get(contact) as ClubMemberRow | undefined;

    const cleanRef = params.referralCode ? params.referralCode.trim().toUpperCase() : null;

    const instantCashbackToman = Math.round(paidAmount * 0.05);

    if (!buyer) {
      const validReferrer = cleanRef
        ? (db
            .prepare(`SELECT referral_code, contact FROM club_members WHERE referral_code = ?`)
            .get(cleanRef) as { referral_code: string; contact: string } | undefined)
        : undefined;

      const safeReferredBy =
        validReferrer && validReferrer.contact !== contact ? validReferrer.referral_code : null;

      const myCode = generateReferralCode();
      db.prepare(
        `
        INSERT INTO club_members (
          member_name, contact, referral_code, referred_by_code,
          base_months, total_purchases, exp_points, reward_points, total_usd_spent, wallet_balance_toman
        )
        VALUES (?, ?, ?, ?, 1, 1, ?, ?, ?, ?)
      `
      ).run(
        params.customerName.trim() || 'همراه گرامی',
        contact,
        myCode,
        safeReferredBy,
        20 + purchaseExp,
        purchaseRewardPts,
        usdUnits,
        instantCashbackToman
      );

      buyer = db.prepare(`SELECT * FROM club_members WHERE contact = ?`).get(contact) as ClubMemberRow;
    } else {
      db.prepare(
        `UPDATE club_members
         SET total_purchases = total_purchases + 1,
             exp_points = exp_points + ?,
             reward_points = reward_points + ?,
             total_usd_spent = total_usd_spent + ?,
             wallet_balance_toman = wallet_balance_toman + ?
         WHERE id = ?`
      ).run(purchaseExp, purchaseRewardPts, usdUnits, instantCashbackToman, buyer.id);
    }

    if (cleanRef && cleanRef.startsWith('STRM-')) {
      db.prepare(
        `UPDATE streamer_partners
         SET total_referred_orders = total_referred_orders + 1,
             total_earned_toman = total_earned_toman + ?
         WHERE promo_code = ?`
      ).run(instantCashbackToman, cleanRef);
    }

    const effectiveRefCode = cleanRef || buyer.referred_by_code;
    if (effectiveRefCode && effectiveRefCode !== buyer.referral_code) {
      const referrer = db
        .prepare(`SELECT id, contact FROM club_members WHERE referral_code = ?`)
        .get(effectiveRefCode) as { id: number; contact: string } | undefined;
      if (referrer && referrer.contact !== contact) {
        db.prepare(
          `UPDATE club_members SET qualified_referrals = qualified_referrals + 1, exp_points = exp_points + ? WHERE id = ?`
        ).run(XP_PER_REFERRAL, referrer.id);
      }
    }
  }
);

export function getAllClubMembersAdmin(limit = 100): ClubMemberProfile[] {
  return getClubLeaderboard(limit);
}

export function grantMonthlyStarToAllMembers(): number {
  const info = db.prepare(`UPDATE club_members SET base_months = base_months + 1`).run();
  return info.changes;
}

export function updateClubMemberAdmin(params: {
  memberId: number;
  addMonths?: number;
  tavanaPlotCode?: string | null;
}): ClubMemberProfile | null {
  const existing = db
    .prepare(`SELECT * FROM club_members WHERE id = ?`)
    .get(params.memberId) as ClubMemberRow | undefined;

  if (!existing) return null;

  const delta = typeof params.addMonths === 'number' && Number.isFinite(params.addMonths)
    ? Math.max(0, Math.round(params.addMonths))
    : 0;
  const nextPlot =
    params.tavanaPlotCode !== undefined
      ? params.tavanaPlotCode?.trim() || null
      : existing.tavana_plot_code;

  db.prepare(
    `UPDATE club_members SET base_months = base_months + ?, tavana_plot_code = ? WHERE id = ?`
  ).run(delta, nextPlot, params.memberId);

  const updated = db
    .prepare(`SELECT * FROM club_members WHERE id = ?`)
    .get(params.memberId) as ClubMemberRow;

  return computeClubProfile(updated, getMemberRank(updated.id));
}

export function getAutoRetryCandidates(): OrderRow[] {
  return db
    .prepare(
      `
      SELECT *
      FROM orders
      WHERE status = 'FAILED'
        AND product_type = 'API_TOPUP'
        AND payment_ref IS NOT NULL
        AND datetime(created_at) >= datetime('now', '-24 hours')
      ORDER BY created_at ASC
      LIMIT 10
    `
    )
    .all() as OrderRow[];
}

// ==========================================
// Community Gaming Experiences Blog Helpers
// ==========================================
export function getPublishedBlogPosts(limit = 30): PublicBlogPost[] {
  const rows = db
    .prepare(
      `
      SELECT id, author_name, author_contact, game_or_team, title, content, exp_awarded, created_at, published_at
      FROM blog_posts
      WHERE status = 'PUBLISHED'
      ORDER BY published_at DESC, id DESC
      LIMIT ?
    `
    )
    .all(limit) as Array<Omit<BlogPostRow, 'status'>>;

  return rows.map((r) => {
    let author_tier: LeagueTier | null = null;
    let author_avatar: string | null = null;

    if (r.author_contact) {
      const m = getClubMemberByLookup(r.author_contact);
      if (m) {
        author_tier = m.league_tier;
        author_avatar = m.avatar_url;
      }
    }

    // Never expose author_contact on public blog listing
    return {
      id: r.id,
      author_name: r.author_name,
      game_or_team: r.game_or_team,
      title: r.title,
      content: r.content,
      exp_awarded: r.exp_awarded,
      created_at: r.created_at,
      published_at: r.published_at,
      author_tier,
      author_avatar,
    };
  });
}

export function submitBlogPost(params: {
  authorName: string;
  authorContact: string;
  gameOrTeam: string;
  title: string;
  content: string;
}): BlogPostRow {
  const authorName = params.authorName.trim().slice(0, 80);
  const authorContact = params.authorContact.trim().slice(0, 120);
  const gameOrTeam = params.gameOrTeam.trim().slice(0, 80);
  const title = params.title.trim().slice(0, 140);
  const content = params.content.trim().slice(0, 3000);

  if (authorName.length < 2 || gameOrTeam.length < 2 || title.length < 5 || content.length < 20) {
    throw new Error('لطفاً نام، نام بازی/تیم، عنوان (حداقل ۵ حرف) و متن تجربه (حداقل ۲۰ حرف) را کامل بنویسید.');
  }

  const info = db
    .prepare(
      `
      INSERT INTO blog_posts (author_name, author_contact, game_or_team, title, content, status)
      VALUES (?, ?, ?, ?, ?, 'PENDING')
    `
    )
    .run(authorName, authorContact, gameOrTeam, title, content);

  return db
    .prepare(`SELECT * FROM blog_posts WHERE id = ?`)
    .get(Number(info.lastInsertRowid)) as BlogPostRow;
}

export function getAdminBlogPosts(): BlogPostRow[] {
  return db
    .prepare(
      `
      SELECT *
      FROM blog_posts
      ORDER BY CASE status WHEN 'PENDING' THEN 0 WHEN 'PUBLISHED' THEN 1 ELSE 2 END, id DESC
      LIMIT 150
    `
    )
    .all() as BlogPostRow[];
}

export const moderateBlogPost = db.transaction(
  (params: { postId: number; status: BlogPostStatus }): { post: BlogPostRow | null; expGrantedToMember: boolean } => {
    const existing = db
      .prepare(`SELECT * FROM blog_posts WHERE id = ?`)
      .get(params.postId) as BlogPostRow | undefined;

    if (!existing) {
      return { post: null, expGrantedToMember: false };
    }

    let expGrantedToMember = false;

    if (params.status === 'PUBLISHED') {
      const shouldAward = existing.exp_awarded === 0;
      const nextExpAwarded = shouldAward ? XP_PER_PUBLISHED_BLOG : existing.exp_awarded;

      db.prepare(
        `
        UPDATE blog_posts
        SET status = 'PUBLISHED',
            exp_awarded = ?,
            published_at = COALESCE(published_at, datetime('now'))
        WHERE id = ?
      `
      ).run(nextExpAwarded, params.postId);

      if (shouldAward && existing.author_contact) {
        const cleanContact = normalizeContact(existing.author_contact);
        const upperCode = existing.author_contact.trim().toUpperCase();
        const res = db
          .prepare(
            `UPDATE club_members SET exp_points = exp_points + ? WHERE contact = ? OR referral_code = ?`
          )
          .run(XP_PER_PUBLISHED_BLOG, cleanContact, upperCode);
        if (res.changes > 0) {
          expGrantedToMember = true;
        }
      }
    } else {
      db.prepare(`UPDATE blog_posts SET status = ? WHERE id = ?`).run(params.status, params.postId);
    }

    const updated = db
      .prepare(`SELECT * FROM blog_posts WHERE id = ?`)
      .get(params.postId) as BlogPostRow;
    return { post: updated, expGrantedToMember };
  }
);

export function deleteBlogPost(postId: number): boolean {
  const info = db.prepare(`DELETE FROM blog_posts WHERE id = ?`).run(postId);
  return info.changes > 0;
}

// ==========================================
// Separate $1 Purchase Rewards ($25 -> 100k Discount/Cash) & $50 Fair Sellback Helpers
// ==========================================
export function validateDiscountVoucher(rawCode: string): {
  valid: boolean;
  code: string;
  discountAmount: number;
} | null {
  const cleanCode = rawCode.trim().toUpperCase();
  if (!cleanCode) return null;

  const row = db
    .prepare(
      `SELECT code, amount_toman FROM discount_vouchers
       WHERE code = ? AND status = 'ACTIVE' AND redemption_type = 'DISCOUNT_CODE'`
    )
    .get(cleanCode) as { code: string; amount_toman: number } | undefined;

  if (!row) return null;
  return { valid: true, code: row.code, discountAmount: row.amount_toman };
}

export const redeemMemberRewardPoints = db.transaction(
  (params: {
    query: string;
    mode: VoucherRedemptionType;
    payoutDestination?: string | null;
  }) => {
    const cleanQuery = params.query.trim();
    if (cleanQuery.length < 3) {
      throw new Error('شماره تماس، آیدی تلگرام یا کد دعوت معتبر نیست.');
    }

    const member = db
      .prepare(`SELECT * FROM club_members WHERE contact = ? OR referral_code = ?`)
      .get(normalizeContact(cleanQuery), cleanQuery.toUpperCase()) as ClubMemberRow | undefined;

    if (!member) {
      throw new Error('عضو باشگاه یافت نشد. ابتدا کارت باشگاه لیگ‌فان خود را ثبت کنید.');
    }

    const cleanDest = params.payoutDestination ? params.payoutDestination.trim().slice(0, 120) : '';
    if (params.mode === 'CASH_PAYOUT' && cleanDest.length < 6) {
      throw new Error('برای تسویه نقدی ۱۰۰ هزار تومانی، شماره کارت یا شبای معتبر وارد کنید.');
    }

    const deductRes = db
      .prepare(
        `UPDATE club_members
         SET reward_points = reward_points - ?
         WHERE id = ? AND reward_points >= ?`
      )
      .run(REWARD_REDEEM_POINTS, member.id, REWARD_REDEEM_POINTS);

    if (deductRes.changes !== 1) {
      throw new Error(
        `حداقل ${REWARD_REDEEM_POINTS.toLocaleString('fa-IR')} امتیاز خرید (معادل ۲۵ دلار خرید) برای تبدیل به ۱۰۰,۰۰۰ تومان نیاز است.`
      );
    }

    const code = generateDiscountVoucherCode(params.mode === 'DISCOUNT_CODE' ? 'OFF100K' : 'CASH100K');
    const initialStatus: VoucherStatus =
      params.mode === 'DISCOUNT_CODE' ? 'ACTIVE' : 'PENDING_PAYOUT';

    const info = db
      .prepare(
        `INSERT INTO discount_vouchers (
          code, member_id, amount_toman, points_spent, redemption_type, payout_destination, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        code,
        member.id,
        REWARD_VOUCHER_TOMAN,
        REWARD_REDEEM_POINTS,
        params.mode,
        params.mode === 'CASH_PAYOUT' ? cleanDest : null,
        initialStatus
      );

    const voucher = db
      .prepare(`SELECT * FROM discount_vouchers WHERE id = ?`)
      .get(Number(info.lastInsertRowid)) as DiscountVoucherRow;

    const updatedMember = db
      .prepare(`SELECT * FROM club_members WHERE id = ?`)
      .get(member.id) as ClubMemberRow;

    return {
      voucher,
      member: attachMemberRewardsHistory(
        computeClubProfile(updatedMember, getMemberRank(updatedMember.id))
      ),
    };
  }
);

export const submitGiftcardSellback = db.transaction(
  (params: {
    query: string;
    productId: number;
    codePayload: string;
    payoutMethod: string;
  }) => {
    const cleanQuery = params.query.trim();
    const cleanCode = params.codePayload.trim().slice(0, 140);
    const cleanPayout = params.payoutMethod.trim().slice(0, 120);

    if (cleanQuery.length < 3) {
      throw new Error('مشخصات عضویت معتبر نیست.');
    }
    if (cleanCode.length < 6) {
      throw new Error('کد گیفت‌کارت یا شارژ باید حداقل ۶ کاراکتر باشد.');
    }
    if (cleanPayout.length < 6) {
      throw new Error('شماره کارت، شبا یا حساب مقصد تسویه را وارد کنید.');
    }

    const product = getProductById(params.productId);
    if (!product || !product.is_active || product.product_type !== 'API_TOPUP') {
      throw new Error(
        'طبق قانون برنامه، فقط کدها و گیفت‌کارت‌هایی که در کاتالوگ فعال فروشگاه کار می‌کنیم مشمول خرید منصفانه ۵۰ دلاری هستند.'
      );
    }

    const member = db
      .prepare(`SELECT * FROM club_members WHERE contact = ? OR referral_code = ?`)
      .get(normalizeContact(cleanQuery), cleanQuery.toUpperCase()) as ClubMemberRow | undefined;

    if (!member) {
      throw new Error('عضو باشگاه یافت نشد.');
    }

    const duplicate = db
      .prepare(`SELECT id FROM giftcard_sellbacks WHERE code_payload = ? AND status != 'REJECTED'`)
      .get(cleanCode) as { id: number } | undefined;

    if (duplicate) {
      throw new Error('این کد قبلاً در صف بررسی یا خرید سیستم ثبت شده است.');
    }

    const slotRes = db
      .prepare(
        `UPDATE club_members
         SET sellback_used_slots = sellback_used_slots + 1
         WHERE id = ? AND ((total_usd_spent / ?) - sellback_used_slots) >= 1`
      )
      .run(member.id, USD_PER_SELLBACK_SLOT);

    if (slotRes.changes !== 1) {
      throw new Error(
        `برای فروش کد با قیمت منصفانه، به ازای هر ${USD_PER_SELLBACK_SLOT} دلار خرید یک سهمیه باز می‌شود.`
      );
    }

    // Fair buyback rate: 85% of current active catalog price (rounded to nearest 1,000 Toman)
    const fairOfferToman = Math.max(
      50000,
      Math.round((product.price_toman * 0.85) / 1000) * 1000
    );

    const info = db
      .prepare(
        `INSERT INTO giftcard_sellbacks (
          member_id, member_name, member_contact, product_id, brand_title,
          code_payload, face_value_toman, offered_payout_toman, payout_method, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')`
      )
      .run(
        member.id,
        member.member_name,
        member.contact,
        product.id,
        product.title,
        cleanCode,
        product.price_toman,
        fairOfferToman,
        cleanPayout
      );

    const sellback = db
      .prepare(`SELECT * FROM giftcard_sellbacks WHERE id = ?`)
      .get(Number(info.lastInsertRowid)) as GiftcardSellbackRow;

    const updatedMember = db
      .prepare(`SELECT * FROM club_members WHERE id = ?`)
      .get(member.id) as ClubMemberRow;

    return {
      sellback,
      member: attachMemberRewardsHistory(
        computeClubProfile(updatedMember, getMemberRank(updatedMember.id))
      ),
    };
  }
);

export function getAdminRewardsOverview() {
  const sellbacks = db
    .prepare(
      `SELECT * FROM giftcard_sellbacks
       ORDER BY CASE status WHEN 'PENDING' THEN 0 WHEN 'APPROVED_PAID' THEN 1 ELSE 2 END, id DESC
       LIMIT 100`
    )
    .all() as GiftcardSellbackRow[];

  const cashouts = db
    .prepare(
      `SELECT v.*, m.member_name, m.contact as member_contact
       FROM discount_vouchers v
       JOIN club_members m ON m.id = v.member_id
       WHERE v.redemption_type = 'CASH_PAYOUT'
       ORDER BY CASE v.status WHEN 'PENDING_PAYOUT' THEN 0 ELSE 1 END, v.id DESC
       LIMIT 100`
    )
    .all();

  return { sellbacks, cashouts };
}

export const moderateGiftcardSellback = db.transaction(
  (params: { sellbackId: number; status: SellbackStatus; adminNote?: string | null }) => {
    const existing = db
      .prepare(`SELECT * FROM giftcard_sellbacks WHERE id = ?`)
      .get(params.sellbackId) as GiftcardSellbackRow | undefined;

    if (!existing) return null;

    if (params.status === 'REJECTED' && existing.status !== 'REJECTED') {
      // Restore the member's $50 sellback slot if the code submission is rejected
      db.prepare(
        `UPDATE club_members
         SET sellback_used_slots = CASE WHEN sellback_used_slots > 0 THEN sellback_used_slots - 1 ELSE 0 END
         WHERE id = ?`
      ).run(existing.member_id);
    } else if (existing.status === 'REJECTED' && params.status !== 'REJECTED') {
      const slotRes = db
        .prepare(
          `UPDATE club_members
           SET sellback_used_slots = sellback_used_slots + 1
           WHERE id = ? AND ((total_usd_spent / ?) - sellback_used_slots) >= 1`
        )
        .run(existing.member_id, USD_PER_SELLBACK_SLOT);
      if (slotRes.changes !== 1) {
        throw new Error('سهمیه ۵۰ دلاری کاربر برای بازگرداندن این درخواست کافی نیست.');
      }
    }

    const cleanNote = params.adminNote !== undefined ? params.adminNote?.trim().slice(0, 300) || null : existing.admin_note;

    db.prepare(
      `UPDATE giftcard_sellbacks
       SET status = ?, admin_note = ?, reviewed_at = datetime('now')
       WHERE id = ?`
    ).run(params.status, cleanNote, params.sellbackId);

    return db
      .prepare(`SELECT * FROM giftcard_sellbacks WHERE id = ?`)
      .get(params.sellbackId) as GiftcardSellbackRow;
  }
);

export function markCashPayoutPaid(voucherId: number): DiscountVoucherRow | null {
  const info = db
    .prepare(
      `UPDATE discount_vouchers
       SET status = 'PAID', used_at = datetime('now')
       WHERE id = ? AND redemption_type = 'CASH_PAYOUT' AND status = 'PENDING_PAYOUT'`
    )
    .run(voucherId);

  if (info.changes === 0) {
    return db
      .prepare(`SELECT * FROM discount_vouchers WHERE id = ?`)
      .get(voucherId) as DiscountVoucherRow | null;
  }

  return db
    .prepare(`SELECT * FROM discount_vouchers WHERE id = ?`)
    .get(voucherId) as DiscountVoucherRow;
}

export const claimSocialTask = db.transaction((params: { query: string; platform: string }) => {
  const trimmed = params.query.trim();
  const platform = params.platform.trim().toUpperCase();
  if (!['TELEGRAM', 'WHATSAPP', 'YOUTUBE', 'APARAT'].includes(platform)) {
    throw new Error('پلتفرم اجتماعی نامعتبر است.');
  }

  const member = db
    .prepare(`SELECT * FROM club_members WHERE contact = ? OR referral_code = ?`)
    .get(normalizeContact(trimmed), trimmed.toUpperCase()) as ClubMemberRow | undefined;

  if (!member) {
    throw new Error('ابتدا کارت عضویت لیگ‌فان خود را بسازید تا پاداش EXP ثبت شود.');
  }

  const existingClaim = db
    .prepare(`SELECT id FROM social_claims WHERE member_id = ? AND platform = ?`)
    .get(member.id, platform);

  if (existingClaim) {
    throw new Error('شما قبلاً پاداش این شبکه اجتماعی را دریافت کرده‌اید.');
  }

  db.prepare(`INSERT INTO social_claims (member_id, platform) VALUES (?, ?)`).run(member.id, platform);

  const expBonus = 50; // +50 EXP
  db.prepare(`UPDATE club_members SET exp_points = exp_points + ? WHERE id = ?`).run(expBonus, member.id);

  const updated = db.prepare(`SELECT * FROM club_members WHERE id = ?`).get(member.id) as ClubMemberRow;
  return {
    earnedExp: expBonus,
    member: attachMemberRewardsHistory(computeClubProfile(updated, getMemberRank(updated.id))),
  };
});

export const spinDailyLootbox = db.transaction((lookupQuery: string) => {
  const trimmed = lookupQuery.trim();
  const member = db
    .prepare(`SELECT * FROM club_members WHERE contact = ? OR referral_code = ?`)
    .get(normalizeContact(trimmed), trimmed.toUpperCase()) as ClubMemberRow | undefined;

  if (!member) {
    throw new Error('ابتدا کارت عضویت لیگ‌فان خود را بسازید تا گردونه شانس برایتان فعال شود.');
  }

  const today = getTehranDateString(0);
  const existingToday = db
    .prepare(`SELECT id FROM lootbox_spins WHERE member_id = ? AND date(created_at, '+3.5 hours') = ?`)
    .get(member.id, today);

  if (existingToday) {
    throw new Error('شما امروز شانس گردونه روزانه خود را امتحان کرده‌اید. فردا مجدداً سر بزنید!');
  }

  // Cautious Zero-Loss Prize Pool (No financial loss for owner + 45-day loyalty retention lock)
  const rand = crypto.randomInt(1, 101); // 1..100
  let prizeType: 'EXP_POINTS' | 'DISCOUNT_VOUCHER' | 'REWARD_POINTS' | 'CASH_VESTED' = 'EXP_POINTS';
  let prizeLabel = '+۲۰ امتیاز EXP (تندیس تجربه لیگ‌فان)';
  let prizeValue = 20;

  if (rand <= 40) {
    // 40%
    prizeType = 'EXP_POINTS';
    prizeLabel = '+۲۰ امتیاز EXP لیگ‌فان';
    prizeValue = 20;
    db.prepare(`UPDATE club_members SET exp_points = exp_points + 20 WHERE id = ?`).run(member.id);
  } else if (rand <= 65) {
    // 25%
    prizeType = 'EXP_POINTS';
    prizeLabel = '+۳۵ امتیاز EXP صعود ستاره';
    prizeValue = 35;
    db.prepare(`UPDATE club_members SET exp_points = exp_points + 35 WHERE id = ?`).run(member.id);
  } else if (rand <= 85) {
    // 20%
    prizeType = 'REWARD_POINTS';
    prizeLabel = '+۱۵ امتیاز خرید مستقل';
    prizeValue = 15;
    db.prepare(`UPDATE club_members SET reward_points = reward_points + 15 WHERE id = ?`).run(member.id);
  } else if (rand <= 95) {
    // 10%
    prizeType = 'DISCOUNT_VOUCHER';
    prizeLabel = 'کد تخفیف ۲۰,۰۰۰ تومانی (خریدهای بالای ۲۰۰ هزار تومان)';
    prizeValue = 20000;
  } else {
    // 5% Special Prize - 45-Day Loyalty Retention Lock
    prizeType = 'CASH_VESTED';
    prizeLabel = '۲۵,۰۰۰ تومان هدیه نقدی وفاداری (آزادشده پس از ۴۵ روز ماندگاری در برنامه)';
    prizeValue = 25000;
  }

  // 45 Days Retention Lock
  const unlockDate = new Date(Date.now() + 45 * 86_400_000).toISOString();

  db.prepare(
    `INSERT INTO lootbox_spins (member_id, prize_type, prize_label, prize_value, status, unlock_date)
     VALUES (?, ?, ?, ?, 'LOCKED_45_DAYS', ?)`
  ).run(member.id, prizeType, prizeLabel, prizeValue, unlockDate);

  const updated = db.prepare(`SELECT * FROM club_members WHERE id = ?`).get(member.id) as ClubMemberRow;
  return {
    prizeType,
    prizeLabel,
    prizeValue,
    unlockDate,
    retentionDays: 45,
    member: attachMemberRewardsHistory(computeClubProfile(updated, getMemberRank(updated.id))),
  };
});

export const claimLootboxPrize = db.transaction((params: { query: string; spinId: number }) => {
  const trimmed = params.query.trim();
  const member = db
    .prepare(`SELECT * FROM club_members WHERE contact = ? OR referral_code = ?`)
    .get(normalizeContact(trimmed), trimmed.toUpperCase()) as ClubMemberRow | undefined;

  if (!member) {
    throw new Error('عضو باشگاه یافت نشد.');
  }

  const spin = db
    .prepare(`SELECT * FROM lootbox_spins WHERE id = ? AND member_id = ?`)
    .get(params.spinId, member.id) as {
      id: number;
      member_id: number;
      prize_type: string;
      prize_label: string;
      prize_value: number;
      status: string;
      unlock_date: string;
    } | undefined;

  if (!spin) {
    throw new Error('جایزه مورد نظر یافت نشد.');
  }

  const unlockMs = new Date(spin.unlock_date).getTime();
  if (Date.now() < unlockMs && spin.status === 'LOCKED_45_DAYS') {
    const daysRemaining = Math.ceil((unlockMs - Date.now()) / (1000 * 60 * 60 * 24));
    throw new Error(`این جایزه تا ${daysRemaining} روز دیگر به علت شرط ماندگاری ۴۵ روزه قفل است.`);
  }

  if (spin.status === 'CLAIMED') {
    throw new Error('این جایزه قبلاً دریافت شده است.');
  }

  if (spin.prize_type === 'CASH_VESTED') {
    db.prepare(`UPDATE club_members SET wallet_balance_toman = wallet_balance_toman + ? WHERE id = ?`).run(
      spin.prize_value,
      member.id
    );
  } else if (spin.prize_type === 'DISCOUNT_VOUCHER') {
    const code = `LOOT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    db.prepare(
      `INSERT INTO discount_vouchers (member_id, code, amount_toman, points_spent, redemption_type, status)
       VALUES (?, ?, ?, 0, 'DISCOUNT_CODE', 'ACTIVE')`
    ).run(member.id, code, spin.prize_value);
  }

  db.prepare(`UPDATE lootbox_spins SET status = 'CLAIMED', claimed_at = datetime('now') WHERE id = ?`).run(spin.id);

  const updated = db.prepare(`SELECT * FROM club_members WHERE id = ?`).get(member.id) as ClubMemberRow;
  return {
    claimedPrize: spin,
    member: attachMemberRewardsHistory(computeClubProfile(updated, getMemberRank(updated.id))),
  };
});

export function registerStreamerPartner(params: {
  streamerName: string;
  channelUrl: string;
  channelPlatform: 'APARAT' | 'YOUTUBE' | 'TWITCH';
  memberQuery?: string | null;
}) {
  const name = params.streamerName.trim();
  const url = params.channelUrl.trim();
  if (name.length < 2 || url.length < 5) {
    throw new Error('نام استریمر و آدرس کانال الزامی است.');
  }

  let memberId: number | null = null;
  if (params.memberQuery) {
    const q = params.memberQuery.trim();
    const m = db
      .prepare(`SELECT id FROM club_members WHERE contact = ? OR referral_code = ?`)
      .get(normalizeContact(q), q.toUpperCase()) as { id: number } | undefined;
    if (m) memberId = m.id;
  }

  const promoCode = `STRM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const info = db.prepare(
    `INSERT INTO streamer_partners (streamer_name, channel_url, channel_platform, promo_code, member_id, commission_percent, status)
     VALUES (?, ?, ?, ?, ?, 5, 'PENDING')`
  ).run(name, url, params.channelPlatform, promoCode, memberId);

  return db.prepare(`SELECT * FROM streamer_partners WHERE id = ?`).get(Number(info.lastInsertRowid));
}

export function getStreamerPartners() {
  return db.prepare(`SELECT * FROM streamer_partners ORDER BY id DESC`).all();
}

export function moderateStreamerPartner(id: number, status: 'ACTIVE' | 'PAUSED' | 'PENDING') {
  db.prepare(`UPDATE streamer_partners SET status = ? WHERE id = ?`).run(status, id);
  return db.prepare(`SELECT * FROM streamer_partners WHERE id = ?`).get(id);
}

export function updateLegendPreference(query: string, displayPref: 'PHOTO' | 'GMAIL') {
  const trimmed = query.trim();
  const cleanPref = displayPref === 'GMAIL' ? 'GMAIL' : 'PHOTO';
  const member = db
    .prepare(`SELECT id FROM club_members WHERE contact = ? OR referral_code = ?`)
    .get(normalizeContact(trimmed), trimmed.toUpperCase()) as { id: number } | undefined;
  if (!member) {
    throw new Error('عضو باشگاه یافت نشد.');
  }
  db.prepare(`UPDATE club_members SET legend_display_pref = ? WHERE id = ?`).run(cleanPref, member.id);
  const updated = db.prepare(`SELECT * FROM club_members WHERE id = ?`).get(member.id) as ClubMemberRow;
  return attachMemberRewardsHistory(computeClubProfile(updated, getMemberRank(updated.id)));
}

export function getLegendPatrons(): ClubMemberProfile[] {
  const rows = db
    .prepare(`SELECT * FROM club_members WHERE total_usd_spent >= 100 ORDER BY total_usd_spent DESC, id ASC`)
    .all() as ClubMemberRow[];
  return rows.map((r) => attachMemberRewardsHistory(computeClubProfile(r, getMemberRank(r.id))));
}



