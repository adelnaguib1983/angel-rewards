// @ts-nocheck
import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

type KiahkItem = {
  id: string;
  section: string;
  title: string;
  subtitle?: string;
  chorus?: string;
  lines: string[];
};

const SECTIONS = [
  "الكل",
  "بداية التسبحة",
  "الهوسات",
  "الثيؤطوكيات",
  "الذوكصولوجيات والمجمع",
  "مدائح كيهك",
  "الختام",
] as const;

const KIAHK_ITEMS: KiahkItem[] = [
  {
    id: "intro-ten-thino",
    section: "بداية التسبحة",
    title: "تين ثينو (قوموا يا بني النور)",
    subtitle: "مقدمة تسبحة نصف الليل",
    chorus: "المجد لك يا محب البشر",
    lines: [
      "تين ثينو إبيبشوي نين شيري إنتي بي أوويني (قوموا يا بني النور لنسبح رب القوات).",
      "كي غار تين أووشت إمموف أوو تين إر إمبشا إن إيفي (لنسجد له ونعترف بمراحمه).",
      "إفريشير أنو إنتي بي أونوف كيري إيليسون (يا رب ارحم).",
      "هوس إيروف إمأو تشيسي إمموف (سبحوه ومجدوه وزيدوه علوًا إلى الأبد).",
    ],
  },
  {
    id: "hos-1",
    section: "الهوسات",
    title: "الهوس الأول — تسبحة موسى النبي",
    subtitle: "خروج 15",
    chorus: "نسبح الرب لأنه بالمجد قد تمجد",
    lines: [
      "حينئذ سبح موسى وبنو إسرائيل بهذه التسبحة للرب وقالوا:",
      "فلنسبح الرب لأنه بالمجد قد تمجد، الفرس وراكبه طرحهما في البحر.",
      "قوتي وتسبحتي هو الرب وقد صار لي خلاصًا، هذا هو إلهي فأمجده إله أبي فأرفعه.",
      "يمينك يا رب تمجدت بالقوة، يمينك يا رب حطمت الأعداء.",
      "من يشبهك في الآلهة يا رب، من مثلك ممجدًا في القديسين، مهوبًا بالتسابيح صانعًا عجائب.",
    ],
  },
  {
    id: "hos-2",
    section: "الهوسات",
    title: "الهوس الثاني — اشكروا الرب لأنه صالح",
    subtitle: "مزمور 135 (136)",
    chorus: "لأن إلى الأبد رحمته",
    lines: [
      "اشكروا الرب لأنه صالح — لأن إلى الأبد رحمته.",
      "اشكروا إله الآلهة — لأن إلى الأبد رحمته.",
      "اشكروا رب الأرباب — لأن إلى الأبد رحمته.",
      "الصانع العجائب العظام وحده — لأن إلى الأبد رحمته.",
      "الذي خلق السموات بفهم — لأن إلى الأبد رحمته.",
      "الذي ثبت الأرض على المياه — لأن إلى الأبد رحمته.",
      "الذي أنقذنا من أعدائنا — لأن إلى الأبد رحمته.",
      "الذي يعطي طعامًا لكل ذي جسد — لأن إلى الأبد رحمته.",
    ],
  },
  {
    id: "hos-3",
    section: "الهوسات",
    title: "الهوس الثالث — تسبحة الثلاثة فتية",
    subtitle: "دانيال 3",
    chorus: "سبحوه ومجدوه وزيدوه علوًا إلى الأبد",
    lines: [
      "مبارك أنت أيها الرب إله آبائنا، وسبوح وممجد إلى الأبد.",
      "باركوا الرب يا جميع أعمال الرب — سبحوه ومجدوه وزيدوه علوًا إلى الأبد.",
      "باركوا الرب يا ملائكة الرب، يا أيها السموات، يا جميع المياه التي فوق السموات.",
      "باركوا الرب يا الشمس والقمر، يا نجوم السماء، يا كل الأمطار والأنداء.",
      "باركوا الرب يا حنانيا وعزاريا وميصائيل — لأنه نجانا من أتون النار المتقدة.",
    ],
  },
  {
    id: "hos-4",
    section: "الهوسات",
    title: "الهوس الرابع — المزامير 148 و149 و150",
    subtitle: "سبحوا الرب من السموات",
    chorus: "هلليلويا",
    lines: [
      "سبحوا الرب من السموات، سبحوه في الأعالي، سبحوه يا جميع ملائكته، سبحوه يا جميع جنوده.",
      "سبحيه أيتها الشمس والقمر، سبحيه يا جميع كواكب النور.",
      "رنموا للرب ترنيمة جديدة، لأن تسبحته في بيعة الأتقياء.",
      "سبحوا الله في قديسيه، سبحوه في فلك قوته.",
      "كل نسمة فلتسبح اسم الرب إلهنا. هلليلويا.",
    ],
  },
  {
    id: "psali-kiahk",
    section: "الهوسات",
    title: "إبصالية ولبش كيهك (إفرحي يا مريم)",
    subtitle: "مقدمة المدائح الكيهكية",
    chorus: "أنتِ فخر جنسنا يا والدة الإله",
    lines: [
      "يا ابنة صهيون افرحي وابتهجي لأن رب المجد أتى ليتجسد منك.",
      "طوباكِ يا مريم العذراء، لأنكِ حملتِ غير المحوي في بطنكِ.",
      "كل الطغمات السمائية يسبحون معكِ قائلين: المجد لله في الأعالي.",
      "يا أم النور اشفعى فينا أمام ابنكِ الحبيب ليغفر لنا خطايانا.",
    ],
  },
  {
    id: "theotokia-sun",
    section: "الثيؤطوكيات",
    title: "ثيؤطوكية يوم الأحد",
    subtitle: "أنتِ تُدعين أم النور",
    chorus: "افرحي يا مريم الممتلئة نعمة",
    lines: [
      "أنتِ تُدعين أم النور الحقيقي، يا مريم العذراء الطاهرة.",
      "القبة الثانية التي صنعها موسى هي مثال لكِ أيتها العذراء.",
      "تابوت العهد المغشى بالذهب هو رسم لتجسد الكلمة منكِ.",
      "المائدة الذهبية والمجمرة الذهب كلها رموز لطهارتكِ وعظمتكِ.",
    ],
  },
  {
    id: "theotokia-mon",
    section: "الثيؤطوكيات",
    title: "ثيؤطوكية يوم الإثنين",
    subtitle: "آدم وحواء — وعد الخلاص",
    chorus: "السلام لكِ يا شفيعة جنسنا",
    lines: [
      "سر الرب الإله أتى إلى العالم وتجسد منكِ يا عذراء بغير زرع بشر.",
      "آدم الذي حزن بسبب السقوط، فرح عندما أشرق منه شمس البر.",
      "أنتِ السلم الذي رآه يعقوب واصلًا من الأرض إلى السماء.",
    ],
  },
  {
    id: "theotokia-tue",
    section: "الثيؤطوكيات",
    title: "ثيؤطوكية يوم الثلاثاء",
    subtitle: "العليقة التي رآها موسى",
    chorus: "افرحي يا قديسة مملوءة مجدًا",
    lines: [
      "العليقة التي رآها موسى في البرية والنار تشتعل فيها ولم تحترق.",
      "هكذا نار اللاهوت حلت في بطنكِ يا مريم العذراء ولم تحرقكِ.",
      "السلام لكِ يا من حملتِ الجمرة الحية غير المطفأة.",
    ],
  },
  {
    id: "theotokia-wed",
    section: "الثيؤطوكيات",
    title: "ثيؤطوكية يوم الأربعاء",
    subtitle: "كل الطغمات تطوّبكِ",
    chorus: "نعظّمكِ يا أم النور الحقيقي",
    lines: [
      "كل الأجيال تطوبكِ، لأن القدير صنع بكِ عظائم.",
      "أنتِ أعلى من السماء، وأكثر بهاءً من الكواكب المضيئة.",
      "بشفاعتكِ المقبولة ينجينا الرب من كل تجربة وشدة.",
    ],
  },
  {
    id: "theotokia-thu",
    section: "الثيؤطوكيات",
    title: "ثيؤطوكية يوم الخميس",
    subtitle: "قبة الشهادة والمذبح الذهبي",
    chorus: "طوباكِ يا مريم العذراء كل حين",
    lines: [
      "أنتِ الكرمة الحقيقية التي أعطت عنقود الحياة للعالم.",
      "أنتِ عصا هارون التي أزهرت وأثمرت بغير غرس ولا سقي.",
      "إشفعى فينا عند مخلصنا الصالح لكي يعطينا رحمةً ونعمةً.",
    ],
  },
  {
    id: "theotokia-fri",
    section: "الثيؤطوكيات",
    title: "ثيؤطوكية يوم الجمعة",
    subtitle: "مباركة أنتِ في النساء",
    chorus: "أعظم من الشاروبيم والسارافيم",
    lines: [
      "مباركة أنتِ في النساء ومباركة هي ثمرة بطنكِ يا والدة الإله.",
      "صرتِ أمًا لخالق الكل، الذي أتى بتواضع عظيم ليخلصنا.",
      "أطلبي من الرب عنا ليحفظ كنيسته وشعبها في سلام.",
    ],
  },
  {
    id: "theotokia-sat",
    section: "الثيؤطوكيات",
    title: "ثيؤطوكية يوم السبت",
    subtitle: "سماوية ومكرمة فوق كل الخليقة",
    chorus: "يا مريم الملكة والدة الإله",
    lines: [
      "نقية أنتِ وعفيفة يا مريم العذراء، اخترتِ البتولية والتقديس.",
      "كل نبي تنبأ عنكِ، وكل رسول بشر باسم ابنكِ الوحيد.",
      "كوني لنا سور خلاص وعونًا قويًا في كل حين.",
    ],
  },
  {
    id: "doxology-kiahk",
    section: "الذوكصولوجيات والمجمع",
    title: "ذوكصولوجية شهر كيهك المبارك",
    subtitle: "المجد لكِ يا مريم",
    chorus: "السلام لكِ يا مريم العذراء أم المخلص",
    lines: [
      "السلام لكِ يا مريم الحمامة الحسنة التي ولدت لنا الله الكلمة.",
      "بصلوات والدة الإله مريم ورئيس الملائكة ميخائيل وغبريال المبشر:",
      "المجد لله في الأعالي وعلى الأرض السلام وبالناس المسرة.",
      "اطلبوا من الرب عنا ليغفر لنا خطايانا ويدبر حياتنا بسلام.",
    ],
  },
  {
    id: "magmaa",
    section: "الذوكصولوجيات والمجمع",
    title: "مجمع السيدة العذراء والملائكة والقديسين",
    subtitle: "اشفعي فينا يا سيدتنا كلنا",
    chorus: "اشفعوا فينا أمام الرب ليغفر لنا خطايانا",
    lines: [
      "بشفاعات والدة الإله القديسة مريم.",
      "بشفاعات رئيس الملائكة الجليل ميخائيل، ورئيس الملائكة غبريال المبشر.",
      "بصلوات الآباء الرسل، والأنبياء، والشهداء، والقديسين.",
      "بصلوات شفيع كنيستنا الملاك ميخائيل — يا رب ارحمنا وباركنا.",
    ],
  },
  {
    id: "madih-am-el-nour",
    section: "مدائح كيهك",
    title: "مديح أم النور (يا مريم البكر فوق)",
    subtitle: "من أشهر مدائح سهرة كيهك",
    chorus: "السلام لكِ يا مريم يا أم المخلص",
    lines: [
      "يا مريم البكر فوق، الشمس والقمر، والأنبياء تنبأوا، عن مجدكِ المنتظر.",
      "أنتِ عصا هارون، التي أزهرت، وبغير ماء سُقيت، وبقدرة الله أثمرت.",
      "أنتِ المجمرة الذهب، التي تحمل الجمر، والنار فيها تشتعل، ولم تحترق العمر.",
      "اشفعى فينا يا طاهرة، عند ابنكِ الوحيد، يغفر خطايانا كلها، ويفرحنا بالعيد.",
    ],
  },
  {
    id: "madih-efrahi",
    section: "مدائح كيهك",
    title: "مديح: افرحي يا ممتلئة نعمة",
    subtitle: "مديح البشارة والتجسد",
    chorus: "افرحي يا مريم، الرب معكِ",
    lines: [
      "أرسل الله غبريال، ببشارة الفرح السعيد، إلى عذراء بتول، في مدينة الناصرة الجديد.",
      "قال لها: السلام لكِ يا ممتلئة نعمة، الرب معكِ يا مريم، مباركة أنتِ بين النساء.",
      "ها أنتِ تحبلين وتلدين ابنًا، وتدعين اسمه يسوع، يكون عظيمًا وابن العلي يُدعى.",
      "فقالت له بتواضع: هوذا أنا أمة الرب، ليكن لي كقولك — فتم فرح القلب.",
    ],
  },
  {
    id: "madih-sabaa-awsaf",
    section: "مدائح كيهك",
    title: "مديح السبع أوصاف (يا من حويتِ النور)",
    subtitle: "مديح كيهكي أصيل",
    chorus: "مباركة أنتِ يا مريم إلى الأبد",
    lines: [
      "السماء الثانية أنتِ، حملتِ نور العالم، شمس البر أشرق منكِ، وأضاء لكل إنسان.",
      "تابوت العهد المكرم، المغشى بالذهب، حفظ المن السماوي، وفرح القلوب.",
      "سلم يعقوب المنصوب، بين السماء والأرض، نزلت عليه الملائكة، بالسلام والمجد.",
      "العليقة المقدسة، في سيناء رآها موسى، رمز للبتول مريم، أم الرب القدوس.",
      "القبة المقدسة، التي صنعها الله، كل المجد في داخلها، والرحمة من خلالها.",
      "المجمرة الصافية، تفوح بخور الصلوات، ترفع طلباتنا، لرب القوات.",
      "المائدة الروحية، عليها خبز الحياة، من يأكل منه يحيا، ويفرح بسماياه.",
    ],
  },
  {
    id: "madih-shafaatek",
    section: "مدائح كيهك",
    title: "مديح: بشفاعتك يا والدة الإله",
    subtitle: "مديح التضرع والشفاعة",
    chorus: "بشفاعتكِ يا مريم، نجّينا يا رب",
    lines: [
      "أنتِ ملجأ كل حزين، وعون كل محتاج، بشفاعتكِ نقترب، للرب ذي الإحسان.",
      "اذكري كنيستنا، وشعبها وشبابها، احفظينا في الإيمان، وأضيئي طريقنا.",
      "يا أم الملاك ميخائيل، وجميع القديسين، باركي اجتماعنا، واشفعى فينا كل حين.",
    ],
  },
  {
    id: "madih-kiahk-glory",
    section: "مدائح كيهك",
    title: "مديح: في ليلة كيهك المباركة",
    subtitle: "للأطفال والشباب في السهرة",
    chorus: "المجد لله في الأعالي، وعلى الأرض السلام",
    lines: [
      "نسهر الليلة مع الملائكة، نسبح رب السموات، بقلوب فرحة وشاكرة، نرفع له الصلوات.",
      "يا مريم يا أم النور، علمينا التواضع والطاعة، نحيا في نور ابنكِ، ونحفظ وصاياه.",
      "قرب عيد الميلاد، يملأ الدنيا فرح وسلام، يولد فينا كل يوم، مخلصنا يسوع الحنان.",
    ],
  },
  {
    id: "closing-kiahk",
    section: "الختام",
    title: "البركة والختام (أبانا الذي في السموات)",
    subtitle: "ختام سهرة وتسبحة كيهك",
    lines: [
      "قدوس، قدوس، قدوس، رب الصباؤوت، السماء والأرض مملوءتان من مجدك وكرامتك.",
      "أبانا الذي في السموات، ليتقدس اسمك، ليأتِ ملكوتك، لتكن مشيئتك...",
      "بصلوات والدة الإله القديسة مريم وجميع القديسين، يبارك الرب حياتنا ويهيئ قلوبنا لعيد الميلاد المجيد. آمين.",
    ],
  },
];

