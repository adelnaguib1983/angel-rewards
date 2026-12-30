// @ts-nocheck
// المناسبات الكنسية (الجزء 16): الأشكال المتحركة ولون الخلفية والتهنئة، ومربع المناسبة تحت الترحيب
import { useEffect, useState } from "react";
import { occasionToday, greetingLine, type Occasion } from "@/lib/church-occasions";
import { firstName } from "@/lib/dailyVerses";
import { useMe } from "@/lib/app";

/** المناسبة الحالية، وبتتحدث لوحدها كل دقيقة (علشان لو التطبيق مفتوح وقت نص الليل) */
export function useOccasion(): Occasion | null {
  const [occ, setOcc] = useState<Occasion | null>(null);
  useEffect(() => {
    const update = () => setOcc(occasionToday());
    update();
    const t = setInterval(update, 60000);
    return () => clearInterval(t);
  }, []);
  return occ;
}

// أماكن ثابتة للأشكال علشان تبان متوزعة على عرض الشاشة
const SPOTS = [4, 14, 24, 34, 44, 54, 64, 74, 84, 93, 9, 29, 49, 69, 89, 19, 39, 59];

/** الطبقة اللي فوق الصفحات: أشكال متحركة + لون الخلفية + سطر التهنئة. بتتحط مرة واحدة في _authenticated/route.tsx */
export function OccasionFx() {
  const occ = useOccasion();
  const { data: me } = useMe();
  const first = firstName(me?.profile?.full_name, "بطلنا");

  // لون خلفية الصفحات: بنحطه على <html> ونشيله أول ما المناسبة تخلص
  useEffect(() => {
    const root = document.documentElement;
    if (occ?.bg) root.dataset.occasion = occ.bg;
    else delete root.dataset.occasion;
    return () => { delete root.dataset.occasion; };
  }, [occ?.bg]);

  if (!occ) return null;
  const fall = occ.fall ?? [];
  const rise = occ.rise ?? [];
  const count = occ.id === "christmas-season" ? 16 : 8;
  const greet = occ.greet ? greetingLine(occ, first) : "";

  return (
    <>
      {(fall.length > 0 || rise.length > 0) && (
        <div className="occ-layer" aria-hidden="true">
          {fall.length > 0 && Array.from({ length: count }, (_, i) => (
            <span
              key={`f${i}`}
              className="occ-item"
              style={{ left: `${SPOTS[i % SPOTS.length]}%`, fontSize: `${20 + (i % 4) * 6}px`, animationDuration: `${9 + (i % 5) * 2}s`, animationDelay: `${-(i * 1.7)}s`, ["--rot" as any]: `${i % 2 ? 40 : -40}deg` }}
            >{fall[i % fall.length]}</span>
          ))}
          {rise.map((e, i) => (
            <span
              key={`r${i}`}
              className="occ-item rise"
              style={{ left: `${10 + i * 22}%`, fontSize: `${32 + (i % 2) * 8}px`, animationDuration: `${12 + i * 2}s`, animationDelay: `${-(i * 3)}s` }}
            >{e}</span>
          ))}
        </div>
      )}

      {/* أسبوع الآلام: صورة المسيح بإكليل الشوك نازلة في وش الصفحة من فوق لتحت */}
      {occ.passionImage && <img src="/passion.jpg" alt="" aria-hidden="true" className="occ-passion-img" />}

      {/* سطر التهنئة النازل من فوق الشاشة */}
      {occ.banner === "down" && greet && (
        <div className="occ-banner" aria-hidden="true">
          <div className={`mx-auto max-w-3xl rounded-b-2xl border-2 border-t-0 px-4 py-2 text-center text-sm font-extrabold shadow-xl sm:text-base ${occ.style}`}>
            {occ.emoji} {occ.title} — {greet}
          </div>
        </div>
      )}

      {/* عيد القيامة: التهنئة طالعة في وش الصفحات من تحت لفوق */}
      {occ.banner === "up" && greet && (
        <div className="occ-rise-text" aria-hidden="true">
          <div className={`mx-auto inline-block max-w-[90vw] rounded-3xl border-2 px-5 py-3 text-lg font-extrabold shadow-2xl ${occ.style}`}>
            ✝️ المسيح قام.. بالحقيقة قام 🕊️
            <div className="mt-1 text-sm">{greet}</div>
          </div>
        </div>
      )}
    </>
  );
}

/** المربع المستقل اللي تحت مربع الترحيب */
export function OccasionCard({ fullName, className = "" }: { fullName?: string | null; className?: string }) {
  const occ = useOccasion();
  if (!occ || !occ.card) return null;
  const first = firstName(fullName, "بطلنا");
  return (
    <section className={`pop float-in overflow-hidden rounded-2xl border-2 px-4 py-3 shadow-lg ${occ.style} ${className}`} dir="rtl">
      <h2 className="flex items-center gap-2 text-lg font-extrabold leading-tight sm:text-xl">
        <span className="text-2xl">{occ.emoji}</span> {occ.title}
      </h2>
      {occ.lines && (
        <ul className="mt-2 space-y-1.5 text-sm font-bold leading-6">
          {occ.lines.map((l) => <li key={l}>{l}</li>)}
        </ul>
      )}
      {occ.verse && (
        <p className="mt-2 text-sm font-extrabold leading-7 sm:text-base">
          «{occ.verse.text}» <span className="whitespace-nowrap rounded-md bg-black/20 px-1.5 py-0.5 text-[11px]">({occ.verse.ref})</span>
        </p>
      )}
      {occ.greet && (
        <p className="mt-2 rounded-xl bg-black/20 px-3 py-2 text-sm font-extrabold leading-6 sm:text-base">{greetingLine(occ, first)}</p>
      )}
    </section>
  );
}