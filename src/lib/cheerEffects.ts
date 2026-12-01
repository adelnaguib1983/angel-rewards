export type CheerEffectType = "activity" | "wheel" | "quiz" | "fast";

export interface CheerEffectOptions {
  type: CheerEffectType;
  title?: string;
  subtitle?: string;
  points?: number;
  muted?: boolean;
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioConstructor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioConstructor) return null;

  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioConstructor();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playNote(
  frequency: number,
  delaySec: number,
  durationSec: number,
  waveType: OscillatorType = "triangle",
  peakGain = 0.14
) {
  const ctx = getAudioCtx();
  if (!ctx) return;

  const startAt = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = waveType;
  osc.frequency.setValueAtTime(frequency, startAt);

  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(peakGain, startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startAt);
  osc.stop(startAt + durationSec + 0.02);
}

/** تشغيل نغمة تشجيعية حسب نوع الإنجاز */
export function playCheerEffectSound(type: CheerEffectType, muted = false) {
  if (muted) return;

  switch (type) {
    case "activity":
      // نغمة صاعدة مبهجة للنشاط الأسبوعي
      playNote(523.25, 0, 0.14, "triangle", 0.14);
      playNote(659.25, 0.12, 0.14, "triangle", 0.14);
      playNote(783.99, 0.24, 0.24, "triangle", 0.16);
      break;
    case "wheel":
      // رنة احتفال وحظ لعجلة الحظ
      playNote(587.33, 0, 0.1, "sine", 0.15);
      playNote(739.99, 0.1, 0.1, "sine", 0.15);
      playNote(880.0, 0.2, 0.13, "triangle", 0.16);
      playNote(1174.66, 0.32, 0.28, "triangle", 0.18);
      break;
    case "quiz":
      // لحن تشجيعي لحل المسابقة
      playNote(440.0, 0, 0.09, "triangle", 0.13);
      playNote(554.37, 0.09, 0.09, "triangle", 0.13);
      playNote(659.25, 0.18, 0.12, "triangle", 0.15);
      playNote(880.0, 0.28, 0.25, "triangle", 0.17);
      break;
    case "fast":
      // نغمة روحانية هادئة لبداية الصوم
      playNote(392.0, 0, 0.22, "sine", 0.12);
      playNote(493.88, 0.18, 0.24, "sine", 0.12);
      playNote(587.33, 0.36, 0.36, "sine", 0.14);
      break;
  }
}

const EFFECT_THEMES: Record<
  CheerEffectType,
  {
    tag: string;
    defaultTitle: string;
    defaultSubtitle: string;
    emojis: string[];
    cardBg: string;
  }
> = {
  activity: {
    tag: "نشاط أسبوعي",
    defaultTitle: "أحسنت يا بطل! 💪",
    defaultSubtitle: "خطوة مباركة وثابتة في أسبوعك",
    emojis: ["⭐", "🏅", "✨", "💪", "🎯", "🌟"],
    cardBg: "linear-gradient(135deg, #10b981, #0d9488)",
  },
  wheel: {
    tag: "عجلة الحظ",
    defaultTitle: "مبروك المفاجأة! 🎡",
    defaultSubtitle: "حظ سعيد ونقاط حلوة ليك",
    emojis: ["🎡", "🎁", "🎉", "⭐", "🍀", "✨"],
    cardBg: "linear-gradient(135deg, #f59e0b, #ea580c)",
  },
  quiz: {
    tag: "المسابقة",
    defaultTitle: "ممتاز في المسابقة! 🧠",
    defaultSubtitle: "تركيز رائع وإجابات موفقة",
    emojis: ["🧠", "🏆", "💡", "👏", "🌟", "🎯"],
    cardBg: "linear-gradient(135deg, #6366f1, #9333ea)",
  },
  fast: {
    tag: "بداية الصوم",
    defaultTitle: "صوم مقبول ومبارك! 🙏",
    defaultSubtitle: "بداية روحية جميلة مع ربنا",
    emojis: ["🕊️", "✝️", "🕯️", "🌿", "🙏", "✨"],
    cardBg: "linear-gradient(135deg, #0284c7, #1d4ed8)",
  },
};

const EXISTING_HOST_ID = "cheer-effect-overlay-host";

/** إظهار الشكل والأيقونات التشجيعية وتشغيل الصوت في مكان واحد */
export function triggerCheerEffect(options: CheerEffectOptions) {
  if (typeof document === "undefined") return;

  playCheerEffectSound(options.type, options.muted);

  const oldHost = document.getElementById(EXISTING_HOST_ID);
  if (oldHost) oldHost.remove();

  const theme = EFFECT_THEMES[options.type];
  const host = document.createElement("div");
  host.id = EXISTING_HOST_ID;
  host.setAttribute("dir", "rtl");
  host.style.cssText =
    "position:fixed;inset:0;z-index:9999;pointer-events:none;display:flex;align-items:center;justify-content:center;padding:16px;";

  // أشكال وأيقونات متطايرة حول الشاشة
  theme.emojis.concat(theme.emojis).forEach((emoji, i) => {
    const badge = document.createElement("span");
    const leftPct = (i * 19 + 7) % 90;
    const topPct = (i * 23 + 10) % 80;
    badge.textContent = emoji;
    badge.style.cssText = `position:fixed;left:${leftPct}%;top:${topPct}%;font-size:28px;opacity:0.92;transform:scale(0.8);transition:transform 0.45s ease,opacity 0.45s ease;filter:drop-shadow(0 4px 10px rgba(0,0,0,0.25));`;
    host.appendChild(badge);

    requestAnimationFrame(() => {
      badge.style.transform = i % 2 === 0 ? "translateY(-14px) scale(1.15)" : "translateY(14px) scale(1.15)";
    });
  });

  // كارت التشجيع المركزي
  const card = document.createElement("div");
  card.style.cssText = `position:relative;max-width:360px;width:100%;border-radius:24px;padding:20px 22px;color:#fff;text-align:center;background:${theme.cardBg};box-shadow:0 20px 45px rgba(0,0,0,0.35);border:2px solid rgba(255,255,255,0.35);`;

  const pointsHtml =
    typeof options.points === "number" && options.points > 0
      ? `<div style="margin-top:10px;display:inline-block;background:rgba(0,0,0,0.22);padding:4px 14px;border-radius:999px;font-weight:800;font-size:15px;">+${options.points} ⭐</div>`
      : "";

  card.innerHTML = `
    <div style="display:inline-block;background:rgba(255,255,255,0.22);padding:3px 12px;border-radius:999px;font-size:11px;font-weight:800;margin-bottom:8px;">${theme.tag}</div>
    <div style="font-size:28px;margin-bottom:6px;">${theme.emojis.slice(0, 3).join(" ")}</div>
    <div style="font-size:19px;font-weight:900;line-height:1.35;">${options.title || theme.defaultTitle}</div>
    <div style="font-size:13px;opacity:0.95;margin-top:4px;font-weight:700;">${options.subtitle || theme.defaultSubtitle}</div>
    ${pointsHtml}
  `;

  host.appendChild(card);
  document.body.appendChild(host);

  window.setTimeout(() => {
    host.style.opacity = "0";
    host.style.transition = "opacity 0.35s ease";
    window.setTimeout(() => host.remove(), 350);
  }, 1900);
}
