import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { isBioLocked } from "@/lib/biometric";
import { OccasionFx } from "@/components/ChurchOccasions";

function cachedUser() {
  try {
    const cached = localStorage.getItem("offline_cached_me");
    const parsed = cached ? JSON.parse(cached) : null;
    return parsed?.user ?? null;
  } catch {
    return null;
  }
}

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    // التطبيق مقفول بالبصمة (الجزء 16): يروح لصفحة الدخول يفتح ببصمته
    if (isBioLocked()) throw redirect({ to: "/auth" });
    // بدون نت: ندخل فورًا بالحساب المحفوظ بدل ما نستنى تجديد الجلسة (كان بيعلّق لحد 30 ثانية)
    const offlineUser = cachedUser();
    if (typeof navigator !== "undefined" && !navigator.onLine && offlineUser) {
      return { user: offlineUser };
    }
    // لو فيه حساب محفوظ ما نستناش أكتر من 4 ثواني (نت ضعيف)، ولو مفيش نستنى عادي
    const result: any = offlineUser
      ? await Promise.race([
          supabase.auth.getSession(),
          new Promise((resolve) => setTimeout(() => resolve({ data: { session: null } }), 4000)),
        ])
      : await supabase.auth.getSession();
    const session = result?.data?.session;
    if (!session?.user) {
      // السماح بالدخول إذا وُجد حساب مسجل في الكاش المحلي مسبقاً أثناء غياب الإنترنت
      if (offlineUser) return { user: offlineUser };
      throw redirect({ to: "/auth" });
    }
    return { user: session.user };
  },
  // OccasionFx: زينة وألوان المناسبات الكنسية فوق صفحات المخدومين والخدام والمشرف (الجزء 16)
  component: () => (
    <>
      <OccasionFx />
      <Outlet />
    </>
  ),
});