import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";


import { supabase } from "@/integrations/supabase/client";
import { triggerCheerEffect } from "@/lib/cheerEffects";
import { 
  Flame, Sparkles, Calendar, CheckCircle2, Clock, 
  Award, BookOpen, Heart, Star, Sun, Cross 
} from "lucide-react";
import { toast } from "sonner"; // أو استخدم useToast حسب الموجود في مشروعك

export interface ChurchFast {
  id: string;
  name: string;
  days: number;
  description: string;
  rules: string;
  feastDate: string;
  seasonStartMonth: number;
  seasonStartDay: number;
  seasonEndMonth: number;
  seasonEndDay: number;
  basePoints: number;
  encouragement: string; // رسالة تشجيعية وآية
  badgeText: string;     // شارة مميزة
  themeColor: string;    // لون البطاقة
}

export const CHURCH_FASTS: ChurchFast[] = [
  {
    id: "nativity",
    name: "صوم الميلاد المجيد",
    days: 43,
    description: "40 يوماً تذكار صوم موسى النبي + 3 أيام تذكار معجزة نقل جبل المقطم.",
    rules: "صوم من الدرجة الثانية (يُسمح فيه بالسمك ما عدا الأربعاء والجمعة).",
    feastDate: "7 يناير (29 كيهك)",
    seasonStartMonth: 11, seasonStartDay: 25, seasonEndMonth: 1, seasonEndDay: 6,
    basePoints: 100,
    encouragement: "«هَئَنَذَا أُبَشِّرُكُمْ بِفَرَحٍ عَظِيمٍ» — هيئ قلبك ليكون مزوداً يستقبل ملك السلام.",
    badgeText: "رحلة استقبال النور ✨",
    themeColor: "from-amber-500/20 to-yellow-600/10 border-amber-500/40",
  },
  {
    id: "wed_fri",
    name: "صوم الأربعاء والجمعة",
    days: 2,
    description: "صوم أسبوعي تذكاراً لتآمر يهوذا وصلب السيد المسيح (ما عدا فترة الخماسين).",
    rules: "انقطاعي حتى الساعة الثالثة ظهراً بدون سمك.",
    feastDate: "كل يوم أحد (القيامة الأسبوعية)",
    seasonStartMonth: 1, seasonStartDay: 1, seasonEndMonth: 12, seasonEndDay: 31,
    basePoints: 10,
    encouragement: "«أَمَّا أَنْتَ فَمَتَى صُمْتَ فَادْهُنْ رَأْسَكَ» — ثباتك الأسبوعي سر قوتك الروحية.",
    badgeText: "نبض الكنيسة الأسبوعي ✝️",
    themeColor: "from-blue-500/15 to-indigo-500/10 border-blue-500/30",
  },
  {
    id: "jonah",
    name: "صوم يونان (نينوى)",
    days: 3,
    description: "تذكار توبة أهل نينوى وخروج يونان من جوف الحوت، يسبق الصوم الكبير بأسبوعين.",
    rules: "صوم انقطاعي مشدد من الدرجة الأولى (لا يُسمح فيه بالسمك).",
    feastDate: "فصح يونان",
    seasonStartMonth: 2, seasonStartDay: 1, seasonEndMonth: 2, seasonEndDay: 20,
    basePoints: 30,
    encouragement: "«فَآمَنَ أَهْلُ نِينَوَى بِاللَّهِ وَنَادَوْا بِصَوْمٍ» — 3 أيام كفيلة بتغيير مصيرك بالكامل!",
    badgeText: "قوة التوبة السريعة 🐋",
    themeColor: "from-teal-500/15 to-emerald-500/10 border-teal-500/30",
  },
  {
    id: "great_lent",
    name: "الصوم الكبير المقدس",
    days: 55,
    description: "أسبوع الاستعداد + الأربعين المقدسة + أسبوع الآلام.",
    rules: "صوم من الدرجة الأولى بأعلى درجات النسك والانقطاع وبدون سمك.",
    feastDate: "عيد القيامة المجيد",
    seasonStartMonth: 2, seasonStartDay: 15, seasonEndMonth: 4, seasonEndDay: 25,
    basePoints: 150,
    encouragement: "«هَذَا الْجِنْسُ لاَ يُمْكِنُ أَنْ يَخْرُجَ بِشَيْءٍ إِلاَّ بِالصَّلاَةِ وَالصَّوْمِ» — أقدس رحلة في السنة.",
    badgeText: "تاج الأصوام المقدسة 👑",
    themeColor: "from-purple-500/20 to-fuchsia-500/10 border-purple-500/40",
  },
  {
    id: "apostles",
    name: "صوم الآباء الرسل",
    days: 29,
    description: "يبدأ في اليوم التالي لأحد العنصرة وينتهي بعيد استشهاد بطرس وبولس.",
    rules: "صوم من الدرجة الثانية (يُسمح فيه بأكل السمك).",
    feastDate: "12 يوليو (5 أبيب)",
    seasonStartMonth: 5, seasonStartDay: 25, seasonEndMonth: 7, seasonEndDay: 11,
    basePoints: 60,
    encouragement: "«وَبَيْنَمَا هُمْ يَخْدِمُونَ الرَّبَّ وَيَصُومُونَ» — صوم الخدمة والكرازة والشهادة.",
    badgeText: "نار الخدمة والروح 🔥",
    themeColor: "from-orange-500/15 to-red-500/10 border-orange-500/30",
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
    encouragement: "«تُعَظِّمُ نَفْسِي الرَّبَّ» — أيام مملوءة بالتسابيح والتماجيد لأم النور.",
    badgeText: "محبة أم النور 💙",
    themeColor: "from-sky-500/20 to-cyan-500/10 border-sky-500/40",
  },
  {
    id: "paramoun_epiphany",
    name: "صوم برمون الغطاس",
    days: 1,
    description: "استعداد نسكي بالتذلل والصوم قبل الاحتفال بعيد الغطاس.",
    rules: "انقطاعي مشدد بدون سمك.",
    feastDate: "19 يناير (11 طوبة)",
    seasonStartMonth: 1, seasonStartDay: 18, seasonEndMonth: 1, seasonEndDay: 18,
    basePoints: 20,
    encouragement: "استعد بالصوم والتوبة لتنال نعمة التجديد والاستنارة.",
    badgeText: "استعداد الاستنارة 🕊️",
    themeColor: "from-indigo-500/15 to-blue-500/10 border-indigo-500/30",
  },
];

