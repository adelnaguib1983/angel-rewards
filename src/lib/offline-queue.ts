// طابور عام للعمليات التي تتم بدون إنترنت — تُحفظ على الجهاز وتُرفع تلقائيًا عند عودة الشبكة
import { supabase } from "@/integrations/supabase/client";

const KEY = "offline-write-queue-v1";

type QueuedInsert = { id: string; table: string; row: Record<string, unknown>; at: number };

function read(): QueuedInsert[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
function write(list: QueuedInsert[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* المساحة ممتلئة */ }
}

export function isOffline() {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

export function offlineQueueSize() {
  return typeof window === "undefined" ? 0 : read().length;
}

/** يحفظ عملية إضافة صف في الطابور المحلي */
export function queueOfflineInsert(table: string, row: Record<string, unknown>) {
  const list = read();
  list.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, table, row, at: Date.now() });
  write(list);
}

let flushing = false;
/** يرفع كل العمليات المحفوظة؛ يرجّع عدد ما تم رفعه بنجاح */
export async function flushOfflineQueue(): Promise<number> {
  if (flushing || isOffline() || typeof window === "undefined") return 0;
  flushing = true;
  let done = 0;
  try {
    const remaining: QueuedInsert[] = [];
    for (const item of read()) {
      const { error } = await (supabase as any).from(item.table).insert(item.row);
      // التكرار (تم تسجيله من قبل) يعتبر نجاحًا حتى لا يعلق في الطابور
      if (!error || /duplicate|unique/i.test(error.message)) done++;
      else if (/fetch|network|Failed/i.test(error.message)) remaining.push(item);
      // أي خطأ آخر (صلاحيات/بيانات خاطئة) يُحذف من الطابور حتى لا يتكرر للأبد
    }
    write(remaining);
  } finally {
    flushing = false;
  }
  return done;
}
