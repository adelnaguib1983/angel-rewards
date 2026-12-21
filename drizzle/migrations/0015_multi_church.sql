-- 1. إنشاء جدول الكنائس / الخدمات
CREATE TABLE IF NOT EXISTS public.churches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  admin_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- تفعيل الحماية
ALTER TABLE public.churches ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.churches TO authenticated;

-- سياسة القراءة: الجميع يقرأ بيانات الكنائس للانضمام
CREATE POLICY "anyone can read church basic info" ON public.churches
  FOR SELECT TO authenticated USING (true);

-- 2. إضافة حقل church_id في جدول profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS church_id uuid REFERENCES public.churches(id);
GRANT SELECT (church_id) ON public.profiles TO authenticated;

-- 3. إنشاء كنيسة / خدمة افتراضية لحسابك الحالي وربط كل الأعضاء الحاليين بها
DO $$
DECLARE
  v_church_id uuid;
  v_admin_id uuid;
BEGIN
  -- جلب أول أدمن موجود في النظام (حسابك)
  SELECT user_id INTO v_admin_id FROM public.user_roles WHERE role = 'admin' LIMIT 1;
  
  -- إنشاء الخدمة الأولى بكود CONNECT1
  INSERT INTO public.churches (name, code, admin_id)
  VALUES ('خدمة ☩ ⲣⲁϣⲓ ☩ الأساسية', 'RASHI-01', v_admin_id)
  ON CONFLICT (code) DO NOTHING
  RETURNING id INTO v_church_id;

  IF v_church_id IS NULL THEN
    SELECT id INTO v_church_id FROM public.churches WHERE code = 'RASHI-01';
  END IF;

  -- ربط كل الحسابات السابقة بهذه الخدمة
  UPDATE public.profiles SET church_id = v_church_id WHERE church_id IS NULL;
END $$;

-- 4. دالة للمشرف الجديد لإنشاء خدمة جديدة مع حسابه
CREATE OR REPLACE FUNCTION public.create_new_church(_church_name text, _church_code text)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_cid uuid;
  v_clean_code text;
BEGIN
  v_clean_code := upper(trim(_church_code));
  IF length(v_clean_code) < 3 THEN
    RAISE EXCEPTION 'كود الخدمة يجب أن يتكون من 3 حروف أو أرقام على الأقل';
  END IF;

  INSERT INTO public.churches (name, code, admin_id)
  VALUES (trim(_church_name), v_clean_code, auth.uid())
  RETURNING id INTO v_cid;

  -- تعيينه كأدمن لهذه الخدمة
  INSERT INTO public.user_roles (user_id, role)
  VALUES (auth.uid(), 'admin')
  ON CONFLICT DO NOTHING;

  -- تحديث ملفه الشخصي ليكون مقبولاً فوراً ومرتبطاً بخدمته
  UPDATE public.profiles
  SET church_id = v_cid, status = 'approved', account_type = 'admin'
  WHERE id = auth.uid();

  RETURN v_cid;
END $$;
GRANT EXECUTE ON FUNCTION public.create_new_church(text, text) TO authenticated;
