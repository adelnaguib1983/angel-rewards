// @ts-nocheck
// بديل كامل لـ src/lib/pushNotify.ts
import { supabase } from "@/integrations/supabase/client";

// ⬇️ حط هنا المفتاح العام (VAPID_PUBLIC_KEY) — ده مش سري، عادي يبقى في الكود
export const VAPID_PUBLIC_KEY = "=',b(pub));console.log";

function b64uToBytes(s: string): Uint8Array {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** تسجيل الجهاز علشان توصله الإشعارات والتطبيق مقفول */
export async function subscribeToPush() {
  try {
    if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) return;
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    if (!VAPID_PUBLIC_KEY || VAPID_PUBLIC_KEY.startsWith("PASTE")) return;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;

    const key = b64uToBytes(VAPID_PUBLIC_KEY);
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    // لو الاشتراك القديم معمول بمفتاح مختلف، نلغيه ونعمل جديد
    if (sub?.options?.applicationServerKey) {
      const cur = new Uint8Array(sub.options.applicationServerKey);
      if (cur.length !== key.length || cur.some((v, i) => v !== key[i])) {
        await sub.unsubscribe();
        sub = null;
      }
    }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });

    const j = sub.toJSON();
    const { error } = await supabase.rpc("register_push_subscription", {
      _endpoint: j.endpoint,
      _p256dh: j.keys.p256dh,
      _auth: j.keys.auth,
    });
    if (error) console.warn("register_push_subscription:", error.message);
  } catch (e) {
    console.warn("Push subscribe failed", e);
  }
}

// إظهار الإشعار على شاشة الموبايل/الكمبيوتر (يعمل والتطبيق مفتوح أو في الخلفية)
let authHooked = false;
export function askNotifyPermissionOnFirstTap() {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  // أول ما المستخدم يكون داخل بحسابه (أو يسجل دخول) نسجل جهازه
  if (!authHooked) {
    authHooked = true;
    supabase.auth.onAuthStateChange((_e, s) => {
      if (s?.user) setTimeout(subscribeToPush, 0);
    });
  }
  if (Notification.permission !== "default") return;
  const ask = () => {
    Notification.requestPermission()
      .then((p) => { if (p === "granted") subscribeToPush(); })
      .catch(() => {});
  };
  window.addEventListener("pointerdown", ask, { once: true });
}

export async function showSystemNotification(message?: string, tag?: string) {
  if (!message || typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  try {
    const reg = await navigator.serviceWorker?.ready;
    const opts = {
      body: message,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      dir: "rtl",
      lang: "ar",
      tag: tag || "app-notif-" + Date.now(),
      data: { url: location.pathname },
    } as NotificationOptions;
    if (reg) await reg.showNotification("أبطال الملاك 🔔", opts);
    else new Notification("أبطال الملاك 🔔", opts);
  } catch {}
}
