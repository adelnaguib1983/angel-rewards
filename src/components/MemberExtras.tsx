// @ts-nocheck -- strict index/optional checks relaxed for this screen; runtime guarded
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { triggerCheerEffect } from "@/lib/cheerEffects";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { NotificationDetail } from "@/components/StaffMemberExtras";
import { showSystemNotification } from "@/lib/pushNotify";
import { buildWhatsAppUrl, WHATSAPP_TEMPLATES } from "@/lib/whatsapp";
export function openAnnouncement(id: string) {
  const el = document.getElementById(`ann-${id}`);
  if (!el) return toast.message("هذا الإعلان لم يعد متاحًا");
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.classList.add("ring-4", "ring-primary");
  setTimeout(() => el.classList.remove("ring-4", "ring-primary"), 2500);
}

export function NotificationsBell({ onOpen, onQuiz, onGo }: { onOpen?: (id: string) => void; onQuiz?: () => void; onGo?: (n: any) => boolean }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
    const [freshIds, setFreshIds] = useState<string[]>([]);
  const [detail, setDetail] = useState(null);

  // جلب التنبيهات مع فحص دوري
  const { data } = useQuery({
    queryKey: ["myNotifs"],
    queryFn: async () => (await supabase.from("member_notifications").select("id,message,announcement_id,quiz_id,ref_id,kind,read,created_at").order("created_at", { ascending: false }).limit(30)).data ?? [],
      refetchInterval: 30000,
    refetchIntervalInBackground: true,
    staleTime: 0,
  });

  // حساب عدد التنبيهات غير المقروءة
  const unreadCount = data?.filter((n) => !n.read).length ?? 0;

// تحديث شارة الأيقونة الخارجية على شاشة الموبايل (PWA Badge)
useEffect(() => {
  if (typeof navigator !== "undefined" && "setAppBadge" in navigator) {
    if (unreadCount > 0) {
      navigator.setAppBadge(unreadCount).catch(() => {});
    } else {
      navigator.clearAppBadge().catch(() => {});
    }
  }
}, [unreadCount]);

   // الاستماع اللحظي (Realtime) للإشعارات الجديدة
  useEffect(() => {
    const channel = supabase
      .channel("member_notifications_realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "member_notifications" }, () => {
        qc.invalidateQueries({ queryKey: ["myNotifs"] });
                qc.invalidateQueries({ queryKey: ["member-tab-badges"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);

  // إظهار إشعار على شاشة الموبايل لكل تنبيه جديد لم يُعرض من قبل
  // (يشمل التنبيهات التي وصلت أثناء انقطاع النت — تظهر فور عودة الاتصال)
  useEffect(() => {
    if (!data?.length) return;
    const KEY = "notif-shown-ids";
    const firstRun = !localStorage.getItem(KEY);
    let shown: string[] = [];
    try { shown = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch {}
    const fresh = data.filter((n) => !n.read && !shown.includes(n.id));
    if (!firstRun) fresh.slice(0, 5).reverse().forEach((n) => showSystemNotification(n.message, "notif-" + n.id));
    localStorage.setItem(KEY, JSON.stringify([...new Set([...data.map((n) => n.id), ...shown])].slice(0, 200)));
  }, [data]);

  async function click(n) {
  setOpen(false);
  if (!n.read) {
    await supabase.from("member_notifications").update({ read: true }).eq("id", n.id);
    qc.invalidateQueries({ queryKey: ["myNotifs"] });
  }
  setDetail(n); // فتح المودال التفاعلي فوراً
}

   async function markAllRead() {
    // تصفير الرقم في نفس اللحظة من غير ما نستنى السيرفر
    qc.setQueryData(["myNotifs"], (old) => (old ?? []).map((n) => ({ ...n, read: true })));
    await supabase.from("member_notifications").update({ read: true }).eq("read", false);
    qc.invalidateQueries({ queryKey: ["myNotifs"] });
  }

  // فتح الجرس: الرقم يتصفّر، والجديد يفضل ملوّن لحد ما تقفل الجرس
  function onBellOpenChange(isOpen) {
    setOpen(isOpen);
    if (isOpen) {
      const ids = (data ?? []).filter((n) => !n.read).map((n) => n.id);
      setFreshIds(ids);
      if (ids.length) markAllRead();
    } else {
      setFreshIds([]);
    }
  }

  const icon = { quiz: "🧠", suggestion: "💡", absence: "🚫", announcement: "📣", service_month: "🗓️", message: "✉️", prep: "📘", quiz_review: "📝", birthday: "🎂", servant_reminder: "⏰" };

  return (
    <>
            <Popover open={open} onOpenChange={onBellOpenChange}>
        <PopoverTrigger aria-label="التنبيهات" className="relative rounded-xl border-2 border-border px-3 py-2 text-lg leading-none hover:bg-muted transition-colors">
          🔔
          {/* الشارة الرقمية (Badge) للعداد غير المقروء */}
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -left-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-black text-white shadow-md ring-2 ring-background animate-pulse">
              {unreadCount > 99 ? "+99" : unreadCount}
            </span>
          )}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80 p-2">
          <div className="flex items-center justify-between mb-1 px-2">
            <span className="font-extrabold">التنبيهات</span>
                       {unreadCount > 0 && (
              <button type="button" onClick={markAllRead} className="text-xs font-bold text-primary hover:underline">
                ✓ قراءة الكل ({unreadCount})
              </button>
            )}
          </div>
          {!data?.length && <p className="p-3 text-sm text-muted-foreground">لا توجد تنبيهات.</p>}
          <div className="max-h-80 space-y-1 overflow-y-auto">
            {data?.map((n) => (
              <button
                key={n.id}
                onClick={() => click(n)}
                className={`w-full rounded-xl p-2 text-right text-sm hover:bg-muted transition-colors ${
                                   n.read && !freshIds.includes(n.id) ? "text-muted-foreground" : "bg-muted/60 font-bold text-foreground border-r-4 border-primary"
                }`}
              >
                <span className="ml-1" aria-hidden="true">{icon[n.kind] ?? "🔔"}</span>
                <span className="line-clamp-2">{n.message}</span>
                <div className="text-[10px] font-normal text-muted-foreground mt-0.5">
                  {new Date(n.created_at).toLocaleString("ar-EG")} · اضغط للتفاصيل
                </div>
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
           {/* نافذة تفاعلية منبثقة لتفاصيل الإشعار والإجراء السريع */}
      <Dialog open={!!detail} onOpenChange={(isOpen) => !isOpen && setDetail(null)}>
        <DialogContent className="max-w-md text-right" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-bold">
              <span className="text-2xl">{icon[detail?.kind] ?? "🔔"}</span>
              <span>تفاصيل الإشعار</span>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* نص الإشعار بالكامل */}
            <p className="whitespace-pre-wrap text-base leading-relaxed text-foreground bg-muted/40 p-3 rounded-2xl border border-border">
              {detail?.message}
            </p>

            {/* تاريخ ووقت الإرسال */}
            {detail?.created_at && (
              <div className="text-xs text-muted-foreground flex items-center gap-1">
                <span>🕒</span>
                <span>{new Date(detail.created_at).toLocaleString("ar-EG", { dateStyle: "full", timeStyle: "short" })}</span>
              </div>
            )}

            {/* أزرار الإجراء السريع بحسب نوع الإشعار */}
            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-border">
              {/* زر الإعلان / الرحلة */}
              {(detail?.announcement_id || detail?.kind === "announcement") && (
                <button
                  type="button"
                  onClick={() => {
                    const id = detail.announcement_id || detail.ref_id;
                    setDetail(null);
                    if (onOpen && id) {
                      onOpen(id);
                    } else if (id) {
                      openAnnouncement(id);
                    }
                  }}
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:opacity-90 transition-opacity"
                >
                  📢 فتح الإعلان والتسجيل
                </button>
              )}

              {/* زر المسابقة */}
              {(detail?.quiz_id || detail?.kind === "quiz") && onQuiz && (
                <button
                  type="button"
                  onClick={() => {
                    setDetail(null);
                    onQuiz();
                  }}
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:opacity-90 transition-opacity"
                >
                  🧠 بدء المسابقة الآن
                </button>
              )}

              {/* زر يفتح التبويب الخاص بالإشعار: اقتراحات، رسائل، تحضير، أعياد ميلاد... */}
              {detail && onGo && !detail.announcement_id && detail.kind !== "announcement" && detail.kind !== "quiz" && (
                <button
                  type="button"
                  onClick={() => {
                    const n = detail;
                    setDetail(null);
                    if (!onGo(n)) toast.message("الإشعار ده مالوش تبويب مرتبط");
                  }}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700 transition"
                >
                  ↗ افتح التبويب
                </button>
              )}
              {/* زر إرسال تهنئة عيد الميلاد الجاهزة */}
              {detail?.kind === "birthday" && detail?.ref_id && <BirthdayGreetButton personId={detail.ref_id} />}

              {/* زر الإغلاق */}
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="rounded-xl border border-border bg-background px-4 py-2 text-sm font-medium hover:bg-muted transition-colors"
              >
                إغلاق
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

    </>
  );
}


export function AnnouncementsBoard({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["announcements", "published"],
    queryFn: async () => {
      const { data, error } = await supabase.from("announcements").select("id,title,body,event_date,image_url,created_at").eq("published", true).order("created_at", { ascending: false }).limit(10);
      if (error) throw error;
      return data;
    },
  });
  const { data: mine } = useQuery({
    queryKey: ["mySignups"],
    queryFn: async () => (await supabase.from("announcement_signups").select("announcement_id")).data?.map((r) => r.announcement_id) ?? [],
  });
  const { data: counts } = useQuery({
    queryKey: ["signupCounts"],
    queryFn: async () => Object.fromEntries(((await supabase.rpc("signup_counts")).data ?? []).map((r) => [r.announcement_id, r.n])),
  });
  const toggle = useMutation({
    mutationFn: async (id: string) => {
      const q = mine?.includes(id)
        ? supabase.from("announcement_signups").delete().eq("announcement_id", id).eq("user_id", userId)
        : supabase.from("announcement_signups").insert({ announcement_id: id, user_id: userId });
      const { error } = await q; if (error) throw error;
      return !mine?.includes(id);
    },
    onSuccess: (joined) => { toast.success(joined ? "تم تسجيلك 🎉" : "تم إلغاء تسجيلك"); qc.invalidateQueries({ queryKey: ["mySignups"] }); qc.invalidateQueries({ queryKey: ["signupCounts"] }); },
    onError: (e) => toast.error((e as Error).message),
  });
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("ann");
    if (id && data?.length) setTimeout(() => openAnnouncement(id), 300);
  }, [data]);
  if (isLoading) return <section className="mb-5 h-32 animate-pulse rounded-3xl bg-card" aria-label="جاري تحميل الإعلانات" />;
  if (isError && !data?.length) return <section className="mb-5 rounded-3xl border-2 border-destructive bg-card p-4 text-sm">تعذّر تحميل الإعلانات الآن.</section>;
  return (
    <section className="mb-5 overflow-hidden rounded-3xl border-2 border-primary bg-card pop" aria-labelledby="announcements-heading">
      <div className="flex items-center gap-3 bg-primary px-4 py-3 text-primary-foreground">
        <span className="text-3xl" aria-hidden="true">📣</span>
        <div className="min-w-0"><h1 id="announcements-heading" className="text-xl font-extrabold">لوحة الإعلانات</h1><p className="text-xs font-bold opacity-80">أحدث الأنشطة والرحلات</p></div>
      </div>
      {!data?.length ? (
        <div className="px-4 py-6 text-center text-sm text-muted-foreground">لا توجد إعلانات جديدة حاليًا.</div>
      ) : (
        <div className="divide-y divide-border">
          {data.map((item) => {
            const joined = mine?.includes(item.id);
            return (
              <article id={`ann-${item.id}`} key={item.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-2xl px-4 py-4 transition">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-secondary text-2xl" aria-hidden="true">📌</div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-extrabold">{item.title}</h2>{item.event_date && <time className="rounded-full bg-muted px-2 py-1 text-xs font-bold">📅 {item.event_date}</time>}</div>
                  {item.image_url && <img src={item.image_url} alt={item.title} loading="lazy" className="mt-2 max-h-72 w-full rounded-2xl object-cover" />}
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">{item.body}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <button disabled={toggle.isPending} onClick={() => toggle.mutate(item.id)}
                      className={`rounded-xl px-4 py-2 text-sm font-extrabold ${joined ? "border-2 border-border hover:bg-muted" : "bg-secondary text-secondary-foreground pop"}`}>
                      {joined ? "✓ مسجّل · إلغاء" : "🙋 سجّلني"}
                    </button>
                    <span className="text-xs text-muted-foreground">{counts?.[item.id] ?? 0} مسجّل</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function Quizzes({ audience = "member" }: { audience?: "member" | "servant" } = {}) {
  const qc = useQueryClient();
  const [active, setActive] = useState<{ id: string; title: string; image_url?: string } | null>(null);
  const [busyQ, setBusyQ] = useState<string | null>(null);
  const [tick, setTick] = useState(() => Date.now());
  const [skew, setSkew] = useState(0); // فرق ساعة الموبايل عن ساعة السيرفر
  const { data: quizzes } = useQuery({
    queryKey: ["quizzes", audience],
    queryFn: async () => (await supabase.from("quizzes").select("id,title,created_at,opens_at,closes_at,image_url").eq("published", true).eq("audience", audience).order("created_at", { ascending: false })).data ?? [],
  });
  const { data: attempts } = useQuery({
    queryKey: ["myAttempts"],
    queryFn: async () => Object.fromEntries(((await supabase.from("quiz_attempts").select("quiz_id,score,max_score")).data ?? []).map((a) => [a.quiz_id, a])),
  });
  const { data: questions } = useQuery({
    queryKey: ["quizQ", active?.id],
    enabled: !!active,
    staleTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("quiz_questions_v2", { _quiz: active.id });
      if (error) throw error;
      const rows = data ?? [];
      if (rows[0]?.server_now) setSkew(new Date(rows[0].server_now).getTime() - Date.now());
      return rows;
    },
  });

  // عدّاد بيتحدث كل ثانية طول ما المسابقة مفتوحة
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);

  const nowServer = tick + skew;
  // الثواني الباقية للسؤال (null = سؤال من غير وقت أو لسه ما اتفتحش)
  const leftOf = (q) =>
    q.time_seconds > 0 && q.opened_at
      ? Math.max(0, Math.ceil((new Date(q.opened_at).getTime() + q.time_seconds * 1000 - nowServer) / 1000))
      : null;

  // لما وقت سؤال يخلص: نحدّث من السيرفر علشان يتقفل ويفتح السؤال اللي بعده
  const timeUpIds = (questions ?? []).filter((q) => q.my_choice === null && !q.expired && leftOf(q) === 0).map((q) => q.id).join(",");
  useEffect(() => {
    if (!timeUpIds) return;
    const t = setInterval(() => qc.invalidateQueries({ queryKey: ["quizQ", active?.id] }), 3000);
    return () => clearInterval(t);
  }, [timeUpIds, active?.id, qc]);

  // فتح السؤال: العداد بيبدأ من اللحظة دي
  const openQ = async (qid: string) => {
    setBusyQ(qid);
    const { error } = await supabase.rpc("open_quiz_question", { _question: qid });
    setBusyQ(null);
    if (error) return toast.error(error.message);
    await qc.invalidateQueries({ queryKey: ["quizQ", active?.id] });
  };

  const answer = async (qid: string, idx: number) => {
    setBusyQ(qid);
    const { data, error } = await supabase.rpc("answer_question", { _question: qid, _choice: idx });
    setBusyQ(null);
    if (error) {
      toast.error(error.message);
      qc.invalidateQueries({ queryKey: ["quizQ", active?.id] });
      return;
    }
    data.correct ? toast.success(`إجابة صحيحة! +${data.points} نقطة 🎉`) : toast.error("إجابة خاطئة 😔");
    if (data.correct) {
      triggerCheerEffect({
        type: "quiz",
        points: data.points,
        subtitle: `إجابة صحيحة في «${active?.title ?? "المسابقة"}»`,
      });
    }
    qc.invalidateQueries({ queryKey: ["quizQ", active?.id] });
    qc.invalidateQueries({ queryKey: ["myAttempts"] });
    qc.invalidateQueries({ queryKey: ["stats"] });
  };

  const now = Date.now();
  const state = (z) => z.opens_at && new Date(z.opens_at).getTime() > now ? "soon" : z.closes_at && new Date(z.closes_at).getTime() <= now ? "closed" : "open";
  const fmt = (d) => new Date(d).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });

  if (active) {
    const done = questions?.filter((q) => q.my_choice !== null || q.expired).length ?? 0;
    const score = questions?.filter((q) => q.is_correct).reduce((s, q) => s + q.points, 0) ?? 0;
    return (
      <section className="space-y-4">
        <button onClick={() => setActive(null)} className="text-sm font-bold text-primary">→ رجوع للمسابقات</button>
        <h2 className="text-2xl font-extrabold">🧠 {active.title}</h2>
        {active.image_url && <img src={active.image_url} alt="" className="max-h-64 w-full rounded-3xl object-cover" />}
        {!!questions?.length && (
          <div className="rounded-2xl bg-muted p-3 text-sm font-bold">
            خلصت {done} من {questions.length} · درجتك {score}. كل سؤال بيفتح بعد ما تخلص اللي قبله، وبيتقفل لما وقته يخلص ⏱️
          </div>
        )}
        {questions?.map((q, i) => {
          const answered = q.my_choice !== null;
          const left = leftOf(q);
          const timeUp = !answered && (q.expired || left === 0);
          const finished = answered || timeUp;

          // سؤال لسه ما اتفتحش
          if (q.question === null) {
            return (
              <div key={q.id} className="rounded-3xl border-2 border-dashed border-border bg-muted/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold">{i + 1}. 🔒 سؤال مقفول</span>
                  {q.locked ? (
                    <span className="text-xs font-bold text-muted-foreground">بيفتح بعد ما تحل السؤال اللي قبله</span>
                  ) : (
                    <button disabled={busyQ === q.id} onClick={() => openQ(q.id)} className="rounded-2xl bg-secondary px-4 py-2 font-bold text-secondary-foreground disabled:opacity-60">
                      🔓 افتح السؤال{q.time_seconds > 0 ? ` · ⏱️ ${q.time_seconds} ثانية` : ""}
                    </button>
                  )}
                </div>
              </div>
            );
          }

          return (
            <div key={q.id} className="float-in rounded-3xl border-2 border-border bg-card p-4 pop">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="font-extrabold">{i + 1}. {q.question} <span className="text-xs text-muted-foreground">({q.points} درجة)</span></div>
                {left !== null && !answered && (
                  <span className={`rounded-full px-3 py-1 text-sm font-black ${timeUp || left <= 5 ? "bg-destructive text-destructive-foreground" : "bg-muted"}`}>
                    {timeUp ? "⏰ انتهى الوقت" : `⏱️ ${left} ث`}
                  </span>
                )}
              </div>
              {left !== null && !finished && (
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                  <div className={`h-full transition-all ${left <= 5 ? "bg-destructive" : "bg-primary"}`} style={{ width: `${Math.min(100, (left / q.time_seconds) * 100)}%` }} />
                </div>
              )}
              {q.image_url && <img src={q.image_url} alt="" className="mt-2 max-h-56 rounded-2xl object-contain" />}
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {q.options.map((o, idx) => {
                  const cls = !finished ? "border-border hover:bg-muted" : idx === q.correct ? "border-accent bg-accent text-accent-foreground" : idx === q.my_choice ? "border-destructive bg-destructive text-destructive-foreground" : "border-border opacity-60";
                  return (
                    <button key={idx} disabled={finished || busyQ === q.id} onClick={() => answer(q.id, idx)} className={`rounded-2xl border-2 p-3 text-right font-bold transition ${cls}`}>
                      {o}{finished && idx === q.correct && " ✓"}{answered && idx === q.my_choice && idx !== q.correct && " ✗"}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        {questions && !questions.length && <p className="text-muted-foreground">المسابقة غير متاحة الآن.</p>}
      </section>
    );
  }
  return (
    <section className="grid gap-4 md:grid-cols-2">
      {!quizzes?.length && <p className="text-muted-foreground">لا توجد مسابقات حاليًا، ترقّب مسابقة الأسبوع! 🧠</p>}
      {quizzes?.map((z) => {
        const a = attempts?.[z.id];
        const st = state(z);
        return (
          <div key={z.id} className="pop float-in overflow-hidden rounded-3xl border-2 border-border bg-card">
            {z.image_url && <img src={z.image_url} alt="" className="h-32 w-full object-cover" />}
            <div className="flex items-center justify-between gap-3 p-5">
              <div><div className="font-display text-lg font-extrabold">🧠 {z.title}</div>
                <div className="text-xs text-muted-foreground">{st === "soon" ? `تفتح ${fmt(z.opens_at)}` : z.closes_at ? `${st === "closed" ? "أُغلقت" : "تُغلق"} ${fmt(z.closes_at)}` : new Date(z.created_at).toLocaleDateString("ar-EG")}</div>
                {a && <span className="mt-1 inline-block rounded-full bg-accent px-3 py-0.5 text-sm font-bold text-accent-foreground">{a.score} / {a.max_score}</span>}</div>
              {st === "soon" ? <span className="rounded-2xl bg-muted px-3 py-2 text-sm font-bold">🔒 قريبًا</span>
                : <button onClick={() => setActive(z)} className="rounded-2xl bg-secondary px-4 py-2 font-bold text-secondary-foreground">{st === "closed" || a ? "عرض" : "ابدأ"}</button>}
            </div>
          </div>
        );
      })}
    </section>
  );
}

/** زر إرسال قالب تهنئة عيد الميلاد الجاهز على واتساب من الجرس */
function BirthdayGreetButton({ personId }: { personId: string }) {
  const { data: p, isLoading } = useQuery({
    queryKey: ["birthday-person", personId],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("full_name, phone").eq("id", personId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const url = p?.phone ? buildWhatsAppUrl(p.phone, WHATSAPP_TEMPLATES.birthday(p.full_name ?? "")) : null;
  if (isLoading) return <span className="text-xs text-muted-foreground">جاري تجهيز التهنئة...</span>;
  if (!url) return <span className="text-xs font-bold text-destructive">مفيش رقم موبايل مسجّل للشخص ده</span>;
  return (
    <a href={url} target="_blank" rel="noreferrer" className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700">
      🎉 إرسال تهنئة واتساب
    </a>
  );
}
