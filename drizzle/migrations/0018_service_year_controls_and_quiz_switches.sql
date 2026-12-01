ALTER TABLE public.quizzes
  ADD COLUMN IF NOT EXISTS is_open boolean NOT NULL DEFAULT true;
COMMENT ON COLUMN public.quizzes.is_open IS 'Manual availability switch; quiz_open also enforces published state and scheduled open/close times.';

CREATE OR REPLACE FUNCTION public.admin_start_service_year(_label text, _start_date date, _end_date date)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  new_year_id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'غير مصرح'; END IF;
  IF coalesce(trim(_label), '') = '' THEN RAISE EXCEPTION 'مسمى السنة الخدمية مطلوب'; END IF;
  IF _start_date IS NULL OR _end_date IS NULL OR _end_date <= _start_date THEN
    RAISE EXCEPTION 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.service_years y
    WHERE y.start_date <= _end_date AND y.end_date >= _start_date
  ) THEN
    RAISE EXCEPTION 'فترة السنة الجديدة تتداخل مع سنة خدمية محفوظة من قبل';
  END IF;

  UPDATE public.service_years SET is_current = false WHERE is_current;
  PERFORM public.promote_academic_years();
  INSERT INTO public.service_years(label, start_date, end_date, is_current)
  VALUES (left(trim(_label), 80), _start_date, _end_date, true)
  RETURNING id INTO new_year_id;

  INSERT INTO public.notifications(kind, message, actor_id)
  VALUES (
    'promotion',
    '🗓️🎓 بدأت السنة الخدمية ' || left(trim(_label), 80) || '، وتمت ترقية المراحل. السجلات والأرصدة القديمة محفوظة.',
    auth.uid()
  );
  RETURN new_year_id;
END $function$;
REVOKE ALL ON FUNCTION public.admin_start_service_year(text, date, date) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_start_service_year(text, date, date) TO authenticated;

CREATE OR REPLACE FUNCTION public.service_year_points(_uid uuid, _service_year uuid DEFAULT NULL)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  WITH selected_year AS (
    SELECT start_date, end_date
    FROM public.service_years
    WHERE (_service_year IS NULL AND is_current) OR id = _service_year
    ORDER BY is_current DESC, start_date DESC
    LIMIT 1
  ), scoped_points AS (
    SELECT
      coalesce((
        SELECT sum(l.points)
        FROM public.activity_logs l
        WHERE l.user_id = _uid AND l.status = 'approved'
          AND (l.created_at AT TIME ZONE 'Africa/Cairo')::date BETWEEN y.start_date AND y.end_date
      ), 0)
      + coalesce((
        SELECT sum(a.amount)
        FROM public.point_adjustments a
        WHERE a.user_id = _uid AND a.log_id IS NULL
          AND (a.created_at AT TIME ZONE 'Africa/Cairo')::date BETWEEN y.start_date AND y.end_date
      ), 0) AS points
    FROM selected_year y
  )
  SELECT coalesce((SELECT points FROM scoped_points), public.points_of(_uid))::int
