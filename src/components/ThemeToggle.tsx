import { useEffect, useRef, useState } from "react";

// زر ألوان التطبيق: نهار / ليل / تلقائي + اللون المميز. الاختيار بيتحفظ على جهاز كل مستخدم.
export type ThemeMode = "night" | "day" | "auto";
export type ThemeAccent = "gold" | "sky" | "green" | "pink" | "purple";

const MODE_KEY = "abtal-theme-mode";
const ACCENT_KEY = "abtal-theme-accent";

const MODES: { key: ThemeMode; icon: string; label: string }[] = [
  { key: "day", icon: "☀️", label: "نهار" },
  { key: "night", icon: "🌙", label: "ليل" },
  { key: "auto", icon: "🕒", label: "تلقائي" },
];

const ACCENTS: { key: ThemeAccent; label: string; color: string }[] = [
  { key: "gold", label: "ذهبي", color: "#f5c542" },
  { key: "sky", label: "سماوي", color: "#38bdf8" },
  { key: "green", label: "أخضر", color: "#34d399" },
  { key: "pink", label: "وردي", color: "#f472b6" },
  { key: "purple", label: "بنفسجي", color: "#a78bfa" },
];

function isDayTime() {
  const h = new Date().getHours();
  return h >= 6 && h < 18;
}

export function applyTheme(mode: ThemeMode, accent: ThemeAccent) {
  const resolved = mode === "auto" ? (isDayTime() ? "day" : "night") : mode;
  const root = document.documentElement;
  root.dataset["mode"] = resolved;
  root.dataset["accent"] = accent;
  root.style.colorScheme = resolved === "day" ? "light" : "dark";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", resolved === "day" ? "#f7f5ef" : "#0f1a2e");
}

function read<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key) as T | null;
    return v && allowed.includes(v) ? v : fallback;
  } catch {
    return fallback;
  }
}

export function ThemeToggle() {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<ThemeMode>("night");
  const [accent, setAccent] = useState<ThemeAccent>("gold");
  const box = useRef<HTMLDivElement>(null);

  // قراءة الاختيار المحفوظ على الجهاز
  useEffect(() => {
    setMode(read(MODE_KEY, MODES.map((m) => m.key), "night"));
    setAccent(read(ACCENT_KEY, ACCENTS.map((a) => a.key), "gold"));
    setReady(true);
  }, []);

  // تطبيق الألوان وحفظها، وفي الوضع التلقائي بيتأكد من الوقت كل دقيقة
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(MODE_KEY, mode);
      localStorage.setItem(ACCENT_KEY, accent);
    } catch {}
    applyTheme(mode, accent);
    if (mode !== "auto") return;
    const t = setInterval(() => applyTheme(mode, accent), 60000);
    return () => clearInterval(t);
  }, [mode, accent, ready]);

  // قفل القائمة لما المستخدم يدوس بره أو يضغط Esc
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("touchstart", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const icon = MODES.find((m) => m.key === mode)?.icon ?? "🌙";

  return (
    <div ref={box} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="ألوان التطبيق"
        aria-expanded={open}
        title="ألوان التطبيق"
        className="grid h-9 w-9 place-items-center rounded-xl border-2 border-border bg-card text-base hover:bg-muted"
      >
        {icon}
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-60 rounded-2xl border-2 border-border bg-popover p-3 text-popover-foreground shadow-xl">
          <div className="mb-2 text-xs font-bold text-muted-foreground">وضع الألوان</div>
          <div className="grid grid-cols-3 gap-1.5">
            {MODES.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setMode(m.key)}
                className={`rounded-xl border-2 px-1 py-2 text-xs font-bold ${mode === m.key ? "border-primary bg-primary/15" : "border-border hover:bg-muted"}`}
              >
                <div className="text-lg">{m.icon}</div>
                {m.label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-muted-foreground">التلقائي: نهار من 6 الصبح لحد 6 المغرب</p>
          <div className="mb-2 mt-3 text-xs font-bold text-muted-foreground">اللون المميز</div>
          <div className="flex justify-between">
            {ACCENTS.map((a) => (
              <button
                key={a.key}
                type="button"
                onClick={() => setAccent(a.key)}
                aria-label={a.label}
                title={a.label}
                className={`h-8 w-8 rounded-full border-2 ${accent === a.key ? "border-foreground ring-2 ring-primary ring-offset-2 ring-offset-popover" : "border-transparent"}`}
                style={{ background: a.color }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
