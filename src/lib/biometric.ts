// @ts-nocheck
// الدخول بالبصمة (الجزء 16): بصمة الصباع أو الوش أو قفل الشاشة بتاع الموبايل
// البصمة بتتأكد على الجهاز نفسه وما بتطلعش منه. الجلسة بتفضل محفوظة، و«خروج» بيقفل التطبيق بدل ما يمسح الدخول
const BIO_KEY = "abtal-bio";
const LOCK_KEY = "abtal-bio-locked";
const LATER_KEY = "abtal-bio-later";

type BioInfo = { credId: string; email: string; name: string };

const toB64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const rand = (n: number) => crypto.getRandomValues(new Uint8Array(n));

export function bioInfo(): BioInfo | null {
  try { return JSON.parse(localStorage.getItem(BIO_KEY) || "null"); } catch { return null; }
}

/** الجهاز فيه بصمة أو قفل شاشة يقدر يستخدمه؟ */
export async function bioAvailable(): Promise<boolean> {
  try {
    return typeof window !== "undefined" && !!window.PublicKeyCredential &&
      (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
  } catch { return false; }
}

/** تفعيل البصمة على الجهاز ده (لازم يتنادى من ضغطة زرار) */
export async function enableBio(email: string, name: string) {
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge: rand(32),
      rp: { name: "أبطال الملاك" },
      user: { id: rand(16), name: email, displayName: name || email },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
      timeout: 60000,
      attestation: "none",
    },
  });
  if (!cred) throw new Error("لم يتم تفعيل البصمة");
  localStorage.setItem(BIO_KEY, JSON.stringify({ credId: toB64(cred.rawId), email, name }));
  localStorage.removeItem(LATER_KEY);
}

/** طلب البصمة: بيرجع true لو البصمة اتطابقت */
export async function verifyBio(): Promise<boolean> {
  const info = bioInfo();
  if (!info) return false;
  const res = await navigator.credentials.get({
    publicKey: {
      challenge: rand(32),
      allowCredentials: [{ type: "public-key", id: fromB64(info.credId), transports: ["internal", "hybrid"] }],
      userVerification: "required",
      timeout: 60000,
    },
  });
  return !!res;
}

/** قفل التطبيق (بدل الخروج) ونفتكر الصفحة اللي كان فيها */
export function lockApp(path = "/home") { try { localStorage.setItem(LOCK_KEY, path || "/home"); } catch {} }
export function unlockApp() { try { localStorage.removeItem(LOCK_KEY); } catch {} }
export function isBioLocked() { try { return !!localStorage.getItem(LOCK_KEY) && !!bioInfo(); } catch { return false; } }
export function lockedPath() { try { return localStorage.getItem(LOCK_KEY) || "/home"; } catch { return "/home"; } }
export function forgetBio() { try { localStorage.removeItem(BIO_KEY); localStorage.removeItem(LOCK_KEY); } catch {} }

/** «مش دلوقتي»: نسأل تاني بعد 7 أيام */
export function bioLater() { try { localStorage.setItem(LATER_KEY, String(Date.now())); } catch {} }
export function bioAskedRecently() {
  try { return Date.now() - Number(localStorage.getItem(LATER_KEY) || 0) < 7 * 86400000; } catch { return false; }
}