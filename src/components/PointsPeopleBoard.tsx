// @ts-nocheck -- strict index/optional checks relaxed for this screen; runtime guarded
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSettings } from "@/lib/app";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** شهور السنة بالميلادي والقبطي */
export const MONTHS_GC = [
  { m: 1, g: "يناير", c: "طوبة" },
  { m: 2, g: "فبراير", c: "أمشير" },
  { m: 3, g: "مارس", c: "برمهات" },
  { m: 4, g: "أبريل", c: "برمودة" },
  { m: 5, g: "مايو", c: "بشنس" },
  { m: 6, g: "يونيو", c: "بؤونة" },
  { m: 7, g: "يوليو", c: "أبيب" },
  { m: 8, g: "أغسطس", c: "مسرى" },
  { m: 9, g: "سبتمبر", c: "توت" },
  { m: 10, g: "أكتوبر", c: "بابه" },
  { m: 11, g: "نوفمبر", c: "هاتور" },
  { m: 12, g: "ديسمبر", c: "كيهك" },
];

type BoardRow = { id: string; full_name: string; avatar: string | null; photo_url: string | null; total: number; months: number[] };
type DetailRow = { src: string; code: string | null; d: string | null; wk: number | null; points: number };

const DAILY_LABELS: Record<string, string> = {
  prayer_morning: "☀️ صلاة باكر",
  prayer_sunset: "🌙 صلاة الغروب",
  bible: "📖 قراءة الكتاب المقدس",
  liturgy: "⛪ حضور القداس",
  service: "🤝 الخدمة",
  mercy: "❤️ عمل رحمة",
};

function Avatar({ photo, avatar, size = "h-9 w-9" }: { photo?: string | null; avatar?: string | null; size?: string }) {
  return photo
    ? <img src={photo} alt="" className={`${size} shrink-0 rounded-full object-cover`} />
    : <span className={`${size} grid shrink-0 place-items-center rounded-full bg-muted text-xl`}>{avatar || "👤"}</span>;
}

