// إظهار الإشعار على شاشة الموبايل/الكمبيوتر (يعمل والتطبيق مفتوح أو في الخلفية)
export function askNotifyPermissionOnFirstTap() {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "default") return;
  const ask = () => { Notification.requestPermission().catch(() => {}); };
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
