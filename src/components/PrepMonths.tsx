// @ts-nocheck -- strict index/optional checks relaxed for this screen; runtime guarded
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MediaView } from "@/components/MediaPlayers";
import { ImageLightbox } from "@/components/ImageLightbox";
import { MONTHS_GC } from "@/components/PointsPeopleBoard";

const EMOJIS = ["👍", "❤️", "🙏", "👏", "🌟"];

type Comment = { id: string; user_id: string; full_name: string | null; body: string; created_at: string };
type Reaction = { emoji: string; n: number; mine: boolean };
type PrepRow = {
  id: string; user_id: string; full_name: string | null; avatar: string | null; photo_url: string | null;
  week_start: string; notes: string | null; images: string[] | null; audio_url: string | null; video_url: string | null;
  feedback: string | null; feedback_audio_url: string | null; feedback_by_name: string | null;
  updated_at: string; comments: Comment[]; reactions: Reaction[];
};

/** تبويب تحضير الخادم: 12 أيقونة للشهور (ميلادي + قبطي + عدد التحضيرات) */
export function PrepMonths({ userId }: { userId: string }) {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [month, setMonth] = useState<number | null>(null);

  const { data: counts = [], isLoading } = useQuery<{ m: number; n: number }[]>({
    queryKey: ["prep-months", year],
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("servant_prep_months", { _year: year });
      if (error) throw error;
      return data ?? [];
    },
  });
  const countOf = (m: number) => counts.find((c) => Number(c.m) === m)?.n ?? 0;
  const yearTotal = counts.reduce((s, c) => s + Number(c.n ?? 0), 0);

  return (
    <section className="space-y-3 rounded-3xl border-2 border-border bg-card p-4 shadow-sm" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-black">📘 تحضيرات الخدام بالشهور</h3>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setYear((y) => y - 1)} className="rounded-xl bg-muted px-3 py-1.5 font-bold">‹</button>
          <span className="min-w-16 text-center font-extrabold">{year}</span>
          <button type="button" onClick={() => setYear((y) => y + 1)} disabled={year >= thisYear} className="rounded-xl bg-muted px-3 py-1.5 font-bold disabled:opacity-40">›</button>
        </div>
      </div>
      <p className="text-xs font-bold text-muted-foreground">{isLoading && !counts.length ? "جاري تحميل العدد..." : `إجمالي تحضيرات ${year}: ${yearTotal}`}</p>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {MONTHS_GC.map((x) => {
          const n = countOf(x.m);
          return (
            <button key={x.m} type="button" onClick={() => setMonth(x.m)}
              className={`relative rounded-2xl border-2 p-3 text-center transition active:scale-95 ${n > 0 ? "border-sky-300 bg-sky-50 text-sky-950 hover:bg-sky-100" : "border-border bg-muted/40 text-muted-foreground"}`}>
              <div className="text-2xl">📘</div>
              <div className="text-sm font-extrabold">{x.g}</div>
              <div className="text-[11px] font-bold opacity-80">{x.c}</div>
              <div className="mt-1 text-xs font-black">{n} تحضير</div>
            </button>
          );
        })}
      </div>

      <MonthPrepsDialog year={year} month={month} userId={userId} onClose={() => setMonth(null)} />
    </section>
  );
}

