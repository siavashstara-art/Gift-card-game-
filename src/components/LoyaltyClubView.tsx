import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Building2,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Crown,
  Flame,
  Gamepad2,
  Gem,
  Gift,
  HeartHandshake,
  Hourglass,
  Landmark,
  Loader2,
  Lock,
  MapPin,
  Play,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Trophy,
  Tv,
  Unlock,
  UserPlus,
  Users,
  Video,
  Wallet,
  Zap,
} from 'lucide-react';
import { ClubMemberProfile, LeagueTier, MemberLootboxItem, PublicProduct, StreamerPartner } from '../types';

const STAGE_CARDS: Array<{
  tier: LeagueTier;
  stageLabel: string;
  title: string;
  requirement: string;
  avatar: string;
  accentText: string;
  borderClass: string;
  starClass: string;
}> = [
  {
    tier: 'BLUE',
    stageLabel: 'مرحله ۱ · ماه ۱ تا ۷',
    title: 'لیگ ستاره آبی',
    requirement: 'در هر ماه حضور، ۱ ستاره آبی + آواتار سطح آبی',
    avatar: '/src/assets/images/avatar_blue_league_1796895013510.jpg',
    accentText: 'text-blue-600',
    borderClass: 'border-blue-200',
    starClass: 'fill-blue-500 text-blue-600',
  },
  {
    tier: 'SILVER',
    stageLabel: 'مرحله ۲ · پس از ۷ ستاره آبی',
    title: 'لیگ ستاره نقره‌ای',
    requirement: 'برای ۷ ماه بعدی هر ماه ۱ ستاره نقره‌ای + آواتار نقره‌ای',
    avatar: '/src/assets/images/avatar_silver_league_1796895014250.jpg',
    accentText: 'text-slate-600',
    borderClass: 'border-slate-300',
    starClass: 'fill-slate-400 text-slate-500',
  },
  {
    tier: 'GOLD',
    stageLabel: 'مرحله ۳ · پس از ۷ ستاره نقره‌ای',
    title: 'لیگ ستاره طلایی',
    requirement: 'برای ۷ ماه بعدی هر ماه ۱ ستاره طلایی + آواتار طلایی',
    avatar: '/src/assets/images/avatar_gold_league_1796895014399.jpg',
    accentText: 'text-amber-600',
    borderClass: 'border-amber-300',
    starClass: 'fill-amber-400 text-amber-500',
  },
  {
    tier: 'DIAMOND',
    stageLabel: 'مرحله ۴ · پس از ۷ ستاره طلایی',
    title: 'اسطوره الماس‌نشان',
    requirement: 'دریافت نشان جاودانه الماس و آواتار ویژه اسطوره‌های وفاداری',
    avatar: '/src/assets/images/avatar_diamond_legend_1796895014141.jpg',
    accentText: 'text-cyan-700',
    borderClass: 'border-cyan-300',
    starClass: 'fill-cyan-400 text-cyan-600',
  },
];

function getTierVisualStyle(tier: LeagueTier) {
  switch (tier) {
    case 'DIAMOND':
      return {
        text: 'text-cyan-700',
        border: 'border-cyan-300',
        slotActive: 'border-cyan-300 bg-cyan-50 text-cyan-600',
        starFill: 'fill-cyan-400 text-cyan-600',
      };
    case 'GOLD':
      return {
        text: 'text-amber-700',
        border: 'border-amber-300',
        slotActive: 'border-amber-300 bg-amber-100 text-amber-600',
        starFill: 'fill-amber-400 text-amber-500',
      };
    case 'SILVER':
      return {
        text: 'text-slate-700',
        border: 'border-slate-300',
        slotActive: 'border-slate-300 bg-slate-100 text-slate-600',
        starFill: 'fill-slate-400 text-slate-500',
      };
    default:
      return {
        text: 'text-blue-700',
        border: 'border-blue-300',
        slotActive: 'border-blue-300 bg-blue-50 text-blue-600',
        starFill: 'fill-blue-500 text-blue-600',
      };
  }
}

interface LoyaltyClubViewProps {
  initialReferralCode?: string | null;
}