/** يفحص هل التاريخ الحالي داخل شهر كيهك القبطي (تقريبًا 10 ديسمبر إلى 8 يناير) */
export function isKiahkSeason(): boolean {
  if (typeof window === "undefined") return false;
  let test = "";
  try {
    const q = new URLSearchParams(window.location.search).get("occasion_date");
    if (q === "off") sessionStorage.removeItem("abtal-occasion-date");
    else if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) sessionStorage.setItem("abtal-occasion-date", q);
    test = sessionStorage.getItem("abtal-occasion-date") || "";
  } catch {}

  const refDate = test
    ? new Date(`${test}T12:00:00Z`)
    : new Date();

  try {
    const parts = new Intl.DateTimeFormat("en-u-ca-coptic", {
      timeZone: "Africa/Cairo",
      month: "numeric",
      day: "numeric",
    }).formatToParts(refDate);
    const copticMonth = Number(parts.find((p) => p.type === "month")?.value);
    if (copticMonth >= 1 && copticMonth <= 13) {
      return copticMonth === 4; // الشهر الرابع في التقويم القبطي هو كيهك
    }
  } catch {}

  // احتياطي إذا لم يدعم المتصفح التقويم القبطي: 10 ديسمبر إلى 8 يناير
  const mdParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(refDate);
  const m = Number(mdParts.find((p) => p.type === "month")?.value);
  const d = Number(mdParts.find((p) => p.type === "day")?.value);
  return (m === 12 && d >= 10) || (m === 1 && d <= 8);
}

