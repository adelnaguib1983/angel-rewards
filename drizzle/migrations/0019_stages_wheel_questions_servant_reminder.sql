-- =====================================================================
-- 0019: المراحل الدراسية الديناميكية + أسئلة عجلة الحظ + تذكير الخدام اليومي الساعة 4
-- =====================================================================

-- 1) جدول المراحل الدراسية
CREATE TABLE IF NOT EXISTS public.academic_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE CHECK (length(trim(name)) BETWEEN 2 AND 60),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.academic_stages(name, sort_order) VALUES
  ('أولى إعدادي', 1), ('ثانية إعدادي', 2), ('ثالثة إعدادي', 3)
ON CONFLICT (name) DO NOTHING;

GRANT SELECT ON public.academic_stages TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.academic_stages TO authenticated;
GRANT ALL ON public.academic_stages TO service_role;
ALTER TABLE public.academic_stages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "stages read all" ON public.academic_stages FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "stages admin insert" ON public.academic_stages FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "stages admin update" ON public.academic_stages FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "stages admin delete" ON public.academic_stages FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- منع حذف مرحلة بها مخدومين فعّالين
CREATE OR REPLACE FUNCTION public.guard_stage_delete() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.profiles WHERE academic_year = OLD.name AND account_type = 'member' AND status <> 'graduated') THEN
    RAISE EXCEPTION 'لا يمكن حذف مرحلة بها مخدومين. انقلهم لمرحلة أخرى أولاً';
  END IF;
  RETURN OLD;
END $$;
DROP TRIGGER IF EXISTS trg_guard_stage_delete ON public.academic_stages;
CREATE TRIGGER trg_guard_stage_delete BEFORE DELETE ON public.academic_stages FOR EACH ROW EXECUTE FUNCTION public.guard_stage_delete();

-- 2) الترحيل التصاعدي حسب ترتيب المراحل (أي مرحلة جديدة تدخل تلقائيًا)
CREATE OR REPLACE FUNCTION public.promote_academic_years()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE s record;
BEGIN
  -- نبدأ من آخر مرحلة (تتخرج) ثم ننزل، حتى لا يُرحَّل أحد مرتين
  FOR s IN
    SELECT name, lead(name) OVER (ORDER BY sort_order, created_at) AS next_name
    FROM public.academic_stages
    ORDER BY sort_order DESC, created_at DESC
  LOOP
    IF s.next_name IS NULL THEN
      UPDATE public.profiles SET status = 'graduated'
      WHERE account_type = 'member' AND academic_year = s.name AND status <> 'graduated';
    ELSE
      UPDATE public.profiles SET academic_year = s.next_name
      WHERE account_type = 'member' AND academic_year = s.name AND status <> 'graduated';
    END IF;
  END LOOP;
END $$;
REVOKE EXECUTE ON FUNCTION public.promote_academic_years() FROM anon, authenticated, public;

-- ملاحظة: الدالة admin_promote_academic_years الموجودة في 0015 (زر ترحيل المراحل) تستدعي الدالة أعلاه، فلا تحتاج تعديل.

-- قبول أي مرحلة موجودة في الجدول عند إضافة/تعديل مخدوم
CREATE OR REPLACE FUNCTION public.staff_add_member(_name text, _year text, _birth date, _phone text, _address text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE nid uuid := gen_random_uuid();
BEGIN
  IF NOT public.is_servant(auth.uid()) THEN RAISE EXCEPTION 'غير مصرح'; END IF;
  IF coalesce(trim(_name),'') = '' THEN RAISE EXCEPTION 'الاسم مطلوب'; END IF;
  IF _birth IS NULL THEN RAISE EXCEPTION 'تاريخ الميلاد مطلوب'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.academic_stages WHERE name = _year) THEN RAISE EXCEPTION 'المرحلة غير صحيحة'; END IF;
  INSERT INTO public.profiles(id, full_name, academic_year, birth_date, phone, address, status, account_type)
  VALUES (nid, left(trim(_name),80), _year, _birth, nullif(left(trim(coalesce(_phone,'')),20),''), nullif(left(trim(coalesce(_address,'')),200),''), 'approved', 'member');
  RETURN nid;
END $$;

