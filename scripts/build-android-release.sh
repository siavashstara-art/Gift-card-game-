#!/usr/bin/env bash
set -euo pipefail

# ==========================================================
# TakGame Zero-Code Android Release Builder (APK + AAB)
# For Cafe Bazaar (کافه‌بازار) and Myket (مایکت) Publishing
# ==========================================================

APP_DOMAIN="${1:-yourdomain.com}"
PACKAGE_ID="${2:-ir.takgame.store}"
KEYSTORE_FILE="./android-release.keystore"
KEY_ALIAS="takgame-release"

if [[ ! "$APP_DOMAIN" =~ ^[a-zA-Z0-9.-]+$ ]]; then
  echo "خطا: دامنه واردشده نامعتبر است (فقط حروف، اعداد، نقطه و خط تیره مجاز است)."
  exit 1
fi

if [[ ! "$PACKAGE_ID" =~ ^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$ ]]; then
  echo "خطا: شناسه بسته اندروید نامعتبر است (مثال معتبر: ir.takgame.store)."
  exit 1
fi

echo ">>> [1/4] بررسی ابزارهای جاوا (keytool) و Bubblewrap CLI..."
if ! command -v keytool >/dev/null 2>&1; then
  echo "خطا: JDK (keytool) نصب نیست. روی اوبونتو با دستور زیر نصب کنید:"
  echo "sudo apt update && sudo apt install -y openjdk-17-jdk"
  exit 1
fi

if [ ! -f "$KEYSTORE_FILE" ]; then
  echo ">>> [2/4] ساخت خودکار کلید امضای ریلیز (Keystore) برای کافه‌بازار و مایکت..."
  keytool -genkeypair -v \
    -keystore "$KEYSTORE_FILE" \
    -alias "$KEY_ALIAS" \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=TakGame Store, OU=Gaming, O=TakGame, L=Tehran, S=Tehran, C=IR"
fi

echo ">>> [3/4] استخراج اثر انگشت SHA-256 برای ثبت در پنل مدیریت (/.well-known/assetlinks.json)..."
keytool -list -v -keystore "$KEYSTORE_FILE" -alias "$KEY_ALIAS" | grep -i "SHA256:" || true

echo ">>> [4/4] آماده‌سازی و ساخت فایل‌های امضاشده APK و AAB (.aab)..."
mkdir -p android-build
cd android-build

if [ ! -f "twa-manifest.json" ]; then
  sed "s|yourdomain.com|${APP_DOMAIN}|g; s|ir.takgame.store|${PACKAGE_ID}|g; s|./android-release.keystore|../${KEYSTORE_FILE}|g" ../twa-manifest.json > twa-manifest.json
  npx --yes @bubblewrap/cli update --manifest="https://${APP_DOMAIN}/manifest.webmanifest" || true
fi

npx --yes @bubblewrap/cli build

echo "✅ ساخت با موفقیت کامل شد!"
echo "📦 فایل APK امضاشده: android-build/app-release-signed.apk"
echo "📦 فایل App Bundle (.aab) برای کافه‌بازار و مایکت: android-build/app-release-bundle.aab"
