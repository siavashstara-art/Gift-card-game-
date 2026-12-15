export type ProductType = 'API_TOPUP' | 'STOCK_ACCOUNT';
export type ProductCategory = 'GIFTCARD' | 'TOPUP' | 'ACCOUNT';
export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID_PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'NEEDS_REVIEW';

export interface PublicProduct {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  category: ProductCategory;
  product_type: ProductType;
  game_name: string;
  level_info: string;
  price_toman: number;
  description: string;
  image_url: string;
  is_active: number;
  available_stock: number;
}

export interface AdminProduct extends PublicProduct {
  supplier_code: string;
  cost_toman: number;
  sold_stock: number;
  created_at: string;
}

export interface PublicOrder {
  id: string;
  productId: number;
  productTitle: string;
  productType: ProductType;
  channel: 'WEB' | 'TELEGRAM';
  customerName: string;
  customerContact: string;
  amountPaid: number;
  discountCode?: string | null;
  discountAmount?: number;
  status: OrderStatus;
  deliveredItem: string | null;
  deliveryMode: string | null;
  paymentRef: string | null;
  createdAt: string;
  completedAt: string | null;
  checkoutToken?: string | null;
}

export interface AdminOrder {
  id: string;
  product_id: number;
  product_title: string;
  product_type: ProductType;
  channel: 'WEB' | 'TELEGRAM';
  customer_name: string;
  customer_contact: string;
  amount_paid: number;
  discount_code?: string | null;
  discount_amount?: number;
  supplier_cost: number;
  net_profit: number;
  status: OrderStatus;
  delivered_item: string | null;
  delivery_mode: string | null;
  payment_ref: string | null;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface StockAccountItem {
  id: number;
  product_id: number;
  product_title: string;
  credential_payload: string;
  cost_toman: number;
  status: 'AVAILABLE' | 'SOLD';
  order_id: string | null;
  added_at: string;
  sold_at: string | null;
}

export interface AdminAlertItem {
  id: number;
  level: 'INFO' | 'WARNING' | 'CRITICAL';
  title: string;
  message: string;
  order_id: string | null;
  is_read: number;
  created_at: string;
}

export interface AdminOverview {
  stats: {
    totalRevenue: number;
    totalCost: number;
    totalNetProfit: number;
    completedOrders: number;
    pendingOrders: number;
    attentionOrders: number;
    unreadAlerts: number;
    availableAccountsCount: number;
    clubMembersCount?: number;
  };
  integrations: {
    bot: {
      configured: boolean;
      running: boolean;
      username: string | null;
      adminChatConfigured: boolean;
    };
    supplierConfigured: boolean;
    geminiConfigured: boolean;
    webhookSecretConfigured: boolean;
    watchdogActive?: boolean;
    watchdogRecoveredCount?: number;
    lastWatchdogCheckAt?: string | null;
  };
}

export type LeagueTier = 'BLUE' | 'SILVER' | 'GOLD' | 'DIAMOND';

export type VoucherStatus = 'ACTIVE' | 'USED' | 'PENDING_PAYOUT' | 'PAID';
export type VoucherRedemptionType = 'DISCOUNT_CODE' | 'CASH_PAYOUT';
export type SellbackStatus = 'PENDING' | 'APPROVED_PAID' | 'REJECTED';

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

export interface AdminGiftcardSellback {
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

export interface AdminCashPayoutVoucher {
  id: number;
  code: string;
  member_id: number;
  member_name: string;
  member_contact: string;
  amount_toman: number;
  points_spent: number;
  redemption_type: VoucherRedemptionType;
  payout_destination: string | null;
  status: VoucherStatus;
  used_order_id: string | null;
  created_at: string;
}

export interface ClubMemberProfile {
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
  available_sellback_slots: number;
  usd_to_next_sellback_slot: number;
  redeemable_100k_count: number;
  reward_to_next_100k: number;
  checkin_streak: number;
  last_checkin_date: string | null;
  tavana_plot_code: string | null;
  wallet_balance_toman?: number;
  joined_at: string;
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
  lootbox_prizes?: MemberLootboxItem[];
  is_legend_patron?: boolean;
  legend_title?: string | null;
  legend_display_pref?: 'PHOTO' | 'GMAIL';
  legend_entrance_unlocked?: boolean;
  legend_seat_code?: string | null;
  legend_tenure_months?: number;
}

export type BlogPostStatus = 'PENDING' | 'PUBLISHED' | 'REJECTED';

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

export interface AdminBlogPost {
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

export type LootboxPrizeType = 'EXP_POINTS' | 'DISCOUNT_VOUCHER' | 'REWARD_POINTS' | 'CASH_VESTED';
export type LootboxStatus = 'LOCKED_45_DAYS' | 'UNLOCKED' | 'CLAIMED';

export interface MemberLootboxItem {
  id: number;
  prize_type: LootboxPrizeType;
  prize_label: string;
  prize_value: number;
  status: LootboxStatus;
  unlock_date: string;
  days_remaining: number;
  created_at: string;
  claimed_at: string | null;
}

export interface StreamerPartner {
  id: number;
  streamer_name: string;
  channel_url: string;
  channel_platform: 'APARAT' | 'YOUTUBE' | 'TWITCH';
  promo_code: string;
  commission_percent: number;
  total_referred_orders: number;
  total_earned_toman: number;
  status: 'PENDING' | 'ACTIVE' | 'PAUSED';
  created_at: string;
}

