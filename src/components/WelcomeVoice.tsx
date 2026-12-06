// ملف جديد: كارت ورسالة الترحيب الصوتية للمخدومين (تتغير الآية كل يوم على مدار 30 يوم)
import { useEffect, useRef, useState } from "react";
import { buildWelcome, speakArabic } from "@/lib/dailyVerses";

const MUTE_KEY = "member_welcome_voice_muted";
const SESSION_KEY = "member_welcome_played";

export function WelcomeVoice({ fullName }: { fullName?: string | null }) {
  const w = buildWelcome("member", fullName);
  const [muted, setMuted] = useState<boolean>(() => typeof window !== "undefined" && localStorage.getItem(MUTE_KEY) === "true");
  const [speaking, setSpeaking] = useState(false);
  const started = useRef(false);

  const play = () =>
    speakArabic(w.speech, {
      onStart: () => { started.current = true; setSpeaking(true); },
      onEnd: () => setSpeaking(false),
    });

  // تشغيل الترحيب مرة واحدة في كل مرة يُفتح فيها التطبيق
  useEffect(() => {
    if (muted || typeof window === "undefined") return;
    if (sessionStorage.getItem(SESSION_KEY)) return;
    sessionStorage.setItem(SESSION_KEY, "1");
    const t = setTimeout(play, 600);
    // لو المتصفح منع الصوت التلقائي، يشتغل مع أول لمسة للشاشة
    const unlock = () => { if (!started.current) play(); };
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => { clearTimeout(t); window.removeEventListener("pointerdown", unlock); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [muted]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    try { localStorage.setItem(MUTE_KEY, String(next)); } catch {}
    if (next) { window.speechSynthesis?.cancel(); setSpeaking(false); } else { play(); }
  };

  if (!w.verse) return null;

  return (
    <div className="pop float-in flex items-start justify-between gap-2 rounded-2xl border border-primary/30 bg-gradient-to-l from-primary/15 via-card to-card px-3.5 py-3 shadow-sm">
      <div className="min-w-0">
        <h2 className="text-lg font-extrabold leading-tight sm:text-xl">
          {w.greeting} يا {w.name} 👋
        </h2>
        <p className="mt-1 text-sm font-bold leading-7 text-primary">✝️ «{w.verse.text}»</p>
        <span className="mt-1 inline-block rounded-md bg-primary/10 px-1.5 py-0.5 text-[11px] font-bold">{w.verse.ref}</span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {!muted && (
          <button type="button" onClick={play} title="إعادة الترحيب" className="grid h-8 w-8 place-items-center rounded-xl border border-border bg-background/80 text-xs active:scale-95">
            🔁
          </button>
        )}
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? "تشغيل الترحيب الصوتي" : "كتم الترحيب الصوتي"}
          className={`grid h-8 w-8 place-items-center rounded-xl border text-sm active:scale-95 ${speaking ? "animate-pulse border-primary bg-primary text-primary-foreground" : "border-border bg-background/80"}`}
        >
          {muted ? "🔇" : "🔊"}
        </button>
      </div>
    </div>
  );
}