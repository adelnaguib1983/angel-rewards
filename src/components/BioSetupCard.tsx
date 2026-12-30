// @ts-nocheck
// مربع صغير بيعرض تفعيل الدخول بالبصمة مرة واحدة (الجزء 16)
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useMe } from "@/lib/app";
import { bioAvailable, bioAskedRecently, bioInfo, bioLater, enableBio } from "@/lib/biometric";

export function BioSetupCard({ className = "" }: { className?: string }) {
  const { data: me } = useMe();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (bioInfo() || bioAskedRecently()) return;
    bioAvailable().then(setShow);
  }, []);

  const email = me?.user?.email;
  if (!show || !email) return null;

  const enable = async () => {
    setBusy(true);
    try {
      await enableBio(email, me?.profile?.full_name ?? "");
      setShow(false);
      toast.success("تم تفعيل الدخول بالبصمة ✅ من دلوقتي «خروج» بيقفل التطبيق، وتفتحه ببصمتك");
    } catch {
      toast.error("ماقدرناش نفعّل البصمة على الجهاز ده");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`pop float-in flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-sky/40 bg-card px-3.5 py-3 ${className}`} dir="rtl">
      <div className="min-w-0 text-sm font-bold">🔐 ادخل بالبصمة المرة الجاية بدل الإيميل والباسورد</div>
      <div className="flex shrink-0 gap-1.5">
        <button type="button" disabled={busy} onClick={enable} className="rounded-xl bg-sky px-3 py-1.5 text-xs font-extrabold text-primary-foreground disabled:opacity-60">
          {busy ? "..." : "تفعيل البصمة"}
        </button>
        <button type="button" onClick={() => { bioLater(); setShow(false); }} className="rounded-xl border border-border px-3 py-1.5 text-xs font-bold">
          مش دلوقتي
        </button>
      </div>
    </div>
  );
}