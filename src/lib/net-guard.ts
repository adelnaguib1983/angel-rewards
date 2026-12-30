// @ts-nocheck
// حماية البيانات المحفوظة لما النت يفصل أو يبقى ضعيف (الجزء 16)
// المشكلة: لما الطلب يفشل، قاعدة البيانات بترجّع «مفيش بيانات» بدل خطأ، فالتطبيق كان بيمسح المحفوظ ويحط مكانه فاضي (نقاط 0 وتبويبات فاضية)
import { onlineManager, replaceEqualDeep } from "@tanstack/react-query";

let lastFail = 0;
let installed = false;

export function netFailedRecently(ms = 5000) {
  return Date.now() - lastFail < ms;
}

/** بنراقب كل طلبات النت: أي طلب يفشل من غير ما يوصل للسيرفر = النت فاصل */
export function installNetGuard() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const original = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    try {
      return await original(input, init);
    } catch (e) {
      if (!(e && e.name === "AbortError")) {
        lastFail = Date.now();
        onlineManager.setOnline(false);
        window.dispatchEvent(new Event("abtal-net-fail"));
      }
      throw e;
    }
  };
}

/** لو الطلب فشل بسبب النت: نسيب البيانات القديمة زي ما هي وما نحطش مكانها فاضي */
export function keepOldDataOnNetFail(oldData: unknown, newData: unknown) {
  if (oldData !== undefined && netFailedRecently()) return oldData;
  return replaceEqualDeep(oldData, newData);
}