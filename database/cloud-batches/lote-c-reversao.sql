-- REVERSÃO DO LOTE C — só funciona enquanto as tabelas novas estiverem vazias.
SET LOCAL lock_timeout = '5s';
DO $pre$
BEGIN
  IF NOT ((SELECT count(*) FROM public.tm_journey_scoring_policies)=0 AND (SELECT count(*) FROM public.tm_journey_policy_audit)=0) THEN RAISE EXCEPTION 'LOTE ABORTADO: ha politicas gravadas; reversao exigiria perda de historico'; END IF;
END
$pre$;

DROP FUNCTION public.tm_get_active_journey_scoring_policy();
DROP FUNCTION public.tm_list_journey_scoring_policies();
DROP FUNCTION public.tm_activate_journey_scoring_policy(text,text);
DROP FUNCTION public.tm_create_journey_scoring_policy(text,jsonb,boolean,boolean,text,text);
DROP FUNCTION public.tm_journey_policy_json(public.tm_journey_scoring_policies);
DROP FUNCTION public.tm_require_platform_super_admin();
DROP TABLE public.tm_journey_policy_audit;
DROP TABLE public.tm_journey_scoring_policies;
DROP FUNCTION public.tm_guard_journey_policy_change();
DROP FUNCTION public.tm_guard_journey_policy_audit();
DROP FUNCTION public.tm_valid_journey_weights(jsonb);
