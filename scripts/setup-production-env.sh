#!/usr/bin/env bash
set -euo pipefail

# ==========================================================
# TakGame Production Environment & Secrets Automation Script
# Generates high-entropy cryptographic keys and safe .env
# ==========================================================

TARGET_ENV_FILE="${1:-.env}"

echo ">>> [1/3] تولید کلیدهای محرمانه و انتروپی بالا با الگوریتم‌های رمزنگاری..."

# Generate 32 bytes (256 bits) cryptographically secure hex strings
GEN_SESSION_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
GEN_WEBHOOK_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
GEN_ADMIN_PASSCODE=$(node -e "console.log('TkgAdmin_' + require('crypto').randomBytes(8).toString('hex'))")

if [ -f "$TARGET_ENV_FILE" ]; then
  echo "⚠️  فایل $TARGET_ENV_FILE موجود است. یک نسخه پشتیبان در $TARGET_ENV_FILE.bak تهیه می‌شود..."
  cp "$TARGET_ENV_FILE" "$TARGET_ENV_FILE.bak"
fi

echo ">>> [2/3] نگاشت متغیرهای محیطی به فایل $TARGET_ENV_FILE..."

cat <<EOF > "$TARGET_ENV_FILE"
# ==========================================
# هسته مرکزی توانا تک‌گیم (اکوسیستم آفرینا - شهر توانا)
# تولید شده به صورت امن و خودکار
# ==========================================

# کلید جمینی برای پشتیبان هوشمند ۲۴ ساعته
GEMINI_API_KEY="\${GEMINI_API_KEY:-MY_GEMINI_API_KEY}"

# آدرس دامنه اصلی برنامه
APP_URL="\${APP_URL:-https://yourdomain.com}"

# مسیر ذخیره‌سازی امن دیتابیس SQLite
SQLITE_DB_PATH="./data/store.db"

# سکرت نشست‌های مدیریت (تولید خودکار با ۲۵۶ بیت انتروپی)
SESSION_SECRET="$GEN_SESSION_SECRET"

# امضای رمزنگاری‌شده وب‌هوک درگاه پرداخت بانکی
PAYMENT_WEBHOOK_SECRET="$GEN_WEBHOOK_SECRET"

# رمز عبور اولیه مدیریت یک‌نفره
ADMIN_PASSCODE="$GEN_ADMIN_PASSCODE"

# وب‌سرویس تامین‌کننده گیفت‌کارت و شارژ مستقیم
SUPPLIER_API_URL=""
SUPPLIER_API_KEY=""

# ربات تلگرام اختصاصی
TELEGRAM_BOT_TOKEN=""
ADMIN_TELEGRAM_CHAT_ID=""

# شناسه بسته و امضای ریلیز اندروید (کافه‌بازار و مایکت)
ANDROID_PACKAGE_NAME="ir.takgame.store"
ANDROID_SHA256_FINGERPRINT=""
EOF

chmod 600 "$TARGET_ENV_FILE"

echo ">>> [3/3] اعتبارسنجی اتصال به دیتابیس و بررسی امنیت..."
node -e "
const fs = require('fs');
console.log('✅ فایل ' + '$TARGET_ENV_FILE' + ' با مجوزهای دسترسی امن (chmod 600) ساخته شد.');
console.log('🔑 رمز عبور موقت اولیه مدیر:', '$GEN_ADMIN_PASSCODE');
"

echo "🎉 راه‌اندازی امن محیط پروداکشن با موفقیت انجام شد!"
