import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Feather,
  Flame,
  Loader2,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';
import { PublicBlogPost } from '../types';

export const CommunityBlogView: React.FC = () => {
  const [posts, setPosts] = useState<PublicBlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  const [authorName, setAuthorName] = useState('');
  const [authorContact, setAuthorContact] = useState('');
  const [gameOrTeam, setGameOrTeam] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const loadPosts = useCallback(async () => {
    try {
      const res = await fetch('/api/blog/posts');
      const data = await res.json();
      setPosts(data.posts || []);
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(false);
    setSubmitting(true);

    try {
      const res = await fetch('/api/blog/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: authorName.trim(),
          authorContact: authorContact.trim(),
          gameOrTeam: gameOrTeam.trim(),
          title: title.trim(),
          content: content.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'ارسال مطلب انجام نشد.');
      }

      setTitle('');
      setContent('');
      setGameOrTeam('');
      setSubmitSuccess(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'خطا در ارسال مطلب');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-6 py-10 space-y-8">
      {/* Editorial Community Blog Banner */}
      <div className="rounded-3xl border border-indigo-200/80 bg-gradient-to-l from-white via-indigo-50/40 to-amber-50/40 p-7 sm:p-9 shadow-[0_20px_50px_-20px_rgba(37,99,235,0.12)]">
        <div className="max-w-4xl space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-indigo-700">
            <BookOpen className="h-4 w-4 shrink-0 text-[#FF5A36]" />
            <span>وبلاگ تجربیات شخصی بازیکنان توانا تک‌گیم</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-emerald-700">چاپ مطالب منتخب با پاداش ۴۰ EXP</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 sm:text-3xl text-balance leading-snug">
            تجربیات شخصی شما از تیم‌ها و بازی‌هایی که بازی می‌کنید
          </h1>
          <p className="text-sm leading-7 text-slate-600">
            این وبلاگ را خود شما می‌نویسید! تاکتیک‌های کلن، هماهنگی اسکواد، مدیریت اقتصاد اکانت و خاطره‌های واقعی تیم‌هایتان را برای ما ارسال کنید تا منتخبان را در صفحه اصلی چاپ کنیم و ۴۰ امتیاز EXP به پرونده لیگ‌فان نویسنده اضافه شود.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Submission Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 shrink-0">
              <Feather className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">ارسال تجربه شخصی برای چاپ در وبلاگ</h2>
              <p className="text-xs text-slate-500">
                پس از تایید سردبیر منتشر شده و امتیاز EXP آن ثبت می‌شود
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {submitError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {submitError}
              </div>
            )}

            {submitSuccess && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs leading-relaxed text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  مطلب ارزشمند شما دریافت شد و در صف بررسی قرار گرفت. در صورت انتخاب برای چاپ در وبلاگ، امتیاز EXP به حساب شما اضافه خواهد شد.
                </span>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                نام نویسنده یا نام مستعار گیمینگ
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="مثلاً علیرضا کاظمی"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                شماره تماس، آیدی تلگرام یا کد دعوت لیگ‌فان (برای واریز ۴۰ EXP)
              </label>
              <input
                type="text"
                dir="ltr"
                value={authorContact}
                onChange={(e) => setAuthorContact(e.target.value)}
                placeholder="09123456789 یا TKG-XXXXXX"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 text-left placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                بازی و نام تیم / کلن شما
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={gameOrTeam}
                onChange={(e) => setGameOrTeam(e.target.value)}
                placeholder="مثلاً Clash of Clans · کلن طوفان"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                عنوان تجربه یا یادداشت شما
              </label>
              <input
                type="text"
                required
                minLength={5}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثلاً چطور تیم ۴ نفره ما در رنک لجندری دوام آورد؟"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                متن کامل تجربه، ترفند تیمی یا داستان بازی شما
              </label>
              <textarea
                rows={5}
                required
                minLength={20}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="تجربه واقعی خودتان از تمرین با هم‌تیمی‌ها، چینش نقش‌ها، اشتباهات و راه‌حل‌هایی که کشف کردید را بنویسید..."
                className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#FF5A36] to-[#FF7849] px-4 py-3 text-sm font-bold text-white shadow-sm hover:brightness-105 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span>ارسال مقاله برای انتخاب و چاپ</span>
            </button>
          </form>
        </div>

        {/* Published Selected Community Stories */}
        <div className="space-y-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-600" />
              <span>نوشته‌های برگزیده و چاپ‌شده جامعه بازیکنان</span>
            </h2>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              {posts.length.toLocaleString('fa-IR')} یادداشت منتشرشده
            </span>
          </div>

          {loading ? (
            <div className="flex justify-center py-14">
              <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
            </div>
          ) : posts.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              هنوز یادداشتی چاپ نشده است. اولین نویسنده منتخب ما باشید!
            </div>
          ) : (
            <div className="space-y-4">
              {posts.map((post) => (
                <article
                  key={post.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <div className="flex flex-wrap items-center gap-2">
                      {post.author_avatar ? (
                        <img
                          src={post.author_avatar}
                          alt={post.author_name}
                          referrerPolicy="no-referrer"
                          className="h-7 w-7 rounded-lg object-cover border border-slate-200"
                        />
                      ) : null}
                      <span className="font-bold text-slate-800">{post.author_name}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-blue-700">{post.game_or_team}</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono-tabular text-[11px]">
                      {post.exp_awarded > 0 && (
                        <>
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                            <Sparkles className="h-3.5 w-3.5" />
                            +{post.exp_awarded.toLocaleString('fa-IR')} EXP
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span>{(post.published_at || post.created_at).slice(0, 10)}</span>
                    </div>
                  </div>

                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                    {post.title}
                  </h3>

                  <p className="text-sm leading-7 text-slate-600 whitespace-pre-line">
                    {post.content}
                  </p>
                </article>
              ))}
            </div>
          )}

          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4 flex items-center gap-3 text-xs text-amber-900">
            <Flame className="h-5 w-5 text-[#FF5A36] shrink-0" />
            <span>
              نکته: هر روز به برنامه سر بزنید، با حضور روزانه امتیاز EXP جمع کنید و با انتشار تجربه تیمی خود، ستاره‌های لیگ‌فان را سریع‌تر باز کنید.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
