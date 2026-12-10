// @ts-nocheck -- strict index/optional checks relaxed for this screen; runtime guarded
import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { fileToDataUrl } from "@/lib/app";
import { uploadServantMedia } from "@/lib/media";
import { MediaView } from "@/components/MediaPlayers";
import { ImageLightbox } from "@/components/ImageLightbox";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

const fmt = (d) => new Date(d).toLocaleString("ar-EG", { timeZone: "Africa/Cairo", dateStyle: "medium", timeStyle: "short" });

/** تسجيل مقطع صوتي من الميكروفون مباشرة */
export function useRecorder() {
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
  const stop = () => {
    mr?.stop();
    setRecording(false);
    setMr(null);
  };
  return { recording, start, stop };
}

/** أزرار المرفقات: صور + تسجيل فويس + ملف صوتي + فيديو (مستخدمة في الاقتراح والتعليق) */
export function AttachmentsPicker({
  images, setImages, audioFile, setAudioFile, videoFile, setVideoFile, maxImages = 4,
}: {
  images: string[]; setImages: (v: string[]) => void;
  audioFile: File | null; setAudioFile: (f: File | null) => void;
  videoFile: File | null; setVideoFile: (f: File | null) => void;
  maxImages?: number;
}) {
  const rec = useRecorder();
  const btn = "flex cursor-pointer items-center gap-1 rounded-xl border-2 border-border bg-background px-3 py-2 text-xs font-bold hover:bg-muted";
  return (
    <div className="space-y-2">
      {!!images.length && (
        <div className="flex flex-wrap gap-2">
          {images.map((s, i) => (
            <div key={i} className="relative">
              <img src={s} alt="" className="h-16 w-16 rounded-xl object-cover" />
              <button type="button" onClick={() => setImages(images.filter((_, j) => j !== i))} className="absolute -left-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-destructive text-xs text-destructive-foreground">✕</button>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {images.length < maxImages && (
          <label className={btn}>
            📷 صورة
            <input type="file" accept="image/*" multiple={maxImages > 1} className="hidden" onChange={async (e) => {
              const files = Array.from(e.target.files ?? []).slice(0, maxImages - images.length);
              try { setImages([...images, ...(await Promise.all(files.map((f) => fileToDataUrl(f, 900, 0.75))))]); }
              catch (err) { toast.error(err.message); }
              e.target.value = "";
            }} />
          </label>
        )}
        {!rec.recording ? (
          <button type="button" className={btn} onClick={() => rec.start((f) => setAudioFile(f))}>🎙️ تسجيل فويس</button>
        ) : (
          <button type="button" className={`${btn} animate-pulse border-red-500 text-red-600`} onClick={rec.stop}>⏹️ إيقاف التسجيل</button>
        )}
        <label className={btn}>
          🎵 ملف صوتي
          <input type="file" accept="audio/*" className="hidden" onChange={(e) => { setAudioFile(e.target.files?.[0] ?? null); e.target.value = ""; }} />
        </label>
        <label className={btn}>
          🎬 فيديو
          <input type="file" accept="video/*" className="hidden" onChange={(e) => { setVideoFile(e.target.files?.[0] ?? null); e.target.value = ""; }} />
        </label>
      </div>
      {audioFile && (
        <div className="flex items-center gap-2 rounded-xl bg-muted p-2 text-xs">
          <audio src={URL.createObjectURL(audioFile)} controls className="h-8 flex-1" />
          <button type="button" onClick={() => setAudioFile(null)} className="font-bold text-destructive">✕</button>
        </div>
      )}
      {videoFile && (
        <div className="flex items-center gap-2 rounded-xl bg-muted p-2 text-xs">
          <span className="flex-1 truncate">🎬 {videoFile.name}</span>
          <button type="button" onClick={() => setVideoFile(null)} className="font-bold text-destructive">✕</button>
        </div>
      )}
    </div>
  );
}

async function loadAuthors(ids: string[]) {
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!uniq.length) return {};
  const { data } = await supabase.from("profiles").select("id, full_name, avatar, photo_url, academic_year, account_type, phone").in("id", uniq);
  return Object.fromEntries((data ?? []).map((p) => [p.id, p]));
}

function Avatar({ p }) {
  return p?.photo_url
    ? <img src={p.photo_url} alt="" className="h-9 w-9 rounded-full object-cover" />
    : <span className="grid h-9 w-9 place-items-center rounded-full bg-muted text-xl">{p?.avatar ?? "👤"}</span>;
}

/** أزرار التواصل مع صاحب الاقتراح */
function ContactButtons({ phone, name }: { phone?: string | null; name?: string }) {
  if (!phone) return <span className="text-[11px] text-muted-foreground">لا يوجد رقم مسجل للتواصل</span>;
  const wa = buildWhatsAppUrl(phone, `سلام ونعمة يا ${name ?? ""}، بخصوص اقتراحك في تطبيق أبطال الملاك 💡`);
  const b = "rounded-xl px-3 py-1.5 text-xs font-bold text-white";
  return (
    <div className="flex flex-wrap gap-2">
      <a href={`tel:${phone}`} className={`${b} bg-sky-600`}>📞 اتصال</a>
      {wa && <a href={wa} target="_blank" rel="noreferrer" className={`${b} bg-green-600`}>💬 واتساب</a>}
      {wa && <a href={wa} target="_blank" rel="noreferrer" className={`${b} bg-emerald-700`} title="افتح المحادثة ثم اضغط زر الفيديو في واتساب">🎥 مكالمة فيديو</a>}
    </div>
  );
}

/** التعليقات على اقتراح واحد: عرض + إضافة (نص/صورة/فويس/فيديو) + حذف */
export function SuggestionComments({ suggestionId, userId, canModerate = false, defaultOpen = false }: {
  suggestionId: string; userId: string; canModerate?: boolean; defaultOpen?: boolean;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(defaultOpen);
  const [text, setText] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [gallery, setGallery] = useState<string[] | null>(null);

  const { data: count } = useQuery({
    queryKey: ["suggestion-comments-count", suggestionId],
    staleTime: 0,
    queryFn: async () => (await supabase.from("suggestion_comments").select("id", { count: "exact", head: true }).eq("suggestion_id", suggestionId)).count ?? 0,
  });
  const { data: comments, isLoading, error } = useQuery({
    queryKey: ["suggestion-comments", suggestionId],
    enabled: open,
    staleTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase.from("suggestion_comments")
        .select("id, suggestion_id, user_id, body, media_url, media_kind, created_at")
        .eq("suggestion_id", suggestionId).order("created_at", { ascending: true });
      if (error) throw error;
      const authors = await loadAuthors((data ?? []).map((c) => c.user_id));
      return (data ?? []).map((c) => ({ ...c, author: authors[c.user_id] }));
    },
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["suggestion-comments", suggestionId] });
    qc.invalidateQueries({ queryKey: ["suggestion-comments-count", suggestionId] });
  };

  const send = async () => {
    if (!text.trim() && !images.length && !audioFile && !videoFile) return toast.error("اكتب تعليقًا أو أرفق صورة / فويس / فيديو");
    setBusy(true);
    try {
      const rows = [];
      const body = text.trim() || null;
      if (audioFile) rows.push({ media_url: await uploadServantMedia(audioFile, userId), media_kind: "audio" });
      if (videoFile) rows.push({ media_url: await uploadServantMedia(videoFile, userId), media_kind: "video" });
      images.forEach((src) => rows.push({ media_url: src, media_kind: "image" }));
      if (!rows.length) rows.push({ media_url: null, media_kind: null });
      // النص يُكتب مع أول مرفق فقط
      const payload = rows.map((r, i) => ({ suggestion_id: suggestionId, user_id: userId, body: i === 0 ? body : null, ...r }));
      const { error } = await supabase.from("suggestion_comments").insert(payload);
      if (error) throw error;
      setText(""); setImages([]); setAudioFile(null); setVideoFile(null);
      toast.success("تم إضافة التعليق ✅");
      refresh();
    } catch (e) {
      toast.error(e.message || "تعذر إرسال التعليق");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("حذف هذا التعليق؟")) return;
    const { error } = await supabase.from("suggestion_comments").delete().eq("id", id);
    if (error) return toast.error(error.message);
    refresh();
  };

  return (
    <div className="rounded-2xl border border-border bg-background/60 p-2">
      <button type="button" onClick={() => setOpen(!open)} className="w-full text-right text-sm font-extrabold text-primary">
        💬 التعليقات والردود ({count ?? 0}) {open ? "▲" : "▼"}
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          {isLoading && <p className="text-xs text-muted-foreground">جاري التحميل...</p>}
          {error && <p className="text-xs text-destructive">تعذر تحميل التعليقات: {error.message}</p>}
          {comments?.map((c) => (
            <div key={c.id} className="rounded-xl bg-muted p-2 text-sm">
              <div className="mb-1 flex items-center gap-2">
                <Avatar p={c.author} />
                <div className="flex-1">
                  <b className="text-xs">{c.author?.full_name ?? (c.user_id === userId ? "أنا" : "أحد الخدام")}</b>
                  <div className="text-[10px] text-muted-foreground">{fmt(c.created_at)}</div>
                </div>
                {(c.user_id === userId || canModerate) && (
                  <button type="button" onClick={() => remove(c.id)} className="text-xs font-bold text-destructive">🗑️ حذف</button>
                )}
              </div>
              {c.body && <p className="whitespace-pre-wrap">{c.body}</p>}
              {c.media_kind === "image" && <img src={c.media_url} alt="" onClick={() => setGallery([c.media_url])} className="mt-1 max-h-60 cursor-zoom-in rounded-xl" />}
              {(c.media_kind === "audio" || c.media_kind === "video") && <div className="mt-1"><MediaView src={c.media_url} kind={c.media_kind} /></div>}
            </div>
          ))}
          {!isLoading && !comments?.length && <p className="text-xs text-muted-foreground">لا توجد تعليقات بعد — كن أول من يرد.</p>}
          <div className="space-y-2 rounded-xl border-2 border-dashed border-border p-2">
            <Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="اكتب ردك أو تعليقك..." className="min-h-16" />
            <AttachmentsPicker images={images} setImages={setImages} audioFile={audioFile} setAudioFile={setAudioFile} videoFile={videoFile} setVideoFile={setVideoFile} maxImages={3} />
            <button type="button" disabled={busy} onClick={send} className="w-full rounded-xl bg-primary py-2 text-sm font-extrabold text-primary-foreground disabled:opacity-60">
              {busy ? "جاري الإرسال..." : "إرسال التعليق"}
            </button>
          </div>
        </div>
      )}
      <ImageLightbox images={gallery} title="صورة التعليق" onClose={() => setGallery(null)} />
    </div>
  );
}

/**
 * تبويب الاقتراحات في صفحة الخدام
 * audience = "member"  → اقتراحات المخدومين
 * audience = "servant" → اقتراحات الخدام (ومعها نموذج إضافة اقتراح جديد)
 */
export function ServantSuggestionsTab({ userId, audience = "servant" }: { userId: string; audience?: "member" | "servant" }) {
  const qc = useQueryClient();
  const [newBody, setNewBody] = useState("");
  const [publishTarget, setPublishTarget] = useState<"servants_only" | "all">("servants_only");
  const [images, setImages] = useState<string[]>([]);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [gallery, setGallery] = useState<string[] | null>(null);
  const isMembers = audience === "member";

  const { data: suggestions, isLoading, error } = useQuery({
    queryKey: ["servant-suggestions-feed", audience],
    staleTime: 0,
    refetchInterval: 30000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("suggestions")
               .select("id, body, images, audio_url, video_url, target_type, origin, created_at, user_id, reply, replied_at")
        .order("created_at", { ascending: false })
        .limit(300);
      if (error) throw error;
      const authors = await loadAuthors((data ?? []).map((s) => s.user_id));
      return (data ?? [])
        .map((s) => ({ ...s, author: authors[s.user_id] }))
               .filter((s) => (isMembers ? s.origin === "member" : s.origin === "servant"));
    },
  });

  // تحديث لحظي عند وصول اقتراح أو تعليق جديد
  useEffect(() => {
    const ch = supabase
      .channel(`suggestions-feed-${audience}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "suggestions" }, () =>
        qc.invalidateQueries({ queryKey: ["servant-suggestions-feed"] }))
      .on("postgres_changes", { event: "*", schema: "public", table: "suggestion_comments" }, () => {
        qc.invalidateQueries({ queryKey: ["suggestion-comments"] });
        qc.invalidateQueries({ queryKey: ["suggestion-comments-count"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc, audience]);

  const handleAddSuggestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBody.trim() && !images.length && !audioFile && !videoFile) return toast.error("اكتب الاقتراح أو أرفق ملفًا");
    setSaving(true);
    try {
      let audio_url: string | null = null;
      let video_url: string | null = null;
      if (audioFile) audio_url = await uploadServantMedia(audioFile, userId);
      if (videoFile) video_url = await uploadServantMedia(videoFile, userId);
      const { error } = await supabase.from("suggestions").insert({
        body: newBody.trim() || "📎 اقتراح بمرفقات",
        user_id: userId,
        images,
        audio_url,
        video_url,
        target_type: publishTarget === "all" ? "all" : "all_servants",

              origin: "servant",
      });
      if (error) throw error;
      toast.success("تم إرسال الاقتراح بنجاح!");
      setNewBody(""); setImages([]); setAudioFile(null); setVideoFile(null);
      qc.invalidateQueries({ queryKey: ["servant-suggestions-feed"] });
    } catch (err: any) {
      toast.error(err.message || "حدث خطأ أثناء الإرسال");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSuggestion = async (id: string) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا الاقتراح نهائيًا؟")) return;
    setDeletingId(id);
    const { error } = await supabase.from("suggestions").delete().eq("id", id);
    setDeletingId(null);
    if (error) return toast.error("فشل حذف الاقتراح: " + error.message);
    toast.success("تم حذف الاقتراح بنجاح ✅");
    qc.invalidateQueries({ queryKey: ["servant-suggestions-feed"] });
    qc.invalidateQueries({ queryKey: ["admin-notif"] });
    qc.invalidateQueries({ queryKey: ["admin-all-suggestions"] });
  };

  return (
    <div className="space-y-6">
      {!isMembers && (
        <div className="rounded-3xl border-2 border-border bg-card p-5 pop float-in">
          <h2 className="mb-3 flex items-center gap-2 text-xl font-extrabold"><span>💡</span> إضافة اقتراح / فكرة جديدة</h2>
          <form onSubmit={handleAddSuggestion} className="space-y-4">
            <Textarea value={newBody} onChange={(e) => setNewBody(e.target.value)} placeholder="اكتب اقتراحك، ملاحظاتك، أو الأفكار الخاصة بالخدمة هنا..." className="min-h-[100px] rounded-2xl border-2 border-border" />
            <AttachmentsPicker images={images} setImages={setImages} audioFile={audioFile} setAudioFile={setAudioFile} videoFile={videoFile} setVideoFile={setVideoFile} />
            <div className="flex flex-wrap gap-2 text-sm font-bold">
              <label className="flex items-center gap-1"><input type="radio" checked={publishTarget === "servants_only"} onChange={() => setPublishTarget("servants_only")} /> للخدام فقط</label>
              <label className="flex items-center gap-1"><input type="radio" checked={publishTarget === "all"} onChange={() => setPublishTarget("all")} /> للجميع</label>
            </div>
            <button type="submit" disabled={saving} className="w-full rounded-2xl bg-primary py-3 font-extrabold text-primary-foreground disabled:opacity-60">
              {saving ? "جاري الإرسال..." : "إرسال الاقتراح"}
            </button>
          </form>
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-xl font-extrabold">{isMembers ? "🧒 اقتراحات المخدومين" : "🙋 اقتراحات الخدام"} ({suggestions?.length ?? 0})</h2>
        {isLoading && <p className="text-muted-foreground">جاري تحميل الاقتراحات...</p>}
        {error && <p className="rounded-xl bg-destructive/10 p-3 text-sm font-bold text-destructive">تعذر تحميل الاقتراحات: {error.message}</p>}
        {!isLoading && !error && !suggestions?.length && <p className="text-muted-foreground">لا توجد اقتراحات بعد.</p>}

        {suggestions?.map((s) => (
          <article key={s.id} className="space-y-3 rounded-3xl border-2 border-border bg-card p-4 shadow-sm">
            <header className="flex items-start gap-2">
              <Avatar p={s.author} />
              <div className="flex-1">
                <b>{s.author?.full_name ?? "بدون اسم"}</b>
                <div className="text-[11px] text-muted-foreground">
                  {s.author?.academic_year ? `${s.author.academic_year} · ` : ""}{fmt(s.created_at)}
                  {s.target_type === "all" ? " · 🌍 للجميع" : ""}
                </div>
              </div>
              <button type="button" disabled={deletingId === s.id} onClick={() => handleDeleteSuggestion(s.id)} className="rounded-xl bg-destructive px-3 py-1.5 text-xs font-extrabold text-destructive-foreground disabled:opacity-50">
                {deletingId === s.id ? "..." : "🗑️ مسح"}
              </button>
            </header>

            <p className="whitespace-pre-wrap leading-7">{s.body}</p>
            {!!s.images?.length && (
              <div className="grid grid-cols-2 gap-2">
                {s.images.map((src, i) => <img key={i} src={src} alt="" onClick={() => setGallery(s.images)} className="w-full cursor-zoom-in rounded-xl object-cover" />)}
              </div>
            )}
            {s.audio_url && <MediaView src={s.audio_url} kind="audio" />}
            {s.video_url && <MediaView src={s.video_url} kind="video" />}
            {s.reply && <div className="rounded-xl bg-accent/40 p-2 text-sm"><b>رد سابق:</b> {s.reply}</div>}

            <ContactButtons phone={s.author?.phone} name={s.author?.full_name} />
            <SuggestionComments suggestionId={s.id} userId={userId} canModerate />
          </article>
        ))}
      </div>
      <ImageLightbox images={gallery} title="صور الاقتراح" onClose={() => setGallery(null)} />
    </div>
  );
}

export default ServantSuggestionsTab;
