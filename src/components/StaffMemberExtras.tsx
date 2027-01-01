// @ts-nocheck -- strict index/optional checks relaxed for this screen; runtime guarded
import { useEffect, useRef, useState } from "react";
import { MediaView } from "@/components/MediaPlayers";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { uploadServantMedia } from "@/lib/media";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { buildWhatsAppUrl, WHATSAPP_TEMPLATES } from "@/lib/whatsapp";

import { MONTHS, cairoDate, fileToDataUrl } from "@/lib/app";
import { ImageLightbox } from "@/components/ImageLightbox";
import { AttachmentsPicker, SuggestionComments } from "@/components/ServantSuggestionsTab";
const card = "pop float-in rounded-3xl border-2 border-border bg-card p-5";
const METHOD = { call: "📞 مكالمة", visit: "🏠 زيارة", message: "💬 رسالة" };
const fmt = (d) => new Date(d).toLocaleString("ar-EG", { timeZone: "Africa/Cairo", dateStyle: "medium", timeStyle: "short" });

/* ---------- Visitation history for one member ---------- */
export function VisitHistoryDialog({ member, onClose }: { member: { id: string; name: string } | null; onClose: () => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ["visit-history", member?.id],
    enabled: !!member,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("member_visit_history", { _member: member.id });
      if (error) throw error;
      return data;
    },
  });
  return (
    <Dialog open={!!member} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>📜 سجل الافتقادات التراكمي: {member?.name}</DialogTitle></DialogHeader>
        {!isLoading && <div className="mx-auto rounded-full bg-sky px-5 py-2 text-lg font-extrabold text-primary-foreground pop">تم افتقاده ({data?.length ?? 0}) مرة</div>}
        <div className="max-h-[65vh] overflow-y-auto pr-1">
          {isLoading && <p className="text-muted-foreground">جاري التحميل...</p>}
          {!isLoading && !data?.length && <p className="text-muted-foreground">لم يتم افتقاد هذا المخدوم من قبل.</p>}
          <ol className="relative mr-3 border-r-2 border-sky">
            {data?.map((v, i) => (
              <li key={i} className="relative mb-4 pr-5">
                <span className="absolute -right-[9px] top-1 h-4 w-4 rounded-full bg-sky" aria-hidden="true" />
                <div className="text-xs font-bold text-muted-foreground">{fmt(v.created_at)}</div>
                <div className="font-extrabold">{METHOD[v.method] ?? v.method} · بواسطة {v.servant}</div>
                {v.note ? <p className="mt-1 whitespace-pre-wrap rounded-xl bg-muted p-2 text-sm">{v.note}</p> : <p className="text-xs text-muted-foreground">بدون ملاحظات</p>}
              </li>
            ))}
          </ol>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Visitation archive (servant: own, admin: all) ---------- */
export function VisitArchive() {
  const [q, setQ] = useState("");
  const [member, setMember] = useState(null);
  const { data } = useQuery({
    queryKey: ["visit-archive"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("visit_archive");
      if (error) throw error;
      return data;
    },
  });
  const rows = (data ?? []).filter((v) => !q || v.member.includes(q) || v.servant.includes(q));
  return (
    <section className={card}>
      <h2 className="mb-3 text-xl font-extrabold">🗂️ أرشيف الافتقاد</h2>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث باسم المخدوم أو الخادم" className="mb-3 w-full rounded-xl border-2 border-border bg-background px-3 py-2" />
      {!rows.length && <p className="text-muted-foreground">لا يوجد افتقاد مسجّل.</p>}
      <div className="max-h-[70vh] space-y-2 overflow-y-auto">
        {rows.map((v) => (
          <div key={v.id} className="rounded-xl bg-muted p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button onClick={() => setMember({ id: v.member_id, name: v.member })} className="font-extrabold text-primary underline-offset-4 hover:underline">{v.member}</button>
              <span className="text-xs text-muted-foreground">{fmt(v.created_at)}</span>
            </div>
            <div className="text-xs">{v.academic_year ?? "—"} · {METHOD[v.method] ?? v.method} · الخادم: {v.servant}</div>
            {v.note && <p className="mt-1 whitespace-pre-wrap">{v.note}</p>}
          </div>
        ))}
      </div>
      <VisitHistoryDialog member={member} onClose={() => setMember(null)} />
    </section>
  );
}

/* ---------- Preparation archive ---------- */
export function PrepArchive({ userId, name }: { userId: string; name?: string }) {
  const [view, setView] = useState<string[] | null>(null);
  const { data } = useQuery({
    queryKey: ["prep-archive", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("servant_preparations").select("*").eq("user_id", userId).order("week_start", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-extrabold">📚 أرشيف التحضيرات{name ? `: ${name}` : ""} <span className="text-sm text-muted-foreground">({data?.length ?? 0})</span></h2>
      {!data?.length && <p className="text-muted-foreground">لا توجد تحضيرات محفوظة.</p>}
      {data?.map((r) => (
        <details key={r.id} className="rounded-2xl border-2 border-border bg-card p-3">
          <summary className="cursor-pointer font-bold">📘 أسبوع {r.week_start} <span className="text-xs font-normal text-muted-foreground">· {fmt(r.updated_at)} · {r.images?.length ?? 0} صورة</span></summary>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-7">{r.notes || "بدون نص"}</p>
          <div className="mt-2 flex flex-wrap gap-2">{r.images?.map((s, i) => <img key={i} src={s} alt="" onClick={() => setView(r.images)} className="h-24 w-24 cursor-zoom-in rounded-xl object-cover" />)}</div>
        </details>
      ))}
      <ImageLightbox images={view} title="صور التحضير" onClose={() => setView(null)} />
    </div>
  );
}

/* ---------- Birthdays ---------- */
export function Birthdays() {
  const now = new Date();
  const [m, setM] = useState(now.getMonth() + 1);
  const { data } = useQuery({
    queryKey: ["birthdays", m],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("birthdays", { _month: m });
      if (error) throw error;
      return data;
    },
  });
  const today = now.getDate();
  const { data: phones } = useQuery({
    queryKey: ["birthdays-phones"],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("id, phone");
      return Object.fromEntries((data || []).map((p) => [p.id, p.phone]));
    },
  });

  return (
    <section className={card}>
      <h2 className="mb-3 text-xl font-extrabold">🎂 أعياد الميلاد</h2>
      <div className="mb-3 flex flex-wrap gap-1">
        {MONTHS.map((n, i) => (
          <button key={n} onClick={() => setM(i + 1)} className={`rounded-xl px-2 py-1 text-xs font-bold ${m === i + 1 ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{n}</button>
        ))}
      </div>
      {!data?.length && <p className="text-muted-foreground">لا توجد أعياد ميلاد في شهر {MONTHS[m - 1]}.</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        {data?.map((b) => {
          const isToday = m === now.getMonth() + 1 && b.day === today;
          const phone = phones?.[b.id];
          return (
            <div key={b.id} className={`flex items-center gap-3 rounded-2xl p-3 ${isToday ? "bg-secondary text-secondary-foreground pop" : "bg-muted"}`}>
              {b.photo_url ? <img src={b.photo_url} alt="" className="h-10 w-10 rounded-full object-cover" /> : <span className="text-3xl">{b.avatar}</span>}
              <div className="flex-1"><b>{b.full_name}</b><div className="text-xs opacity-80">{b.academic_year ?? ""}</div></div>
              {isToday && phone && (
                <a
                  href={buildWhatsAppUrl(phone, WHATSAPP_TEMPLATES.birthday(b.full_name)) || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                  title="إرسال تهنئة عبر واتساب"
                >
                  💬 تهنئة
                </a>
              )}
              <span className="rounded-full bg-card px-3 py-1 text-sm font-extrabold text-foreground">{isToday ? "🎉 اليوم" : `${b.day} ${MONTHS[m - 1]}`}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function BirthdaysButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-2xl border-2 border-border bg-card px-4 py-2 font-bold hover:bg-muted">🎂 أعياد الميلاد</button>
      <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-2xl"><div className="max-h-[75vh] overflow-y-auto"><Birthdays /></div></DialogContent></Dialog>
    </>
  );
}

function useRecorder() {
  const [recording, setRecording] = useState(false);
  const [mr, setMr] = useState<MediaRecorder | null>(null);
  const start = async (onDone: (file: File) => void) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
        onDone(new File([blob], `voice-${Date.now()}.webm`, { type: blob.type }));
      };
      rec.start();
      setMr(rec);
      setRecording(true);
    } catch {
      toast.error("تعذر الوصول إلى الميكروفون");
    }
  };
  const stop = (cb?: (f: File) => void) => {
    mr?.stop();
    setRecording(false);
    setMr(null);
  };
  return { recording, start, stop };
}

/* ---------- Suggestions ---------- */
export function SuggestionForm() {
  const qc = useQueryClient();
  const [body, setBody] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [myId, setMyId] = useState<string>("");
  const [gallery, setGallery] = useState<string[] | null>(null);

  const [busy, setBusy] = useState(false);
  const { data: mine } = useQuery({
    queryKey: ["my-suggestions"],
    staleTime: 0,
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];
      setMyId(user.id);
            // المخدوم يشوف: اقتراحاته هو + اللي الخدام نشروه للجميع + اللي متوجه له بالاسم فقط
      return (await supabase.from("suggestions").select("*")
        .or(`and(user_id.eq.${user.id},origin.eq.member),target_user_id.eq.${user.id},and(target_type.eq.all,origin.eq.servant)`)
        .order("created_at", { ascending: false }).limit(30)).data ?? [];
    },
  });

  const send = async () => {
    if (!body.trim() && !images.length && !audioFile && !videoFile) {
      return toast.error("اكتب اقتراحك أو أرفق صورة / فويس / فيديو");
    }
    setBusy(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("يجب تسجيل الدخول");

      let audio_url: string | null = null;
      let video_url: string | null = null;
      if (audioFile) audio_url = await uploadServantMedia(audioFile, user.id);
      if (videoFile) video_url = await uploadServantMedia(videoFile, user.id);

      const { error } = await supabase.from("suggestions").insert({
        body: body.trim() || "💡 اقتراح بمرفقات",
        images,
        audio_url,
        video_url,
        user_id: user.id,
        origin: "member",
        target_type: "all_servants",
      });

      if (error) throw error;
      toast.success("تم إرسال اقتراحك بنجاح 💡");
      setBody("");
      setImages([]);
      setAudioFile(null);
      setVideoFile(null);
      qc.invalidateQueries({ queryKey: ["my-suggestions"] });
      qc.invalidateQueries({ queryKey: ["servant-suggestions-feed"] });
    } catch (err: any) {
      toast.error(err.message || "فشل إرسال الاقتراح");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={card}>
      <h2 className="mb-3 text-xl font-extrabold">💡 اقتراحات</h2>
      <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="اكتب اقتراحك لتطوير الخدمة أو الأنشطة..." className="min-h-28" />
      <div className="mt-2">
        <AttachmentsPicker images={images} setImages={setImages} audioFile={audioFile} setAudioFile={setAudioFile} videoFile={videoFile} setVideoFile={setVideoFile} />
      </div>
      <button disabled={busy} onClick={send} className="pop mt-3 w-full rounded-2xl bg-primary py-3 font-extrabold text-primary-foreground disabled:opacity-60">{busy ? "جاري الإرسال..." : "إرسال الاقتراح"}</button>
      {!!mine?.length && (
        <div className="mt-4 space-y-2">
                 <h3 className="font-bold">اقتراحاتي والاقتراحات الموجهة ليا</h3>
          {mine.map((s) => (
            <div key={s.id} className="space-y-2 rounded-xl bg-muted p-2 text-sm">
              {s.user_id !== myId && <div className="text-[11px] font-bold text-primary">📣 من الخدام</div>}
              <p className="whitespace-pre-wrap">{s.body}</p>
              {!!s.images?.length && (
                <div className="flex flex-wrap gap-2">
                  {s.images.map((src, i) => <img key={i} src={src} alt="" onClick={() => setGallery(s.images)} className="h-16 w-16 cursor-zoom-in rounded-lg object-cover" />)}
                </div>
              )}
              {s.audio_url && <MediaView src={s.audio_url} kind="audio" />}
              {s.video_url && <MediaView src={s.video_url} kind="video" />}
              {s.reply && <div className="rounded-lg bg-accent/40 p-2"><b>رد الخدام:</b> {s.reply}</div>}
              <div className="text-[10px] text-muted-foreground">{fmt(s.created_at)}</div>
              {myId && <SuggestionComments suggestionId={s.id} userId={myId} />}
            </div>
          ))}
        </div>
      )}
      <ImageLightbox images={gallery} title="صور الاقتراح" onClose={() => setGallery(null)} />
    </section>
  );
}

export function SuggestionDetail({ id, onClose }: { id: string | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);
  const [gallery, setGallery] = useState<string[] | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [myId, setMyId] = useState("");
  useEffect(() => {
    supabase.auth.getUser().then(({ data: u }) => setMyId(u.user?.id ?? ""));
  }, []);
  const { data } = useQuery({
    queryKey: ["suggestion", id],
    enabled: !!id,
    queryFn: async () => (await supabase.from("suggestions").select("*").eq("id", id).maybeSingle()).data,
  });

  const handleSendReply = async () => {
    if (!replyText.trim()) return toast.error("اكتب ردك أولاً");
    setReplying(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase
        .from("suggestions")
        .update({ reply: replyText.trim(), reply_by: user?.id })
        .eq("id", id);
      if (error) throw error;

      // إرسال إشعار لصاحب الاقتراح
      if (data?.user_id) {
        await supabase.from("member_notifications").insert({
          user_id: data.user_id,
          kind: "suggestion",
          message: `💡 تم الرد على اقتراحك: "${replyText.slice(0, 40)}..."`,
          ref_id: id,
        });
      }

      toast.success("تم إرسال الرد لصاحب الاقتراح بنجاح ✅");
      setReplyText("");
      qc.invalidateQueries({ queryKey: ["suggestion", id] });
      qc.invalidateQueries({ queryKey: ["admin-all-suggestions"] });
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setReplying(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("هل أنت متأكد من حذف هذا الاقتراح نهائيًا؟")) return;
    setDeleting(true);
    const { error } = await supabase.from("suggestions").delete().eq("id", id);
    setDeleting(false);

    if (error) {
      toast.error("فشل حذف الاقتراح: " + error.message);
    } else {
      toast.success("تم حذف الاقتراح بنجاح ✅");
      qc.invalidateQueries({ queryKey: ["suggestion", id] });
      qc.invalidateQueries({ queryKey: ["admin-notifications"] });
      qc.invalidateQueries({ queryKey: ["servant-suggestions-feed"] });
      onClose();
    }
  };

  return (
    <Dialog open={!!id} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>💡 تفاصيل الاقتراح</DialogTitle>
        </DialogHeader>
        <div className="max-h-[65vh] space-y-3 overflow-y-auto">
          {!data ? (
            <p className="text-muted-foreground">جاري التحميل...</p>
          ) : (
            <>
              <div className="text-xs text-muted-foreground">{fmt(data.created_at)}</div>
              <p className="whitespace-pre-wrap leading-7">{data.body}</p>
              {data.images?.map((s, i) => (
                <img
                  key={i}
                  src={s}
                  alt=""
                  onClick={() => setGallery(data.images)}
                  className="w-full cursor-zoom-in rounded-xl"
                />
              ))}
              {(data.audio_url || data.video_url) && (
                <div className="mt-3 space-y-2">
                  {data.audio_url && <MediaView src={data.audio_url} kind="audio" />}
                  {data.video_url && <MediaView src={data.video_url} kind="video" />}
                </div>
              )}

            {myId && <SuggestionComments suggestionId={data.id} userId={myId} canModerate defaultOpen />}
              {/* زر الحذف */}
              <div className="pt-3 border-t border-border">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="w-full rounded-2xl bg-destructive py-2.5 text-sm font-extrabold text-destructive-foreground transition hover:opacity-90 disabled:opacity-50"
                >
                  {deleting ? "جاري الحذف..." : "🗑️ حذف هذا الاقتراح"}
                </button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
      <ImageLightbox images={gallery} title="صور الاقتراح" onClose={() => setGallery(null)} />
    </Dialog>
  );
}

export function PrepDetail({ id, onClose }: { id: string | null; onClose: () => void }) {
  const qc = useQueryClient();
  const rec = useRecorder();
  const [currentId, setCurrentId] = useState(id);
  const [gallery, setGallery] = useState<string[] | null>(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setCurrentId(id);
  }, [id]);

  const { data: allPreps } = useQuery({
    queryKey: ["all-preps-nav"],
    enabled: !!currentId,
    queryFn: async () =>
      (
        await supabase
          .from("servant_preparations")
          .select("id,user_id,week_start,notes,images,audio_url,video_url,feedback,feedback_audio_url,profiles:user_id(full_name)")
          .order("created_at", { ascending: false })
      ).data ?? [],
  });

  const list = allPreps ?? [];
  const idx = list.findIndex((p) => p.id === currentId);
  const data = idx !== -1 ? list[idx] : null;

  const handleSendFeedback = async () => {
    if (!feedbackText.trim() && !audioFile) return toast.error("اكتب رداً أو سجل فويس");
    setSending(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      let audio_url = data?.feedback_audio_url ?? null;
      if (audioFile) {
        audio_url = await uploadServantMedia(audioFile, user.id);
      }

      const { error } = await supabase
        .from("servant_preparations")
        .update({
          feedback: feedbackText.trim(),
          feedback_audio_url: audio_url,
          feedback_by: user?.id,
        })
        .eq("id", currentId);

      if (error) throw error;

      // إرسال إشعار للخادم بأن المشرف تفاعل مع تحضيره
      if (data?.user_id) {
        await supabase.from("member_notifications").insert({
          user_id: data.user_id,
          kind: "prep",
          message: `💬 المشرف علّق على تحضيرك لأسبوع ${data.week_start}`,
          ref_id: currentId,
        });
      }

      toast.success("تم إرسال ردك للخادم بنجاح ✅");
      setFeedbackText("");
      setAudioFile(null);
      qc.invalidateQueries({ queryKey: ["all-preps-nav"] });
    } catch (err: any) {
      toast.error(err.message || "حدث خطأ أثناء إرسال الرد");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Dialog open={!!currentId} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <div className="flex items-center justify-between pl-6">
              <DialogTitle>📘 تحضير {data?.profiles?.full_name ?? "الخادم"}</DialogTitle>
              {list.length > 1 && idx !== -1 && (
                <div className="flex items-center gap-2 text-xs">
                  <button disabled={idx <= 0} onClick={() => setCurrentId(list[idx - 1].id)} className="rounded-lg bg-muted px-2 py-1 font-bold disabled:opacity-40">السابق ◀</button>
                  <span className="font-bold">{idx + 1} من {list.length}</span>
                  <button disabled={idx >= list.length - 1} onClick={() => setCurrentId(list[idx + 1].id)} className="rounded-lg bg-muted px-2 py-1 font-bold disabled:opacity-40">▶ التالي</button>
                </div>
              )}
                        
            </div>
          </DialogHeader>

          <div className="max-h-[70vh] overflow-y-auto space-y-4 p-1">
            <div className="text-sm font-bold text-muted-foreground">📅 تحضير أسبوع: {data?.week_start}</div>

            {/* نص التحضير الكامل */}
            <div className="rounded-2xl bg-muted/40 p-4 border border-border">
              <h4 className="font-bold text-xs text-muted-foreground mb-1">الملاحظات والشرح:</h4>
              <p className="whitespace-pre-wrap leading-7 font-medium text-foreground">{data?.notes || "لا توجد ملاحظات مكتوبة"}</p>
            </div>

            {/* الصور المرفقة إن وُجدت */}
            {!!data?.images?.length && (
              <div className="space-y-2">
                <h4 className="font-bold text-xs text-muted-foreground">الصور المرفقة ({data.images.length}):</h4>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {data.images.map((s, i) => (
                    <img key={i} src={s} alt="" onClick={() => setGallery(data.images)} className="h-28 w-full cursor-zoom-in rounded-xl object-cover border" />
                  ))}
                </div>
              </div>
            )}

            {/* الصوت والفيديو المرفقان من الخادم */}
            {(data?.audio_url || data?.video_url) && (
              <div className="space-y-2">
                <h4 className="font-bold text-xs text-muted-foreground">التسجيلات المرفقة من الخادم:</h4>
                {data.audio_url && <MediaView src={data.audio_url} kind="audio" />}
                {data.video_url && <MediaView src={data.video_url} kind="video" />}
              </div>
            )}

            {/* الردود السابقة إن وُجدت */}
            {data?.feedback && (
              <div className="rounded-2xl border-2 border-primary/30 bg-primary/5 p-4 space-y-2">
                <div className="font-extrabold text-primary text-sm">💬 رد المشرف السابق:</div>
                <p className="text-sm whitespace-pre-wrap">{data.feedback}</p>
                {data.feedback_audio_url && <MediaView src={data.feedback_audio_url} kind="audio" />}
              </div>
            )}

            {/* نموذج تفاعل ورد المشرف الجديد */}
            <div className="rounded-2xl border-2 border-border bg-card p-4 space-y-3">
              <h4 className="font-extrabold text-sm flex items-center gap-2">✍️ الرد على التحضير والتفاعل:</h4>
              <Textarea
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="اكتب ملاحظاتك وتشجيعك للخادم هنا..."
                className="rounded-xl min-h-[80px]"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    rec.recording
                      ? rec.stop()
                      : rec.start((f) => {
                          setAudioFile(f);
                          toast.success("تم تسجيل الفويس");
                        })
                  }
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${rec.recording ? "animate-pulse border-destructive bg-destructive/10 text-destructive" : "border-border hover:bg-muted"}`}
                >
                  {rec.recording ? "⏹ إيقاف التسجيل" : "🎙️ تسجيل رد صوتي (فويس)"}
                </button>
                {audioFile && <span className="text-xs text-emerald-600 font-bold">✓ تم إرفاق فويس</span>}

                <button
                  type="button"
                  disabled={sending}
                  onClick={handleSendFeedback}
                  className="mr-auto rounded-xl bg-primary px-5 py-2 text-sm font-extrabold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                >
                  {sending ? "جاري الإرسال..." : "إرسال الرد للخادم 🚀"}
                </button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <ImageLightbox images={gallery} title="صور التحضير" onClose={() => setGallery(null)} />
    </>
  );
}

/* ---------- Bible / daily readings ---------- */
export const NT_BOOKS: [number, string, number][] = [
  [40, "متى", 28], [41, "مرقس", 16], [42, "لوقا", 24], [43, "يوحنا", 21], [44, "أعمال الرسل", 28], [45, "رومية", 16], [46, "كورنثوس الأولى", 16], [47, "كورنثوس الثانية", 13],
  [48, "غلاطية", 6], [49, "أفسس", 6], [50, "فيلبي", 4], [51, "كولوسي", 4], [52, "تسالونيكي الأولى", 5], [53, "تسالونيكي الثانية", 3], [54, "تيموثاوس الأولى", 6], [55, "تيموثاوس الثانية", 4],
  [56, "تيطس", 3], [57, "فليمون", 1], [58, "العبرانيين", 13], [59, "يعقوب", 5], [60, "بطرس الأولى", 5], [61, "بطرس الثانية", 3], [62, "يوحنا الأولى", 5], [63, "يوحنا الثانية", 1],
  [64, "يوحنا الثالثة", 1], [65, "يهوذا", 1], [66, "رؤيا يوحنا", 22],
];
const OT_N = ["التكوين",50,"الخروج",40,"اللاويين",27,"العدد",36,"التثنية",34,"يشوع",24,"القضاة",21,"راعوث",4,"صموئيل الأول",31,"صموئيل الثاني",24,"الملوك الأول",22,"الملوك الثاني",25,"أخبار الأيام الأول",29,"أخبار الأيام الثاني",36,"عزرا",10,"نحميا",13,"أستير",10,"أيوب",42,"المزامير",150,"الأمثال",31,"الجامعة",12,"نشيد الأنشاد",8,"إشعياء",66,"إرميا",52,"مراثي إرميا",5,"حزقيال",48,"دانيال",12,"هوشع",14,"يوئيل",3,"عاموس",9,"عوبديا",1,"يونان",4,"ميخا",7,"ناحوم",3,"حبقوق",3,"صفنيا",3,"حجي",2,"زكريا",14,"ملاخي",4] as const;
export const OT_BOOKS_N: [number, string, number][] = Array.from({ length: 39 }, (_, i) => [i + 1, OT_N[i * 2] as string, OT_N[i * 2 + 1] as number]);
export const OT_BOOKS = OT_BOOKS_N;
export const ALL_BOOKS = [...OT_BOOKS_N, ...NT_BOOKS];
const sel = "rounded-xl border-2 border-border bg-background px-3 py-2 font-bold";

function BookPicker({ book, chapter, onChange }: { book: number; chapter: number; onChange: (b: number, c: number) => void }) {
  const ot = book < 40;
  const list = ot ? OT_BOOKS_N : NT_BOOKS;
  const bk = ALL_BOOKS.find((b) => b[0] === book) ?? NT_BOOKS[0];
  return (
    <div className="flex flex-wrap gap-2">
      <div className="flex overflow-hidden rounded-xl border-2 border-border">
        <button onClick={() => onChange(1, 1)} className={`px-3 py-2 text-sm font-bold ${ot ? "bg-primary text-primary-foreground" : "bg-card"}`}>العهد القديم</button>
        <button onClick={() => onChange(40, 1)} className={`px-3 py-2 text-sm font-bold ${!ot ? "bg-primary text-primary-foreground" : "bg-card"}`}>العهد الجديد</button>
      </div>
      <select value={book} onChange={(e) => onChange(+e.target.value, 1)} className={sel}>{list.map(([n, name]) => <option key={n} value={n}>{name}</option>)}</select>
      <select value={chapter} onChange={(e) => onChange(book, +e.target.value)} className={sel}>{Array.from({ length: bk[2] }, (_, i) => <option key={i} value={i + 1}>الإصحاح {i + 1}</option>)}</select>
    </div>
  );
}

function useChapter(book: number, chapter: number) {
  return useQuery({
    queryKey: ["bible", book, chapter],
    staleTime: Infinity,
    queryFn: async () => {
      const r = await fetch(`https://api.getbible.net/v2/arabicsv/${book}/${chapter}.json`);
      if (!r.ok) throw new Error("تعذر تحميل الإصحاح");
      return (await r.json()).verses as { verse: number; text: string }[];
    },
  });
}

function ChapterText({ book, chapter, onEnd }: { book: number; chapter: number; onEnd?: () => void }) {
  const { data, isLoading, isError } = useChapter(book, chapter);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!onEnd || !data || !end.current) return;
    const ob = new IntersectionObserver(([e]) => e.isIntersecting && onEnd(), { threshold: 1 });
    ob.observe(end.current);
    return () => ob.disconnect();
  }, [data, onEnd]);
  if (isLoading) return <p className="text-muted-foreground">جاري تحميل الإصحاح...</p>;
  if (isError) return <p className="text-destructive">تعذر تحميل الإصحاح، تأكد من الاتصال بالإنترنت.</p>;
  return (
    <div className="max-h-[60vh] overflow-y-auto rounded-2xl bg-muted p-4 font-display text-lg leading-[2.2]">
      {data.map((v) => <span key={v.verse}><sup className="mx-1 text-xs font-bold text-primary">{v.verse}</sup>{v.text.trim()} </span>)}
      <div ref={end} className="h-2" />
    </div>
  );
}

export function TodayReadingCard() {
  const qc = useQueryClient();
  const today = cairoDate(new Date());
  const [reachedEnd, setReachedEnd] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const { data: reading } = useQuery({
    queryKey: ["today-reading", today],
    queryFn: async () => {
      const todayRes = await supabase.from("daily_readings").select("*").eq("reading_date", today).maybeSingle();
      return todayRes.data;
    },
  });

  const { data: done } = useQuery({
    queryKey: ["reading-done", reading?.id],
    enabled: !!reading,
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      return !!(await supabase.from("reading_completions").select("id").eq("reading_id", reading.id).eq("user_id", user?.id).maybeSingle()).data;
    },
  });

  const { data: verses } = useChapter(reading?.book_nr ?? 40, reading?.chapter ?? 1);
  const minSec = Math.min(120, Math.max(20, (verses?.length ?? 10) * 3));

  useEffect(() => {
    if (!reading || done) return;
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [reading?.id, done]);

  if (!reading) return null;

  const finish = async () => {
    const { data, error } = await supabase.rpc("complete_reading", { _reading: reading.id });
    if (error) return toast.error(error.message);
    toast.success(`أحسنت! +${data} نقطة 📖`);
    qc.invalidateQueries({ queryKey: ["reading-done"] });
    qc.invalidateQueries({ queryKey: ["stats"] });
  };

  const ready = reachedEnd && elapsed >= minSec;

  return (
    <section className="pop mb-6 rounded-3xl border-2 border-primary/40 bg-gradient-to-b from-primary/10 via-card to-card p-5 shadow-lg">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-2xl">📖</span>
          <div>
            <span className="block text-xs font-bold text-primary">قراءة اليوم المقررة</span>
            <b className="text-xl">{reading.book_name} — الإصحاح {reading.chapter}</b>
          </div>
        </div>
        <span className="rounded-full bg-primary px-3 py-1 text-sm font-extrabold text-primary-foreground">
          +{reading.points} نقطة
        </span>
      </div>

      <ChapterText book={reading.book_nr} chapter={reading.chapter} onEnd={() => setReachedEnd(true)} />

      {done ? (
        <div className="mt-3 rounded-2xl bg-accent p-3 text-center font-extrabold text-accent-foreground">
          ✓ أحسنت! تم احتساب قراءة اليوم في نقاطك
        </div>
      ) : (
        <button
          disabled={!ready}
          onClick={finish}
          className="pop mt-3 w-full rounded-2xl bg-primary py-3 font-extrabold text-primary-foreground disabled:opacity-50"
        >
          {ready ? "✅ أنهيت قراءة الإصحاح بالكامل" : !reachedEnd ? "اقرأ الإصحاح حتى آخره لتفعيل الزر" : `استمر في القراءة... (${minSec - elapsed} ث)`}
        </button>
      )}
    </section>
  );
}

export function DailyReadings() {
  const qc = useQueryClient();
  const today = cairoDate(new Date());
  const [reachedEnd, setReachedEnd] = useState(false);
  const [elapsed, setElapsed] = useState(0);
    const [browse, setBrowse] = useState<[number, number]>(() => {
    try {
      const s = JSON.parse(localStorage.getItem("bible-browse") || "null");
      if (Array.isArray(s) && s.length === 2) return s as [number, number];
    } catch {}
    return [40, 1];
  });
  const { data: reading } = useQuery({
    queryKey: ["daily-reading-today", today],
    queryFn: async () => (await supabase.from("daily_readings").select("*").eq("reading_date", today).maybeSingle()).data,
  });
  const { data: done } = useQuery({
    queryKey: ["reading-done", reading?.id],
    enabled: !!reading,
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      return !!(await supabase.from("reading_completions").select("id").eq("reading_id", reading.id).eq("user_id", user?.id).maybeSingle()).data;
    },
  });
  const { data: verses } = useChapter(reading?.book_nr ?? 40, reading?.chapter ?? 1);
  const minSec = Math.min(120, Math.max(20, (verses?.length ?? 10) * 3));
  useEffect(() => {
    if (!reading || done) return;
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [reading?.id, done]);

  const finish = async () => {
    const { data, error } = await supabase.rpc("complete_reading", { _reading: reading.id });
    if (error) return toast.error(error.message);
    toast.success(`أحسنت! +${data} نقطة 📖`);
    qc.invalidateQueries({ queryKey: ["reading-done"] });
    qc.invalidateQueries({ queryKey: ["stats"] });
  };
  const ready = reachedEnd && elapsed >= minSec;
  return (
    <div className="space-y-4">
      <section className={card}>
        <h2 className="mb-2 text-xl font-extrabold">📖 قراءة اليوم</h2>
        {!reading ? (
          <p className="text-muted-foreground">لم يتم اختيار إصحاح لليوم بعد. تقدر تقرأ من الإنجيل بالأسفل.</p>
        ) : (
          <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <b className="text-lg">{reading.book_name} — الإصحاح {reading.chapter}</b>
              <span className="rounded-full bg-accent px-3 py-1 text-sm font-bold text-accent-foreground">+{reading.points} نقطة</span>
            </div>
            <ChapterText book={reading.book_nr} chapter={reading.chapter} onEnd={() => setReachedEnd(true)} />
            {done ? (
              <div className="mt-3 rounded-2xl bg-accent p-3 text-center font-extrabold text-accent-foreground">✓ تم احتساب قراءة اليوم</div>
            ) : (
              <button disabled={!ready} onClick={finish} className="pop mt-3 w-full rounded-2xl bg-primary py-3 font-extrabold text-primary-foreground disabled:opacity-50">
                {ready ? "✅ أنهيت قراءة الإصحاح بالكامل" : !reachedEnd ? "اقرأ الإصحاح حتى آخره لتفعيل الزر" : `استمر في القراءة... (${minSec - elapsed} ث)`}
              </button>
            )}
          </>
        )}
      </section>
      <section className={card}>
        <h2 className="mb-2 text-xl font-extrabold">✝️ الكتاب المقدس كاملًا (العهدين)</h2>
              <div className="mb-3"><BookPicker book={browse[0]} chapter={browse[1]} onChange={(b, c) => { setBrowse([b, c]); localStorage.setItem("bible-browse", JSON.stringify([b, c])); }} /></div>
        <ChapterText book={browse[0]} chapter={browse[1]} />
      </section>
    </div>
  );
}

export function ReadingPlanner() {
  const qc = useQueryClient();
  const [date, setDate] = useState(cairoDate(new Date()));
  const [book, setBook] = useState(40);
  const [chapter, setChapter] = useState(1);
  const [points, setPoints] = useState(5);
  const { data } = useQuery({
    queryKey: ["readings-plan"],
    queryFn: async () => (await supabase.from("daily_readings").select("*").order("reading_date", { ascending: false }).limit(30)).data ?? [],
  });

  // الرجوع تلقائيًا لآخر سفر وإصحاح تم اختياره بدل متى ١
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    if (restored) return;
    let last = null;
    try { last = JSON.parse(localStorage.getItem("reading-planner-last") || "null"); } catch {}
    if (!last && data?.length) {
      const r = [...data].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0];
      last = { book: r.book_nr, chapter: r.chapter, points: r.points };
    }
    if (!last && !data) return; // ننتظر تحميل البيانات
    setRestored(true);
    if (last) { setBook(last.book); setChapter(last.chapter); if (last.points != null) setPoints(last.points); }
  }, [data, restored]);
  const bk = ALL_BOOKS.find((b) => b[0] === book);
  const save = async () => {
    const { data: { user } } = await supabase.auth.getUser();
        const { error } = await supabase.from("daily_readings").upsert({ reading_date: date, book_nr: book, book_name: bk[1], chapter, points, created_by: user.id }, { onConflict: "church_id,reading_date" });
    if (error) return toast.error(error.message);
    toast.success("تم حفظ قراءة اليوم");
    localStorage.setItem("reading-planner-last", JSON.stringify({ book, chapter, points }));
    qc.invalidateQueries({ queryKey: ["readings-plan"] });
    qc.invalidateQueries({ queryKey: ["today-reading"] });
  };
  return (
    <section className={card}>
      <h2 className="mb-3 text-xl font-extrabold">📖 اختيار القراءات اليومية</h2>
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-xs font-bold">اليوم<input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 block rounded-xl border-2 border-border bg-background px-2 py-2" /></label>
        <BookPicker book={book} chapter={chapter} onChange={(b, c) => { setBook(b); setChapter(c); }} />
        <label className="text-xs font-bold">النقاط<input type="number" min={0} value={points} onChange={(e) => setPoints(+e.target.value)} className="mt-1 block w-20 rounded-xl border-2 border-border bg-background px-2 py-2" /></label>
      </div>
      <button onClick={save} className="pop mt-3 rounded-2xl bg-primary px-5 py-2 font-extrabold text-primary-foreground">حفظ</button>
      <div className="mt-4 space-y-1">
        {data?.map((r) => (
          <div key={r.id} className="flex items-center justify-between rounded-xl bg-muted p-2 text-sm">
            <span><b>{r.reading_date}</b> · {r.book_name} {r.chapter} · {r.points} نقطة</span>
            <button onClick={async () => { await supabase.from("daily_readings").delete().eq("id", r.id); qc.invalidateQueries({ queryKey: ["readings-plan"] }); }} className="text-xs text-destructive">حذف</button>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- Quiz league ---------- */
export function QuizLeague({ myId }: { myId?: string }) {
  const { data } = useQuery({ queryKey: ["quiz-league"], queryFn: async () => (await supabase.rpc("quiz_league")).data ?? [] });
  const medals = ["🥇", "🥈", "🥉"];
  return (
    <section className={card}>
      <h2 className="mb-1 text-xl font-extrabold">🏆 دوري المسابقات</h2>
      <p className="mb-3 text-xs text-muted-foreground">نقاط المسابقات تُضاف تلقائيًا لمجموع النقاط ورصيد الهدايا.</p>
      {!data?.length && <p className="text-muted-foreground">لم يشارك أحد في المسابقات بعد.</p>}
      <div className="space-y-1">
        {data?.map((r, i) => (
          <div key={r.id} className={`flex items-center gap-3 rounded-xl p-2 text-sm ${r.id === myId ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
            <span className="w-8 text-center font-extrabold">{medals[i] ?? i + 1}</span>
            {r.photo_url ? <img src={r.photo_url} alt="" className="h-8 w-8 rounded-full object-cover" /> : <span className="text-2xl">{r.avatar}</span>}
            <span className={`flex-1 font-bold ${i < 3 ? "name-shimmer" : ""}`}>{r.full_name} <span className="text-xs opacity-70">{r.academic_year ?? ""}</span></span>
            <span className="text-xs">{r.quizzes} مسابقة</span>
            <b>{r.points} نقطة</b>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- Member notification detail ---------- */
export function NotificationDetail({ n, onClose }: { n: any; onClose: () => void }) {
  if (n?.kind === "suggestion" && n.ref_id) return <SuggestionDetail id={n.ref_id} onClose={onClose} />;
  if (n?.kind === "prep" && n.ref_id) return <PrepDetail id={n.ref_id} onClose={onClose} />;
  return (
    <Dialog open={!!n} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>🔔 تفاصيل التنبيه</DialogTitle></DialogHeader>
        <p className="whitespace-pre-wrap leading-7">{n?.message}</p>
        {n && <div className="text-xs text-muted-foreground">{fmt(n.created_at)}</div>}
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Add / remove member (admin + servant) ---------- */
const YEARS3 = ["أولى إعدادي", "ثانية إعدادي", "ثالثة إعدادي"];
export function AddMemberButton({ defaultYear }: { defaultYear?: string }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", year: defaultYear ?? YEARS3[0], birth: "", phone: "", address: "", phone2: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const inp = "w-full rounded-xl border-2 border-border bg-background px-3 py-2";

  const save = async () => {
    if (!f.name.trim()) return toast.error("الاسم بالكامل مطلوب");
    if (!f.birth) return toast.error("تاريخ الميلاد مطلوب");
    if (!f.phone.trim()) return toast.error("رقم الهاتف مطلوب");
    if (!f.address.trim()) return toast.error("العنوان مطلوب");

    setBusy(true);
    const { data: id, error } = await supabase.rpc("staff_add_member", { _name: f.name, _year: f.year, _birth: f.birth, _phone: f.phone, _address: f.address });
    if (!error && id && (f.phone2 || f.notes)) await supabase.rpc("staff_set_extra", { _id: id, _phone2: f.phone2, _notes: f.notes });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("تمت إضافة المخدوم ✅");
    setOpen(false);
    setF({ name: "", year: f.year, birth: "", phone: "", address: "", phone2: "", notes: "" });
    qc.invalidateQueries();
  };
  return (
    <>
      <button onClick={() => setOpen(true)} className="pop rounded-xl bg-primary px-4 py-2 font-extrabold text-primary-foreground">+ إضافة مخدوم جديد</button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>➕ إضافة مخدوم جديد</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <label className="block text-sm font-bold">الاسم بالكامل *<input className={inp} value={f.name} maxLength={80} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
            <label className="block text-sm font-bold">المرحلة الدراسية *<select className={inp} value={f.year} onChange={(e) => setF({ ...f, year: e.target.value })}>{YEARS3.map((y) => <option key={y}>{y}</option>)}</select></label>
            <label className="block text-sm font-bold">تاريخ الميلاد *<input type="date" className={inp} value={f.birth} onChange={(e) => setF({ ...f, birth: e.target.value })} /></label>
            <label className="block text-sm font-bold">رقم الهاتف *<input className={inp} inputMode="tel" placeholder="01012345678" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
            <label className="block text-sm font-bold">رقم إضافي / ولي الأمر (اختياري)<input className={inp} inputMode="tel" value={f.phone2} onChange={(e) => setF({ ...f, phone2: e.target.value })} /></label>
            <label className="block text-sm font-bold">العنوان *<input className={inp} maxLength={200} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></label>
            <label className="block text-sm font-bold">ملاحظات (اختياري)<textarea className={inp} rows={3} maxLength={1000} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></label>
            <button disabled={busy} onClick={save} className="pop w-full rounded-2xl bg-primary py-3 font-extrabold text-primary-foreground disabled:opacity-60">{busy ? "جاري الحفظ..." : "حفظ المخدوم"}</button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export async function removeMember(id: string, name: string, onDone?: () => void) {
  if (!confirm(`⚠️ تحذير: سيتم حذف المخدوم «${name}» نهائيًا مع كل سجلاته (أنشطة، نقاط، افتقادات).\nهل أنت متأكد؟`)) return;
  if (!confirm("تأكيد أخير: لا يمكن التراجع عن الحذف. متابعة؟")) return;
  const { error } = await supabase.rpc("admin_remove_member", { _member: id });
  if (error) return toast.error(error.message);
  toast.success("تم حذف المخدوم");
  onDone?.();
}

/* ---------- Edit person / add servant (admin) ---------- */
export function PersonDialog({ person, mode, onClose }: { person?: { id: string; full_name: string; academic_year?: string; birth_date?: string } | null; mode: "edit" | "servant" | null; onClose: () => void }) {
  const qc = useQueryClient();
 const [f, setF] = useState({ name: "", year: "", birth: "", phone: "", address: "", phone2: "", notes: "", confessionFather: "" });

  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    setF({ name: person?.full_name ?? "", year: person?.academic_year ?? "", birth: person?.birth_date ?? "", phone: "", address: "", phone2: "", notes: "", confessionFather: ""});
    if (!person?.id || !mode) return;
    setLoading(true);
    // دالة آمنة تجيب كل البيانات المسجلة (الميلاد والعنوان والأرقام والملاحظات) دفعة واحدة
    supabase.rpc("staff_get_person", { _id: person.id }).then(async ({ data, error }) => {
      let r = data?.[0];
      if (error || !r) {
        // احتياطي لو لم يتم تشغيل ملف SQL بعد
        const { data: p } = await supabase.from("profiles").select("full_name, academic_year, phone").eq("id", person.id).maybeSingle();
        const { data: ex } = await supabase.rpc("staff_get_extra", { _id: person.id });
        r = { ...(p ?? {}), ...(ex?.[0] ?? {}) };
      }
      setF((x) => ({
        ...x,
        name: r.full_name ?? x.name,
        year: r.academic_year ?? x.year,
        birth: r.birth_date ?? x.birth,
        phone: r.phone ?? "",
        address: r.address ?? "",
        phone2: r.phone2 ?? "",
        notes: r.staff_notes ?? "",
        confessionFather: r.confession_father ?? "",

      }));
      setLoading(false);
    });
  }, [person?.id, mode]);

  const inp = "w-full rounded-xl border-2 border-border bg-background px-3 py-2";
  const isNew = mode === "servant" && !person;

  const save = async () => {
        if (loading) return toast.message("انتظر لحظة حتى تكتمل البيانات المسجلة...");
    if (!f.name.trim()) return toast.error("الاسم مطلوب");
    // في الإضافة الجديدة كل الحقول مطلوبة؛ في التعديل الحقل الفاضي يحتفظ بقيمته المسجلة
    if (isNew && !f.birth) return toast.error("تاريخ الميلاد مطلوب");
    if (isNew && !f.phone.trim()) return toast.error("رقم الهاتف مطلوب");
    if (isNew && !f.address.trim()) return toast.error("العنوان مطلوب");

    if (f.phone && !/^01[0125][0-9]{8}$/.test(f.phone)) return toast.error("رقم الموبايل غير صحيح");
    if (f.phone2 && !/^0[0-9]{8,10}$/.test(f.phone2)) return toast.error("الرقم الإضافي غير صحيح");

    setBusy(true);
    const res = isNew
      ? await supabase.rpc("admin_add_servant", { _name: f.name, _birth: f.birth, _phone: f.phone, _address: f.address })
      : await supabase.rpc("staff_update_person", { _id: person!.id, _name: f.name, _year: f.year, _birth: f.birth || null, _phone: f.phone, _address: f.address, _confession_father: f.confessionFather })

    let error = res.error;
    const id = isNew ? res.data : person!.id;
    if (!error && id) error = (await supabase.rpc("staff_set_extra", { _id: id, _phone2: f.phone2, _notes: f.notes })).error;
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("تم الحفظ ✅");
    qc.invalidateQueries();
    onClose();
  };
  return (
    <Dialog open={!!mode} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{isNew ? "➕ إضافة خادم" : `✏️ تعديل بيانات ${person?.full_name ?? ""}`}</DialogTitle></DialogHeader>
                {loading && <p className="rounded-xl bg-muted p-2 text-center text-sm font-bold">⏳ جاري تحميل البيانات المسجلة...</p>}
        {loading && <p className="rounded-xl bg-muted p-2 text-center text-sm font-bold">⏳ جاري تحميل البيانات المسجلة...</p>}
        <div className="space-y-3">
          <label className="block text-sm font-bold">الاسم *<input className={inp} value={f.name} maxLength={80} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          {mode === "edit" && f.year !== "" && <label className="block text-sm font-bold">المرحلة<select className={inp} value={f.year} onChange={(e) => setF({ ...f, year: e.target.value })}>{YEARS3.map((y) => <option key={y}>{y}</option>)}</select></label>}
          <label className="block text-sm font-bold">تاريخ الميلاد *<input type="date" className={inp} value={f.birth} onChange={(e) => setF({ ...f, birth: e.target.value })} /></label>
          <label className="block text-sm font-bold">رقم الموبايل *<input className={inp} inputMode="tel" placeholder="01012345678" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
          <label className="block text-sm font-bold">رقم إضافي / ولي الأمر (اختياري)<input className={inp} inputMode="tel" value={f.phone2} onChange={(e) => setF({ ...f, phone2: e.target.value })} /></label>
          <label className="block text-sm font-bold">العنوان *<input className={inp} maxLength={200} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></label>
        <label className="block text-sm font-bold">أب الاعتراف 🙏<input className={inp} maxLength={100} placeholder="مثال: أبونا يوحنا" value={f.confessionFather} onChange={(e) => setF({ ...f, confessionFather: e.target.value })} /></label>

          <label className="block text-sm font-bold">ملاحظات (اختياري)<textarea className={inp} rows={3} maxLength={1000} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></label>
          <button disabled={busy} onClick={save} className="pop w-full rounded-2xl bg-primary py-3 font-extrabold text-primary-foreground disabled:opacity-60">{busy ? "جاري الحفظ..." : "حفظ"}</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ServantsManager() {
  const qc = useQueryClient();
  const [mode, setMode] = useState<"edit" | "servant" | null>(null);
  const [person, setPerson] = useState(null);
  const { data } = useQuery({ queryKey: ["admin-servants"], queryFn: async () => (await supabase.rpc("admin_servants")).data ?? [] });
  return (
    <section className={card}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xl font-extrabold">🙏 إدارة الخدام ({data?.length ?? 0})</h2>
        <button onClick={() => { setPerson(null); setMode("servant"); }} className="pop rounded-xl bg-primary px-4 py-2 font-extrabold text-primary-foreground">+ إضافة خادم</button>
      </div>
      {!data?.length && <p className="text-muted-foreground">لا يوجد خدام.</p>}
      <div className="space-y-1">
        {data?.map((s) => (
          <div key={s.id} className="flex items-center gap-2 rounded-xl bg-muted p-2 text-sm">
            <b className="flex-1">{s.full_name}</b>
            <span className="text-xs text-muted-foreground">{s.birth_date ?? ""}</span>
            <button onClick={() => { setPerson(s); setMode("edit"); }} className="rounded-lg bg-secondary px-2 py-1 font-bold text-secondary-foreground">✏️ تعديل</button>
            <button onClick={() => removeMember(s.id, s.full_name, () => qc.invalidateQueries())} className="rounded-lg bg-destructive px-2 py-1 font-bold text-destructive-foreground">🗑️</button>
          </div>
        ))}
      </div>
      <PersonDialog person={person} mode={mode} onClose={() => setMode(null)} />
    </section>
  );
}
