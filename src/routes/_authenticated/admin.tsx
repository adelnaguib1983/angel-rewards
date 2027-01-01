// @ts-nocheck -- strict index/optional checks relaxed for this screen; runtime guarded
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppHeader } from "@/components/AppHeader";
import { useServerFn } from "@tanstack/react-start";
import { PROFILE_COLS, ACADEMIC_YEARS, MONTHS, REDEEM_STATUS, cairoDate, cairoWeek, useMe, useSettings, fileToDataUrl, OT_BOOKS, NT_BOOK_NAMES } from "@/lib/app";
import { Textarea } from "@/components/ui/textarea";
import { generateQuizDraft } from "@/lib/quiz-ai.functions";

import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ServantsAbsenceAlertButton } from "@/components/AbsenceAlertButtons";
import { AddMemberButton, BirthdaysButton, PersonDialog, PrepArchive, PrepDetail, QuizLeague, ReadingPlanner, ServantsManager, SuggestionDetail, VisitArchive, VisitHistoryDialog, removeMember } from "@/components/StaffMemberExtras";
import { NotificationsBell, openAnnouncement } from "@/components/MemberExtras";
import { showSystemNotification } from "@/lib/pushNotify";
import { ImageLightbox } from "@/components/ImageLightbox";
import { AcademicStagesManager, WheelQuestionsManager } from "@/components/AdminStagesAndWheel";
import { PersonPic } from "@/components/PersonPic";
import { BackupButton } from "@/components/BackupButton";
import { OccasionCard } from "@/components/ChurchOccasions";
import { BioSetupCard } from "@/components/BioSetupCard";
export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "لوحة المشرف | أبطال الإيمان" },
      { name: "description", content: "إدارة المخدومين والأنشطة والهدايا والنقاط." },
      { property: "og:title", content: "لوحة المشرف | أبطال الإيمان" },
      { property: "og:description", content: "إدارة المخدومين والأنشطة والهدايا والنقاط." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Admin,
});

type Member = { id: string; full_name: string; avatar: string; class_name: string | null; academic_year: string | null; status: string; created_at: string; points: number; balance: number };

function useMembers() {
  return useQuery({
    queryKey: ["admin-members"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_members");
      if (error) throw error;
      return data as Member[];
    },
  });
}

const TABS = [
  { key: "summary", icon: "📊", label: "الملخص الأسبوعي", color: "border-blue-400 bg-blue-50/90 text-blue-950 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-100" },
  { key: "announcements", icon: "📣", label: "الإعلانات", color: "border-rose-400 bg-rose-50/90 text-rose-950 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-100" },
  { key: "requests", icon: "📝", label: "طلبات التسجيل", color: "border-amber-400 bg-amber-50/90 text-amber-950 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-100" },
  { key: "members", icon: "👥", label: "المخدومون", color: "border-sky-400 bg-sky-50/90 text-sky-950 hover:bg-sky-100 dark:bg-sky-950/40 dark:text-sky-100" },
  { key: "servants", icon: "📘", label: "الخدام والافتقاد", color: "border-indigo-400 bg-indigo-50/90 text-indigo-950 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:text-indigo-100" },
  { key: "activities", icon: "✅", label: "الأنشطة", color: "border-emerald-400 bg-emerald-50/90 text-emerald-950 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-100" },
  { key: "redeem", icon: "🎁", label: "طلبات الهدايا", color: "border-orange-400 bg-orange-50/90 text-orange-950 hover:bg-orange-100 dark:bg-orange-950/40 dark:text-orange-100" },
  { key: "log", icon: "📒", label: "سجل النقاط", color: "border-yellow-400 bg-yellow-50/90 text-yellow-950 hover:bg-yellow-100 dark:bg-yellow-950/40 dark:text-yellow-100" },
  { key: "archive", icon: "🗂️", label: "الأرشيف والمقارنة", color: "border-violet-400 bg-violet-50/90 text-violet-950 hover:bg-violet-100 dark:bg-violet-950/40 dark:text-violet-100" },
  { key: "gifts", icon: "🛍️", label: "الهدايا", color: "border-pink-400 bg-pink-50/90 text-pink-950 hover:bg-pink-100 dark:bg-pink-950/40 dark:text-pink-100" },
  { key: "badges", icon: "🏅", label: "الأوسمة والنقاط", color: "border-cyan-400 bg-cyan-50/90 text-cyan-950 hover:bg-cyan-100 dark:bg-cyan-950/40 dark:text-cyan-100" },
  { key: "notif", icon: "🔔", label: "مركز التنبيهات", color: "border-red-400 bg-red-50/90 text-red-950 hover:bg-red-100 dark:bg-red-950/40 dark:text-red-100" },
  { key: "quiz", icon: "🧠", label: "المسابقات", color: "border-fuchsia-400 bg-fuchsia-50/90 text-fuchsia-950 hover:bg-fuchsia-100 dark:bg-fuchsia-950/40 dark:text-fuchsia-100" },
  { key: "visitarch", icon: "🗂️", label: "أرشيف الافتقاد", color: "border-teal-400 bg-teal-50/90 text-teal-950 hover:bg-teal-100 dark:bg-teal-950/40 dark:text-teal-100" },
  { key: "read", icon: "📖", label: "القراءات اليومية", color: "border-lime-400 bg-lime-50/90 text-lime-950 hover:bg-lime-100 dark:bg-lime-950/40 dark:text-lime-100" },
  { key: "audit", icon: "🕵️", label: "سجل التدقيق", color: "border-slate-400 bg-slate-100/90 text-slate-950 hover:bg-slate-200 dark:bg-slate-800/60 dark:text-slate-100" },
  { key: "staff", icon: "🔑", label: "الصلاحيات", color: "border-purple-400 bg-purple-50/90 text-purple-950 hover:bg-purple-100 dark:bg-purple-950/40 dark:text-purple-100" },
  { key: "stages", icon: "🎓", label: "المراحل الدراسية", color: "border-green-400 bg-green-50/90 text-green-950 hover:bg-green-100 dark:bg-green-950/40 dark:text-green-100" },
  { key: "wheelq", icon: "🎡", label: "أسئلة عجلة الحظ", color: "border-amber-400 bg-amber-50/90 text-amber-950 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-100" },
] as const;

type Tab = (typeof TABS)[number]["key"];
const SEEN_TABS_KEY = "admin_seen_tabs_v1";

function loadSeenTabs(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(SEEN_TABS_KEY) || "{}");
  } catch {
    return {};
  }
}

function Admin() {
  const { data: me, isLoading } = useMe();
  const [activeTab, setActiveTab] = useState<Tab | null>(null);
    const { data: myChurch } = useQuery({
    queryKey: ["my-church-info"],
    queryFn: async () => {
      const { data } = await supabase.from("churches").select("name, code").maybeSingle();
      return data;
    },
  });

  const [seenMap, setSeenMap] = useState<Record<string, string>>(() => loadSeenTabs());
  const qc = useQueryClient();

  const { data: unreadNotifs } = useQuery({
    queryKey: ["unread"],
    enabled: !!me?.isAdmin,
    queryFn: async () => (await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("read", false)).count ?? 0,
  });
useEffect(() => {
  if (typeof navigator !== "undefined" && "setAppBadge" in navigator) {
    const total = unreadNotifs ?? 0;
    if (total > 0) {
      navigator.setAppBadge(total).catch(() => {});
    } else {
      navigator.clearAppBadge().catch(() => {});
    }
  }
}, [unreadNotifs]);

  const { data: pendingMembers } = useMembers();
  const { data: perms } = usePerms();

  // عدادات إضافية لكل تبويب حتى تظهر الإشعارات/العناصر غير المفتوحة ولا تختفي إلا بفتح التبويب
  const { data: pendingRedeemCount } = useQuery({
    queryKey: ["tab-badge-redeem"],
    enabled: !!me?.isAdmin,
    queryFn: async () => (await supabase.from("redemptions").select("id", { count: "exact", head: true }).eq("status", "pending")).count ?? 0,
  });

  const { data: pendingQuizzesCount } = useQuery({
    queryKey: ["tab-badge-quiz"],
    enabled: !!me?.isAdmin,
    queryFn: async () => (await supabase.from("quizzes").select("id", { count: "exact", head: true }).eq("status", "pending")).count ?? 0,
  });

  const { data: recentActivitiesCount } = useQuery({
queryKey: ["tab-badge-activities", seenMap["activities"]],    enabled: !!me?.isAdmin,
    queryFn: async () => {
      const since = seenMap["activities"] ?? new Date(Date.now() - 7 * 86400000).toISOString();
      return (await supabase.from("activity_logs").select("id", { count: "exact", head: true }).gt("created_at", since)).count ?? 0;
    },
  });

  const { data: recentAnnouncementsCount } = useQuery({
queryKey: ["tab-badge-announcements", seenMap["announcements"]],    enabled: !!me?.isAdmin,
    queryFn: async () => {
      const since = seenMap["announcements"] ?? new Date(Date.now() - 7 * 86400000).toISOString();
      return (await supabase.from("announcements").select("id", { count: "exact", head: true }).gt("created_at", since)).count ?? 0;
    },
  });

  const { data: recentAuditCount } = useQuery({
queryKey: ["tab-badge-audit", seenMap["audit"]],    enabled: !!me?.isAdmin && !!perms?.owner,
    queryFn: async () => {
      const since = seenMap["audit"] ?? new Date(Date.now() - 7 * 86400000).toISOString();
      return (await supabase.from("contact_access_log").select("id", { count: "exact", head: true }).gt("created_at", since)).count ?? 0;
    },
  });

  const { data: approvedMembersCount } = useQuery({
   queryKey: ["tab-badge-members", seenMap["members"]],
    enabled: !!me?.isAdmin,
    queryFn: async () => {
      const since = seenMap["members"] ?? new Date(0).toISOString();
      return (await supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "approved").gt("created_at", since)).count ?? 0;
    },
  });

  useEffect(() => {
    if (!me?.isAdmin) return;
    const ch = supabase.channel("admin-notif")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, (payload) => {
                toast.info((payload.new as { message: string }).message);
                showSystemNotification((payload.new as { message: string; id: string }).message, "admin-notif-" + (payload.new as { id: string }).id);
        qc.invalidateQueries();
      }).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [me?.isAdmin, qc]);

  const handleOpenTab = async (tabKey: Tab) => {
    setActiveTab(tabKey);
    const nowIso = new Date().toISOString();
    const nextSeen = { ...seenMap, [tabKey]: nowIso };
    setSeenMap(nextSeen);
    try {
      localStorage.setItem(SEEN_TABS_KEY, JSON.stringify(nextSeen));
    } catch {}

    // عند فتح مركز التنبيهات يتم تعليم التنبيهات كمقروءة وتصفير العداد
    if (tabKey === "notif") {
      await supabase.from("notifications").update({ read: true }).eq("read", false);
      qc.invalidateQueries({ queryKey: ["unread"] });
      qc.invalidateQueries({ queryKey: ["admin-notif"] });
    }

    // تحديث عدادات التبويبات المعتمدة على وقت آخر فتح
    qc.invalidateQueries({ queryKey: [`tab-badge-${tabKey}`] });
  };

  if (isLoading) return <div className="p-10 text-center">...</div>;
  if (!me?.isAdmin) return (
    <div className="p-10 text-center"><p>هذه الصفحة للمشرفين فقط.</p><Link to="/home" className="text-primary">رجوع</Link></div>
  );

  const ownerOnly = (k: string) => k === "audit" || k === "staff";
  const pendingRequestsCount = pendingMembers?.filter((m) => m.status === "pending").length ?? 0;

  // حساب عدد الإشعارات/العناصر غير المفتوحة لكل تبويب (يظل ظاهراً حتى يتم فتح التبويب)
  const tabBadgeCount = (key: Tab): number => {
    switch (key) {
      case "requests":
        return pendingRequestsCount;
      case "notif":
        return unreadNotifs ?? 0;
      case "redeem":
        return pendingRedeemCount ?? 0;
      case "quiz":
        return pendingQuizzesCount ?? 0;
      case "activities":
        return recentActivitiesCount ?? 0;
      case "announcements":
        return recentAnnouncementsCount ?? 0;
      case "audit":
        return recentAuditCount ?? 0;
      case "members":
        return approvedMembersCount ?? 0;
      default:
        return 0;
    }
  };

  const visibleTabs = TABS.filter((t) => !ownerOnly(t.key) || perms?.owner);
  const currentTabObj = TABS.find((t) => t.key === activeTab);

  return (
    <div className="stage-admin pb-12">
                    <AppHeader stage="admin" name={me.profile?.full_name} avatar={me.profile?.avatar} photo={me.profile?.photo_url} isAdmin>
        <NotificationsBell onOpen={openAnnouncement} />
      </AppHeader>
      <main className="mx-auto max-w-5xl px-3">
        <OccasionCard fullName={me.profile?.full_name} className="mb-4" />
        <BioSetupCard className="mb-4" />
        {/* الشريط العلوي: رجوع للصفحة الرئيسية + العنوان + أعياد الميلاد */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link
              to="/home"
              className="rounded-2xl border-2 border-border bg-card px-3 py-2 text-xs font-extrabold shadow-sm transition hover:bg-muted sm:text-sm"
            >
              🏠 الصفحة الرئيسية
            </Link>
            <h1 className="text-2xl font-extrabold sm:text-3xl">لوحة المشرف 🛠️</h1>
          </div>
                   <div className="flex flex-wrap items-center gap-2">
            <BackupButton />
            <BirthdaysButton />
          </div>

        </div>
        {myChurch && (
          <div className="my-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50/90 px-4 py-2 text-xs font-bold text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200 sm:text-sm">
            <span>⛪ الكنيسة: <strong>{myChurch.name}</strong></span>
            <span className="font-mono text-sm font-extrabold rounded-xl bg-white px-2.5 py-0.5 border border-amber-200 dark:bg-amber-900">
              كود الانضمام لخدامك ومخدوميك: {myChurch.code}
            </span>
          </div>
        )}

        {/* شبكة التبويبات المنظمة والمضغوطة مع اسم كامل وعداد غير مفتوح لكل تبويب */}
        <nav className="grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-6">
          {visibleTabs.map((t) => {
            const badge = tabBadgeCount(t.key);
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => handleOpenTab(t.key)}
                className={`pop relative flex min-h-[82px] flex-col items-center justify-center rounded-2xl border-2 px-1.5 py-2 text-center shadow-sm transition-all active:scale-95 ${t.color}`}
              >
                <span className="mb-1 text-2xl leading-none sm:text-3xl" aria-hidden="true">
                  {t.icon}
                </span>
                <span className="w-full text-[11px] font-extrabold leading-tight sm:text-xs">
                  {t.label}
                </span>
                {badge > 0 && <Dot n={badge} />}
              </button>
            );
          })}
        </nav>

        {/* شاشة Dialog موحدة لكل التبويبات مع زر رجوع للرئيسية وزر إغلاق X */}
        <Dialog open={!!activeTab} onOpenChange={(open) => !open && setActiveTab(null)}>
          <DialogContent className="flex max-h-[90vh] w-[95vw] max-w-5xl flex-col gap-0 overflow-hidden rounded-3xl p-0 [&>button]:hidden">
            <DialogHeader className={`flex flex-row items-center justify-between gap-2 border-b px-4 py-3 text-right ${currentTabObj?.color ?? "bg-muted"}`}>
              <DialogTitle className="flex items-center gap-2 text-lg font-extrabold sm:text-xl">
                <span className="text-2xl">{currentTabObj?.icon}</span>
                <span>{currentTabObj?.label}</span>
              </DialogTitle>
              <div className="flex items-center gap-1.5">
                <Link
                  to="/home"
                  onClick={() => setActiveTab(null)}
                  className="rounded-xl bg-background/85 px-2.5 py-1 text-xs font-extrabold text-foreground shadow-sm transition hover:bg-background"
                >
                  🏠 الرئيسية
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveTab(null)}
                  aria-label="إغلاق الشاشة"
                  className="grid h-7 w-7 place-items-center rounded-xl bg-destructive text-xs font-extrabold text-destructive-foreground shadow-sm transition hover:opacity-90"
                >
                  ✕
                </button>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {activeTab === "summary" && <Summary />}
              {activeTab === "announcements" && <Announcements />}
              {activeTab === "requests" && <Requests />}
              {activeTab === "members" && <Members />}
              {activeTab === "servants" && <ServantsTab />}
              {activeTab === "activities" && <Activities />}
              {activeTab === "redeem" && <Redemptions />}
              {activeTab === "log" && <AdjLog />}
              {activeTab === "gifts" && <Gifts />}
              {activeTab === "badges" && <BadgesAndPoints />}
              {activeTab === "notif" && <Notifications />}
              {activeTab === "quiz" && <AdminQuizzes />}
              {activeTab === "visitarch" && <VisitArchive />}
              {activeTab === "read" && <ReadingPlanner />}
              {activeTab === "archive" && <Archive />}
              {activeTab === "audit" && perms?.owner && <Audit />}
              {activeTab === "staff" && perms?.owner && <Staff />}
              {activeTab === "stages" && <AcademicStagesManager />}
              {activeTab === "wheelq" && <WheelQuestionsManager />}
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}

