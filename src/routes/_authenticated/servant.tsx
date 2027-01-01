// @ts-nocheck
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { generateQuizDraft } from "@/lib/quiz-ai.functions";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppHeader } from "@/components/AppHeader";
import { MyMentees } from "@/components/MyMentees";
import { ServantSpiritualLife } from "@/components/ServantSpiritualLife";
import { ServantPointsSummary } from "@/components/ServantPointsSummary";
import { MonthlyProgram } from "@/components/MonthlyProgram";
import { MonthlyPointsBrowser } from "@/components/MonthlyPointsBrowser";
import { DirectMessages } from "@/components/DirectMessages";
import { ACADEMIC_YEARS, cairoDate, cairoWeek, fileToDataUrl, fridayOf, useMe } from "@/lib/app";
import { uploadServantMedia } from "@/lib/media";
import { buildWelcome } from "@/lib/dailyVerses";
import { MediaView } from "@/components/MediaPlayers";
import { ImageLightbox } from "@/components/ImageLightbox";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { buildWhatsAppUrl, WHATSAPP_TEMPLATES } from "@/lib/whatsapp";
import { ChurchFasts } from "@/components/ChurchFasts";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Birthdays, DailyReadings, PrepArchive, ReadingPlanner, VisitArchive, OT_BOOKS, NT_BOOKS, TodayReadingCard } from "@/components/StaffMemberExtras";
import { AnnouncementsBoard, NotificationsBell, Quizzes, openAnnouncement } from "@/components/MemberExtras";
import { ServantSuggestionsTab } from "@/components/ServantSuggestionsTab";
import { PrepMonths } from "@/components/PrepMonths";
import { ServantGiftShop } from "@/components/ServantGiftShop";
import { PersonPic } from "@/components/PersonPic";
import { StageAbsenceAlerts } from "@/components/AbsenceAlertButtons";
import { OccasionCard } from "@/components/ChurchOccasions";
import { BioSetupCard } from "@/components/BioSetupCard";
import { KiahkBanner } from "@/components/KiahkTasbeha";

import {
  savePendingAttendanceLocally,
  getPendingAttendanceList,
  removePendingAttendanceLocally,
  cacheProfilesLocally,
  getCachedProfilesLocally,
  syncPendingAttendanceToServer,
} from "@/lib/offline-attendance";

export const Route = createFileRoute("/_authenticated/servant")({
  head: () => ({
    meta: [
      { title: "مرحلة الخدام | أبطال الملاك" },
      { name: "description", content: "تحضير الخادم الأسبوعي، الحضور والغياب الأسبوعي، وافتقاد المخدومين." },
    ],
  }),
  component: ServantPage,
});

const card = "pop float-in rounded-3xl border-2 border-border bg-card p-5";

// تعريف التبويبات مع ألوان مميزة لكل تبويب
const SERVANT_TABS = [
  {
    key: "prep",
    icon: "📘",
    label: "تحضير الخادم",
  colorClass: "border-sky-400 bg-sky-50/90 text-sky-950 hover:bg-sky-100",

    activeClass: "border-sky-600 bg-sky-600 text-white shadow-md",
  },
  {
    key: "attendance",
    icon: "📋",
    label: "الحضور والغياب",
    colorClass: "border-emerald-400 bg-emerald-50/90 text-emerald-950 hover:bg-emerald-100",

    activeClass: "border-emerald-600 bg-emerald-600 text-white shadow-md",
  },
  {
    key: "member_sugg",
    icon: "🧒",
    label: "اقتراحات المخدومين",
    colorClass: "border-yellow-400 bg-yellow-50/90 text-yellow-950 hover:bg-yellow-100",
    activeClass: "border-yellow-600 bg-yellow-600 text-white shadow-md",
  },
  {
    key: "suggest",
    icon: "💡",
    label: "اقتراحات الخدام",
    colorClass: "border-amber-400 bg-amber-50/90 text-amber-950 hover:bg-amber-100",

    activeClass: "border-amber-600 bg-amber-600 text-white shadow-md",
  },
  {
    key: "fasts",
    icon: "🐟",
    label: "أصوام الكنيسة",
    colorClass: "border-indigo-400 bg-indigo-50/90 text-indigo-950 hover:bg-indigo-100",

    activeClass: "border-indigo-600 bg-indigo-600 text-white shadow-md",
  },
  {
    key: "ai_quiz",
    icon: "🤖",
    label: "توليد مسابقات",
    colorClass: "border-purple-400 bg-purple-50/90 text-purple-950 hover:bg-purple-100",

    activeClass: "border-purple-600 bg-purple-600 text-white shadow-md",
  },
  {
    key: "servant_quiz",
    icon: "🧠",
    label: "مسابقة الخدام",
    colorClass: "border-indigo-400 bg-indigo-50/90 text-indigo-950 hover:bg-indigo-100",
    activeClass: "border-indigo-600 bg-indigo-600 text-white shadow-md",
  },
  {
    key: "servant_shop",
    icon: "🎁",
    label: "متجر هدايا الخدام",
    colorClass: "border-pink-400 bg-pink-50/90 text-pink-950 hover:bg-pink-100",
    activeClass: "border-pink-600 bg-pink-600 text-white shadow-md",
  },
  {
    key: "preparch",
    icon: "📚",
    label: "أرشيف التحضير",
    colorClass: "border-teal-400 bg-teal-50/90 text-teal-950 hover:bg-teal-100",

    activeClass: "border-teal-600 bg-teal-600 text-white shadow-md",
  },
  {
    key: "monthly",
    icon: "🗓️",
    label: "برنامج الشهر",
    colorClass: "border-orange-400 bg-orange-50/90 text-orange-950 hover:bg-orange-100",

    activeClass: "border-orange-600 bg-orange-600 text-white shadow-md",
  },
  {
    key: "mentees",
    icon: "👥",
    label: "مخدوميني",
   colorClass: "border-blue-400 bg-blue-50/90 text-blue-950 hover:bg-blue-100",

    activeClass: "border-blue-600 bg-blue-600 text-white shadow-md",
  },
  {
    key: "spiritual",
    icon: "🙏",
    label: "حياتي الروحية",
    colorClass: "border-rose-400 bg-rose-50/90 text-rose-950 hover:bg-rose-100",

    activeClass: "border-rose-600 bg-rose-600 text-white shadow-md",
  },
  {
    key: "visitarch",
    icon: "🗂️",
    label: "أرشيف الافتقاد",
    colorClass: "border-cyan-400 bg-cyan-50/90 text-cyan-950 hover:bg-cyan-100",

    activeClass: "border-cyan-600 bg-cyan-600 text-white shadow-md",
  },
  {
    key: "read",
    icon: "📖",
    label: "قراءات يومية",
   colorClass: "border-lime-400 bg-lime-50/90 text-lime-950 hover:bg-lime-100",

    activeClass: "border-lime-600 bg-lime-600 text-white shadow-md",
  },
  {
    key: "bday",
    icon: "🎂",
    label: "أعياد الميلاد",
    colorClass: "border-pink-400 bg-pink-50/90 text-pink-950 hover:bg-pink-100",
    activeClass: "border-pink-600 bg-pink-600 text-white shadow-md",
  },
    {
    key: "kids_points",
    icon: "📊",
    label: "ملخص نقاط المخدومين",
    colorClass: "border-amber-400 bg-amber-50/90 text-amber-950 hover:bg-amber-100",
    activeClass: "border-amber-600 bg-amber-600 text-white shadow-md",
  },
  {
    key: "servants_points",
    icon: "🏆",
    label: "ملخص نقاط الخدام",
    colorClass: "border-fuchsia-400 bg-fuchsia-50/90 text-fuchsia-950 hover:bg-fuchsia-100",
    activeClass: "border-fuchsia-600 bg-fuchsia-600 text-white shadow-md",
  },
  {
    key: "my_messages",
    icon: "✉️",
    label: "صفحتي ورسائلي",
    colorClass: "border-rose-400 bg-rose-50/90 text-rose-950 hover:bg-rose-100",
    activeClass: "border-rose-600 bg-rose-600 text-white shadow-md",
  },
] as const;

export interface AbsentPerson {
  id: string;
  name: string;
  stage?: string;
  absent_count: number;
  phone?: string;
  absence_dates?: string[];
}

function formatWhatsAppLink(phone?: string | null) {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  const intl = digits.startsWith("0") ? "2" + digits : digits.startsWith("2") ? digits : "20" + digits;
  return `https://wa.me/${intl}`;
}

