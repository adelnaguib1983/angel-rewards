import { useEffect, useState } from "react";

/** زر تثبيت التطبيق بضغطة واحدة (أندرويد / كمبيوتر) + تنبيه لو الرابط مفتوح من داخل واتساب أو فيسبوك */
export function InstallAppButton() {
  const [prompt, setPrompt] = useState<any>(null);
  const [inApp, setInApp] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (window.navigator as any).standalone === true;
    if (standalone || localStorage.getItem("install-btn-hidden") === "1") { setHidden(true); return; }
    const ua = navigator.userAgent || "";
    // متصفحات داخل التطبيقات لا تسمح بالتثبيت
    if (/FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)/i.test(ua)) setInApp(true);
    const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e); };
    const onInstalled = () => { setPrompt(null); setHidden(true); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (hidden) return null;
  const close = () => { localStorage.setItem("install-btn-hidden", "1"); setHidden(true); };

  if (inApp) {
    return (
      <div dir="rtl" className="fixed inset-x-3 top-3 z-[60] rounded-2xl border-2 border-amber-500 bg-amber-50 p-3 text-sm text-amber-950 shadow-xl">
        <div className="flex items-start justify-between gap-2">
          <b>📲 لتثبيت التطبيق افتحه من متصفح Chrome</b>
          <button onClick={close} className="rounded-lg bg-white/70 px-2 font-bold">✕</button>
        </div>
        <p className="mt-1">اضغط على النقاط الثلاث ⋮ أعلى الشاشة واختر «فتح في Chrome» أو «فتح في المتصفح»، ثم اضغط زر التثبيت.</p>
      </div>
    );
  }

  if (!prompt) return null;
  return (
    <div dir="rtl" className="fixed inset-x-3 bottom-3 z-[60] flex items-center gap-2 rounded-2xl border-2 border-border bg-card p-3 shadow-xl">
      <img src="/icon-192.png" alt="" className="h-10 w-10 rounded-xl" />
      <div className="flex-1 text-sm font-bold">ثبّت «أبطال الملاك» على جهازك ليفتح كتطبيق ويصلك الإشعارات</div>
      <button
        onClick={async () => { prompt.prompt(); await prompt.userChoice.catch(() => null); setPrompt(null); }}
        className="rounded-xl bg-primary px-4 py-2 text-sm font-extrabold text-primary-foreground"
      >
        📲 تثبيت
      </button>
      <button onClick={close} className="rounded-lg bg-muted px-2 text-sm font-bold">✕</button>
    </div>
  );
}
