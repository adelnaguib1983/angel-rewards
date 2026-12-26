// @ts-nocheck -- زر النسخة الاحتياطية في لوحة المشرف (بيستخدم دالة export_backup)
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const SUMMARY_COLS = [
  ["full_name", "الاسم"], ["account_type", "النوع"], ["academic_year", "المرحلة"], ["class_name", "الفصل"],
  ["phone", "الموبايل"], ["phone2", "موبايل 2"], ["address", "العنوان"], ["birth_date", "تاريخ الميلاد"],
  ["status", "الحالة"], ["points_year", "نقاط السنة الخدمية"], ["points_total", "إجمالي النقاط"],
  ["balance", "الرصيد المتاح للهدايا"], ["servant_balance", "رصيد متجر الخدام"],
  ["gifts", "الهدايا المطلوبة"], ["joined", "تاريخ التسجيل"],
];

const cell = (v) => {
  if (v === null || v === undefined) return "";
  let s = typeof v === "object" ? JSON.stringify(v) : String(v);
  if (s.startsWith("data:") && s.length > 500) s = "[صورة — موجودة كاملة في ملف all-data]";
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const toCsv = (rows) =>
  "\uFEFF" + [
    SUMMARY_COLS.map((c) => cell(c[1])).join(","),
    ...rows.map((r) => SUMMARY_COLS.map((c) => cell(r[c[0]])).join(",")),
  ].join("\r\n");

const download = (name, content, type) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
};

export function BackupButton() {
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc("export_backup");
      if (error) throw error;
      const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
      const rows = (data?._summary ?? []).map((r) => ({
        ...r,
        account_type: r.account_type === "servant" ? "خادم" : "مخدوم",
      }));
      download(`abtal-summary-${date}.csv`, toCsv(rows), "text/csv;charset=utf-8");
      await new Promise((r) => setTimeout(r, 800));
      download(`abtal-all-data-${date}.json`, JSON.stringify(data), "application/json");
      toast.success(`تم تنزيل النسخة الاحتياطية (${rows.length} شخص)`);
    } catch (e) {
      toast.error("تعذر تنزيل النسخة: " + (e?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={run}
      disabled={busy}
      className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 px-3 py-2 text-xs font-extrabold text-emerald-900 shadow-sm transition hover:bg-emerald-100 disabled:opacity-60 dark:bg-emerald-950/40 dark:text-emerald-100 sm:text-sm"
    >
      {busy ? "⏳ جاري تجهيز النسخة..." : "💾 نسخة احتياطية"}
    </button>
  );
}