export const LoyaltyClubView: React.FC<LoyaltyClubViewProps> = ({ initialReferralCode }) => {
  const [leaderboard, setLeaderboard] = useState<ClubMemberProfile[]>([]);
  const [loadingBoard, setLoadingBoard] = useState(true);

  const [memberName, setMemberName] = useState('');
  const [contact, setContact] = useState('');
  const [referredByCode, setReferredByCode] = useState(initialReferralCode || '');
  const [submitting, setSubmitting] = useState(false);
  const [checkinLoading, setCheckinLoading] = useState(false);
  const [checkinBanner, setCheckinBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [myProfile, setMyProfile] = useState<ClubMemberProfile | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [supportedProducts, setSupportedProducts] = useState<PublicProduct[]>([]);
  const [payoutDest, setPayoutDest] = useState('');
  const [rewardLoading, setRewardLoading] = useState(false);
  const [rewardMessage, setRewardMessage] = useState<string | null>(null);
  const [copiedVoucherCode, setCopiedVoucherCode] = useState<string | null>(null);

  const [sellbackProductId, setSellbackProductId] = useState<number>(0);
  const [sellbackCode, setSellbackCode] = useState('');
  const [sellbackPayout, setSellbackPayout] = useState('');
  const [sellbackLoading, setSellbackLoading] = useState(false);
  const [sellbackMessage, setSellbackMessage] = useState<string | null>(null);

  const [socialLoading, setSocialLoading] = useState<string | null>(null);
  const [socialMessage, setSocialMessage] = useState<string | null>(null);

  // Wheel of Fortune & 45-Day Retention Vault
  const [spinningWheel, setSpinningWheel] = useState(false);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [spinPrizeResult, setSpinPrizeResult] = useState<{
    prizeType: string;
    prizeLabel: string;
    prizeValue: number;
    unlockDate: string;
    retentionDays: number;
  } | null>(null);
  const [spinError, setSpinError] = useState<string | null>(null);
  const [claimingLootboxId, setClaimingLootboxId] = useState<number | null>(null);
  const [lootboxClaimMessage, setLootboxClaimMessage] = useState<string | null>(null);

  // Streamer Partner Program
  const [streamersList, setStreamersList] = useState<StreamerPartner[]>([]);
  const [streamerName, setStreamerName] = useState('');
  const [streamerChannelUrl, setStreamerChannelUrl] = useState('');
  const [streamerPlatform, setStreamerPlatform] = useState<'APARAT' | 'YOUTUBE' | 'TWITCH'>('APARAT');
  const [registeringStreamer, setRegisteringStreamer] = useState(false);
  const [streamerSuccessCode, setStreamerSuccessCode] = useState<string | null>(null);
  const [streamerError, setStreamerError] = useState<string | null>(null);

  async function handleClaimSocial(platform: string) {
    if (!myProfile) {
      setError('ابتدا کارت عضویت خود را ثبت کنید تا پاداش EXP شبکه اجتماعی به حساب شما واریز شود.');
      return;
    }
    setSocialLoading(platform);
    setSocialMessage(null);
    try {
      const res = await fetch('/api/club/social-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: myProfile.referral_code, platform }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'خطا در ثبت پاداش');
      }
      setMyProfile(data.member);
      setSocialMessage(`+۵۰ امتیاز EXP پاداش دنبال کردن در ${platform} با موفقیت به پروفایل شما اضافه شد!`);
      await loadLeaderboard();
    } catch (err) {
      setSocialMessage(err instanceof Error ? err.message : 'خطا در ثبت پاداش');
    } finally {
      setSocialLoading(null);
    }
  }

  const loadLeaderboard = useCallback(async () => {
    try {
      const res = await fetch('/api/club/leaderboard');
      const data = await res.json();
      setLeaderboard(data.leaderboard || []);
    } catch {
      setLeaderboard([]);
    } finally {
      setLoadingBoard(false);
    }
  }, []);

  useEffect(() => {
    loadLeaderboard();
    fetch('/api/products')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const activeCodes: PublicProduct[] = (d?.products || []).filter(
          (p: PublicProduct) => p.product_type === 'API_TOPUP' && p.is_active === 1
        );
        setSupportedProducts(activeCodes);
        if (activeCodes.length > 0) {
          setSellbackProductId((prev) => (prev === 0 ? activeCodes[0].id : prev));
        }
      })
      .catch(() => {});

    const savedContact = localStorage.getItem('takgame_club_lookup');
    if (savedContact) {
      setContact(savedContact);
      fetch(`/api/club/member?q=${encodeURIComponent(savedContact)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.member) setMyProfile(d.member);
        })
        .catch(() => {});
    }
  }, [loadLeaderboard]);

  async function handleJoinOrLoad(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCheckinBanner(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/club/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberName: memberName.trim(),
          contact: contact.trim(),
          referredByCode: referredByCode.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'خطا در دریافت پروفایل باشگاه');
      }
      setMyProfile(data.member);
      localStorage.setItem('takgame_club_lookup', contact.trim());
      await loadLeaderboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ارتباط با سرور');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDailyCheckin(explicitQuery?: string) {
    const query = (explicitQuery || myProfile?.referral_code || contact).trim();
    if (!query) {
      setError('ابتدا شماره موبایل، آیدی یا کد دعوت خود را در فرم ثبت/مشاهده کارت وارد کنید.');
      return;
    }
    setError(null);
    setCheckinBanner(null);
    setCheckinLoading(true);

    try {
      const res = await fetch('/api/club/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'خطا در ثبت حضور روزانه');
      }
      setMyProfile(data.member);
      localStorage.setItem('takgame_club_lookup', data.member.referral_code);
      setCheckinBanner(
        data.alreadyCheckedIn
          ? `حضور امروز شما قبلاً ثبت شده است (${data.member.checkin_streak.toLocaleString('fa-IR')} روز متوالی). فردا دوباره سر بزنید!`
          : `تبریک! +${Number(data.earnedExp).toLocaleString('fa-IR')} امتیاز EXP بابت حضور امروز دریافت کردید (زنجیره: ${data.member.checkin_streak.toLocaleString('fa-IR')} روز).`
      );
      await loadLeaderboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت حضور روزانه');
    } finally {
      setCheckinLoading(false);
    }
  }

  function handleCopyRefCode() {
    if (!myProfile) return;
    navigator.clipboard.writeText(myProfile.referral_code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  }

  function getInviteUrl() {
    if (!myProfile) return '';
    return `${window.location.origin}/?ref=${encodeURIComponent(myProfile.referral_code)}`;
  }

  function handleCopyInviteLink() {
    const url = getInviteUrl();
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  async function handleRedeemReward(mode: 'DISCOUNT_CODE' | 'CASH_PAYOUT') {
    if (!myProfile) return;
    setError(null);
    setRewardMessage(null);
    setRewardLoading(true);
    try {
      const res = await fetch('/api/club/redeem-reward', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: myProfile.referral_code,
          mode,
          payoutDestination: mode === 'CASH_PAYOUT' ? payoutDest.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'خطا در تبدیل امتیاز خرید');
      }
      setMyProfile(data.member);
      if (mode === 'DISCOUNT_CODE') {
        setRewardMessage(
          `کد تخفیف ۱۰۰,۰۰۰ تومانی شما صادر شد: ${data.voucher.code} (در فرم خرید قابل اعمال است).`
        );
      } else {
        setRewardMessage(
          `درخواست واریز نقدی ۱۰۰,۰۰۰ تومان با کد پیگیری ${data.voucher.code} ثبت و به صف تسویه ادمین ارسال شد.`
        );
        setPayoutDest('');
      }
    } catch (err) {
      setRewardMessage(err instanceof Error ? err.message : 'خطا در تبدیل امتیاز');
    } finally {
      setRewardLoading(false);
    }
  }

  async function handleSubmitSellback(e: React.FormEvent) {
    e.preventDefault();
    if (!myProfile) return;
    setSellbackMessage(null);
    setSellbackLoading(true);
    try {
      const res = await fetch('/api/club/sellback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: myProfile.referral_code,
          productId: sellbackProductId,
          codePayload: sellbackCode.trim(),
          payoutMethod: sellbackPayout.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'خطا در ثبت کد برای فروش به سیستم');
      }
      setMyProfile(data.member);
      setSellbackCode('');
      setSellbackMessage(
        `کد «${data.sellback.brand_title}» با نرخ پیشنهادی منصفانه ${Number(
          data.sellback.offered_payout_toman
        ).toLocaleString('fa-IR')} تومان در صف تایید قرار گرفت.`
      );
    } catch (err) {
      setSellbackMessage(err instanceof Error ? err.message : 'خطا در ثبت فروش کد');
    } finally {
      setSellbackLoading(false);
    }
  }

  function handleCopyVoucher(code: string) {
    navigator.clipboard.writeText(code);
    setCopiedVoucherCode(code);
    setTimeout(() => setCopiedVoucherCode(null), 2000);
  }

  const profileStyle = myProfile ? getTierVisualStyle(myProfile.league_tier) : null;
  const selectedSellbackProduct = supportedProducts.find((p) => p.id === sellbackProductId);
  const estimatedFairOffer = selectedSellbackProduct
    ? Math.max(50000, Math.round((selectedSellbackProduct.price_toman * 0.85) / 1000) * 1000)
    : 0;

  return (
    <section className="mx-auto max-w-7xl px-6 py-10 space-y-8">
      {/* LeagueFun & Legends of Loyalty Hero */}
      <div className="rounded-3xl border border-blue-200/80 bg-gradient-to-l from-white via-blue-50/40 to-amber-50/50 p-7 sm:p-9 shadow-[0_20px_50px_-20px_rgba(37,99,235,0.16)]">
        <div className="max-w-4xl">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-bold text-[#E84A27]">
            <HeartHandshake className="h-4 w-4 shrink-0" />
            <span>اکوسیستم آفرینا · شهر نیومتاورسی جدید جهان AbleCity · باشگاه لیگ‌فان توانا تک‌گیم</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 sm:text-3xl text-balance leading-snug">
            صدرنشینی با معرفی بیشتر، ۴ مرحله تکامل ستاره و آواتار، و کرسی‌های شهر توانا (AbleCity)
          </h1>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            در باشگاه لیگ‌فان و اسطوره‌های وفاداری برنامه توانا تک‌گیم، همراهانی که بیشترین معرفی موفق را داشته باشند مستقیماً در صدر جدول قرار می‌گیرند. همچنین به پاس وفاداری شما، هر ماه فعالیت شما یک ستاره به ارمغان می‌آورد و در پایان هر ۷ ستاره ضمن ارتقا به مرحله بعدی، آواتار شما نیز تکامل می‌یابد.
          </p>
        </div>

        {/* 4-Stage Evolution Cards with Evolving Avatars */}
        <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STAGE_CARDS.map((stage) => (
            <div
              key={stage.tier}
              className={`rounded-2xl border ${stage.borderClass} bg-white p-4 shadow-sm flex flex-col gap-3`}
            >
              <div className="flex items-center gap-3">
                <img
                  src={stage.avatar}
                  alt={stage.title}
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 rounded-xl object-cover border border-slate-200 shrink-0"
                />
                <div className="min-w-0">
                  <div className={`text-[11px] font-bold ${stage.accentText}`}>
                    {stage.stageLabel}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 text-sm font-extrabold text-slate-900">
                    {stage.tier === 'DIAMOND' ? (
                      <Gem className="h-4 w-4 text-cyan-600 shrink-0" />
                    ) : (
                      <Star className={`h-4 w-4 shrink-0 ${stage.starClass}`} />
                    )}
                    <span>{stage.title}</span>
                  </div>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-slate-600">{stage.requirement}</p>
            </div>
          ))}
        </div>

        {/* Top-10 Metaverse Shahr-e Tavana & Governance Privileges */}
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-emerald-200/80 bg-white p-5 shadow-sm">
            <div className="mb-2 flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Users className="h-5 w-5 text-emerald-600 shrink-0" />
              <span>صدرنشینی جدول با بیشترین معرفی</span>
            </div>
            <p className="text-xs leading-6 text-slate-600">
              هر عضو با بیشترین تعداد معرفی موفق در صدر جدول لیگ‌فان قرار می‌گیرد. علاوه بر این، هر ۴ معرفی خریدکرده یک ستاره کامل را زودتر برایتان باز می‌کند تا سریع‌تر به الماس‌نشان برسید.
            </p>
          </div>

          <div className="rounded-2xl border border-orange-200/80 bg-white p-5 shadow-sm">
            <div className="mb-2 flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Building2 className="h-5 w-5 text-[#FF5A36] shrink-0" />
              <span>۱۰ نفر اول صدر: زمین و ساخت‌وساز در شهر توانا</span>
            </div>
            <p className="text-xs leading-6 text-slate-600">
              ۱۰ نفر برتر صدر جدول، مالک قطعات زمین اختصاصی در متاورس «شهر توانا» شده و مجوز رسمی ساخت‌وساز، راه‌اندازی کسب‌وکار و فعالیت در متاورس شهر توانا را دریافت می‌کنند.
            </p>
          </div>

          <div className="rounded-2xl border border-indigo-200/80 bg-white p-5 shadow-sm">
            <div className="mb-2 flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Landmark className="h-5 w-5 text-indigo-600 shrink-0" />
              <span>هیئت امنا، هیئت مدیره و شورای گیمینگ شهر توانا</span>
            </div>
            <p className="text-xs leading-6 text-slate-600">
              صدرنشینان لیگ‌فان به عضویت هیئت امنا و هیئت مدیره برنامه برای مشورت و سیاست‌گذاری به عنوان بنیان‌گذار منصوب می‌شوند و کرسی آینده شورای شهر توانا و ریاست شورای گیمینگ و بنیان‌گذاری بازی سه‌بعدی شهر توانا برایشان گشوده خواهد شد.
            </p>
          </div>
        </div>

        {/* EXP Habit & Rewards Strip (Daily Visit + $1 Purchase + Referrals + Blog) */}
        <div className="mt-5 rounded-2xl border border-blue-200/80 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-blue-600 shrink-0" />
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  سیستم امتیاز EXP و عادت حضور روزانه (حتی بدون خرید!)
                </h2>
                <p className="text-xs text-slate-500">
                  هر ۵۰۰ امتیاز EXP یک ستاره شتاب‌دهنده جدید در لیگ‌فان برایتان باز می‌کند
                </p>
              </div>
            </div>

            {myProfile && (
              <button
                type="button"
                disabled={checkinLoading}
                onClick={() => handleDailyCheckin()}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  myProfile.checked_in_today
                    ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'bg-gradient-to-l from-blue-600 to-indigo-600 text-white shadow-sm hover:brightness-110'
                }`}
              >
                {checkinLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CalendarCheck className="h-4 w-4" />
                )}
                <span>
                  {myProfile.checked_in_today
                    ? `حضور امروز ثبت شد (${myProfile.checkin_streak.toLocaleString('fa-IR')} روز)`
                    : 'ثبت حضور امروز و دریافت EXP (+۲۰ تا +۳۵)'}
                </span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="font-bold text-blue-700">+۲۰ تا +۳۵ EXP روزانه</div>
              <div className="mt-1 text-slate-600">
                فقط با سر زدن روزانه به برنامه (حتی بدون خرید) زنجیره حضور بسازید و امتیاز بگیرید.
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="font-bold text-emerald-700">+۱۰ EXP به ازای هر ۱ دلار خرید</div>
              <div className="mt-1 text-slate-600">
                به ازای هر ۱ دلار معادل ریالی خرید موفق، امتیاز EXP به‌صورت خودکار به حسابتان می‌نشیند.
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="font-bold text-[#E84A27]">+۵۰ EXP برای هر معرفی موفق</div>
              <div className="mt-1 text-slate-600">
                هم زمان جایگاه خود را در جدول صدر بالا ببرید و هم امتیاز EXP مضاعف بگیرید.
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="font-bold text-indigo-700">+۴۰ EXP چاپ تجربه در وبلاگ</div>
              <div className="mt-1 text-slate-600">
                خاطره یا تاکتیک تیمی خود را بفرستید؛ با چاپ در وبلاگ امتیاز ویژه دریافت کنید.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Founding Promise + Separate $1 Purchase Cashback ($25 -> 100k) & $50 Fair Sellback Rules */}
      <div className="rounded-2xl border border-emerald-200/90 bg-white p-6 sm:p-7 shadow-sm space-y-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
              <Gift className="h-4 w-4 shrink-0" />
              <span>امتیاز خرید جداگانه + وعده بنیان‌گذار به جامعه وفاداران</span>
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 text-balance">
              کسب امتیاز نقدی با هر ۱ دلار خرید و سهمیه فروش منصفانه کدهای فعال سیستم
            </h2>
            <p className="text-xs sm:text-sm leading-7 text-slate-600">
              علاوه بر امتیاز EXP صعود در لیگ‌فان، برای هر خرید یک امتیاز نقدی/تخفیف مستقل دریافت می‌کنید. همچنین تا پیش از شناسایی کامل جامعه واقعی و راه‌اندازی عمومی پنل خرید وفاداران، خریداران وفادار به‌ازای هر ۵۰ دلار خرید می‌توانند کدهای ویژه فعال در کاتالوگ فروشگاه را با قیمت منصفانه به سیستم بفروشند.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('club-register-form');
              el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              const input = el?.querySelector('input');
              if (input instanceof HTMLInputElement) {
                setTimeout(() => input.focus(), 350);
              }
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            <span>مشاهده کیف امتیاز و سهمیه ۵۰ دلاری</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs border-t border-slate-100 pt-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
            <div className="flex items-center gap-1.5 font-extrabold text-slate-900">
              <Coins className="h-4 w-4 text-amber-500" />
              <span>هر ۱ دلار خرید = ۱۰ امتیاز خرید مستقل</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              جدا از امتیاز EXP، با هر ۱ دلار خرید (۷۵ هزار تومان) ۱۰ امتیاز نقدی و تخفیف در کیف پاداش شما ذخیره می‌شود.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
            <div className="flex items-center gap-1.5 font-extrabold text-blue-700">
              <Tag className="h-4 w-4 text-blue-600" />
              <span>هر ۲۵ دلار (۲۵۰ امتیاز) = ۱۰۰,۰۰۰ تومان</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              به محض رسیدن به ۲۵۰ امتیاز، می‌توانید آن را به کد تخفیف آنی ۱۰۰,۰۰۰ تومانی یا درخواست واریز نقدی تبدیل کنید.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
            <div className="flex items-center gap-1.5 font-extrabold text-emerald-700">
              <Wallet className="h-4 w-4 text-emerald-600" />
              <span>هر ۵۰ دلار خرید = فروش ۱ کد با قیمت منصفانه</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              به ازای هر ۵۰ دلار خرید، ۱ سهمیه فروش گیفت‌کارت یا کد ویژه (فقط از کدهایی که در سیستم کار می‌کنیم) برایتان باز می‌شود.
            </p>
          </div>
        </div>
      </div>

      {/* Member Registration / Personal Stage Card + Referral-First Top 10 Leaderboard */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left: Personal Club Pass */}
        <div
          id="club-register-form"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5 space-y-5"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                پروفایل لیگ‌فان، آواتار مرحله و کد دعوت شما
              </h2>
              <p className="text-xs text-slate-500">
                ثبت نام فوری یا احراز هویت با شماره موبایل یا جمیل (Gmail)
              </p>
            </div>
          </div>

          <form onSubmit={handleJoinOrLoad} className="space-y-3.5">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                نام و نام خانوادگی شما
              </label>
              <input
                type="text"
                required
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="مثلاً مهرداد رضایی"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                شماره موبایل یا آیدی تلگرام
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="09123456789 یا @username"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 text-left placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                کد معرف دوست (اختیاری — جهت ثبت دعوت)
              </label>
              <input
                type="text"
                dir="ltr"
                value={referredByCode}
                onChange={(e) => setReferredByCode(e.target.value)}
                placeholder="TKG-XXXXXX"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono-tabular text-xs text-slate-900 text-left placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            {checkinBanner && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                {checkinBanner}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:brightness-110 cursor-pointer"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>دریافت / مشاهده کارت لیگ‌فان و آواتار</span>
            </button>
          </form>

          {myProfile && profileStyle && (
            <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/70 via-white to-amber-50/50 p-5 space-y-4">
              <div className="flex items-center gap-3.5">
                <img
                  src={myProfile.avatar_url}
                  alt={myProfile.league_title}
                  referrerPolicy="no-referrer"
                  className={`h-16 w-16 rounded-2xl object-cover border-2 ${profileStyle.border} shadow-sm shrink-0`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-extrabold text-slate-900 truncate">
                      {myProfile.member_name}
                    </div>
                    <span className={`inline-flex items-center gap-1 text-xs font-bold ${profileStyle.text}`}>
                      {myProfile.league_tier === 'DIAMOND' ? (
                        <Gem className="h-3.5 w-3.5 text-cyan-600" />
                      ) : (
                        <Star className={`h-3.5 w-3.5 ${profileStyle.starFill}`} />
                      )}
                      {myProfile.league_title}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-600 font-medium">
                    رتبه فعلی جدول: #{myProfile.monthly_rank.toLocaleString('fa-IR')} · مجموع ستاره:{' '}
                    <span className="font-bold tabular-nums">
                      {myProfile.total_stars.toLocaleString('fa-IR')}
                    </span>
                    {' · '}
                    <span className="font-bold text-blue-700 tabular-nums">
                      {myProfile.exp_points.toLocaleString('fa-IR')} EXP
                    </span>
                  </div>
                  {myProfile.governance_role && (
                    <div className="mt-1 text-[11px] font-semibold text-indigo-700 leading-relaxed">
                      {myProfile.governance_role}
                    </div>
                  )}
                </div>
              </div>

              {/* Daily Habit Check-In & EXP Progress Box */}
              <div className="rounded-xl border border-blue-200/80 bg-white p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900">
                    <Flame className="h-4 w-4 text-[#FF5A36]" />
                    <span>امتیاز تجربه (EXP):</span>
                    <span className="font-mono-tabular text-blue-700">
                      {myProfile.exp_points.toLocaleString('fa-IR')}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    زنجیره حضور: {myProfile.checkin_streak.toLocaleString('fa-IR')} روز · تا ستاره بعدی:{' '}
                    {myProfile.exp_to_next_star.toLocaleString('fa-IR')} EXP
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-blue-600 to-[#FF5A36] transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(((500 - myProfile.exp_to_next_star) / 500) * 100)
                      )}%`,
                    }}
                  />
                </div>
                <button
                  type="button"
                  disabled={checkinLoading}
                  onClick={() => handleDailyCheckin()}
                  className={`flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                    myProfile.checked_in_today
                      ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  {checkinLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CalendarCheck className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {myProfile.checked_in_today
                      ? 'حضور امروز ثبت شد · فردا دوباره امتیاز بگیرید'
                      : 'ثبت حضور امروز و دریافت امتیاز EXP رایگان'}
                  </span>
                </button>
              </div>

              {/* Social Media Follow & Share EXP Rewards */}
              <div className="rounded-xl border border-purple-200/80 bg-white p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-purple-800">
                  <Share2 className="h-4 w-4" />
                  <span>پاداش شبکه‌های اجتماعی (+۵۰ EXP هر کدام)</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  ما را در شبکه‌های اجتماعی دنبال کنید، لایک کنید یا لینک برنامه را منتشر کنید تا ۵۰ امتیاز EXP برای هر پلتفرم دریافت کنید:
                </p>

                {socialMessage && (
                  <div className="rounded-lg bg-purple-50 p-2 text-[11px] font-medium text-purple-900 border border-purple-200">
                    {socialMessage}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    ['TELEGRAM', 'تلگرام رسمی', 'https://t.me/takgame_official'],
                    ['WHATSAPP', 'گروه واتساپ', 'https://wa.me/'],
                    ['YOUTUBE', 'کانال یوتیوب', 'https://youtube.com/@takgame'],
                    ['APARAT', 'کانال آپارات', 'https://aparat.com/takgame'],
                  ].map(([platform, label, url]) => (
                    <div key={platform} className="flex flex-col gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2">
                      <div className="font-bold text-slate-800 text-[11px] truncate">{label}</div>
                      <div className="flex items-center gap-1">
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 text-center rounded bg-white border border-slate-200 py-1 text-[10px] font-bold text-blue-600 hover:bg-slate-100"
                        >
                          مشاهده
                        </a>
                        <button
                          type="button"
                          disabled={socialLoading === platform}
                          onClick={() => handleClaimSocial(platform)}
                          className="flex-1 text-center rounded bg-purple-600 py-1 text-[10px] font-bold text-white hover:bg-purple-700 cursor-pointer disabled:opacity-50"
                        >
                          {socialLoading === platform ? 'ثبت...' : '+۵۰ EXP'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4-Stage Summary Bar */}
              <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
                <div className="rounded-lg border border-blue-200 bg-white px-2 py-1.5">
                  <div className="font-bold text-blue-600">آبی</div>
                  <div className="font-mono-tabular font-bold text-slate-800">
                    {myProfile.blue_stars.toLocaleString('fa-IR')} / ۷
                  </div>
                </div>
                <div className="rounded-lg border border-slate-300 bg-white px-2 py-1.5">
                  <div className="font-bold text-slate-600">نقره‌ای</div>
                  <div className="font-mono-tabular font-bold text-slate-800">
                    {myProfile.silver_stars.toLocaleString('fa-IR')} / ۷
                  </div>
                </div>
                <div className="rounded-lg border border-amber-300 bg-white px-2 py-1.5">
                  <div className="font-bold text-amber-600">طلایی</div>
                  <div className="font-mono-tabular font-bold text-slate-800">
                    {myProfile.gold_stars.toLocaleString('fa-IR')} / ۷
                  </div>
                </div>
                <div className="rounded-lg border border-cyan-300 bg-white px-2 py-1.5">
                  <div className="font-bold text-cyan-700">الماس</div>
                  <div className="font-mono-tabular font-bold text-slate-800">
                    {myProfile.has_diamond_star ? 'فعال' : 'قفل'}
                  </div>
                </div>
              </div>

              {/* Current Tier 7-Star Track */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs text-slate-600">
                  <span>
                    پیشرفت مرحله فعلی ({myProfile.league_title})
                  </span>
                  <span className="font-bold tabular-nums">
                    {Math.min(myProfile.tier_stars, 7).toLocaleString('fa-IR')} / ۷
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: 7 }).map((_, i) => {
                    const earned =
                      myProfile.league_tier === 'DIAMOND'
                        ? true
                        : i < myProfile.tier_stars;
                    return (
                      <div
                        key={i}
                        className={`flex h-8 flex-1 items-center justify-center rounded-lg border ${
                          earned
                            ? profileStyle.slotActive
                            : 'border-slate-200 bg-white text-slate-300'
                        }`}
                      >
                        {myProfile.league_tier === 'DIAMOND' ? (
                          <Gem className="h-4 w-4 text-cyan-600" />
                        ) : (
                          <Star className={`h-4 w-4 ${earned ? profileStyle.starFill : ''}`} />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-slate-500">معرفی‌های موفق (معیار صدر)</div>
                  <div className="mt-1 text-base font-extrabold text-emerald-600 tabular-nums">
                    {myProfile.qualified_referrals.toLocaleString('fa-IR')} نفر
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {myProfile.referrals_to_next_star.toLocaleString('fa-IR')} نفر تا ستاره شتاب‌دهنده بعدی
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-slate-500">شهر توانا و هیئت امنا</div>
                  <div className="mt-1 text-sm font-bold text-slate-900">
                    {myProfile.tavana_eligible ? 'صدر جدول ۱۰ نفره فعال' : 'در رقابت برای ۱۰ نفر اول'}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#E84A27]">
                    {myProfile.tavana_plot_code || 'مجوز زمین + ساخت‌وساز شهر توانا'}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] text-slate-500">کد دعوت اختصاصی شما برای صعود به صدر جدول</div>
                    <div dir="ltr" className="font-mono-tabular text-sm font-bold text-blue-600">
                      {myProfile.referral_code}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyRefCode}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
                  >
                    {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedCode ? 'کپی شد' : 'کپی کد'}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
                  <button
                    type="button"
                    onClick={handleCopyInviteLink}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 cursor-pointer"
                  >
                    {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedLink ? 'لینک دعوت کپی شد' : 'کپی لینک دعوت خودکار'}</span>
                  </button>
                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(getInviteUrl())}&text=${encodeURIComponent(
                      `اکوسیستم آفرینا · شهر نیومتاورسی AbleCity · برنامه توانا تک‌گیم! خرید آنی گیفت‌کارت و اکانت بازی با کد دعوت من (${myProfile.referral_code}):`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#FF5A36] px-3 py-2 text-xs font-bold text-white hover:brightness-105"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>ارسال در تلگرام</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Top 10 Leaderboard (Shahr-e Tavana Metaverse & Board of Trustees) */}
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm lg:col-span-7">
          <div className="border-b border-slate-100 bg-slate-50/80 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Crown className="h-5 w-5 text-amber-500 shrink-0" />
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  جدول صدرنشینان لیگ‌فان — ۱۰ نفر اول متاورس شهر توانا و هیئت امنا
                </h2>
                <p className="text-xs text-slate-500">
                  اولویت رتبه‌بندی: بیشترین معرفی موفق ← مجموع ستاره‌های ۴ مرحله ← آواتار متکامل
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E84A27]">
              <MapPin className="h-4 w-4" />
              <span>۱۰ سهمیه زمین و ساخت‌وساز + کرسی شورا</span>
            </div>
          </div>

          {loadingBoard ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">رتبه</th>
                    <th className="px-4 py-3 font-semibold">عضو و آواتار مرحله</th>
                    <th className="px-4 py-3 font-semibold">معرفی موفق</th>
                    <th className="px-4 py-3 font-semibold">سطح ستاره</th>
                    <th className="px-4 py-3 font-semibold">امتیاز متاورس و شورا</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaderboard.map((m) => {
                    const st = getTierVisualStyle(m.league_tier);
                    return (
                      <tr
                        key={m.id}
                        className={m.tavana_eligible ? 'bg-amber-50/20 hover:bg-blue-50/30' : 'hover:bg-slate-50'}
                      >
                        <td className="px-4 py-3 font-mono-tabular font-extrabold text-slate-900">
                          #{m.monthly_rank.toLocaleString('fa-IR')}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={m.avatar_url}
                              alt={m.league_title}
                              referrerPolicy="no-referrer"
                              className={`h-9 w-9 rounded-xl object-cover border ${st.border} shrink-0`}
                            />
                            <div>
                              <div className="font-bold text-slate-900">{m.member_name}</div>
                              <div className="text-[11px] text-slate-500 font-mono-tabular">
                                {m.referral_code}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-extrabold text-emerald-600 tabular-nums">
                          {m.qualified_referrals.toLocaleString('fa-IR')} معرفی
                        </td>
                        <td className="px-4 py-3">
                          <div className={`inline-flex items-center gap-1 font-bold ${st.text}`}>
                            {m.league_tier === 'DIAMOND' ? (
                              <Gem className="h-3.5 w-3.5 text-cyan-600" />
                            ) : (
                              <Star className={`h-3.5 w-3.5 ${st.starFill}`} />
                            )}
                            <span>{m.league_title}</span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                            {m.total_stars.toLocaleString('fa-IR')} ستاره ·{' '}
                            <span className="font-semibold text-blue-700">
                              {m.exp_points.toLocaleString('fa-IR')} EXP
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {m.tavana_eligible ? (
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1 font-bold text-[#E84A27]">
                                <Award className="h-3.5 w-3.5 shrink-0" />
                                <span>{m.tavana_plot_code || `TAVANA-SECTOR-A${m.monthly_rank}`}</span>
                                <span className="text-slate-300">·</span>
                                <span className="text-emerald-700 font-semibold">مجوز ساخت‌وساز</span>
                              </div>
                              <div className="flex items-center gap-1 text-[11px] font-medium text-indigo-700">
                                {m.monthly_rank <= 3 ? (
                                  <Gamepad2 className="h-3 w-3 shrink-0" />
                                ) : (
                                  <Sparkles className="h-3 w-3 shrink-0" />
                                )}
                                <span>
                                  {m.monthly_rank <= 3
                                    ? 'هیئت امنا و مدیره · رئیس شورای گیمینگ و بازی سه‌بعدی شهر توانا'
                                    : 'هیئت امنا و سیاست‌گذاری · نامزد شورای شهر توانا'}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-500">در صف ورود به ۱۰ نفر صدر جدول</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Member Cashback Wallet ($25 -> 100k) & $50 Fair Giftcard Sellback Workspace */}
      {myProfile && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Left: $25 = 100,000 Toman Discount Code or Cash Payout */}
          <div className="rounded-2xl border border-blue-200/80 bg-white p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <Coins className="h-5 w-5 text-amber-500 shrink-0" />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    کیف امتیاز خرید (هر ۲۵ دلار = ۱۰۰,۰۰۰ تومان)
                  </h3>
                  <p className="text-xs text-slate-500">
                    جدا از امتیاز EXP · قابل تبدیل به کد تخفیف آنی یا تسویه نقدی
                  </p>
                </div>
              </div>
              <div className="text-left">
                <div className="text-lg font-extrabold text-blue-700 tabular-nums">
                  {myProfile.reward_points.toLocaleString('fa-IR')} امتیاز خرید
                </div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  مجموع خرید ثبت‌شده: {myProfile.total_usd_spent.toLocaleString('fa-IR')} دلار
                </div>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-slate-600 tabular-nums">
                <span>
                  تعداد پاداش ۱۰۰ هزاری آماده: {myProfile.redeemable_100k_count.toLocaleString('fa-IR')} مورد
                </span>
                <span>
                  {myProfile.reward_to_next_100k.toLocaleString('fa-IR')} امتیاز تا ۱۰۰ هزار تومان بعدی
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-amber-500 to-emerald-500 transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(((250 - myProfile.reward_to_next_100k) / 250) * 100)
                    )}%`,
                  }}
                />
              </div>
            </div>

            {rewardMessage && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                {rewardMessage}
              </div>
            )}

            <div className="space-y-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={myProfile.reward_points < 250 || rewardLoading}
                onClick={() => handleRedeemReward('DISCOUNT_CODE')}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
              >
                {rewardLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Tag className="h-4 w-4" />}
                <span>تبدیل ۲۵۰ امتیاز به کد تخفیف ۱۰۰,۰۰۰ تومانی آنی</span>
              </button>

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  dir="ltr"
                  value={payoutDest}
                  onChange={(e) => setPayoutDest(e.target.value)}
                  placeholder="شماره کارت یا شبا (IR...) جهت واریز نقدی"
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-left font-mono-tabular placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={myProfile.reward_points < 250 || rewardLoading}
                  onClick={() => handleRedeemReward('CASH_PAYOUT')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Wallet className="h-3.5 w-3.5" />
                  <span>واریز نقدی ۱۰۰ هزار تومان</span>
                </button>
              </div>
            </div>

            {myProfile.vouchers && myProfile.vouchers.length > 0 && (
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <div className="text-xs font-bold text-slate-700">کدهای تخفیف و درخواست‌های واریز شما</div>
                <div className="space-y-2">
                  {myProfile.vouchers.map((v) => (
                    <div
                      key={v.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 font-mono-tabular font-bold text-slate-900">
                          <span>{v.code}</span>
                          <span className="text-slate-300">·</span>
                          <span className="text-emerald-700">
                            {v.amount_toman.toLocaleString('fa-IR')} تومان
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {v.redemption_type === 'DISCOUNT_CODE'
                            ? v.status === 'ACTIVE'
                              ? 'فعال — قابل استفاده در تسویه خرید بعدی'
                              : `استفاده‌شده در سفارش ${v.used_order_id || ''}`
                            : v.status === 'PAID'
                              ? 'واریز نقدی تکمیل شد'
                              : `در صف واریز نقدی (${v.payout_destination || ''})`}
                        </div>
                      </div>
                      {v.redemption_type === 'DISCOUNT_CODE' && v.status === 'ACTIVE' && (
                        <button
                          type="button"
                          onClick={() => handleCopyVoucher(v.code)}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-blue-700 hover:bg-blue-50 cursor-pointer"
                        >
                          {copiedVoucherCode === v.code ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>{copiedVoucherCode === v.code ? 'کپی شد' : 'کپی کد'}</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Every $50 Spent -> 1 Fair Giftcard / Special Code Sellback */}
          <div className="rounded-2xl border border-emerald-200/80 bg-white p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <Gift className="h-5 w-5 text-emerald-600 shrink-0" />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    امتیاز فروش کد/گیفت‌کارت ویژه (هر ۵۰ دلار = ۱ کد)
                  </h3>
                  <p className="text-xs text-slate-500">
                    منحصراً برای کدها و گیفت‌کارت‌هایی که در کاتالوگ فروشگاه کار می‌کنیم
                  </p>
                </div>
              </div>
              <div className="text-left">
                <div className="text-lg font-extrabold text-emerald-700 tabular-nums">
                  {myProfile.available_sellback_slots.toLocaleString('fa-IR')} سهمیه فعال
                </div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  {myProfile.usd_to_next_sellback_slot.toLocaleString('fa-IR')} دلار تا سهمیه ۵۰ دلاری بعدی
                </div>
              </div>
            </div>

            {sellbackMessage && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                {sellbackMessage}
              </div>
            )}

            <form onSubmit={handleSubmitSellback} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  انتخاب نوع گیفت‌کارت / کد مجاز (فقط اقلام تحت پوشش سیستم)
                </label>
                <select
                  value={sellbackProductId}
                  onChange={(e) => setSellbackProductId(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
                >
                  {supportedProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.price_toman.toLocaleString('fa-IR')} تومان)
                    </option>
                  ))}
                </select>
                {estimatedFairOffer > 0 && (
                  <div className="mt-1.5 text-[11px] font-bold text-emerald-700 tabular-nums">
                    قیمت خرید منصفانه سیستم برای این کد: {estimatedFairOffer.toLocaleString('fa-IR')} تومان
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  کد گیفت‌کارت یا شارژ ویژه (محرمانه نزد ادمین)
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={sellbackCode}
                  onChange={(e) => setSellbackCode(e.target.value)}
                  placeholder="XXXX-XXXX-XXXX-XXXX"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono-tabular text-xs text-slate-900 text-left placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  شماره کارت یا شبا جهت تسویه منصفانه
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={sellbackPayout}
                  onChange={(e) => setSellbackPayout(e.target.value)}
                  placeholder="6037-... یا IR..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono-tabular text-xs text-slate-900 text-left placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={myProfile.available_sellback_slots < 1 || sellbackLoading || supportedProducts.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-emerald-600 to-teal-600 px-4 py-3 text-xs font-bold text-white shadow-sm hover:brightness-105 disabled:opacity-50 cursor-pointer"
              >
                {sellbackLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wallet className="h-4 w-4" />
                )}
                <span>
                  {myProfile.available_sellback_slots >= 1
                    ? 'ثبت کد ویژه برای فروش منصفانه به سیستم'
                    : `برای باز شدن سهمیه فروش، ${myProfile.usd_to_next_sellback_slot.toLocaleString(
                        'fa-IR'
                      )} دلار خرید دیگر نیاز است`}
                </span>
              </button>
            </form>

            {myProfile.sellbacks && myProfile.sellbacks.length > 0 && (
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <div className="text-xs font-bold text-slate-700">سوابق کدهای ارسالی شما</div>
                <div className="space-y-2">
                  {myProfile.sellbacks.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{s.brand_title}</span>
                        <span
                          className={`font-bold ${
                            s.status === 'APPROVED_PAID'
                              ? 'text-emerald-700'
                              : s.status === 'PENDING'
                                ? 'text-[#E84A27]'
                                : 'text-rose-600'
                          }`}
                        >
                          {s.status === 'APPROVED_PAID'
                            ? 'تایید و تسویه شد'
                            : s.status === 'PENDING'
                              ? 'در انتظار بررسی ادمین'
                              : 'ردشده (سهمیه برگشت داده شد)'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono-tabular">
                        کد: {s.masked_code} · مبلغ: {s.offered_payout_toman.toLocaleString('fa-IR')} تومان
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
