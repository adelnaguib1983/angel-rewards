// @ts-nocheck
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PersonPic } from "@/components/PersonPic";
const BUCKET = "message-media";
const REACTIONS = ["❤️", "👍", "🙏", "😂", "👏"];

type Attachment = { path: string; type: "image" | "audio" | "video"; name: string };

function kindOf(file: File): Attachment["type"] | null {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("audio/")) return "audio";
  if (file.type.startsWith("video/")) return "video";
  return null;
}

async function uploadFile(file: File, uid: string): Promise<Attachment> {
  const type = kindOf(file);
  if (!type) throw new Error("نوع الملف غير مدعوم");
  if (file.size > 50 * 1024 * 1024) throw new Error("حجم الملف أكبر من ٥٠ ميجا");
  const safe = file.name.replace(/[^\w.\-]/g, "_").slice(-60) || "file";
  const path = `${uid}/${Date.now()}-${safe}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  if (error) throw new Error("تعذر رفع الملف: " + error.message);
  return { path, type, name: file.name };
}

function MediaItem({ a }: { a: Attachment }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    supabase.storage.from(BUCKET).createSignedUrl(a.path, 60 * 60).then(({ data }) => {
      if (alive && data) setUrl(data.signedUrl);
    });
    return () => { alive = false; };
  }, [a.path]);
  if (!url) return <div className="text-xs opacity-70">جاري تحميل المرفق...</div>;
  if (a.type === "image") return <a href={url} target="_blank" rel="noreferrer"><img src={url} alt="" className="max-h-60 rounded-xl" /></a>;
  if (a.type === "video") return <video src={url} controls playsInline className="max-h-60 w-full rounded-xl" />;
  return <audio src={url} controls className="w-full" />;
}

/* ---------- تسجيل رسالة صوتية ---------- */
function useVoiceRecorder(onDone: (f: File) => void) {
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const [recording, setRecording] = useState(false);

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
      const r = new MediaRecorder(stream, { mimeType: mime });
      chunks.current = [];
      r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks.current, { type: mime });
        const ext = mime === "audio/webm" ? "webm" : "m4a";
        onDone(new File([blob], `voice-${Date.now()}.${ext}`, { type: mime }));
      };
      r.start();
      rec.current = r;
      setRecording(true);
    } catch {
      toast.error("اسمح للتطبيق باستخدام الميكروفون");
    }
  };
  const stop = () => { rec.current?.stop(); setRecording(false); };
  return { recording, start, stop };
}

/* ---------- المكوّن الرئيسي ---------- */
export function DirectMessages({ userId, title = "الرسائل" }: { userId: string; title?: string }) {
  const qc = useQueryClient();
  const [other, setOther] = useState<any | null>(null);   // الشخص المفتوح معه المحادثة
  const [picker, setPicker] = useState(false);
  const [filter, setFilter] = useState<"all" | "servant" | "member">("all");
  const [search, setSearch] = useState("");

  // قائمة المحادثات
  const { data: convos = [] } = useQuery({
    queryKey: ["dm-convos"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_conversations");
      if (error) throw error;
      return data ?? [];
    },
  });

  // الأشخاص المتاح مراسلتهم
  const { data: contacts = [] } = useQuery({
    queryKey: ["dm-contacts"],
    enabled: picker,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_message_contacts", { _type: null });
      if (error) throw error;
      return data ?? [];
    },
  });

  // تحديث لحظي عند وصول رسالة أو تفاعل
  useEffect(() => {
    const ch = supabase
      .channel("dm-" + userId)
      .on("postgres_changes", { event: "*", schema: "public", table: "direct_messages" }, () => {
        qc.invalidateQueries({ queryKey: ["dm-convos"] });
        qc.invalidateQueries({ queryKey: ["dm-thread"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "message_reactions" }, () => {
        qc.invalidateQueries({ queryKey: ["dm-thread"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [userId, qc]);

  const filtered = contacts.filter(
    (c) => (filter === "all" || c.account_type === filter) && (c.full_name ?? "").includes(search.trim()),
  );

  if (other) return <Thread userId={userId} other={other} onBack={() => setOther(null)} />;

  return (
    <div dir="rtl" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-black">✉️ {title}</h2>
        <button onClick={() => setPicker(true)} className="rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground">+ رسالة جديدة</button>
      </div>

      {picker && (
        <div className="space-y-2 rounded-2xl border-2 border-border bg-card p-3">
          <div className="flex gap-2">
            {[["all", "الكل"], ["servant", "الخدام"], ["member", "المخدومين"]].map(([k, l]) => (
              <button key={k} onClick={() => setFilter(k as any)} className={`rounded-xl px-3 py-1.5 text-sm font-bold ${filter === k ? "bg-secondary text-secondary-foreground" : "bg-muted"}`}>{l}</button>
            ))}
            <button onClick={() => setPicker(false)} className="mr-auto rounded-xl bg-muted px-3 text-sm font-bold">✕</button>
          </div>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث بالاسم..." className="w-full rounded-xl border bg-background px-3 py-2" />
          <div className="max-h-72 space-y-1 overflow-y-auto">
            {filtered.map((c) => (
              <button key={c.id} onClick={() => { setOther({ other_id: c.id, full_name: c.full_name, account_type: c.account_type }); setPicker(false); }}
                className="flex w-full items-center gap-2 rounded-xl p-2 text-right hover:bg-muted">
                <span className="text-2xl">{c.avatar ?? "🙂"}</span>
                <b className="flex-1">{c.full_name}</b>
                <span className="text-xs text-muted-foreground">{c.account_type === "servant" ? "خادم" : "مخدوم"}</span>
              </button>
            ))}
            {!filtered.length && <p className="p-2 text-sm text-muted-foreground">لا توجد أسماء.</p>}
          </div>
        </div>
      )}

      {!convos.length && !picker && <p className="text-muted-foreground">لا توجد رسائل بعد. اضغط «رسالة جديدة».</p>}
      <div className="space-y-2">
        {convos.map((c) => (
          <button key={c.other_id} onClick={() => setOther(c)} className="flex w-full items-center gap-3 rounded-2xl border-2 border-border bg-card p-3 text-right">
                          <PersonPic id={c.id} photo={c.photo_url} avatar={c.avatar ?? "🙂"} size="h-9 w-9" className="text-2xl" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <b>{c.full_name}</b>
                <span className="text-xs text-muted-foreground">{c.account_type === "servant" ? "خادم" : "مخدوم"}</span>
              </div>
              <div className="truncate text-sm text-muted-foreground">{c.last_body}</div>
            </div>
            {c.unread > 0 && <span className="rounded-full bg-destructive px-2 py-0.5 text-xs font-bold text-destructive-foreground">{c.unread}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- شاشة المحادثة مع شخص ---------- */
function Thread({ userId, other, onBack }: { userId: string; other: any; onBack: () => void }) {
  const qc = useQueryClient();
  const otherId = other.other_id;
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [replyTo, setReplyTo] = useState<any | null>(null);
  const [sending, setSending] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const voice = useVoiceRecorder((f) => setFiles((x) => [...x, f]));

  const { data: msgs = [] } = useQuery({
    queryKey: ["dm-thread", otherId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("direct_messages")
        .select("*, message_reactions(id, user_id, emoji)")
        .or(`and(sender_id.eq.${userId},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${userId})`)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
  const byId = useMemo(() => Object.fromEntries(msgs.map((m) => [m.id, m])), [msgs]);

  // تعليم رسائل الطرف الآخر كمقروءة + النزول لآخر رسالة
  useEffect(() => {
    if (msgs.some((m) => m.recipient_id === userId && !m.read_at)) {
      supabase.rpc("mark_messages_read", { _from: otherId }).then(() => qc.invalidateQueries({ queryKey: ["dm-convos"] }));
    }
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs.length]);

  const send = async () => {
    if (sending) return;
    if (!body.trim() && !files.length) return toast.error("اكتب رسالة أو أضف مرفق");
    setSending(true);
    try {
      const attachments = [];
      for (const f of files) attachments.push(await uploadFile(f, userId));
      const { error } = await supabase.from("direct_messages").insert({
        sender_id: userId,
        recipient_id: otherId,
        body: body.trim(),
        attachments,
        parent_id: replyTo?.id ?? null,
      });
      if (error) throw error;
      setBody(""); setFiles([]); setReplyTo(null);
      qc.invalidateQueries({ queryKey: ["dm-thread", otherId] });
      qc.invalidateQueries({ queryKey: ["dm-convos"] });
    } catch (e: any) {
      toast.error(e.message ?? "تعذر الإرسال");
    } finally {
      setSending(false);
    }
  };

  const react = async (m: any, emoji: string) => {
    const mine = (m.message_reactions ?? []).find((r) => r.user_id === userId && r.emoji === emoji);
    const { error } = mine
      ? await supabase.from("message_reactions").delete().eq("id", mine.id)
      : await supabase.from("message_reactions").insert({ message_id: m.id, user_id: userId, emoji });
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["dm-thread", otherId] });
  };

  const remove = async (id: string) => {
    if (!confirm("حذف الرسالة؟")) return;
    const { error } = await supabase.from("direct_messages").delete().eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["dm-thread", otherId] });
  };

  return (
    <div dir="rtl" className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <button onClick={onBack} className="rounded-xl bg-muted px-3 py-1.5 font-bold">→ رجوع</button>

<PersonPic id={other.other_id} photo={other.photo_url} avatar={other.avatar} size="h-9 w-9" />

        <b className="text-lg">{other.full_name}</b>
        <span className="text-xs text-muted-foreground">{other.account_type === "servant" ? "خادم" : "مخدوم"}</span>
      </div>

      <div className="max-h-[55vh] space-y-3 overflow-y-auto rounded-2xl bg-muted/40 p-3">
        {msgs.map((m) => {
          const mine = m.sender_id === userId;
          const parent = m.parent_id ? byId[m.parent_id] : null;
          const counts = (m.message_reactions ?? []).reduce((acc, r) => ({ ...acc, [r.emoji]: (acc[r.emoji] ?? 0) + 1 }), {});
          return (
            <div key={m.id} className={`flex ${mine ? "justify-start" : "justify-end"}`}>
              <div className={`max-w-[85%] space-y-2 rounded-2xl p-3 ${mine ? "bg-primary text-primary-foreground" : "bg-card border"}`}>
                {parent && <div className="rounded-lg bg-black/10 px-2 py-1 text-xs">↩️ {parent.body ? parent.body.slice(0, 60) : "📎 مرفق"}</div>}
                {m.body && <p className="whitespace-pre-wrap">{m.body}</p>}
                {(m.attachments ?? []).map((a, i) => <MediaItem key={i} a={a} />)}
                <div className="flex flex-wrap items-center gap-1 text-[11px] opacity-80">
                  <span>{new Date(m.created_at).toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" })}</span>
                  {mine && <span>{m.read_at ? "✓✓" : "✓"}</span>}
                  {Object.entries(counts).map(([e, n]) => <span key={e} className="rounded-full bg-black/10 px-1.5">{e} {n as number}</span>)}
                </div>
                <div className="flex flex-wrap gap-1">
                  {REACTIONS.map((e) => <button key={e} onClick={() => react(m, e)} className="rounded-full bg-black/5 px-1.5 text-sm">{e}</button>)}
                  <button onClick={() => setReplyTo(m)} className="rounded-full bg-black/5 px-2 text-xs font-bold">رد</button>
                  {mine && <button onClick={() => remove(m.id)} className="rounded-full bg-black/5 px-2 text-xs">🗑️</button>}
                </div>
              </div>
            </div>
          );
        })}
        {!msgs.length && <p className="text-center text-sm text-muted-foreground">ابدأ المحادثة 👋</p>}
        <div ref={bottom} />
      </div>

      {replyTo && (
        <div className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-sm">
          ↩️ رد على: <span className="flex-1 truncate">{replyTo.body || "📎 مرفق"}</span>
          <button onClick={() => setReplyTo(null)}>✕</button>
        </div>
      )}
      {!!files.length && (
        <div className="flex flex-wrap gap-2">
          {files.map((f, i) => (
            <span key={i} className="rounded-xl bg-muted px-2 py-1 text-xs">
              {kindOf(f) === "image" ? "🖼️" : kindOf(f) === "video" ? "🎬" : "🎤"} {f.name.slice(0, 20)}
              <button onClick={() => setFiles((x) => x.filter((_, j) => j !== i))} className="mr-1">✕</button>
            </span>
          ))}
        </div>
      )}

      <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} rows={3} placeholder="اكتب رسالتك..." className="w-full rounded-xl border bg-background p-3" />
      <div className="flex flex-wrap gap-2">
        <input ref={fileInput} type="file" accept="image/*,video/*,audio/*" multiple hidden
          onChange={(e) => { setFiles((x) => [...x, ...Array.from(e.target.files ?? [])].slice(0, 10)); e.target.value = ""; }} />
        <button onClick={() => fileInput.current?.click()} className="rounded-xl bg-muted px-3 py-2 font-bold">📎 صورة / فيديو</button>
        {voice.recording
          ? <button onClick={voice.stop} className="animate-pulse rounded-xl bg-destructive px-3 py-2 font-bold text-destructive-foreground">⏹️ إيقاف التسجيل</button>
          : <button onClick={voice.start} className="rounded-xl bg-muted px-3 py-2 font-bold">🎤 رسالة صوتية</button>}
        <button onClick={send} disabled={sending} className="mr-auto rounded-xl bg-primary px-5 py-2 font-extrabold text-primary-foreground disabled:opacity-50">
          {sending ? "جاري الإرسال..." : "إرسال"}
        </button>
      </div>
    </div>
  );
}
