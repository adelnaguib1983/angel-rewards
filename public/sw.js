const CACHE_NAME = "angel-rewards-cache-v4";

// صفحات التطبيق الأساسية: بتتحفظ كلها علشان أي صفحة تفتح بدون نت
const PAGE_SHELLS = ["/", "/home", "/servant", "/admin", "/auth"];

// الملفات الأساسية لتشغيل واجهة التطبيق
const PRECACHE_ASSETS = [
  ...PAGE_SHELLS,
  "/manifest.webmanifest",
  "/favicon.png.jpeg",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/apple-touch-icon.png"
];

// بيحفظ الصفحة ومعاها كل ملفات الـ JS والـ CSS اللي جواها
async function cacheShell(cache, url) {
  try {
    const res = await fetch(new Request(url, { cache: "reload" }));
    if (!res || res.status !== 200) return;
    await cache.put(url, res.clone());
    if (!(res.headers.get("content-type") || "").includes("text/html")) return;
    const html = await res.text();
    const assets = [...html.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
    await Promise.all(assets.map((a) => cache.match(a).then((hit) => hit || cache.add(a)).catch(() => {})));
  } catch (e) {}
}

// عند تثبيت الـ Service Worker لأول مرة
self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => Promise.all(PRECACHE_ASSETS.map((u) => cacheShell(cache, u))))
  );
});

// تنظيف النسخ القديمة عند التحديث
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((key) => (key !== CACHE_NAME ? caches.delete(key) : undefined)))
    ).then(() => self.clients.claim())
  );
});

// الصفحة بتبعت قايمة الملفات اللي اتحملت قبل تشغيل الـ Service Worker علشان تتحفظ
self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type !== "WARM" || !Array.isArray(data.urls)) return;
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(data.urls.map(async (u) => {
        try {
          const url = new URL(u, self.location.origin);
          if (url.origin !== self.location.origin || url.pathname.startsWith("/_serverFn")) return;
          if (PAGE_SHELLS.includes(url.pathname)) return cacheShell(cache, url.pathname);
          const hit = await cache.match(url.href);
          if (!hit) await cache.add(url.href);
        } catch (e) {}
      }))
    )
  );
});

// فتح الصفحة من الإنترنت بحد أقصى 4 ثواني، وبعدها من المحفوظ (علشان النت الضعيف مايعلّقش التطبيق)
function fetchWithTimeout(request, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    fetch(request).then((r) => { clearTimeout(t); resolve(r); }, (e) => { clearTimeout(t); reject(e); });
  });
}

function shellFor(pathname) {
  if (pathname.startsWith("/servant")) return "/servant";
  if (pathname.startsWith("/admin")) return "/admin";
  if (pathname.startsWith("/home")) return "/home";
  if (pathname.startsWith("/auth")) return "/auth";
  return "/";
}

// التعامل مع طلبات الشبكة
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  // لا نتدخل في طلبات قاعدة البيانات ودوال السيرفر (البيانات بتتحفظ في IndexedDB من التطبيق نفسه)
  if (url.hostname.endsWith("supabase.co") || url.pathname.startsWith("/_serverFn") || url.pathname.startsWith("/api/")) {
    return;
  }

  // عند فتح الصفحات (HTML): من الإنترنت، وإن لم يتوفر أو اتأخر نأخذها من الكاش
  if (request.mode === "navigate") {
    const shell = shellFor(url.pathname);
    event.respondWith(
      fetchWithTimeout(request, 4000)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(url.pathname, copy));
          }
          return response;
        })
        .catch(async () => {
          return (
            (await caches.match(url.pathname)) ||
            (await caches.match(shell)) ||
            (await caches.match("/")) ||
            new Response("<meta charset='utf-8'><h3 dir='rtl' style='font-family:sans-serif;text-align:center;margin-top:40px'>أنت تعمل بدون اتصال بالإنترنت — افتح التطبيق مرة وانت متصل علشان يتحفظ</h3>", {
              headers: { "Content-Type": "text/html; charset=utf-8" },
            })
          );
        })
    );
    return;
  }

  // ملفات التطبيق (/assets/...) أسماؤها بتتغير مع كل نشر: من المحفوظ أولاً
  if (url.origin === self.location.origin && url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.match(request).then((hit) =>
        hit ||
        fetch(request).then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return res;
        })
      )
    );
    return;
  }

  // باقي الملفات والوسائط والخطوط: إرجاع المحفوظ فوراً وتحديثه في الخلفية
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      const fetchPromise = fetch(request)
        .then((networkResponse) => {
          if (networkResponse && (networkResponse.status === 200 || networkResponse.type === "opaque")) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        })
        .catch(() => cachedResponse || Response.error());
      return cachedResponse || fetchPromise;
    })
  );
});

// استقبال إشعار من السيرفر (Web Push) حتى لو التطبيق مقفول
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data && event.data.text() }; }
  event.waitUntil(
    self.registration.showNotification(data.title || "أبطال الملاك 🔔", {
      body: data.body || "",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      dir: "rtl",
      lang: "ar",
      data: { url: data.url || "/" },
      tag: data.tag || undefined,
    })
  );
});

// فتح التطبيق عند الضغط على الإشعار
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) { if ("focus" in c) return c.focus(); }
      return self.clients.openWindow(url);
    })
  );
});