// scripts/weekly-backup.mjs — بيسحب نسخة من بيانات الخدمة ويجهزها للإيميل
import { mkdirSync, writeFileSync, appendFileSync } from "node:fs";

const { SUPABASE_URL, SUPABASE_KEY, BACKUP_EMAIL, BACKUP_PASSWORD, GITHUB_ENV } = process.env;
for (const [k, v] of Object.entries({ SUPABASE_URL, SUPABASE_KEY, BACKUP_EMAIL, BACKUP_PASSWORD })) {
  if (!v) throw new Error(`Missing secret: ${k}`);
}
const base = SUPABASE_URL.replace(/\/+$/, "");

const login = await fetch(`${base}/auth/v1/token?grant_type=password`, {
  method: "POST",
  headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
  body: JSON.stringify({ email: BACKUP_EMAIL, password: BACKUP_PASSWORD }),
});
if (!login.ok) throw new Error(`Login failed: ${login.status}`);
const { access_token } = await login.json();

const res = await fetch(`${base}/rest/v1/rpc/export_backup`, {
  method: "POST",
  headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
  body: "{}",
});
if (!res.ok) throw new Error(`Export failed: ${res.status} ${(await res.text()).slice(0, 300)}`);
const data = await res.json();

const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
const out = "backup";
mkdirSync(out, { recursive: true });

const cell = (v) => {
  if (v === null || v === undefined) return "";
  let s = typeof v === "object" ? JSON.stringify(v) : String(v);
  if (s.startsWith("data:") && s.length > 500) s = "[صورة — موجودة كاملة في all-data.json]";
  if (s.length > 30000) s = s.slice(0, 30000) + "…";
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCsv = (rows, cols, headers = cols) =>
  "\uFEFF" + [headers.map(cell).join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n");

const summary = data._summary ?? [];
const sumCols = [
  ["full_name", "الاسم"], ["account_type", "النوع"], ["academic_year", "المرحلة"], ["class_name", "الفصل"],
  ["phone", "الموبايل"], ["phone2", "موبايل 2"], ["address", "العنوان"], ["birth_date", "تاريخ الميلاد"],
  ["status", "الحالة"], ["points_year", "نقاط السنة الخدمية"], ["points_total", "إجمالي النقاط"],
  ["balance", "الرصيد المتاح للهدايا"], ["servant_balance", "رصيد متجر الخدام"],
  ["gifts", "الهدايا المطلوبة"], ["joined", "تاريخ التسجيل"],
];
const sumRows = summary.map((r) => ({ ...r, account_type: r.account_type === "servant" ? "خادم" : "مخدوم" }));
writeFileSync(`${out}/00-ملخص-الأعضاء-والنقاط-والهدايا.csv`, toCsv(sumRows, sumCols.map((c) => c[0]), sumCols.map((c) => c[1])));

let tables = 0;
for (const [name, rows] of Object.entries(data)) {
  if (name === "_summary" || !Array.isArray(rows)) continue;
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  writeFileSync(`${out}/${name}.csv`, toCsv(rows, cols));
  tables++;
}
writeFileSync(`${out}/all-data.json`, JSON.stringify(data));

const members = summary.filter((r) => r.account_type !== "servant").length;
const servants = summary.length - members;
const totalPts = summary.reduce((s, r) => s + (Number(r.points_total) || 0), 0);
const pendingGifts = (data.redemptions ?? []).filter((r) => r.status === "pending").length;
writeFileSync(`${out}/summary.html`, `<div dir="rtl" style="font-family:Tahoma,Arial;font-size:15px">
<h2>📦 النسخة الاحتياطية الأسبوعية — ${date}</h2>
<ul>
<li>المخدومين: <b>${members}</b></li>
<li>الخدام: <b>${servants}</b></li>
<li>إجمالي النقاط: <b>${totalPts}</b></li>
<li>طلبات هدايا مستنية: <b>${pendingGifts}</b></li>
<li>عدد الجداول في الملف: <b>${tables}</b></li>
</ul>
<p>الملف المرفق فيه ملف «00-ملخص» يتفتح على Excel، وملف لكل جدول، وملف all-data.json فيه كل حاجة كاملة.</p>
</div>`);

if (GITHUB_ENV) appendFileSync(GITHUB_ENV, `BACKUP_DATE=${date}\n`);
console.log(`OK: ${summary.length} people, ${tables} tables`);