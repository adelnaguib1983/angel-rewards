// @ts-nocheck
// ملف جديد: تبويبا «المراحل الدراسية» و«أسئلة عجلة الحظ» في صفحة المشرف
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { loadAcademicStages } from "@/lib/app";
import { SECTORS } from "@/components/LuckyWheel";
import { generateWheelQuestions } from "@/lib/wheel-ai.functions";

const card = "rounded-3xl border-2 border-border bg-card p-4";
const field = "w-full rounded-xl border-2 border-border bg-background px-3 py-2";

function useStages() {
  return useQuery({
    queryKey: ["academic-stages"],
    queryFn: async () => {
      const { data, error } = await supabase.from("academic_stages").select("*").order("sort_order").order("created_at");
      if (error) throw error;
      return data ?? [];
    },
  });
}

/* ===================== تبويب المراحل الدراسية ===================== */
export function AcademicStagesManager() {
  const qc = useQueryClient();
  const { data: stages = [], isLoading } = useStages();
  const [name, setName] = useState("");

  const refresh = async () => {
    await loadAcademicStages();
    qc.invalidateQueries();
  };

  const add = async () => {
    const n = name.trim();
    if (!n) return toast.error("اكتب اسم المرحلة");
    const max = stages.reduce((m, s) => Math.max(m, s.sort_order ?? 0), 0);
    const { error } = await supabase.from("academic_stages").insert({ name: n, sort_order: max + 1 });
    if (error) return toast.error(error.message.includes("duplicate") ? "المرحلة موجودة بالفعل" : error.message);
    setName("");
    toast.success("تمت إضافة المرحلة ✅");
    refresh();
  };

  const remove = async (s) => {
    if (!confirm(`حذف مرحلة «${s.name}»؟`)) return;
    const { error } = await supabase.from("academic_stages").delete().eq("id", s.id);
    if (error) return toast.error(error.message);
    toast.success("تم حذف المرحلة");
    refresh();
  };

  const move = async (i, dir) => {
    const a = stages[i];
    const b = stages[i + dir];
    if (!a || !b) return;
    const r1 = await supabase.from("academic_stages").update({ sort_order: b.sort_order }).eq("id", a.id);
    const r2 = await supabase.from("academic_stages").update({ sort_order: a.sort_order }).eq("id", b.id);
    if (r1.error || r2.error) return toast.error((r1.error || r2.error).message);
    refresh();
  };

  return (
    <section className={card}>
      <h2 className="mb-1 text-xl font-extrabold">🎓 المراحل الدراسية</h2>
      <p className="mb-3 text-xs text-muted-foreground">
        رتّب المراحل من الأصغر للأكبر. عند الضغط على زر ترحيل المراحل: كل مرحلة تنتقل للمرحلة التي بعدها، وآخر مرحلة تتخرج. أي مرحلة جديدة تضيفها تدخل في الترحيل تلقائيًا.
      </p>

      <div className="mb-4 flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: أولى ثانوي" className={field} />
        <button onClick={add} className="pop shrink-0 rounded-2xl bg-primary px-4 font-extrabold text-primary-foreground">➕ إضافة</button>
      </div>

      {isLoading && <p className="text-muted-foreground">جاري التحميل...</p>}
      <ol className="space-y-2">
        {stages.map((s, i) => (
          <li key={s.id} className="flex items-center gap-2 rounded-2xl bg-muted p-3">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-sm font-extrabold text-primary-foreground">{i + 1}</span>
            <span className="flex-1 font-extrabold">{s.name}</span>
            {i === stages.length - 1 && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-foreground">تتخرج عند الترحيل</span>}
            <button disabled={i === 0} onClick={() => move(i, -1)} className="rounded-lg bg-background px-2 py-1 disabled:opacity-30" title="لأعلى">⬆️</button>
            <button disabled={i === stages.length - 1} onClick={() => move(i, 1)} className="rounded-lg bg-background px-2 py-1 disabled:opacity-30" title="لأسفل">⬇️</button>
            <button onClick={() => remove(s)} className="rounded-lg bg-destructive px-2 py-1 text-destructive-foreground" title="حذف">🗑️</button>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ===================== تبويب أسئلة عجلة الحظ ===================== */
export function WheelQuestionsManager() {
  const qc = useQueryClient();
  const { data: stages = [] } = useStages();
  const gen = useServerFn(generateWheelQuestions as any);
  const [filter, setFilter] = useState("all");
  const [panel, setPanel] = useState<null | "manual" | "ai">(null);
  const [m, setM] = useState({ stage: "", sector: "bible", question: "", options: ["", "", "", ""], correct: 0 });
  const [ai, setAi] = useState({ stage: "", sector: "mix", topic: "", count: 20 });
  const [progress, setProgress] = useState<null | { done: number; total: number }>(null);

  const { data: questions = [] } = useQuery({
    queryKey: ["wheel-questions"],
    queryFn: async () => {
      const { data, error } = await supabase.from("wheel_questions").select("*").order("created_at", { ascending: false }).limit(3000);
      if (error) throw error;
      return data ?? [];
    },
  });
  const shown = filter === "all" ? questions : questions.filter((q) => q.stage === filter);
  const sectorLabel = (id) => SECTORS.find((s) => s.id === id)?.label ?? id;
  const countFor = (st) => questions.filter((q) => q.stage === st).length;

  const saveManual = async () => {
    if (!m.stage) return toast.error("اختر المرحلة");
    if (!m.question.trim()) return toast.error("اكتب السؤال");
    const opts = m.options.map((o) => o.trim()).filter(Boolean);
    if (opts.length < 2) return toast.error("اكتب اختيارين على الأقل");
    const correct = opts.indexOf((m.options[m.correct] || "").trim());
    if (correct < 0) return toast.error("حدد الإجابة الصحيحة");
    const { error } = await supabase.from("wheel_questions").insert({ stage: m.stage, sector: m.sector, question: m.question.trim(), options: opts, correct, source: "manual" });
    if (error) return toast.error(error.message);
    toast.success("تمت إضافة السؤال ✅");
    setM({ ...m, question: "", options: ["", "", "", ""], correct: 0 });
    qc.invalidateQueries({ queryKey: ["wheel-questions"] });
  };

  const runAi = async () => {
    if (!ai.stage) return toast.error("اختر المرحلة");
    const total = Math.max(1, Math.min(200, Number(ai.count) || 0));
    let done = 0;
    setProgress({ done, total });
    try {
      while (done < total) {
        const n = Math.min(25, total - done);
        const batch = await gen({ data: { stage: ai.stage, sector: ai.sector, topic: ai.topic.trim() || undefined, count: n } } as any);
        if (!batch?.length) throw new Error("لم يتم توليد أسئلة، حاول مرة أخرى");
        const rows = batch.map((q) => ({ stage: ai.stage, sector: q.sector, question: q.question, options: q.options, correct: q.correct, source: "gemini" }));
        const { error } = await supabase.from("wheel_questions").insert(rows);
        if (error) throw error;
        done += rows.length;
        setProgress({ done: Math.min(done, total), total });
      }
      toast.success(`تم توليد وحفظ ${done} سؤال 🎉`);
    } catch (e) {
      toast.error(e?.message || "تعذر التوليد");
    } finally {
      setProgress(null);
      qc.invalidateQueries({ queryKey: ["wheel-questions"] });
    }
  };

  const del = async (id) => {
    if (!confirm("حذف هذا السؤال؟")) return;
    const { error } = await supabase.from("wheel_questions").delete().eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["wheel-questions"] });
  };

  const StageSelect = ({ value, onChange }) => (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={field}>
      <option value="">— اختر المرحلة —</option>
      {stages.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
    </select>
  );

  return (
    <section className={card}>
      <h2 className="mb-1 text-xl font-extrabold">🎡 أسئلة عجلة الحظ</h2>
      <p className="mb-3 text-xs text-muted-foreground">
        كل سؤال مربوط بمرحلة دراسية، والمخدوم يرى أسئلة مرحلته فقط. عند ترحيل المراحل ينتقل المخدوم تلقائيًا لأسئلة المرحلة الأعلى.
      </p>

      <div className="mb-3 flex flex-wrap gap-2">
        <button onClick={() => setPanel(panel === "manual" ? null : "manual")} className="pop rounded-2xl bg-sky px-4 py-2 font-extrabold text-primary-foreground">✍️ إضافة سؤال يدويًا</button>
        <button onClick={() => setPanel(panel === "ai" ? null : "ai")} className="pop rounded-2xl bg-purple-600 px-4 py-2 font-extrabold text-white">🤖 توليد تلقائي من Gemini</button>
      </div>

      {panel === "manual" && (
        <div className="mb-4 space-y-2 rounded-2xl border-2 border-sky/40 p-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <StageSelect value={m.stage} onChange={(v) => setM({ ...m, stage: v })} />
            <select value={m.sector} onChange={(e) => setM({ ...m, sector: e.target.value })} className={field}>
              {SECTORS.map((s) => <option key={s.id} value={s.id}>{s.icon} {s.label}</option>)}
            </select>
          </div>
          <textarea value={m.question} onChange={(e) => setM({ ...m, question: e.target.value })} placeholder="نص السؤال" rows={2} className={field} />
          {m.options.map((o, i) => (
            <label key={i} className="flex items-center gap-2">
              <input type="radio" name="wq-correct" checked={m.correct === i} onChange={() => setM({ ...m, correct: i })} />
              <input value={o} onChange={(e) => setM({ ...m, options: m.options.map((x, j) => (j === i ? e.target.value : x)) })} placeholder={`الاختيار ${i + 1}${i > 1 ? " (اختياري)" : ""}`} className={field} />
            </label>
          ))}
          <p className="text-[11px] text-muted-foreground">اختر الدائرة بجانب الإجابة الصحيحة.</p>
          <button onClick={saveManual} className="pop w-full rounded-2xl bg-primary py-2.5 font-extrabold text-primary-foreground">حفظ السؤال</button>
        </div>
      )}

      {panel === "ai" && (
        <div className="mb-4 space-y-2 rounded-2xl border-2 border-purple-400/50 p-3">
          <div className="grid gap-2 sm:grid-cols-3">
            <StageSelect value={ai.stage} onChange={(v) => setAi({ ...ai, stage: v })} />
            <select value={ai.sector} onChange={(e) => setAi({ ...ai, sector: e.target.value })} className={field}>
              <option value="mix">🎯 كل الأقسام (منوع)</option>
              {SECTORS.map((s) => <option key={s.id} value={s.id}>{s.icon} {s.label}</option>)}
            </select>
            <label className="text-xs font-bold">عدد الأسئلة (1 - 200)
              <input type="number" min={1} max={200} value={ai.count} onChange={(e) => setAi({ ...ai, count: Math.max(1, Math.min(200, +e.target.value || 1)) })} className={field} />
            </label>
          </div>
          <textarea value={ai.topic} onChange={(e) => setAi({ ...ai, topic: e.target.value })} placeholder="موضوع محدد (اختياري) — مثال: معجزات السيد المسيح" rows={2} className={field} />
          {progress ? (
            <div className="rounded-2xl bg-muted p-3 text-center font-extrabold">
              جاري التوليد... {progress.done} / {progress.total}
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-background">
                <div className="h-full bg-purple-600 transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
              </div>
            </div>
          ) : (
            <button onClick={runAi} className="pop w-full rounded-2xl bg-purple-600 py-2.5 font-extrabold text-white">🤖 ولّد {ai.count} سؤال</button>
          )}
        </div>
      )}

      <div className="mb-2 flex flex-wrap gap-2">
        <button onClick={() => setFilter("all")} className={`rounded-xl px-3 py-1.5 text-sm font-bold ${filter === "all" ? "bg-secondary text-secondary-foreground" : "bg-muted"}`}>الكل ({questions.length})</button>
        {stages.map((s) => (
          <button key={s.id} onClick={() => setFilter(s.name)} className={`rounded-xl px-3 py-1.5 text-sm font-bold ${filter === s.name ? "bg-secondary text-secondary-foreground" : "bg-muted"}`}>{s.name} ({countFor(s.name)})</button>
        ))}
      </div>

      {!shown.length && <p className="text-muted-foreground">لا توجد أسئلة بعد. العجلة تستخدم الأسئلة الافتراضية لحين إضافة أسئلة.</p>}
      <div className="max-h-[55vh] space-y-2 overflow-y-auto">
        {shown.map((q) => (
          <div key={q.id} className="rounded-2xl bg-muted p-3 text-sm">
            <div className="mb-1 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
              <span className="rounded-full bg-background px-2 py-0.5">{q.stage}</span>
              <span className="rounded-full bg-background px-2 py-0.5">{sectorLabel(q.sector)}</span>
              <span className="rounded-full bg-background px-2 py-0.5">{q.source === "gemini" ? "🤖 Gemini" : "✍️ يدوي"}</span>
              <button onClick={() => del(q.id)} className="mr-auto text-destructive">🗑️ حذف</button>
            </div>
            <div className="font-extrabold">{q.question}</div>
            <ol className="mt-1 list-inside list-decimal">
              {q.options.map((o, i) => <li key={i} className={i === q.correct ? "font-extrabold text-emerald-600" : ""}>{o}{i === q.correct ? " ✓" : ""}</li>)}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}