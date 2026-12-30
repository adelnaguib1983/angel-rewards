// @ts-nocheck
// المناسبات الكنسية الأرثوذكسية على مدار السنة (الجزء 16)
// كل مناسبة ليها: مربع تحت الترحيب، وأشكال متحركة، ولون خلفية — وبترجع للتصميم العادي لوحدها بعد ما المناسبة تخلص

export type Occasion = {
  id: string;
  title: string;
  emoji: string;
  kind: "feast" | "fast" | "season" | "passion" | "palm";
  verse?: { text: string; ref: string };
  lines?: string[]; // أحداث اليوم (أسبوع الآلام)
  card: boolean; // يظهر مربع تحت الترحيب؟
  greet?: "feast" | "fast"; // سطر «كل سنة وانت طيب» أو «صومًا مقبولًا»
  bg?: "christmas" | "passion"; // لون خلفية الصفحات
  fall?: string[]; // أشكال نازلة من فوق
  rise?: string[]; // أشكال طالعة من تحت
  banner?: "down" | "up"; // التهنئة: سطر نازل من فوق، أو كلام طالع من تحت لفوق
  passionImage?: boolean; // صورة المسيح بإكليل الشوك نازلة من فوق لتحت
  style: string; // ألوان المربع
};

const DAY = 86400000;
const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (t: number) => { const d = new Date(t); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
const utc = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d);
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** عيد القيامة حسب التقويم القبطي (الحساب اليولياني + 13 يوم) */
export function copticEaster(y: number): number {
  const a = y % 4, b = y % 7, c = y % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31);
  const day = ((d + e + 114) % 31) + 1;
  return utc(y, month, day) + 13 * DAY;
}

const SERVICE = "خدمة إعدادي بنين بكنيسة الملاك ميخائيل";
export function greetingLine(o: Occasion, first: string) {
  if (o.greet === "fast") return `${SERVICE} بتقولك صومًا مقبولًا يا ${first} 🙏`;
  return `${SERVICE} بتقولك كل سنة وانت طيب يا ${first} 🎉`;
}

const HOLY_WEEK: { name: string; lines: string[] }[] = [
  { name: "الإثنين من البصخة المقدسة", lines: ["🌿 لعن شجرة التين غير المثمرة (مر 11: 12-14)", "🏛️ تطهير الهيكل وطرد الباعة: «بيتي بيت الصلاة يُدعى» (مت 21: 13)"] },
  { name: "الثلاثاء من البصخة المقدسة", lines: ["📜 يوم التعاليم: مثل العذارى الحكيمات والجاهلات، ومثل الوزنات", "⏳ كلام الرب عن مجيئه الثاني ونهاية العالم (مت 24، 25)", "⚠️ الويلات للكتبة والفريسيين المرائين (مت 23)"] },
  { name: "الأربعاء من البصخة (أربعاء أيوب)", lines: ["🤝 رؤساء الكهنة يتشاورون لقتل يسوع (مت 26: 3-5)", "🪙 يهوذا يتفق على تسليمه بثلاثين من الفضة (مت 26: 14-16)", "🏺 المرأة تسكب الطيب على رأس يسوع في بيت عنيا (مت 26: 6-13)"] },
  { name: "خميس العهد", lines: ["🧺 الرب يغسل أرجل تلاميذه (يو 13)", "🍞 تأسيس سر الإفخارستيا: «هذا هو جسدي... هذا هو دمي» (مت 26: 26-28)", "🌳 الصلاة في بستان جثسيماني، والقبض على يسوع (مت 26: 36-56)"] },
  { name: "الجمعة العظيمة", lines: ["⚖️ المحاكمة أمام حنان وقيافا وبيلاطس وهيرودس", "👑 الجلد وإكليل الشوك، وحمل الصليب إلى الجلجثة", "✝️ الصلب والكلمات السبع، وأسلم الروح في الساعة التاسعة: «قد أُكمل» (يو 19: 30)", "🪦 الدفن في قبر يوسف الرامي"] },
  { name: "سبت الفرح (سبت النور)", lines: ["🕯️ جسد المسيح في القبر، ونزل بروحه إلى الجحيم ليُخرج آدم وبنيه إلى الفردوس", "📖 ليلة أبوغلمسيس وقراءة سفر الرؤيا كله", "🙏 قداس سبت الفرح استعدادًا لعيد القيامة"] },
];