/** قائمة الأسماء تحت شهور السنة: كل اسم وجنبه مجموع نقاطه في السنة */
export function PointsPeopleBoard({ accountType, year }: { accountType: "member" | "servant"; year: number }) {
  const [person, setPerson] = useState<BoardRow | null>(null);
  const [q, setQ] = useState("");

  const { data: rows = [], isLoading, isError } = useQuery<BoardRow[]>({
    queryKey: ["points-year-board", accountType, year],
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("points_year_board", { _type: accountType, _year: year });
      if (error) throw error;
      return (data ?? []) as BoardRow[];
    },
  });

  const who = accountType === "servant" ? "الخدام" : "المخدومين";
  const list = rows.filter((r) => !q.trim() || (r.full_name ?? "").includes(q.trim()));

  return (
    <section className="space-y-3 rounded-3xl border-2 border-border bg-card p-4 shadow-sm" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-black">👥 أسماء {who} ومجموع نقاط {year}</h3>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">{rows.length} اسم</span>
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث بالاسم..." className="w-full rounded-xl border-2 border-border bg-background px-3 py-2 text-sm" />

      {isLoading && !rows.length && <p className="p-4 text-center font-bold text-muted-foreground">جاري تحميل الأسماء...</p>}
      {isError && !rows.length && <p className="p-4 text-center text-sm font-bold text-destructive">تعذّر تحميل الأسماء. افتح التبويب مرة وانت متصل بالنت.</p>}
      {!isLoading && !isError && !list.length && <p className="p-4 text-center text-sm text-muted-foreground">لا توجد أسماء.</p>}

      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {list.map((r) => {
          const rank = rows.filter((x) => x.total > r.total).length + 1;
          return (
            <button key={r.id} type="button" onClick={() => setPerson(r)}
              className="flex w-full items-center gap-3 rounded-2xl border-2 border-border bg-background/70 p-3 text-right transition hover:border-amber-400 active:scale-[0.99]">
              <span className="w-8 shrink-0 text-center text-sm font-black text-amber-600">{rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank}`}</span>
              <Avatar photo={r.photo_url} avatar={r.avatar} />
              <span className="min-w-0 flex-1 break-words font-extrabold leading-snug">{r.full_name || "بدون اسم"}</span>
              <span className="shrink-0 text-left">
                <span className="block text-xl font-black text-emerald-600">{r.total}</span>
                <span className="block text-[10px] font-bold text-muted-foreground">نقطة</span>
              </span>
            </button>
          );
        })}
      </div>

      <PersonYearDialog person={person} accountType={accountType} year={year} onClose={() => setPerson(null)} />
    </section>
  );
}

/** نافذة الشخص: شهور السنة ونقاط كل شهر، والضغط على الشهر يعرض التفاصيل كاملة */
function PersonYearDialog({ person, accountType, year, onClose }: { person: BoardRow | null; accountType: "member" | "servant"; year: number; onClose: () => void }) {
  const [month, setMonth] = useState<number | null>(null);
  const close = () => { setMonth(null); onClose(); };

  return (
    <Dialog open={!!person} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-h-[88vh] w-[95vw] max-w-lg overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-right text-lg font-black">
            <Avatar photo={person?.photo_url} avatar={person?.avatar} size="h-10 w-10" />
            <span className="min-w-0 flex-1 break-words">{person?.full_name}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="rounded-2xl bg-emerald-50 p-3 text-center">
          <div className="text-xs font-bold text-emerald-800">مجموع نقاط {year}</div>
          <div className="text-3xl font-black text-emerald-600">{person?.total ?? 0}</div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {MONTHS_GC.map((x) => {
            const pts = person?.months?.[x.m - 1] ?? 0;
            const on = month === x.m;
            return (
              <button key={x.m} type="button" onClick={() => setMonth(on ? null : x.m)}
                className={`rounded-2xl border-2 p-2 text-center transition active:scale-95 ${on ? "border-amber-600 bg-amber-600 text-white" : pts > 0 ? "border-amber-300 bg-amber-50 text-amber-950" : "border-border bg-muted/40 text-muted-foreground"}`}>
                <div className="text-xs font-extrabold">{x.g}</div>
                <div className="text-[10px] font-bold opacity-80">{x.c}</div>
                <div className="text-lg font-black">{pts}</div>
              </button>
            );
          })}
        </div>

        {person && month && <MonthDetails uid={person.id} accountType={accountType} year={year} month={month} />}
      </DialogContent>
    </Dialog>
  );
}

function MonthDetails({ uid, accountType, year, month }: { uid: string; accountType: "member" | "servant"; year: number; month: number }) {
  const { data: settings } = useSettings();
  const { data: rows = [], isLoading, isError } = useQuery<DetailRow[]>({
    queryKey: ["person-points-details", uid, accountType, year, month],
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("person_points_details", { _uid: uid, _type: accountType, _year: year, _month: month });
      if (error) throw error;
      return (data ?? []) as DetailRow[];
    },
  });

  const activityLabel = (key: string) => {
    const s = ((settings ?? []) as any[]).find((x) => x.key === key);
    return s ? `${s.emoji ?? ""} ${s.label}` : key;
  };
  const label = (r: DetailRow) => {
    const c = r.code ?? "";
    if (r.src === "daily") return DAILY_LABELS[c] ?? (c.startsWith("fast_") ? "🐟 صوم" : c);
    if (r.src === "weekly") return activityLabel(c);
    if (r.src === "adj") return `✏️ ${c || "تعديل من المشرف"}`;
    if (r.src === "prep") return "📘 تحضير الأسبوع";
    if (r.src === "visit") return `🏠 افتقاد ${c}`;
    if (r.src === "reading") return `📖 قراءة ${c}`;
    return c;
  };
  const when = (r: DetailRow) => (r.d ? `${Number(r.d.slice(8, 10))}/${month}` : r.wk ? `الأسبوع ${r.wk}` : "");
  const total = rows.reduce((s, r) => s + Number(r.points ?? 0), 0);
  const cur = MONTHS_GC[month - 1];

  return (
    <div className="space-y-2 rounded-2xl border-2 border-amber-300 p-3">
      <div className="flex items-center justify-between">
        <b>تفاصيل {cur.g} / {cur.c} {year}</b>
        <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-sm font-black text-emerald-700">{total} نقطة</span>
      </div>
      {isLoading && !rows.length && <p className="text-center text-sm text-muted-foreground">جاري التحميل...</p>}
      {isError && !rows.length && <p className="text-center text-sm text-destructive">تعذّر تحميل التفاصيل.</p>}
      {!isLoading && !isError && !rows.length && <p className="text-center text-sm text-muted-foreground">لا توجد نقاط في الشهر ده.</p>}
      <div className="max-h-80 space-y-1.5 overflow-y-auto">
        {rows.map((r, i) => (
          <div key={i} className="flex items-center justify-between gap-2 rounded-xl bg-muted/60 px-3 py-2 text-sm">
            <span className="w-16 shrink-0 text-xs font-bold text-muted-foreground">{when(r)}</span>
            <span className="flex-1 break-words">{label(r)}</span>
            <b className={r.points < 0 ? "text-destructive" : "text-emerald-600"}>{r.points > 0 ? `+${r.points}` : r.points}</b>
          </div>
        ))}
      </div>
    </div>
  );
}