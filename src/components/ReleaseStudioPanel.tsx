import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  Play,
  ShieldCheck,
  Smartphone,
  Square,
  Terminal,
} from 'lucide-react';

interface ReleaseStudioPanelProps {
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
}

const PROMO_SCENES = [
  {
    durationSec: 8,
    badge: 'تک‌گیم · TakGame',
    title: 'خرید آنی گیفت‌کارت و اکانت بازی',
    subtitle: 'تحویل خودکار زیر ۳۰ ثانیه در وب و تلگرام بدون معطلی',
    image: '/src/assets/images/aparat_promo_cover_1796895553523.jpg',
    accent: '#2563EB',
  },
  {
    durationSec: 8,
    badge: 'API مستقیم + انبار قفل‌شونده',
    title: 'استیم، یوسی پابجی، سی‌پی کالاف و پلی‌استیشن',
    subtitle: 'برداشت امن اکانت آماده و صدور کد اورجینال بلافاصله پس از پرداخت',
    image: '/src/assets/images/bright_giftcard_cobalt_1796893784087.jpg',
    accent: '#FF5A36',
  },
  {
    durationSec: 8,
    badge: 'پشتیبانی ۲۴ ساعته + راهنمای شاپرک',
    title: 'آموزش تصویری و رفع مغایرت بانکی',
    subtitle: 'راهنمای کامل قطع VPN، پیگیری آنی و پشتیبان هوشمند ۲۴ ساعته',
    image: '/src/assets/images/bright_topup_coral_1796893785313.jpg',
    accent: '#059669',
  },
  {
    durationSec: 10,
    badge: 'باشگاه لیگ‌فان و اسطوره‌های وفاداری',
    title: 'ستاره آبی تا الماس + زمین متاورس شهر توانا',
    subtitle: '۱۰ نفر صدر جدول: مالکیت زمین، مجوز ساخت‌وساز، هیئت امنا و شورای گیمینگ',
    image: '/src/assets/images/avatar_diamond_legend_1796895014141.jpg',
    accent: '#0284C7',
  },
  {
    durationSec: 6,
    badge: 'وب · تلگرام · کافه‌بازار · مایکت',
    title: 'همین حالا به اسطوره‌های تک‌گیم بپیوندید',
    subtitle: 'کد دعوت خود را بسازید و به صدر جدول ۱۰ نفره صعود کنید',
    image: '/src/assets/images/bright_hero_gaming_1796893783805.jpg',
    accent: '#2563EB',
  },
];

const APARAT_SEO_TITLE =
  'معرفی تک‌گیم: خرید آنی گیفت‌کارت و اکانت بازی زیر ۳۰ ثانیه + باشگاه لیگ‌فان و متاورس شهر توانا';

const APARAT_SEO_DESC = `با اپلیکیشن و فروشگاه تمام‌اتوماتیک تک‌گیم، بدون انتظار و بدون تایید دستی، کد گیفت‌کارت استیم، یوسی پابجی، سی‌پی کالاف دیوتی موبایل و اکانت‌های آماده را بلافاصله پس از پرداخت دریافت کنید!

ویژگی‌های ویژه تک‌گیم:
✅ تحویل خودکار در وب، اپلیکیشن موبایل (کافه‌بازار و مایکت) و ربات تلگرام
✅ راهنمای تصویری و ویدیویی کامل رفع خطای درگاه بانکی و VPN
✅ پشتیبانی هوشمند ۲۴ ساعته برای پیگیری لحظه‌ای سفارش‌ها
✅ باشگاه لیگ‌فان و اسطوره‌های وفاداری: صعود در ۴ مرحله (ستاره آبی، نقره‌ای، طلایی و نشان الماس) همراه با تکامل آواتار
✅ امتیاز بی‌نظیر برای ۱۰ نفر اول صدر جدول: دریافت زمین و مجوز ساخت‌وساز در متاورس شهر توانا و عضویت در هیئت امنا و شورای گیمینگ!`;

const APARAT_TAGS =
  'تک گیم, گیفت کارت استیم, خرید یوسی پابجی, سی پی کالاف دیوتی موبایل, اکانت آماده بازی, باشگاه لیگ فان, متاورس شهر توانا, فروشگاه گیمینگ';

