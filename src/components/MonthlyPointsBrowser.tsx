import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { MonthlyPointsSummary, type MemberProfile } from "@/components/MonthlyPointsSummary";

const MONTHS_GC = [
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

export function MonthlyPointsBrowser({ accountType }: { accountType: "member" | "servant" }) {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [month, setMonth] = useState<number | null>(null);

  const { data: people = [], isLoading } = useQuery<MemberProfile[]>({
    queryKey: ["points-browser-people", accountType],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, photo_url")
        .eq("account_type", accountType)
        .eq("status", "approved")
        .order("full_name");
      if (error) throw error;
      return (data ?? []).map((p: any) => ({ id: p.id, name: p.full_name ?? "", avatarUrl: p.photo_url }));
    },
  });

  const who = accountType === "servant" ? "الخدام" : "المخدومين";
  const current = MONTHS_GC.find((x) => x.m === month);

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-black">📊 ملخص نقاط {who}</h2>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setYear((y) => y - 1)} className="rounded-xl bg-muted px-3 py-1.5 font-bold">‹</button>
          <span className="min-w-16 text-center font-extrabold">{year}</span>
          <button type="button" onClick={() => setYear((y) => y + 1)} disabled={year >= thisYear} className="rounded-xl bg-muted px-3 py-1.5 font-bold disabled:opacity-40">›</button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
        {MONTHS_GC.map((x) => (
          <button
            key={x.m}
            type="button"
            onClick={() => setMonth(month === x.m ? null : x.m)}
            className={`rounded-2xl border-2 p-2 text-center transition active:scale-95 ${month === x.m ? "border-amber-600 bg-amber-600 text-white shadow-md" : "border-amber-300 bg-amber-50/90 text-amber-950 hover:bg-amber-100"}`}
          >
            <div className="text-sm font-extrabold">{x.g}</div>
            <div className="text-[11px] font-bold opacity-80">{x.c}</div>
          </button>
        ))}
      </div>

      {month && current && (
        isLoading ? (
          <div className="p-6 text-center font-bold text-muted-foreground">جاري تحميل الأسماء...</div>
        ) : (
          <MonthlyPointsSummary members={people} year={year} month={month} showAllMembers title={`نقاط ${who} — ${current.g} / ${current.c} ${year}`} />
        )
      )}
    </div>
  );
}