const BRIGHT = "border-amber-300 bg-gradient-to-l from-rose-500 via-amber-400 to-emerald-500 text-white";

/** المناسبة الحالية لتاريخ معيّن (بتوقيت القاهرة) — أو null لو مفيش مناسبة */
export function occasionFor(dateStr: string): Occasion | null {
  const [y, m, d] = dateStr.split("-").map(Number);
  const t = utc(y, m, d);
  const E = copticEaster(y);
  const off = Math.round((t - E) / DAY); // كام يوم من عيد القيامة
  const md = m * 100 + d;
  // في السنة القبطية الكبيسة بعض الأعياد الثابتة بتتأخر يوم
  const s1 = m >= 9 ? (isLeap(y + 1) ? 1 : 0) : m <= 2 ? (isLeap(y) ? 1 : 0) : 0;
  const on = (mm: number, dd: number, days = 1, shift = 0) => md >= mm * 100 + dd + shift && md < mm * 100 + dd + shift + days;

  // 1) أسبوع الآلام: من الإثنين للسبت
  if (off >= -6 && off <= -1) {
    const day = HOLY_WEEK[off + 6];
    return { id: `passion-${off + 6}`, title: day.name, emoji: "✝️", kind: "passion", lines: day.lines, card: true, bg: "passion", passionImage: true, style: "border-red-900 bg-gradient-to-l from-zinc-950 via-neutral-900 to-black text-zinc-100" };
  }
  // 2) عيد القيامة: 5 أيام
  if (off >= 0 && off <= 4) {
    return { id: "easter", title: "عيد القيامة المجيد — المسيح قام.. بالحقيقة قام ✝️", emoji: "🕊️", kind: "feast", verse: { text: "لَيْسَ هُوَ ههُنَا، لأَنَّهُ قَامَ كَمَا قَالَ!", ref: "متى 28: 6" }, card: true, greet: "feast", banner: "up", style: BRIGHT };
  }
  // 3) أحد الشعانين
  if (off === -7) {
    return { id: "palm", title: "أحد الشعانين — دخول المسيح أورشليم", emoji: "🌿", kind: "palm", verse: { text: "أُوصَنَّا لابْنِ دَاوُدَ! مُبَارَكٌ الآتِي بِاسْمِ الرَّبِّ!", ref: "متى 21: 9" }, card: true, greet: "feast", fall: ["🌿", "🌴", "🌿"], banner: "down", style: "border-lime-300 bg-gradient-to-l from-emerald-600 via-lime-500 to-amber-400 text-white" };
  }
  // 4) عيد الميلاد: 7 → 9 يناير
  if (m === 1 && d >= 7 && d <= 9) {
    return { id: "christmas-feast", title: "عيد الميلاد المجيد 🎄", emoji: "⭐", kind: "feast", verse: { text: "أَنَّهُ وُلِدَ لَكُمُ الْيَوْمَ فِي مَدِينَةِ دَاوُدَ مُخَلِّصٌ هُوَ الْمَسِيحُ الرَّبُّ", ref: "لوقا 2: 11" }, card: true, greet: "feast", banner: "down", style: "border-yellow-300 bg-gradient-to-l from-red-600 via-orange-500 to-emerald-600 text-white" };
  }
  // 5) احتفالات الكريسماس: 25 ديسمبر → 6 يناير (خلفية حمرا وبابا نويل وزينة وبلالين)
  if ((m === 12 && d >= 25) || (m === 1 && d <= 6)) {
    return { id: "christmas-season", title: "احتفالات الميلاد", emoji: "🎅", kind: "season", card: false, bg: "christmas", fall: ["🎅", "🎄", "⭐", "❄️", "🎁", "🔔", "❄️", "✨"], rise: ["🎈", "🎈", "🎈", "🎈"], style: "" };
  }

  const feast = (id: string, title: string, emoji: string, text: string, ref: string, fall: string[], style: string): Occasion =>
    ({ id, title, emoji, kind: "feast", verse: { text, ref }, card: true, greet: "feast", fall, banner: "down", style });

  // 6) الأعياد الثابتة
  if (on(1, 19, 2, s1)) return feast("theophany", "عيد الغطاس المجيد", "💧", "هذَا هُوَ ابْنِي الْحَبِيبُ الَّذِي بِهِ سُرِرْتُ", "متى 3: 17", ["💧", "🕊️", "✨"], "border-sky-300 bg-gradient-to-l from-sky-600 via-cyan-500 to-blue-500 text-white");
  if (on(1, 14, 1, s1)) return feast("circumcision", "عيد الختان", "✨", "وَلَمَّا تَمَّتْ ثَمَانِيَةُ أَيَّامٍ لِيَخْتِنُوا الصَّبِيَّ سُمِّيَ يَسُوعَ", "لوقا 2: 21", ["✨"], BRIGHT);
  if (on(1, 21, 1, s1)) return feast("cana", "عيد عرس قانا الجليل", "🍷", "مَهْمَا قَالَ لَكُمْ فَافْعَلُوهُ", "يوحنا 2: 5", ["🍇", "✨"], "border-fuchsia-300 bg-gradient-to-l from-purple-600 via-fuchsia-500 to-rose-500 text-white");
  if (on(2, 15, 1, s1)) return feast("presentation", "عيد دخول المسيح الهيكل", "🕯️", "لأَنَّ عَيْنَيَّ قَدْ أَبْصَرَتَا خَلاَصَكَ", "لوقا 2: 30", ["🕯️", "🕊️"], BRIGHT);
  if (on(4, 7)) return feast("annunciation", "عيد البشارة", "👼", "وَهَا أَنْتِ سَتَحْبَلِينَ وَتَلِدِينَ ابْنًا وَتُسَمِّينَهُ يَسُوعَ", "لوقا 1: 31", ["🕊️", "🌸"], "border-sky-300 bg-gradient-to-l from-blue-600 via-sky-500 to-indigo-500 text-white");
  if (off === 39) return feast("ascension", "عيد الصعود المجيد", "☁️", "إِنَّ يَسُوعَ هذَا الَّذِي ارْتَفَعَ عَنْكُمْ إِلَى السَّمَاءِ سَيَأْتِي هكَذَا", "أعمال 1: 11", ["☁️", "✨"], "border-sky-300 bg-gradient-to-l from-sky-500 via-indigo-500 to-violet-500 text-white");
  if (off === 49) return feast("pentecost", "عيد العنصرة (حلول الروح القدس)", "🔥", "وَامْتَلأَ الْجَمِيعُ مِنَ الرُّوحِ الْقُدُسِ", "أعمال 2: 4", ["🔥", "🕊️"], "border-orange-300 bg-gradient-to-l from-red-600 via-orange-500 to-amber-400 text-white");
  if (on(6, 1)) return feast("egypt", "عيد دخول السيد المسيح أرض مصر", "🌴", "مِنْ مِصْرَ دَعَوْتُ ابْنِي", "متى 2: 15", ["🌴", "🐪", "✨"], "border-amber-300 bg-gradient-to-l from-amber-600 via-yellow-500 to-emerald-500 text-white");
  if (on(6, 19, 2)) return feast("michael-paoni", "تذكار رئيس الملائكة ميخائيل — شفيع كنيستنا", "🛡️", "مِيخَائِيلُ وَمَلاَئِكَتُهُ حَارَبُوا التِّنِّينَ", "رؤيا 12: 7", ["🪽", "⚔️", "✨"], "border-yellow-300 bg-gradient-to-l from-blue-700 via-indigo-600 to-amber-500 text-white");
  if (on(7, 12)) return feast("apostles", "عيد الرسل بطرس وبولس", "📜", "فَاذْهَبُوا وَتَلْمِذُوا جَمِيعَ الأُمَمِ", "متى 28: 19", ["✨", "📜"], BRIGHT);
  if (on(8, 19)) return feast("transfiguration", "عيد التجلي", "☀️", "هذَا هُوَ ابْنِي الْحَبِيبُ الَّذِي بِهِ سُرِرْتُ. لَهُ اسْمَعُوا", "متى 17: 5", ["☀️", "✨"], "border-yellow-200 bg-gradient-to-l from-amber-500 via-yellow-400 to-orange-400 text-white");
  if (on(8, 22, 2)) return feast("assumption", "عيد صعود جسد السيدة العذراء", "🌹", "فَهُوَذَا مُنْذُ الآنَ جَمِيعُ الأَجْيَالِ تُطَوِّبُنِي", "لوقا 1: 48", ["🌹", "🌸", "✨"], "border-sky-300 bg-gradient-to-l from-sky-600 via-blue-500 to-rose-400 text-white");
  if (on(9, 11, 3, s1)) return feast("nayrouz", "عيد النيروز — رأس السنة القبطية", "🌴", "كَلَّلْتَ السَّنَةَ بِجُودِكَ", "مزمور 65: 11", ["🌴", "🌺", "🍉"], "border-red-300 bg-gradient-to-l from-red-600 via-rose-500 to-amber-400 text-white");
  if (on(9, 27, 3, s1)) return feast("cross", "عيد الصليب المجيد", "✝️", "فَإِنَّ كَلِمَةَ الصَّلِيبِ... عِنْدَنَا نَحْنُ الْمُخَلَّصِينَ فَهِيَ قُوَّةُ اللهِ", "1 كورنثوس 1: 18", ["✝️", "✨"], "border-amber-300 bg-gradient-to-l from-amber-600 via-yellow-500 to-red-500 text-white");
  if (on(11, 21, 3, s1)) return feast("michael-hatour", "عيد رئيس الملائكة ميخائيل — عيد كنيستنا", "🛡️", "مِيخَائِيلُ وَمَلاَئِكَتُهُ حَارَبُوا التِّنِّينَ", "رؤيا 12: 7", ["🪽", "⚔️", "🎉", "✨"], "border-yellow-300 bg-gradient-to-l from-blue-700 via-indigo-600 to-amber-500 text-white");

  // 7) بداية الأصوام (مربع بس، من غير احتفال)
  const fast = (id: string, title: string, text: string, ref: string): Occasion =>
    ({ id, title, emoji: "🐟", kind: "fast", verse: { text, ref }, card: true, greet: "fast", style: "border-indigo-300 bg-gradient-to-l from-indigo-700 via-violet-700 to-purple-700 text-white" });
  if (off >= -69 && off <= -67) return fast("jonah", "صوم يونان (صوم أهل نينوى)", "فَآمَنَ أَهْلُ نِينَوَى بِاللهِ وَنَادَوْا بِصَوْمٍ", "يونان 3: 5");
  if (off === -66) return feast("jonah-pascha", "فصح يونان", "🐋", "لأَنَّهُ كَمَا كَانَ يُونَانُ فِي بَطْنِ الْحُوتِ ثَلاَثَةَ أَيَّامٍ... هكَذَا يَكُونُ ابْنُ الإِنْسَانِ", "متى 12: 40", ["🐋", "🌊"], "border-cyan-300 bg-gradient-to-l from-cyan-600 via-sky-500 to-blue-600 text-white");
  if (off >= -55 && off <= -53) return fast("lent", "بداية الصوم الكبير المقدس", "وَمَتَى صُمْتُمْ فَلاَ تَكُونُوا عَابِسِينَ كَالْمُرَائِينَ", "متى 6: 16");
  if ((off === 50 || off === 51) && md < 712) return fast("apostles-fast", "بداية صوم الرسل", "صَلُّوا بِلاَ انْقِطَاعٍ", "1 تسالونيكي 5: 17");
  if (on(8, 7, 2)) return fast("virgin-fast", "بداية صوم السيدة العذراء", "هُوَذَا أَنَا أَمَةُ الرَّبِّ. لِيَكُنْ لِي كَقَوْلِكَ", "لوقا 1: 38");
  if (on(11, 25, 2)) return fast("advent", "بداية صوم الميلاد", "هَا الْعَذْرَاءُ تَحْبَلُ وَتَلِدُ ابْنًا وَيَدْعُونَ اسْمَهُ عِمَّانُوئِيلَ", "متى 1: 23");
  return null;
}

/** تاريخ النهارده بتوقيت القاهرة، ولو عايز تجرّب تاريخ تاني افتح التطبيق بـ ?occasion_date=2027-04-30 */
export function occasionToday(): Occasion | null {
  if (typeof window === "undefined") return null;
  let test = "";
  try {
    const q = new URLSearchParams(location.search).get("occasion_date");
    if (q === "off") sessionStorage.removeItem("abtal-occasion-date");
    else if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) sessionStorage.setItem("abtal-occasion-date", q);
    test = sessionStorage.getItem("abtal-occasion-date") || "";
  } catch {}
  const today = test || new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  return occasionFor(today);
}

export { ymd };