// 1. معادلة حساب النقاط التنازلية
export function calculateFastingPoints(fast: ChurchFast, dayOfFast: number): number {
  if (dayOfFast <= 1) return fast.basePoints;
  const penalty = Math.min(0.8, (dayOfFast - 1) / fast.days);
  return Math.max(Math.round(fast.basePoints * 0.2), Math.round(fast.basePoints * (1 - penalty)));
}

// 2. تحليل حالة الصوم بدقة (هل هو شغال دلوقتي؟ فات كام؟ باقي كام؟)
export interface FastStatus {
  isActive: boolean;
  elapsedDays: number;
  remainingDays: number;
  progressPercent: number;
  currentDayNumber: number;
}

export function getFastStatus(fast: ChurchFast, now: Date = new Date()): FastStatus {
  if (fast.id === "wed_fri") {
    const day = now.getDay(); // 3 = الأربعاء، 5 = الجمعة
    const isWedOrFri = day === 3 || day === 5;
    const currentDay = day === 5 ? 2 : 1;
    return {
      isActive: isWedOrFri,
      elapsedDays: isWedOrFri ? currentDay : 0,
      remainingDays: isWedOrFri ? 2 - currentDay : 0,
      progressPercent: isWedOrFri ? (currentDay / 2) * 100 : 0,
      currentDayNumber: currentDay,
    };
  }

  const year = now.getFullYear();
  const todayMidnight = new Date(year, now.getMonth(), now.getDate());
  const wrapsYear = fast.seasonEndMonth < fast.seasonStartMonth;

  let startDate = new Date(year, fast.seasonStartMonth - 1, fast.seasonStartDay);
  let endDate = new Date(year, fast.seasonEndMonth - 1, fast.seasonEndDay);

  if (wrapsYear) {
    if (now.getMonth() + 1 <= fast.seasonEndMonth) {
      // إحنا في يناير والصوم بدأ نوفمبر السنة اللي فاتت
      startDate = new Date(year - 1, fast.seasonStartMonth - 1, fast.seasonStartDay);
    } else {
      // إحنا في نوفمبر أو ديسمبر والصوم هيخلص يناير السنة الجاية
      endDate = new Date(year + 1, fast.seasonEndMonth - 1, fast.seasonEndDay);
    }
  }

  const isActive = todayMidnight >= startDate && todayMidnight <= endDate;

  if (!isActive) {
    return {
      isActive: false,
      elapsedDays: 0,
      remainingDays: fast.days,
      progressPercent: 0,
      currentDayNumber: 1,
    };
  }

  const diffTime = todayMidnight.getTime() - startDate.getTime();
  const elapsedDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;
  const clampedElapsed = Math.min(fast.days, Math.max(1, elapsedDays));
  const remainingDays = Math.max(0, fast.days - clampedElapsed);
  const progressPercent = Math.min(100, Math.round((clampedElapsed / fast.days) * 100));

  return {
    isActive: true,
    elapsedDays: clampedElapsed,
    remainingDays,
    progressPercent,
    currentDayNumber: clampedElapsed,
  };
}

