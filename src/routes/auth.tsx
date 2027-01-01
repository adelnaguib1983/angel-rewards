// @ts-nocheck -- strict index/optional checks relaxed for this screen; runtime guarded
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ACADEMIC_YEARS, signOut } from "@/lib/app";
import { useQueryClient } from "@tanstack/react-query";
import { bioInfo, forgetBio, isBioLocked, lockedPath, unlockApp, verifyBio } from "@/lib/biometric";

type AuthMode = "in" | "up" | "admin" | "forgot" | "new_church";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول | أبطال الإيمان" },
      { name: "description", content: "سجّل دخولك أو أنشئ حسابًا جديدًا في أبطال الإيمان." },
      { property: "og:title", content: "تسجيل الدخول | أبطال الإيمان" },
      { property: "og:description", content: "انضم إلى أبطال الإيمان." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const [mode, setMode] = useState<AuthMode>("in");
  const [role, setRole] = useState<"member" | "servant">("member");
  const servant = role === "servant";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [cls, setCls] = useState("");
  const [year, setYear] = useState("");
  const [birth, setBirth] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [confessionFather, setConfessionFather] = useState("");

  const [churchCode, setChurchCode] = useState("");
  const [newChurchName, setNewChurchName] = useState("");

  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<"" | "signup" | "reset">("");
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [bio, setBio] = useState<any>(null);
  useEffect(() => { if (isBioLocked()) setBio(bioInfo()); }, []);
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedChurchCode = churchCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "up") {
        if (!name.trim()) throw new Error("الاسم بالكامل إجباري");
        if (!phone.trim() || !/^01[0125][0-9]{8}$/.test(phone.trim())) {
          throw new Error("رقم الموبايل غير صحيح (يجب أن يبدأ بـ 01 ويتكون من 11 رقماً)");
        }
        if (!address.trim()) throw new Error("العنوان إجباري");
        if (!birth) throw new Error("تاريخ الميلاد إجباري");
        if (!confessionFather.trim()) throw new Error("اسم أب الاعتراف إجباري");

        if (!normalizedChurchCode) throw new Error("كود الخدمة أو الكنيسة إجباري");

        const d = new Date(birth);
        const age = (Date.now() - d.getTime()) / (365.25 * 864e5);
        if (isNaN(age)) throw new Error("تاريخ الميلاد غير صالح");

        if (servant) {
          if (age < 18 || age > 100) {
            throw new Error("تاريخ ميلاد الخادم غير صحيح (العمر بين 18 و 100 سنة)");
          }
        } else {
          if (age < 5 || age > 30) {
            throw new Error("تاريخ ميلاد المخدوم غير صحيح (العمر بين 5 و 30 سنة)");
          }
          if (!year) throw new Error("يرجى اختيار المرحلة الدراسية");
        }

                const { data: churchName, error: codeErr } = await supabase.rpc("check_church_code", { _code: normalizedChurchCode });
        if (codeErr) throw codeErr;
        if (!churchName) throw new Error("كود الخدمة غير صحيح، اطلبه من أمين خدمتك");

        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: name.trim(),
              phone: phone.trim(),
              birth_date: birth,
              address: address.trim(),
              confession_father: confessionFather.trim(),

              account_type: servant ? "servant" : "member",
              academic_year: servant ? undefined : year,
              class_name: servant ? undefined : cls.trim(),
              church_code: normalizedChurchCode,
            },
          },
        });

        if (error) throw error;
        if (data.session) {
          navigate({ to: servant ? "/servant" : "/home" });
          return;
        }
        setSent("signup");
      } else if (mode === "new_church") {
        if (!name.trim()) throw new Error("اسم أمين الخدمة أو الكاهن إجباري");
        if (!newChurchName.trim()) throw new Error("اسم الخدمة أو الكنيسة إجباري");
        if (!normalizedChurchCode) {
          throw new Error("كود الخدمة بالإنجليزية إجباري (مثال: ST-GEORGE)");
        }
                if (!/^01[0125][0-9]{8}$/.test(phone.trim())) {
          throw new Error("رقم الموبايل غير صحيح (يجب أن يبدأ بـ 01 ويتكون من 11 رقماً)");
        }
        if (normalizedChurchCode.length < 3) throw new Error("كود الخدمة لازم يكون 3 حروف أو أرقام على الأقل");
        const { data: usedBy } = await supabase.rpc("check_church_code", { _code: normalizedChurchCode });
        if (usedBy) throw new Error("كود الخدمة ده مستخدم، اختار كود تاني");

        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: name.trim(),
              phone: phone.trim(),
              new_church_name: newChurchName.trim(),
              church_code: normalizedChurchCode,
            },
          },
        });
        if (error) throw error;

        if (!data.session) {
          toast.success(`تم إنشاء الخدمة ✅ كود الانضمام: ${normalizedChurchCode}. أكّد بريدك الإلكتروني وبعدين ادخل من «🛡️ مشرف».`);
          setSent("signup");
          return;
                }
        toast.success(`تم إنشاء الخدمة بنجاح ✅ كود الانضمام: ${normalizedChurchCode}`);
        navigate({ to: "/admin" });

      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        // البصمة (الجزء 16): لو دخل بحساب تاني نلغي البصمة القديمة، ونفك القفل
        const savedBio = bioInfo();
        if (savedBio && savedBio.email !== normalizedEmail) forgetBio();
        unlockApp();
        setSent("reset");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) throw error;

        if (mode === "admin") {
          const { data: roles } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", data.user.id);
          if (!roles?.some((r) => r.role === "admin")) {
            await supabase.auth.signOut();
            throw new Error("هذا الحساب ليس لديه صلاحية مشرف");
          }
          navigate({ to: "/admin" });
        } else if (servant) {
          const [{ data: prof }, { data: roles }] = await Promise.all([
            supabase.from("profiles").select("account_type").eq("id", data.user.id).maybeSingle(),
            supabase.from("user_roles").select("role").eq("user_id", data.user.id),
          ]);
          if (prof?.account_type !== "servant" && !roles?.some((r) => r.role === "admin")) {
            await supabase.auth.signOut();
            throw new Error("هذا الحساب ليس حساب خادم");
          }
          navigate({ to: "/servant" });
        } else {
          navigate({ to: "/home" });
        }
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const titles: Record<AuthMode, string> = {
    in: servant ? "أهلاً يا جبار البأس 🙏" : "أهلاً يا بطل 👋",
    up: servant ? "تسجيل خادم جديد 📘" : "انضم للأبطال ⚡",
    admin: "دخول المشرف 🛡️",
    forgot: "نسيت كلمة المرور؟ 🔑",
    new_church: "تسجيل خدمة جديدة ⛪",
  };

  const switchTo = (m: AuthMode) => {
    setMode(m);
    setSent("");
  };
  // الدخول بالبصمة (الجزء 16): لو التطبيق مقفول بالبصمة نعرض زرار البصمة بدل الإيميل والباسورد
  if (bio) {
    const unlockWithBio = async () => {
      setBusy(true);
      try {
        const ok = await verifyBio();
        if (!ok) throw new Error();
        const { data } = await supabase.auth.getSession();
        if (!data.session && navigator.onLine) {
          forgetBio();
          setBio(null);
          toast.error("انتهت الجلسة — ادخل بالإيميل والباسورد مرة واحدة وفعّل البصمة تاني");
          return;
        }
        const path = lockedPath();
        unlockApp();
        navigate({ to: path, replace: true });
      } catch {
        toast.error("البصمة ماتطابقتش، جرّب تاني");
      } finally {
        setBusy(false);
      }
    };
    const switchAccount = async () => {
      forgetBio();
      await signOut(qc);
      setBio(null);
    };
    return (
      <main className="stage-member flex min-h-screen items-center justify-center px-4 py-10">
        <div className="pop float-in w-full max-w-md overflow-hidden rounded-3xl border-2 border-border bg-card p-7 text-center">
          <div className="stage-bar -mx-7 -mt-7 mb-5 h-2" />
          <div className="text-6xl">🔐</div>
          <h1 className="mt-3 text-2xl font-extrabold">أهلاً يا {bio.name?.split(" ")[0] || "بطل"} 👋</h1>
          <p className="mt-2 text-sm text-muted-foreground">افتح التطبيق ببصمتك</p>
          <button
            type="button"
            disabled={busy}
            onClick={unlockWithBio}
            className="pop mt-6 w-full rounded-2xl bg-primary py-4 text-lg font-extrabold text-primary-foreground disabled:opacity-60"
          >
            {busy ? "..." : "👆 الدخول بالبصمة"}
          </button>
          <button type="button" onClick={switchAccount} className="mt-4 text-sm font-bold text-muted-foreground underline">
            الدخول بحساب تاني (إيميل وباسورد)
          </button>
        </div>
      </main>
    );
  }
  return (
    <main
      className={`${
        mode === "admin" ? "stage-admin" : servant ? "stage-servant" : "stage-member"
      } flex min-h-screen items-center justify-center px-4 py-10`}
    >
      <div className="pop float-in w-full max-w-md overflow-hidden rounded-3xl border-2 border-border bg-card p-7">
        <div className="stage-bar -mx-7 -mt-7 mb-5 h-2" />
        <Link to="/" className="text-sm text-muted-foreground">← الرئيسية</Link>

        {mode !== "forgot" && mode !== "new_church" && (
          <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl bg-muted p-1">
            <button
              type="button"
              onClick={() => {
                setRole("member");
                switchTo(mode === "admin" ? "in" : mode);
              }}
              className={`rounded-xl py-2 text-sm font-bold transition ${
                mode !== "admin" && !servant ? "bg-primary text-primary-foreground pop" : ""
              }`}
            >
              🦁 مخدوم
            </button>
            <button
              type="button"
              onClick={() => {
                setRole("servant");
                switchTo(mode === "admin" ? "in" : mode);
              }}
              className={`rounded-xl py-2 text-sm font-bold transition ${
                mode !== "admin" && servant ? "bg-sky text-primary-foreground pop" : ""
              }`}
            >
              📘 خادم
            </button>
            <button
              type="button"
              onClick={() => switchTo("admin")}
              className={`rounded-xl py-2 text-sm font-bold transition ${
                mode === "admin" ? "bg-secondary text-secondary-foreground pop" : ""
              }`}
            >
              🛡️ مشرف
            </button>
          </div>
        )}

        <h1 className="mt-3 text-3xl font-extrabold">{titles[mode]}</h1>

        {sent ? (
          <div className="mt-6 rounded-2xl bg-muted p-5 text-center">
            <div className="text-5xl">📬</div>
            {sent === "signup" ? (
              <>
                <p className="mt-3 font-bold">تم إرسال طلب التسجيل.</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  سجّل دخولك، وسيتم تفعيل حسابك بعد موافقة المشرف.
                </p>
              </>
            ) : (
              <p className="mt-3 font-bold">أرسلنا رابط تغيير كلمة المرور إلى بريدك.</p>
            )}
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === "up" && (
              <>
                <div>
                  <Label>الاسم بالكامل *</Label>
                  <Input
                    required
                    placeholder="الاسم ثلاثي أو رباعي"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                {!servant && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>العام الدراسي *</Label>
                      <select
                        required
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                        className="h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm"
                      >
                        <option value="" className="bg-card">اختر المرحلة</option>
                        {ACADEMIC_YEARS.map((y) => (
                          <option key={y} className="bg-card">{y}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <Label>الفصل</Label>
                      <Input
                        value={cls}
                        onChange={(e) => setCls(e.target.value)}
                        placeholder="اسم الفصل (اختياري)"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>تاريخ الميلاد *</Label>
                    <Input
                      type="date"
                      required
                      value={birth}
                      onChange={(e) => setBirth(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>الموبايل *</Label>
                    <Input
                      dir="ltr"
                      inputMode="numeric"
                      required
                      maxLength={11}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                      placeholder="01012345678"
                    />
                  </div>
                </div>

                <div>
                  <Label>العنوان بالكامل *</Label>
                  <Input
                    required
                    maxLength={200}
                    placeholder="الشارع، المنطقة، رقم العقار"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
<div>
  <Label>أب الاعتراف 🙏 *</Label>
  <Input
    required
    maxLength={100}
    placeholder="مثال: أبونا يوحنا"
    value={confessionFather}
    onChange={(e) => setConfessionFather(e.target.value)}
  />
</div>

                <div>
                  <Label>كود الخدمة أو الكنيسة ⛪ *</Label>
                  <Input
                    dir="ltr"
                    required
                    placeholder="مثال: RASHI-01 أو الكود المستلم من خادمك"
                    value={churchCode}
                    onChange={(e) => setChurchCode(e.target.value.toUpperCase())}
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    اطلب كود الخدمة من أمين خدمتك لتنضم لكنيستك وفصلك مباشرة.
                  </p>
                </div>
              </>
            )}

            {mode === "new_church" && (
              <>
                <div>
                  <Label>اسم الكنيسة أو الخدمة ⛪ *</Label>
                  <Input
                    required
                    placeholder="مثال: كنيسة مارجرجس - خدمة ابتدائي"
                    value={newChurchName}
                    onChange={(e) => setNewChurchName(e.target.value)}
                  />
                </div>
                <div>
                  <Label>كود الخدمة المقترح بالإنجليزية 🔑 *</Label>
                  <Input
                    dir="ltr"
                    required
                    placeholder="مثال: GEORGE-2026 (حروف وأرقام إنجليزية)"
                    value={churchCode}
                    onChange={(e) =>
                      setChurchCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))
                    }
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    هذا الكود سيعطيه المشرف للخدام والمخدومين عند التسجيل.
                  </p>
                </div>
                <div>
                  <Label>اسم أمين الخدمة أو الكاهن المسؤول *</Label>
                  <Input
                    required
                    placeholder="الاسم ثلاثي أو رباعي"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div>
                  <Label>رقم الموبايل *</Label>
                  <Input
                    dir="ltr"
                    required
                    maxLength={11}
                    placeholder="01012345678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  />
                </div>
              </>
            )}

            <div>
              <Label>البريد الإلكتروني *</Label>
              <Input
                type="email"
                dir="ltr"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {mode !== "forgot" && (
              <div>
                <div className="flex items-center justify-between">
                  <Label>كلمة المرور *</Label>
                  {mode !== "up" && mode !== "new_church" && (
                    <button
                      type="button"
                      onClick={() => switchTo("forgot")}
                      className="text-xs font-bold text-primary"
                    >
                      نسيت كلمة المرور؟
                    </button>
                  )}
                </div>
                <Input
                  type="password"
                  dir="ltr"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="pop w-full rounded-2xl bg-primary py-3 text-lg font-extrabold text-primary-foreground disabled:opacity-60"
            >
              {busy
                ? "..."
                : {
                    in: "دخول",
                    admin: "دخول كمشرف",
                    up: "إرسال طلب التسجيل",
                    forgot: "أرسل رابط التغيير",
                    new_church: "إنشاء الخدمة وتفعيل الحساب",
                  }[mode]}
            </button>
          </form>
        )}

        <button
          type="button"
          onClick={() => switchTo(mode === "in" ? "up" : "in")}
          className="mt-5 w-full text-center text-sm font-bold text-primary"
        >
          {mode === "in"
            ? "ليس لديك حساب؟ سجّل الآن"
            : mode === "up"
              ? "لديك حساب؟ ادخل"
              : "رجوع لتسجيل الدخول"}
        </button>

        {mode !== "new_church" ? (
          <button
            type="button"
            onClick={() => switchTo("new_church")}
            className="mt-3 block w-full text-center text-xs font-bold text-amber-600 hover:underline"
          >
            ✨ هل أنت كاهن أو أمين خدمة؟ اضغط هنا لإنشاء خدمة جديدة
          </button>
        ) : (
          <button
            type="button"
            onClick={() => switchTo("in")}
            className="mt-3 block w-full text-center text-xs font-bold text-primary hover:underline"
          >
            ← رجوع لشاشة تسجيل الدخول
          </button>
        )}
      </div>
    </main>
  );
}
