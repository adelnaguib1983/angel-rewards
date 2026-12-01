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
  const startMidnight = new Date(startDate.get
