import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const PER = 5;

export function ServantPointsSummary({ userId }: { userId: string }) {
  const { data } = useQuery({
    queryKey: ["servant-summary-compact", userId],
    enabled: !!userId,
    queryFn: async () => {
      const count = async (q: any) => ((await q).count ?? 0) as number;

      // 1. حساب نقاط الخادم الحالي
      const [prep, visits, readings, logsRes, badgesRes, allServantsRes] = await Promise.all([
        count(supabase.from("servant_preparations").select("id", { count: "exact", head: true }).eq("user_id", userId)),
        count(supabase.from("visitations").select("id", { count: "exact", head: true }).eq("servant_id", userId)),
        count(supabase.from("reading_completions").select("id", { count: "exact", head: true }).eq("user_id", userId)),
        supabase.from("spiritual_daily_logs").select("activity_type, points").eq("user_id", userId),
        supabase.from("badges").select("threshold"),
        supabase.from("profiles").select("id").eq("account_type", "servant").eq("status", "approved"),
      ]);

      const logs: any[] = logsRes.data ?? [];
      const c = (t: string) => logs.filter((l) => l.activity_type === t).length;
      const fasts = logs
        .filter((l) => String(l.activity_type).startsWith("fast_"))
        .reduce((s, l) => s + (l.points ?? 0), 0);

      const myTotal =
        prep * PER +
        visits * PER +
        c("liturgy") * PER +
        c("service") * PER +
        (readings + c("bible")) * PER +
        (c("prayer_morning") + c("prayer_sunset")) * PER +
        c("mercy") * PER +
        fasts;

      // 2. عدد الأوسمة المكتسبة
      const badges = badgesRes.data ?? [];
      const earnedBadges = badges.filter((b) => myTotal >= b.threshold).length;

      // 3. الترتيب بين الخدام
      let rank = 1;
      const servantIds = (allServantsRes.data ?? []).map((s) => s.id).filter((id) => id !== userId);
      if (servantIds.length > 0) {
        const { data: otherLogs } = await supabase
          .from("spiritual_daily_logs")
          .select("user_id, points")
          .in("user_id", servantIds);
        
        const otherTotals: Record<string, number> = {};
        (otherLogs ?? []).forEach((l) => {
          otherTotals[l.user_id] = (otherTotals[l.user_id] ?? 0) + (l.points ?? PER);
        });

        const higherScores = Object.values(otherTotals).filter((score) => score > myTotal).length;
        rank = higherScores + 1;
      }

      return { total: myTotal, rank, badgesCount: earnedBadges };
    },
  });

  if (!data) return null;

  return (
    <section className="mt-2 rounded-2xl border border-border/80 bg-card/95 p-2 shadow-sm">
      <div className="grid grid-cols-3 gap-2">
        {/* مربع نقاطي */}
        <div className="flex flex-col items-center justify-center rounded-xl bg-primary/10 py-1.5 px-1 text-center">
          <span className="text-xs">⭐</span>
          <span className="text-[11px] font-bold text-muted-foreground">نقاطي</span>
          <span className="text-sm font-black text-primary">{data.total}</span>
        </div>

        {/* مربع ترتيبي */}
        <div className="flex flex-col items-center justify-center rounded-xl bg-sky/10 py-1.5 px-1 text-center">
          <span className="text-xs">🏆</span>
          <span className="text-[11px] font-bold text-muted-foreground">ترتيبي</span>
          <span className="text-sm font-black text-sky">#{data.rank}</span>
        </div>

        {/* مربع الأوسمة */}
        <div className="flex flex-col items-center justify-center rounded-xl bg-amber-500/10 py-1.5 px-1 text-center">
          <span className="text-xs">🏅</span>
          <span className="text-[11px] font-bold text-muted-foreground">الأوسمة</span>
          <span className="text-sm font-black text-amber-600 dark:text-amber-400">{data.badgesCount}</span>
        </div>
      </div>
    </section>
  );
}