export const ReleaseStudioPanel: React.FC<ReleaseStudioPanelProps> = ({ authFetch }) => {
  const [packageId, setPackageId] = useState('ir.takgame.store');
  const [host, setHost] = useState('yourdomain.com');
  const [appName, setAppName] = useState('تک‌گیم');
  const [keyAlias, setKeyAlias] = useState('takgame-release');
  const [sha256, setSha256] = useState('');
  const [savingAndroid, setSavingAndroid] = useState(false);
  const [androidMsg, setAndroidMsg] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [copiedSeo, setCopiedSeo] = useState(false);

  // In-browser Persian Motion Promo Renderer State
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [aspectMode, setAspectMode] = useState<'16:9' | '9:16'>('16:9');
  const [renderingVideo, setRenderingVideo] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [renderedVideoUrl, setRenderedVideoUrl] = useState<string | null>(null);
  const abortRenderRef = useRef(false);

  const loadAndroidConfig = useCallback(async () => {
    try {
      const res = await authFetch('/api/admin/android-release');
      const data = await res.json();
      if (data.config) {
        setPackageId(data.config.packageId || 'ir.takgame.store');
        setHost(data.config.host || 'yourdomain.com');
        setAppName(data.config.appName || 'تک‌گیم');
        setKeyAlias(data.config.keyAlias || 'takgame-release');
        setSha256(data.config.sha256 || '');
      }
    } catch {
      // Keep default values on initial load error
    }
  }, [authFetch]);

  useEffect(() => {
    loadAndroidConfig();
    return () => {
      abortRenderRef.current = true;
    };
  }, [loadAndroidConfig]);

  async function handleSaveAndroidConfig(e: React.FormEvent) {
    e.preventDefault();
    setSavingAndroid(true);
    setAndroidMsg(null);
    try {
      const res = await authFetch('/api/admin/android-release', {
        method: 'POST',
        body: JSON.stringify({ packageId, host, appName, keyAlias, sha256 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در ذخیره تنظیمات اندروید');
      setAndroidMsg(
        'تنظیمات انتشار کافه‌بازار و مایکت در مسیر /.well-known/assetlinks.json با موفقیت فعال شد.'
      );
    } catch (err) {
      setAndroidMsg(err instanceof Error ? err.message : 'خطا در ذخیره تنظیمات');
    } finally {
      setSavingAndroid(false);
    }
  }

  function buildReleaseCommand(): string {
    const cleanHost = host.replace(/^https?:\/\//, '').replace(/\/.*$/, '') || 'yourdomain.com';
    return `chmod +x scripts/build-android-release.sh && ./scripts/build-android-release.sh ${cleanHost} ${packageId}`;
  }

  function handleDownloadTwaManifest() {
    const cleanHost = host.replace(/^https?:\/\//, '').replace(/\/.*$/, '') || 'yourdomain.com';
    const manifestObj = {
      packageId,
      host: cleanHost,
      name: `${appName} | فروشگاه آنی گیمینگ`,
      launcherName: appName,
      display: 'standalone',
      themeColor: '#2563EB',
      backgroundColor: '#F6F8FC',
      enableNotifications: true,
      startUrl: '/',
      iconUrl: `https://${cleanHost}/pwa-512x512.png`,
      maskableIconUrl: `https://${cleanHost}/pwa-maskable-512x512.png`,
      signingKey: { path: './android-release.keystore', alias: keyAlias },
      appVersionName: '1.0.0',
      appVersionCode: 1,
      generatorApp: 'bubblewrap-cli',
      webManifestUrl: `https://${cleanHost}/manifest.webmanifest`,
      minSdkVersion: 21,
      orientation: 'portrait',
    };
    const blob = new Blob([JSON.stringify(manifestObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'twa-manifest.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const words = text.split(' ');
    const lines: string[] = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  async function startCanvasPromoRecording() {
    const canvas = canvasRef.current;
    if (!canvas || renderingVideo) return;

    const width = aspectMode === '16:9' ? 1280 : 720;
    const height = aspectMode === '16:9' ? 720 : 1280;
    canvas.width = width;
    canvas.height = height;
    const maybeCtx = canvas.getContext('2d');
    if (!maybeCtx) return;
    const ctx: CanvasRenderingContext2D = maybeCtx;

    abortRenderRef.current = false;
    setRenderingVideo(true);
    setRenderProgress(0);
    if (renderedVideoUrl) {
      URL.revokeObjectURL(renderedVideoUrl);
      setRenderedVideoUrl(null);
    }

    // Load scene images + official logo
    const loadImg = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

    try {
      const [logoImg, ...sceneImgs] = await Promise.all([
        loadImg('/pwa-512x512.png'),
        ...PROMO_SCENES.map((s) => loadImg(s.image)),
      ]);

      // Create Web Audio upbeat synth pulse for the video stream
      const audioCtx = new AudioContext();
      const dest = audioCtx.createMediaStreamDestination();
      const gain = audioCtx.createGain();
      gain.gain.value = 0.08;
      gain.connect(dest);

      const notes = [261.63, 329.63, 392.0, 523.25];
      let noteIdx = 0;
      const musicTimer = window.setInterval(() => {
        if (abortRenderRef.current) return;
        const osc = audioCtx.createOscillator();
        const env = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = notes[noteIdx % notes.length];
        noteIdx += 1;
        env.gain.setValueAtTime(0.25, audioCtx.currentTime);
        env.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.45);
        osc.connect(env);
        env.connect(gain);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.46);
      }, 500);

      const canvasStream = canvas.captureStream(30);
      const combined = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...dest.stream.getAudioTracks(),
      ]);

      const mimeType = MediaRecorder.isTypeSupported('video/mp4;codecs=avc1')
        ? 'video/mp4;codecs=avc1'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
          ? 'video/webm;codecs=vp9,opus'
          : 'video/webm';

      const recorder = new MediaRecorder(combined, {
        mimeType,
        videoBitsPerSecond: 3_000_000,
      });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: mimeType }));
        };
      });

      recorder.start(250);
      const totalDurationMs = PROMO_SCENES.reduce((acc, s) => acc + s.durationSec * 1000, 0);
      const startTime = performance.now();

      await new Promise<void>((resolveLoop) => {
        function drawFrame() {
          if (abortRenderRef.current) {
            resolveLoop();
            return;
          }
          const elapsed = performance.now() - startTime;
          if (elapsed >= totalDurationMs) {
            setRenderProgress(100);
            resolveLoop();
            return;
          }

          setRenderProgress(Math.min(99, Math.round((elapsed / totalDurationMs) * 100)));

          // Determine current scene
          let acc = 0;
          let idx = 0;
          let sceneProgress = 0;
          for (let i = 0; i < PROMO_SCENES.length; i++) {
            const dur = PROMO_SCENES[i].durationSec * 1000;
            if (elapsed < acc + dur) {
              idx = i;
              sceneProgress = (elapsed - acc) / dur;
              break;
            }
            acc += dur;
          }

          const scene = PROMO_SCENES[idx];
          const img = sceneImgs[idx];

          ctx.clearRect(0, 0, width, height);

          // Cover-crop background image with subtle zoom motion
          const zoom = 1 + sceneProgress * 0.08;
          const imgRatio = img.width / img.height;
          const canvasRatio = width / height;
          let dw = width * zoom;
          let dh = height * zoom;
          if (imgRatio > canvasRatio) {
            dw = dh * imgRatio;
          } else {
            dh = dw / imgRatio;
          }
          ctx.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);

          // Bright radiant studio overlay for crisp Persian typography legibility
          const grad = ctx.createLinearGradient(0, height, 0, 0);
          grad.addColorStop(0, 'rgba(15, 23, 42, 0.88)');
          grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.45)');
          grad.addColorStop(1, 'rgba(37, 99, 235, 0.25)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, width, height);

          // Top brand header + logo
          const logoSize = aspectMode === '16:9' ? 76 : 68;
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(width - logoSize - 40, 36, logoSize, logoSize, 18);
          ctx.clip();
          ctx.drawImage(logoImg, width - logoSize - 40, 36, logoSize, logoSize);
          ctx.restore();

          // Timer pill / Scene badge
          ctx.direction = 'rtl';
          ctx.textAlign = 'right';
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `800 ${aspectMode === '16:9' ? 24 : 20}px Vazirmatn, sans-serif`;
          ctx.fillText(scene.badge, width - logoSize - 58, 72);

          ctx.fillStyle = '#93C5FD';
          ctx.font = `600 ${aspectMode === '16:9' ? 16 : 14}px Vazirmatn, sans-serif`;
          ctx.fillText('TakGame.ir · اتوماسیون گیمینگ و لیگ‌فان', width - logoSize - 58, 102);

          // Bottom Caption Box
          const pad = 48;
          ctx.fillStyle = scene.accent;
          ctx.fillRect(width - pad - 120, height - 230, 120, 6);

          ctx.fillStyle = '#FFFFFF';
          const titleFontSize = aspectMode === '16:9' ? 42 : 34;
          ctx.font = `900 ${titleFontSize}px Vazirmatn, sans-serif`;
          const titleLines = wrapLines(ctx, scene.title, width - pad * 2);
          titleLines.slice(0, 2).forEach((line, lIdx) => {
            ctx.fillText(line, width - pad, height - 175 + lIdx * (titleFontSize + 10));
          });

          ctx.fillStyle = '#E2E8F0';
          const subFontSize = aspectMode === '16:9' ? 24 : 20;
          ctx.font = `500 ${subFontSize}px Vazirmatn, sans-serif`;
          const subLines = wrapLines(ctx, scene.subtitle, width - pad * 2);
          subLines.slice(0, 2).forEach((line, lIdx) => {
            ctx.fillText(line, width - pad, height - 92 + lIdx * (subFontSize + 8));
          });

          // Smooth bottom progress bar
          ctx.fillStyle = 'rgba(255,255,255,0.2)';
          ctx.fillRect(0, height - 10, width, 10);
          ctx.fillStyle = '#FF5A36';
          ctx.fillRect(0, height - 10, width * (elapsed / totalDurationMs), 10);

          requestAnimationFrame(drawFrame);
        }
        requestAnimationFrame(drawFrame);
      });

      clearInterval(musicTimer);
      recorder.stop();
      const blob = await donePromise;
      await audioCtx.close();

      if (!abortRenderRef.current) {
        const outUrl = URL.createObjectURL(blob);
        setRenderedVideoUrl(outUrl);
      }
    } finally {
      setRenderingVideo(false);
    }
  }

  function handleStopRender() {
    abortRenderRef.current = true;
    setRenderingVideo(false);
  }

  return (
    <div className="space-y-8">
      {/* Section 1: Android APK / AAB & Release Signing for Cafe Bazaar & Myket */}
      <div className="rounded-2xl border border-blue-200/80 bg-white p-6 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                ساخت فایل‌های APK، AAB (.aab) و امضای ریلیز کافه‌بازار و مایکت
              </h2>
              <p className="text-xs text-slate-500">
                فروشگاه شما هم‌اکنون به PWA استاندارد مجهز شده و آدرس{' '}
                <code dir="ltr" className="font-mono-tabular text-blue-600">
                  /.well-known/assetlinks.json
                </code>{' '}
                را خودکار سرو می‌کند.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <img
              src="/pwa-192x192.png"
              alt="آیکون ۱۹۲"
              className="h-10 w-10 rounded-xl border border-slate-200"
            />
            <img
              src="/pwa-maskable-512x512.png"
              alt="آیکون ماسک‌بل ۵۱۲"
              className="h-10 w-10 rounded-xl border border-slate-200"
            />
          </div>
        </div>

        <form onSubmit={handleSaveAndroidConfig} className="space-y-4">
          {androidMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
              {androidMsg}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                شناسه بسته (Package ID)
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={packageId}
                onChange={(e) => setPackageId(e.target.value)}
                placeholder="ir.takgame.store"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-left font-mono-tabular"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">دامنه سایت</label>
              <input
                type="text"
                required
                dir="ltr"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="takgame.ir"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-left font-mono-tabular"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">نام اپلیکیشن</label>
              <input
                type="text"
                required
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                نام مستعار کلید (Key Alias)
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={keyAlias}
                onChange={(e) => setKeyAlias(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-left font-mono-tabular"
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="mb-1 block font-semibold text-slate-700">
              اثر انگشت SHA-256 کلید امضای ریلیز (Keystore SHA-256 Fingerprint)
            </label>
            <input
              type="text"
              dir="ltr"
              value={sha256}
              onChange={(e) => setSha256(e.target.value)}
              placeholder="AA:BB:CC:DD:EE:FF:00:11:22:33:..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-left font-mono-tabular"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={savingAndroid}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
            >
              {savingAndroid ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              <span>ذخیره امضای ریلیز در assetlinks.json</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadTwaManifest}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Download className="h-4 w-4 text-blue-600" />
              <span>دانلود فایل twa-manifest.json</span>
            </button>

            <a
              href="/.well-known/assetlinks.json"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>مشاهده خروجی assetlinks.json</span>
            </a>
          </div>
        </form>

        <div className="rounded-xl border border-slate-200 bg-slate-900 p-4 text-xs text-slate-100 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-emerald-300">
              <Terminal className="h-4 w-4" />
              <span>
                دستور یک‌خطی ساخت خودکار Keystore ریلیز + خروجی .apk و .aab برای کافه‌بازار و مایکت:
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(buildReleaseCommand());
                setCopiedCmd(true);
                setTimeout(() => setCopiedCmd(false), 2000);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-700 cursor-pointer"
            >
              {copiedCmd ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedCmd ? 'کپی شد' : 'کپی دستور'}</span>
            </button>
          </div>
          <pre dir="ltr" className="overflow-x-auto font-mono-tabular text-sky-300">
            {buildReleaseCommand()}
          </pre>
          <p className="text-[11px] leading-relaxed text-slate-400">
            خروجی نهایی شامل فایل‌های <code className="text-emerald-300">app-release-signed.apk</code> و{' '}
            <code className="text-emerald-300">app-release-bundle.aab</code> است که مستقیماً در پنل توسعه‌دهندگان کافه‌بازار و مایکت آپلود می‌شود.
          </p>
        </div>
      </div>

      {/* Section 2: Aparat Logo, Cover & Under-1-Minute Promo Video Studio */}
      <div className="rounded-2xl border border-amber-200/80 bg-white p-6 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-[#FF5A36]">
              <Film className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                پکیج استاندارد آپارات: لوگو، کاور ۱۶:۹ و ویدیوی تبلیغاتی زیر ۱ دقیقه
              </h2>
              <p className="text-xs text-slate-500">
                مطابق استانداردهای رسمی آپارات (نسبت ۱۶:۹ کیفیت HD 1280x720، مدت ۴۲ ثانیه، فرمت MP4 H.264/AAC)
              </p>
            </div>
          </div>
        </div>

        {/* Ready-to-Download Aparat Assets */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Official Aparat Logo + Cover */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-center gap-4">
              <img
                src="/aparat-logo-512x512.png"
                alt="لوگوی استاندارد آپارات تک‌گیم"
                className="h-20 w-20 rounded-2xl border border-slate-200 object-cover shrink-0"
              />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="text-xs font-extrabold text-slate-900">
                  لوگوی رسمی کانال آپارات و آیکون اپ
                </div>
                <div className="text-[11px] text-slate-500">ابعاد استاندارد ۵۱۲×۵۱۲ پیکسل (PNG)</div>
                <a
                  href="/aparat-logo-512x512.png"
                  download="takgame-aparat-logo-512x512.png"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>دانلود لوگو (512x512)</span>
                </a>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <img
                src="/aparat-cover-1280x720.jpg"
                alt="کاور ۱۶:۹ استاندارد آپارات"
                className="w-full rounded-xl border border-slate-200 aspect-video object-cover"
              />
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold text-slate-900">
                    کاور (تامبنیل) ویدیو استاندارد آپارات
                  </div>
                  <div className="text-[11px] text-slate-500">۱۶:۹ · ۱۲۸۰×۷۲۰ پیکسل</div>
                </div>
                <a
                  href="/aparat-cover-1280x720.jpg"
                  download="takgame-aparat-cover-1280x720.jpg"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800 shrink-0"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>دانلود کاور</span>
                </a>
              </div>
            </div>
          </div>

          {/* Ready Pre-rendered H.264 MP4 + Live Persian Motion Studio */}
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold text-slate-900">
                    فایل آماده MP4 تبلیغاتی تک‌گیم (۴۲ ثانیه · استاندارد ۱۶:۹ آپارات)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    کدک H.264 + صدای استریو AAC · ۳۰ فریم بر ثانیه · آماده آپلود مستقیم در آپارات
                  </div>
                </div>
                <a
                  href="/media/takgame-aparat-promo-42s.mp4"
                  download="takgame-aparat-promo-42s.mp4"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5A36] px-3.5 py-2 text-xs font-bold text-white hover:brightness-105 shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>دانلود فایل MP4 آماده (۴۲ ثانیه)</span>
                </a>
              </div>

              <video
                src="/media/takgame-aparat-promo-42s.mp4"
                poster="/aparat-cover-1280x720.jpg"
                controls
                preload="metadata"
                className="w-full rounded-xl border border-slate-200 aspect-video bg-slate-900"
              />
            </div>

            {/* Interactive In-Browser Persian RTL Motion Video Renderer */}
            <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-extrabold text-slate-900">
                    استودیو ضبط تیزر با تیترهای فارسی (۴۰ ثانیه — ۱۶:۹ آپارات یا ۹:۱۶ استوری)
                  </div>
                  <div className="text-[11px] text-slate-600">
                    تولید زنده ویدیوی تبلیغاتی همراه با زیرنویس فارسی لیگ‌فان، شهر توانا و موسیقی متن
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={aspectMode}
                    onChange={(e) => setAspectMode(e.target.value as '16:9' | '9:16')}
                    disabled={renderingVideo}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <option value="16:9">افقی آپارات (۱۶:۹)</option>
                    <option value="9:16">عمودی شورتس/ریلز (۹:۱۶)</option>
                  </select>

                  {!renderingVideo ? (
                    <button
                      type="button"
                      onClick={startCanvasPromoRecording}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>شروع رندر ویدیو با تیتر فارسی</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleStopRender}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                    >
                      <Square className="h-3.5 w-3.5" />
                      <span>توقف ({renderProgress}%)</span>
                    </button>
                  )}
                </div>
              </div>

              <canvas
                ref={canvasRef}
                className={`w-full rounded-xl border border-slate-200 bg-slate-900 ${
                  aspectMode === '16:9' ? 'aspect-video' : 'max-h-96 aspect-[9/16] mx-auto w-auto'
                } ${renderingVideo ? 'block' : 'hidden'}`}
              />

              {renderedVideoUrl && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <span className="text-xs font-bold text-emerald-800">
                    ویدیوی تیزر فارسی ۴۰ ثانیه‌ای با موفقیت آماده شد!
                  </span>
                  <a
                    href={renderedVideoUrl}
                    download={`takgame-persian-promo-${aspectMode === '16:9' ? 'aparat' : 'shorts'}.webm`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>دانلود ویدیوی تیتر فارسی</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Aparat SEO Upload Pack */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-extrabold text-slate-900">
              متن، عنوان و برچسب‌های سئو شده آماده کپی برای بارگذاری در آپارات
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(
                  `عنوان: ${APARAT_SEO_TITLE}\n\n${APARAT_SEO_DESC}\n\nبرچسب‌ها: ${APARAT_TAGS}`
                );
                setCopiedSeo(true);
                setTimeout(() => setCopiedSeo(false), 2000);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {copiedSeo ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedSeo ? 'کپی شد' : 'کپی پکیج سئو آپارات'}</span>
            </button>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5 text-slate-700 leading-6">
            <div>
              <strong>عنوان پیشنهادی:</strong> {APARAT_SEO_TITLE}
            </div>
            <div className="whitespace-pre-line text-[11px] text-slate-600">{APARAT_SEO_DESC}</div>
            <div className="text-[11px] text-blue-700">
              <strong>برچسب‌های پیشنهادی:</strong> {APARAT_TAGS}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