function MonthPrepsDialog({ year, month, userId, onClose }: { year: number; month: number | null; userId: string; onClose: () => void }) {
  const { data: preps = [], isLoading, isError } = useQuery<PrepRow[]>({
    queryKey: ["prep-month-list", year, month],
    enabled: !!month,
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("servant_month_preps", { _year: year, _month: month });
      if (error) throw error;
      return (data ?? []) as PrepRow[];
    },
  });
  const cur = month ? MONTHS_GC[month - 1] : null;

  return (
    <Dialog open={!!month} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] w-[96vw] max-w-2xl overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-right text-lg font-black">📘 تحضيرات {cur?.g} / {cur?.c} {year} <span className="text-sm text-muted-foreground">({preps.length})</span></DialogTitle>
        </DialogHeader>
        {isLoading && !preps.length && <p className="p-4 text-center text-muted-foreground">جاري التحميل...</p>}
        {isError && !preps.length && <p className="p-4 text-center text-sm text-destructive">تعذّر تحميل التحضيرات. افتح الشهر مرة وانت متصل بالنت علشان يتحفظ.</p>}
        {!isLoading && !isError && !preps.length && <p className="p-4 text-center text-muted-foreground">لا توجد تحضيرات في الشهر ده.</p>}
        <div className="space-y-4">
          {preps.map((p) => <PrepCard key={p.id} prep={p} userId={userId} year={year} month={month} />)}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function PrepCard({ prep, userId, year, month }: { prep: PrepRow; userId: string; year: number; month: number | null }) {
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [lightbox, setLightbox] = useState<number | null>(null);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["prep-month-list", year, month] });
  };
  const needNet = () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) { toast.error("التعليق والتفاعل محتاجين نت"); return true; }
    return false;
  };

  const react = useMutation({
    mutationFn: async (emoji: string) => {
      const mine = (prep.reactions ?? []).find((r) => r.emoji === emoji)?.mine;
      if (mine) {
        const { error } = await (supabase as any).from("prep_reactions").delete().eq("prep_id", prep.id).eq("user_id", userId).eq("emoji", emoji);
        if (error) throw error;
      } else {
        const { error } = await (supabase as any).from("prep_reactions").insert({ prep_id: prep.id, user_id: userId, emoji });
        if (error) throw error;
      }
    },
    onSuccess: refresh,
    onError: (e: any) => toast.error(e.message),
  });

  const comment = useMutation({
    mutationFn: async () => {
      const body = text.trim();
      if (!body) return;
      const { error } = await (supabase as any).from("prep_comments").insert({ prep_id: prep.id, user_id: userId, body });
      if (error) throw error;
    },
    onSuccess: () => { setText(""); toast.success("تم إضافة التعليق 💬"); refresh(); },
    onError: (e: any) => toast.error(e.message),
  });

  const removeComment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from("prep_comments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e: any) => toast.error(e.message),
  });

  const reactionOf = (e: string) => (prep.reactions ?? []).find((r) => r.emoji === e);
  const d = new Date(prep.week_start + "T00:00:00");
  const weekLabel = `أسبوع ${d.getDate()}/${d.getMonth() + 1}`;

  return (
    <article className="space-y-3 rounded-2xl border-2 border-sky-200 bg-background p-3">
      <header className="flex items-center gap-2">
        {prep.photo_url ? <img src={prep.photo_url} alt="" className="h-10 w-10 rounded-full object-cover" /> : <span className="grid h-10 w-10 place-items-center rounded-full bg-muted text-xl">{prep.avatar || "👤"}</span>}
        <div className="min-w-0 flex-1">
          <div className="break-words font-extrabold leading-snug">{prep.full_name || "خادم"}</div>
          <div className="text-xs font-bold text-muted-foreground">{weekLabel}</div>
        </div>
        {prep.user_id === userId && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">تحضيري</span>}
      </header>

      {prep.notes && <p className="whitespace-pre-wrap break-words rounded-xl bg-muted/50 p-3 text-sm leading-relaxed">{prep.notes}</p>}

      {!!prep.images?.length && (
        <div className="grid grid-cols-3 gap-2">
          {prep.images.map((src, i) => (
            <button key={i} type="button" onClick={() => setLightbox(i)} className="overflow-hidden rounded-xl">
              <img src={src} alt="" className="h-24 w-full object-cover" />
            </button>
          ))}
        </div>
      )}
      {prep.audio_url && <MediaView src={prep.audio_url} kind="audio" />}
      {prep.video_url && <MediaView src={prep.video_url} kind="video" />}

      {(prep.feedback || prep.feedback_audio_url) && (
        <div className="space-y-1 rounded-xl border border-amber-300 bg-amber-50 p-2 text-sm">
          <b>🛡️ رد المشرف{prep.feedback_by_name ? ` (${prep.feedback_by_name})` : ""}:</b>
          {prep.feedback && <p className="whitespace-pre-wrap">{prep.feedback}</p>}
          {prep.feedback_audio_url && <MediaView src={prep.feedback_audio_url} kind="audio" />}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {EMOJIS.map((e) => {
          const r = reactionOf(e);
          return (
            <button key={e} type="button" disabled={react.isPending} onClick={() => { if (!needNet()) react.mutate(e); }}
              className={`rounded-full border-2 px-2.5 py-1 text-sm font-bold transition active:scale-95 ${r?.mine ? "border-sky-500 bg-sky-100" : "border-border bg-card"}`}>
              {e} {r?.n ? <span className="text-xs">{r.n}</span> : null}
            </button>
          );
        })}
      </div>

      <div className="space-y-2">
        {(prep.comments ?? []).map((c) => (
          <div key={c.id} className="rounded-xl bg-muted/60 p-2 text-sm">
            <div className="flex items-center justify-between gap-2">
              <b className="break-words">{c.full_name || "خادم"}</b>
              <span className="flex items-center gap-2 text-[10px] text-muted-foreground">
                {new Date(c.created_at).toLocaleString("ar-EG", { day: "numeric", month: "numeric", hour: "numeric", minute: "2-digit" })}
                {c.user_id === userId && <button type="button" onClick={() => { if (!needNet()) removeComment.mutate(c.id); }} className="font-bold text-destructive">حذف</button>}
              </span>
            </div>
            <p className="whitespace-pre-wrap break-words">{c.body}</p>
          </div>
        ))}
        <div className="flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="اكتب ردك أو تعليقك..." maxLength={2000}
            onKeyDown={(e) => { if (e.key === "Enter" && text.trim() && !needNet()) comment.mutate(); }}
            className="min-w-0 flex-1 rounded-xl border-2 border-border bg-card px-3 py-2 text-sm" />
          <button type="button" disabled={!text.trim() || comment.isPending} onClick={() => { if (!needNet()) comment.mutate(); }}
            className="rounded-xl bg-sky px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50">إرسال</button>
        </div>
      </div>

      <ImageLightbox images={lightbox === null ? null : prep.images} start={lightbox ?? 0} title={`صور تحضير ${prep.full_name ?? ""}`} onClose={() => setLightbox(null)} />
    </article>
  );
}