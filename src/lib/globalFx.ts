// ملف جديد: مؤثرات بصرية وصوتية لكل أنشطة التطبيق (لمسة الأزرار + احتفال مع كل عملية ناجحة)
import { toast } from "sonner";
import { playCheerEffectSound } from "@/lib/cheerEffects";
import { askNotifyPermissionOnFirstTap } from "@/lib/pushNotify";

const KEY = "app_fx_muted";
export const fxMuted = () => typeof window !== "undefined" && localStorage.getItem(KEY) === "true";
export function setFxMuted(v: boolean) {
  try { localStorage.setItem(KEY, String(v)); } catch {}
}

let ctx: AudioContext | null = null;
function audio() {
  if (typeof window === "undefined") return null;
  const C = window.AudioContext || (window as any).webkitAudioContext;
  if (!C) return null;
  if (!ctx) ctx = new C();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

/** صوت «تك» خفيف عند لمس أي زر */
function tapSound() {
  const a = audio();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(880, a.currentTime);
  o.frequency.exponentialRampToValueAtTime(1320, a.currentTime + 0.05);
  g.gain.setValueAtTime(0.0001, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.05, a.currentTime + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.08);
  o.connect(g); g.connect(a.destination);
  o.start(); o.stop(a.currentTime + 0.1);
}

/** نجوم صغيرة تتطاير من مكان اللمس */
function sparkle(x: number, y: number, count = 6, emojis = ["✨", "⭐", "💫"]) {
  for (let i = 0; i < count; i++) {
    const s = document.createElement("span");
    s.textContent = emojis[i % emojis.length] ?? "";
    const ang = (Math.PI * 2 * i) / count;
    const dist = 28 + Math.random() * 18;
    s.style.cssText = `position:fixed;left:${x}px;top:${y}px;z-index:9998;pointer-events:none;font-size:14px;transition:transform .55s ease-out,opacity .55s ease-out;transform:translate(-50%,-50%) scale(.6);opacity:1;`;
    document.body.appendChild(s);
    requestAnimationFrame(() => {
      s.style.transform = `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist}px)) scale(1.1)`;
      s.style.opacity = "0";
    });
    setTimeout(() => s.remove(), 600);
  }
}

let installed = false;
export function installGlobalFx() {
  if (installed || typeof window === "undefined") return;
  installed = true;

  askNotifyPermissionOnFirstTap();

  // 1) لمسة أي زر: صوت + نجوم
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (fxMuted()) return;
      const el = (e.target as HTMLElement | null)?.closest?.("button, a, [role=button], label, select");
      if (!el) return;
      tapSound();
      sparkle(e.clientX, e.clientY);
    },
    { passive: true, capture: true }
  );

  // 2) أي عملية ناجحة في التطبيق (تسجيل نشاط، تحضير، افتقاد، حضور...) = نغمة فرح + احتفال
  const original = toast.success.bind(toast);
  (toast as any).success = (message: any, opts?: any) => {
    if (!fxMuted()) {
      setTimeout(() => {
        // لو فيه احتفال كبير ظاهر بالفعل (عجلة الحظ/المسابقة) منكررش الصوت
        if (document.getElementById("cheer-effect-overlay-host")) return;
        playCheerEffectSound("activity");
        sparkle(window.innerWidth / 2, 90, 12, ["🎉", "⭐", "✨", "🏅"]);
      }, 60);
    }
    return original(message, opts);
  };
}