// @ts-nocheck
import { useState, useEffect, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { triggerCheerEffect } from "@/lib/cheerEffects";

// أقسام عجلة الحظ الستة بألوان زاهية وجذابة للأولاد
export const SECTORS = [
  { id: "dogma", label: "لاهوت وعقيدة", color: "#8B5CF6", icon: "✝️" },
  { id: "rites", label: "طقس وألحان", color: "#EC4899", icon: "🕯️" },
  { id: "bible", label: "كتاب مقدس", color: "#3B82F6", icon: "📖" },
  { id: "saints", label: "سير قديسين", color: "#10B981", icon: "🕊️" },
  { id: "history", label: "تاريخ الكنيسة", color: "#F59E0B", icon: "🏛️" },
  { id: "sacraments", label: "أسرار وأصوام", color: "#EF4444", icon: "🍞" },
];

// بنك أسئلة أرثوذكسية متنوع ومباشر
const QUESTIONS_BANK = {
  dogma: [
    {
      q: "ما معنى كلمة (أومواوسيوس) التي وُضعت في مجمع نيقية؟",
      opts: ["مساوي للآب في الجوهر", "مشابه للآب", "مخلوق من الآب", "ابن بالتبني"],
      ans: 0,
    },
    {
      q: "كم عدد المجامع المسكونية المعترف بها في كنيستنا الأرثوذكسية؟",
      opts: ["ثلاثة مجامع", "أربعة مجامع", "سبعة مجامع", "مجمع واحد"],
      ans: 0,
    },
    {
      q: "أي الأقانيم الإلهية الذي تجسد وفدانا على الصليب؟",
      opts: ["الابن الكلمة (الأقنوم الثاني)", "الآب", "الروح القدس", "كل الأقانيم معاً بالجسد"],
      ans: 0,
    },
  ],
  rites: [
    {
      q: "ما هو اللحن الذي يقال في أسبوع الآلام قبل قراءة الإنجيل؟",
      opts: ["ثوك تي تي جوم", "إبؤورو", "تين أو أويه", "بي إيكليرومينوس"],
      ans: 0,
    },
    {
      q: "كم عدد القراءات (البولس، الكاثوليكون، الإبركسيس) قبل الإنجيل في القداس؟",
      opts: ["3 قراءات", "2 فقط", "4 قراءات", "قراءة واحدة"],
      ans: 0,
    },
    {
      q: "إلى أي جهة يتجه المذبح والمصلون في الكنيسة القبطية؟",
      opts: ["الشرق", "الغرب", "الشمال", "الجنوب"],
      ans: 0,
    },
  ],
  bible: [
    {
      q: "كم عدد أسفار العهد الجديد؟",
      opts: ["27 سفراً", "39 سفراً", "46 سفراً", "66 سفراً"],
      ans: 0,
    },
    {
      q: "من هو كاتب سفر الرؤيا؟",
      opts: ["يوحنا الحبيب", "بولس الرسول", "بطرس الرسول", "لوقا الإنجيلي"],
      ans: 0,
    },
    {
      q: "في أي إنجيل تبدأ سلسلة الأنساب بـ (كتاب ميلاد يسوع المسيح ابن داود ابن إبراهيم)؟",
      opts: ["إنجيل متى", "إنجيل مرقس", "إنجيل لوقا", "إنجيل يوحنا"],
      ans: 0,
    },
  ],
  saints: [
    {
      q: "من هو حامي الإيمان وبطل مجمع نيقية والبابا العشرون؟",
      opts: ["البابا أثناسيوس الرسولي", "البابا كيرلس عمود الدين", "البابا ديسقورس", "الأنبا أنطونيوس"],
      ans: 0,
    },
    {
      q: "من هو الملقب بـ (أمير الشهداء)؟",
      opts: ["مارجرجس", "الشهيد أبانوب", "مارمينا", "أبو سيفين"],
      ans: 0,
    },
    {
      q: "من هو مؤسس الرهبنة في العالم كله؟",
      opts: ["الأنبا أنطونيوس الكبير", "الأنبا بولا", "الأنبا باخوميوس", "الأنبا شنودة"],
      ans: 0,
    },
  ],
  history: [
    {
      q: "من هو مؤسس وكاروز الكنيسة القبطية الأرثوذكسية في مصر؟",
      opts: ["القديس مارمرقس الرسول", "القديس بولس الرسول", "القديس بطرس", "القديس لوقا"],
      ans: 0,
    },
    {
      q: "في أي عام ميلادي عُقد مجمع نيقية المسكوني الأول؟",
      opts: ["325 م", "381 م", "431 م", "451 م"],
      ans: 0,
    },
  ],
  sacraments: [
    {
      q: "كم عدد أسرار الكنيسة السبعة؟",
      opts: ["7 أسرار", "5 أسرار", "12 سراً", "3 أسرار"],
      ans: 0,
    },
    {
      q: "أي سر من أسرار الكنيسة يسمى (سر الشكر)؟",
      opts: ["سر الإفخارستيا (التناول)", "سر المعمودية", "سر التوبة والاعتراف", "سر الميرون"],
      ans: 0,
    },
    {
      q: "كم يوماً مدة صوم يونان (نينوى)؟",
      opts: ["3 أيام", "7 أيام", "15 يوماً", "40 يوماً"],
      ans: 0,
    },
  ],
};

// عبارات تشجيعية متنوعة للأولاد
const CHEER_MESSAGES = [
  "عاش يا بطل! إجابة رائعة 🌟",
  "ممتاز جداً! ربنا يبارك ذكاءك 🏆",
  "برافو عليك! إجابة نموذجية 🎉",
  "رائع! أنت شاطر جداً في معلوماتك الكنسية 👑",
];

const ENCOURAGE_MESSAGES = [
  "ولا يهمك يا بطل! المرة الجاية هتجيبها 💪",
  "قربت جداً! ركز في المعلومة دي عشان تكسب المرة الجاية ✨",
  "محاولة حلوة! المهم إننا اتعلمنا معلومة جديدة النهاردة 📖",
];

const MAX_DAILY_SPINS = 2;

export function LuckyWheel({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [activeSector, setActiveSector] = useState<any>(null);
  const [currentQuestion, setCurrentQuestion] = useState<any>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [spinsToday, setSpinsToday] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [pointerBounce, setPointerBounce] = useState(false);
  const [floatingEmojis, setFloatingEmojis] = useState<{ id: number; emoji: string; left: number }[]>([]);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const todayKey = `wheel_spins_${userId}_${new Date().toISOString().slice(0, 10)}`;

  useEffect(() => {
    const saved = localStorage.getItem(todayKey);
    setSpinsToday(saved ? parseInt(saved, 10) : 0);
  }, [todayKey]);

  // أسئلة عجلة الحظ من لوحة المشرف (قاعدة البيانات بترجّع أسئلة مرحلة المخدوم فقط)
  const [dbQuestions, setDbQuestions] = useState<any[]>([]);
  useEffect(() => {
    supabase.from("wheel_questions").select("sector, question, options, correct").limit(1000)
      .then(({ data }) => setDbQuestions(data ?? []));
  }, []);

  // تهيئة محرك الصوت المدمج (بدون ملفات خارجية)
  const getAudioContext = () => {
    if (!audioCtxRef.current && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current?.state === "suspended") {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  // صوت "تكة" العجلة أثناء الدوران
  const playTickSound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(650, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.045);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch {}
  }, [soundEnabled]);

  // صوت الوقوف على القطاع (جرس لطيف)
  const playSectorStopSound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.08);
        gain.gain.setValueAtTime(0.2, ctx.currentTime + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.08 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.08);
        osc.stop(ctx.currentTime + idx * 0.08 + 0.36);
      });
    } catch {}
  }, [soundEnabled]);

  // صوت الفوز والاحتفال (Fanfare تشجيعي)
  const playWinSound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const melody = [
        { freq: 523.25, time: 0, dur: 0.12 },     // C5
        { freq: 659.25, time: 0.12, dur: 0.12 },  // E5
        { freq: 783.99, time: 0.24, dur: 0.12 },  // G5
        { freq: 1046.5, time: 0.38, dur: 0.45 },  // C6
        { freq: 783.99, time: 0.55, dur: 0.15 },  // G5
        { freq: 1046.5, time: 0.72, dur: 0.6 },   // C6
      ];
      melody.forEach((note) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(note.freq, ctx.currentTime + note.time);
        gain.gain.setValueAtTime(0.25, ctx.currentTime + note.time);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + note.time + note.dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + note.time);
        osc.stop(ctx.currentTime + note.time + note.dur + 0.02);
      });
    } catch {}
  }, [soundEnabled]);

  // صوت تشجيعي هادئ عند الإجابة الخاطئة
  const playEncourageSound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const notes = [392.0, 349.23]; // G4 -> F4
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.18);
        gain.gain.setValueAtTime(0.18, ctx.currentTime + idx * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.18 + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.18);
        osc.stop(ctx.currentTime + idx * 0.18 + 0.32);
      });
    } catch {}
  }, [soundEnabled]);

  // إطلاق قصاصات ملونة (Confetti) ورموز طائرة على الشاشة
  const launchVisualCelebration = () => {
    // 1. رموز طائرة تشجيعية
    const emojis = ["🎉", "⭐", "🏆", "✨", "👏", "🎊", "🎈", "👑"];
    const burst = Array.from({ length: 16 }).map((_, i) => ({
      id: Date.now() + i,
      emoji: emojis[i % emojis.length],
      left: Math.floor(Math.random() * 85) + 5,
    }));
    setFloatingEmojis(burst);
    setTimeout(() => setFloatingEmojis([]), 3200);

    // 2. رسم قصاصات ورق ملونة على Canvas
    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#F59E0B", "#10B981", "#3B82F6", "#EC4899", "#8B5CF6", "#EF4444"];
    const particles = Array.from({ length: 110 }).map(() => ({
      x: canvas.width / 2 + (Math.random() - 0.5) * 200,
      y: canvas.height / 2,
      vx: (Math.random() - 0.5) * 16,
      vy: (Math.random() - 0.8) * 18,
      size: Math.random() * 8 + 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 12,
      shape: Math.random() > 0.5 ? "rect" : "circle",
    }));

    let frame = 0;
    const animate = () => {
      frame++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.45; // جاذبية
        p.vx *= 0.98;
        p.rotation += p.vRot;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        if (p.shape === "rect") {
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      if (frame < 130) {
        requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
    requestAnimationFrame(animate);
  };

  // خلط اختيارات السؤال عشوائياً حتى لا يحفظ الأولاد مكان الإجابة
  const prepareShuffledQuestion = (rawQ: any) => {
    const indexedOpts = rawQ.opts.map((text: string, idx: number) => ({
      text,
      isCorrect: idx === rawQ.ans,
    }));
    for (let i = indexedOpts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indexedOpts[i], indexedOpts[j]] = [indexedOpts[j], indexedOpts[i]];
    }
    return {
      q: rawQ.q,
      opts: indexedOpts.map((o: any) => o.text),
      ans: indexedOpts.findIndex((o: any) => o.isCorrect),
    };
  };

  const canSpin = spinsToday < MAX_DAILY_SPINS;

  // دوران العجلة مع أصوات التكات وحركة المؤشر
  const spinWheel = () => {
    if (spinning || !canSpin) return;

    getAudioContext(); // تفعيل الصوت بضغطة المستخدم
    setSpinning(true);
    setActiveSector(null);
    setCurrentQuestion(null);
    setSelectedAnswer(null);
    setIsAnswerSubmitted(false);

    const sectorCount = SECTORS.length;
    const sectorAngle = 360 / sectorCount;
    const chosenIndex = Math.floor(Math.random() * sectorCount);

    const extraRounds = (6 + Math.floor(Math.random() * 3)) * 360;
    const targetAngle = extraRounds + (360 - (chosenIndex * sectorAngle + sectorAngle / 2));
    const newRotation = rotation + targetAngle;

    setRotation(newRotation);

    // محاكاة صوت "تكة" المؤشر واهتزازه بتباطؤ تدريجي لمدة 4 ثوانٍ
    const totalTicks = 34;
    for (let i = 0; i < totalTicks; i++) {
      const progress = i / totalTicks;
      // منحنى تباطؤ يطابق ease-out
      const delay = Math.pow(progress, 2.1) * 3850;
      setTimeout(() => {
        playTickSound();
        setPointerBounce(true);
        setTimeout(() => setPointerBounce(false), 70);
      }, delay);
    }

    setTimeout(() => {
      setSpinning(false);
      playSectorStopSound();

      const sector = SECTORS[chosenIndex];
      setActiveSector(sector);

            // أسئلة المشرف لمرحلة المخدوم أولًا، ولو مفيش نرجع للبنك الافتراضي
      const fromDb = dbQuestions.filter((x) => x.sector === sector.id).map((x) => ({ q: x.question, opts: x.options, ans: x.correct }));
      const questions = fromDb.length ? fromDb : (QUESTIONS_BANK[sector.id] || QUESTIONS_BANK.dogma);
      const rawQ = questions[Math.floor(Math.random() * questions.length)];
      setCurrentQuestion(prepareShuffledQuestion(rawQ));

      const nextCount = spinsToday + 1;
      setSpinsToday(nextCount);
      localStorage.setItem(todayKey, nextCount.toString());
    }, 4000);
  };

  // التحقق من الإجابة وإطلاق الاحتفال
  const submitAnswer = async (index: number) => {
    if (isAnswerSubmitted || !currentQuestion) return;

    setSelectedAnswer(index);
    setIsAnswerSubmitted(true);

    const isCorrect = index === currentQuestion.ans;

    if (isCorrect) {
      const cheerText = CHEER_MESSAGES[Math.floor(Math.random() * CHEER_MESSAGES.length)];
      playWinSound();
      launchVisualCelebration();

      toast.success(`${cheerText} (+5 نقاط)`);

      try {
        triggerCheerEffect?.({
          type: "wheel",
          title: "مبروك يا بطل! 🎡🏆",
          subtitle: `قسم ${activeSector?.label ?? "عجلة الحظ"}`,
          points: 5,
        });
      } catch {}

      try {
        await supabase.rpc("spin_wheel_reward", { _points: 5 });
      } catch (err) {
        console.error("Points adjustment error:", err);
      }

      qc.invalidateQueries({ queryKey: ["stats"] });
      qc.invalidateQueries({ queryKey: ["leaderboard"] });
    } else {
      const encText = ENCOURAGE_MESSAGES[Math.floor(Math.random() * ENCOURAGE_MESSAGES.length)];
      playEncourageSound();
      toast.info(encText);
    }
  };

  return (
    <div className="relative mx-auto max-w-xl text-center space-y-6 py-4 select-none">
      {/* لوحة القصاصات الملونة (Confetti) فوق الشاشة بالكامل */}
      <canvas
        ref={confettiCanvasRef}
        className="pointer-events-none fixed inset-0 z-[100] h-full w-full"
      />

      {/* رموز تشجيعية طائرة عند الفوز */}
      {floatingEmojis.map((item) => (
        <div
          key={item.id}
          style={{ left: `${item.left}%` }}
          className="pointer-events-none fixed bottom-10 z-[101] text-4xl animate-bounce"
        >
          {item.emoji}
        </div>
      ))}

      {/* رأس الصفحة والمحاولات وزر الصوت */}
      <div className="rounded-3xl border-2 border-primary/20 bg-gradient-to-b from-primary/5 to-card p-6 shadow-md relative overflow-hidden">
        {/* زر كتم/تشغيل الصوت */}
        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          title={soundEnabled ? "كتم الصوت" : "تشغيل الصوت"}
          className="absolute top-4 left-4 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-lg shadow-sm hover:scale-105 transition"
        >
          {soundEnabled ? "🔊" : "🔇"}
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-extrabold text-amber-600 mb-2">
          <span>⭐</span>
          <span>تحدي الأبطال اليومي</span>
          <span>⭐</span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-black text-foreground flex items-center justify-center gap-2">
          <span className={spinning ? "animate-spin" : ""}>🎡</span>
          <span>عجلة الحظ والمعرفة الأرثوذكسية</span>
        </h2>

        <p className="mt-2 text-sm text-muted-foreground">
          لف العجلة، جاوب صح واكسب{" "}
          <span className="inline-block rounded-lg bg-emerald-500/15 px-2 py-0.5 font-black text-emerald-600">
            +5 نقاط 🏆
          </span>{" "}
          لتتصدر لوحة الشرف!
        </p>

        <div className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-muted/80 px-4 py-2 text-xs font-bold border border-border">
          <span>🎯 محاولاتك المتبقية اليوم:</span>
          <span
            className={`px-2.5 py-0.5 rounded-full text-white font-black ${
              canSpin ? "bg-emerald-600 animate-pulse" : "bg-destructive"
            }`}
          >
            {MAX_DAILY_SPINS - spinsToday} من {MAX_DAILY_SPINS}
          </span>
        </div>
      </div>

      {/* العجلة الدوارة مع الإضاءة والمؤشر */}
      <div className="relative mx-auto flex flex-col items-center justify-center">
        {/* سهم التحديد (المؤشر) مع حركة ارتداد عند مرور القطاعات */}
        <div
          className={`z-20 -mb-5 flex flex-col items-center transition-transform duration-75 ${
            pointerBounce ? "-rotate-12 scale-110" : "rotate-0 scale-100"
          }`}
        >
          <div className="h-5 w-5 rounded-full bg-amber-400 border-2 border-white shadow-md -mb-2 z-10" />
          <div className="h-0 w-0 border-x-[16px] border-x-transparent border-t-[28px] border-t-red-600 drop-shadow-lg" />
        </div>

        {/* إطار خارجي مضيء حول العجلة */}
        <div
          className={`relative rounded-full p-2.5 transition-all duration-500 ${
            spinning
              ? "bg-gradient-to-tr from-amber-400 via-pink-500 to-indigo-500 shadow-[0_0_40px_rgba(245,158,11,0.6)] scale-[1.02]"
              : "bg-gradient-to-tr from-amber-500/80 via-primary to-amber-400/80 shadow-2xl"
          }`}
        >
          {/* لمبات زينة حول إطار العجلة */}
          <div className="relative h-72 w-72 sm:h-80 sm:w-80 overflow-hidden rounded-full border-4 border-white bg-card">
            <svg
              viewBox="0 0 100 100"
              className="h-full w-full transition-transform duration-[4000ms] ease-out"
              style={{ transform: `rotate(${rotation}deg)` }}
            >
              <defs>
                <radialGradient id="wheelShine" cx="50%" cy="50%" r="50%">
                  <stop offset="65%" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
                </radialGradient>
              </defs>

              {SECTORS.map((sector, i) => {
                const count = SECTORS.length;
                const angle = 360 / count;
                const startAngle = (i * angle - 90) * (Math.PI / 180);
                const endAngle = ((i + 1) * angle - 90) * (Math.PI / 180);

                const x1 = 50 + 50 * Math.cos(startAngle);
                const y1 = 50 + 50 * Math.sin(startAngle);
                const x2 = 50 + 50 * Math.cos(endAngle);
                const y2 = 50 + 50 * Math.sin(endAngle);

                const midAngle = ((i + 0.5) * angle - 90) * (Math.PI / 180);
                const textX = 50 + 31 * Math.cos(midAngle);
                const textY = 50 + 31 * Math.sin(midAngle);

                // مسامير ذهبية على حافة كل قطاع
                const dotX = 50 + 46.5 * Math.cos(startAngle);
                const dotY = 50 + 46.5 * Math.sin(startAngle);

                return (
                  <g key={sector.id}>
                    <path
                      d={`M 50 50 L ${x1} ${y1} A 50 50 0 0 1 ${x2} ${y2} Z`}
                      fill={sector.color}
                      stroke="#ffffff"
                      strokeWidth="0.9"
                    />
                    <text
                      x={textX}
                      y={textY}
                      fill="#ffffff"
                      fontSize="4.1"
                      fontWeight="900"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${i * angle + angle / 2}, ${textX}, ${textY})`}
                      style={{ textShadow: "0px 1px 2px rgba(0,0,0,0.45)" }}
                    >
                      {sector.icon} {sector.label}
                    </text>
                    <circle cx={dotX} cy={dotY} r="1.3" fill="#FDE047" stroke="#B45309" strokeWidth="0.3" />
                  </g>
                );
              })}

              {/* طبقة ظل خفيفة لإعطاء شكل ثلاثي الأبعاد */}
              <circle cx="50" cy="50" r="50" fill="url(#wheelShine)" pointerEvents="none" />
            </svg>

            {/* النواة المركزية للعجلة (قابلة للضغط أيضاً للتدوير) */}
            <button
              onClick={spinWheel}
              disabled={spinning || !canSpin}
              className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full border-4 border-amber-300 bg-gradient-to-b from-white to-amber-50 shadow-xl transition-transform hover:scale-110 active:scale-95 disabled:cursor-not-allowed"
            >
              <span className="text-2xl">{spinning ? "✨" : "✝️"}</span>
            </button>
          </div>
        </div>

        {/* زر التدوير الكبير التشجيعي */}
        <div className="mt-7">
          <button
            onClick={spinWheel}
            disabled={spinning || !canSpin}
            className={`rounded-2xl px-9 py-4 text-lg font-black text-white shadow-xl transition-all ${
              spinning
                ? "bg-amber-500 animate-pulse cursor-wait"
                : canSpin
                ? "bg-gradient-to-r from-primary via-indigo-600 to-purple-600 hover:scale-105 hover:shadow-primary/40 active:scale-95"
                : "bg-muted-foreground/50 cursor-not-allowed"
            }`}
          >
            {spinning
              ? "حظ سعيد يا بطل... 🎡✨"
              : canSpin
              ? "لف العجلة واكسب نقاط 🎯🚀"
              : "انتهت محاولاتك اليوم ⏳"}
          </button>

          {!canSpin && (
            <p className="mt-2.5 text-xs font-semibold text-muted-foreground">
              أحسنت اليوم! تتجدد المحاولات عند منتصف الليل. نراك غداً يا بطل ✨
            </p>
          )}
        </div>
      </div>

      {/* نافذة السؤال المنبثقة عند توقف العجلة */}
      <Dialog open={!!currentQuestion} onOpenChange={(open) => !open && !spinning && setCurrentQuestion(null)}>
        <DialogContent className="max-w-md text-right rounded-3xl border-2 border-primary/30" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between text-lg font-black">
              <div className="flex items-center gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-2xl">
                  {activeSector?.icon}
                </span>
                <div>
                  <span className="block text-xs font-bold text-muted-foreground">تحدي قسم</span>
                  <span className="text-primary">{activeSector?.label}</span>
                </div>
              </div>
              <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-black text-amber-600">
                +5 نقاط 🌟
              </span>
            </DialogTitle>
          </DialogHeader>

          {currentQuestion && (
            <div className="space-y-4 pt-2">
              <div className="rounded-2xl bg-gradient-to-br from-muted/80 to-muted/40 p-4 border-2 border-border text-base font-extrabold leading-relaxed text-foreground">
                {currentQuestion.q}
              </div>

              {/* الاختيارات */}
              <div className="space-y-2.5">
                {currentQuestion.opts.map((opt: string, idx: number) => {
                  let btnStyle =
                    "border-border bg-card text-foreground hover:border-primary/60 hover:bg-primary/5 hover:scale-[1.01]";
                  let badgeIcon: any = idx + 1;

                  if (isAnswerSubmitted) {
                    if (idx === currentQuestion.ans) {
                      btnStyle =
                        "bg-emerald-600 text-white border-emerald-500 font-black scale-[1.02] shadow-lg shadow-emerald-600/30";
                      badgeIcon = "✓";
                    } else if (idx === selectedAnswer) {
                      btnStyle = "bg-rose-600 text-white border-rose-500 font-bold";
                      badgeIcon = "✕";
                    } else {
                      btnStyle = "border-border bg-muted/40 text-muted-foreground opacity-60";
                    }
                  }

                  return (
                    <button
                      key={idx}
                      disabled={isAnswerSubmitted}
                      onClick={() => submitAnswer(idx)}
                      className={`w-full rounded-2xl border-2 p-3.5 text-right text-sm font-bold transition-all flex items-center gap-3 ${btnStyle}`}
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/15 text-xs font-black">
                        {badgeIcon}
                      </span>
                      <span className="flex-1">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {/* بانر تشجيعي يظهر فوراً بعد اختيار الإجابة */}
              {isAnswerSubmitted && (
                <div className="pt-2 space-y-3 text-center animate-in fade-in zoom-in-95 duration-300">
                  {selectedAnswer === currentQuestion.ans ? (
                    <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/30 p-3 text-emerald-700 dark:text-emerald-300 font-black text-sm">
                      🎉 برافو يا بطل! كسبت +5 نقاط جديدة في رصيدك 🏆
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-amber-500/15 border border-amber-500/30 p-3 text-amber-700 dark:text-amber-300 font-bold text-sm">
                      💪 ولا يهمك! الإجابة الصحيحة موضحة باللون الأخضر، افتكرها للمرة الجاية ✨
                    </div>
                  )}

                  <button
                    onClick={() => setCurrentQuestion(null)}
                    className="w-full rounded-2xl bg-primary py-3 text-sm font-black text-primary-foreground shadow-md hover:opacity-90 transition"
                  >
                    رائع، متابعة ✨
                  </button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