function ServantPage() {
  const { data: me, isLoading } = useMe();
  const [activeTab, setActiveTab] = useState<string | null>(null);

  // حالة كتم/تشغيل الصوت الترحيبي (محفوظة في localStorage)
  const [voiceMuted, setVoiceMuted] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("servant_welcome_voice_muted") === "true";
  });
  const [isSpeaking, setIsSpeaking] = useState(false);
  const welcomedSessionRef = useRef(false);

   const qc = useQueryClient();

  // كل إشعار له مفتاح. المفاتيح اللي اتشافت بتتحفظ، والرقم بيعد الجديد بس
  const [seenKeys, setSeenKeys] = useState<Record<string, string[]>>(() => {
    if (typeof window === "undefined") return {};
    try {
      return JSON.parse(localStorage.getItem("servant_tabs_seen_keys") || "{}");
    } catch {
      return {};
    }
  });

  const weekStart = useMemo(() => fridayOf(cairoDate(new Date())), []);

  // جلب بيانات حية لحساب الإشعارات الجديدة فوق التبويبات
  const { data: tabAlertsData } = useQuery({
    queryKey: ["servant-tab-badges", me?.user?.id, weekStart],
    enabled: Boolean(me?.user?.id),
    refetchInterval: 60_000,
    queryFn: async () => {
      const uid = me!.user.id;
      const today = cairoDate(new Date());
      const monthDay = today.slice(5); // MM-DD

      const [weekPrepsRes, myQuizzesRes, birthdaysRes, suggRes, msgRes] = await Promise.all([
        supabase.rpc("servant_week_preps", { _week: weekStart }),
        supabase
          .from("quizzes")
          .select("id, status, updated_at")
          .eq("created_by", uid)
          .in("status", ["published", "rejected"]),
        supabase.from("profiles").select("id, birth_date").not("birth_date", "is", null),
        supabase.from("suggestions").select("id, created_at, origin").order("created_at", { ascending: false }).limit(50),
        supabase.from("member_notifications").select("id").eq("kind", "message").eq("read", false),
      ]);

      const othersPreps = (weekPrepsRes.data ?? []).filter((x: any) => x.user_id !== uid);
      const allSugg = suggRes.data ?? [];
      return {
        prep: othersPreps.map((x: any) => `${x.user_id}:${x.updated_at}`),
        ai_quiz: (myQuizzesRes.data ?? []).map((q: any) => `${q.id}:${q.status}`),
        bday: (birthdaysRes.data ?? [])
          .filter((b: any) => typeof b.birth_date === "string" && b.birth_date.slice(5, 10) === monthDay)
          .map((b: any) => `${today}:${b.id}`),
        suggest: allSugg.filter((s: any) => s.origin === "servant").map((s: any) => s.id),
        member_sugg: allSugg.filter((s: any) => s.origin === "member").map((s: any) => s.id),
        my_messages: (msgRes.data ?? []).map((n: any) => n.id),
      } as Record<string, string[]>;
    },
  });

  // أول مرة بعد التحديث: اعتبر كل القديم متشاف علشان الأرقام تبدأ من الجديد بس
  useEffect(() => {
    if (!tabAlertsData) return;
    if (localStorage.getItem("servant_tabs_seen_keys")) return;
    const all: Record<string, string[]> = {};
    Object.keys(tabAlertsData).forEach((k) => {
      if (k !== "bday" && k !== "my_messages") all[k] = tabAlertsData[k];
    });
    setSeenKeys(all);
    try { localStorage.setItem("servant_tabs_seen_keys", JSON.stringify(all)); } catch {}
  }, [tabAlertsData]);

  // عدد الإشعارات الجديدة (اللي لسه ماتشافتش) لكل تبويب
  const unreadTabCounts = useMemo(() => {
    const result: Record<string, number> = {};
    if (!tabAlertsData) return result;
    Object.keys(tabAlertsData).forEach((tabKey) => {
      const seen = new Set(seenKeys[tabKey] ?? []);
      result[tabKey] = (tabAlertsData[tabKey] ?? []).filter((k) => !seen.has(k)).length;
    });
    return result;
  }, [tabAlertsData, seenKeys]);

  // فتح التبويب: الرقم يختفي، ولو تبويب الرسائل تتعلم مقروءة في الجرس كمان
  const handleOpenTab = useCallback(
    (tabKey: string) => {
      setActiveTab(tabKey);
      const keys = tabAlertsData?.[tabKey];
      if (keys?.length) {
        setSeenKeys((prev) => {
          const next = { ...prev, [tabKey]: [...new Set([...(prev[tabKey] ?? []), ...keys])].slice(-300) };
          try {
            localStorage.setItem("servant_tabs_seen_keys", JSON.stringify(next));
          } catch {}
          return next;
        });
      }
      if (tabKey === "my_messages") {
        supabase.from("member_notifications").update({ read: true }).eq("kind", "message").eq("read", false).then(() => {
          qc.invalidateQueries({ queryKey: ["myNotifs"] });
        });
      }
      if (tabKey === "servant_quiz") {
        supabase.from("member_notifications").update({ read: true }).eq("kind", "quiz").eq("read", false).then(() => {
          qc.invalidateQueries({ queryKey: ["myNotifs"] });
        });
      }
    },
    [tabAlertsData, qc]
  );

  // ربط كل نوع إشعار في الجرس بالتبويب بتاعه
  const KIND_TO_TAB: Record<string, string> = {
    prep: "prep",
    quiz_review: "ai_quiz",
    quiz: "servant_quiz",
    birthday: "bday",
    message: "my_messages",
    service_month: "monthly",
    absence: "attendance",
  };
  const goFromNotification = (n: any) => {
    let tab = KIND_TO_TAB[n.kind];
    if (n.kind === "suggestion") tab = "suggest";
    if (!tab) return false;
    handleOpenTab(tab);
    return true;
  };

  // دالة تشغيل الرسالة الصوتية الترحيبية حسب الوقت (صباحاً / مساءً)
  const speakWelcomeMessage = useCallback(
    (force = false) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
      if (voiceMuted && !force) return;

            const text = buildWelcome("servant", me?.profile?.full_name).speech; // صباح/مساء الخير + الاسم الأول + آية اليوم

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "ar-EG";
        utterance.rate = 0.96;
        utterance.pitch = 1.02;

        const voices = window.speechSynthesis.getVoices();
        const arVoice =
          voices.find((v) => v.lang.includes("ar-EG")) ||
          voices.find((v) => v.lang.startsWith("ar"));
        if (arVoice) utterance.voice = arVoice;

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    },
    [me?.profile?.full_name, voiceMuted]
  );

  // تشغيل الترحيب الصوتي عند دخول الخادم للصفحة
  useEffect(() => {
    if (isLoading || !me?.profile || welcomedSessionRef.current) return;
    const p = me.profile;
    const allowed = me.isAdmin || (p?.account_type === "servant" && p?.status === "approved");
    if (!allowed) return;

    welcomedSessionRef.current = true;
    if (voiceMuted) return;

    const timer = setTimeout(() => {
      speakWelcomeMessage(false);
    }, 450);

    // في حال منع المتصفح التشغيل التلقائي قبل أول نقرة، يعمل مع أول لمسة للشاشة
    const unlockOnFirstInteraction = () => {
      if (!voiceMuted && typeof window !== "undefined" && !window.speechSynthesis.speaking) {
        speakWelcomeMessage(false);
      }
      window.removeEventListener("pointerdown", unlockOnFirstInteraction);
    };
    window.addEventListener("pointerdown", unlockOnFirstInteraction, { once: true });

    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", unlockOnFirstInteraction);
    };
  }, [isLoading, me, voiceMuted, speakWelcomeMessage]);

  const toggleVoiceMute = () => {
    setVoiceMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("servant_welcome_voice_muted", String(next));
      } catch {}
      if (next && typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
      } else if (!next) {
        setTimeout(() => speakWelcomeMessage(true), 100);
      }
      return next;
    });
  };

  const currentTabMeta = useMemo(
    () => SERVANT_TABS.find((t) => t.key === activeTab) ?? null,
    [activeTab]
  );

  if (isLoading || !me) return <div className="p-10 text-center font-bold">جاري التحميل...</div>;

  const p = me.profile;
  const allowed = me.isAdmin || (p?.account_type === "servant" && p?.status === "approved");

  const renderTabContent = (tabKey: string) => {
    switch (tabKey) {
            case "prep":
        return (
          <div className="space-y-4">
            <PrepMonths userId={me.user.id} />
            <Prep userId={me.user.id} />
          </div>
        );
      case "attendance":
        return <DailyAttendanceSection />;
      case "fasts":
        return <ChurchFasts userId={me.user.id} />;
           case "member_sugg":
        return <ServantSuggestionsTab userId={me.user.id} audience="member" />;
      case "suggest":
        return <ServantSuggestionsTab userId={me.user.id} audience="servant" />;
      case "ai_quiz":
        return <AiQuizGeneratorSection />;

      case "servant_quiz":
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-extrabold">🧠 مسابقة الخدام</h2>
            <Quizzes audience="servant" />
          </div>
        );
      case "servant_shop":
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-extrabold">🎁 متجر هدايا الخدام</h2>
            <ServantGiftShop />
          </div>
        );
      case "read":
        return (
          <div className="space-y-6">
            <DailyReadings />
            <ReadingPlanner />
          </div>
        );
      case "mentees":
        return <MyMentees userId={me.user.id} isAdmin={me.isAdmin} />;
      case "spiritual":
        return <ServantSpiritualLife userId={me.user.id} />;
      case "preparch":
        return <PrepArchive userId={me.user.id} />;
      case "visitarch":
        return <VisitArchive />;
      case "monthly":
        return <MonthlyProgram userId={me.user.id} isAdmin={me.isAdmin} />;
      case "bday":
        return <Birthdays />;
              case "kids_points":
        return <MonthlyPointsBrowser accountType="member" />;
      case "servants_points":
        return <MonthlyPointsBrowser accountType="servant" />;
      case "my_messages":
        return <DirectMessages userId={me.user.id} title="صفحتي ورسائلي" />;
      default:
        return null;
    }
  };

  return (
    <div className="stage-servant pb-16">
      <AppHeader stage="servant" isAdmin={me.isAdmin} name={p?.full_name} avatar={p?.avatar} photo={p?.photo_url}>
              <NotificationsBell onOpen={openAnnouncement} onGo={goFromNotification} />
      </AppHeader>

      <main className="mx-auto max-w-5xl px-4">
        {!allowed ? (
          <div className={`${card} mx-auto mt-10 max-w-md text-center`}>
            <div className="text-6xl">{p?.status === "rejected" ? "🚫" : "⏳"}</div>
            <h1 className="mt-3 text-2xl font-extrabold">
              {p?.account_type !== "servant" ? "هذه الصفحة للخدام فقط" : p?.status === "rejected" ? "لم تتم الموافقة على الحساب" : "طلبك قيد المراجعة"}
            </h1>
            <p className="mt-2 text-muted-foreground">سيتم تفعيل حساب الخادم بعد موافقة المشرف.</p>
            {p?.account_type !== "servant" && <Link to="/home" className="mt-3 inline-block font-bold text-primary">رجوع</Link>}
          </div>
        ) : (
          <>
            {/* مربع ترحيب مدمج ومصغّر بالآية المطلوبة + زر السماعة للتحكم في الصوت */}
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-sky/30 bg-gradient-to-l from-sky/25 via-card to-card px-3.5 py-2.5 shadow-xs pop float-in">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold text-sky">
                             {(() => {
                const w = buildWelcome("servant", p?.full_name);
                return (
                  <div className="min-w-0">
                    <h1 className="text-lg font-extrabold leading-tight sm:text-xl">{w.greeting} يا {w.name} 👋</h1>
                    <p className="mt-0.5 text-xs font-extrabold leading-6 text-sky">✝️ «{w.verse.text}»</p>
                    <span className="rounded-md bg-sky/15 px-1.5 py-0.5 text-[10px] font-bold">{w.verse.ref}</span>
                  </div>
                );
              })()}
                {!voiceMuted && (
                  <button
                    type="button"
                    onClick={() => speakWelcomeMessage(true)}
                    title="إعادة تشغيل الترحيب الصوتي"
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-background/80 text-xs transition hover:bg-muted active:scale-95"
                  >
                    🔁
                  </button>
                )}
                <button
                  type="button"
                  onClick={toggleVoiceMute}
                  aria-label={voiceMuted ? "تشغيل الترحيب الصوتي" : "كتم الترحيب الصوتي"}
                  title={voiceMuted ? "تشغيل الترحيب الصوتي" : "كتم الترحيب الصوتي"}
                  className={`flex h-8 items-center gap-1 rounded-xl border px-2.5 text-xs font-extrabold transition active:scale-95 ${
                    voiceMuted
                      ? "border-border bg-muted text-muted-foreground"
                      : isSpeaking
                      ? "border-sky bg-sky text-primary-foreground animate-pulse"
                      : "border-sky/40 bg-sky/15 text-sky hover:bg-sky/25"
                  }`}
                >
                  <span className="text-sm">{voiceMuted ? "🔇" : "🔊"}</span>
                  <span className="hidden sm:inline">{voiceMuted ? "مكتوم" : "الصوت"}</span>
                </button>
              </div>
            </div>
            </div>

            <OccasionCard fullName={p?.full_name} className="mt-3" />
                        <KiahkBanner className="mt-3" />

            <BioSetupCard className="mt-3" />

            {/* أيقونات مجموع نقاط الخادم */}
            <ServantPointsSummary userId={me.user.id} />


            {/* شبكة التبويبات: 4 في السطر الواحد، أيقونات مصغرة، اسم كامل، لون مميز، وشارة إشعارات غير مقروءة */}
            <nav
              aria-label="أقسام الخادم"
              className="mt-3 rounded-2xl border-2 border-border bg-card/90 p-2 shadow-sm pop float-in"
            >
              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-4 md:grid-cols-6">
                {SERVANT_TABS.map((tab) => {
                  const isSelected = activeTab === tab.key;
                  const unreadCount = unreadTabCounts[tab.key] || 0;

                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => handleOpenTab(tab.key)}
                      className={`group relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border-2 px-1 py-2 min-h-[82px] shadow-sm
 text-center transition active:scale-95 ${
                        isSelected ? tab.activeClass : tab.colorClass
                      }`}
                    >
                      {/* رقم الإشعارات غير المفتوحة فوق التبويب — لا يختفي إلا بعد فتح التبويب */}
                      {unreadCount > 0 && (
                        <span
                          aria-label={`${unreadCount} إشعارات غير مقروءة`}
                          className="absolute -top-1.5 -left-1 z-10 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-black text-white shadow-sm ring-2 ring-card"
                        >
                          {unreadCount > 99 ? "+99" : unreadCount}
                        </span>
                      )}

                      <span className="text-lg leading-none transition-transform group-hover:scale-110 sm:text-xl">
                        {tab.icon}
                      </span>
                      <span className="w-full whitespace-normal break-words text-[10px] font-extrabold leading-tight sm:text-[11px]">
                        {tab.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </nav>

            {/* قراءة اليوم المقررة بعد الأيقونات مباشرة وقبل تبويب الإعلانات */}
            <div className="mt-3">
              <TodayReadingCard />
            </div>

            <div className="mt-3">
              <AnnouncementsBoard userId={me.user.id} />
            </div>

            {/* نظام الشاشة Dialog في كل تبويب مع زر رجوع للصفحة الرئيسية + علامة X */}
            <Dialog open={Boolean(activeTab)} onOpenChange={(open) => !open && setActiveTab(null)}>
              <DialogContent
                showCloseButton={false}
                className="flex h-[92dvh] w-[96vw] max-w-5xl flex-col gap-0 overflow-hidden rounded-3xl border-2 border-border bg-background p-0 shadow-2xl"
              >
                <DialogHeader className="sticky top-0 z-10 flex flex-row items-center justify-between gap-2 border-b-2 border-border bg-card px-4 py-3 text-right shadow-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="text-xl leading-none">{currentTabMeta?.icon || "📌"}</span>
                    <DialogTitle className="truncate text-base font-extrabold sm:text-lg">
                      {currentTabMeta?.label || "التبويب"}
                    </DialogTitle>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveTab(null)}
                      className="flex items-center gap-1 rounded-xl border border-border bg-muted px-2.5 py-1.5 text-xs font-extrabold text-foreground transition hover:bg-muted/80 active:scale-95"
                    >
                      <span>→</span>
                      <span>رجوع للرئيسية</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab(null)}
                      aria-label="إغلاق النافذة"
                      title="إغلاق"
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-destructive text-sm font-black text-destructive-foreground shadow-xs transition hover:opacity-90 active:scale-95"
                    >
                      ✕
                    </button>
                  </div>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto p-3.5 sm:p-5">
                  {activeTab && renderTabContent(activeTab)}
                </div>
              </DialogContent>
            </Dialog>
          </>
        )}
      </main>
    </div>
  );
}

