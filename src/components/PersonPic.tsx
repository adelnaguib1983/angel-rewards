// @ts-nocheck
// صورة صاحب الحساب جنب اسمه في أي مكان في التطبيق
// لو الحساب ليه صورة بتظهر الصورة، ولو مالوش بيظهر الإيموجي بتاعه
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

// بيجيب صور كل الحسابات مرة واحدة ويحفظها (وبتفضل محفوظة بدون نت)
export function usePeoplePhotos() {
  return useQuery({
    queryKey: ["people-photos"],
    staleTime: 1000 * 60 * 10,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("people_photos");
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((r: any) => [r.id, r.photo_url])) as Record<string, string>;
    },
  });
}

export function PersonPic({
  id,
  photo,
  avatar,
  size = "h-8 w-8",
  className = "",
}: {
  id?: string | null;
  photo?: string | null;
  avatar?: string | null;
  size?: string;
  className?: string;
}) {
  const { data: photos } = usePeoplePhotos();
  const src = photo || (id ? photos?.[id] : null);
  if (src) {
    return <img src={src} alt="" loading="lazy" className={`${size} shrink-0 rounded-full object-cover align-middle ${className}`} />;
  }
  return (
    <span className={`inline-grid ${size} shrink-0 place-items-center rounded-full bg-muted text-lg leading-none align-middle ${className}`}>
      {avatar || "👤"}
    </span>
  );
}