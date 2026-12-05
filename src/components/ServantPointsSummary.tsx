import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const PER = 5; // 5 نقاط لكل نشاط

export function ServantPointsSummary({ userId }: { userId: string }) {
  const { data } = useQuery({
    queryKey: ["servant-points", userId],
    enabled: !!userId,
    queryFn: async () => {
      const count = async (q: any) => ((await q).count ?? 0) as number;

      const [prep, visits, readings, logsRes] = await Promise.all([
        count(supabase.from("servant_preparations").select("id", { count: "exact", head: true }).eq("user_id", userId)),
        count(supabase.from("visitations").select("id", { count: "exact", head: true }).eq("servant_id", userId)),
        count(supabase.from("reading_completions").select("id", { count: "exact", head: true }).eq("user_id", userId)),
        supabase.from("spiritual_daily_logs").select("activity_type, points").eq("user_id", userId),
      ]);

      const logs: any[] = logsRes.data ?? [];
      const c = (t: string) => logs.filter((l) => l.activity_type === t).length;
      const fasts = logs
        .filter((l) => String(l.activity_type).startsWith("fast_"))
        .reduce((s, l) => s + (l.points ?? 0), 0);

      const items = [
        { icon: "📘", label: "إرسال التحضير", pts: prep * PER },
        { icon: "🏠", label: "الافتقاد", pts: visits * PER },
        { icon: "⛪", label: "حضور القداس", pts: c("liturgy") * PER },
        { icon: "👥", label: "حضور الخدمة", pts: c("service") * PER },
        { icon: "📖", label: "القراءات اليومية", pts: (readings + c("bible")) * PER },
        { icon: "🙏", label: "الصلاة اليومية", pts: (c("prayer_morning") + c("prayer_sunset")) * PER },
        { icon: "💝", label: "عمل الرحمة", pts: c("mercy") * PER },
        { icon: "🐟", label: "الأصوام", pts: fasts },
      ];
      return { items, total: items.reduce((s, i) => s + i.pts, 0) };
    },
  });

  if (!data) return null;

  return (
    <section className="mt-3 rounded-2xl border-2 border-border bg-card/90 p-3 shadow-sm pop float-in">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-base font-extrabold">⭐ نقاطي كخادم</h2>
        <span className="rounded-full bg-primary px-3 py-1 text-sm font-extrabold text-primary-foreground">
          {data.total} نقطة
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {data.items.map((i) => (
          <div key={i.label} className="flex flex-col items-center rounded-xl bg-muted/60 p-2 text-center">
            <span className="text-xl">{i.icon}</span>
            <span className="text-[10px] font-bold leading-tight">{i.label}</span>
            <span className="text-sm font-extrabold text-primary">{i.pts}</span>
          </div>
        ))}
      </div>
    </section>
  );
}