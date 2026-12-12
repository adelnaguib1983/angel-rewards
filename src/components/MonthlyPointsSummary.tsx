import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSettings } from "@/lib/app";
import { Award, BookOpen, ChevronDown, ChevronUp, Flame, UserCheck } from "lucide-react";

export interface MemberProfile {
  id: string;
  name: string;
  avatarUrl?: string | null;
}

interface Props {
  members: MemberProfile[];
  year: number;
  month: number;
  currentUserId?: string;
  showAllMembers?: boolean;
  title?: string;
}

interface DailyLogRow { id: string; user_id: string; year: number; month: number; day: number; activity_type: string; points: number; }
interface WeeklyLogRow { id: string; user_id: string; week: number; activity: string; points: number; }
interface PointAdjustmentRow { id: string; user_id: string; amount: number; reason?: string | null; created_at?: string; }
interface RecordRow { key: string; sort: number; when: string; label: string; points: number; }

const DAILY_LABELS: Record<string, string> = {
  prayer_morning: "☀️ صلاة باكر",
  prayer_sunset: "🌙 صلاة الغروب",
  bible: "📖 قراءة الكتاب المقدس",
  liturgy: "⛪ حضور القداس",
  service: "🤝 الخدمة",
  mercy: "❤️ عمل رحمة",
};

function dailyLabel(type: string) {
  if (DAILY_LABELS[type]) return DAILY_LABELS[type];
  if (type.startsWith("fast_")) return "🐟 صوم";
  return type;
}

