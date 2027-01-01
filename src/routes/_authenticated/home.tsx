// @ts-nocheck -- strict index/optional checks relaxed for this screen; runtime guarded
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ChurchFasts } from "@/components/ChurchFasts";
import { supabase } from "@/integrations/supabase/client";
import { AppHeader } from "@/components/AppHeader";
import { DailySpiritualTracker } from "@/components/DailySpiritualTracker";
import { triggerCheerEffect } from "@/lib/cheerEffects";
import {
  ACADEMIC_YEARS,
  validateContact,
  AVATARS,
  MONTHS,
  REDEEM_STATUS,
  monthPeriods,
  currentPeriod,
  levelOf,
  useMe,
  useSettings,
  fileToDataUrl,
  OT_BOOKS,
  NT_BOOK_NAMES,
} from "@/lib/app";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LuckyWheel } from "@/components/LuckyWheel";
import { AnnouncementsBoard, NotificationsBell, Quizzes, openAnnouncement } from "@/components/MemberExtras";
import { Birthdays, DailyReadings, QuizLeague, SuggestionForm, TodayReadingCard } from "@/components/StaffMemberExtras";
import { StreakBadges, WeeklyCoach } from "@/components/HomeExtras";
import { WelcomeVoice } from "@/components/WelcomeVoice";
import { DirectMessages } from "@/components/DirectMessages";
import { isOffline, queueOfflineInsert } from "@/lib/offline-queue";
import { PersonPic } from "@/components/PersonPic";
import { OccasionCard } from "@/components/ChurchOccasions";
import { BioSetupCard } from "@/components/BioSetupCard";
import { KiahkBanner } from "@/components/KiahkTasbeha";

