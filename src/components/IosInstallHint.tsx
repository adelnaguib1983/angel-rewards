import { useEffect, useState } from "react";

export function IosInstallHint() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const ua = window.navigator.userAgent;
    const isIos = /iphone|ipad|ipod/i.test(ua) || (ua.includes("Macintosh") && "ontouchend" in document);
    const standalone = (window.navigator as any).standalone === true || window.matchMedia("(display-mode: standalone)").matches;
    if (isIos && !standalone && localStorage.getItem("ios-install-hint") !== "1") setShow(true);
  }, []);
  if (!show) return null;
  const close = () => { localStorage.setItem("ios-install-hint", "1"); setShow(false); };
  return (
    <div dir="rtl" className="fixed inset-x-3 bottom-3 z-[60] rounded-2xl border-2 border-border bg-card p-4 shadow-xl">
      <div className="flex items-start justify-between gap-2">
        <b className="text-base">📲 ثبّت التطبيق على الآيفون</b>
        <button onClick={close} className="rounded-lg bg-muted px-2 text-sm font-bold">✕</button>
      </div>
      <ol className="mt-2 list-decimal space-y-1 pr-5 text-sm">
        <li>افتح الموقع من متصفح <b>Safari</b>.</li>
        <li>اضغط زر المشاركة <b>⬆️</b> أسفل الشاشة.</li>
        <li>اختر <b>«إضافة إلى الشاشة الرئيسية»</b> (Add to Home Screen).</li>
        <li>اضغط <b>«إضافة»</b> وهتلاقي أيقونة التطبيق على الشاشة.</li>
      </ol>
      <button onClick={close} className="mt-3 w-full rounded-xl bg-primary py-2 font-bold text-primary-foreground">فهمت</button>
    </div>
  );
}
