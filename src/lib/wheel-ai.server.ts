// ملف جديد: الاتصال بـ Gemini لتوليد أسئلة عجلة الحظ (يستخدم نفس مفتاح GEMINI_API_KEY الموجود)
const GEMINI_MODELS = ["gemini-3.5-flash", "gemini-3.8-flash", "gemini-3.5-flash-lite"];

const SECTOR_LABELS: Record<string, string> = {
  dogma: "لاهوت وعقيدة",
  rites: "طقس وألحان",
  bible: "كتاب مقدس",
  saints: "سير قديسين",
  history: "تاريخ الكنيسة",
  sacraments: "أسرار وأصوام",
};

export type WheelQ = { sector: string; question: string; options: string[]; correct: number };

const SCHEMA = {
  type: "OBJECT",
  required: ["questions"],
  properties: {
    questions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        required: ["sector", "question", "options", "correct"],
        properties: {
          sector: { type: "STRING", enum: Object.keys(SECTOR_LABELS) },
          question: { type: "STRING" },
          options: { type: "ARRAY", items: { type: "STRING" } },
          correct: { type: "INTEGER" },
        },
      },
    },
  },
};

export async function generateWheelBatch(input: { stage: string; sector: string; topic?: string; count: number }): Promise<WheelQ[]> {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) throw new Error("مفتاح GEMINI_API_KEY غير مهيأ في إعدادات البيئة.");

  const sectorText =
    input.sector === "mix"
      ? "وزّع الأسئلة بالتساوي على الأقسام: " + Object.entries(SECTOR_LABELS).map(([k, v]) => `${v} (${k})`).join("، ")
      : `كل الأسئلة من قسم ${SECTOR_LABELS[input.sector]} واكتب sector = ${input.sector}`;

  const prompt = [
    "أنت خادم مدارس أحد قبطي أرثوذكسي تعد أسئلة لعبة «عجلة الحظ» للأولاد.",
    `المرحلة الدراسية: ${input.stage}. اجعل مستوى الصعوبة مناسبًا لهذه المرحلة تمامًا.`,
    sectorText + ".",
    input.topic ? `ركّز على هذا الموضوع: ${input.topic}` : "",
    `اكتب بالضبط ${input.count} سؤالًا مختلفًا، كل سؤال له 3 أو 4 اختيارات قصيرة وإجابة صحيحة واحدة دقيقة عقائديًا.`,
    "correct هو رقم الإجابة الصحيحة داخل options يبدأ من 0، ونوّع مكانها. لا تكرر الأسئلة. لا تستخدم Markdown.",
  ].filter(Boolean).join("\n");

  const payload = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.7, responseMimeType: "application/json", responseSchema: SCHEMA },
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
    if (response?.status === 400 || response?.status === 403) throw new Error("مفتاح Gemini غير صالح أو تنقصه الصلاحية.");
    throw new Error(`تعذر توليد الأسئلة (${response?.status || 500}).`);
  }

  const json = await response.json();
  const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error("لم تصل استجابة صالحة من Gemini.");
  let parsed: { questions?: WheelQ[] };
  try { parsed = JSON.parse(raw); } catch { throw new Error("تعذر قراءة الأسئلة المولدة، حاول مرة أخرى."); }

  return (parsed.questions || [])
    .map((q) => {
      const options = (q.options || []).map((o) => String(o).trim()).filter(Boolean).slice(0, 4);
      const correct = Math.max(0, Math.min(options.length - 1, Number(q.correct) || 0));
      const sector = SECTOR_LABELS[q.sector] ? q.sector : input.sector === "mix" ? "bible" : input.sector;
      return { sector, question: String(q.question || "").trim().slice(0, 400), options, correct };
    })
    .filter((q) => q.question && q.options.length >= 2)
    .slice(0, input.count);
}