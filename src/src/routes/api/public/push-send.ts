// @ts-nocheck
// ملف جديد: src/routes/api/public/push-send.ts
// قاعدة البيانات بتنادي العنوان ده مع كل إشعار جديد، وهو بيبعته لأجهزة صاحبه حتى لو التطبيق مقفول
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/push-send")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env.PUSH_HOOK_SECRET;
        if (!secret || request.headers.get("x-push-secret") !== secret) {
          return new Response("forbidden", { status: 403 });
        }

        const body = await request.json().catch(() => ({}));
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { sendWebPush } = await import("@/lib/webpush.server");

        // مين يستلم الإشعار
        let userIds: string[] = [];
        if (body.target === "user" && body.user_id) {
          userIds = [body.user_id];
        } else if (body.target === "admins") {
          const { data } = await supabaseAdmin.from("user_roles").select("user_id").eq("role", "admin");
          userIds = (data ?? []).map((r) => r.user_id);
        }
        if (!userIds.length) return Response.json({ sent: 0 });

        const { data: subs } = await supabaseAdmin
          .from("push_subscriptions")
          .select("id, endpoint, p256dh, auth")
          .in("user_id", userIds);
        if (!subs?.length) return Response.json({ sent: 0 });

        const isAdmin = body.target === "admins";
        const payload = JSON.stringify({
          title: "أبطال الملاك 🔔",
          body: body.message ?? "",
          url: isAdmin ? "/admin" : "/home",
          // نفس الـ tag اللي التطبيق بيستخدمه وهو مفتوح، علشان الإشعار مايتكررش
          tag: (isAdmin ? "admin-notif-" : "notif-") + body.id,
        });

        let sent = 0;
        const dead: string[] = [];
        await Promise.all(
          subs.map(async (s) => {
            try {
              const res = await sendWebPush(s, payload);
              if (res.status === 404 || res.status === 410) dead.push(s.id); // الجهاز لغى الاشتراك
              else if (res.ok) sent++;
              else console.error("push rejected", res.status, await res.text());
            } catch (e) {
              console.error("push failed", e);
            }
          }),
        );
        if (dead.length) await supabaseAdmin.from("push_subscriptions").delete().in("id", dead);

        return Response.json({ sent, removed: dead.length });
      },
    },
  },
});