/** التبويب/المربع الذي يظهر تحت مربع التطبيق خلال أيام شهر كيهك فقط */
export function KiahkBanner({ className = "" }: { className?: string }) {
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<(typeof SECTIONS)[number]>("الكل");
  const [query, setQuery] = useState("");
  const [fontSize, setFontSize] = useState(16);

  useEffect(() => {
    const update = () => setVisible(isKiahkSeason());
    update();
    const timer = setInterval(update, 60000);
    return () => clearInterval(timer);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return KIAHK_ITEMS.filter((item) => {
      if (section !== "الكل" && item.section !== section) return false;
      if (!q) return true;
      const haystack = [item.title, item.subtitle ?? "", item.chorus ?? "", item.section, ...item.lines]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [section, query]);

  if (!visible) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`pop float-in flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-primary/50 bg-primary/10 px-4 py-3 text-right shadow-sm transition hover:bg-primary/15 active:scale-[0.99] ${className}`}
        dir="rtl"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="shrink-0 text-2xl leading-none" aria-hidden="true">
            🕯️
          </span>
          <div className="min-w-0">
           <div className="whitespace-normal break-words text-sm font-extrabold leading-snug text-foreground sm:text-base">

              تسبحة وسهرة كيهك المباركة
            </div>
            <div className="leading-snug text-xs font-bold text-muted-foreground">
              الهوسات، الثيؤطوكيات، الذوكصولوجيات، المجمع وكل المدائح
            </div>
          </div>
        </div>
        <span className="shrink-0 rounded-xl bg-primary px-3 py-1.5 text-xs font-extrabold text-primary-foreground">
          فتح التسبحة
        </span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="flex max-h-[90vh] w-[96vw] max-w-4xl flex-col overflow-hidden p-0"
          dir="rtl"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-4 py-3 sm:px-6">
            <DialogHeader className="space-y-0 text-right">
              <DialogTitle className="flex items-center gap-2 text-lg font-black sm:text-xl">
                <span>🕯️</span>
                <span>تسبحة وسهرة كيهك المباركة</span>
              </DialogTitle>
            </DialogHeader>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.max(13, s - 2))}
                className="rounded-lg border border-border bg-muted px-2.5 py-1 text-xs font-extrabold text-foreground hover:bg-accent"
                title="تصغير الخط"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.min(26, s + 2))}
                className="rounded-lg border border-border bg-muted px-2.5 py-1 text-xs font-extrabold text-foreground hover:bg-accent"
                title="تكبير الخط"
              >
                A+
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-border bg-muted px-3 py-1 text-xs font-extrabold text-foreground hover:bg-accent"
              >
                رجوع →
              </button>
            </div>
          </div>

          <div className="space-y-2.5 border-b border-border bg-card/60 px-4 py-2.5 sm:px-6">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث في التسبحة أو الهوسات أو المدائح..."
              className="h-9 text-sm"
            />
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {SECTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSection(s)}
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                    section === s
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:bg-muted"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-3 py-4 sm:px-6">
            {filtered.length === 0 ? (
              <p className="py-10 text-center text-sm font-bold text-muted-foreground">
                لا توجد نتائج مطابقة للبحث.
              </p>
            ) : (
              filtered.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-border bg-card p-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-black text-foreground">{item.title}</h3>
                      {item.subtitle && (
                        <p className="text-xs font-bold text-muted-foreground">{item.subtitle}</p>
                      )}
                    </div>
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-extrabold text-muted-foreground">
                      {item.section}
                    </span>
                  </div>

                  {item.chorus && (
                    <div className="mt-2.5 rounded-xl border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-extrabold text-foreground sm:text-sm">
                      المرد: «{item.chorus}»
                    </div>
                  )}

                  <ul
                    className="mt-3 space-y-2 font-bold leading-relaxed text-foreground"
                    style={{ fontSize: `${fontSize}px` }}
                  >
                    {item.lines.map((line, idx) => (
                      <li key={idx} className="border-r-2 border-primary/40 pr-2.5">
                        {line}
                      </li>
                    ))}
                  </ul>
                </article>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
