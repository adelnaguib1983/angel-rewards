import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { triggerCheerEffect } from "@/lib/cheerEffects";
export interface ChurchFast {
  id: string;
  name: string;
  days: number;
  description: string;
  rules: string;
  feastDate: string;
  seasonStartMonth: number; // تقديري حسب التقويم
  seasonStartDay: number;
  seasonEndMonth: number;
  seasonEndDay: number;
  basePoints: number;
}

export const CHURCH_FASTS: ChurchFast[] = [
  {
    id: "wed_fri",
    name: "صوم الأربعاء والجمعة",
    days: 2,
    description: "صوم أسبوعي تذكاراً لتآمر يهوذا وصلب السيد المسيح (ما عدا فترة الخماسين).",
    rules: "انقطاعي حتى الساعة الثالثة ظهراً بدون سمك.",
    feastDate: "كل يوم أحد (القيامة الأسبوعية)",
    seasonStartMonth: 1, seasonStartDay: 1, seasonEndMonth: 12, seasonEndDay: 31,
    basePoints: 10,
  },
  {
    id: "nativity",
    name: "صوم الميلاد المجيد",
    days: 43,
    description: "40 يوماً تذكار صوم موسى النبي + 3 أيام تذكار معجزة نقل جبل المقطم.",
    rules: "صوم من الدرجة الثانية (يُسمح فيه بالسمك ما عدا الأربعاء والجمعة).",
    feastDate: "7 يناير (29 كيهك)",
    seasonStartMonth: 11, seasonStartDay: 25, seasonEndMonth: 1, seasonEndDay: 6,
    basePoints: 100,
  },
  {
    id: "jonah",
    name: "صوم يونان (نينوى)",
    days: 3,
    description: "تذكار توبة أهل نينوى وخروج يونان من جوف الحوت، يسبق الصوم الكبير بأسبوعين.",
    rules: "صوم انقطاعي مشدد من الدرجة الأولى (لا يُسمح فيه بالسمك).",
    feastDate: "فصح يونان",
    seasonStartMonth: 2, seasonStartDay: 10, seasonEndMonth: 2, seasonEndDay: 13,
    basePoints: 30,
  },
  {
    id: "great_lent",
    name: "الصوم الكبير المقدس",
    days: 55,
    description: "أسبوع الاستعداد + الأربعين المقدسة + أسبوع الآلام.",
    rules: "صوم من الدرجة الأولى بأعلى درجات النسك والانقطاع وبدون سمك.",
    feastDate: "عيد القيامة المجيد",
    seasonStartMonth: 2, seasonStartDay: 20, seasonEndMonth: 4, seasonEndDay: 15,
    basePoints: 150,
  },
  {
    id: "apostles",
    name: "صوم الآباء الرسل",
    days: 29, // يتغير سنوياً
    description: "يبدأ في اليوم التالي لأحد العنصرة وينتهي بعيد استشهاد بطرس وبولس.",
    rules: "صوم من الدرجة الثانية (يُسمح فيه بأكل السمك).",
    feastDate: "12 يوليو (5 أبيب)",
    seasonStartMonth: 6, seasonStartDay: 15, seasonEndMonth: 7, seasonEndDay: 11,
    basePoints: 60,
  },
  {
    id: "st_mary",
    name: "صوم السيدة العذراء",
    days: 15,
    description: "من 1 مسرى إلى 16 مسرى محبة في أم النور وطلباً لشفاعتها.",
    rules: "صوم من الدرجة الثانية (يُسمح فيه بالسمك حسب تدبير أب الاعتراف).",
    feastDate: "22 أغسطس (16 مسرى)",
    seasonStartMonth: 8, seasonStartDay: 7, seasonEndMonth: 8, seasonEndDay: 21,
    basePoints: 50,
  },
  {
    id: "paramoun_epiphany",
    name: "صوم برمون الغطاس",
    days: 1, // قد يكون 2 أو 3 إذا جاء الغطاس الأحد أو الإثنين
    description: "استعداد نسكي بالتذلل والصوم قبل الاحتفال بعيد الغطاس.",
    rules: "انقطاعي مشدد بدون سمك.",
    feastDate: "19 يناير (11 طوبة)",
    seasonStartMonth: 1, seasonStartDay: 18, seasonEndMonth: 1, seasonEndDay: 18,
    basePoints: 20,
  },
];