$function$;
REVOKE ALL ON FUNCTION public.service_year_points(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.service_year_points(uuid, uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.leaderboard()
RETURNS TABLE(id uuid, full_name text, avatar text, points integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT p.id, p.full_name, p.avatar, public.service_year_points(p.id)
  FROM public.profiles p
  WHERE p.status = 'approved' AND public.is_approved(auth.uid())
  ORDER BY 4 DESC, p.full_name
  LIMIT 50
$function$;

CREATE OR REPLACE FUNCTION public.leaderboard_years()
RETURNS TABLE(id uuid, full_name text, avatar text, photo_url text, academic_year text, points integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT p.id, p.full_name, p.avatar, p.photo_url, p.academic_year, public.service_year_points(p.id)
  FROM public.profiles p
  WHERE p.status = 'approved' AND p.account_type = 'member' AND public.is_approved(auth.uid())
  ORDER BY 6 DESC, p.full_name
$function$;

CREATE OR REPLACE FUNCTION public.quiz_league()
RETURNS TABLE(id uuid, full_name text, avatar text, photo_url text, academic_year text, points integer, quizzes integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT p.id, p.full_name, p.avatar, p.photo_url, p.academic_year, sum(a.score)::int, count(*)::int
  FROM public.quiz_attempts a
  JOIN public.profiles p ON p.id = a.user_id
  WHERE (public.is_approved(auth.uid()) OR public.has_role(auth.uid(), 'admin'))
    AND (
      NOT EXISTS (SELECT 1 FROM public.service_years WHERE is_current)
      OR (a.created_at AT TIME ZONE 'Africa/Cairo')::date BETWEEN
        (SELECT start_date FROM public.service_years WHERE is_current LIMIT 1)
        AND (SELECT end_date FROM public.service_years WHERE is_current LIMIT 1)
    )
  GROUP BY p.id
  ORDER BY 6 DESC, 7 DESC, p.full_name
$function$;

CREATE OR REPLACE FUNCTION public.admin_service_year_leaderboard(_service_year uuid)
RETURNS TABLE(id uuid, full_name text, academic_year text, points integer, quizzes integer)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  y public.service_years%ROWTYPE;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'غير مصرح'; END IF;
  SELECT * INTO y FROM public.service_years WHERE id = _service_year;
  IF NOT FOUND THEN RAISE EXCEPTION 'السنة الخدمية غير موجودة'; END IF;

  RETURN QUERY
  SELECT p.id, p.full_name, p.academic_year,
    public.service_year_points(p.id, _service_year),
    (SELECT count(*)::int FROM public.quiz_attempts a
      WHERE a.user_id = p.id
        AND (a.created_at AT TIME ZONE 'Africa/Cairo')::date BETWEEN y.start_date AND y.end_date)
  FROM public.profiles p
  WHERE p.account_type = 'member'
    AND (p.status IN ('approved', 'graduated') OR EXISTS (
      SELECT 1 FROM public.activity_logs l
      WHERE l.user_id = p.id AND l.status = 'approved'
        AND (l.created_at AT TIME ZONE 'Africa/Cairo')::date BETWEEN y.start_date AND y.end_date
    ))
    AND (public.service_year_points(p.id, _service_year) <> 0 OR EXISTS (
      SELECT 1 FROM public.quiz_attempts a
      WHERE a.user_id = p.id
        AND (a.created_at AT TIME ZONE 'Africa/Cairo')::date BETWEEN y.start_date AND y.end_date
    ))
  ORDER BY 4 DESC, p.full_name;
END $function$;
REVOKE ALL ON FUNCTION public.admin_service_year_leaderboard(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_service_year_leaderboard(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.set_quiz_manual_open(_quiz uuid, _open boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.is_approved(auth.uid()) THEN RAISE EXCEPTION 'الحساب غير مفعّل'; END IF;
  IF _open IS NULL THEN RAISE EXCEPTION 'حدد حالة المسابقة'; END IF;

  IF public.has_role(auth.uid(), 'admin') THEN
    UPDATE public.quizzes SET is_open = _open
    WHERE id = _quiz AND published AND status = 'published';
  ELSIF public.is_servant(auth.uid()) THEN
    UPDATE public.quizzes SET is_open = _open
    WHERE id = _quiz AND created_by = auth.uid() AND published AND status = 'published';
  ELSE
    RAISE EXCEPTION 'غير مصرح';
  END IF;

  IF NOT FOUND THEN RAISE EXCEPTION 'يمكن تغيير حالة المسابقات المنشورة فقط، والخادم يدير مسابقاته فقط'; END IF;
END $function$;
REVOKE ALL ON FUNCTION public.set_quiz_manual_open(uuid, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_quiz_manual_open(uuid, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.quiz_open(_quiz uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.quizzes z
    WHERE z.id = _quiz AND z.published AND z.status = 'published' AND z.is_open
      AND (z.opens_at IS NULL OR z.opens_at <= now())
      AND (z.closes_at IS NULL OR z.closes_at > now())
  )
$function$;

CREATE OR REPLACE FUNCTION public.quiz_questions_for(_quiz uuid)
RETURNS TABLE(id uuid, question text, options text[], points integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT q.id, q.question, q.options, q.points
  FROM public.quiz_questions q
  WHERE q.quiz_id = _quiz AND public.quiz_open(_quiz) AND public.is_approved(auth.uid())
  ORDER BY q.sort, q.id
$function$;

CREATE OR REPLACE FUNCTION public.submit_quiz(_quiz uuid, _answers jsonb)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE s int := 0; m int := 0; r record; t text;
BEGIN
  IF NOT public.is_approved(auth.uid()) THEN RAISE EXCEPTION 'الحساب غير مفعّل'; END IF;
  IF NOT public.quiz_open(_quiz) THEN RAISE EXCEPTION 'المسابقة مغلقة الآن'; END IF;
  SELECT title INTO t FROM public.quizzes WHERE id = _quiz AND published AND status = 'published';
  IF NOT FOUND THEN RAISE EXCEPTION 'المسابقة غير متاحة'; END IF;
  IF EXISTS (SELECT 1 FROM public.quiz_attempts WHERE quiz_id = _quiz AND user_id = auth.uid()) THEN RAISE EXCEPTION 'لقد شاركت في هذه المسابقة بالفعل'; END IF;
  FOR r IN SELECT id, correct, points FROM public.quiz_questions WHERE quiz_id = _quiz LOOP
    m := m + r.points;
    IF (_answers ->> (r.id::text)) IS NOT NULL AND (_answers ->> (r.id::text))::int = r.correct THEN s := s + r.points; END IF;
  END LOOP;
  INSERT INTO public.quiz_attempts(quiz_id, user_id, score, max_score) VALUES (_quiz, auth.uid(), s, m);
  IF s > 0 THEN
    INSERT INTO public.point_adjustments(user_id, amount, reason, admin_id) VALUES (auth.uid(), s, 'مسابقة: ' || t, NULL);
  END IF;
  RETURN json_build_object('score', s, 'max', m);
END $function$;
REVOKE ALL ON FUNCTION public.submit_quiz(uuid, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.submit_quiz(uuid, jsonb) TO authenticated;