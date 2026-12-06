// ملف جديد: إظهار الإشعار على شاشة الموبايل (مثل تذكير الخدام الساعة 4)
export function askNotifyPermissionOnFirstTap() {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "default") return;
  const ask = () => { Notification.requestPermission().catch(() => {}); };
  window.addEventListener("pointerdown", ask, { once: true });
}

export async function showSystemNotification(message?: string) {
  if (!message || typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  try {
    const reg = await navigator.serviceWorker?.ready;
    const opts = { body: message, icon: "/icon-192.png.jpeg", badge: "/icon-192.png.jpeg", dir: "rtl", lang: "ar", tag: "app-notif-" + Date.now() } as NotificationOptions;
    if (reg) await reg.showNotification("أبطال الملاك 🔔", opts);
    else new Notification("أبطال الملاك 🔔", opts);
  } catch {}
}