// 1. معادلة حساب النقاط التنازلية
export function calculateFastingPoints(fast: ChurchFast, dayOfFast: number): number {
  if (dayOfFast <= 1) return fast.basePoints; // من صام من اليوم الأول يحصل على العلامة كاملة
  // كل يوم تأخير يقلل النسبة تدريجياً، مع ضمان حد أدنى 20% من النقاط
  const penalty = Math.min(0.8, (dayOfFast - 1) / fast.days);
  return Math.max(Math.round(fast.basePoints * 0.2), Math.round(fast.basePoints * (1 - penalty)));
}

// 2. حساب رقم يوم الصوم الحالي من تاريخ البداية التقديري
function getCurrentDayOfFast(fast: ChurchFast, now: Date = new Date()): number {
  if (fast.id === "wed_fri") {
    const day = now.getDay(); // 3 = الأربعاء، 5 = الجمعة
    if (day === 3) return 1;
    if (day === 5) return 2;
    return 1;
  }

  const year = now.getFullYear();
  let startDate = new Date(year, fast.seasonStartMonth - 1, fast.seasonStartDay);

  // لو الصوم يبدأ أواخر السنة (مثل الميلاد في 25 نوفمبر) ونحن الآن في يناير
  const wrapsYear = fast.seasonEndMonth < fast.seasonStartMonth;
  if (wrapsYear && now.getMonth() + 1 <= fast.seasonEndMonth) {
    startDate = new Date(year - 1, fast.seasonStartMonth - 1, fast.seasonStartDay);
  }

  const todayMidnight = new Date(year, now.getMonth(), now.getDate());
  const startMidnight = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const diffDays = Math.floor((todayMidnight.getTime() - startMidnight.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  return Math.min(fast.days, Math.max(1, diffDays));
}

// 3. حساب الأيام المتبقية في الصوم
function getRemainingDaysOfFast(fast: ChurchFast, currentDay: number): number {
  return Math.max(0, fast.days - currentDay);
}

// 4. التحقق هل الصوم في موسمه الحالي أم لا
function isFastInSeason(fast: ChurchFast, now: Date = new Date()): boolean {
  if (fast.id === "wed_fri") {
    const day = now.getDay();
    return day === 3 || day === 5; // متاح الأربعاء والجمعة
  }

  const currentVal = (now.getMonth() + 1) * 100 + now.getDate();
  const startVal = fast.seasonStartMonth * 100 + fast.seasonStartDay;
  const endVal = fast.seasonEndMonth * 100 + fast.seasonEndDay;

  if (startVal <= endVal) {
    return currentVal >= startVal && currentVal <= endVal;
  }
  // حالة عبور نهاية السنة (مثل نوفمبر إلى يناير)
  return currentVal >= startVal || currentVal <= endVal;
}

interface ChurchFastsProps {
  userId: string;
}

export function ChurchFasts({ userId }: ChurchFastsProps) {
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [registeredIds, setRegisteredIds] = useState<Record<string, boolean>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRegisterFast = async (fast: ChurchFast, currentDay: number) => {
    if (!userId || submittingId) return;

    setErrorMsg(null);
    setSubmittingId(fast.id);
    const calculatedPoints = calculateFastingPoints(fast, currentDay);

    const { error } = await supabase.rpc("register_church_fast", {
      _fast_id: fast.id,
      _fast_name: fast.name,
      _points: calculatedPoints,
      _day_of_fast: currentDay,
    });

    setSubmittingId(null);

    if (error) {
      console.error("Error registering fast points:", error);
      const detailedError = error.message || "تعذر تسجيل الصيام، حاول مرة أخرى.";
      setErrorMsg(detailedError);
      alert(`تعذر تسجيل الصيام: ${detailedError}`);
      return;
    }

    setRegisteredIds((prev) => ({ ...prev, [fast.id]: true }));

    triggerCheerEffect({
      type: "fast",
      title: "صوم مقبول ومبارك! 🙏",
      subtitle: `${fast.name} — اليوم ${currentDay}`,
      points: calculatedPoints,
    });

    alert(`تم تسجيل صيامك في ${fast.name} وإضافة ${calculatedPoints} نقطة.`);
  };
  const { error } = await supabase.rpc("register_church_fast", {
  _fast_id: fast.id,
  _fast_name: fast.name,
  _points: calculatedPoints,
  _day_of_fast: currentDay,
});

  const now = new Date();
  const activeFasts = CHURCH_FASTS.filter((fast) => isFastInSeason(fast, now));

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-bold">أصوام الكنيسة</h2>

      {/* ملخص الصوم الحالي والأيام المنقضية والمتبقية */}
      <div className="rounded-xl border bg-amber-50/70 p-4 space-y-2">
        <div className="text-sm font-extrabold">📌 موقف الصوم الآن:</div>
        {activeFasts.length === 0 ? (
          <p className="text-sm text-gray-700">لا يوجد صوم موسمي نشط اليوم خارج صوم الأربعاء والجمعة.</p>
        ) : (
          <div className="space-y-2">
            {activeFasts.map((fast) => {
              const currentDay = getCurrentDayOfFast(fast, now);
              const remainingDays = getRemainingDaysOfFast(fast, currentDay);
              return (
                <div key={fast.id} className="rounded-lg bg-white/80 p-3 border text-sm space-y-1">
                  <div className="font-bold text-primary">أنت الآن في: {fast.name}</div>
                  <div className="flex flex-wrap gap-3 text-xs font-semibold">
                    <span>✅ عدّى منه: {currentDay} {currentDay === 1 ? "يوم" : "أيام"}</span>
                    <span>⏳ فاضل عليه: {remainingDays} {remainingDays === 1 ? "يوم" : "أيام"}</span>
                    <span>📅 إجمالي الصوم: {fast.days} {fast.days === 1 ? "يوم" : "أيام"}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-bold text-red-700">
          ⚠️ {errorMsg}
        </div>
      )}

      <div className="grid gap-3">
        {CHURCH_FASTS.map((fast) => {
          const active = isFastInSeason(fast, now);
          const currentDay = getCurrentDayOfFast(fast, now);
          const remainingDays = getRemainingDaysOfFast(fast, currentDay);
          const expectedPoints = calculateFastingPoints(fast, currentDay);
          const alreadyRegistered = Boolean(registeredIds[fast.id]);

          return (
            <div
              key={fast.id}
              className="p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold">{fast.name}</h3>
                  <span className="text-xs px-2 py-0.5 rounded bg-gray-100">
                    {fast.days} {fast.days === 1 ? "يوم" : "أيام"}
                  </span>
                </div>
                <p className="text-sm text-gray-600">{fast.description}</p>
                <p className="text-xs text-gray-500">
                  القواعد: {fast.rules} • العيد: {fast.feastDate}
                </p>
                <p className="text-xs font-medium">
                  عدّى: {currentDay} {currentDay === 1 ? "يوم" : "أيام"} • فاضل: {remainingDays} {remainingDays === 1 ? "يوم" : "أيام"} • النقاط المستحقة الآن: {expectedPoints} نقطة (الحد الأقصى: {fast.basePoints})
                </p>
              </div>

              <button
                type="button"
                disabled={!active || submittingId === fast.id || alreadyRegistered}
                onClick={() => handleRegisterFast(fast, currentDay)}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium disabled:opacity-40 shrink-0"
              >
                {alreadyRegistered
                  ? "تم التسجيل"
                  : submittingId === fast.id
                  ? "جاري التسجيل..."
                  : active
                  ? "تسجيل صيامي في هذا الصوم"
                  : "خارج موسم الصوم"}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
