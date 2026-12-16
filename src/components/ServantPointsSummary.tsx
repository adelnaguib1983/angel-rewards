import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { MONTHS } from "@/lib/app";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Panel = "points" | "rank" | "badges" | null;

export function ServantPointsSummary({ userId }: { userId: string }) {
  const [panel, setPanel] = useState<Panel>(null);
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);

  // ترتيب كل الخدام بنقاطهم (من قاعدة البيانات علشان الخادم يشوف نقاط زمايله)
    const { data: board = [], isLoading: boardLoading } = useQuery({
    queryKey: ["servant-points-board"],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("servant_points_board");
      if (error) throw error;
      return (data ?? []) as { id: string; full_name: string; avatar: string; photo_url: string | null; total: number }[];
    },
  });

  const { data: badges = [] } = useQuery({
    queryKey: ["badges"],
    queryFn: async () => (await supabase.from("badges").select("*").order("threshold")).data ?? [],
  });

  // نقاطي في كل شهور السنة المختارة
  const { data: months = [], isLoading: monthsLoading } = useQuery({
    queryKey: ["servant-points-months", userId, year],
    enabled: !!userId && panel === "points",
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("servant_points_months", { _uid: userId, _year: year });
      if (error) throw error;
      return (data ?? []) as { m: number; points: number }[];
    },
  });

  const mine = board.find((b) => b.id === userId);
  const total = mine?.total ?? 0;
  const rank = board.filter((b) => b.total > total).length + 1;
  const earned = badges.filter((b: any) => total >= b.threshold);
  const yearTotal = months.reduce((s, x) => s + (x.points ?? 0), 0);
  const nowMonth = new Date().getMonth() + 1;

  const box = "flex flex-col items-center justify-center rounded-xl py-1.5 px-1 text-center transition active:scale-95 hover:brightness-110";

  return (
    <section className="mt-2 rounded-2xl border border-border/80 bg-card/95 p-2 shadow-sm">
      <div className="grid grid-cols-3 gap-2">
        {/* زر نقاطي */}
        <button type="button" onClick={() => setPanel("points")} className={`${box} bg-primary/10`}>
          <span className="text-xs">⭐</span>
          <span className="text-[11px] font-bold text-muted-foreground">نقاطي</span>
                   <span className="text-lg font-black text-primary">{boardLoading ? "…" : total}</span>
        </button>

        {/* زر ترتيبي */}
        <button type="button" onClick={() => setPanel("rank")} className={`${box} bg-sky/10`}>
          <span className="text-xs">🏆</span>
          <span className="text-[11px] font-bold text-muted-foreground">ترتيبي</span>
          <span className="text-sm font-black text-sky">#{rank}</span>
        </button>

        {/* زر الأوسمة */}
        <button type="button" onClick={() => setPanel("badges")} className={`${box} bg-amber-500/10`}>
          <span className="text-xs">🏅</span>
          <span className="text-[11px] font-bold text-muted-foreground">الأوسمة</span>
          <span className="text-sm font-black text-amber-600 dark:text-amber-400">{earned.length}</span>
        </button>
      </div>

      <Dialog open={!!panel} onOpenChange={(o) => !o && setPanel(null)}>
        <DialogContent className="max-h-[85vh] w-[94vw] max-w-lg overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-center text-xl font-black">
              {panel === "points" ? "⭐ نقاطي" : panel === "rank" ? "🏆 ترتيب الخدام" : "🏅 أوسمتي"}
            </DialogTitle>
          </DialogHeader>

          {panel === "points" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <button type="button" onClick={() => setYear((y) => y - 1)} className="rounded-xl bg-muted px-3 py-1.5 font-bold">‹</button>
                <span className="font-extrabold">{year}</span>
                <button type="button" onClick={() => setYear((y) => y + 1)} disabled={year >= thisYear} className="rounded-xl bg-muted px-3 py-1.5 font-bold disabled:opacity-40">›</button>
              </div>
              {monthsLoading ? (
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
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-2xl bg-muted p-2">
                  <div className="text-xs text-muted-foreground">مجموع {year}</div>
                  <b className="text-xl text-primary">{yearTotal}</b>
                </div>
                <div className="rounded-2xl bg-muted p-2">
                  <div className="text-xs text-muted-foreground">إجمالي نقاطي</div>
                  <b className="text-xl">{total}</b>
                </div>
              </div>
            </div>
          )}

          {panel === "rank" && (
            <ol className="space-y-1.5">
              {!board.length && <p className="text-center text-sm text-muted-foreground">لا يوجد خدام بعد.</p>}
              {board.map((b) => {
                const r = board.filter((x) => x.total > b.total).length + 1;
                const isMe = b.id === userId;
                return (
                  <li key={b.id} className={`flex items-center gap-2 rounded-xl p-2 ring-1 ${isMe ? "bg-sky/15 ring-sky" : "bg-card ring-border"}`}>
                    <span className="w-9 shrink-0 text-center font-black">{r === 1 ? "🥇" : r === 2 ? "🥈" : r === 3 ? "🥉" : `#${r}`}</span>
                    {b.photo_url ? <img src={b.photo_url} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" /> : <span className="shrink-0 text-xl">{b.avatar}</span>}
                    <span className="min-w-0 flex-1 break-words text-sm font-bold">{b.full_name}{isMe && " (أنا)"}</span>
                    <b className="shrink-0 text-primary">{b.total}</b>
                  </li>
                );
              })}
            </ol>
          )}

          {panel === "badges" && (
            <div className="space-y-3">
              {!earned.length && <p className="text-center text-sm text-muted-foreground">لسه ماحصلتش على أوسمة. كمّل وهتوصل 💪</p>}
              <div className="grid grid-cols-2 gap-2">
                {badges.map((b: any) => {
                  const got = total >= b.threshold;
                  return (
                    <div key={b.id} className={`rounded-2xl border-2 p-3 text-center ${got ? "border-amber-500 bg-amber-500/10" : "border-border bg-muted/40 opacity-60 grayscale"}`}>
                      <div className="text-4xl">{b.emoji}</div>
                      <div className="mt-1 break-words text-sm font-extrabold">{b.name}</div>
                      <div className="text-[11px] font-bold">{got ? "✓ حصلت عليه" : `باقي ${b.threshold - total} نقطة`}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
