import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Check, BookOpen, Sun, Moon, Award, Flame, UserCheck } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { OT_BOOKS, NT_BOOK_NAMES } from "@/lib/app";

interface Props {
  userId: string;
  year: number;
  month: number;
  filter?: "prayer" | "bible" | "all";
  showMonthlySummary?: boolean;
}

interface ToggleActivityInput {
  day: number;
  type: "prayer_morning" | "prayer_sunset" | "bible";
  points: number;
  notes?: string;
}

export function DailySpiritualTracker({
  userId,
  year,
  month,
  filter = "all",
  showMonthlySummary = true,
}: Props) {
  const qc = useQueryClient();
  const daysInMonth = new Date(year, month, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  // نافذة اختيار القراءة (السفر + الإصحاح إجباري، الآية اختياري)
  const [pickDay, setPickDay] = useState<number | null>(null);
  const [readBook, setReadBook] = useState("");
  const [readChapter, setReadChapter] = useState("");
  const [readVerse, setReadVerse] = useState("");

  const openPicker = (day: number) => {
    setReadBook("");
    setReadChapter("");
    setReadVerse("");
    setPickDay(day);
  };

  const submitReading = (): void => {
    if (!readBook) {
      toast.error("اختر السفر الذي قرأته");
      return;
    }
    const ch = parseInt(readChapter, 10);
    if (!ch || ch < 1) {
      toast.error("اكتب رقم الإصحاح");
      return;
    }
    if (pickDay === null) return;

    const notes = JSON.stringify({
      book: readBook,
      chapter: ch,
      verse: readVerse.trim() || null,
    });

    toggleActivity.mutate(
      { day: pickDay, type: "bible", points: 2, notes },
      { onSuccess: () => setPickDay(null) }
    );
  };

  const readingNote = (day: number) => {
    const l: any = logs.find((x) => x.day === day && x.activity_type === "bible");
    try {
      const n = JSON.parse(l?.notes || "{}");
      return n.book
        ? `${n.book} ${n.chapter}${n.verse ? " — " + n.verse : ""}`
        : "تمت القراءة";
    } catch {
      return "تمت القراءة";
    }
  };

  // جلب تسجيلات الشهر الحالي للمستخدم الحالي
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["spiritual_daily_logs", userId, year, month],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("spiritual_daily_logs")
        .select("*")
        .eq("user_id", userId)
        .eq("year", year)
        .eq("month", month);
      if (error) throw error;
      return data ?? [];
    },
  });

  // جلب سجلات الشهر لجميع الأشخاص لملخص النقاط الشهرية
  const { data: monthAllLogs = [] } = useQuery({
    queryKey: ["spiritual_daily_logs_month_all", year, month],
    enabled: showMonthlySummary,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("spiritual_daily_logs")
        .select("user_id, activity_type, points")
        .eq("year", year)
        .eq("month", month);
      if (error) throw error;
      return data ?? [];
    },
  });

  // جلب بيانات الأشخاص من جدول profiles إن وُجد
  const { data: profiles = [] } = useQuery({
    queryKey: ["profiles_summary"],
    enabled: showMonthlySummary,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("profiles")
        .select("*");
      if (error) return [];
      return data ?? [];
    },
  });

  // جلب تسويات النقاط
  const { data: allAdjustments = [] } = useQuery({
    queryKey: ["point_adjustments_summary", year, month],
    enabled: showMonthlySummary,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("point_adjustments")
        .select("user_id, amount, reason");
      if (error) return [];
      return data ?? [];
    },
  });

  // حساب ملخص النقاط الشهرية لكل شخص
  const monthlySummary = useMemo(() => {
    const profileMap = new Map<string, string>();
    (profiles as any[]).forEach((p) => {
      if (p?.id) {
        const displayName =
          p.full_name || p.name || p.username || p.email || `مستخدم (${String(p.id).slice(0, 6)})`;
        profileMap.set(p.id, displayName);
      }
    });

    const userIds = new Set<string>([
      ...profileMap.keys(),
      ...(monthAllLogs as any[]).map((l) => l.user_id).filter(Boolean),
      ...(allAdjustments as any[]).map((a) => a.user_id).filter(Boolean),
    ]);

    const monthTag = `/${month}`;

    return Array.from(userIds)
      .map((uid) => {
        const uLogs = (monthAllLogs as any[]).filter((l) => l.user_id === uid);
        const morningCount = uLogs.filter((l) => l.activity_type === "prayer_morning").length;
        const sunsetCount = uLogs.filter((l) => l.activity_type === "prayer_sunset").length;
        const bibleDaysCount = uLogs.filter((l) => l.activity_type === "bible").length;
        const logsPoints = uLogs.reduce((acc, l) => acc + Number(l.points ?? 0), 0);

        const adjPoints = (allAdjustments as any[])
          .filter((a) => {
            if (a.user_id !== uid) return false;
            if (!a.reason) return true;
            return String(a.reason).includes(monthTag);
          })
          .reduce((acc, a) => acc + Number(a.amount ?? 0), 0);

        return {
          userId: uid,
          name: profileMap.get(uid) || `مستخدم (${String(uid).slice(0, 6)})`,
          morningCount,
          sunsetCount,
          totalPrayers: morningCount + sunsetCount,
          bibleDaysCount,
          totalPoints: logsPoints + adjPoints,
        };
      })
      .sort((a, b) => b.totalPoints - a.totalPoints);
  }, [profiles, monthAllLogs, allAdjustments, month]);

  // التحقق من حالة نشاط معين في يوم معين
  const isLogged = (day: number, type: string) => {
    return logs.some((l) => l.day === day && l.activity_type === type);
  };

  // تبديل حالة النشاط (تسجيل أو إلغاء)
  const toggleActivity = useMutation({
    mutationFn: async ({ day, type, points, notes }: ToggleActivityInput) => {
      const existing = logs.find((l) => l.day === day && l.activity_type === type);
      const activityLabel = type.includes("prayer") ? "صلاة" : "قراءة إنجيل";

      if (existing) {
        const { error } = await supabase
          .from("spiritual_daily_logs")
          .delete()
          .eq("id", existing.id);
        if (error) throw error;

        // خصم النقاط عند التراجع عن الصلاة أو القراءة
        const { error: adjError } = await (supabase as any)
          .from("point_adjustments")
          .insert({
            user_id: userId,
            amount: -Number(existing.points ?? points),
            reason: `إلغاء ${activityLabel} يوم ${day}/${month}`,
          });
        if (adjError) throw adjError;

        return { action: "removed" as const, type };
      } else {
        const { error } = await supabase.from("spiritual_daily_logs").insert({
          user_id: userId,
          year,
          month,
          day,
          activity_type: type,
          points,
          notes: notes ?? null, // السفر + الإصحاح + الآية
        });
        if (error) throw error;

        // إضافة النقاط إلى مجموع النقاط فوراً
        const { error: adjError } = await (supabase as any)
          .from("point_adjustments")
          .insert({
            user_id: userId,
            amount: points,
            reason: `${activityLabel} يوم ${day}/${month}`,
          });
        if (adjError) throw adjError;

        return { action: "added" as const, type };
      }
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["spiritual_daily_logs", userId, year, month] });
      qc.invalidateQueries({ queryKey: ["spiritual_daily_logs_month_all", year, month] });
      qc.invalidateQueries({ queryKey: ["point_adjustments_summary", year, month] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      if (res.action === "added") {
        toast.success(
          res.type.includes("prayer")
            ? "تم تسجيل الصلاة بنجاح 🙏"
            : "تم تسجيل قراءة الإنجيل 📖"
        );
      } else {
        toast.info("تم إلغاء التسجيل");
      }
    },
    onError: (err: any) => {
      toast.error(err.message || "حدث خطأ أثناء التسجيل");
    },
  });

  if (isLoading) {
    return (
      <div className="p-8 text-center text-muted-foreground font-bold">
        جاري تحميل الأنشطة...
      </div>
    );
  }

  return (
    <div className="space-y-8 my-6" dir="rtl">
      {/* 1. نشاط الصلاة */}
      {(filter === "all" || filter === "prayer") && (
        <div className="rounded-3xl border-2 border-border bg-card p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <span className="text-3xl">🙏</span>
              <h3 className="text-2xl font-black">نشاط الصلاة</h3>
            </div>
            <span className="rounded-full bg-pink-100 dark:bg-pink-950/40 px-4 py-1.5 text-xs font-bold text-pink-700 dark:text-pink-300">
              ٦٠ اختيار شهرياً · ١ نقطة لكل صلاة
            </span>
          </div>
          <p className="text-xs text-muted-foreground mb-6">
            اختر صلاة باكر (☀️) وغروب (🌙) لكل يوم من الشهر:
          </p>

          <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-3 justify-items-center">
            {days.map((day) => {
              const hasMorning = isLogged(day, "prayer_morning");
              const hasSunset = isLogged(day, "prayer_sunset");

              return (
                <div
                  key={day}
                  className="flex flex-col items-center justify-between w-14 h-16 rounded-full border-2 border-amber-200/70 bg-amber-50/40 dark:bg-amber-950/20 dark:border-amber-900/40 p-1.5 shadow-sm"
                >
                  <span className="text-[11px] font-bold text-muted-foreground">
                    يوم {day}
                  </span>
                  <div className="flex items-center gap-1.5 mb-1">
                    {/* صلاة الغروب */}
                    <button
                      type="button"
                      title="صلاة الغروب"
                      disabled={toggleActivity.isPending}
                      onClick={() =>
                        toggleActivity.mutate({
                          day,
                          type: "prayer_sunset",
                          points: 1,
                        })
                      }
                      className={`grid h-6 w-6 place-items-center rounded-full transition active:scale-90 disabled:opacity-50 ${
                        hasSunset
                          ? "bg-amber-500 text-white shadow-sm"
                          : "text-amber-500/80 hover:bg-amber-200/50"
                      }`}
                    >
                      {hasSunset ? (
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                      ) : (
                        <Moon className="h-3.5 w-3.5" />
                      )}
                    </button>

                    {/* صلاة باكر */}
                    <button
                      type="button"
                      title="صلاة باكر"
                      disabled={toggleActivity.isPending}
                      onClick={() =>
                        toggleActivity.mutate({
                          day,
                          type: "prayer_morning",
                          points: 1,
                        })
                      }
                      className={`grid h-6 w-6 place-items-center rounded-full transition active:scale-90 disabled:opacity-50 ${
                        hasMorning
                          ? "bg-amber-500 text-white shadow-sm"
                          : "text-amber-500/80 hover:bg-amber-200/50"
                      }`}
                    >
                      {hasMorning ? (
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                      ) : (
                        <Sun className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. قراءة الكتاب المقدس */}
      {(filter === "all" || filter === "bible") && (
        <div className="rounded-3xl border-2 border-border bg-card p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <span className="text-3xl">📖</span>
              <h3 className="text-2xl font-black">قراءة الكتاب المقدس</h3>
            </div>
            <span className="rounded-full bg-pink-100 dark:bg-pink-950/40 px-4 py-1.5 text-xs font-bold text-pink-700 dark:text-pink-300">
              ٣٠ اختيار شهرياً · +٢ نقطة لكل يوم
            </span>
          </div>
          <p className="text-xs text-muted-foreground mb-6">
            متابعة القراءة اليومية لكل يوم من الشهر:
          </p>

          <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-3 justify-items-center">
            {days.map((day) => {
              const hasRead = isLogged(day, "bible");

              return (
                <button
                  key={day}
                  type="button"
                  disabled={toggleActivity.isPending}
                  title={hasRead ? readingNote(day) : "سجّل ما قرأته اليوم"}
                  onClick={() => {
                    if (hasRead) {
                      if (confirm("إلغاء تسجيل قراءة هذا اليوم؟")) {
                        toggleActivity.mutate({
                          day,
                          type: "bible",
                          points: 2,
                        });
                      }
                    } else {
                      openPicker(day);
                    }
                  }}
                  className={`flex flex-col items-center justify-center w-14 h-16 rounded-full border-2 border-dashed transition active:scale-90 disabled:opacity-50 ${
                    hasRead
                      ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 shadow-sm"
                      : "border-amber-300 dark:border-amber-800 text-muted-foreground hover:bg-muted/40"
                  }`}
                >
                  {hasRead ? (
                    <Check className="h-5 w-5 stroke-[3] text-emerald-600" />
                  ) : (
                    <BookOpen className="h-4 w-4 text-amber-600 dark:text-amber-400 opacity-75" />
                  )}
                  <span className="text-[10px] font-bold mt-1">يوم {day}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. ملخص النقاط الشهرية لكل شخص */}
      {showMonthlySummary && (
        <div className="rounded-3xl border-2 border-border bg-card p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Award className="h-7 w-7 text-amber-500" />
              <div>
                <h3 className="text-2xl font-black">
                  ملخص النقاط الشهرية ({month}/{year})
                </h3>
                <p className="text-xs text-muted-foreground">
                  ترتيب الأشخاص حسب إجمالي النقاط في هذا الشهر
                </p>
              </div>
            </div>
            <span className="rounded-full bg-amber-100 dark:bg-amber-950/40 px-4 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
              {monthlySummary.length} أشخاص
            </span>
          </div>

          {monthlySummary.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
              لا توجد بيانات نقاط مسجلة لهذا الشهر بعد.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {monthlySummary.map((person, idx) => (
                <div
                  key={person.userId}
                  className={`flex items-center justify-between rounded-2xl border p-4 ${
                    person.userId === userId
                      ? "border-amber-400 bg-amber-50/40 dark:bg-amber-950/20"
                      : "border-border bg-background/70"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500/15 font-black text-amber-600 dark:text-amber-400">
                      #{idx + 1}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-extrabold truncate">
                        <UserCheck className="h-4 w-4 text-muted-foreground shrink-0" />
                        <span className="truncate">{person.name}</span>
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
      )}

      {/* نافذة اختيار ما تم قراءته في الإنجيل */}
      <Dialog open={pickDay !== null} onOpenChange={(o) => !o && setPickDay(null)}>
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader>
            <DialogTitle>📖 ماذا قرأت يوم {pickDay}؟</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <label className="block text-sm font-bold">
              السفر <span className="text-destructive">*</span>
              <select
                value={readBook}
                onChange={(e) => setReadBook(e.target.value)}
                className="mt-1 w-full rounded-xl border-2 border-border bg-background px-3 py-2"
              >
                <option value="">— اختر السفر —</option>
                <optgroup label="العهد الجديد">
                  {NT_BOOK_NAMES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="العهد القديم">
                  {OT_BOOKS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>

            <label className="block text-sm font-bold">
              رقم الإصحاح <span className="text-destructive">*</span>
              <input
                type="number"
                min={1}
                max={150}
                value={readChapter}
                onChange={(e) => setReadChapter(e.target.value)}
                className="mt-1 w-full rounded-xl border-2 border-border bg-background px-3 py-2"
              />
            </label>

            <label className="block text-sm font-bold">
              آية لمست قلبك (اختياري) 💗
              <textarea
                value={readVerse}
                onChange={(e) => setReadVerse(e.target.value)}
                rows={3}
                className="mt-1 w-full rounded-xl border-2 border-border bg-background px-3 py-2"
              />
            </label>

            <button
              type="button"
              onClick={submitReading}
              disabled={toggleActivity.isPending}
              className="w-full rounded-2xl bg-emerald-600 py-3 font-extrabold text-white disabled:opacity-50"
            >
              ✅ تسجيل القراءة (+٢ نقطة)
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
