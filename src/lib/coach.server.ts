// رسالة المدرب الأسبوعية — بقت على Gemini بنفس مفتاح GEMINI_API_KEY (مش بتسحب من رصيد Lovable)
const GEMINI_MODELS = ["gemini-3.5-flash", "gemini-3.8-flash", "gemini-3.5-flash-lite"];

export async function generateCoachMessage(input: { name: string; activities: string[]; verse: string; notes: string }) {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) throw new Error("مفتاح GEMINI_API_KEY غير مهيأ في إعدادات البيئة.");

  const system =
    "أنت خادم محب في مدارس الأحد القبطية الأرثوذكسية تكتب لفتى عمره ١١–١٤ سنة. اكتب بالعربية البسيطة الدافئة. " +
    "أخرج بالضبط قسمين بهذا الشكل:\nرسالة: (٣–٤ جمل تشجيع شخصية مرتبطة بأنشطته والآية إن وُجدت)\nهدف الأسبوع القادم: (هدف روحي عملي واحد محدد وقابل للقياس، جملة أو جملتان)\n" +
    "لا تستخدم Markdown. لا تذكر أنك ذكاء اصطناعي.";
  const prompt = `الاسم: ${input.name}\nالأنشطة التي أنجزها هذا الأسبوع: ${input.activities.join("، ") || "لا شيء بعد"}\nالآية التي أثرت فيه: ${input.verse || "لم يكتب"}\nملاحظاته: ${input.notes || "لا يوجد"}`;

  const payload = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.8 },
  };

  let response: Response | null = null;
  for (const model of GEMINI_MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (response.ok) break;
        if (response.status === 503 || response.status === 429) { await new Promise((r) => setTimeout(r, 2000)); continue; }
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
    if (response?.ok) break;
  }
  if (!response || !response.ok) {
    if (response?.status === 429) throw new Error("تم تجاوز حد طلبات Gemini مؤقتًا. انتظر دقيقة وحاول مرة أخرى.");
    throw new Error(`تعذر كتابة الرسالة (${response?.status || 500}).`);
  }

  const json = await response.json();
  const text: string = (json?.candidates?.[0]?.content?.parts || []).map((p: { text?: string }) => p.text || "").join("");
  if (!text) throw new Error("لم تصل استجابة صالحة من Gemini.");
  const [msgPart, goalPart] = text.split(/هدف الأسبوع القادم\s*:/);
  return {
    message: (msgPart ?? "").replace(/^\s*رسالة\s*:/, "").trim(),
    goal: (goalPart ?? "").trim(),
  };
}