export function MonthlyPointsSummary({ members, year, month, currentUserId, showAllMembers = false, title }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: settings } = useSettings();

  const visibleMembers = useMemo(() => {
    if (showAllMembers) return members;
    if (currentUserId) return members.filter((m) => m.id === currentUserId);
    return members;
  }, [members, currentUserId, showAllMembers]);

  const monthStart = new Date(year, month - 1, 1).toISOString();
  const monthEnd = new Date(year, month, 1).toISOString();

  const { data: logs = [], isLoading: logsLoading, error: logsError } = useQuery<DailyLogRow[]>({
    queryKey: ["monthly_points_logs", year, month],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("spiritual_daily_logs")
        .select("id, user_id, year, month, day, activity_type, points")
        .eq("year", year)
        .eq("month", month);
      if (error) throw error;
      return (data ?? []) as DailyLogRow[];
    },
  });

  const { data: weekly = [], isLoading: weeklyLoading, error: weeklyError } = useQuery<WeeklyLogRow[]>({
    queryKey: ["monthly_points_weekly", year, month],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("activity_logs")
        .select("id, user_id, week, activity, points")
        .eq("year", year)
        .eq("month", month)
        .eq("status", "approved");
      if (error) throw error;
      return (data ?? []) as WeeklyLogRow[];
    },
  });

  const { data: adjustments = [], isLoading: adjLoading, error: adjError } = useQuery<PointAdjustmentRow[]>({
    queryKey: ["monthly_points_adjustments", year, month],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("point_adjustments")
        .select("id, user_id, amount, reason, created_at")
        .gte("created_at", monthStart)
        .lt("created_at", monthEnd);
      if (error) throw error;
      return (data ?? []) as PointAdjustmentRow[];
    },
  });

  const activityLabel = (key: string) => {
    const s = ((settings ?? []) as any[]).find((x) => x.key === key);
    return s ? `${s.emoji ?? ""} ${s.label}` : key;
  };

  const summaryByPerson = useMemo(() => {
    return visibleMembers
      .map((member) => {
        const userLogs = logs.filter((l) => l.user_id === member.id);
        const userWeekly = weekly.filter((w) => w.user_id === member.id);
        const userAdj = adjustments.filter((a) => a.user_id === member.id);

        const morningCount = userLogs.filter((l) => l.activity_type === "prayer_morning").length;
        const sunsetCount = userLogs.filter((l) => l.activity_type === "prayer_sunset").length;
        const bibleDaysCount = userLogs.filter((l) => l.activity_type === "bible").length;

        const logsPoints = userLogs.reduce((s, l) => s + Number(l.points ?? 0), 0);
        const weeklyPoints = userWeekly.reduce((s, w) => s + Number(w.points ?? 0), 0);
        const adjustmentsPoints = userAdj.reduce((s, a) => s + Number(a.amount ?? 0), 0);

        const records: RecordRow[] = [
          ...userLogs.map((l) => ({ key: `d-${l.id}`, sort: l.day, when: `${l.day}/${month}`, label: dailyLabel(l.activity_type), points: Number(l.points ?? 0) })),
          ...userWeekly.map((w) => ({ key: `w-${w.id}`, sort: (w.week - 1) * 7 + 1, when: `الأسبوع ${w.week}`, label: activityLabel(w.activity), points: Number(w.points ?? 0) })),
          ...userAdj.map((a) => {
            const d = a.created_at ? new Date(a.created_at) : null;
            return { key: `a-${a.id}`, sort: d ? d.getDate() : 0, when: d ? `${d.getDate()}/${month}` : "", label: `✏️ ${a.reason || "تعديل من المشرف"}`, points: Number(a.amount ?? 0) };
          }),
        ].sort((x, y) => x.sort - y.sort);

        return {
          ...member,
          displayName: member.name?.trim() ? member.name : `مستخدم (${member.id.slice(0, 6)})`,
          morningCount,
          sunsetCount,
          totalPrayers: morningCount + sunsetCount,
          bibleDaysCount,
          totalPoints: logsPoints + weeklyPoints + adjustmentsPoints,
          records,
        };
      })
      .sort((a, b) => b.totalPoints - a.totalPoints);
  }, [visibleMembers, logs, weekly, adjustments, settings, month]);

  if (logsLoading || weeklyLoading || adjLoading) {
    return <div className="p-6 text-center font-bold text-muted-foreground">جاري حساب ملخص النقاط الشهرية...</div>;
  }

  if (logsError || weeklyError || adjError) {
    return (
      <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-center text-sm font-bold text-destructive">
        تعذّر تحميل ملخص النقاط الشهرية.
      </div>
    );
  }

  return (
    <div className="space-y-5 rounded-3xl border-2 border-border bg-card p-5 shadow-sm" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Award className="h-7 w-7 text-amber-500" />
          <div>
            <h3 className="text-xl font-black">{title ?? `ملخص النقاط الشهرية (${month}/${year})`}</h3>
            <p className="text-xs text-muted-foreground">اضغط على أي اسم لعرض سجل نقاطه في الشهر</p>
          </div>
        </div>
        <span className="rounded-full bg-amber-100 px-3.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
          {summaryByPerson.length} أشخاص
        </span>
      </div>

      {summaryByPerson.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          لا يوجد أشخاص لعرض ملخص النقاط لهم.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {summaryByPerson.map((person, index) => {
            const isOpen = openId === person.id;
            return (
              <div key={person.id} className={`rounded-2xl border bg-background/70 transition ${isOpen ? "border-amber-400 md:col-span-2" : "border-border hover:border-amber-400/60"}`}>
                <button type="button" onClick={() => setOpenId(isOpen ? null : person.id)} className="flex w-full items-center justify-between p-4 text-right">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500/15 font-black text-amber-600 dark:text-amber-400">#{index + 1}</div>
                    <div className="min-w-0">
                      <div className="flex items-start gap-1.5 font-extrabold leading-snug">
                        <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                        <span className="break-words">{person.displayName}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Flame className="h-3.5 w-3.5 text-amber-500" />
                          صلوات: {person.totalPrayers} (☀️ {person.morningCount} / 🌙 {person.sunsetCount})
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5 text-emerald-600" />
                          قراءة: {person.bibleDaysCount} أيام
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mr-2 flex shrink-0 items-center gap-2">
                    <div className="text-left">
                      <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">{person.totalPoints}</div>
                      <div className="text-[11px] font-bold text-muted-foreground">نقطة</div>
                    </div>
                    {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-border p-3">
                    {person.records.length === 0 ? (
                      <p className="text-center text-sm text-muted-foreground">لا يوجد نقاط مسجلة في هذا الشهر.</p>
                    ) : (
                      <div className="max-h-80 space-y-1.5 overflow-y-auto">
                        {person.records.map((r) => (
                          <div key={r.key} className="flex items-center justify-between gap-2 rounded-xl bg-muted/60 px-3 py-2 text-sm">
                            <span className="w-20 shrink-0 text-xs font-bold text-muted-foreground">{r.when}</span>
                            <span className="flex-1 break-words">{r.label}</span>
                            <b className={r.points < 0 ? "text-destructive" : "text-emerald-600 dark:text-emerald-400"}>{r.points > 0 ? `+${r.points}` : r.points}</b>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