export const Route = createFileRoute("/_authenticated/home")({
  head: () => ({
    meta: [
      { title: "لوحتي | أبطال الإيمان" },
      { name: "description", content: "إنجازاتك الأسبوعية ونقاطك وأوسمتك." },
      { property: "og:title", content: "لوحتي | أبطال الإيمان" },
      { property: "og:description", content: "إنجازاتك الأسبوعية ونقاطك وأوسمتك." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Home,
});

const TABS = [
  ["track", "🗓️", "إنجازاتي"],
  ["read", "📖", "قراءات يومية"],
  ["wheel", "🎡", "عجلة الحظ"],
  ["fasts", "🐟", "أصوام الكنيسة"],
  ["coach", "✨", "مرشدي"],
  ["badges", "🏅", "الأوسمة"],
  ["shop", "🎁", "الهدايا"],
  ["board", "🏆", "الشرف"],
  ["quiz", "🧠", "المسابقة"],
  ["bday", "🎂", "أعياد الميلاد"],
    ["messages", "✉️", "رسائل الخدام والمخدومين"],
    ["suggest", "💡", "اقتراحات"],
  ["a_mybe4cy5", "⭐", "المذاكرة"],

] as const;

type TabKey = (typeof TABS)[number][0];

function Home() {
  const { data: me, isLoading } = useMe();
  const qc = useQueryClient();
  const [modalTab, setModalTab] = useState<TabKey | null>(null);
  const [fill, setFill] = useState(false);
  const [quickActivity, setQuickActivity] = useState<string | null>(null);
  const { data: activitySettings } = useSettings();
  const extraActivities = (activitySettings ?? []).filter(
    (s) =>
      ![
        "mass",
        "service",
        "prayer",
        "daily_bible",
        "bible",
        "communion",
               "confession",
        "giving",
        "a_mybe4cy5",
      ].includes(s.key),

  );

  // عدادات التبويبات: كل تبويب له إشعاراته، والرقم مايختفيش غير لما تفتح التبويب نفسه
  const TAB_KINDS: Record<string, string[]> = {
    quiz: ["quiz", "quiz_review"],
    messages: ["message"],
    bday: ["birthday"],
  };
  const [tabSeen, setTabSeen] = useState<Record<string, string[]>>(() => {
    try { return JSON.parse(localStorage.getItem("member_tabs_seen") || "{}"); } catch { return {}; }
  });
  const { data: tabNotifs } = useQuery({
    queryKey: ["member-tab-badges"],
    enabled: !!me,
    refetchInterval: 60000,
    queryFn: async () =>
      (
        await supabase
          .from("member_notifications")
          .select("id,kind")
          .in("kind", Object.values(TAB_KINDS).flat())
          .gte("created_at", new Date(Date.now() - 30 * 86400000).toISOString())
          .limit(200)
      ).data ?? [],
  });
  const tabBadges: Record<string, number> = {};
  Object.entries(TAB_KINDS).forEach(([tab, kinds]) => {
    const seen = new Set(tabSeen[tab] ?? []);
    tabBadges[tab] = (tabNotifs ?? []).filter((n) => kinds.includes(n.kind) && !seen.has(n.id)).length;
  });

  // فتح أي تبويب: يتعلّم إن إشعاراته اتشافت فالرقم يختفي
  const openTab = (k: TabKey) => {
    setModalTab(k);
    const kinds = TAB_KINDS[k];
    if (!kinds || !tabNotifs) return;
    const next = { ...tabSeen, [k]: tabNotifs.filter((n) => kinds.includes(n.kind)).map((n) => n.id) };
    setTabSeen(next);
    try { localStorage.setItem("member_tabs_seen", JSON.stringify(next)); } catch {}
  };

  const openQuiz = async () => {
    openTab("quiz");
    await supabase.from("member_notifications").update({ read: true }).eq("kind", "quiz").eq("read", false);
    qc.invalidateQueries({ queryKey: ["myNotifs"] });
  };

  if (isLoading || !me) return <div className="p-10 text-center">...</div>;
  const p = me.profile;

  if (!me.isAdmin && (!p || p.status !== "approved")) {
    return (
      <>
        <AppHeader name={p?.full_name} avatar={p?.avatar} />
        <div className="mx-auto mt-16 max-w-md rounded-3xl border-2 border-border bg-card p-8 text-center pop">
          <div className="text-6xl">{p?.status === "rejected" ? "🚫" : "⏳"}</div>
          <h1 className="mt-4 text-2xl font-extrabold">
            {p?.status === "rejected" ? "لم تتم الموافقة على الحساب" : "طلبك قيد المراجعة"}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {p?.status === "rejected"
              ? "تواصل مع خادم الفصل."
              : "سيتم تفعيل حسابك بعد موافقة الخادم. ارجع قريبًا!"}
          </p>
          {p?.status !== "rejected" && (
            <button
              onClick={() => setFill(true)}
              className="pop mt-4 rounded-2xl bg-primary px-5 py-2 font-extrabold text-primary-foreground"
            >
              📝 {p?.academic_year ? "مراجعة بياناتي" : "أكمل بياناتك الأساسية"}
            </button>
          )}
          <ContactDialog open={fill || (!!p && !p.academic_year)} onOpenChange={(o) => setFill(o)} />
        </div>
      </>
    );
  }

  const now = new Date();
  const activeTabMeta = TABS.find(([k]) => k === modalTab);
  const closeModalTab = () => setModalTab(null);
  const gridTabs = TABS.filter(([k]) => k !== "wheel");

  return (
    <div className="stage-member pb-16">
      <AppHeader stage="member" isAdmin={me.isAdmin} name={p?.full_name} avatar={p?.avatar} photo={p?.photo_url}>
                            <NotificationsBell onOpen={openAnnouncement} onQuiz={openQuiz} onGo={(n) => { const t = { message: "messages", birthday: "bday" }[n.kind]; if (!t) return false; openTab(t); return true; }} />
      </AppHeader>

      <main className="mx-auto max-w-6xl space-y-4 px-2.5 sm:px-4" dir="rtl">
        <WelcomeVoice fullName={p?.full_name} />
        <OccasionCard fullName={p?.full_name} />
                <KiahkBanner />

        <BioSetupCard />
        {/* صف علوي للشريط الجانبي + العمود الرئيسي المحاذي له */}
        <div className="flex items-start gap-2 sm:gap-3">
          {/* شريط الاختصارات في عمود رفيع مستقل على اليمين تحت الجرس */}
          <aside
            aria-label="اختصارات الأنشطة والاقتراحات"
            className="sticky top-20 z-20 flex w-16 shrink-0 flex-col gap-1.5 rounded-2xl border border-border bg-card/95 p-1 shadow-md sm:w-20 sm:p-1.5"
          >
            {[
              { id: "mass", icon: "⛪", label: "القداس", bg: "bg-blue-500 hover:bg-blue-600" },
              { id: "service", icon: "🏫", label: "مدارس الأحد", bg: "bg-emerald-500 hover:bg-emerald-600" },
              { id: "prayer", icon: "🙏", label: "الصلاة", bg: "bg-amber-500 hover:bg-amber-600" },
              { id: "daily_bible", icon: "📖", label: "الإنجيل", bg: "bg-purple-500 hover:bg-purple-600" },
              { id: "communion", icon: "🍞", label: "التناول", bg: "bg-rose-500 hover:bg-rose-600" },
              { id: "confession", icon: "🕊️", label: "الاعتراف", bg: "bg-cyan-500 hover:bg-cyan-600" },
              { id: "giving", icon: "🎁", label: "العطاء", bg: "bg-teal-500 hover:bg-teal-600" },
              ...extraActivities.map((a) => ({
                id: a.key,
                icon: a.emoji || "⭐",
                label: a.label,
                bg: "bg-sky-500 hover:bg-sky-600",
              })),

            ].map((item) => (

              <button
                key={item.id}
                type="button"
                title={item.label}
                onClick={() => {
                  if (item.id === "suggest" || item.id === "prayer" || item.id === "daily_bible") {
                    setQuickActivity(item.id);
                  } else {
                    setModalTab("track");
                    setQuickActivity(item.id);
                  }
                }}
                className={`flex w-full flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 py-1.5 text-white shadow-sm transition-all duration-200 hover:brightness-105 active:scale-95 ${item.bg}`}
              >
                <span className="text-base leading-none sm:text-lg">{item.icon}</span>
                               <span className="w-full whitespace-normal break-words text-center text-[9.5px] font-extrabold leading-tight sm:text-[10.5px]">

                  {item.label}
                </span>
              </button>
            ))}
          </aside>

          {/* العمود الرئيسي المحاذي للشريط الجانبي حتى نهاية تبويب اقتراحات */}
          <div className="min-w-0 flex-1 space-y-2.5">
            <StatsHero
              name={p?.full_name ?? ""}
              avatar={p?.avatar ?? "🦁"}
              photo={p?.photo_url}
              onOpenWheel={() => setModalTab("wheel")}
              wheelActive={modalTab === "wheel"}
            />

            {/* التبويبات الـ 9 المتبقية في 3 صفوف (كل صف 3 أعمدة) موازية لأسفل الشريط الجانبي */}
            <nav aria-label="أقسام التطبيق" className="grid grid-cols-3 gap-1.5 pt-0.5">
              {gridTabs.map(([k, icon, label]) => (
                <button
                  key={k}
                  type="button"
                                    onClick={() => {
  if (k === "quiz") openQuiz();
  else if (k === "a_mybe4cy5") {
    setModalTab("track");
    setQuickActivity("a_mybe4cy5");
  } else openTab(k);
}}

                  aria-current={modalTab === k ? "page" : undefined}
                  className={`relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-1.5 text-[10.5px] font-extrabold leading-tight transition sm:flex-row sm:gap-1.5 sm:px-2 sm:py-2 sm:text-xs ${
                    modalTab === k
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-border bg-card text-foreground hover:bg-muted"
                  }`}
                >
                  <span aria-hidden="true" className="text-sm leading-none sm:text-base">
                    {icon}
                  </span>
                                   <span className="w-full whitespace-normal break-words text-center leading-tight sm:w-auto">{label}</span>
                                   {!!tabBadges[k] && (
                    <span className="absolute -left-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[9px] text-destructive-foreground">
                      {tabBadges[k] > 99 ? "+99" : tabBadges[k]}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* قراءة اليوم المقررة بعرض الشاشة أسفل التنسيق المحاذي */}
        <TodayReadingCard />

        {/* المسابقات */}
        <section id="member-quizzes" className="scroll-mt-4 py-2" aria-labelledby="member-quizzes-heading">
          <h2 id="member-quizzes-heading" className="mb-3 text-2xl font-extrabold">
            🧠 المسابقات
          </h2>
          <Quizzes />
          <div className="mt-4">
            <QuizLeague myId={me.user.id} />
          </div>
        </section>

        {/* لوحة الإعلانات بعرض كامل حتى لا يضيق نص الإعلان */}
        <div className="w-full">
          <AnnouncementsBoard userId={me.user.id} />
        </div>

        {/* شاشة منبثقة فوق الشاشة الرئيسية عند اختيار أي تبويب بنظام Dialog */}
        <Dialog open={!!modalTab} onOpenChange={(open) => !open && closeModalTab()}>
          <DialogContent
            className="flex max-h-[88vh] w-[96vw] max-w-4xl flex-col overflow-hidden p-0"
            dir="rtl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border bg-card px-4 py-3 sm:px-6">
              <DialogHeader className="space-y-0 text-right">
                <DialogTitle className="flex items-center gap-2 text-lg font-black sm:text-xl">
                  <span>{activeTabMeta?.[1]}</span>
                  <span>{activeTabMeta?.[2]}</span>
                </DialogTitle>
              </DialogHeader>

              <button
                type="button"
                onClick={closeModalTab}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted px-3 py-1.5 text-xs font-extrabold text-foreground transition hover:bg-accent sm:text-sm"
              >
                <span>→</span>
                <span>رجوع</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-4 sm:px-6">
              {modalTab === "track" && (
                <Tracker
                  userId={me.user.id}
                  externalActivity={quickActivity}
                  onClearExternalActivity={() => setQuickActivity(null)}
                />
              )}
              {modalTab === "read" && <DailyReadings />}
              {modalTab === "bday" && <Birthdays />}
                            {modalTab === "messages" && <DirectMessages userId={me.user.id} title="رسائل الخدام والمخدومين" />}
                                          {modalTab === "suggest" && <SuggestionForm />}

              {modalTab === "wheel" && <LuckyWheel userId={me.user.id} />}
              {modalTab === "coach" && <WeeklyCoach />}
              {modalTab === "badges" && (
                <div className="space-y-6">
                  <Badges />
                  <StreakBadges />
                </div>
              )}
              {modalTab === "shop" && <Shop />}
              {modalTab === "board" && <Board myId={me.user.id} />}
              {modalTab === "fasts" && <ChurchFasts userId={me.user.id} />}
              {modalTab === "quiz" && (
                <div className="space-y-4">
                  <Quizzes />
                  <QuizLeague myId={me.user.id} />
                </div>
              )}
            </div>

            <div className="flex justify-end border-t border-border bg-card/80 px-4 py-2.5 sm:px-6">
              <button
                type="button"
                onClick={closeModalTab}
                className="rounded-xl bg-primary px-5 py-2 text-sm font-extrabold text-primary-foreground transition hover:opacity-95"
              >
                رجوع للرئيسية
              </button>
            </div>
          </DialogContent>
        </Dialog>

        {/* نافذة الاقتراحات من الشريط الجانبي */}
        <Dialog open={quickActivity === "suggest"} onOpenChange={(open) => !open && setQuickActivity(null)}>
          <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle className="text-xl font-black">💡 اقتراحات</DialogTitle>
            </DialogHeader>
            <div className="mt-3">
              <SuggestionForm />
            </div>
          </DialogContent>
        </Dialog>

        {/* نافذة المتتبع اليومي للأنشطة الروحية من الشريط الجانبي */}
        <Dialog
          open={quickActivity === "prayer" || quickActivity === "daily_bible"}
          onOpenChange={(open) => !open && setQuickActivity(null)}
        >
          <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle className="text-xl font-black">
                {quickActivity === "prayer" ? "🙏 نشاط الصلاة اليومية" : "📖 قراءة الكتاب المقدس اليومية"}
              </DialogTitle>
            </DialogHeader>
            <div className="mt-3">
                           <DailySpiritualTracker 
                userId={me.user.id} 
                year={now.getFullYear()} 
                month={now.getMonth() + 1} 
                filter={quickActivity === "prayer" ? "prayer" : "bible"} 
              />

            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}

function useStats() {
  return useQuery({
    queryKey: ["stats"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_stats");
      if (error) throw error;
      return data as { points: number; balance: number; deductions: number; spent: number };
    },
  });
}

function StatsHero({
  name,
  avatar,
  photo,
  onOpenWheel,
  wheelActive,
}: {
  name: string;
  avatar: string;
  photo?: string | null;
  onOpenWheel: () => void;
  wheelActive: boolean;
}) {
  const { data } = useStats();
  const qc = useQueryClient();
  const [pick, setPick] = useState(false);
  const [edit, setEdit] = useState(false);
  const [ded, setDed] = useState(false);
    const [ptsOpen, setPtsOpen] = useState(false);
  const [balOpen, setBalOpen] = useState(false);
  const pts = data?.points ?? 0;
  const lv = levelOf(pts);

  return (
    <section className="space-y-2">
      {/* مربع أهلا يا بطل المصغر */}
      <div className="pop flex items-center gap-2.5 rounded-2xl border border-border bg-card px-3 py-2 sm:px-4 sm:py-2.5">
        <button
          type="button"
          onClick={() => setPick(true)}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-secondary text-2xl sm:h-12 sm:w-12 sm:text-3xl"
          title="غيّر الشخصية"
        >
          {photo ? <img src={photo} alt="" className="h-full w-full rounded-xl object-cover" /> : avatar}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-primary">أهلا يا بطل 👋</span>
            <button
              type="button"
              onClick={() => setEdit(true)}
              className="text-[11px] font-bold text-primary hover:underline"
            >
              ✏️ بياناتي
            </button>
          </div>
          <h2 className="truncate text-sm font-extrabold sm:text-base">
            <span className="name-shimmer">{name}</span> · {lv.emoji} {lv.name}
          </h2>
          <Progress value={lv.progress} className="mt-1.5 h-2" />
          <div className="mt-0.5 truncate text-[10.5px] text-muted-foreground">
            {lv.next ? `باقي ${lv.next.min - pts} نقطة للوصول إلى ${lv.next.name}` : "وصلت لأعلى مستوى! 👑"}
          </div>
        </div>
      </div>

           {/* ٣ أزرار: مجموع النقاط ورصيد الهدايا والخصومات — كل زر بيفتح تفاصيله */}
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => setPtsOpen(true)}
          className="pop float-in rounded-2xl bg-primary px-1 py-1.5 text-center text-primary-foreground transition active:scale-95 sm:px-3 sm:py-2"
        >
          <div className="leading-tight text-[10px] font-bold sm:text-[11px]">⭐ مجموع النقاط</div>
          <div className="font-display text-base font-extrabold leading-tight sm:text-xl">{pts}</div>
        </button>
        <button
          type="button"
          onClick={() => setBalOpen(true)}
          className="pop float-in rounded-2xl bg-accent px-1 py-1.5 text-center text-accent-foreground transition active:scale-95 sm:px-3 sm:py-2"
        >
          <div className="leading-tight text-[10px] font-bold sm:text-[11px]">🎁 رصيد الهدايا</div>
          <div className="font-display text-base font-extrabold leading-tight sm:text-xl">{data?.balance ?? 0}</div>
        </button>
        <button
          type="button"
          onClick={() => setDed(true)}
          className="pop float-in rounded-2xl bg-destructive px-1 py-1.5 text-center text-destructive-foreground transition active:scale-95 sm:px-3 sm:py-2"
        >
          <div className="leading-tight text-[10px] font-bold sm:text-[11px]">➖ الخصومات</div>
          <div className="font-display text-base font-extrabold leading-tight sm:text-xl">
            {(data?.deductions ?? 0) + (data?.spent ?? 0)}
          </div>
        </button>
      </div>


      {/* تبويب عجلة الحظ بطول الثلاث مربعات وبسمك رفيع (~1 سم) ولون أحمر ملفت */}
      <button
        type="button"
        onClick={onOpenWheel}
        aria-current={wheelActive ? "page" : undefined}
        className="flex h-[38px] w-full items-center justify-center gap-2 rounded-xl border border-red-400/60 bg-red-600 px-3 text-xs font-black text-white shadow-md transition hover:bg-red-700 active:scale-[0.99] sm:text-sm"
      >
        <span aria-hidden="true" className="text-sm leading-none">
          🎡
        </span>
        <span>عجلة الحظ</span>
      </button>

      <DeductionsDialog open={ded} onOpenChange={setDed} />
            <MyPointsDialog open={ptsOpen} onOpenChange={setPtsOpen} />
      <MyBalanceDialog open={balOpen} onOpenChange={setBalOpen} />
      <ContactDialog open={edit} onOpenChange={setEdit} />

      <Dialog open={pick} onOpenChange={setPick}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>اختر شخصيتك</DialogTitle>
          </DialogHeader>
          <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-border p-3 text-center font-bold hover:bg-muted">
            📷 رفع صورتي الشخصية
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  const url = await fileToDataUrl(f, 320);
                  const { error } = await supabase.rpc("update_my_photo", { _photo: url });
                  if (error) throw error;
                  toast.success("تم حفظ الصورة");
                  qc.invalidateQueries({ queryKey: ["me"] });
                  setPick(false);
                } catch (err) {
                  toast.error((err as Error).message);
                }
              }}
            />
          </label>
          {photo && (
            <button
              type="button"
              className="text-sm font-bold text-destructive"
              onClick={async () => {
                await supabase.rpc("update_my_photo", { _photo: null });
                qc.invalidateQueries({ queryKey: ["me"] });
              }}
            >
              إزالة الصورة
            </button>
          )}
          <div className="grid grid-cols-5 gap-3">
            {AVATARS.map((a) => (
              <button
                key={a}
                type="button"
                className="rounded-2xl bg-muted p-3 text-4xl hover:bg-primary"
                onClick={async () => {
                  const { data: prof } = await supabase.from("profiles").select("full_name,class_name").single();
                  await supabase.rpc("update_my_profile", {
                    _name: prof?.full_name ?? name,
                    _avatar: a,
                    _class: prof?.class_name ?? "",
                  });
                  qc.invalidateQueries({ queryKey: ["me"] });
                  setPick(false);
                }}
              >
                {a}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

const CHEERS = ["أحسنت يا بطل! 💪", "استمر، أنت رائع! 🌟", "خطوة جميلة نحو الهدف! 🚀", "ربنا يباركك! 🙏"];

function Burst({ pts }: { pts: number }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center">
      <div className="points-fly rounded-full bg-primary px-6 py-3 text-3xl font-extrabold text-primary-foreground shadow-xl">
        +{pts} ⭐
      </div>
      {Array.from({ length: 24 }).map((_, i) => (
        <span
          key={i}
          className="confetti"
          style={
            {
              "--x": `${Math.cos(i) * (120 + (i % 5) * 40)}px`,
              "--y": `${Math.sin(i) * (120 + (i % 4) * 40)}px`,
              "--r": `${i * 47}deg`,
              background: `hsl(${i * 37} 85% 60%)`,
            } as any
          }
        />
      ))}
    </div>
  );
}

function Tracker({
  userId,
  externalActivity,
  onClearExternalActivity,
}: {
  userId: string;
  externalActivity?: string | null;
  onClearExternalActivity?: () => void;
}) {
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() + 1 });
  const { data: settings } = useSettings();
  const qc = useQueryClient();
  const [verseFor, setVerseFor] = useState<{ week: number } | null>(null);
  const [bv, setBv] = useState({ t: "NT", book: NT_BOOK_NAMES[0], ch: "", vs: "", text: "" });
  const [burst, setBurst] = useState<number | null>(null);
  const [cheer, setCheer] = useState("");
  const [activeActivity, setActiveActivity] = useState<string | null>(null);

  useEffect(() => {
    if (
      externalActivity &&
      externalActivity !== "suggest" &&
      externalActivity !== "prayer" &&
      externalActivity !== "daily_bible"
    ) {
      setActiveActivity(externalActivity);
      onClearExternalActivity?.();
    }
  }, [externalActivity, onClearExternalActivity]);

  const { data: logs } = useQuery({
    queryKey: ["logs", ym.y, ym.m],
    queryFn: async () => {
      const { data, error } = await supabase.from("activity_logs").select("*").eq("year", ym.y).eq("month", ym.m);
      if (error) throw error;
      return data;
    },
  });

  const add = useMutation({
       mutationFn: async (v: { activity: string; week: number; verse?: string }) => {
      const row = { user_id: userId, year: ym.y, month: ym.m, activity: v.activity, week: v.week, verse: v.verse ?? null };
      // بدون إنترنت: نحفظ على الجهاز ونرفع تلقائيًا عند عودة الشبكة
      if (isOffline()) {
        queueOfflineInsert("activity_logs", row);
        qc.setQueryData(["logs", ym.y, ym.m], (old: any) => [...(old ?? []), { ...row, id: `offline-${Date.now()}`, created_at: new Date().toISOString() }]);
        toast.message("📴 تم الحفظ على جهازك وسيُرفع تلقائيًا عند عودة الإنترنت");
        return;
      }
      const { error } = await supabase.from("activity_logs").insert(row);
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      const s = settings?.find((x) => x.key === v.activity);
      setBurst(s?.points ?? 0);
      setTimeout(() => setBurst(null), 1400);
      setCheer(CHEERS[Math.floor(Math.random() * CHEERS.length)]);
      toast.success(`رائع! +${s?.points ?? 0} نقطة ${s?.emoji ?? ""}`);

      triggerCheerEffect({
        type: "activity",
        title: "أحسنت يا بطل! 💪",
                subtitle:
          (s as any)?.frequency === "daily"
            ? `سجّلت ${s?.label ?? "النشاط اليومي"} ليوم ${v.week}`
            : `سجّلت ${s?.label ?? "النشاط الأسبوعي"} للأسبوع ${v.week}`,

        points: s?.points,
      });

      qc.invalidateQueries({ queryKey: ["logs"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
    },
    onError: (e) =>
      toast.error((e as Error).message.includes("duplicate") ? "سجّلت هذا النشاط بالفعل" : (e as Error).message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error, count } = await supabase.from("activity_logs").delete({ count: "exact" }).eq("id", id);
      if (error) throw error;
      if (!count) throw new Error("لا يمكن إلغاء هذا التسجيل الآن");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["logs"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  const isPast = ym.y < now.getFullYear() || (ym.y === now.getFullYear() && ym.m < now.getMonth() + 1);
  const curPeriod = currentPeriod(now);
  const isCurMonth = curPeriod.y === ym.y && curPeriod.m === ym.m && !isPast;
  const periods = monthPeriods(ym.y, ym.m);

  const shift = (d: number) => {
    let m = ym.m + d;
    let y = ym.y;
    if (m < 1) {
      m = 12;
      y--;
    }
    if (m > 12) {
      m = 1;
      y++;
    }
    setYm({ y, m });
  };

   const daysCount = new Date(ym.y, ym.m, 0).getDate();
  const total = (settings ?? []).reduce(
    (sum, s) => sum + ((s as any).frequency === "daily" ? daysCount : Math.max(4, periods.length)),
    0,
  );

  const done = (logs ?? []).filter((l) => l.status === "approved").length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const books = bv.t === "OT" ? OT_BOOKS : NT_BOOK_NAMES;

  const saveVerse = () => {
    if (!bv.ch) return toast.error("حدد الأصحاح");
    const ref = `${bv.book} ${bv.ch}${bv.vs ? `: ${bv.vs}` : ""}`;
    add.mutate({
      activity: "bible",
      week: verseFor!.week,
      verse: bv.text.trim() ? `${bv.text.trim()} (${ref})` : ref,
    });
    setVerseFor(null);
  };

  const sel = "w-full rounded-xl border-2 border-border bg-background px-3 py-2";
  const selectedSetting = settings?.find((s) => s.key === activeActivity);
  const isDaily = (selectedSetting as any)?.frequency === "daily";
  const daysInMonth = new Date(ym.y, ym.m, 0).getDate();
  const todayDay =
    ym.y === now.getFullYear() && ym.m === now.getMonth() + 1 ? now.getDate() : -1;

  return (
    <section dir="rtl">
      {burst !== null && <Burst pts={burst} />}
      <div className="mb-4 flex items-center justify-between">
        <button type="button" onClick={() => shift(-1)} className="rounded-xl bg-muted px-4 py-2 font-bold hover:bg-accent">
          →
        </button>
        <h2 className="text-xl font-extrabold sm:text-2xl">
          {MONTHS[ym.m - 1]} {ym.y}
        </h2>
        <button type="button" onClick={() => shift(1)} className="rounded-xl bg-muted px-4 py-2 font-bold hover:bg-accent">
          ←
        </button>
      </div>

      <div className="mb-5 rounded-3xl border-2 border-border bg-card p-4">
        <div className="mb-2 flex justify-between text-sm font-bold">
          <span>إنجاز الشهر</span>
          <span>
            {done}/{total} · {pct}%
          </span>
        </div>
        <Progress value={pct} className="h-3 transition-all" />
        <p className="mt-2 text-center font-extrabold text-primary">
          {cheer || (pct >= 100 ? "أكملت كل الأنشطة! 👑" : "كل نشاط يقرّبك من الهدية الجاية 🎁")}
        </p>
      </div>

      <p className="mt-3 text-center text-xs text-muted-foreground">
        🔒 استخدم الشريط الجانبي لفتح الأنشطة وتسجيل الأسبوع الحالي.
      </p>
            {settings && settings.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {settings.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setActiveActivity(s.key)}
                           className="flex min-h-[48px] items-center justify-between gap-2 rounded-2xl border border-border bg-card px-3 py-2.5 text-right text-sm font-extrabold transition hover:bg-muted"
            >
              <span className="whitespace-normal break-words leading-snug">
                {s.emoji} {s.label}
              </span>

              <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">
                +{s.points}
              </span>
            </button>
          ))}
        </div>
      )}

      <Verses logs={logs ?? []} />

      <Dialog open={!!activeActivity} onOpenChange={(open) => !open && setActiveActivity(null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-xl font-black">
              {selectedSetting?.emoji} {selectedSetting?.label}
            </DialogTitle>
          </DialogHeader>
          <div className="mt-3">
            {selectedSetting && (
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-2xl bg-muted p-3">
                  <span className="text-sm font-extrabold">{selectedSetting.label}</span>
                  <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                    +{selectedSetting.points} نقطة
                  </span>
                </div>
                                <div className={isDaily ? "grid grid-cols-5 gap-1.5 sm:grid-cols-7" : "grid grid-cols-4 gap-2"}>
                  {(isDaily
                    ? Array.from({ length: daysInMonth }, (_, i) => ({
                        w: i + 1,
                        label: `يوم ${i + 1}`,
                        current: !isPast && i + 1 === todayDay,
                      }))
                    : periods.map(({ w }) => ({
                        w,
                        label: `أسبوع ${w}`,
                        current: isCurMonth && curPeriod.w === w,
                      }))
                  ).map(({ w, label, current }) => {
                    const log = logs?.find((l) => l.activity === selectedSetting.key && l.week === w);
                    const ok = log?.status === "approved";
                    return (
                      <button
                        key={w}
                        type="button"
                        disabled={!current}
                        onClick={() => {
                          if (log) {
                            if (confirm("إلغاء هذا التسجيل؟")) remove.mutate(log.id);
                            return;
                          }
                          if (selectedSetting.key === "bible") {
                            setBv({ t: "NT", book: NT_BOOK_NAMES[0], ch: "", vs: "", text: "" });
                            setVerseFor({ week: w });
                            return;
                          }
                          add.mutate({ activity: selectedSetting.key, week: w });
                        }}
                        className={`flex flex-col items-center justify-center rounded-xl border-2 p-2.5 font-bold transition-all ${
                          ok
                            ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : current
                              ? "border-primary bg-primary/5 text-primary hover:bg-primary/10"
                              : "border-border opacity-40"
                        }`}
                      >
                        <span className="text-[11px]">{label}</span>
                        <span className="mt-1 text-base">{ok ? "✅" : "⏳"}</span>
                      </button>
                    );
                  })}
                </div>

              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!verseFor} onOpenChange={(o) => !o && setVerseFor(null)}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>📖 قراءة وحفظ الكتاب المقدس</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            {[
              ["OT", "العهد القديم"],
              ["NT", "العهد الجديد"],
            ].map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => setBv({ ...bv, t: k, book: (k === "OT" ? OT_BOOKS : NT_BOOK_NAMES)[0] })}
                className={`rounded-xl py-2 font-bold ${
                  bv.t === k ? "bg-primary text-primary-foreground" : "bg-muted"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <label className="text-sm font-bold">
            السفر
            <select className={sel} value={bv.book} onChange={(e) => setBv({ ...bv, book: e.target.value })}>
              {books.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-sm font-bold">
              الأصحاح
              <input
                type="number"
                min={1}
                max={150}
                className={sel}
                value={bv.ch}
                onChange={(e) => setBv({ ...bv, ch: e.target.value })}
              />
            </label>
            <label className="text-sm font-bold">
              الآيات
              <input
                className={sel}
                placeholder="مثال: 16 أو 1-5"
                value={bv.vs}
                onChange={(e) => setBv({ ...bv, vs: e.target.value })}
              />
            </label>
          </div>
          <Textarea
            rows={3}
            value={bv.text}
            maxLength={500}
            onChange={(e) => setBv({ ...bv, text: e.target.value })}
            placeholder="نص الآية المحفوظة (اختياري)"
          />
          <button
            type="button"
            className="pop rounded-2xl bg-primary py-3 font-extrabold text-primary-foreground"
            onClick={saveVerse}
          >
            حفظ
          </button>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function Verses({ logs }: { logs: { id: string; verse: string | null; week: number }[] }) {
  const vs = logs.filter((l) => l.verse);
  if (!vs.length) return null;
  return (
    <div className="mt-6 grid gap-3 md:grid-cols-2">
      {vs.map((l) => (
        <blockquote key={l.id} className="rounded-2xl border-r-4 border-primary bg-card p-4">
          <div className="text-xs text-muted-foreground">آية الأسبوع {l.week}</div>
          <p className="mt-1 text-lg leading-relaxed">«{l.verse}»</p>
        </blockquote>
      ))}
    </div>
  );
}
// نافذة «مجموع النقاط»: كل شهور السنة وقدام كل شهر نقاطه
function MyPointsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data: me } = useMe();
  const uid = me?.user?.id;
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const { data, isLoading } = useQuery({
    queryKey: ["member-points-history", uid],
    enabled: open && !!uid,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("member_points_history", { _uid: uid });
      if (error) throw error;
      return data;
    },
  });
  const months = (data?.months ?? []).filter((x) => x.y === year);
  const yearTotal = months.reduce((s, x) => s + (x.points ?? 0), 0);
  const nowMonth = new Date().getMonth() + 1;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] w-[94vw] max-w-lg overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-black">⭐ مجموع النقاط</DialogTitle>
        </DialogHeader>
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => setYear((y) => y - 1)} className="rounded-xl bg-muted px-3 py-1.5 font-bold">‹</button>
          <span className="font-extrabold">{year}</span>
          <button type="button" onClick={() => setYear((y) => y + 1)} disabled={year >= thisYear} className="rounded-xl bg-muted px-3 py-1.5 font-bold disabled:opacity-40">›</button>
        </div>
        {isLoading ? (
          <p className="text-center text-muted-foreground">جاري التحميل...</p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {MONTHS.map((name, i) => {
              const pts = months.find((x) => x.m === i + 1)?.points ?? 0;
              const isNow = year === thisYear && i + 1 === nowMonth;
              return (
                <div key={name} className={`rounded-2xl border-2 p-2 text-center ${isNow ? "border-primary bg-primary/10" : "border-border bg-muted/40"}`}>
                  <div className="text-xs font-extrabold">{name}</div>
                  <div className={`text-lg font-black ${pts > 0 ? "text-primary" : "text-muted-foreground"}`}>{pts}</div>
                  <div className="text-[10px] text-muted-foreground">نقطة</div>
                </div>
              );
            })}
          </div>
        )}
        <div className="rounded-2xl bg-muted p-2 text-center">
          <div className="text-xs text-muted-foreground">مجموع نقاط {year}</div>
          <b className="text-xl text-primary">{yearTotal}</b>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// نافذة «رصيد الهدايا»: الحسبة والهدايا اللي اتبدلت وعدد مرات كل هدية
function MyBalanceDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data: me } = useMe();
  const uid = me?.user?.id;
  const { data: stats } = useStats();
  const { data, isLoading } = useQuery({
    queryKey: ["member-points-history", uid],
    enabled: open && !!uid,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("member_points_history", { _uid: uid });
      if (error) throw error;
      return data;
    },
  });
  const gifts = data?.gifts ?? [];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] w-[94vw] max-w-lg overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-black">🎁 رصيد الهدايا</DialogTitle>
        </DialogHeader>
        <div className="space-y-1.5 rounded-2xl bg-muted p-3 text-sm">
          <div className="flex justify-between"><span>⭐ كل النقاط اللي كسبتها</span><b>{(stats?.points ?? 0) + (stats?.deductions ?? 0) + (stats?.spent ?? 0)}</b></div>
          <div className="flex justify-between"><span>➖ خصومات</span><b className="text-destructive">- {stats?.deductions ?? 0}</b></div>
          <div className="flex justify-between"><span>🎁 اتصرف على هدايا</span><b className="text-destructive">- {stats?.spent ?? 0}</b></div>
          <div className="flex justify-between border-t border-border pt-1.5 text-base"><span className="font-extrabold">الرصيد المتاح</span><b className="text-primary">{stats?.balance ?? 0}</b></div>
        </div>
        <h4 className="font-extrabold">الهدايا اللي استبدلتها</h4>
        {isLoading && <p className="text-center text-muted-foreground">جاري التحميل...</p>}
        {!isLoading && !gifts.length && <p className="text-sm text-muted-foreground">لسه ماستبدلتش هدايا.</p>}
        <ul className="space-y-1.5">
          {gifts.map((g, i) => (
            <li key={i} className="flex items-center gap-2 rounded-xl bg-card p-2 ring-1 ring-border">
              {g.emoji?.startsWith("http") || g.emoji?.startsWith("data:") ? <img src={g.emoji} alt="" className="h-8 w-8 shrink-0 rounded object-cover" /> : <span className="shrink-0 text-xl">{g.emoji || "🎁"}</span>}
              <span className="min-w-0 flex-1 break-words text-sm font-bold">{g.name ?? "هدية محذوفة"}</span>
              <span className="shrink-0 whitespace-nowrap text-xs">🔁 {g.times} {g.times === 1 ? "مرة" : "مرات"} · {g.points} نقطة</span>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}


function Badges() {
  const { data: stats } = useStats();
  const { data: badges } = useQuery({
    queryKey: ["badges"],
    queryFn: async () => (await supabase.from("badges").select("*").order("threshold")).data ?? [],
  });
  const pts = stats?.points ?? 0;

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {badges?.map((b) => {
        const got = pts >= b.threshold;
        return (
          <div
            key={b.id}
            className={`rounded-3xl border-2 p-5 text-center transition ${
              got ? "pop border-primary bg-card" : "border-border bg-muted/40 opacity-60 grayscale"
            }`}
          >
            <div className={`text-6xl ${got ? "animate-bounce" : ""}`} style={{ animationIterationCount: 2 }}>
              {b.emoji}
            </div>
            <div className="mt-2 font-display text-lg font-extrabold">{b.name}</div>
            <div className="text-xs text-muted-foreground">{b.description}</div>
            <div className="mt-2 text-xs font-bold">{got ? "✓ حصلت عليه" : `${b.threshold} نقطة`}</div>
          </div>
        );
      })}
    </div>
  );
}

function Shop() {
  const qc = useQueryClient();
  const { data: stats } = useStats();
  const { data: gifts } = useQuery({
    queryKey: ["gifts"],
        queryFn: async () => (await supabase.from("gifts").select("*").eq("active", true).eq("audience", "member").order("cost")).data ?? [],
  });
  const { data: mine } = useQuery({
    queryKey: ["myRedemptions"],
    queryFn: async () =>
      (await supabase.from("redemptions").select("*, gifts(name, emoji)").order("created_at", { ascending: false }))
        .data ?? [],
  });
  const redeem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("redeem_gift", { _gift_id: id });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("تم إرسال طلبك للخادم 🎉");
      qc.invalidateQueries();
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const bal = stats?.balance ?? 0;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {gifts?.map((g) => {
          const can = bal >= g.cost && g.stock > 0;
          return (
            <div key={g.id} className="pop flex flex-col rounded-3xl border-2 border-border bg-card p-5 text-center">
                          {g.image_url
                ? <img src={g.image_url} alt={g.name} className="mx-auto h-28 w-28 rounded-2xl object-cover" />
                : <div className="text-6xl">{g.emoji}</div>}
              <div className="mt-2 font-display text-lg font-extrabold">{g.name}</div>
              <div className="flex-1 text-xs text-muted-foreground">{g.description}</div>
              <div className="mt-3 font-display text-2xl font-extrabold text-primary">{g.cost} ⭐</div>
              <div className="text-xs text-muted-foreground">متبقي {g.stock}</div>
              <button
                type="button"
                disabled={!can || redeem.isPending}
                onClick={() => confirm(`استبدال ${g.cost} نقطة بـ ${g.name}؟`) && redeem.mutate(g.id)}
                className="mt-3 rounded-2xl bg-secondary py-2 font-bold text-secondary-foreground disabled:bg-muted disabled:text-muted-foreground"
              >
                {g.stock <= 0 ? "نفدت" : can ? "استبدل" : `ينقصك ${g.cost - bal}`}
              </button>
            </div>
          );
        })}
      </div>
      <div>
        <h3 className="mb-3 text-xl font-extrabold">طلباتي</h3>
        {!mine?.length && <p className="text-muted-foreground">لا توجد طلبات بعد.</p>}
        <div className="space-y-2">
          {mine?.map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded-2xl bg-card p-3">
              <div>
                <span className="text-2xl">{r.gifts?.emoji}</span> <b>{r.gifts?.name}</b>{" "}
                <span className="text-sm text-muted-foreground">· {r.cost} نقطة</span>
                {r.admin_note && <div className="text-xs text-muted-foreground">{r.admin_note}</div>}
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${REDEEM_STATUS[r.status]?.cls}`}>
                {REDEEM_STATUS[r.status]?.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
// تفاصيل البطل لما تدوس على اسمه في لوحة الشرف
function MemberPointsDialog({ member, onClose }: { member: any; onClose: () => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ["member-points-history", member?.id],
    enabled: !!member?.id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("member_points_history", { _uid: member.id });
      if (error) throw error;
      return data;
    },
  });
  const months = data?.months ?? [];
  const gifts = data?.gifts ?? [];
  const earned = months.reduce((s, x) => s + (x.points ?? 0), 0);
  return (
    <Dialog open={!!member} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
                   <DialogTitle className="text-center text-xl"><PersonPic id={member?.id} avatar={member?.avatar} size="h-10 w-10" className="text-2xl" /> {member?.full_name}</DialogTitle>
        </DialogHeader>
        {isLoading && <p className="text-center text-muted-foreground">جاري التحميل...</p>}
        {data && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-2xl bg-muted p-3">
                <div className="text-xs text-muted-foreground">مجموع النقاط المكتسبة</div>
                <b className="text-2xl text-primary">{earned}</b>
              </div>
              <div className="rounded-2xl bg-muted p-3">
                <div className="text-xs text-muted-foreground">الرصيد الحالي</div>
                <b className="text-2xl">{data.balance}</b>
              </div>
            </div>
            <div>
              <h4 className="mb-2 font-extrabold">📅 النقاط حسب الشهر</h4>
              {!months.length && <p className="text-sm text-muted-foreground">لا توجد نقاط بعد.</p>}
              <ul className="space-y-1.5">
                {months.map((x) => (
                  <li key={`${x.y}-${x.m}`} className="flex items-center justify-between rounded-xl bg-card p-2 ring-1 ring-border">
                    <span className="font-bold">{MONTHS[x.m - 1]} {x.y}</span>
                    <b className="text-primary">{x.points} نقطة</b>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-2 font-extrabold">🎁 الهدايا اللي استبدلها</h4>
              {!gifts.length && <p className="text-sm text-muted-foreground">لم يستبدل هدايا بعد.</p>}
              <ul className="space-y-1.5">
                {gifts.map((g, i) => (
                  <li key={i} className="flex items-center gap-2 rounded-xl bg-card p-2 ring-1 ring-border">
                    {g.emoji?.startsWith("http") || g.emoji?.startsWith("data:") ? <img src={g.emoji} alt="" className="h-8 w-8 shrink-0 rounded object-cover" /> : <span className="shrink-0 text-xl">{g.emoji || "🎁"}</span>}
                    <span className="min-w-0 flex-1 break-words text-sm font-bold">{g.name ?? "هدية محذوفة"}</span>
                    <span className="shrink-0 whitespace-nowrap text-xs">🔁 {g.times} {g.times === 1 ? "مرة" : "مرات"} · {g.points} نقطة</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Board({ myId }: { myId: string }) {
  const [mode, setMode] = useState<"week" | "last" | "all">("week");
  const { data } = useQuery({
    queryKey: ["leaderboard", mode],
    queryFn: async () => {
      if (mode === "all")
        return ((await supabase.rpc("leaderboard")).data ?? []).map((r, _i, a) => ({
          ...r,
          rank: a.findIndex((x) => x.points === r.points) + 1,
        }));
      return (await supabase.rpc("weekly_leaderboard", { _offset: mode === "week" ? 0 : 1 })).data ?? [];
    },
  });
  const medals = ["🥇", "🥈", "🥉"];
    const [picked, setPicked] = useState<any>(null);
  const top = data?.slice(0, 5) ?? [];

  return (
    <div>
            <MemberPointsDialog member={picked} onClose={() => setPicked(null)} />
      <h2 className="mb-3 text-center text-2xl font-extrabold">أوائل كل مرحلة</h2>
      <YearBoards myId={myId} />
      <h2 className="mb-3 text-center text-2xl font-extrabold">لوحة الشرف المجمعة</h2>
      <div className="mb-4 flex justify-center gap-2">
        {(
          [
            ["week", "أوائل هذا الأسبوع"],
            ["last", "الأسبوع الماضي"],
            ["all", "الترتيب العام"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => setMode(k)}
            className={`rounded-xl px-3 py-1.5 text-sm font-bold ${
              mode === k ? "bg-secondary text-secondary-foreground" : "bg-muted"
            }`}
          >
            {l}
          </button>
        ))}
      </div>
      {mode !== "all" && (
        <p className="mb-4 text-center text-xs text-muted-foreground">
          الأسبوع من الأحد إلى السبت ويبدأ الترتيب من جديد كل أحد. المتساوون في النقاط يأخذون نفس المركز.
        </p>
      )}
      {!data?.length && <p className="text-center text-muted-foreground">لا توجد إنجازات بعد — كن الأول! 🚀</p>}
      <div className="mb-6 grid grid-cols-5 items-end gap-2 overflow-x-auto rounded-2xl bg-card p-3">
        {top.map((r, i) => (
                   <div key={r.id} onClick={() => setPicked(r)} style={{ cursor: "pointer" }} className="min-w-16 text-center">
                        <div className="flex justify-center"><PersonPic id={r.id} avatar={r.avatar} size="h-12 w-12 md:h-16 md:w-16" className="text-3xl md:text-5xl" /></div>
            <div className="name-shimmer truncate text-xs font-bold md:text-sm">{r.full_name}</div>
            <div
              className={`pop mt-2 grid min-w-16 place-items-center rounded-t-lg md:rounded-t-2xl ${
                i === 0
                  ? "h-32 bg-primary text-primary-foreground"
                  : i === 1
                    ? "h-24 bg-sky text-primary-foreground"
                    : i === 2
                      ? "h-20 bg-secondary text-secondary-foreground"
                      : i === 3
                        ? "h-16 bg-accent text-accent-foreground"
                        : "h-12 bg-muted"
              }`}
            >
              <div className="text-3xl">{medals[top[i].rank - 1] ?? top[i].rank}</div>
              <div className="font-extrabold">{top[i].points}</div>
            </div>
          </div>
        ))}
      </div>
      <ol className="space-y-2">
        {data?.map((r) => (
                   <li onClick={() => setPicked(r)} style={{ cursor: "pointer" }}
            key={r.id}
            className={`flex items-center gap-3 rounded-2xl p-3 ${
              r.id === myId ? "bg-primary/20 ring-2 ring-primary" : "bg-card"
            }`}
          >
            <span className="w-8 text-center font-display text-xl font-extrabold">{medals[r.rank - 1] ?? r.rank}</span>
                      <PersonPic id={r.id} avatar={r.avatar} size="h-9 w-9" className="text-2xl" />
            <span className="name-shimmer flex-1 font-bold">{r.full_name}</span>
            <span className="font-display text-xl font-extrabold text-primary">{r.points}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function ContactDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const p = me?.profile;
  const [f, setF] = useState({ full_name: "", academic_year: "", birth_date: "", phone: "", address: "", confession_father: "" });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!open || !p || loaded) return;
    setLoaded(true);
    supabase.rpc("my_contact").then(({ data }) => {
      const c = data?.[0];
      setF({
        full_name: p.full_name ?? "",
        academic_year: p.academic_year ?? "",
        birth_date: c?.birth_date ?? "",
        phone: c?.phone ?? "",
        address: c?.address ?? "",
        confession_father: c?.confession_father ?? "",

      });
    });
  }, [open, p, loaded]);

  async function save() {
    const bad = validateContact(f) || (!f.full_name.trim() ? "الاسم مطلوب" : null);
    if (bad) return toast.error(bad);
    const { error } = await supabase.rpc("update_my_contact", {
      _name: f.full_name,
      _academic_year: f.academic_year,
      _birth_date: (f.birth_date || null) as string,
      _phone: f.phone,
      _address: f.address,
      _confession_father: f.confession_father,

    });
    if (error) return toast.error(error.message);
    toast.success("تم حفظ بياناتك");
    qc.invalidateQueries({ queryKey: ["me"] });
    onOpenChange(false);
    setLoaded(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) setLoaded(false);
      }}
    >
      <DialogContent dir="rtl">
        <DialogHeader>
          <DialogTitle>بيانات التواصل</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground">🔒 لا يرى هذه البيانات إلا أنت والخدام المشرفون.</p>
        <div className="space-y-3">
          <div>
            <Label>الاسم</Label>
            <Input value={f.full_name} maxLength={80} onChange={(e) => setF({ ...f, full_name: e.target.value })} />
          </div>
          <div>
            <Label>العام الدراسي</Label>
            <select
              value={f.academic_year}
              onChange={(e) => setF({ ...f, academic_year: e.target.value })}
              className="h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm"
            >
              <option value="" className="bg-card">
                اختر
              </option>
              {ACADEMIC_YEARS.map((y) => (
                <option key={y} className="bg-card">
                  {y}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>تاريخ الميلاد</Label>
              <Input type="date" value={f.birth_date} onChange={(e) => setF({ ...f, birth_date: e.target.value })} />
            </div>
            <div>
              <Label>الموبايل</Label>
              <Input
                dir="ltr"
                maxLength={11}
                value={f.phone}
                onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "") })}
              />
            </div>
          </div>
          <div>
            <Label>العنوان</Label>
            <Input maxLength={200} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
          </div>
          <div>
  <Label>أب الاعتراف 🙏</Label>
  <Input maxLength={100} placeholder="مثال: أبونا يوحنا" value={f.confession_father} onChange={(e) => setF({ ...f, confession_father: e.target.value })} />
</div>

        </div>
        <button type="button" onClick={save} className="pop rounded-2xl bg-primary py-3 font-extrabold text-primary-foreground">
          حفظ
        </button>
      </DialogContent>
    </Dialog>
  );
}

function DeductionsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data } = useQuery({
    queryKey: ["deductions"],
    enabled: open,
    queryFn: async () => (await supabase.rpc("my_deductions")).data ?? [],
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl">
        <DialogHeader>
          <DialogTitle>➖ الخصومات والاستبدالات</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground">
          الخصومات تُطرح تلقائيًا من مجموع النقاط ورصيد الهدايا، واستبدال الهدايا يُطرح من الرصيد.
        </p>
        <div className="max-h-96 space-y-1 overflow-y-auto">
          {!data?.length && <p className="text-muted-foreground">لا توجد خصومات 🎉</p>}
          {data?.map((d, i) => (
            <div key={i} className="flex justify-between rounded-xl bg-muted p-2 text-sm">
              <span>
                <b>{d.reason}</b>
                <br />
                <span className="text-xs text-muted-foreground">{new Date(d.created_at).toLocaleDateString("ar-EG")}</span>
              </span>
              <b className="text-destructive">-{d.amount}</b>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

const YEAR_STYLE = ["from-primary/40", "from-sky/40", "from-accent/40"];
const BAR_STYLE = [
  "h-28 bg-primary text-primary-foreground",
  "h-24 bg-sky text-primary-foreground",
  "h-20 bg-secondary text-secondary-foreground",
  "h-16 bg-accent text-accent-foreground",
  "h-12 bg-muted",
];

function YearBoards({ myId }: { myId: string }) {
  const { data } = useQuery({
    queryKey: ["leaderboard-years"],
    queryFn: async () => (await supabase.rpc("leaderboard_years")).data ?? [],
  });
  const medals = ["🥇", "🥈", "🥉"];
  const [picked, setPicked] = useState<any>(null);
  return (
    <div className="mb-6 grid gap-4 md:grid-cols-3">
            <MemberPointsDialog member={picked} onClose={() => setPicked(null)} />
      {ACADEMIC_YEARS.map((y, yi) => {
        const rows = (data ?? []).filter((r) => r.academic_year === y).slice(0, 10);
        return (
          <section
            key={y}
            className={`pop float-in overflow-hidden rounded-3xl border-2 border-border bg-gradient-to-b ${YEAR_STYLE[yi]} to-card p-4`}
            style={{ animationDelay: `${yi * 0.1}s` }}
          >
            <h3 className="mb-3 text-center text-xl font-extrabold">🏆 {y}</h3>
            {!rows.length && <p className="text-center text-sm text-muted-foreground">لا يوجد أبطال بعد</p>}
            <div className="mb-3 grid h-40 grid-cols-5 items-end gap-1 rounded-xl bg-card/60 p-2">
              {rows.slice(0, 5).map((r, i) => (
                                <div key={r.id} onClick={() => setPicked(r)} style={{ cursor: "pointer" }} className="min-w-0 text-center">
                  <div className="name-shimmer truncate text-[10px] font-bold">{r.full_name}</div>
                  <div className={`mt-1 grid place-items-center rounded-t-md text-xs font-extrabold ${BAR_STYLE[i]}`}>
                    {i + 1}
                    <br />
                    {r.points}
                  </div>
                </div>
              ))}
            </div>
            <ol className="space-y-1.5">
              {rows.map((r, i) => (
                               <li onClick={() => setPicked(r)} style={{ cursor: "pointer" }}
                  key={r.id}
                  className={`flex items-center gap-2 rounded-xl p-2 ${
                    r.id === myId ? "bg-primary/30 ring-2 ring-primary" : "bg-card/70"
                  }`}
                >
                  <span className="w-7 text-center font-extrabold">{medals[i] ?? i + 1}</span>
                  {r.photo_url ? (
                    <img src={r.photo_url} alt="" className="h-7 w-7 rounded-full object-cover" />
                  ) : (
                    <span className="text-xl">{r.avatar}</span>
                  )}
                  <span className="name-shimmer flex-1 truncate text-sm font-bold">{r.full_name}</span>
                  <b className="text-primary">{r.points}</b>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
