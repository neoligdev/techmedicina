-- REVERSÃO DO LOTE B — só funciona enquanto as tabelas novas estiverem vazias.
SET LOCAL lock_timeout = '5s';
DO $pre$
BEGIN
  IF NOT ((SELECT count(*) FROM public.tm_hydration_preferences)=0 AND (SELECT count(*) FROM public.tm_hydration_preference_receipts)=0) THEN RAISE EXCEPTION 'LOTE ABORTADO: ha preferencias gravadas; reversao exigiria perda de dados'; END IF;
END
$pre$;

DROP TRIGGER tm_hydration_goal_cap ON public.tm_hydration_preferences;
DROP FUNCTION public.tm_enforce_hydration_goal_cap();
DROP FUNCTION public.tm_save_own_hydration_preferences(uuid,jsonb);
DROP FUNCTION public.tm_get_own_hydration_preferences(uuid,uuid);
DROP TABLE public.tm_hydration_preference_receipts;
DROP TABLE public.tm_hydration_preferences;