function Prep({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [content, setContent] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [mr, setMr] = useState<MediaRecorder | null>(null);
  const [saving, setSaving] = useState(false);
  const [gallery, setGallery] = useState<string[] | null>(null);
  const [showOthers, setShowOthers] = useState(false);
  const loadedRef = useRef(false);
  const weekStart = fridayOf(cairoDate(new Date()));
  const [othersWeek, setOthersWeek] = useState(weekStart); // أسبوع عرض تحضيرات باقي الخدام

  const { data: mine } = useQuery({
    queryKey: ["my-prep", userId, weekStart],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("servant_preparations")
        .select("*")
        .eq("user_id", userId)
        .eq("week_start", weekStart)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (mine && !loadedRef.current) {
      loadedRef.current = true;
      setContent(mine.notes || "");
      setImages(mine.images || []);
      setAudioUrl(mine.audio_url || null);
      setVideoUrl(mine.video_url || null);
    }
  }, [mine]);

  const startRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
        setVoiceFile(new File([blob], `voice-${Date.now()}.webm`, { type: blob.type }));
      };
      rec.start(); setMr(rec); setRecording(true);
    } catch { toast.error("تعذر الوصول إلى الميكروفون"); }
  };
  const stopRec = () => { mr?.stop(); setRecording(false); setMr(null); };

  const handleSave = async () => {
    if (!content.trim() && !images.length && !voiceFile && !audioUrl && !videoFile && !videoUrl) {
      return toast.error("يرجى كتابة التحضير أو إرفاق ملف أولاً");
    }
    setSaving(true);
    try {
      let audio = audioUrl;
      let video = videoUrl;
      if (voiceFile) audio = await uploadServantMedia(voiceFile, userId);
      if (videoFile) video = await uploadServantMedia(videoFile, userId);

      const { error } = await supabase.from("servant_preparations").upsert({
        user_id: userId,
        week_start: weekStart,
        notes: content.trim(),
        images,
        audio_url: audio,
        video_url: video,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,week_start" });

      if (error) { toast.error("فشل حفظ التحضير: " + error.message); return; }

      toast.success("تم حفظ التحضير الأسبوعي والمرفقات بنجاح ✅");
      setVoiceFile(null); setVideoFile(null);
      qc.invalidateQueries({ queryKey: ["my-prep"] });
      qc.invalidateQueries({ queryKey: ["prep-archive"] });
      qc.invalidateQueries({ queryKey: ["week-preps"] });
    } catch (err: any) {
      toast.error(err.message || "تعذر رفع المرفقات");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={card}>
      <h2 className="text-xl font-extrabold">📘 تحضير الخادم الأسبوعي</h2>
      <p className="text-xs text-muted-foreground mt-1">سجل تحضير الدرس، الآيات، وارفع عدة صور معًا، الفويس، أو الفيديو — والتحضير يبقى محفوظًا في الأرشيف دائمًا.</p>

      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="اكتب عناصر الدرس، الآيات، والنشاط هنا..."
        className="mt-3 min-h-32"
      />

      <div className="mt-3 flex flex-wrap gap-2">
        {images.map((s, i) => (
          <div key={i} className="relative">
            <img src={s} alt="" className="h-20 w-20 rounded-xl object-cover" />
            <button type="button" onClick={() => setImages(images.filter((_, j) => j !== i))} className="absolute -left-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-destructive text-xs text-destructive-foreground">✕</button>
          </div>
        ))}
        {images.length < 6 && (
          <label className="grid h-20 w-20 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-border text-center text-xs font-bold hover:bg-muted">
            📷<br />صور
            <input type="file" accept="image/*" multiple className="hidden" onChange={async (e) => {
              const files = Array.from(e.target.files ?? []).slice(0, 6 - images.length);
              try {
                const urls = await Promise.all(files.map((f) => fileToDataUrl(f, 900, 0.75)));
                setImages((prev) => [...prev, ...urls]);
              } catch (err) { toast.error((err as Error).message); }
              e.target.value = "";
            }} />
          </label>
        )}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border p-3 text-center text-xs font-bold hover:bg-muted">
          🎤 {voiceFile ? voiceFile.name.slice(0, 18) : audioUrl ? "صوت محفوظ ✓ (استبدل بالرفع)" : "رفع فويس (صوت)"}
          <input type="file" accept="audio/*" className="hidden" onChange={(e) => { setVoiceFile(e.target.files?.[0] ?? null); e.target.value = ""; }} />
        </label>
        <button type="button" onClick={() => (recording ? stopRec() : startRec())}
          className={`rounded-2xl border-2 p-3 text-xs font-bold transition ${recording ? "animate-pulse border-destructive bg-destructive/10 text-destructive" : "border-border hover:bg-muted"}`}>
          {recording ? "⏹ إيقاف التسجيل" : "🎙️ تسجيل فويس"}
        </button>
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border p-3 text-center text-xs font-bold hover:bg-muted">
          🎬 {videoFile ? videoFile.name.slice(0, 18) : videoUrl ? "فيديو محفوظ ✓ (استبدل بالرفع)" : "رفع فيديو"}
          <input type="file" accept="video/*" className="hidden" onChange={(e) => { setVideoFile(e.target.files?.[0] ?? null); e.target.value = ""; }} />
        </label>
      </div>

      {(audioUrl || videoUrl) && (
        <div className="mt-3 space-y-2 rounded-2xl bg-muted/40 p-3">
          <div className="text-xs font-bold text-muted-foreground">المرفقات المحفوظة لهذا الأسبوع:</div>
          {audioUrl && <MediaView src={audioUrl} kind="audio" />}
          {videoUrl && <MediaView src={videoUrl} kind="video" />}
        </div>
      )}

      <button onClick={handleSave} disabled={saving} className="pop mt-4 w-full rounded-2xl bg-sky py-3 font-extrabold text-primary-foreground disabled:opacity-60">
        {saving ? "جاري الحفظ..." : "حفظ التحضير والمرفقات"}
      </button>

     
      <ImageLightbox images={gallery} title="صور التحضير" onClose={() => setGallery(null)} />
    </section>
  );
}

function OtherPreps({ weekStart, userId }: { weekStart: string; userId: string }) {
  const [gallery, setGallery] = useState<string[] | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["week-preps", weekStart],
    queryFn: async () => { const { data, error } = await supabase.rpc("servant_week_preps", { _week: weekStart }); if (error) throw error; return data ?? []; },
  });
  const others = (data ?? []).filter((p: any) => p.user_id !== userId);
  if (isLoading) return <p className="text-center text-sm text-muted-foreground">جاري التحميل...</p>;
  if (!others.length) return <p className="text-center text-sm text-muted-foreground">لم يرسل باقي الخدام تحضيراتهم لهذا الأسبوع بعد.</p>;
  return (
    <div className="space-y-3">
      {others.map((p: any) => (
        <div key={p.user_id} className="rounded-2xl border-2 border-border bg-background p-3">
          <div className="flex items-center gap-2">
                      <PersonPic id={p.user_id} avatar={p.avatar} size="h-9 w-9" className="text-2xl" />
            <span className="font-extrabold">{p.full_name}</span>
            <span className="mr-auto text-xs text-muted-foreground">{new Date(p.updated_at).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}</span>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-7">{p.notes || "بدون نص"}</p>
          {!!p.images?.length && (
            <div className="mt-2 flex flex-wrap gap-2">
              {p.images.map((s: string, i: number) => (
                <img key={i} src={s} alt="" onClick={() => setGallery(p.images)} className="h-16 w-16 cursor-zoom-in rounded-lg object-cover" />
              ))}
            </div>
          )}
          {(p.audio_url || p.video_url) && (
            <div className="mt-2 space-y-2">
              {p.audio_url && <MediaView src={p.audio_url} kind="audio" />}
              {p.video_url && <MediaView src={p.video_url} kind="video" />}
            </div>
          )}
        </div>
      ))}
      <ImageLightbox images={gallery} title="صور التحضير" onClose={() => setGallery(null)} />
    </div>
  );
}