// 3. مكون العرض الرئيسي لتبويب الأصوام
export default function ChurchFastsTab({ userId }: { userId?: string }) {
  const qc = useQueryClient();
  const [joinedFasts, setJoinedFasts] = useState<Record<string, { startedAt: string; points: number }>>({});

  
  const [loadingId, setLoadingId] = useState<string | null>(null);

  // تحميل الأصوام المسجلة من LocalStorage و Supabase
  useEffect(() => {
    const saved = localStorage.getItem("angel_rewards_fasts");
    if (saved) {
      try {
        setJoinedFasts(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    }

    async function fetchUserFasts() {
      const { data: { user } } = await supabase.auth.getUser();
      const activeUserId = userId || user?.id;
      if (!activeUserId) return;

      // محاولة الجلب من جدول user_fasts إن وجد
      const { data, error } = await (supabase as any)
        .from("user_fasts")
        .select("fast_id, created_at, points_earned")
        .eq("user_id", activeUserId);

      if (!error && data) {
        const mapped: Record<string, { startedAt: string; points: number }> = {};
        data.forEach((row: any) => {
          mapped[row.fast_id] = { startedAt: row.created_at, points: row.points_earned };
        });
        setJoinedFasts((prev) => ({ ...prev, ...mapped }));
      }
    }

    fetchUserFasts();
  }, [userId]);

  // دالة تسجيل بدء الصيام
  const handleStartFast = async (fast: ChurchFast, status: FastStatus) => {
    setLoadingId(fast.id);
    const earnedPoints = calculateFastingPoints(fast, status.currentDayNumber);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const activeUserId = userId || user?.id;

      // 1. الحفظ الفوري في الحالة المحلية و LocalStorage لضمان استجابة الزرار دائماً
      const updated = {
        ...joinedFasts,
        [fast.id]: { startedAt: new Date().toISOString(), points: earnedPoints },
      };
      setJoinedFasts(updated);
      localStorage.setItem("angel_rewards_fasts", JSON.stringify(updated));

        // 2. الحفظ في Supabase واحتساب النقاط في المجموع الكلي
      if (activeUserId) {
        await (supabase as any).from("user_fasts").upsert({
          user_id: activeUserId,
          fast_id: fast.id,
          fast_name: fast.name,
          points_earned: earnedPoints,
          started_day: status.currentDayNumber,
        });

        // إدراج النقاط في سجل النقاط ليتم احتسابها فوراً في المجموع
        await (supabase as any).from("point_adjustments").insert({
          user_id: activeUserId,
          amount: earnedPoints,
          reason: `صوم: ${fast.name}`,
        });
      }

      // تحديث مجموع النقاط والإحصائيات في الصفحة الرئيسية فوراً
      qc.invalidateQueries({ queryKey: ["stats"] });
      qc.invalidateQueries({ queryKey: ["my_stats"] });


      // تشغيل تأثير الاحتفال
      if (typeof triggerCheerEffect === "function") {
        triggerCheerEffect({ type: "fast", points: earnedPoints });
      }
      toast.success(`ربنا يقبل صومك! تم تسجيل بدء "${fast.name}" وحصلت على ${earnedPoints} نقطة 🎉`);
    } catch (err) {
      console.error("Error saving fast:", err);
      toast.success(`تم تسجيل بدء "${fast.name}" محلياً بنجاح! (+${earnedPoints} نقطة)`);
    } finally {
      setLoadingId(null);
    }
  };

  // ترتيب الأصوام بحيث الصوم النشط حالياً يظهر في الأعلى أولاً
  const sortedFasts = [...CHURCH_FASTS].sort((a, b) => {
    const aActive = getFastStatus(a).isActive ? 1 : 0;
    const bActive = getFastStatus(b).isActive ? 1 : 0;
    return bActive - aActive;
  });

  return (
    <div className="space-y-6 p-4 max-w-4xl mx-auto" dir="rtl">
      {/* ترويسة تشجيعية */}
      <div className="bg-gradient-to-l from-amber-500/15 via-primary/10 to-transparent p-5 rounded-2xl border border-primary/20">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2.5 bg-primary/20 rounded-xl text-primary">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold">أصوام الكنيسة المقدسة</h2>
            <p className="text-sm text-muted-foreground">
              «طُوبَى لِلْجِيَاعِ وَالْعِطَاشِ إِلَى الْبِرِّ لأَنَّهُمْ يُشْبَعُونَ» — سجل صومك واجمع بركة ونقاط!
            </p>
          </div>
        </div>
      </div>

      {/* قائمة الأصوام */}
      <div className="grid gap-4 md:grid-cols-2">
        {sortedFasts.map((fast) => {
          const status = getFastStatus(fast);
          const isJoined = !!joinedFasts[fast.id];
          const potentialPoints = calculateFastingPoints(fast, status.currentDayNumber);

          return (
            <div
              key={fast.id}
              className={`relative rounded-2xl border p-5 transition-all duration-300 bg-gradient-to-br ${fast.themeColor} ${
                status.isActive ? "ring-2 ring-amber-500/60 shadow-lg" : "opacity-90"
              }`}
            >
              {/* شارة الحالة في الأعلى */}
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-background/80 backdrop-blur-sm border">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  {fast.badgeText}
                </span>

                {status.isActive && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500 text-white animate-pulse">
                    <Flame className="w-3.5 h-3.5" />
                    شغال الآن
                  </span>
                )}
              </div>

              {/* اسم الصوم والمدة */}
              <div className="flex items-baseline justify-between mb-2">
                <h3 className="text-lg font-extrabold tracking-tight">{fast.name}</h3>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-primary/15 text-primary">
                  المدة: {fast.days} {fast.days === 1 ? "يوم" : fast.days <= 10 ? "أيام" : "يوماً"}
                </span>
              </div>

              {/* عداد الأيام التفصيلي (يظهر بوضوح للصوم النشط أو أي صوم) */}
              {status.isActive ? (
                <div className="my-3 p-3.5 rounded-xl bg-background/90 border border-amber-500/30 space-y-2.5">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-1.5 rounded-lg bg-muted/50">
                      <div className="text-[11px] text-muted-foreground">إجمالي الصوم</div>
                      <div className="text-sm font-bold text-foreground">{fast.days} يوم</div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-emerald-500/10">
                      <div className="text-[11px] text-emerald-600 dark:text-emerald-400">فات منه</div>
                      <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                        {status.elapsedDays} يوم
                      </div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-amber-500/10">
                      <div className="text-[11px] text-amber-600 dark:text-amber-400">باقي على العيد</div>
                      <div className="text-sm font-extrabold text-amber-600 dark:text-amber-400">
                        {status.remainingDays} يوم
                      </div>
                    </div>
                  </div>

                  {/* شريط التقدم */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-medium text-muted-foreground">
                      <span>نسبة التقدم في الصوم</span>
                      <span>{status.progressPercent}%</span>
                    </div>
                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-l from-amber-500 to-emerald-500 transition-all duration-500"
                        style={{ width: `${status.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="my-3 px-3 py-2 rounded-lg bg-background/60 border text-xs text-muted-foreground flex items-center justify-between">
                  <span>الموعد التقريبي: {fast.seasonStartDay}/{fast.seasonStartMonth}</span>
                  <span>العيد: {fast.feastDate}</span>
                </div>
              )}

              {/* الرسالة التشجيعية */}
              <div className="my-3 p-3 rounded-xl bg-background/70 border-r-4 border-primary text-xs leading-relaxed italic text-foreground/90">
                {fast.encouragement}
              </div>

              {/* الوصف والقواعد */}
              <p className="text-xs text-muted-foreground mb-2">{fast.description}</p>
              <div className="text-[11px] text-muted-foreground/90 bg-background/50 p-2 rounded-lg mb-4">
                <strong>النظام:</strong> {fast.rules}
              </div>

              {/* زر التسجيل والنقاط */}
              <div className="pt-2 border-t border-border/50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                  <Award className="w-4 h-4" />
                                    <span>{totals[fast.id] ? `جمعت ${totals[fast.id]} نقطة` : `+${potentialPoints} نقطة لكل يوم`}</span>
                </div>

                {!status.isActive ? (
                  <button
                    disabled
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-muted text-muted-foreground border cursor-not-allowed"
                  >
                    <Clock className="w-4 h-4" />
                    مقفول لحين موعد الصوم
                  </button>
                ) : isDoneToday ? (
                  <button
                    disabled
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 cursor-default"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    اتسجل صيامك النهارده ✓
                  </button>
                ) : (
                  <button
                    onClick={() => handleFastToday(fast)}
                    disabled={loadingId === fast.id}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:opacity-90 active:scale-95 transition-all shadow-sm cursor-pointer"
                  >
                    <Heart className="w-3.5 h-3.5" />
                    {loadingId === fast.id ? "جاري التسجيل..." : "أنا صايم النهارده"}
                  </button>
                )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const ChurchFasts = ChurchFastsTab;
