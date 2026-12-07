import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Award, BookOpen, Flame, UserCheck } from "lucide-react";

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
}

interface DailyLogRow {
  id: string;
  user_id: string;
  year: number;
  month: number;
  day: number;
  activity_type: string;
  points: number;
}

interface PointAdjustmentRow {
  id: string;
  user_id: string;
  amount: number;
  reason?: string | null;
  created_at?: string;
}

function isAdjustmentInMonth(
  adj: PointAdjustmentRow,
  year: number,
  month: number
): boolean {
  if (adj.created_at) {
    const dt = new Date(adj.created_at);
    if (!Number.isNaN(dt.getTime())) {
      return dt.getFullYear() === year && dt.getMonth() + 1 === month;
    }
  }
  if (adj.reason) {
    return adj.reason.includes(`/${month}`);
  }
  return true;
}

export function MonthlyPointsSummary({
  members,
  year,
  month,
  currentUserId,
  showAllMembers = false,
}: Props) {
  const visibleMembers = useMemo(() => {
    if (showAllMembers) return members;
    if (currentUserId) {
      return members.filter((m) => m.id === currentUserId);
    }
    return members;
  }, [members, currentUserId, showAllMembers]);

  const {
    data: logs = [],
    isLoading: logsLoading,
    error: logsError,
  } = useQuery<DailyLogRow[]>({
    queryKey: ["monthly_points_logs", year, month],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("spiritual_daily_logs")
        .select("id, user_id, year, month, day, activity_type, points")
        .eq("year", year)
        .eq("month", month);
      if (error) throw error;
      return data ?? [];
    },
  });

  const {
    data: adjustments = [],
    isLoading: adjLoading,
    error: adjError,
  } = useQuery<PointAdjustmentRow[]>({
    queryKey: ["monthly_points_adjustments", year, month],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("point_adjustments")
        .select("id, user_id, amount, reason, created_at");
      if (error) throw error;
      return data ?? [];
    },
  });

  const summaryByPerson = useMemo(() => {
    return visibleMembers
      .map((member) => {
        const userLogs = logs.filter((l) => l.user_id === member.id);

        const morningCount = userLogs.filter(
          (l) => l.activity_type === "prayer_morning"
        ).length;
        const sunsetCount = userLogs.filter(
          (l) => l.activity_type === "prayer_sunset"
        ).length;
        const bibleDaysCount = userLogs.filter(
          (l) => l.activity_type === "bible"
        ).length;

        const logsPoints = userLogs.reduce(
          (sum, l) => sum + Number(l.points ?? 0),
          0
        );

        const userMonthAdjustments = adjustments
          .filter(
            (a) => a.user_id === member.id && isAdjustmentInMonth(a, year, month)
          )
          .reduce((sum, a) => sum + Number(a.amount ?? 0), 0);

        const totalPoints = logsPoints + userMonthAdjustments;

        const displayName =
          member.name && member.name.trim().length > 0
            ? member.name
            : `مستخدم (${member.id.slice(0, 6)})`;

        return {
          ...member,
          displayName,
          morningCount,
          sunsetCount,
          totalPrayers: morningCount + sunsetCount,
          bibleDaysCount,
          logsPoints,
          adjustmentsPoints: userMonthAdjustments,
          totalPoints,
        };
      })
      .sort((a, b) => b.totalPoints - a.totalPoints);
  }, [visibleMembers, logs, adjustments, year, month]);

  if (logsLoading || adjLoading) {
    return (
      <div className="p-6 text-center text-muted-foreground font-bold">
        جاري حساب ملخص النقاط الشهرية...
      </div>
    );
  }

  if (logsError || adjError) {
    return (
      <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-center text-sm font-bold text-destructive">
        تعذّر تحميل ملخص النقاط الشهرية.
      </div>
    );
  }

  return (
    <div
      className="rounded-3xl border-2 border-border bg-card p-5 shadow-sm space-y-5"
      dir="rtl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Award className="h-7 w-7 text-amber-500" />
          <div>
            <h3 className="text-xl font-black">
              ملخص النقاط الشهرية ({month}/{year})
            </h3>
            <p className="text-xs text-muted-foreground">
              ترتيب الأشخاص حسب إجمالي النقاط في الشهر المحدد
            </p>
          </div>
        </div>
        <span className="rounded-full bg-amber-100 dark:bg-amber-950/40 px-3.5 py-1 text-xs font-bold text-amber-800 dark:text-amber-300">
          {summaryByPerson.length} أشخاص
        </span>
      </div>

      {summaryByPerson.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          لا يوجد أشخاص لعرض ملخص النقاط لهم.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {summaryByPerson.map((person, index) => (
            <div
              key={person.id}
              className="flex items-center justify-between rounded-2xl border border-border bg-background/70 p-4 transition hover:border-amber-400/60"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500/15 font-black text-amber-600 dark:text-amber-400">
                  #{index + 1}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-extrabold truncate">
                    <UserCheck className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="truncate">{person.displayName}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Flame className="h-3.5 w-3.5 text-amber-500" />
                      صلوات: {person.totalPrayers} (☀️ {person.morningCount} / 🌙{" "}
                      {person.sunsetCount})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5 text-emerald-600" />
                      قراءة: {person.bibleDaysCount} أيام
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-left shrink-0 mr-2">
                <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                  {person.totalPoints}
                </div>
                <div className="text-[11px] font-bold text-muted-foreground">
                  نقطة
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