function AiQuizGeneratorSection() {
  const gen = useServerFn(generateQuizDraft as any);
  const qc = useQueryClient();
  const { data: me } = useMe();
  const [sourceType, setSourceType] = useState<"text" | "image" | "audio" | "video" | "bible">("text");
  const [textContent, setTextContent] = useState("");
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [book, setBook] = useState(NT_BOOKS[0][1]);
  const [chapter, setChapter] = useState("1");
  const [chapterTo, setChapterTo] = useState("");
  const [verses, setVerses] = useState("");
  const [count, setCount] = useState<number>(10);
  const [pointsPerQuestion, setPointsPerQuestion] = useState<number>(3);
  const [secondsPerQuestion, setSecondsPerQuestion] = useState<number>(30);
  const [quizAudience, setQuizAudience] = useState<"member" | "servant">("member");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState("مسابقة أبطال الملاك الأسبوعية");
  const [opens, setOpens] = useState("");
  const [closes, setCloses] = useState("");
  const [editTimingQuiz, setEditTimingQuiz] = useState<any>(null);
  const [newOpens, setNewOpens] = useState("");
  const [newCloses, setNewCloses] = useState("");
  const [savingTiming, setSavingTiming] = useState(false);
  const [draft, setDraft] = useState<{ title: string; questions: { question: string; kind: "tf" | "mcq"; options: string[]; correct: number; points: number }[] } | null>(null);

  const { data: myQuizzes } = useQuery({
    queryKey: ["my-quizzes", me?.user.id],
    enabled: !!me,
    queryFn: async () => (await supabase.from("quizzes").select("id, title, status, created_at, opens_at, closes_at").eq("created_by", me!.user.id).order("created_at", { ascending: false })).data ?? [],
  });

  const toLocalDateTimeInput = (value: string | null) => {
    if (!value) return "";
    const date = new Date(value);
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return localDate.toISOString().slice(0, 16);
  };

  const openEditTiming = (z: any) => {
    setEditTimingQuiz(z);
    setNewOpens(toLocalDateTimeInput(z.opens_at));
    setNewCloses(toLocalDateTimeInput(z.closes_at));
  };

  const handleSaveTiming = async () => {
    if (!editTimingQuiz) return;
    if (newOpens && newCloses && new Date(newCloses) <= new Date(newOpens)) {
      toast.error("وقت القفل لازم يكون بعد وقت الفتح");
      return;
    }
    setSavingTiming(true);
    try {
      const { error } = await supabase.rpc("update_quiz_schedule", {
        _quiz: editTimingQuiz.id,
        _opens_at: newOpens ? new Date(newOpens).toISOString() : null,
        _closes_at: newCloses ? new Date(newCloses).toISOString() : null,
      });
      if (error) throw error;
      toast.success("تم تحديث وقت المسابقة بنجاح ✅");
      setEditTimingQuiz(null);
      qc.invalidateQueries({ queryKey: ["my-quizzes"] });
      qc.invalidateQueries({ queryKey: ["admin-quizzes"] });
    } catch (e: any) {
      toast.error(e.message || "تعذر تحديث الوقت");
    } finally {
      setSavingTiming(false);
    }
  };

  const audioB64 = async (f: File) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split("base64,")[1] || ""); r.onerror = rej; r.readAsDataURL(f); });

  const handleGenerate = async () => {
    try {
      setLoading(true);
      const data: any = { sourceType, count, pointsPerQuestion };

      if (sourceType === "text") {
        if (!textContent.trim()) { toast.error("اكتب نص المسابقة أولاً"); return; }
        data.text = textContent.trim();
      } else if (sourceType === "image") {
        if (!selectedImage) { toast.error("ارفع صورة المسابقة أولاً"); return; }
        data.imageDataUrl = selectedImage;
      } else if (sourceType === "audio") {
        if (!voiceFile) { toast.error("ارفع ملف الصوت أولاً"); return; }
        data.audioBase64 = await audioB64(voiceFile);
        data.audioMime = voiceFile.type || "audio/mpeg";
      } else if (sourceType === "video") {
        if (!videoFile) { toast.error("ارفع ملف الفيديو أولاً"); return; }
        data.videoBase64 = await audioB64(videoFile);
        data.videoMime = videoFile.type || "video/mp4";
      } else {
        if (!chapter || Number(chapter) < 1) { toast.error("حدد الأصحاح"); return; }
        data.bible = {
          book,
          chapter: Number(chapter),
          ...(chapterTo && Number(chapterTo) > Number(chapter) ? { chapterTo: Number(chapterTo) } : {}),
          ...(verses.trim() ? (() => { const m = verses.trim().match(/^(\d+)\s*(?:-\s*(\d+))?$/); return m ? { from: Number(m[1]), to: m[2] ? Number(m[2]) : undefined } : {}; })() : {}),
        };
      }
      const out = await gen({ data } as any);
      if (!out?.questions?.length) throw new Error("لم يتم توليد أسئلة");
      setTitle(out.title || title);
      setDraft(out);
      toast.success(`تم توليد ${out.questions.length} سؤالًا — راجعها وحدد الإجابات قبل الإرسال ✅`);
    } catch (e: any) {
      toast.error(e.message || "تعذر توليد المسابقة");
    } finally {
      setLoading(false);
    }
  };

  const upd = (i: number, patch: any) => setDraft((d) => d && ({ ...d, questions: d.questions.map((q, j) => (j === i ? { ...q, ...patch } : q)) }));

  const handleSubmit = async () => {
    if (!draft) return;
    if (!title.trim()) return toast.error("اكتب عنوان المسابقة");
    const missing = draft.questions.findIndex((q) => q.correct < 0 || q.correct >= q.options.length);
    if (missing >= 0) return toast.error(`حدد الإجابة الصحيحة للسؤال ${missing + 1} قبل الإرسال`);
    if (opens && closes && new Date(closes) <= new Date(opens)) return toast.error("وقت القفل لازم يكون بعد وقت الفتح");
    setSubmitting(true);
    try {
      const { error } = await supabase.rpc("servant_submit_quiz", {
        _title: title.trim(),
              _questions: draft.questions.map((q: any) => ({ ...q, time_seconds: q.time_seconds ?? secondsPerQuestion })),
        _opens_at: opens ? new Date(opens).toISOString() : null,
        _closes_at: closes ? new Date(closes).toISOString() : null,
        _source: sourceType === "image" ? selectedImage : null,
                _audience: quizAudience,
      });
      if (error) throw error;
           toast.success(quizAudience === "servant" ? "تم إرسال مسابقة الخدام للمشرف للاعتماد ✅" : "تم إرسال المسابقة للمشرف للاعتماد قبل نشرها للمخدومين ✅");
      setDraft(null); setTextContent(""); setSelectedImage(null); setVoiceFile(null); setVideoFile(null);
      qc.invalidateQueries({ queryKey: ["my-quizzes"] });
      qc.invalidateQueries({ queryKey: ["admin-quizzes"] });
    } catch (e: any) {
      toast.error(e.message || "تعذر إرسال المسابقة");
    } finally {
      setSubmitting(false);
    }
  };

  const STATUS: Record<string, { l: string; c: string }> = {
    pending: { l: "⏳ قيد اعتماد المشرف", c: "bg-amber-500/20 text-amber-600" },
    published: { l: "✅ منشورة", c: "bg-emerald-500/20 text-emerald-600" },
    rejected: { l: "🚫 مرفوضة — عدّلها وأعد الإرسال", c: "bg-destructive/20 text-destructive" },
  };

  return (
    <div className="space-y-4">
      <section className={card}>
        <h2 className="text-xl font-extrabold">🤖 توليد المسابقات تلقائياً بالذكاء الاصطناعي</h2>
        <p className="text-xs text-muted-foreground mt-1">اختر المصدر وولّد ١٥ أو ٢٠ سؤالًا، راجعها كاملة بالأسفل، ثم أرسلها للمشرف للاعتماد قبل النشر.</p>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {([["text", "📝 نص مكتوب"], ["image", "📷 صورة"], ["audio", "🎤 فويس"], ["video", "🎬 فيديو"], ["bible", "📖 شاهد كتابي"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setSourceType(k)} className={`rounded-xl py-2 text-xs font-bold transition ${sourceType === k ? "bg-sky text-primary-foreground" : "bg-muted"}`}>{l}</button>
          ))}
        </div>

        <div className="mt-4">
          {sourceType === "text" && <Textarea value={textContent} onChange={(e) => setTextContent(e.target.value)} placeholder="اكتب أو الصق نص الدرس هنا..." className="min-h-32" />}
          {sourceType === "image" && (
            <div className="space-y-2">
              {selectedImage && <img src={selectedImage} alt="" className="mx-auto max-h-48 rounded-2xl object-cover" />}
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border p-6 hover:bg-muted">
                <span>📷 اضغط لرفع صورة المسابقة</span>
                <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { try { setSelectedImage(await fileToDataUrl(f, 900, 0.75)); } catch (err) { toast.error((err as Error).message); } } e.target.value = ""; }} />
              </label>
            </div>
          )}
          {sourceType === "audio" && (
            <div className="space-y-2">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border p-6 hover:bg-muted">
                <span>🎤 اضغط لرفع ملف صوتي (فويس)</span>
                <input type="file" accept="audio/*" className="hidden" onChange={(e) => { setVoiceFile(e.target.files?.[0] ?? null); e.target.value = ""; }} />
              </label>
              {voiceFile && <p className="text-center text-xs font-bold text-emerald-600">تم اختيار الملف الصوتي: {voiceFile.name}</p>}
            </div>
          )}
          {sourceType === "video" && (
            <div className="space-y-2">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border p-6 hover:bg-muted">
                <span>🎬 اضغط لرفع ملف فيديو</span>
                <input type="file" accept="video/*" className="hidden" onChange={(e) => { setVideoFile(e.target.files?.[0] ?? null); e.target.value = ""; }} />
              </label>
              {videoFile && <p className="text-center text-xs font-bold text-emerald-600">تم اختيار ملف الفيديو: {videoFile.name}</p>}
            </div>
          )}
          {sourceType === "bible" && (
            <div className="grid gap-2 sm:grid-cols-4">
              <label className="text-xs font-bold">السفر<select value={book} onChange={(e) => setBook(e.target.value)} className="rounded-xl border-2 border-border bg-background px-2 py-1.5 text-sm font-bold">{[...OT_BOOKS, ...NT_BOOKS].map(([, n]) => <option key={n}>{n}</option>)}</select></label>
              <label className="text-xs font-bold">من أصحاح<input type="number" min={1} value={chapter} onChange={(e) => setChapter(e.target.value)} className="rounded-xl border-2 border-border bg-background px-2 py-1.5 text-sm font-bold" /></label>
              <label className="text-xs font-bold">إلى أصحاح (اختياري)<input type="number" min={1} value={chapterTo} onChange={(e) => setChapterTo(e.target.value)} placeholder="اختياري" className="rounded-xl border-2 border-border bg-background px-2 py-1.5 text-sm font-bold" /></label>
              <label className="text-xs font-bold">الآيات (اختياري)<input value={verses} onChange={(e) => setVerses(e.target.value)} placeholder="مثال: 16 أو 1-5" className="rounded-xl border-2 border-border bg-background px-2 py-1.5 text-sm font-bold" /></label>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4">
          <label className="text-xs font-bold flex items-center gap-1.5">
            عدد الأسئلة:
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="rounded-xl border-2 border-border bg-background px-3 py-1.5 text-sm font-bold"
            >
              <option value={5}>٥ أسئلة</option>
              <option value={10}>١٠ أسئلة</option>
              <option value={15}>١٥ سؤالًا</option>
              <option value={20}>٢٠ سؤالًا</option>
              <option value={25}>٢٥ سؤالًا</option>
              <option value={30}>٣٠ سؤالًا</option>
            </select>
          </label>

          <label className="text-xs font-bold flex items-center gap-1.5">
            درجة كل سؤال:
            <select
              value={pointsPerQuestion}
              onChange={(e) => setPointsPerQuestion(Number(e.target.value))}
              className="rounded-xl border-2 border-border bg-background px-3 py-1.5 text-sm font-bold"
            >
              <option value={1}>١ درجة</option>
              <option value={2}>درجتان (٢)</option>
              <option value={3}>٣ درجات</option>
              <option value={4}>٤ درجات</option>
              <option value={5}>٥ درجات</option>
              <option value={10}>١٠ درجات</option>
            </select>
          </label>
          <label className="text-xs font-bold flex items-center gap-1.5">
            ⏱️ وقت كل سؤال (ثانية):
            <input type="number" min={5} max={600} value={secondsPerQuestion} onChange={(e) => setSecondsPerQuestion(Number(e.target.value))} className="w-20 rounded-xl border-2 border-border bg-background px-3 py-1.5 text-sm font-bold" />
          </label>
          <label className="text-xs font-bold flex items-center gap-1.5">
            المسابقة لمين:
            <select value={quizAudience} onChange={(e) => setQuizAudience(e.target.value as any)} className="rounded-xl border-2 border-border bg-background px-3 py-1.5 text-sm font-bold">
              <option value="member">🦁 للمخدومين</option>
              <option value="servant">📘 للخدام</option>
            </select>
          </label>
          <button disabled={loading} onClick={handleGenerate} className="pop mr-auto rounded-2xl bg-sky px-6 py-2.5 font-extrabold text-primary-foreground disabled:opacity-60">
            {loading ? "جاري التحليل والتوليد..." : "توليد الأسئلة تلقائياً ⚡"}
          </button>
        </div>
      </section>

      {draft && (
        <section className={card}>
          <h3 className="mb-3 text-lg font-extrabold text-emerald-600">✨ مراجعة وتعديل الأسئلة المولدة بالكامل ({draft.questions.length} سؤالًا):</h3>
          <div className="mb-4 space-y-3 rounded-2xl border border-border bg-muted/40 p-3">
            <div>
              <label className="text-xs font-bold">عنوان المسابقة:</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-1.5 text-sm font-bold" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-bold">⏰ فتح المسابقة<input type="datetime-local" value={opens} onChange={(e) => setOpens(e.target.value)} className="mt-1 w-full rounded-xl border border-border bg-background px-2 py-1 text-xs font-bold" /></label>
              <label className="text-xs font-bold">🔒 قفل المسابقة<input type="datetime-local" value={closes} onChange={(e) => setCloses(e.target.value)} className="mt-1 w-full rounded-xl border border-border bg-background px-2 py-1 text-xs font-bold" /></label>
            </div>
          </div>

          <div className="space-y-3 pr-1">
            {draft.questions.map((q, idx) => (
              <div key={idx} className="space-y-2 rounded-xl border-2 border-border bg-background p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-sky/20 px-2 py-0.5 text-xs font-black text-sky">سؤال {idx + 1} · {q.kind === "tf" ? "صح/خطأ" : "اختيار من متعدد"}</span>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-bold">الدرجة:</span>
                    <input type="number" value={q.points || 5} onChange={(e) => upd(idx, { points: Number(e.target.value) })} className="w-16 rounded-lg border border-border bg-card px-2 py-0.5 text-center text-xs font-bold" />
                                       <span className="text-xs font-bold">⏱️ ثواني:</span>
                    <input type="number" min={5} max={600} value={q.time_seconds ?? secondsPerQuestion} onChange={(e) => upd(idx, { time_seconds: Number(e.target.value) })} className="w-16 rounded-lg border border-border bg-card px-2 py-0.5 text-center text-xs font-bold" />
                    <button onClick={() => setDraft((d) => d && ({ ...d, questions: d.questions.filter((_, j) => j !== idx) }))} className="ml-1 text-xs text-destructive" title="حذف السؤال">✕</button>
                  </div>
                </div>
                <input type="text" value={q.question} onChange={(e) => upd(idx, { question: e.target.value })} className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm font-bold" />
                <div className="grid gap-2 sm:grid-cols-3">
                  {q.options.map((o, k) => (
                    <label key={k} className="flex items-center gap-2">
                      <input type="radio" checked={q.correct === k} onChange={() => upd(idx, { correct: k })} title="الإجابة الصحيحة" />
                      <input type="text" value={o} onChange={(e) => upd(idx, { options: q.options.map((x, m) => (m === k ? e.target.value : x)) })} className={`w-full rounded-xl border px-2 py-1.5 text-xs font-extrabold ${q.correct === k ? "border-emerald-500 bg-emerald-500/10 text-emerald-600" : "border-border bg-card"}`} />
                    </label>
                  ))}
                </div>
                <p className={`text-xs font-bold ${q.correct < 0 || q.correct >= q.options.length ? "text-destructive" : "text-emerald-600"}`}>
                  {q.correct < 0 || q.correct >= q.options.length ? "⚠️ لم تحدد الإجابة الصحيحة — اضغط الدائرة بجوارها" : `✓ الإجابة الصحيحة: ${q.options[q.correct] || "اختيار " + (q.correct + 1)}`}
                </p>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setDraft((d) => d && ({
              ...d,
              questions: [
                ...d.questions,
                { question: "", kind: "mcq", options: ["", "", ""], correct: 0, points: 5 }
              ]
            }))}
            className="w-full rounded-xl border-2 border-dashed border-sky p-2 text-xs font-bold text-sky hover:bg-sky/10"
          >
            ➕ إضافة سؤال جديد يدوياً للمسابقة
          </button>

          <button onClick={handleSubmit} disabled={submitting} className="pop mt-5 w-full rounded-2xl bg-emerald-600 py-3 text-base font-extrabold text-white shadow-lg disabled:opacity-60">
            {submitting ? "جاري الإرسال..." : "إرسال المسابقة للاعتماد 📨"}
          </button>
        </section>
      )}

      {!!myQuizzes?.length && (
        <section className={card}>
          <h3 className="mb-3 text-lg font-extrabold">📨 مسابقاتي المرسلة</h3>
          <div className="space-y-2">
            {myQuizzes.map((z: any) => (
              <div key={z.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted p-3 text-sm">
                <div>
                  <span className="font-extrabold">🧠 {z.title}</span>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {new Date(z.created_at).toLocaleDateString("ar-EG")}
                    {z.opens_at && ` · يفتح: ${new Date(z.opens_at).toLocaleString("ar-EG")}`}
                    {z.closes_at && ` · يقفل: ${new Date(z.closes_at).toLocaleString("ar-EG")}`}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${STATUS[z.status]?.c ?? "bg-muted"}`}>{STATUS[z.status]?.l ?? z.status}</span>
                  <button type="button" onClick={() => openEditTiming(z)} className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-bold hover:bg-muted">
                    ⏰ تعديل الوقت
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <Dialog open={!!editTimingQuiz} onOpenChange={(open) => !open && setEditTimingQuiz(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>⏰ تعديل وقت المسابقة</DialogTitle>
          </DialogHeader>
          <p className="text-sm font-bold text-muted-foreground">{editTimingQuiz?.title}</p>
          <div className="mt-4 space-y-3">
            <label className="block text-xs font-bold">
              ⏰ وقت الفتح:
              <input type="datetime-local" value={newOpens} onChange={(e) => setNewOpens(e.target.value)} className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold" />
            </label>
            <label className="block text-xs font-bold">
              🔒 وقت القفل:
              <input type="datetime-local" value={newCloses} onChange={(e) => setNewCloses(e.target.value)} className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold" />
            </label>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setEditTimingQuiz(null)}>إلغاء</Button>
              <Button onClick={handleSaveTiming} disabled={savingTiming}>
                {savingTiming ? "جاري الحفظ..." : "حفظ التوقيت"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function getThisWeekFriday(): string {
  const d = new Date();
  const day = d.getDay();
  const diff = day === 6 ? -1 : (5 - day);
  d.setDate(d.getDate() + diff);
  return d.toISOString().split("T")[0];
}

function getFridayList() {
  const currentFridayStr = getThisWeekFriday();
  const baseDate = new Date(currentFridayStr);
  const fridays: { date: string; label: string; isCurrent: boolean }[] = [];

  for (let i = -4; i <= 24; i++) {
    const temp = new Date(baseDate);
    temp.setDate(baseDate.getDate() - (i * 7));
    const dateStr = temp.toISOString().split("T")[0];
    const isCurrent = dateStr === currentFridayStr;
    fridays.push({
      date: dateStr,
      label: isCurrent ? `جمعة هذا الأسبوع (${dateStr}) ★` : `جمعة ${dateStr}`,
      isCurrent,
    });
  }

  fridays.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return { fridaysList: fridays, defaultFriday: currentFridayStr };
}

function DailyAttendanceSection() {
  const qc = useQueryClient();
  const { fridaysList, defaultFriday } = useMemo(() => getFridayList(), []);
  const [date, setDate] = useState<string>(defaultFriday);

  const [subTab, setSubTab] = useState<"record" | "absent">("record");
  const [accountType, setAccountType] = useState<"student" | "servant">("student");
  const [selectedYear, setSelectedYear] = useState("all");
  const [statsDialogType, setStatsDialogType] = useState<"present" | "absent" | "total" | null>(null);

  const [loadingPersons, setLoadingPersons] = useState<Record<string, boolean>>({});
  const [pendingCount, setPendingCount] = useState<number>(() => getPendingAttendanceList().length);
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== "undefined" ? navigator.onLine : true);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      syncPendingAttendanceToServer(() => {
        setPendingCount(0);
        qc.invalidateQueries({ queryKey: ["profiles-attendance-all-fixed"] });
      });
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [qc]);

  const filterYear = selectedYear === "all" ? null : selectedYear;

  const { data: profilesData, isLoading } = useQuery({
    queryKey: ["profiles-attendance-all-fixed", accountType, date],
    queryFn: async () => {
      let profiles: any[] = [];
      let attendanceRecords: any[] = [];
      let allAttendanceRecords: any[] = [];

      try {
        const { data: profs, error: profErr } = await supabase
          .from("profiles")
          .select("id, full_name, avatar, photo_url, academic_year, account_type, status, phone");

        if (profErr) throw profErr;
        profiles = profs || [];
        cacheProfilesLocally(profiles);

        const { data: attRecs } = await supabase
          .from("daily_attendance")
          .select("*")
          .eq("attendance_date", date);
        attendanceRecords = attRecs || [];

        const { data: sy } = await supabase.from("service_years").select("start_date, end_date").eq("is_current", true).maybeSingle();
        let qAll = supabase.from("daily_attendance").select("person_id, status, attendance_date");
        if (sy) qAll = qAll.gte("attendance_date", sy.start_date).lte("attendance_date", sy.end_date);
        const { data: allAtt } = await qAll;
        allAttendanceRecords = allAtt || [];
      } catch (err) {
        console.warn("تعذر الاتصال بالخادم، جاري استخدام النسخة المحلية المحفوظة:", err);
        profiles = getCachedProfilesLocally();
      }

      const countsMap: Record<string, { present: number, absent: number, absence_dates: string[] }> = {};
      (allAttendanceRecords || []).forEach((rec: any) => {
        if (!countsMap[rec.person_id]) {
          countsMap[rec.person_id] = { present: 0, absent: 0, absence_dates: [] };
        }
        if (rec.status === 'present') countsMap[rec.person_id].present++;
        if (rec.status === 'absent') {
          countsMap[rec.person_id].absent++;
          countsMap[rec.person_id].absence_dates.push(rec.attendance_date);
        }
      });

      const allProfiles = profiles || [];
      const filtered = allProfiles.filter((m: any) => {
        const type = (m.account_type || "").toLowerCase();
        const hasYear = Boolean(m.academic_year && m.academic_year.trim() !== "");

        if (accountType === "servant") {
          return type.includes("servant") || type.includes("admin") || type.includes("خادم") || !hasYear;
        } else {
          return hasYear || type.includes("student") || type.includes("member") || type.includes("مخدوم") || type === "";
        }
      });

      const listToUse = filtered.length > 0 ? filtered : allProfiles;
      const pendingList = getPendingAttendanceList().filter((p) => p.attendance_date === date);

      return listToUse.map((m: any) => {
        const personId = m.id;
        const att = (attendanceRecords || []).find((a: any) => a.person_id === personId);
        const pendingItem = pendingList.find((p) => p.person_id === personId);
        const personCounts = countsMap[personId] || { present: 0, absent: 0, absence_dates: [] };

        const finalStatus = pendingItem
          ? pendingItem.status
          : att?.status === "present"
          ? "present"
          : att?.status === "absent"
          ? "absent"
          : null;

        return {
          person_id: personId,
          full_name: m.full_name || "بدون اسم",
          avatar: m.avatar || "👤",
          photo_url: m.photo_url,
          phone: m.phone || null,
          academic_year: m.academic_year || "مرحلة عامة",
          attendance_status: finalStatus,
          is_offline_pending: Boolean(pendingItem),
          present_count: personCounts.present,
          absent_count: personCounts.absent,
          absence_dates: personCounts.absence_dates,
        };
      });
    },
  });

  const people = profilesData || [];
  const filteredPeople = filterYear
    ? people.filter((p: any) => p.academic_year === filterYear)
    : people;

  const handleStatusChange = async (personId: string, status: "present" | "absent", currentStatus: string | null) => {
    if (loadingPersons[personId] || currentStatus === status) return;

    if (!navigator.onLine) {
      savePendingAttendanceLocally({
        person_id: personId,
        attendance_date: date,
        status: status,
      });
      setPendingCount(getPendingAttendanceList().length);
      toast.success(status === "present" ? "تم الحفظ محلياً (بدون نت) ✅" : "تم رصد الغياب محلياً (بدون نت) ✕");
      qc.setQueryData(["profiles-attendance-all-fixed", accountType, date], (old: any) => {
        if (!old) return old;
        return old.map((p: any) =>
          p.person_id === personId
            ? { ...p, attendance_status: status, is_offline_pending: true }
            : p
        );
      });
      return;
    }

    setLoadingPersons((prev) => ({ ...prev, [personId]: true }));
    try {
      const { error } = await supabase.from("daily_attendance").upsert({
        person_id: personId,
        attendance_date: date,
        status: status
      }, { onConflict: "person_id,attendance_date" });

      if (error) { toast.error(error.message); return; }

      toast.success(status === "present" ? "تم تسجيل الحضور بنجاح ✅" : "تم تسجيل الغياب بنجاح ✕");
      qc.invalidateQueries({ queryKey: ["profiles-attendance-all-fixed"] });
    } finally {
      setLoadingPersons((prev) => {
        const next = { ...prev };
        delete next[personId];
        return next;
      });
    }
  };

  const handleClearAttendance = async (personId: string) => {
    if (loadingPersons[personId]) return;

    if (!navigator.onLine) {
      removePendingAttendanceLocally(personId, date);
      setPendingCount(getPendingAttendanceList().length);
      toast.info("تم مسح الحالة محلياً");
      qc.setQueryData(["profiles-attendance-all-fixed", accountType, date], (old: any) => {
        if (!old) return old;
        return old.map((p: any) =>
          p.person_id === personId
            ? { ...p, attendance_status: null, is_offline_pending: false }
            : p
        );
      });
      return;
    }

    setLoadingPersons((prev) => ({ ...prev, [personId]: true }));
    try {
      const { error } = await supabase.from("daily_attendance").delete().eq("person_id", personId).eq("attendance_date", date);
      if (error) { toast.error(error.message); return; }
      toast.info("تم مسح الحالة وإعادة الشخص إلى (لم يُرصد)");
      qc.invalidateQueries({ queryKey: ["profiles-attendance-all-fixed"] });
    } finally {
      setLoadingPersons((prev) => {
        const next = { ...prev };
        delete next[personId];
        return next;
      });
    }
  };

  const closeFriday = async () => {
    const unmarked = filteredPeople.filter((p: any) => !p.attendance_status);
    if (!unmarked.length) return toast.info("كل الأفراد مُرصدون بالفعل لهذه الجمعة");
    if (!confirm(`اعتماد جمعة ${date}؟ سيتم اعتبار ${unmarked.length} شخصًا غائبًا تلقائيًا.`)) return;
    const rows = unmarked.map((p: any) => ({ person_id: p.person_id, attendance_date: date, status: "absent" }));
    const { error } = await supabase.from("daily_attendance").upsert(rows, { onConflict: "person_id,attendance_date" });
    if (error) return toast.error(error.message);
    toast.success("تم اعتماد الجمعة بنجاح ✅");
    qc.invalidateQueries({ queryKey: ["profiles-attendance-all-fixed"] });
  };

  const presentCount = filteredPeople.filter((p: any) => p.attendance_status === "present").length;
  const absentCount = filteredPeople.filter((p: any) => p.attendance_status === "absent").length;
  const totalCount = filteredPeople.length;
  const percentage = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;
  const absentPeople = filteredPeople.filter((p: any) => p.attendance_status === "absent");

  return (
    <div className="space-y-4">
      {(!isOnline || pendingCount > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-amber-500/50 bg-amber-500/10 p-3 text-sm font-bold">
          <div className="flex items-center gap-2">
            <span>{!isOnline ? "📡 أنت تعمل الآن بدون إنترنت" : "⚠️ توجد سجلات محفوظة محلياً"}</span>
            {pendingCount > 0 && (
              <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs text-white">
                ({pendingCount} سجل معلق)
              </span>
            )}
          </div>
          {isOnline && pendingCount > 0 && (
            <button
              onClick={() =>
                syncPendingAttendanceToServer(() => {
                  setPendingCount(0);
                  qc.invalidateQueries({ queryKey: ["profiles-attendance-all-fixed"] });
                })
              }
              className="rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-black text-white hover:opacity-90"
            >
              🔄 مزامنة السجلات الآن
            </button>
          )}
        </div>
      )}

      <StageAbsenceAlerts />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div onClick={() => setStatsDialogType("total")} className="rounded-2xl border-2 border-border bg-card p-3 text-center cursor-pointer hover:bg-muted/50 transition">
          <div className="text-xs text-muted-foreground">إجمالي الأفراد</div>
          <div className="mt-1 text-2xl font-black">{totalCount}</div>
        </div>
        <div onClick={() => setStatsDialogType("present")} className="rounded-2xl border-2 border-border bg-card p-3 text-center cursor-pointer hover:bg-emerald-500/10 transition">
          <div className="text-xs text-muted-foreground">الحاضرون في الجمعة</div>
          <div className="mt-1 text-2xl font-black text-emerald-500">{presentCount}</div>
        </div>
        <div onClick={() => setStatsDialogType("absent")} className="rounded-2xl border-2 border-border bg-card p-3 text-center cursor-pointer hover:bg-destructive/10 transition">
          <div className="text-xs text-muted-foreground">الغائبون في الجمعة</div>
          <div className="mt-1 text-2xl font-black text-destructive">{absentCount}</div>
        </div>
        <div className="rounded-2xl border-2 border-border bg-card p-3 text-center">
          <div className="text-xs text-muted-foreground">نسبة الحضور</div>
          <div className="mt-1 text-2xl font-black text-sky">{percentage}%</div>
        </div>
      </div>

      <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <div className="flex items-center gap-2">
          <label className="text-sm font-extrabold">📅 تاريخ خدمة الجمعة:</label>
          <select value={date} onChange={(e) => setDate(e.target.value)} className="rounded-xl border-2 border-border bg-background px-3 py-1.5 font-bold text-sm">
            {fridaysList.map((f) => (<option key={f.date} value={f.date}>{f.label}</option>))}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setAccountType("student")} className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${accountType === "student" ? "bg-sky text-primary-foreground" : "bg-muted"}`}>المخدومين (الأولاد)</button>
          <button onClick={() => setAccountType("servant")} className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${accountType === "servant" ? "bg-sky text-primary-foreground" : "bg-muted"}`}>الخدام</button>
        </div>
        <div className="flex items-center gap-2">
          <select value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)} className="rounded-xl border-2 border-border bg-background px-3 py-1.5 text-xs font-bold">
            <option value="all">كل المراحل</option>
            {ACADEMIC_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      <button onClick={closeFriday} className="rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-black text-white hover:opacity-90">✅ اعتماد الجمعة: من لم يُرصد غائب</button>

      <div className="flex gap-2">
        <button onClick={() => setSubTab("record")} className={`flex-1 rounded-2xl border-2 py-2.5 font-extrabold transition ${subTab === "record" ? "border-sky bg-sky text-primary-foreground" : "border-border bg-card"}`}>📝 تسجيل الحضور والغياب الأسبوعي</button>
        <button onClick={() => setSubTab("absent")} className={`flex-1 rounded-2xl border-2 py-2.5 font-extrabold transition ${subTab === "absent" ? "border-destructive bg-destructive text-destructive-foreground" : "border-border bg-card"}`}>⚠️ كشف الغياب ({absentPeople.length})</button>
      </div>

      {subTab === "record" ? (
        <div className="space-y-3">
          {isLoading ? <p className="text-center text-muted-foreground py-8">جاري التحميل...</p> : !filteredPeople.length ? <p className="text-center text-muted-foreground py-8">لا توجد بيانات مسجلة.</p> : (
            <div className="grid gap-2.5 md:grid-cols-2">
              {filteredPeople.map((item: any) => (
                <div key={item.person_id} className="flex items-center justify-between rounded-2xl border-2 border-border bg-card p-3.5">
                  <div className="flex items-center gap-3">
                    {item.photo_url ? <img src={item.photo_url} alt="" className="h-10 w-10 rounded-full object-cover" /> : <span className="text-2xl">{item.avatar || "👤"}</span>}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm">{item.full_name}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">{item.academic_year}</div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        disabled={loadingPersons[item.person_id] || item.attendance_status === "present"}
                        onClick={() => handleStatusChange(item.person_id, "present", item.attendance_status)}
                        className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition ${item.attendance_status === "present" ? "bg-emerald-600 text-white shadow-md ring-2 ring-emerald-400" : "bg-muted text-muted-foreground hover:bg-emerald-100"}`}
                      >
                        <span>✓ حاضر</span>
                      </button>
                      <button
                        disabled={loadingPersons[item.person_id] || item.attendance_status === "absent"}
                        onClick={() => handleStatusChange(item.person_id, "absent", item.attendance_status)}
                        className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition ${item.attendance_status === "absent" ? "bg-destructive text-destructive-foreground shadow-md ring-2 ring-red-400" : "bg-muted text-muted-foreground hover:bg-red-100"}`}
                      >
                        <span>✕ غائب</span>
                      </button>
                      {item.attendance_status && (
                        <button type="button" title="مسح الرصد" disabled={loadingPersons[item.person_id]} onClick={() => handleClearAttendance(item.person_id)} className="rounded-lg p-1.5 text-xs text-muted-foreground hover:bg-muted">↺</button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      <a
                        href={item.phone ? `tel:${item.phone}` : undefined}
                        title={item.phone ? `اتصال: ${item.phone}` : "لا يوجد رقم مسجل"}
                        className={`flex h-7 w-7 items-center justify-center rounded-xl text-white transition ${
                          item.phone ? "bg-sky hover:opacity-90 active:scale-95" : "bg-muted text-muted-foreground opacity-30 pointer-events-none"
                        }`}
                      >
                        📞
                      </a>

                      {item.phone && (
                        <>
                          <a
                            href={buildWhatsAppUrl(item.phone, WHATSAPP_TEMPLATES.serviceReminder(item.full_name)) || "#"}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-2 py-1 text-xs font-bold transition flex items-center gap-1 shadow-sm"
                            title="إرسال تذكير ميعاد الخدمة"
                          >
                            🔔 تذكير
                          </a>

                          <a
                            href={buildWhatsAppUrl(item.phone, WHATSAPP_TEMPLATES.absence(item.full_name)) || "#"}
                            target="_blank"
                            rel="noreferrer"
                            className={`rounded-xl px-2 py-1 text-xs font-bold transition flex items-center gap-1 shadow-sm ${
                              item.attendance_status === "absent"
                                ? "bg-amber-600 hover:bg-amber-700 text-white animate-pulse"
                                : "bg-emerald-600 hover:bg-emerald-700 text-white"
                            }`}
                            title="إرسال رسالة افتقاد الغياب"
                          >
                            💬 افتقاد
                          </a>

                          <a
                            href={buildWhatsAppUrl(item.phone, WHATSAPP_TEMPLATES.birthday(item.full_name)) || "#"}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-xl bg-pink-600 hover:bg-pink-700 text-white px-2 py-1 text-xs font-bold transition flex items-center gap-1 shadow-sm"
                            title="إرسال تهنئة عيد الميلاد"
                          >
                            🎂 عيد ميلاد
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {absentPeople.length === 0 ? <p className="text-center text-muted-foreground py-8">لا يوجد غياب مسجل في هذا اليوم ✅</p> : (
            <div className="grid gap-2.5 md:grid-cols-2">
              {absentPeople.map((item: any) => (
                <div key={item.person_id} className="flex items-center justify-between rounded-2xl border-2 border-destructive/30 bg-card p-3.5">
                  <div className="flex items-center gap-3">
                    {item.photo_url ? <img src={item.photo_url} alt="" className="h-10 w-10 rounded-full object-cover" /> : <span className="text-2xl">{item.avatar || "👤"}</span>}
                    <div>
                      <div className="font-extrabold text-sm text-destructive">{item.full_name}</div>
                      <div className="text-xs text-muted-foreground">{item.academic_year}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={item.phone ? `tel:${item.phone}` : undefined}
                      title={item.phone ? `اتصال: ${item.phone}` : "لا يوجد رقم مسجل"}
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-white shadow transition text-sm ${
                        item.phone ? "bg-sky hover:opacity-90 active:scale-95" : "bg-muted text-muted-foreground opacity-30 pointer-events-none"
                      }`}
                    >
                      📞
                    </a>
                    <a
                      href={formatWhatsAppLink(item.phone) || undefined}
                      target="_blank"
                      rel="noreferrer"
                      title={item.phone ? `واتساب: ${item.phone}` : "لا يوجد رقم مسجل"}
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-white shadow transition text-sm ${
                        item.phone ? "bg-emerald-600 hover:opacity-90 active:scale-95" : "bg-muted text-muted-foreground opacity-30 pointer-events-none"
                      }`}
                    >
                      💬
                    </a>
                    <button disabled={loadingPersons[item.person_id]} onClick={() => handleStatusChange(item.person_id, "present", item.attendance_status)} className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow">تعديل إلى حاضر ✓</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {statsDialogType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border-2 border-border bg-card p-6 shadow-2xl max-h-[85vh] flex flex-col pop">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <h3 className="text-lg font-extrabold">
                {statsDialogType === "present"
                  ? "👥 قائمة الحاضرين في الجمعة"
                  : statsDialogType === "absent"
                  ? "⚠️ قائمة الغائبين في الجمعة"
                  : "📊 إجمالي الأفراد"}
              </h3>
              <button onClick={() => setStatsDialogType(null)} className="rounded-xl bg-muted px-3 py-1.5 text-sm font-bold">✕ إغلاق</button>
            </div>
            <div className="mt-4 flex-1 overflow-y-auto space-y-2.5 pr-1">
              {(statsDialogType === "present"
                ? filteredPeople.filter((p: any) => p.attendance_status === "present")
                : statsDialogType === "absent"
                ? filteredPeople.filter((p: any) => p.attendance_status === "absent")
                : filteredPeople
              ).map((item: any) => (
                <div key={item.person_id} className="flex items-center justify-between rounded-2xl border border-border bg-background p-3.5 shadow-sm">
                  <div className="flex items-center gap-3">
                    {item.photo_url ? <img src={item.photo_url} alt="" className="h-10 w-10 rounded-full object-cover" /> : <span className="text-2xl">{item.avatar || "👤"}</span>}
                    <div>
                      <div className="font-extrabold text-sm">{item.full_name}</div>
                      <div className="text-xs text-muted-foreground">{item.academic_year}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span className="rounded-xl bg-emerald-500/10 px-2.5 py-1 text-emerald-600">حضر: {item.present_count || 0}</span>
                    <span className="rounded-xl bg-destructive/10 px-2.5 py-1 text-destructive">غاب: {item.absent_count || 0}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
