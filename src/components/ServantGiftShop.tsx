// @ts-nocheck
// متجر هدايا الخدام: بيظهر في صفحة الخدام بس، والمخدومين ممنوعين منه من قاعدة البيانات
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { REDEEM_STATUS } from "@/lib/app";

export function ServantGiftShop() {
  const qc = useQueryClient();

  // رصيدي = نقاط الخدمة + نقاط مسابقة الخدام والمكافآت − الهدايا اللي طلبتها
  const { data: wallet } = useQuery({
    queryKey: ["servant-wallet"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("servant_wallet");
      if (error) throw error;
      return data ?? { service: 0, bonus: 0, spent: 0, balance: 0 };
    },
  });

  // هدايا الخدام بس
  const { data: gifts } = useQuery({
    queryKey: ["servant-gifts"],
    queryFn: async () =>
      (await supabase.from("gifts").select("*").eq("active", true).eq("audience", "servant").order("cost")).data ?? [],
  });

  // طلباتي من هدايا الخدام
  const { data: mine } = useQuery({
    queryKey: ["servant-redemptions"],
    queryFn: async () => {
      const { data: s } = await supabase.auth.getSession();
      const uid = s.session?.user?.id;
      if (!uid) return [];
      return (
        await supabase
          .from("redemptions")
          .select("*, gifts!inner(name, emoji, audience)")
          .eq("user_id", uid)
          .eq("gifts.audience", "servant")
          .order("created_at", { ascending: false })
      ).data ?? [];
    },
  });

  const redeem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("redeem_gift", { _gift_id: id });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("تم إرسال طلبك للمشرف 🎉");
      qc.invalidateQueries({ queryKey: ["servant-wallet"] });
      qc.invalidateQueries({ queryKey: ["servant-gifts"] });
      qc.invalidateQueries({ queryKey: ["servant-redemptions"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  const bal = wallet?.balance ?? 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-2 rounded-3xl border-2 border-border bg-card p-4 text-center sm:grid-cols-4">
        <div><div className="text-xs text-muted-foreground">نقاط الخدمة</div><b className="text-lg">{wallet?.service ?? 0}</b></div>
        <div><div className="text-xs text-muted-foreground">مسابقات ومكافآت</div><b className="text-lg">{wallet?.bonus ?? 0}</b></div>
        <div><div className="text-xs text-muted-foreground">هدايا طلبتها</div><b className="text-lg">−{wallet?.spent ?? 0}</b></div>
        <div><div className="text-xs text-muted-foreground">رصيدي</div><b className="text-2xl text-primary">{bal} ⭐</b></div>
      </div>

      {!gifts?.length && <p className="text-center text-muted-foreground">لا توجد هدايا للخدام حاليًا 🎁</p>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {gifts?.map((g) => {
          const can = bal >= g.cost && g.stock > 0;
          return (
            <div key={g.id} className="pop flex flex-col rounded-3xl border-2 border-border bg-card p-5 text-center">
              {g.image_url
                ? <img src={g.image_url} alt={g.name} className="mx-auto h-28 w-28 rounded-2xl object-cover" />
                : <div className="text-6xl">{g.emoji}</div>}
              <div className="mt-2 font-display text-lg font-extrabold">{g.name}</div>
              <div className="flex-1 text-xs text-muted-foreground">{g.description}</div>
              <div className="mt-3 font-display text-2xl font-extrabold text-primary">{g.cost} ⭐</div>
              <div className="text-xs text-muted-foreground">متبقي {g.stock}</div>
              <button
                type="button"
                disabled={!can || redeem.isPending}
                onClick={() => confirm(`استبدال ${g.cost} نقطة بـ ${g.name}؟`) && redeem.mutate(g.id)}
                className="mt-3 rounded-2xl bg-secondary py-2 font-bold text-secondary-foreground disabled:bg-muted disabled:text-muted-foreground"
              >
                {g.stock <= 0 ? "نفدت" : can ? "استبدل" : `ينقصك ${g.cost - bal}`}
              </button>
            </div>
          );
        })}
      </div>

      <div>
        <h3 className="mb-3 text-xl font-extrabold">طلباتي</h3>
        {!mine?.length && <p className="text-muted-foreground">لا توجد طلبات بعد.</p>}
        <div className="space-y-2">
          {mine?.map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded-2xl bg-card p-3">
              <div>
                <span className="text-2xl">{r.gifts?.emoji}</span> <b>{r.gifts?.name}</b>{" "}
                <span className="text-sm text-muted-foreground">· {r.cost} نقطة</span>
                {r.admin_note && <div className="text-xs text-muted-foreground">{r.admin_note}</div>}
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${REDEEM_STATUS[r.status]?.cls}`}>
                {REDEEM_STATUS[r.status]?.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}