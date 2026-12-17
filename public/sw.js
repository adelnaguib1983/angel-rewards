const CACHE_NAME = "angel-rewards-cache-v5";

// صفحات التطبيق الأساسية: بتتحفظ كلها علشان أي صفحة تفتح بدون نت
const PAGE_SHELLS = ["/", "/home", "/servant", "/admin", "/auth"];

// الملفات الأساسية لتشغيل واجهة التطبيق
const PRECACHE_ASSETS = [
  ...PAGE_SHELLS,
  "/manifest.webmanifest",
  "/favicon.png.jpeg",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-512.png.jpeg",
  "/icon-maskable-512.png",
  "/apple-touch-icon.png",
];

// خط التطبيق من جوجل (بيتحفظ علشان الكتابة تفضل بنفس الشكل بدون نت)
const FONT_CSS = "https://fonts.googleapis.com/css2?family=Baloo+Bhaijaan+2:wght@500;700;800&family=Cairo:wght@400;600;700&display=swap";

// استخراج أسماء ملفات /assets/ من أي نص (HTML أو JS)
function findAssets(text) {
  const out = new Set();
  for (const m of text.matchAll(/(?:\/|")assets\/([A-Za-z0-9_.\-]+\.(?:js|css))/g)) out.add("/assets/" + m[1]);
  for (const m of text.matchAll(/["'`]\.\/([A-Za-z0-9_.\-]+\.(?:js|css))["'`]/g)) out.add("/assets/" + m[1]);
  return [...out];
}

// بيحفظ كل ملفات الـ JS والـ CSS بتاعة التطبيق كله (كل الصفحات والتبويبات)
// مش بس ملفات الصفحة المفتوحة — ده سبب إن الصفحات كانت بتظهر "This page didn't load" بدون نت
async function cacheAllAssets(cache, startList) {
  const seen = new Set();
  let queue = [...startList];
  while (queue.length && seen.size < 400) {
    const batch = queue.filter((a) => !seen.has(a));
    queue = [];
    batch.forEach((a) => seen.add(a));
    await Promise.all(
      batch.map(async (a) => {
        try {
          let res = await cache.match(a);
          if (!res) {
            res = await fetch(a);
            if (!res || res.status !== 200) return;
            await cache.put(a, res.clone());
          }
          if (a.endsWith(".js")) {
            const js = await res.clone().text();
            queue.push(...findAssets(js).filter((x) => !seen.has(x)));
          }
        } catch (e) {}
      })
    );
  }
}

// بيحفظ الصفحة ومعاها كل ملفات التطبيق
async function cacheShell(cache, url, response) {
  try {
    const res = response || (await fetch(new Request(url, { cache: "reload" })));
    if (!res || res.status !== 200) return;
    await cache.put(url, res.clone());
    if (!(res.headers.get("content-type") || "").includes("text/html")) return;
    const html = await res.clone().text();
    await cacheAllAssets(cache, findAssets(html));
  } catch (e) {}
}

// عند تثبيت الـ Service Worker لأول مرة
self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all([
        ...PRECACHE_ASSETS.map((u) => cacheShell(cache, u)),
        fetch(FONT_CSS).then((r) => r.ok && cache.put(FONT_CSS, r)).catch(() => {}),
      ])
    )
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
    caches.open(CACHE_NAME).then(async (cache) => {
      const assets = [];
      await Promise.all(data.urls.map(async (u) => {
        try {
          const url = new URL(u, self.location.origin);
          if (url.origin !== self.location.origin || url.pathname.startsWith("/_serverFn")) return;
          if (PAGE_SHELLS.includes(url.pathname)) return cacheShell(cache, url.pathname);
          if (url.pathname.startsWith("/assets/")) return assets.push(url.pathname);
          const hit = await cache.match(url.href);
          if (!hit) await cache.add(url.href);
        } catch (e) {}
      }));
      await cacheAllAssets(cache, assets);
    })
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
  if (
    url.hostname.endsWith("supabase.co") ||
    url.hostname.endsWith("lovable.cloud") ||
    url.pathname.startsWith("/_serverFn") ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/__l5e/")
  ) {
    return;
  }

  // عند فتح الصفحات (HTML): من الإنترنت، وإن لم يتوفر أو اتأخر نأخذها من الكاش
  if (request.mode === "navigate") {
    const shell = shellFor(url.pathname);
    event.respondWith(
      fetchWithTimeout(request, 4000)
        .then((response) => {
          if (response && response.status === 200) {
            // مع كل فتح بالنت: نحفظ النسخة الجديدة ومعاها ملفات كل الصفحات (بعد أي نشر جديد)
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE_NAME).then((cache) => cacheShell(cache, url.pathname, copy)));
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
      caches.match(url.pathname).then((hit) =>
        hit ||
        fetch(request).then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(url.pathname, copy));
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