CREATE OR REPLACE FUNCTION public.staff_update_person(_id uuid, _name text, _year text, _birth date, _phone text, _address text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE t text;
BEGIN
  SELECT account_type INTO t FROM public.profiles WHERE id=_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'غير موجود'; END IF;
  IF NOT (public.has_role(auth.uid(),'admin') OR (t='member' AND public.is_servant(auth.uid()))) THEN RAISE EXCEPTION 'غير مصرح'; END IF;
  IF coalesce(trim(_name),'') = '' THEN RAISE EXCEPTION 'الاسم مطلوب'; END IF;
  IF _year IS NOT NULL AND _year <> '' AND NOT EXISTS (SELECT 1 FROM public.academic_stages WHERE name = _year) THEN RAISE EXCEPTION 'المرحلة غير صحيحة'; END IF;
  UPDATE public.profiles SET
    full_name = left(trim(_name),80),
    academic_year = CASE WHEN coalesce(_year,'')='' THEN academic_year ELSE _year END,
    birth_date = coalesce(_birth, birth_date),
    phone = CASE WHEN coalesce(trim(_phone),'')='' THEN phone ELSE left(trim(_phone),20) END,
    address = CASE WHEN coalesce(trim(_address),'')='' THEN address ELSE left(trim(_address),200) END
  WHERE id=_id;
END $$;

-- 3) أسئلة عجلة الحظ (مربوطة بالمرحلة)
CREATE TABLE IF NOT EXISTS public.wheel_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stage text NOT NULL,
  sector text NOT NULL DEFAULT 'bible' CHECK (sector IN ('dogma','rites','bible','saints','history','sacraments')),
  question text NOT NULL CHECK (length(trim(question)) > 0),
  options text[] NOT NULL CHECK (array_length(options,1) BETWEEN 2 AND 4),
  correct integer NOT NULL DEFAULT 0,
  source text NOT NULL DEFAULT 'manual',
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT wheel_correct_in_range CHECK (correct >= 0 AND correct < array_length(options,1))
);
CREATE INDEX IF NOT EXISTS wheel_questions_stage_sector_idx ON public.wheel_questions(stage, sector);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wheel_questions TO authenticated;
GRANT ALL ON public.wheel_questions TO service_role;
ALTER TABLE public.wheel_questions ENABLE ROW LEVEL SECURITY;
-- المخدوم يرى أسئلة مرحلته فقط، والخادم والمشرف يرون الكل
CREATE POLICY "wheel read" ON public.wheel_questions FOR SELECT TO authenticated USING (
  public.has_role(auth.uid(),'admin') OR public.is_servant(auth.uid())
  OR (public.is_approved(auth.uid()) AND stage = (SELECT p.academic_year FROM public.profiles p WHERE p.id = auth.uid()))
);
CREATE POLICY "wheel admin insert" ON public.wheel_questions FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "wheel admin update" ON public.wheel_questions FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "wheel admin delete" ON public.wheel_questions FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- 4) تذكير الخدام يوميًا الساعة 4 عصرًا بتوقيت القاهرة (الافتقاد + التحضير)
CREATE OR REPLACE FUNCTION public.notify_servants_daily()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  n integer := 0;
  today date := (now() AT TIME ZONE 'Africa/Cairo')::date;
BEGIN
  -- المهمة تعمل كل ساعة، وترسل فقط عندما تكون الساعة 4 عصرًا في القاهرة (يراعي التوقيت الصيفي)
  IF extract(hour FROM (now() AT TIME ZONE 'Africa/Cairo'))::int <> 16 THEN RETURN 0; END IF;

  INSERT INTO public.member_notifications(user_id, message, kind)
  SELECT p.id,
    CASE WHEN EXISTS (SELECT 1 FROM public.servant_preparations sp WHERE sp.user_id = p.id AND sp.week_start = public.week_start(0))
      THEN '⏰ تذكير الساعة ٤: لا تنسَ افتقاد مخدوميك اليوم 📞🏠 «اخدموا الرب بفرح»'
      ELSE '⏰ تذكير الساعة ٤: افتقد مخدوميك 📞🏠 وجهّز تحضير درس هذا الأسبوع 📘'
    END,
    'servant_reminder'
  FROM public.profiles p
  WHERE p.account_type = 'servant' AND p.status = 'approved'
    AND NOT EXISTS (
      SELECT 1 FROM public.member_notifications m
      WHERE m.user_id = p.id AND m.kind = 'servant_reminder'
        AND (m.created_at AT TIME ZONE 'Africa/Cairo')::date = today
    );
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.notify_servants_daily() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notify_servants_daily() TO service_role;

CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname = 'servant-daily-reminder';
SELECT cron.schedule('servant-daily-reminder', '0 * * * *', $cron$SELECT public.notify_servants_daily();$cron$);