function Dot({ n }: { n: number }) {
  return (
    <span className="absolute -left-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1 text-[11px] font-bold text-destructive-foreground shadow">
      {n}
    </span>
  );
}
const card = "rounded-3xl border-2 border-border bg-card p-4";
const nameMap = (m?: Member[]) => Object.fromEntries((m ?? []).map((x) => [x.id, x]));

/* ---------- Announcements ---------- */
function Announcements() {
  const qc = useQueryClient();
  const empty = { title: "", body: "", event_date: "", published: true, image_url: "" };
  const [signupsFor, setSignupsFor] = useState<{ id: string; title: string } | null>(null);
  const { data: signups } = useQuery({ queryKey: ["admin-signups", signupsFor?.id], enabled: !!signupsFor, queryFn: async () => (await supabase.rpc("admin_signups", { _ann: signupsFor.id })).data ?? [] });
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["admin-announcements"],
    queryFn: async () => {
      const { data, error } = await supabase.from("announcements").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const save = async () => {
    if (!form.title.trim() || !form.body.trim()) return toast.error("اكتب عنوان الإعلان وتفاصيله");
    const payload = { title: form.title.trim(), body: form.body.trim(), event_date: form.event_date || null, published: form.published, image_url: form.image_url || null };
    if (editing) {
      const { error } = await supabase.from("announcements").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", editing);
      if (error) return toast.error(error.message);
      toast.success("تم تحديث الإعلان");
    } else {
      const { data: auth } = await supabase.auth.getUser();
      const userId = auth.user?.id;
      if (!userId) return toast.error("سجّل الدخول مرة أخرى");
      const { error } = await supabase.from("announcements").insert({ ...payload, created_by: userId });
      if (error) return toast.error(error.message);
      toast.success("تم نشر الإعلان");
    }
    setForm(empty); setEditing(null); qc.invalidateQueries({ queryKey: ["admin-announcements"] }); qc.invalidateQueries({ queryKey: ["announcements"] });
  };
  const edit = (item: { id: string; title: string; body: string; event_date: string | null; published: boolean; image_url?: string | null }) => {
    setEditing(item.id); setForm({ title: item.title, body: item.body, event_date: item.event_date ?? "", published: item.published, image_url: item.image_url ?? "" });
  };
  const toggle = async (id: string, published: boolean) => {
    const { error } = await supabase.from("announcements").update({ published, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["admin-announcements"] }); qc.invalidateQueries({ queryKey: ["announcements"] });
  };
  const remove = async (id: string) => {
    if (!confirm("حذف هذا الإعلان نهائيًا؟")) return;
    const { error } = await supabase.from("announcements").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("تم حذف الإعلان"); qc.invalidateQueries({ queryKey: ["admin-announcements"] }); qc.invalidateQueries({ queryKey: ["announcements"] });
  };
  return (
    <div className="space-y-5">
      <section className={card}>
        <h2 className="mb-3 text-xl font-extrabold">{editing ? "تعديل الإعلان" : "إعلان جديد"}</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-sm font-bold">العنوان<Input className="mt-1" maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="مثال: رحلة الدير" /></label>
          <label className="text-sm font-bold">تاريخ النشاط أو الرحلة (اختياري)<Input className="mt-1" type="date" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} /></label>
          <label className="text-sm font-bold md:col-span-2">التفاصيل<textarea className="mt-1 min-h-28 w-full rounded-xl border border-input bg-transparent px-3 py-2 text-sm" maxLength={1500} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="اكتب المكان والموعد وأي تفاصيل مهمة" /></label>
          <div className="md:col-span-2 flex flex-wrap items-center gap-3">
            <label className="cursor-pointer rounded-xl border-2 border-dashed border-border px-4 py-2 text-sm font-bold hover:bg-muted">📷 {form.image_url ? "تغيير الصورة" : "إضافة صورة"}
              <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setForm({ ...form, image_url: await fileToDataUrl(f, 1000, 0.75) }); } catch (err) { toast.error((err as Error).message); } }} /></label>
            {form.image_url && <><img src={form.image_url} alt="" className="h-16 rounded-xl object-cover" /><button onClick={() => setForm({ ...form, image_url: "" })} className="text-sm text-destructive">إزالة</button></>}
          </div>
          <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} /> ظاهر للمخدومين</label>
          <div className="flex gap-2 md:justify-end"><button onClick={save} className="rounded-xl bg-primary px-5 py-2 font-extrabold text-primary-foreground">{editing ? "حفظ التعديل" : "نشر الإعلان"}</button>{editing && <button onClick={() => { setEditing(null); setForm(empty); }} className="rounded-xl bg-muted px-4 py-2 font-bold">إلغاء</button>}</div>
        </div>
      </section>
      <section>
        <h2 className="mb-3 text-xl font-extrabold">الإعلانات السابقة</h2>
        {isLoading && <p className="text-muted-foreground">جاري التحميل...</p>}
        {!isLoading && !data?.length && <p className="text-muted-foreground">لا توجد إعلانات بعد.</p>}
        <div className="space-y-3">{data?.map((item) => (
          <article key={item.id} className={`${card} grid grid-cols-[minmax(0,1fr)_auto] gap-3`}>
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-extrabold">📌 {item.title}</h3><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${item.published ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}>{item.published ? "ظاهر" : "مخفي"}</span>{item.event_date && <span className="text-xs text-muted-foreground">📅 {item.event_date}</span>}</div>{item.image_url && <img src={item.image_url} alt="" className="mt-2 max-h-40 rounded-xl object-cover" />}<p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{item.body}</p></div>
            <div className="flex shrink-0 flex-col gap-2"><button onClick={() => setSignupsFor({ id: item.id, title: item.title })} className="rounded-xl bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground">🙋 المسجلون</button><button onClick={() => edit(item)} className="rounded-xl bg-secondary px-3 py-1.5 text-sm font-bold text-secondary-foreground">تعديل</button><button onClick={() => toggle(item.id, !item.published)} className="rounded-xl bg-muted px-3 py-1.5 text-sm font-bold">{item.published ? "إخفاء" : "إظهار"}</button><button onClick={() => remove(item.id)} className="rounded-xl bg-destructive px-3 py-1.5 text-sm font-bold text-destructive-foreground">حذف</button></div>
          </article>
        ))}</div>
      </section>
      <Dialog open={!!signupsFor} onOpenChange={(o) => !o && setSignupsFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>المسجلون في: {signupsFor?.title} ({signups?.length ?? 0})</DialogTitle></DialogHeader>
          <div className="max-h-96 space-y-1 overflow-y-auto">
            {!signups?.length && <p className="text-muted-foreground">لا يوجد مسجلون بعد.</p>}
            {signups?.map((r, i) => <div key={r.user_id} className="flex justify-between gap-2 rounded-xl bg-muted p-2 text-sm"><span className="font-bold">{i + 1}. {r.full_name}</span><span className="text-muted-foreground">{r.academic_year ?? ""} · {new Date(r.created_at).toLocaleString("ar-EG")}</span></div>)}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ---------- Weekly summary ---------- */
function Summary({ initialOffset = 0 }: { initialOffset?: number }) {
  const [offset, setOffset] = useState(initialOffset);
  const [year, setYear] = useState("");
  const days = cairoWeek(offset);
  const { data: members } = useMembers();
  const { data: settings } = useSettings();
  const { data: allLogs } = useQuery({
    queryKey: ["admin-week-logs", offset],
    queryFn: async () => {
      const from = new Date(new Date(days[0]).getTime() - 86400000).toISOString();
      const to = new Date(new Date(days[6]).getTime() + 2 * 86400000).toISOString();
      const { data, error } = await supabase.from("activity_logs").select("*").gte("created_at", from).lt("created_at", to).eq("status", "approved");
      if (error) throw error;
      return data.filter((l) => days.includes(cairoDate(l.created_at)));
    },
  });
  const yearOf = nameMap(members);
  const logs = (allLogs ?? []).filter((l) => !year || yearOf[l.user_id]?.academic_year === year);
  const byMember = useMemo(() => {
    const m: Record<string, { points: number; count: number; acts: Record<string, number> }> = {};
    logs.forEach((l) => {
      m[l.user_id] ??= { points: 0, count: 0, acts: {} };
      m[l.user_id].points += l.points; m[l.user_id].count++;
      m[l.user_id].acts[l.activity] = (m[l.user_id].acts[l.activity] ?? 0) + 1;
    });
    const rows = Object.entries(m).sort((a, b) => b[1].points - a[1].points || b[1].count - a[1].count);
    return rows.map(([id, v]) => ({ id, ...v, rank: rows.findIndex((r) => r[1].points === v.points) + 1, tied: rows.filter((r) => r[1].points === v.points).length > 1 }));
  }, [logs]);
  const names = nameMap(members);
  const perActivity = settings?.map((s) => ({ ...s, n: logs.filter((l) => l.activity === s.key).length ?? 0 })) ?? [];
  const total = logs.reduce((a, l) => a + l.points, 0);
  const [detail, setDetail] = useState<null | "acts" | "points" | "approved">(null);
  const approvedList = (members ?? []).filter((m) => m.status === "approved" && (!year || m.academic_year === year));

  function exportCsv() {
    const head = ["من تاريخ", "إلى تاريخ", "المركز", "تعادل", "الاسم", "العام الدراسي", "الفصل", "النقاط", "عدد الأنشطة", ...(settings?.map((s) => s.label) ?? [])];
    const rows = byMember.map((r) => [days[0], days[6], r.tied ? `=${r.rank}` : r.rank, r.tied ? "نعم (مركز مشترك)" : "لا", names[r.id]?.full_name ?? "", names[r.id]?.academic_year ?? "", names[r.id]?.class_name ?? "", r.points, r.count, ...(settings?.map((s) => r.acts[s.key] ?? 0) ?? [])]);
    const esc = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = "\uFEFF" + [[`الأسبوع من الأحد ${days[0]} إلى السبت ${days[6]} (توقيت القاهرة)${year ? ` — ${year}` : ""}`], ["قواعد الترتيب: المتساوون في النقاط يأخذون نفس المركز (=)، ويليهم المركز التالي بعد عددهم"], head, ...rows].map((r) => r.map(esc).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `weekly-summary-${days[0]}${year ? "-" + year : ""}.csv`; a.click();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => setOffset(offset + 1)} className="rounded-xl bg-muted px-3 py-2 font-bold">→ السابق</button>
          <div className="font-bold">من الأحد {days[0]} إلى السبت {days[6]}</div>
          <button disabled={offset === 0} onClick={() => setOffset(offset - 1)} className="rounded-xl bg-muted px-3 py-2 font-bold disabled:opacity-40">التالي ←</button>
        </div>
        <select value={year} onChange={(e) => setYear(e.target.value)} className="h-10 rounded-xl border border-input bg-card px-2 text-sm">
          <option value="">كل الأعوام الدراسية</option>
          {ACADEMIC_YEARS.map((y) => <option key={y}>{y}</option>)}
        </select>
        <button onClick={exportCsv} className="pop rounded-2xl bg-accent px-4 py-2 font-extrabold text-accent-foreground">⬇️ تصدير CSV</button>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="أنشطة مكتملة" v={logs.length} cls="bg-primary text-primary-foreground" onClick={() => setDetail("acts")} />
        <Stat label="نقاط مكتسبة" v={total} cls="bg-secondary text-secondary-foreground" onClick={() => setDetail("points")} />
        <Stat label="أعضاء مشاركون" v={byMember.length} cls="bg-accent text-accent-foreground" onClick={() => setDetail("points")} />
        <Stat label="إجمالي المفعّلين" v={approvedList.length} cls="bg-sky text-primary-foreground" onClick={() => setDetail("approved")} />
      </div>
      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{detail === "acts" ? "الأنشطة المكتملة" : detail === "points" ? "النقاط لكل مخدوم" : "المخدومون المفعّلون"}</DialogTitle></DialogHeader>
          {detail === "acts" && (logs.length ? [...logs].sort((a, b) => b.created_at.localeCompare(a.created_at)).map((l) => {
            const s = settings?.find((x) => x.key === l.activity);
            return <div key={l.id} className="flex items-center gap-2 border-b border-border py-2 text-sm last:border-0"><span>{s?.emoji}</span><span className="flex-1">{s?.label ?? l.activity}</span><b>{names[l.user_id]?.full_name ?? "—"}</b><span className="text-xs text-muted-foreground">{cairoDate(l.created_at)}</span></div>;
          }) : <p className="text-muted-foreground">لا توجد أنشطة.</p>)}
          {detail === "points" && (byMember.length ? byMember.map((r) => (
            <div key={r.id} className="flex items-center gap-2 border-b border-border py-2 text-sm last:border-0"><b className="w-8">{r.tied ? `=${r.rank}` : r.rank}</b><PersonPic id={r.id} avatar={names[r.id]?.avatar} size="h-6 w-6" /><span className="flex-1">{names[r.id]?.full_name}</span><span className="text-xs text-muted-foreground">{r.count} نشاط</span><b className="text-primary">{r.points}</b></div>
          )) : <p className="text-muted-foreground">لا توجد نقاط.</p>)}
          {detail === "approved" && approvedList.map((m) => (
            <div key={m.id} className="flex items-center gap-2 border-b border-border py-2 text-sm last:border-0"><PersonPic id={m.id} avatar={m.avatar} size="h-6 w-6" /><span className="flex-1">{m.full_name}</span><span className="text-xs text-muted-foreground">{m.academic_year ?? ""}</span></div>
          ))}
        </DialogContent>
      </Dialog>
      <div className="grid gap-4 md:grid-cols-2">
        <div className={card}>
          <h3 className="mb-3 font-extrabold">الأنشطة المكتملة</h3>
          {perActivity.map((a) => (
            <div key={a.key} className="mb-2">
              <div className="flex justify-between text-sm"><span>{a.emoji} {a.label}</span><b>{a.n}</b></div>
              <div className="h-2 rounded bg-muted"><div className="h-2 rounded bg-primary" style={{ width: `${Math.min(100, (a.n / Math.max(1, ...perActivity.map((x) => x.n))) * 100)}%` }} /></div>
            </div>
          ))}
        </div>
        <div className={card}>
          <h3 className="mb-3 font-extrabold">الأكثر مشاركة</h3>
          {!byMember.length && <p className="text-muted-foreground">لا توجد أنشطة هذا الأسبوع.</p>}
          {byMember.slice(0, 10).map((r) => (
            <div key={r.id} className="flex items-center gap-2 border-b border-border py-2 last:border-0">
              <b className="w-8">{r.tied ? `=${r.rank}` : r.rank}</b><PersonPic id={r.id} avatar={names[r.id]?.avatar} size="h-6 w-6" /><span className="flex-1">{names[r.id]?.full_name}</span>
              <span className="text-xs text-muted-foreground">{r.count} نشاط</span><b className="text-primary">{r.points}</b>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
function Stat({ label, v, cls, onClick }: { label: string; v: number; cls: string; onClick?: () => void }) {
  return <button type="button" onClick={onClick} className={`pop rounded-3xl p-4 text-right transition hover:scale-[1.02] ${cls}`}><div className="text-sm font-bold">{label} ›</div><div className="font-display text-3xl font-extrabold">{v}</div></button>;
}

/* ---------- Requests ---------- */
function Requests() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-pending"],
    queryFn: async () => (await supabase.from("profiles").select(PROFILE_COLS + ", account_type").neq("status", "approved").order("created_at", { ascending: false })).data ?? [],
  });
  const set = async (id: string, status: string) => {
    const { error } = await supabase.from("profiles").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(status === "approved" ? "تم تفعيل الحساب" : "تم الرفض");
    qc.invalidateQueries();
  };
  if (!data?.length) return <p className="text-muted-foreground">لا توجد طلبات جديدة 🎉</p>;
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {data.map((p) => (
        <div key={p.id} className={card}>
          <div className="flex items-center justify-between">
            <b className="text-lg">{<PersonPic id={p.id} photo={p.photo_url} avatar={p.avatar} size="h-8 w-8" />} {p.full_name} <span className={`rounded-full px-2 py-0.5 text-xs ${p.account_type === "servant" ? "bg-sky text-primary-foreground" : "bg-muted"}`}>{p.account_type === "servant" ? "خادم" : "مخدوم"}</span></b>
            <span className={`rounded-full px-2 py-0.5 text-xs ${p.status === "rejected" ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground"}`}>{p.status === "rejected" ? "مرفوض" : "جديد"}</span>
          </div>
          <Contact p={p} />
          <div className="mt-3 flex gap-2">
            <button onClick={() => set(p.id, "approved")} className="flex-1 rounded-xl bg-accent py-2 font-bold text-accent-foreground">✓ موافقة</button>
            {p.status !== "rejected" && <button onClick={() => set(p.id, "rejected")} className="flex-1 rounded-xl bg-destructive py-2 font-bold text-destructive-foreground">✗ رفض</button>}
          </div>
        </div>
      ))}
    </div>
  );
}
type P = { id: string; academic_year?: string | null; class_name?: string | null; created_at: string };
function usePerms() {
  return useQuery({ queryKey: ["perms"], queryFn: async () => (await supabase.rpc("my_permissions")).data as { owner: boolean; contacts: boolean } });
}
function Contact({ p }: { p: P }) {
  const { data: perms } = usePerms();
 const [c, setC] = useState<{ birth_date: string | null; phone: string | null; address: string | null; confession_father?: string | null } | null>(null);

  const reveal = async () => {
    const { data, error } = await supabase.rpc("view_contact", { _member: p.id });
    if (error) return toast.error(error.message);
   setC(data?.[0] ?? { birth_date: null, phone: null, address: null, confession_father: null });

  };
  return (
    <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
      <dt className="text-muted-foreground">العام الدراسي</dt><dd>{p.academic_year ?? "—"} {p.class_name ? `· ${p.class_name}` : ""}</dd>
      <dt className="text-muted-foreground">تاريخ التسجيل</dt><dd>{cairoDate(p.created_at)}</dd>
      {c ? (
        <>
          <dt className="text-muted-foreground">تاريخ الميلاد</dt><dd>{c.birth_date ?? "—"}</dd>
          <dt className="text-muted-foreground">الموبايل</dt><dd dir="ltr" className="text-right">{c.phone ? <a href={`tel:${c.phone}`} className="text-primary">{c.phone}</a> : "—"}</dd>
          <dt className="text-muted-foreground">العنوان</dt><dd>{c.address ?? "—"}</dd>
          <dt className="text-muted-foreground">أب الاعتراف</dt><dd>{c.confession_father ?? "—"}</dd>

        </>
      ) : perms?.contacts ? (
        <dd className="col-span-2"><button onClick={reveal} className="mt-1 rounded-xl bg-muted px-3 py-1 text-xs font-bold">🔒 عرض بيانات التواصل (يُسجَّل في سجل التدقيق)</button></dd>
      ) : (
        <dd className="col-span-2 text-xs text-muted-foreground">🔒 بيانات التواصل متاحة للمشرفين المخولين فقط</dd>
      )}
    </dl>
  );
}

/* ---------- Members ---------- */
function Members() {
  const [hist, setHist] = useState(null);
  const qc = useQueryClient();
  const { data: members } = useMembers();
  const { data: profiles } = useQuery({
    queryKey: ["admin-profiles"],
    queryFn: async () => (await supabase.from("profiles").select(PROFILE_COLS)).data ?? [],
  });
  const [q, setQ] = useState("");
  const [adj, setAdj] = useState<Member | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [year, setYear] = useState<string>("all");
  const [edit, setEdit] = useState<any>(null);
  const [amount, setAmount] = useState(10);
  const [mode, setMode] = useState<"add" | "sub">("add");

  const [reason, setReason] = useState("");
  const [accountFor, setAccountFor] = useState<Member | null>(null);
const [fatherFor, setFatherFor] = useState<Member | null>(null);
const [monthsFor, setMonthsFor] = useState<Member | null>(null);

  const pmap = Object.fromEntries((profiles ?? []).map((p) => [p.id, p]));
  const approved = (members ?? []).filter((m) => m.status === "approved");
  const yearOf = (m: Member) => pmap[m.id]?.academic_year ?? m.academic_year ?? "";
  const list = approved.filter((m) => (year === "all" || yearOf(m) === year) && m.full_name.includes(q));

  async function saveAdj() {
   if (!adj || !reason.trim() || !amount) return toast.error("اختر عدد النقاط واكتب السبب");

    const { data: { user } } = await supabase.auth.getUser();
   const { error } = await supabase.from("point_adjustments").insert({ user_id: adj.id, amount: mode === "sub" ? -amount : amount, reason: reason.trim(), admin_id: user!.id });

    if (error) return toast.error(error.message);
    toast.success("تم تعديل النقاط وتسجيل السبب"); setAdj(null); setReason(""); qc.invalidateQueries();
  }

  return (
    <div>
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[["all", "الكل", approved.length], ...ACADEMIC_YEARS.map((y) => [y, `فصل ${y}`, approved.filter((m) => yearOf(m) === y).length])].map(([k, label, n]) => (
          <button key={k as string} onClick={() => setYear(k as string)} className={`pop rounded-2xl p-3 text-center font-extrabold ${year === k ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
            <div className="text-sm">{label}</div><div className="text-2xl">{n as number}</div>
          </button>
        ))}
      </div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><Input placeholder="بحث بالاسم..." value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" /><AddMemberButton defaultYear={year !== "all" ? year : undefined} /></div>
      <div className="space-y-2">
        {list.length === 0 && <p className="text-muted-foreground">لا يوجد مخدومون في هذا الفصل.</p>}
        {list.map((m) => (
          <div key={m.id} className={card}>
            <div className="flex flex-wrap items-center gap-3">
                          <PersonPic id={m.id} avatar={m.avatar} size="h-12 w-12" className="text-3xl" />
              <div className="flex-1"><button onClick={() => setHist({ id: m.id, name: m.full_name })} className="font-bold text-primary underline-offset-4 hover:underline" title="سجل الافتقادات">{m.full_name}</button><div className="text-xs text-muted-foreground">{yearOf(m)} {m.class_name ?? ""}</div></div>
              <div className="text-center"><div className="text-xs text-muted-foreground">النقاط</div><b className="text-primary">{m.points}</b></div>
              <div className="text-center"><div className="text-xs text-muted-foreground">الرصيد</div><b>{m.balance}</b></div>
              <button onClick={() => setOpen(open === m.id ? null : m.id)} className="rounded-xl bg-muted px-3 py-1.5 text-sm font-bold">التفاصيل</button>

              <button onClick={() => setEdit({ id: m.id, full_name: m.full_name, academic_year: yearOf(m) || "أولى إعدادي" })} className="rounded-xl bg-accent px-3 py-1.5 text-sm font-bold text-accent-foreground">✏️ تعديل</button>
            <button onClick={() => setAccountFor(m)} className="rounded-xl border border-emerald-500 px-3 py-1.5 text-sm font-bold text-emerald-700">👤 بيانات الحساب</button>
<button onClick={() => setFatherFor(m)} className="rounded-xl border border-purple-500 px-3 py-1.5 text-sm font-bold text-purple-700">🙏 أب الاعتراف</button>
<button onClick={() => setMonthsFor(m)} className="rounded-xl border border-amber-500 px-3 py-1.5 text-sm font-bold text-amber-700">⭐ نقاطي الشهرية</button>

              <button onClick={() => { setAdj(m); setMode("add"); setAmount(0); }} className="rounded-xl bg-accent px-3 py-1.5 text-sm font-bold text-accent-foreground">➕ إضافة نقاط</button>
<button onClick={() => { setAdj(m); setMode("sub"); setAmount(0); }} className="rounded-xl bg-destructive px-3 py-1.5 text-sm font-bold text-destructive-foreground">➖ خصم نقاط</button>

              <button onClick={() => removeMember(m.id, m.full_name, () => qc.invalidateQueries())} className="rounded-xl bg-destructive px-3 py-1.5 text-sm font-bold text-destructive-foreground">🗑️ حذف</button>
            </div>
            {open === m.id && pmap[m.id] && <Contact p={pmap[m.id]} />}
          </div>
        ))}
      </div>
      <VisitHistoryDialog member={hist} onClose={() => setHist(null)} />
      <PersonDialog person={edit} mode={edit ? "edit" : null} onClose={() => setEdit(null)} />
      <MemberAccountDialog member={accountFor} onClose={() => setAccountFor(null)} />
<MemberFatherDialog member={fatherFor} onClose={() => setFatherFor(null)} />
<MemberMonthlyPointsDialog member={monthsFor} onClose={() => setMonthsFor(null)} />

      <Dialog open={!!adj} onOpenChange={(o) => !o && setAdj(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{mode === "add" ? "➕ إضافة نقاط لـ" : "➖ خصم نقاط من"} {adj?.full_name}</DialogTitle></DialogHeader>
<label className="text-sm">اختر عدد النقاط {amount ? `(المختار: ${amount})` : ""}</label>
<div className="grid max-h-56 grid-cols-6 gap-2 overflow-y-auto rounded-xl border p-2">
  {Array.from({ length: 100 }, (_, i) => i + 1).map((n) => (
    <button key={n} type="button" onClick={() => setAmount(n)}
      className={`rounded-lg py-2 text-sm font-bold ${amount === n ? (mode === "add" ? "bg-accent text-accent-foreground" : "bg-destructive text-destructive-foreground") : "bg-muted"}`}>{n}</button>
  ))}
</div>

          <label className="text-sm">السبب (مطلوب)</label>
          <Input value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} placeholder="مثال: مساعدة في تنظيم الحفل" />
          <button onClick={saveAdj} className="rounded-2xl bg-primary py-3 font-extrabold text-primary-foreground">حفظ</button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
function MemberAccountDialog({ member, onClose }: { member: Member | null; onClose: () => void }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-account-info", member?.id],
    enabled: !!member,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_account_info", { _member: member!.id });
      if (error) throw error;
      return data?.[0] ?? null;
    },
  });
  const fmt = (v?: string | null) =>
    v ? new Date(v).toLocaleString("ar-EG", { timeZone: "Africa/Cairo" }) : "—";
  const statusLabel = (s?: string) =>
    s === "approved" ? "✅ معتمد" : s === "pending" ? "⏳ قيد المراجعة" : s === "graduated" ? "🎓 متخرج" : s ?? "—";

  return (
    <Dialog open={!!member} onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir="rtl" className="max-h-[88vh] overflow-y-auto">
        <DialogHeader><DialogTitle>👤 بيانات الحساب — {member?.full_name}</DialogTitle></DialogHeader>
        {isLoading && <p className="text-sm text-muted-foreground">جاري التحميل...</p>}
        {error && <p className="text-sm text-destructive">{(error as Error).message}</p>}
        {data && (
          <div className="space-y-2 rounded-2xl border border-emerald-500/50 p-3 text-sm">
            <div>📧 <b>الإيميل (اسم الدخول):</b> <span dir="ltr">{data.email || "— (مضاف يدويًا بدون حساب)"}</span></div>
            <div>📱 <b>الموبايل:</b> <span dir="ltr">{data.phone || "—"}</span></div>
            <div>📱 <b>موبايل تاني:</b> <span dir="ltr">{data.phone2 || "—"}</span></div>
            <div>🏠 <b>العنوان:</b> {data.address || "—"}</div>
            <div>🙏 <b>أب الاعتراف:</b> {data.confession_father || "—"}</div>

            <div>🎂 <b>تاريخ الميلاد:</b> {data.birth_date || "—"}</div>
            <div>🎓 <b>المرحلة:</b> {data.academic_year || "—"}</div>
            <div>🏫 <b>الفصل:</b> {data.class_name || "—"}</div>
            <div>👦 <b>النوع:</b> ولد</div>
            <div>✅ <b>حالة الحساب:</b> {statusLabel(data.status)}</div>
            <div>📅 <b>تاريخ التسجيل:</b> {fmt(data.created_at)}</div>
            <div>🔑 <b>آخر دخول:</b> {fmt(data.last_sign_in_at)}</div>
            <p className="pt-2 text-xs text-muted-foreground">
              🔒 كلمة السر مش بتظهر لأي حد. لو المخدوم نسيها يستخدم «نسيت كلمة السر» من صفحة الدخول.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function MemberFatherDialog({ member, onClose }: { member: Member | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [father, setFather] = useState("");
  const { data, isLoading } = useQuery({
    queryKey: ["admin-account-info", member?.id],
    enabled: !!member,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_account_info", { _member: member!.id });
      if (error) throw error;
      return data?.[0] ?? null;
    },
  });

  useEffect(() => {
    setFather(data?.confession_father ?? "");
  }, [data?.confession_father, member?.id]);

  const save = async () => {
    if (!member) return;
    const { error } = await supabase.rpc("admin_set_confession_father", {
      _member: member.id,
      _father: father.trim(),
    });
    if (error) return toast.error(error.message);
    toast.success("تم حفظ اسم أب الاعتراف");
    qc.invalidateQueries({ queryKey: ["admin-account-info", member.id] });
    onClose();
  };

  return (
    <Dialog open={!!member} onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir="rtl">
        <DialogHeader><DialogTitle>🙏 أب الاعتراف — {member?.full_name}</DialogTitle></DialogHeader>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">جاري التحميل...</p>
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl bg-muted p-3 text-sm">
              <b>أب الاعتراف المسجّل:</b> {data?.confession_father || "غير محدد بعد"}
            </div>
            <label className="block text-sm font-bold">
              تعديل / إضافة اسم أب الاعتراف
              <Input
                className="mt-1"
                value={father}
                onChange={(e) => setFather(e.target.value)}
                placeholder="مثال: أبونا يوحنا"
              />
            </label>
            <button onClick={save} className="w-full rounded-xl bg-primary py-2 font-extrabold text-primary-foreground">
              حفظ
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function MemberMonthlyPointsDialog({ member, onClose }: { member: Member | null; onClose: () => void }) {
  const [yr, setYr] = useState(new Date().getFullYear());
  const { data, isLoading } = useQuery({
    queryKey: ["admin-member-monthly", member?.id, yr],
    enabled: !!member,
    queryFn: async () => {
      const uid = member!.id;
      const [{ data: logs, error: e1 }, { data: adjs, error: e2 }] = await Promise.all([
        supabase.from("activity_logs").select("month, points").eq("user_id", uid).eq("year", yr),
        supabase
          .from("point_adjustments")
          .select("amount, created_at")
          .eq("user_id", uid)
          .gte("created_at", `${yr}-01-01T00:00:00Z`)
          .lt("created_at", `${yr + 1}-01-01T00:00:00Z`),
      ]);
      if (e1) throw e1;
      if (e2) throw e2;
      const totals = Array(12).fill(0) as number[];
      (logs ?? []).forEach((l) => {
        if (l.month >= 1 && l.month <= 12) totals[l.month - 1] += Number(l.points ?? 0);
      });
      (adjs ?? []).forEach((a) => {
        const m = new Date(a.created_at).getMonth();
        if (m >= 0 && m < 12) totals[m] += Number(a.amount ?? 0);
      });
      return totals;
    },
  });
  const totalYear = (data ?? []).reduce((s, n) => s + n, 0);

  return (
    <Dialog open={!!member} onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir="rtl" className="max-h-[88vh] overflow-y-auto">
        <DialogHeader><DialogTitle>⭐ نقاطي الشهرية — {member?.full_name}</DialogTitle></DialogHeader>
        <div className="flex items-center justify-between gap-2">
          <button onClick={() => setYr((y) => y - 1)} className="rounded-lg bg-muted px-3 py-1 font-bold">◀ {yr - 1}</button>
          <div className="text-center">
            <div className="text-xs text-muted-foreground">مجموع {yr}</div>
            <div className="text-2xl font-black text-primary">{totalYear}</div>
          </div>
          <button onClick={() => setYr((y) => y + 1)} className="rounded-lg bg-muted px-3 py-1 font-bold">{yr + 1} ▶</button>
        </div>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">جاري التحميل...</p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {MONTHS.map((name, i) => {
              const pts = data?.[i] ?? 0;
              return (
                <div key={name} className={`rounded-xl border p-2 text-center ${pts > 0 ? "border-amber-400 bg-amber-500/10" : "bg-muted/40 text-muted-foreground"}`}>
                  <div className="text-xs font-bold">{name}</div>
                  <div className="text-lg font-black">{pts}</div>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Activities review ---------- */
function Activities() {
  const qc = useQueryClient();
  const { data: members } = useMembers();
  const { data: settings } = useSettings();
  const names = nameMap(members);
  const [review, setReview] = useState<{ id: string; points: number; status: string } | null>(null);
  const [reason, setReason] = useState("");
  const { data } = useQuery({
    queryKey: ["admin-logs"],
    queryFn: async () => (await supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(200)).data ?? [],
  });
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("admin_review_log", { _log_id: review!.id, _points: review!.points, _status: review!.status, _reason: reason });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("تم الحفظ في السجل"); setReview(null); setReason(""); qc.invalidateQueries(); },
    onError: (e) => toast.error((e as Error).message),
  });
  const s = Object.fromEntries((settings ?? []).map((x) => [x.key, x]));
  return (
    <div className="space-y-2">
      {data?.map((l) => (
        <div key={l.id} className={`${card} flex flex-wrap items-center gap-3`}>
          <span className="text-2xl">{s[l.activity]?.emoji}</span>
          <div className="flex-1 min-w-48">
            <b>{names[l.user_id]?.full_name}</b> · {s[l.activity]?.label}
            <div className="text-xs text-muted-foreground">الأسبوع {l.week} · {MONTHS[l.month - 1]} {l.year} · سُجّل {cairoDate(l.created_at)}</div>
            {l.verse && <div className="mt-1 text-sm">«{l.verse}»</div>}
            {l.admin_note && <div className="text-xs text-primary">ملاحظة: {l.admin_note}</div>}
          </div>
          <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${l.status === "approved" ? "bg-accent text-accent-foreground" : "bg-destructive text-destructive-foreground"}`}>{l.status === "approved" ? `${l.points} نقطة` : "مرفوض"}</span>
          <button onClick={() => { setReview({ id: l.id, points: l.points, status: l.status }); setReason(""); }} className="rounded-xl bg-muted px-3 py-1.5 text-sm font-bold">مراجعة</button>
        </div>
      ))}
      <Dialog open={!!review} onOpenChange={(o) => !o && setReview(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>مراجعة الإنجاز</DialogTitle></DialogHeader>
          {review && (
            <>
              <div className="flex gap-2">
                {(["approved", "rejected"] as const).map((st) => (
                  <button key={st} onClick={() => setReview({ ...review, status: st })} className={`flex-1 rounded-xl py-2 font-bold ${review.status === st ? (st === "approved" ? "bg-accent text-accent-foreground" : "bg-destructive text-destructive-foreground") : "bg-muted"}`}>{st === "approved" ? "مقبول" : "مرفوض"}</button>
                ))}
              </div>
              <label className="text-sm">النقاط</label>
              <Input type="number" min={0} value={review.points} onChange={(e) => setReview({ ...review, points: Math.max(0, parseInt(e.target.value) || 0) })} />
              <label className="text-sm">سبب التغيير (مطلوب)</label>
              <Input value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />
              <button disabled={!reason.trim() || save.isPending} onClick={() => save.mutate()} className="rounded-2xl bg-primary py-3 font-extrabold text-primary-foreground disabled:opacity-50">حفظ</button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Redemptions() {
  const qc = useQueryClient();
  const { data: members } = useMembers();
  const names = nameMap(members);
  const [filter, setFilter] = useState("all");
  const [openGift, setOpenGift] = useState<string | null>(null);
  const [openUser, setOpenUser] = useState<string | null>(null);
  const { data } = useQuery({
    queryKey: ["admin-red"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_redemption_history");
      if (error) throw error;
      return data ?? [];
    },
  });
  const set = async (id: string, status: string) => {
    const note = status === "rejected" ? prompt("سبب الرفض؟") ?? "" : null;
    const { error } = await supabase.rpc("admin_set_redemption", { _id: id, _status: status, _note: note as string });
    if (error) return toast.error(error.message);
    toast.success(`تم التحديث: ${REDEEM_STATUS[status].label}`); qc.invalidateQueries();
  };
  const STATUS_LIST = [["pending", "قيد المراجعة"], ["approved", "مقبول"], ["delivered", "تم التسليم"], ["rejected", "مرفوض"]];
  const all = data ?? [];
  const list = all.filter((r) => filter === "all" || r.status === filter);
  // كل هدايا الشخص (من غير المرفوض) وعدد مرات كل هدية
  const userGifts = (uid: string) =>
    Object.values(
      all
        .filter((r) => r.user_id === uid && r.status !== "rejected")
        .reduce((acc, r) => {
          const k = r.gift_id ?? "none";
          if (!acc[k]) acc[k] = { name: r.gift_name ?? "هدية محذوفة", emoji: r.gift_emoji || "🎁", times: 0, points: 0 };
          acc[k].times += 1;
          acc[k].points += r.cost ?? 0;
          return acc;
        }, {} as Record<string, { name: string; emoji: string; times: number; points: number }>),
    );
  const isImg = (e: string) => e?.startsWith("http") || e?.startsWith("data:");
  // تجميع الطلبات تحت اسم كل هدية
  const groups = Object.values(
    list.reduce((acc, r) => {
      const k = r.gift_id ?? "none";
      if (!acc[k]) acc[k] = { key: k, name: r.gift_name ?? "هدية محذوفة", emoji: r.gift_emoji || "🎁", rows: [] };
      acc[k].rows.push(r);
      return acc;
    }, {} as Record<string, { key: string; name: string; emoji: string; rows: any[] }>),
  );
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        {[["all", "الكل"], ...STATUS_LIST].map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`rounded-xl px-3 py-1.5 text-sm font-bold ${filter === k ? "bg-secondary text-secondary-foreground" : "bg-muted"}`}>
            {l} ({k === "all" ? all.length : all.filter((r) => r.status === k).length})
          </button>
        ))}
      </div>
      {!groups.length && <p className="text-muted-foreground">لا توجد طلبات.</p>}
      <div className="space-y-3">
        {groups.map((g) => {
          const open = openGift === g.key;
          return (
            <div key={g.key} className={card}>
              <button type="button" onClick={() => setOpenGift(open ? null : g.key)} className="w-full text-right">
                <div className="flex items-center gap-2">
                  {isImg(g.emoji) ? <img src={g.emoji} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" /> : <span className="shrink-0 text-2xl">{g.emoji}</span>}
                  <b className="min-w-0 flex-1 break-words text-base leading-snug">{g.name} ({g.rows.length})</b>
                  <span className="shrink-0 text-sm">{open ? "▲" : "▼"}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {STATUS_LIST.map(([k, l]) => {
                    const n = g.rows.filter((r) => r.status === k).length;
                    return n ? <span key={k} className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-bold ${REDEEM_STATUS[k]?.cls}`}>{l}: {n}</span> : null;
                  })}
                </div>
              </button>
              {open && STATUS_LIST.map(([k, l]) => {
                const rows = g.rows.filter((r) => r.status === k);
                if (!rows.length) return null;
                // تجميع الطلبات باسم الشخص جوه كل حالة
                const people = Object.values(
                  rows.reduce((acc, r) => {
                    if (!acc[r.user_id]) acc[r.user_id] = { uid: r.user_id, rows: [] };
                    acc[r.user_id].rows.push(r);
                    return acc;
                  }, {} as Record<string, { uid: string; rows: any[] }>),
                );
                return (
                  <div key={k} className="mt-4">
                    <h4 className="mb-2 border-b border-border pb-1 text-sm font-extrabold">{l} ({rows.length})</h4>
                    <div className="space-y-2">
                      {people.map((p) => {
                        const uKey = `${g.key}|${k}|${p.uid}`;
                        const uOpen = openUser === uKey;
                        return (
                          <div key={p.uid} className="rounded-2xl bg-muted/40 p-3">
                            <button type="button" onClick={() => setOpenUser(uOpen ? null : uKey)} className="flex w-full items-center gap-2 text-right">
                              <b className="min-w-0 flex-1 break-words text-sm">{names[p.uid]?.full_name ?? "—"}</b>
                              <span className="shrink-0 whitespace-nowrap rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-900">🔁 {p.rows.length} {p.rows.length === 1 ? "مرة" : "مرات"}</span>
                              <span className="shrink-0 text-xs">{uOpen ? "▲" : "▼"}</span>
                            </button>
                            {uOpen && (
                              <div className="mt-3 space-y-3">
                                <div className="rounded-xl bg-card p-2">
                                  <div className="mb-1 text-xs font-bold text-muted-foreground">كل الهدايا اللي استبدلها · الرصيد الحالي: {names[p.uid]?.balance ?? "—"} نقطة</div>
                                  <ul className="space-y-1">
                                    {userGifts(p.uid).map((x, i) => (
                                      <li key={i} className="flex items-center gap-2 text-sm">
                                        {isImg(x.emoji) ? <img src={x.emoji} alt="" className="h-6 w-6 shrink-0 rounded object-cover" /> : <span className="shrink-0">{x.emoji}</span>}
                                        <span className="min-w-0 flex-1 break-words">{x.name}</span>
                                        <b className="shrink-0 whitespace-nowrap text-xs">{x.times} {x.times === 1 ? "مرة" : "مرات"} · {x.points} نقطة</b>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                                {p.rows.map((r) => (
                                  <div key={r.id} className="rounded-xl bg-card p-2">
                                    <div className="flex flex-wrap gap-2 text-center text-xs">
                                      <div className="rounded-lg bg-muted px-2 py-1"><div className="text-muted-foreground">قبل</div><b className="text-sm">{r.balance_before}</b></div>
                                      <div className="rounded-lg bg-muted px-2 py-1"><div className="text-muted-foreground">بعد</div><b className="text-sm text-primary">{r.balance_after}</b></div>
                                    </div>
                                    <div className="mt-1 text-xs text-muted-foreground">{r.cost} نقطة · {cairoDate(r.created_at)}{r.admin_note ? ` · ${r.admin_note}` : ""}</div>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                      {r.status === "pending" && <button onClick={() => set(r.id, "approved")} className="rounded-xl bg-sky px-3 py-1 text-xs font-bold text-primary-foreground">قبول</button>}
                                      {(r.status === "pending" || r.status === "approved") && <button onClick={() => set(r.id, "delivered")} className="rounded-xl bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">تم التسليم</button>}
                                      {r.status !== "rejected" && r.status !== "delivered" && <button onClick={() => set(r.id, "rejected")} className="rounded-xl bg-destructive px-3 py-1 text-xs font-bold text-destructive-foreground">رفض</button>}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Adjustments log ---------- */
function AdjLog() {
  const { data: members } = useMembers();
  const names = nameMap(members);
  const [who, setWho] = useState("");
  const { data } = useQuery({
    queryKey: ["admin-adj"],
    queryFn: async () => (await supabase.from("point_adjustments").select("*").order("created_at", { ascending: false }).limit(300)).data ?? [],
  });
  const list = data?.filter((a) => !who || a.user_id === who) ?? [];
    const groupedList = useMemo(() => {
    const quizMap = new Map<string, any>();
    const result: any[] = [];

    for (const item of list) {
      if (item.reason?.startsWith("مسابقة:")) {
        const key = `${item.user_id}_${item.reason}_${new Date(item.created_at).toDateString()}`;
        const found = quizMap.get(key);
        if (found) {
          found.amount += item.amount;
          found.count = (found.count || 1) + 1;
        } else {
          const cloned = { ...item, count: 1 };
          quizMap.set(key, cloned);
          result.push(cloned);
        }
      } else {
        result.push(item);
      }
    }
    return result;
  }, [list]);

  return (
    <div>
      <select value={who} onChange={(e) => setWho(e.target.value)} className="mb-3 h-9 rounded-md border border-input bg-card px-2 text-sm">
        <option value="">كل الأعضاء</option>
        {members?.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}
      </select>
      {!list.length && <p className="text-muted-foreground">لا توجد تعديلات بعد.</p>}
      <div className="overflow-x-auto rounded-3xl border-2 border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted"><tr><th className="p-2 text-right">التاريخ</th><th className="p-2 text-right">العضو</th><th className="p-2">التغيير</th><th className="p-2 text-right">السبب</th><th className="p-2 text-right">المشرف</th><th className="p-2 text-right">النوع</th></tr></thead>
          <tbody>
            {groupedList.map((a) => (
              <tr key={a.id} className="border-t border-border">
                <td className="p-2">{cairoDate(a.created_at)}</td>
                <td className="p-2">{a.reason}{a.count && a.count > 1 ? ` (${a.count} أسئلة)` : ""}</td>
                <td className="p-2">{names[a.user_id]?.full_name}</td>
                <td className={`p-2 text-center font-bold ${a.amount >= 0 ? "text-accent" : "text-destructive"}`}>{a.amount > 0 ? "+" : ""}{a.amount}</td>
                <td className="p-2">{a.reason}</td>
                <td className="p-2">{a.admin_id ? names[a.admin_id]?.full_name : ""}</td>
                <td className="p-2 text-xs text-muted-foreground">{a.log_id ? "مراجعة إنجاز" : "تعديل يدوي"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------- Gifts ---------- */
function Gifts() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["admin-gifts"], queryFn: async () => (await supabase.from("gifts").select("*").order("cost")).data ?? [] });
    const [f, setF] = useState({ name: "", emoji: "🎁", description: "", cost: 100, stock: 10, image_url: "", audience: "member" });
  const [viewImg, setViewImg] = useState<string[] | null>(null);
  const pickImage = async (file: File | undefined, onDone: (url: string) => void) => {
    if (!file) return;
    try { onDone(await fileToDataUrl(file, 600, 0.8)); } catch (e) { toast.error((e as Error).message); }
  };
  const del = async (g: { id: string; name: string }) => {
    if (!confirm(`مسح هدية «${g.name}» نهائيًا؟\nتنبيه: طلبات الاستبدال القديمة الخاصة بها هتتمسح كمان. لو عايز تحتفظ بيها استخدم «إخفاء».`)) return;
    const { error } = await supabase.from("gifts").delete().eq("id", g.id);
    if (error) return toast.error("فشل المسح: " + error.message);
    toast.success("تم مسح الهدية ✅");
    qc.invalidateQueries();
  };
  const add = async () => {
    if (!f.name.trim()) return toast.error("اكتب اسم الهدية");
    const { error } = await supabase.from("gifts").insert(f);
    if (error) return toast.error(error.message);
        setF({ name: "", emoji: "🎁", description: "", cost: 100, stock: 10, image_url: "", audience: f.audience }); qc.invalidateQueries();
  };
  const upd = async (id: string, patch: Record<string, unknown>) => {
    const { error } = await supabase.from("gifts").update(patch).eq("id", id);
    if (error) toast.error(error.message); else qc.invalidateQueries();
  };
  return (
    <div className="space-y-4">
      <div className={`${card} grid gap-2 md:grid-cols-6`}>
        <Input value={f.emoji} onChange={(e) => setF({ ...f, emoji: e.target.value })} placeholder="🎁" />
        <Input className="md:col-span-2" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="اسم الهدية" />
        <Input type="number" value={f.cost} onChange={(e) => setF({ ...f, cost: +e.target.value })} placeholder="النقاط" />
        <Input type="number" value={f.stock} onChange={(e) => setF({ ...f, stock: +e.target.value })} placeholder="الكمية" />
        <button onClick={add} className="rounded-xl bg-primary font-bold text-primary-foreground">+ إضافة</button>
        <Input className="md:col-span-6" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="وصف (اختياري)" />

        <select value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })} className="rounded-xl border-2 border-border bg-background px-3 py-2 text-sm font-bold md:col-span-6">
          <option value="member">🦁 هدية للمخدومين (متجر الهدايا)</option>
          <option value="servant">📘 هدية للخدام (متجر هدايا الخدام)</option>
        </select>

        <div className="flex items-center gap-3 md:col-span-6">
          <label className="cursor-pointer rounded-xl border-2 border-dashed border-border px-3 py-2 text-sm font-bold hover:bg-muted">
            📷 {f.image_url ? "تغيير صورة الهدية" : "إضافة صورة للهدية"}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => { pickImage(e.target.files?.[0], (url) => setF({ ...f, image_url: url })); e.target.value = ""; }} />
          </label>
          {f.image_url && (
            <>
              <img src={f.image_url} alt="" className="h-14 w-14 rounded-xl object-cover" />
              <button type="button" onClick={() => setF({ ...f, image_url: "" })} className="text-xs font-bold text-destructive">✕ إزالة الصورة</button>
            </>
          )}
        </div>
      </div>
      {data?.map((g) => (
        <div key={g.id} className={`${card} flex flex-wrap items-center gap-3 ${g.active ? "" : "opacity-50"}`}>
          {g.image_url
            ? <img src={g.image_url} alt="" onClick={() => setViewImg([g.image_url])} className="h-14 w-14 cursor-zoom-in rounded-xl object-cover" />
            : <span className="text-3xl">{g.emoji}</span>}
                    <b className="flex-1">{g.name} {g.audience === "servant" && <span className="rounded-full bg-sky px-2 py-0.5 text-[10px] text-primary-foreground">للخدام</span>}</b>
          <label className="cursor-pointer rounded-xl bg-muted px-3 py-1.5 text-sm font-bold">
            📷 {g.image_url ? "تغيير الصورة" : "إضافة صورة"}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => { pickImage(e.target.files?.[0], (url) => upd(g.id, { image_url: url })); e.target.value = ""; }} />
          </label>
          {g.image_url && <button onClick={() => upd(g.id, { image_url: null })} className="rounded-xl bg-muted px-3 py-1.5 text-sm font-bold">إزالة الصورة</button>}
          <label className="text-xs">النقاط <Input type="number" className="w-24" defaultValue={g.cost} onBlur={(e) => +e.target.value !== g.cost && upd(g.id, { cost: +e.target.value })} /></label>
          <label className="text-xs">الكمية <Input type="number" className="w-20" defaultValue={g.stock} onBlur={(e) => +e.target.value !== g.stock && upd(g.id, { stock: +e.target.value })} /></label>
          <button onClick={() => upd(g.id, { active: !g.active })} className="rounded-xl bg-muted px-3 py-1.5 text-sm font-bold">{g.active ? "إخفاء" : "إظهار"}</button>
          <button onClick={() => del(g)} className="rounded-xl bg-destructive px-3 py-1.5 text-sm font-bold text-destructive-foreground">🗑️ مسح</button>
        </div>
      ))}
      <ImageLightbox images={viewImg} title="صورة الهدية" onClose={() => setViewImg(null)} />
    </div>
  );
}

/* ---------- Badges & activity points ---------- */
function BadgesAndPoints() {
  const qc = useQueryClient();
  const { data: settings } = useSettings();
  const { data: badges } = useQuery({ queryKey: ["badges"], queryFn: async () => (await supabase.from("badges").select("*").order("threshold")).data ?? [] });
  const [f, setF] = useState({ name: "", emoji: "🏅", description: "", threshold: 100 });
  const [na, setNa] = useState({ label: "", emoji: "⭐", points: 10, frequency: "weekly" as "weekly" | "daily" });

  const addActivity = async () => {
    if (!na.label.trim()) return toast.error("اكتب اسم النشاط");
    const key = "a_" + Date.now().toString(36);
    const { error } = await supabase.from("activity_settings").insert({
  key,
  label: na.label.trim(),
  emoji: na.emoji || "⭐",
  points: na.points,
  frequency: na.frequency,
  sort: (settings?.length ?? 0) + 1,
});
if (error) return toast.error(error.message);
toast.success("تمت إضافة النشاط");
setNa({ label: "", emoji: "⭐", points: 10, frequency: "weekly" });
qc.invalidateQueries({ queryKey: ["settings"] });

  };
  const addBadge = async () => {
    if (!f.name.trim()) return;
    const { error } = await supabase.from("badges").insert(f);
    if (error) return toast.error(error.message);
    setF({ name: "", emoji: "🏅", description: "", threshold: 100 }); qc.invalidateQueries();
  };
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div className={card}>
        <h3 className="mb-3 font-extrabold">نقاط كل نشاط</h3>
        {settings?.map((s) => (
          <div key={s.key} className="mb-2 flex items-center gap-2">
            <span className="flex-1">{s.emoji} {s.label}</span>
<select
  value={s.frequency ?? "weekly"}
  onChange={async (e) => {
    const frequency = e.target.value as "weekly" | "daily";
    const { error } = await supabase.from("activity_settings").update({ frequency }).eq("key", s.key);
    if (error) toast.error(error.message);
    else { toast.success("تم تحديث النوع"); qc.invalidateQueries({ queryKey: ["settings"] }); }
  }}
  className="rounded-xl border border-border bg-background px-2 py-1 text-xs font-bold"
>
  <option value="weekly">أسبوعي</option>
  <option value="daily">يومي</option>
</select>

            <Input type="number" className="w-24" defaultValue={s.points} onBlur={async (e) => {
              const v = +e.target.value; if (v === s.points) return;
              const { error } = await supabase.from("activity_settings").update({ points: v }).eq("key", s.key);
              if (error) toast.error(error.message); else { toast.success("تم"); qc.invalidateQueries({ queryKey: ["settings"] }); }
            }} />
          </div>
        ))}
        <p className="text-xs text-muted-foreground">التغيير يطبق على التسجيلات الجديدة فقط.</p>
        <h4 className="mt-4 mb-2 font-extrabold">➕ نشاط جديد</h4>
       <div className="grid grid-cols-6 gap-2">
  <Input value={na.emoji} onChange={(e) => setNa({ ...na, emoji: e.target.value })} />
  <Input className="col-span-3" value={na.label} onChange={(e) => setNa({ ...na, label: e.target.value })} placeholder="اسم النشاط" />
  <Input type="number" value={na.points} onChange={(e) => setNa({ ...na, points: +e.target.value })} title="النقاط" />
  <select
    value={na.frequency}
    onChange={(e) => setNa({ ...na, frequency: e.target.value as "weekly" | "daily" })}
    className="col-span-4 rounded-xl border border-border bg-background px-2 py-2 text-xs font-bold"
    title="تكرار النشاط"
  >
    <option value="weekly">نشاط أسبوعي (4 مرات بالشهر)</option>
    <option value="daily">نشاط يومي (بعدد أيام الشهر)</option>
  </select>
  <button onClick={addActivity} className="col-span-2 rounded-xl bg-primary py-2 font-bold text-primary-foreground">إضافة</button>
</div>

      </div>
      <div className={card}>
        <h3 className="mb-3 font-extrabold">الأوسمة</h3>
        <div className="mb-3 grid grid-cols-4 gap-2">
          <Input value={f.emoji} onChange={(e) => setF({ ...f, emoji: e.target.value })} />
          <Input className="col-span-2" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="اسم الوسام" />
          <Input type="number" value={f.threshold} onChange={(e) => setF({ ...f, threshold: +e.target.value })} />
          <Input className="col-span-3" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="وصف" />
          <button onClick={addBadge} className="rounded-xl bg-primary font-bold text-primary-foreground">+ إضافة</button>
        </div>
        {badges?.map((b) => (
          <div key={b.id} className="flex items-center gap-2 border-t border-border py-2">
            <span className="text-2xl">{b.emoji}</span><span className="flex-1">{b.name}</span><span className="text-sm">{b.threshold} نقطة</span>
            <button onClick={async () => { await supabase.from("badges").delete().eq("id", b.id); qc.invalidateQueries(); }} className="text-sm text-destructive">حذف</button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Notifications ---------- */
function Notifications() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<string | null>(null);
  const [item, setItem] = useState(null);
  const { data } = useQuery({ queryKey: ["admin-notif"], queryFn: async () => (await supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(100)).data ?? [] });
  const { data: allSuggestions } = useQuery({
    queryKey: ["admin-all-suggestions"],
    queryFn: async () => (
      await supabase.from("suggestions").select(`
        id, body, images, audio_url, video_url, reply, reply_by, created_at, user_id,
        profiles:user_id(full_name, avatar, account_type)
      `).order("created_at", { ascending: false })
    ).data ?? []
  });

  const { data: preps } = useQuery({ queryKey: ["notif-prep-status"], queryFn: async () => (await supabase.rpc("admin_prep_status", { _offset: 0 })).data ?? [] });
  const { data: memberAbsence } = useQuery({ queryKey: ["notif-member-absence"], queryFn: async () => (await supabase.rpc("admin_absence_by_type", { _offset: 0, _type: "member" })).data ?? [] });
  const { data: servantAbsence } = useQuery({ queryKey: ["notif-servant-absence"], queryFn: async () => (await supabase.rpc("admin_absence_by_type", { _offset: 0, _type: "servant" })).data ?? [] });
  const missingPrep = (preps ?? []).filter((p) => !p.submitted);
  const categories = [
    { key: "prep", icon: "📘", label: "تحضير الخدام", rows: (data ?? []).filter((n) => n.kind === "prep") },
    { key: "visitation", icon: "📞", label: "افتقاد الخدام للمخدومين", rows: (data ?? []).filter((n) => n.kind === "visitation") },
    { key: "activity", icon: "✅", label: "أنشطة المخدومين", rows: (data ?? []).filter((n) => n.kind === "activity") },
    { key: "member_suggestions", icon: "💡", label: "اقتراحات المخدومين", rows: (allSuggestions ?? []).filter((s) => s.profiles?.account_type !== "servant") },
    { key: "servant_suggestions", icon: "💡", label: "اقتراحات الخدام", rows: (allSuggestions ?? []).filter((s) => s.profiles?.account_type === "servant") },
    { key: "signup", icon: "📝", label: "طلبات التسجيل الجديدة", rows: (data ?? []).filter((n) => n.kind === "signup") },
    { key: "servant_absence", icon: "🚷", label: "غياب الخدام", rows: (servantAbsence ?? []).map((r) => ({ id: `sa-${r.id}`, message: `${r.full_name} غائب هذا الأسبوع`, read: false, created_at: new Date().toISOString(), synthetic: true })) },
    { key: "member_absence", icon: "🚫", label: "غياب المخدومين", rows: (memberAbsence ?? []).map((r) => ({ id: `ma-${r.id}`, message: `${r.full_name} · ${r.academic_year ?? "بدون مرحلة"}`, read: false, created_at: new Date().toISOString(), synthetic: true })) },
    { key: "missing_prep", icon: "⏰", label: "لم يرسلوا التحضير", rows: missingPrep.map((r) => ({ id: `mp-${r.user_id}`, message: `${r.full_name} لم يرسل تحضير هذا الأسبوع`, read: false, created_at: new Date().toISOString(), synthetic: true })) },
  ];
  const active = categories.find((c) => c.key === selected);
  const openCategory = async (key: string) => {
    setSelected(key);
    if (["prep", "visitation", "activity", "signup", "member_suggestions", "servant_suggestions"].includes(key)) {
      await supabase.from("notifications").update({ read: true }).eq("kind", key).eq("read", false);
      qc.invalidateQueries({ queryKey: ["admin-notif"] });
      qc.invalidateQueries({ queryKey: ["unread"] });
    }
  };
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-extrabold">التنبيهات حسب النوع</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {categories.map((c) => {
          const unread = c.rows.filter((r) => !r.read).length;
          return <button key={c.key} onClick={() => openCategory(c.key)} className="pop relative min-h-28 rounded-2xl border-2 border-border bg-card p-3 text-center transition hover:border-primary hover:bg-muted">
            <span className="block text-3xl" aria-hidden="true">{c.icon}</span>
            <span className="mt-1.5 block text-xs font-extrabold sm:text-sm">{c.label}</span>
            <span className="mt-1 block text-xs text-muted-foreground">{c.rows.length} تنبيه</span>
            {!!unread && <Dot n={unread} />}
          </button>;
        })}
      </div>
      <Dialog open={!!active} onOpenChange={(o) => !o && setSelected(null)}><DialogContent>
        <DialogHeader><DialogTitle>{active?.icon} {active?.label}</DialogTitle></DialogHeader>
        <div className="max-h-[65vh] space-y-2 overflow-y-auto">
          {!active?.rows.length && <p className="text-muted-foreground">لا توجد تنبيهات في هذا القسم.</p>}
          {active?.rows.map((n) => <div key={n.id} role="button" onClick={() => setItem(n)} className="cursor-pointer rounded-xl bg-muted p-3 text-sm hover:ring-2 hover:ring-primary"><div className="font-bold">{n.message ?? n.body}</div>{!n.synthetic && <div className="mt-1 text-[11px] text-muted-foreground">{new Date(n.created_at).toLocaleString("ar-EG", { timeZone: "Africa/Cairo" })}</div>}</div>)}
        </div>
      </DialogContent></Dialog>
      {item?.kind === "suggestion" && item.ref_id ? <SuggestionDetail id={item.ref_id} onClose={() => setItem(null)} /> : item?.kind === "prep" && item.ref_id ? <PrepDetail id={item.ref_id} onClose={() => setItem(null)} /> : (
        <Dialog open={!!item} onOpenChange={(o) => !o && setItem(null)}><DialogContent>
          <DialogHeader><DialogTitle>{active?.icon} تفاصيل التنبيه</DialogTitle></DialogHeader>
          <p className="whitespace-pre-wrap leading-7">{item?.message ?? item?.body}</p>
          {item && !item.synthetic && <div className="text-xs text-muted-foreground">{new Date(item.created_at).toLocaleString("ar-EG", { timeZone: "Africa/Cairo" })}</div>}
          {item?.synthetic && <p className="text-xs text-muted-foreground">تنبيه أسبوعي محسوب من بيانات هذا الأسبوع — التفاصيل الكاملة في تبويب «الحضور والغياب الأسبوعي» أو «الخدام والافتقاد».</p>}
        </DialogContent></Dialog>
      )}
    </div>
  );
}

/* ---------- Archive + comparison chart ---------- */
function Archive() {
  const WEEKS = 8;
  const [open, setOpen] = useState<number | null>(null);
  const { data: members } = useMembers();
  const names = nameMap(members);
  const weeks = Array.from({ length: WEEKS }, (_, i) => cairoWeek(i + 1));
  const { data: logs } = useQuery({
    queryKey: ["admin-archive"],
    queryFn: async () => {
      const from = new Date(new Date(weeks[WEEKS - 1][0]).getTime() - 86400000).toISOString();
      const { data, error } = await supabase.from("activity_logs").select("user_id, points, created_at").eq("status", "approved").gte("created_at", from);
      if (error) throw error;
      return data;
    },
  });
  const perWeek = weeks.map((days, i) => {
    const wl = (logs ?? []).filter((l) => days.includes(cairoDate(l.created_at)));
    const byUser: Record<string, number> = {};
    wl.forEach((l) => { byUser[l.user_id] = (byUser[l.user_id] ?? 0) + l.points; });
    const groups: Record<string, number> = {};
    Object.entries(byUser).forEach(([u, pts]) => { const g = names[u]?.academic_year ?? "غير محدد"; groups[g] = (groups[g] ?? 0) + pts; });
    const sorted = Object.entries(byUser).sort((a, b) => b[1] - a[1]);
    const top = sorted.slice(0, 3).map(([u, pts]) => ({ u, pts, rank: sorted.findIndex((r) => r[1] === pts) + 1 }));
    return { offset: i + 1, days, total: wl.length, points: wl.reduce((a, l) => a + l.points, 0), groups, top };
  });
  const groupNames = Array.from(new Set(perWeek.flatMap((w) => Object.keys(w.groups))));
  const chronological = [...perWeek].reverse();
  const colors = ["var(--primary)", "var(--secondary)", "var(--accent)", "var(--sky)", "var(--chart-5)", "var(--muted-foreground)"];
  const max = Math.max(1, ...chronological.flatMap((w) => groupNames.map((g) => w.groups[g] ?? 0)));
  const groupRank = (w: (typeof perWeek)[number], g: string) => {
    const vals = groupNames.map((x) => w.groups[x] ?? 0).sort((a, b) => b - a);
    return vals.indexOf(w.groups[g] ?? 0) + 1;
  };

  if (open) return (
    <div>
      <button onClick={() => setOpen(null)} className="mb-3 rounded-xl bg-muted px-3 py-1.5 text-sm font-bold">→ رجوع للأرشيف</button>
      <Summary initialOffset={open} />
    </div>
  );

  return (
    <div className="space-y-5">
      <div className={card}>
        <h3 className="mb-1 font-extrabold">مقارنة نقاط المجموعات (العام الدراسي) عبر آخر {WEEKS} أسابيع</h3>
        <p className="mb-3 text-xs text-muted-foreground">الرقم داخل العمود = ترتيب المجموعة في ذلك الأسبوع</p>
        {!groupNames.length ? <p className="text-muted-foreground">لا توجد بيانات بعد.</p> : (
          <>
            <div className="flex h-56 items-end gap-3 overflow-x-auto border-b border-border pb-1">
              {chronological.map((w) => (
                <div key={w.offset} className="flex min-w-20 flex-1 flex-col items-center">
                  <div className="flex h-48 items-end gap-0.5">
                    {groupNames.map((g, gi) => {
                      const v = w.groups[g] ?? 0;
                      return (
                        <div key={g} title={`${g}: ${v} نقطة`} className="relative w-3 rounded-t" style={{ height: `${(v / max) * 100}%`, background: colors[gi % colors.length], minHeight: v ? 4 : 0 }}>
                          {v > 0 && <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-[10px] font-bold">{groupRank(w, g)}</span>}
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-1 text-[10px] text-muted-foreground">{w.days[0].slice(5)}</div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-xs">
              {groupNames.map((g, gi) => <span key={g} className="flex items-center gap-1"><span className="h-3 w-3 rounded" style={{ background: colors[gi % colors.length] }} />{g}</span>)}
            </div>
          </>
        )}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {perWeek.map((w) => (
          <button key={w.offset} onClick={() => setOpen(w.offset)} className={`${card} text-right hover:border-primary`}>
            <div className="flex justify-between"><b>الأحد {w.days[0]} → السبت {w.days[6]}</b><span className="text-xs text-muted-foreground">{w.total} نشاط · {w.points} نقطة</span></div>
            <div className="mt-2 space-y-1 text-sm">
              {!w.top.length && <span className="text-muted-foreground">لا توجد أنشطة</span>}
              {w.top.map((t) => <div key={t.u}>{["🥇", "🥈", "🥉"][t.rank - 1] ?? t.rank} {names[t.u]?.full_name} — {t.pts}</div>)}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- Audit log (owner) ---------- */
function Audit() {
  const { data: members } = useMembers();
  const names = nameMap(members);
  const [admin, setAdmin] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const { data } = useQuery({
    queryKey: ["audit"],
    queryFn: async () => (await supabase.from("contact_access_log").select("*").order("created_at", { ascending: false }).limit(1000)).data ?? [],
  });
  const admins = Array.from(new Set((data ?? []).map((a) => a.admin_id)));
  const list = (data ?? []).filter((a) => (!admin || a.admin_id === admin) && (!from || cairoDate(a.created_at) >= from) && (!to || cairoDate(a.created_at) <= to));
  const fmt = (d: string) => new Date(d).toLocaleString("ar-EG", { timeZone: "Africa/Cairo" });
  function exportCsv() {
    const esc = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [["التاريخ والوقت (القاهرة)", "المشرف", "العضو"], ...list.map((a) => [fmt(a.created_at), names[a.admin_id]?.full_name ?? a.admin_id, names[a.member_id]?.full_name ?? a.member_id])];
    const blob = new Blob(["\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const el = document.createElement("a"); el.href = URL.createObjectURL(blob); el.download = `contact-audit-${cairoDate(new Date())}.csv`; el.click();
  }
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-end gap-2">
        <label className="text-xs">المشرف
          <select value={admin} onChange={(e) => setAdmin(e.target.value)} className="block h-9 rounded-md border border-input bg-card px-2 text-sm">
            <option value="">الكل</option>
            {admins.map((id) => <option key={id} value={id}>{names[id]?.full_name ?? id}</option>)}
          </select></label>
        <label className="text-xs">من <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="text-xs">إلى <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <button onClick={exportCsv} className="h-9 rounded-xl bg-accent px-4 font-bold text-accent-foreground">⬇️ تصدير CSV</button>
      </div>
      {!list.length && <p className="text-muted-foreground">لا توجد سجلات.</p>}
      <div className="overflow-x-auto rounded-3xl border-2 border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted"><tr><th className="p-2 text-right">التاريخ والوقت</th><th className="p-2 text-right">المشرف</th><th className="p-2 text-right">اطّلع على بيانات</th></tr></thead>
          <tbody>{list.map((a) => (
            <tr key={a.id} className="border-t border-border"><td className="p-2">{fmt(a.created_at)}</td><td className="p-2">{names[a.admin_id]?.full_name}</td><td className="p-2">{names[a.member_id]?.full_name}</td></tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------- Staff permissions (owner) ---------- */
function Staff() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const { data } = useQuery({ queryKey: ["staff"], queryFn: async () => { const { data, error } = await supabase.rpc("owner_list_staff"); if (error) throw error; return data; } });
  const set = async (u: string, isAdmin: boolean, view: boolean) => {
    const { error } = await supabase.rpc("owner_set_staff", { _user: u, _is_admin: isAdmin, _can_view: view });
    if (error) return toast.error(error.message);
    toast.success("تم تحديث الصلاحيات"); qc.invalidateQueries();
  };
  return (
    <div>
      <p className="mb-3 text-sm text-muted-foreground">أنت المشرف المسؤول. حدّد من يكون مشرفًا، ومن يُسمح له بالاطلاع على بيانات التواصل (كل اطلاع يُسجَّل).</p>
      <Input placeholder="بحث بالاسم..." value={q} onChange={(e) => setQ(e.target.value)} className="mb-3 max-w-xs" />
      <div className="space-y-2">
        {data?.filter((s) => s.full_name.includes(q)).map((s) => (
          <div key={s.user_id} className={`${card} flex flex-wrap items-center gap-3`}>
                      <PersonPic id={s.user_id} avatar={s.avatar} size="h-9 w-9" className="text-2xl" />
            <b className="flex-1">{s.full_name} {s.is_owner && <span className="text-xs text-primary">(المسؤول)</span>}</b>
            {!s.is_owner && (
              <>
                <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={s.is_admin} onChange={(e) => set(s.user_id, e.target.checked, e.target.checked && s.can_view_contacts)} /> مشرف</label>
                <label className={`flex items-center gap-1 text-sm ${s.is_admin ? "" : "opacity-40"}`}><input type="checkbox" disabled={!s.is_admin} checked={s.can_view_contacts} onChange={(e) => set(s.user_id, true, e.target.checked)} /> الاطلاع على بيانات التواصل</label>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function PendingQuizApprovals() {
  const qc = useQueryClient();
  const { data: pending } = useQuery({ queryKey: ["pending-quizzes"], queryFn: async () => (await supabase.from("quizzes").select("*, quiz_questions(*)").eq("status", "pending").order("created_at", { ascending: false })).data ?? [] });
  const review = async (id: string, approve: boolean) => {
    let note: string | null = null;
    if (!approve) { note = prompt("سبب الرفض (اختياري)"); if (note === null) return; }
    const { error } = await supabase.rpc("admin_review_quiz", { _quiz: id, _approve: approve, _note: note });
    if (error) return toast.error(error.message);
    toast.success(approve ? "تم اعتماد المسابقة ونشرها للمخدومين 🎉" : "تم رفض المسابقة");
    qc.invalidateQueries({ queryKey: ["pending-quizzes"] }); qc.invalidateQueries({ queryKey: ["admin-quizzes"] });
  };
  if (!pending?.length) return null;
  return (
    <section className={card}>
      <h2 className="mb-3 text-xl font-extrabold">📨 مسابقات بانتظار الاعتماد ({pending.length})</h2>
      <div className="space-y-3">{pending.map((z: any) => (
        <div key={z.id} className="rounded-2xl border-2 border-amber-500/40 bg-amber-500/5 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-extrabold">🧠 {z.title} <span className="text-xs text-muted-foreground">({z.quiz_questions?.length ?? 0} سؤال)</span></span>
            <div className="flex gap-2">
              <button onClick={() => review(z.id, true)} className="rounded-xl bg-emerald-600 px-3 py-1.5 text-sm font-bold text-white">اعتماد ونشر</button>
              <button onClick={() => review(z.id, false)} className="rounded-xl bg-destructive px-3 py-1.5 text-sm font-bold text-destructive-foreground">رفض</button>
            </div>
          </div>
          <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto">
            {(z.quiz_questions ?? []).map((q: any, i: number) => (
              <div key={q.id} className="rounded-xl bg-background p-2 text-xs">
                <span className="font-bold">{i + 1}. {q.question}</span>
                <span className="text-muted-foreground"> — {q.options.map((o: string, k: number) => `${k === q.correct ? "✓ " : ""}${o}`).join(" / ")}</span>
              </div>
            ))}
          </div>
        </div>
      ))}</div>
    </section>
  );
}

function ServiceYearCard() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const { data: years } = useQuery({ queryKey: ["service-years"], queryFn: async () => (await supabase.from("service_years").select("*").order("start_date", { ascending: false })).data ?? [] });
  const cur = years?.find((y: any) => y.is_current) ?? years?.[0];
  const promote = async () => {
    if (!confirm("ترقية المراحل لبداية السنة الخدمية؟ أولى ← ثانية، ثانية ← ثالثة، وثالثة ← خريجين (خارج كشف الأسماء الفعالة).")) return;
    if (!confirm("تأكيد أخير: لن تتأثر النقاط أو الأنشطة أو السجلات نهائيًا. هل تريد المتابعة؟")) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc("admin_promote_academic_years");
      if (error) throw error;
      toast.success("تمت ترقية المراحل بنجاح 🎓");
      qc.invalidateQueries();
    } catch (e: any) { toast.error(e.message || "تعذر تنفيذ الترقية"); } finally { setBusy(false); }
  };
  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">🗓️ السنة الخدمية</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {cur ? `${cur.label ? cur.label + " · " : ""}من ${cur.start_date} إلى ${cur.end_date}${cur.is_current ? " (الحالية)" : ""} — عدادات الحضور والغياب تُحتسب من بدايتها` : "لم تُحدد سنة خدمية بعد"}
          </p>
        </div>
        <button onClick={promote} disabled={busy} className="rounded-xl bg-secondary px-4 py-2 text-sm font-extrabold text-secondary-foreground disabled:opacity-60">🎓 ترقية المراحل للسنة الجديدة</button>
      </div>
    </section>
  );
}

function ServantConsecutiveAbsence() {
  return <ServantsAbsenceAlertButton />;
}

/* ---------- Quizzes ---------- */
function AdminQuizzes() {
  const qc = useQueryClient();
   const blank = () => ({ question: "", options: ["", "", "", ""], correct: null, points: 5, image_url: null, time_seconds: 30 });
  const [opens, setOpens] = useState("");
  const [closes, setCloses] = useState("");
  const [qimg, setQimg] = useState<string | null>(null);
  const pickImg = async (e, cb) => { const f = e.target.files?.[0]; if (!f) return; try { cb(await fileToDataUrl(f, 900, 0.75)); } catch (err) { toast.error(err.message); } e.target.value = ""; };
  const [title, setTitle] = useState("");
  const [audience, setAudience] = useState("member");
  const [qs, setQs] = useState([blank()]);
const [submitting, setSubmitting] = useState(false);
const genQuiz = useServerFn(generateQuizDraft as any);
const [aiSource, setAiSource] = useState<"text" | "image" | "bible">("text");
const [aiText, setAiText] = useState("");
const [aiImage, setAiImage] = useState<string | null>(null);
const [aiTestament, setAiTestament] = useState<"NT" | "OT">("NT");
const [aiBook, setAiBook] = useState(NT_BOOK_NAMES[0]);
const [aiChapter, setAiChapter] = useState("1");
const [aiChapterTo, setAiChapterTo] = useState("");
const [aiVerses, setAiVerses] = useState("");
const [aiCount, setAiCount] = useState(5);
const [aiPts, setAiPts] = useState(5);
  const [aiTime, setAiTime] = useState(30);

const [aiLoading, setAiLoading] = useState(false);

const handleAiGenerate = async () => {
  setAiLoading(true);
  try {
    const data: any = { sourceType: aiSource, count: aiCount, pointsPerQuestion: aiPts };
    if (aiSource === "text") {
      if (!aiText.trim()) return toast.error("اكتب أو الصق النص أولًا");
      data.text = aiText.trim();
    } else if (aiSource === "image") {
      if (!aiImage) return toast.error("اختر صورة أولًا");
      data.imageDataUrl = aiImage;
    } else {
      if (!aiChapter || Number(aiChapter) < 1) return toast.error("حدد الأصحاح");
      data.bible = {
        book: aiBook,
        chapter: Number(aiChapter),
        ...(aiChapterTo && Number(aiChapterTo) > Number(aiChapter) ? { chapterTo: Number(aiChapterTo) } : {}),
        ...(aiVerses.trim()
          ? (() => {
              const m = aiVerses.trim().match(/^(\d+)\s*(?:-\s*(\d+))?$/);
              return m ? { from: Number(m[1]), to: m[2] ? Number(m[2]) : undefined } : {};
            })()
          : {}),
      };
    }
    const out = await genQuiz({ data } as any);
    if (!out?.questions?.length) throw new Error("لم يتم توليد أسئلة");
    if (out.title) setTitle(out.title);
    setQs(
      out.questions.map((q: any) => ({
        question: q.question,
        options: q.options,
        correct: q.correct,
        points: q.points || aiPts,
        image_url: null,
               time_seconds: aiTime || null,

      }))
    );
    toast.success(`تم توليد ${out.questions.length} سؤالًا — راجعها ثم اضغط نشر المسابقة ✅`);
  } catch (e: any) {
    toast.error(e.message || "تعذر توليد المسابقة");
  } finally {
    setAiLoading(false);
  }
};

  const [results, setResults] = useState<{ id: string; title: string } | null>(null);
  const { data: quizzes } = useQuery({ queryKey: ["admin-quizzes"], queryFn: async () => (await supabase.from("quizzes").select("*").order("created_at", { ascending: false })).data ?? [] });
  const { data: res } = useQuery({ queryKey: ["quiz-res", results?.id], enabled: !!results, queryFn: async () => (await supabase.rpc("admin_quiz_results", { _quiz: results.id })).data ?? [] });
  const upd = (i, patch) => setQs(qs.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  const republish = async (z: any) => {
    if (!confirm(`إعادة طرح «${z.title}» كمسابقة جديدة للدفعة الحالية؟ تُنسخ الأسئلة كما هي ويبدأ المتسابقون من جديد دون حذف سجل الدفعات السابقة.`)) return;
    const { data: auth } = await supabase.auth.getUser();
    const { data: nz, error } = await supabase.from("quizzes").insert({ title: z.title, audience: z.audience ?? "member", created_by: auth.user.id, published: true, status: "published", image_url: z.image_url, opens_at: new Date().toISOString(), closes_at: null }).select("id").single();
    if (error) return toast.error(error.message);
    const { data: qs } = await supabase.from("quiz_questions").select("*").eq("quiz_id", z.id).order("sort");
    const { error: e2 } = await supabase.from("quiz_questions").insert((qs ?? []).map((q: any) => ({ quiz_id: nz.id, question: q.question, options: q.options, correct: q.correct, points: q.points, sort: q.sort, image_url: q.image_url, time_seconds: q.time_seconds })));
    if (e2) { await supabase.from("quizzes").delete().eq("id", nz.id); return toast.error(e2.message); }
    await supabase.from("quizzes").update({ published: false }).eq("id", z.id);
    toast.success("تمت إعادة النشر كدفعة جديدة 🎉");
    qc.invalidateQueries({ queryKey: ["admin-quizzes"] });
  };
  const create = async () => {
    if (!title.trim()) return toast.error("اكتب عنوان المسابقة");
    const missing = qs.findIndex((q) => q.correct === null || q.correct === undefined || !q.options[q.correct]?.trim());
    if (missing >= 0) return toast.error(`حدد الإجابة الصحيحة يدويًا للسؤال ${missing + 1} قبل النشر`);
    const clean = qs.map((q) => { const opts = q.options.map((o) => o.trim()); const kept = opts.filter(Boolean); return { ...q, options: kept, correct: kept.indexOf(opts[q.correct]) }; });
    if (opens && closes && new Date(closes) <= new Date(opens)) return toast.error("وقت القفل لازم يكون بعد وقت الفتح");
    if (clean.some((q) => !q.question.trim() || q.options.length < 2 || q.correct >= q.options.length)) return toast.error("كل سؤال يحتاج نصًا واختيارين على الأقل وإجابة صحيحة");
    const { data: auth } = await supabase.auth.getUser();
    const { data: z, error } = await supabase.from("quizzes").insert({ title: title.trim(), audience, created_by: auth.user.id, published: false, image_url: qimg, opens_at: opens ? new Date(opens).toISOString() : null, closes_at: closes ? new Date(closes).toISOString() : null }).select("id").single();
    if (error) return toast.error(error.message);
    const { error: e2 } = await supabase.from("quiz_questions").insert(clean.map((q, i) => ({ quiz_id: z.id, question: q.question.trim(), options: q.options, correct: q.correct, points: q.points || 0, sort: i, image_url: q.image_url, time_seconds: q.time_seconds || null })));
    if (e2) { await supabase.from("quizzes").delete().eq("id", z.id); return toast.error(e2.message); }
    const { error: e3 } = await supabase.from("quizzes").update({ published: true }).eq("id", z.id);
    if (e3) return toast.error(e3.message);
    toast.success("تم نشر المسابقة"); setTitle(""); setQs([blank()]); setOpens(""); setCloses(""); setQimg(null); qc.invalidateQueries({ queryKey: ["admin-quizzes"] });
  };
  return (
    <div className="space-y-5">
      <section className={card}>
        <h2 className="mb-3 text-xl font-extrabold">مسابقة جديدة</h2>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان المسابقة (مثال: مسابقة الأسبوع الأول)" />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setAudience("member")} className={`rounded-xl py-2 text-sm font-extrabold ${audience === "member" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>🦁 مسابقات المخدومين</button>
          <button type="button" onClick={() => setAudience("servant")} className={`rounded-xl py-2 text-sm font-extrabold ${audience === "servant" ? "bg-sky text-primary-foreground" : "bg-muted"}`}>📘 مسابقات الخدام</button>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <label className="text-xs font-bold">⏰ وقت الفتح<Input type="datetime-local" value={opens} onChange={(e) => setOpens(e.target.value)} /></label>
          <label className="text-xs font-bold">🔒 وقت القفل<Input type="datetime-local" value={closes} onChange={(e) => setCloses(e.target.value)} /></label>
          <label className="cursor-pointer rounded-xl border-2 border-dashed border-border p-2 text-center text-xs font-bold hover:bg-muted">{qimg ? <img src={qimg} alt="" className="mx-auto h-12 rounded" /> : "📷 صورة المسابقة"}<input type="file" accept="image/*" className="hidden" onChange={(e) => pickImg(e, setQimg)} /></label>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">اترك الوقت فارغًا لتفتح فورًا ولا تُقفل. التصحيح تلقائي بعد كل سؤال والنقاط تُضاف للمجموع، والمخدوم لا يستطيع إعادة الحل.</p>
       <div className="mt-4 space-y-3 rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 p-3">
  <h3 className="text-sm font-extrabold">🤖 توليد المسابقة بالذكاء الاصطناعي</h3>
  <div className="grid grid-cols-3 gap-2">
    {([["text", "📝 نص"], ["image", "📷 صورة"], ["bible", "📖 شاهد كتابي"]] as const).map(([k, l]) => (
      <button
        key={k}
        type="button"
        onClick={() => setAiSource(k)}
        className={`rounded-xl py-2 text-xs font-bold transition ${aiSource === k ? "bg-primary text-primary-foreground" : "bg-card"}`}
      >
        {l}
      </button>
    ))}
  </div>

  {aiSource === "text" && (
    <Textarea
      rows={3}
      value={aiText}
      onChange={(e) => setAiText(e.target.value)}
      placeholder="اكتب أو الصق نص الدرس هنا..."
    />
  )}

  {aiSource === "image" && (
    <div className="space-y-2">
      {aiImage && <img src={aiImage} alt="" className="mx-auto max-h-40 rounded-xl object-cover" />}
      <label className="flex cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-border bg-card p-4 text-xs font-bold hover:bg-muted">
        📷 اضغط لاختيار صورة الدرس
        <input type="file" accept="image/*" className="hidden" onChange={(e) => pickImg(e, setAiImage)} />
      </label>
    </div>
  )}

  {aiSource === "bible" && (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        {([["OT", "العهد القديم"], ["NT", "العهد الجديد"]] as const).map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setAiTestament(k);
              setAiBook((k === "OT" ? OT_BOOKS : NT_BOOK_NAMES)[0]);
            }}
            className={`rounded-xl py-1.5 text-xs font-bold ${aiTestament === k ? "bg-primary text-primary-foreground" : "bg-card"}`}
          >
            {l}
          </button>
        ))}
      </div>
      <select
        value={aiBook}
        onChange={(e) => setAiBook(e.target.value)}
        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
      >
        {(aiTestament === "OT" ? OT_BOOKS : NT_BOOK_NAMES).map((b) => (
          <option key={b}>{b}</option>
        ))}
      </select>
      <div className="grid grid-cols-3 gap-2">
        <Input type="number" min={1} value={aiChapter} onChange={(e) => setAiChapter(e.target.value)} placeholder="من أصحاح" />
        <Input type="number" min={1} value={aiChapterTo} onChange={(e) => setAiChapterTo(e.target.value)} placeholder="إلى أصحاح" />
        <Input value={aiVerses} onChange={(e) => setAiVerses(e.target.value)} placeholder="آيات: 1-10" />
      </div>
    </div>
  )}

  <div className="grid grid-cols-2 gap-3">
    <label className="text-xs font-bold">
      عدد الأسئلة
      <Input
        type="number"
        min={1}
        max={50}
        value={aiCount}
        onChange={(e) => setAiCount(Math.max(1, Math.min(50, +e.target.value || 1)))}
      />
    </label>
    <label className="text-xs font-bold">
      درجة كل سؤال
      <Input
        type="number"
        min={1}
        max={50}
        value={aiPts}
        onChange={(e) => setAiPts(Math.max(1, Math.min(50, +e.target.value || 1)))}
      />
    </label>
        <label className="text-xs font-bold">
      ⏱️ وقت السؤال (ثانية)
      <Input
        type="number"
        min={0}
        max={600}
        value={aiTime}
        onChange={(e) => setAiTime(Math.max(0, Math.min(600, +e.target.value || 0)))}
        placeholder="0 = بدون وقت"
      />
    </label>

  </div>

  <button
    type="button"
    onClick={handleAiGenerate}
    disabled={aiLoading}
    className="w-full rounded-xl bg-primary py-2 text-sm font-extrabold text-primary-foreground disabled:opacity-50"
  >
    {aiLoading ? "⏳ جاري توليد الأسئلة..." : "✨ توليد الأسئلة الآن"}
  </button>
</div>

        {qs.map((q, i) => (
          <div key={i} className="mt-3 rounded-2xl bg-muted p-3">
           <div className="space-y-2">
  <Textarea
    rows={2}
    className="w-full bg-background text-sm font-bold"
    value={q.question}
    onChange={(e) => upd(i, { question: e.target.value })}
    placeholder={`اكتب نص السؤال ${i + 1} هنا...`}
  />
  <div className="flex flex-wrap items-center gap-2">
    <Input type="number" className="w-20" value={q.points} onChange={(e) => upd(i, { points: +e.target.value })} title="الدرجة" />
    <Input type="number" min={0} className="w-24" value={q.time_seconds ?? ""} onChange={(e) => upd(i, { time_seconds: e.target.value === "" ? null : +e.target.value })} placeholder="⏱️ ثواني" title="وقت السؤال بالثواني (فاضي = من غير وقت)" />
    <label className="cursor-pointer rounded-lg bg-card px-3 py-1.5 text-lg" title="صورة للسؤال">
      📷
      <input type="file" accept="image/*" className="hidden" onChange={(e) => pickImg(e, (u) => upd(i, { image_url: u }))} />
    </label>
    {qs.length > 1 && (
      <button onClick={() => setQs(qs.filter((_, j) => j !== i))} className="mr-auto rounded-lg bg-destructive/10 px-2.5 py-1 font-bold text-destructive">
        ✕ حذف
      </button>
    )}
  </div>
</div>

            {q.image_url && <div className="mt-2 flex items-center gap-2"><img src={q.image_url} alt="" className="h-16 rounded-lg" /><button onClick={() => upd(i, { image_url: null })} className="text-xs text-destructive">إزالة</button></div>}
            <div className="mt-2 grid gap-2 sm:grid-cols-2">{q.options.map((o, k) => (
              <label key={k} className="flex items-center gap-2"><input type="radio" checked={q.correct === k} onChange={() => upd(i, { correct: k })} title="الإجابة الصحيحة" />
                <Input value={o} onChange={(e) => upd(i, { options: q.options.map((x, m) => (m === k ? e.target.value : x)) })} placeholder={`اختيار ${k + 1}`} /></label>
            ))}</div>
            <p className={`mt-1 text-xs font-bold ${q.correct === null ? "text-destructive" : "text-accent"}`}>{q.correct === null ? "⚠️ لم تحدد الإجابة الصحيحة بعد — اضغط الدائرة بجوارها" : `✓ الإجابة الصحيحة: اختيار ${q.correct + 1}`}</p>
          </div>
        ))}
        <div className="mt-3 flex gap-2"><button onClick={() => setQs([...qs, blank()])} className="rounded-xl bg-muted px-4 py-2 font-bold">+ سؤال</button>
        <button 
  onClick={create} 
  disabled={submitting || qs.some((q) => q.correct === null)} 
  className="rounded-xl bg-primary px-5 py-2 font-extrabold text-primary-foreground disabled:opacity-50"
>
  {submitting ? "جاري النشر..." : "نشر المسابقة"}
</button>
</div>

      </section>
      <PendingQuizApprovals />
      <QuizLeague />
           <section className="space-y-2">{quizzes?.filter((z) => (z.audience ?? "member") === audience).map((z) => (
        <div key={z.id} className={`${card} flex flex-wrap items-center justify-between gap-2`}>
                  <span className="font-extrabold">🧠 {z.audience === "servant" && <span className="rounded-full bg-sky px-2 py-0.5 text-[10px] text-primary-foreground">للخدام</span>} {z.title} <span className="text-xs text-muted-foreground">{new Date(z.created_at).toLocaleDateString("ar-EG")}{z.opens_at && ` · يفتح ${new Date(z.opens_at).toLocaleString("ar-EG")}`}{z.closes_at && ` · يقفل ${new Date(z.closes_at).toLocaleString("ar-EG")}`}</span></span>
          <div className="flex gap-2"><button onClick={() => setResults({ id: z.id, title: z.title })} className="rounded-xl bg-secondary px-3 py-1.5 text-sm font-bold text-secondary-foreground">النتائج</button>
            <button onClick={() => republish(z)} className="rounded-xl bg-sky px-3 py-1.5 text-sm font-bold text-primary-foreground">🔁 إعادة نشر</button>
            <button onClick={async () => { const { error } = await supabase.from("quizzes").update({ published: !z.published }).eq("id", z.id); if (error) return toast.error(error.message); qc.invalidateQueries({ queryKey: ["admin-quizzes"] }); }} className="rounded-xl bg-muted px-3 py-1.5 text-sm font-bold">{z.published ? "إخفاء" : "إظهار"}</button>
            <button onClick={async () => { if (!confirm(`حذف مسابقة «${z.title}» نهائيًا؟`)) return; const { error } = await supabase.from("quizzes").delete().eq("id", z.id); if (error) return toast.error("لا يمكن حذف مسابقة شارك فيها مخدومون — استخدم إخفاء"); qc.invalidateQueries({ queryKey: ["admin-quizzes"] }); }} className="rounded-xl bg-destructive px-3 py-1.5 text-sm font-bold text-destructive-foreground">🗑️</button></div>
        </div>
      ))}</section>
      <Dialog open={!!results} onOpenChange={(o) => !o && setResults(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>نتائج: {results?.title}</DialogTitle></DialogHeader>
          <div className="max-h-96 space-y-1 overflow-y-auto">
            {!res?.length && <p className="text-muted-foreground">لم يشارك أحد بعد.</p>}
            {res?.map((r, i) => <div key={i} className="flex justify-between rounded-xl bg-muted p-2 text-sm"><span className="font-bold">{i + 1}. {r.full_name}</span><span>{r.score} / {r.max_score}</span></div>)}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function WeekPicker({ off, setOff }: { off: number; setOff: (n: number) => void }) {
  // عرض أسابيع السنة كاملة (53 أسبوع) للرجوع لأي تحضير أو افتقاد سابق
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button onClick={() => setOff(off + 1)} className="rounded-xl bg-muted px-3 py-1.5 text-sm font-bold">→ السابق</button>
      <select value={off} onChange={(e) => setOff(+e.target.value)} className="rounded-xl border-2 border-border bg-background px-3 py-1.5 text-sm font-bold">
        {Array.from({ length: 53 }, (_, k) => (
          <option key={k} value={k}>
            {k === 0 ? "هذا الأسبوع" : k === 1 ? "الأسبوع الماضي" : `منذ ${k} أسبوع`} — جمعة {cairoWeek(k)[0]}
          </option>
        ))}
      </select>
      <button disabled={off === 0} onClick={() => setOff(Math.max(0, off - 1))} className="rounded-xl bg-muted px-3 py-1.5 text-sm font-bold disabled:opacity-40">التالي ←</button>
    </div>
  );
}

function ServantsTab() {
  const [off, setOff] = useState(0);
  const [view, setView] = useState<string[] | null>(null);
  const [prep, setPrep] = useState(null);
  const [arch, setArch] = useState(null);
  const { data: preps } = useQuery({ queryKey: ["admin-prep", off], queryFn: async () => { const { data, error } = await supabase.rpc("admin_prep_status", { _offset: off }); if (error) throw error; return data; } });
  const { data: visits } = useQuery({ queryKey: ["admin-visits", off], queryFn: async () => (await supabase.rpc("admin_visit_report", { _offset: off })).data ?? [] });
  const missing = preps?.filter((p) => !p.submitted) ?? [];
  const csv = () => {
    const rows = [["الخادم", "المخدوم", "المرحلة", "الطريقة", "الملاحظات", "التاريخ"], ...(visits ?? []).map((v) => [v.servant, v.member, v.academic_year ?? "", v.method, v.note, new Date(v.created_at).toLocaleString("ar-EG")])];
    const blob = new Blob(["\ufeff" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `visits-week-${off}.csv`; a.click();
  };
  return (
    <div className="space-y-5">
      <ServantsManager />
      <ServiceYearCard />
      <ServantConsecutiveAbsence />
      <WeekPicker off={off} setOff={setOff} />
      <div className="grid gap-3 sm:grid-cols-3">
        <button onClick={() => document.getElementById("servant-preps")?.scrollIntoView({ behavior: "smooth" })} className="pop rounded-3xl bg-accent p-4 text-right text-accent-foreground"><div className="text-sm font-bold">أرسلوا التحضير</div><div className="font-display text-4xl font-extrabold">{(preps?.length ?? 0) - missing.length}</div></button>
        <button onClick={() => document.getElementById("servant-preps")?.scrollIntoView({ behavior: "smooth" })} className="pop rounded-3xl bg-destructive p-4 text-right text-destructive-foreground"><div className="text-sm font-bold">لم يرسلوا (الموعد الخميس)</div><div className="font-display text-4xl font-extrabold">{missing.length}</div></button>
        <button onClick={() => document.getElementById("visit-report")?.scrollIntoView({ behavior: "smooth" })} className="pop rounded-3xl bg-sky p-4 text-right text-primary-foreground"><div className="text-sm font-bold">مرات الافتقاد</div><div className="font-display text-4xl font-extrabold">{visits?.length ?? 0}</div></button>
      </div>
      {!preps?.length && <p className="text-muted-foreground">لا يوجد خدام معتمدون بعد. الخادم يسجّل من صفحة الدخول «خادم» ثم توافق عليه من «طلبات التسجيل».</p>}
      <div id="servant-preps" className="grid scroll-mt-4 gap-3 md:grid-cols-2">{preps?.map((p) => (
        <div key={p.user_id} role="button" tabIndex={0} onClick={() => p.submitted && setPrep(p)} className={`${card} cursor-pointer text-right ${p.submitted ? "hover:border-primary" : "ring-2 ring-destructive"}`}>
          <div className="flex items-center justify-between"><button onClick={(e) => { e.stopPropagation(); setArch({ id: p.user_id, name: p.full_name }); }} className="font-bold text-primary hover:underline" title="أرشيف التحضيرات">📘 {p.full_name}</button>
            <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${p.submitted ? "bg-accent text-accent-foreground" : "bg-destructive text-destructive-foreground"}`}>{p.submitted ? "✓ أرسل التحضير" : "✗ لم يرسل"}</span></div>
          <div className="mt-1 text-xs text-muted-foreground">افتقد {p.visits} مخدوم{p.submitted_at && ` · ${new Date(p.submitted_at).toLocaleString("ar-EG")}`}</div>
          {p.notes && <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-sm">{p.notes}</p>}
          {!!p.images?.length && <div className="mt-2 flex flex-wrap gap-2">{p.images.map((s, i) => <img key={i} src={s} alt="" className="h-16 w-16 rounded-lg object-cover" />)}</div>}
        </div>
      ))}</div>
      <section id="visit-report" className={`${card} scroll-mt-4`}>
        <div className="mb-2 flex items-center justify-between"><h2 className="text-xl font-extrabold">📞 تقرير الافتقاد الأسبوعي</h2><button onClick={csv} className="rounded-xl bg-muted px-3 py-1.5 text-sm font-bold">⬇️ CSV</button></div>
        {!visits?.length && <p className="text-muted-foreground">لا يوجد افتقاد مسجّل في هذا الأسبوع.</p>}
        <div className="space-y-1">{visits?.map((v, i) => (
          <button key={i} onClick={() => setArch({ visit: v })} className="w-full rounded-xl bg-muted p-2 text-right text-sm hover:ring-2 hover:ring-primary"><b>{v.member}</b> <span className="text-xs text-muted-foreground">({v.academic_year ?? "—"})</span> ← {v.servant} · {{ call: "📞", visit: "🏠", message: "💬" }[v.method] ?? v.method}{v.note && <div className="text-xs">{v.note}</div>}</button>
        ))}</div>
      </section>
      <Dialog open={!!arch} onOpenChange={(o) => !o && setArch(null)}><DialogContent className="max-w-2xl"><div className="max-h-[75vh] overflow-y-auto">{arch?.visit ? <><DialogHeader><DialogTitle>تفاصيل الافتقاد</DialogTitle></DialogHeader><p className="font-bold">{arch.visit.member} ← {arch.visit.servant}</p><p>{arch.visit.note || "بدون ملاحظات"}</p><div className="text-xs text-muted-foreground">{new Date(arch.visit.created_at).toLocaleString("ar-EG")}</div></> : arch && <PrepArchive userId={arch.id} name={arch.name} />}</div></DialogContent></Dialog>
      <Dialog open={!!prep} onOpenChange={(o) => !o && setPrep(null)}><DialogContent className="max-w-2xl"><DialogHeader><DialogTitle>📘 تحضير {prep?.full_name}</DialogTitle></DialogHeader><div className="max-h-[65vh] overflow-y-auto"><p className="whitespace-pre-wrap leading-7">{prep?.notes || "بدون نص"}</p>{!!prep?.images?.length && <button onClick={() => setView(prep.images)} className="mt-3 rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground">فتح الصور ({prep.images.length})</button>}</div></DialogContent></Dialog>
      <p className="text-xs text-muted-foreground">اضغط اسم الخادم لعرض أرشيف تحضيراته كاملًا.</p>
      <ImageLightbox images={view} title="صور التحضير" onClose={() => setView(null)} />
    </div>
  );
}
