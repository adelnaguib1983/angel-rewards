// ملف جديد: دالة السيرفر لتوليد أسئلة عجلة الحظ من Gemini (للمشرف فقط)
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const inputSchema = z.object({
  stage: z.string().min(1).max(60),
  sector: z.enum(["mix", "dogma", "rites", "bible", "saints", "history", "sacraments"]),
  topic: z.string().max(2000).optional(),
  count: z.number().int().min(1).max(25), // الدفعة الواحدة 25 سؤال، والواجهة تكرر حتى 200
});

export const generateWheelQuestions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => inputSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("هذه الميزة للمشرف فقط");
    const { generateWheelBatch } = await import("./wheel-ai.server");
    return await generateWheelBatch({
      stage: data.stage,
      sector: data.sector,
      count: data.count,
      ...(data.topic === undefined ? {} : { topic: data.topic }),
    });
  });