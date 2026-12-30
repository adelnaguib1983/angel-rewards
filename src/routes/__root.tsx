import { QueryClient, onlineManager } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createIdbPersister } from "../lib/idb-persister";
const idbPersister = createIdbPersister();
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useState, useEffect, type ReactNode } from "react";


import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { installGlobalFx, fxMuted, setFxMuted } from "../lib/globalFx";
import { loadAcademicStages } from "../lib/app";
import { IosInstallHint } from "@/components/IosInstallHint";
import { InstallAppButton } from "@/components/InstallAppButton";
import { flushOfflineQueue } from "../lib/offline-queue";
import { toast } from "sonner";
function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "E3DADY_BANIN_ELMALAK" },
      { name: "description", content: "تطبيق تحفيزي لمدارس الأحد" },
      { name: "theme-color", content: "#0f1a2e" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
{ name: "mobile-web-app-capable", content: "yes" },
{ name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
{ name: "apple-mobile-web-app-title", content: "أبطال الملاك" },

      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@Lovable" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
         { rel: "icon", type: "image/png", href: "/icon-192.png" },
    { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },

      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Baloo+Bhaijaan+2:wght@500;700;800&family=Cairo:wght@400;600;700&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});
const THEME_BOOT = `(function(){try{var m=localStorage.getItem("abtal-theme-mode")||"night";var a=localStorage.getItem("abtal-theme-accent")||"gold";if(m==="auto"){var h=new Date().getHours();m=h>=6&&h<18?"day":"night";}var r=document.documentElement;r.dataset.mode=m;r.dataset.accent=a;r.style.colorScheme=m==="day"?"light":"dark";}catch(e){}})();`;
function RootShell({ children }: { children: ReactNode }) {
  return (
       <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
    // 1. حالة الاتصال: بنسأل السيرفر فعلاً كل 15 ثانية (الموبايل ممكن يقول إنه متصل والنت فاصل أو ضعيف)
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    let stopped = false;
    const apply = (v: boolean) => {
      if (stopped) return;
      setIsOnline(v);
      onlineManager.setOnline(v); // بدون نت: React Query يعرض البيانات المحفوظة ومايحاولش يجيب من السيرفر
    };
    const check = async () => {
      if (!navigator.onLine) return apply(false);
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 5000);
      try {
        await fetch(`${import.meta.env["VITE_SUPABASE_URL"]}/auth/v1/health?t=${Date.now()}`, {
          cache: "no-store",
          mode: "no-cors",
          signal: ctrl.signal,
        });
        apply(true);
      } catch {
        apply(false);
      } finally {
        clearTimeout(t);
      }
    };
    check();
    const onFail = () => apply(false);
    window.addEventListener("online", check);
    window.addEventListener("offline", check);
    window.addEventListener("abtal-net-fail", onFail);
    const timer = setInterval(check, 15000);
    return () => {
      stopped = true;
      clearInterval(timer);
      window.removeEventListener("online", check);
      window.removeEventListener("offline", check);
      window.removeEventListener("abtal-net-fail", onFail);
    };
  }, []);

  // 2. دالة التحقق من تسجيل الدخول (الأصلية) تظل كما هي
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  // 3. تسجيل الـ ServiceWorker (الأصلية)
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch((err) => {
        console.warn("فشل تسجيل ServiceWorker:", err);
      });

      // حفظ كل ملفات التطبيق اللي اتحملت قبل تشغيل الـ ServiceWorker علشان يفتح بدون نت
      navigator.serviceWorker.ready.then((reg) => {
        const urls = performance.getEntriesByType("resource")
          .map((e) => e.name)
          .filter((u) => u.startsWith(location.origin) && !u.includes("/_serverFn"));
        reg.active?.postMessage({ type: "WARM", urls: [location.pathname, ...urls] });
      }).catch(() => {});
    }
  }, []);

  // 3-ب. رفع العمليات المحفوظة بدون إنترنت فور عودة الشبكة
  useEffect(() => {
    const run = () =>
      flushOfflineQueue().then((n) => {
        if (n > 0) {
          toast.success(`تم رفع ${n} عملية محفوظة من وقت انقطاع النت ✅`);
          queryClient.invalidateQueries();
        }
      });
    run();
    window.addEventListener("online", run);
    return () => window.removeEventListener("online", run);
  }, [queryClient]);
  // 5. المؤثرات البصرية والصوتية لكل أنشطة التطبيق + تحميل المراحل الدراسية
  const [fxOff, setFxOff] = useState(false);
  const [, setStagesReady] = useState(0);
  useEffect(() => {
    installGlobalFx();
    setFxOff(fxMuted());
    loadAcademicStages().then(() => setStagesReady((x) => x + 1)).catch(() => {});
  }, []);
  return (
       <PersistQueryClientProvider client={queryClient} persistOptions={{ persister: idbPersister, maxAge: 1000 * 60 * 60 * 24 * 30, buster: "idb-v1" }}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <Toaster position="top-center" richColors />
      <IosInstallHint />
      <InstallAppButton />
      <button type="button" onClick={() => { const n = !fxOff; setFxOff(n); setFxMuted(n); }} aria-label="المؤثرات الصوتية" className="fixed bottom-20 left-3 z-50 grid h-10 w-10 place-items-center rounded-full border-2 border-border bg-card text-lg shadow-lg">
        {fxOff ? "🔇" : "🔊"}
      </button>
      {/* 4. شريط التنبيه عند انقطاع الإنترنت يوضع هنا في النهاية قبل إغلاق الـ Provider */}
      {!isOnline && (
        <div className="fixed bottom-0 inset-x-0 z-50 bg-amber-600 text-white text-xs font-bold text-center py-1.5 shadow-lg">
          ⚠️ أنت تعمل حالياً دون اتصال بالإنترنت — يتم حفظ بياناتك محلياً وستُرفع تلقائياً فور عودة الشبكة.
        </div>
      )}
       </PersistQueryClientProvider>
  );
}
