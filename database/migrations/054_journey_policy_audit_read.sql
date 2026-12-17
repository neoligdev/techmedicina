-- LOCAL ONLY (054). Leitura da trilha de auditoria das políticas JORNADA para o painel do Super ADM.
-- Depende da 052. Somente leitura; não altera políticas nem auditoria. Não aplicada no Cloud.
BEGIN;
CREATE FUNCTION public.tm_list_journey_policy_audit(p_limit integer DEFAULT 100)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
  PERFORM public.tm_require_platform_super_admin();
  IF p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 500 THEN
    RAISE EXCEPTION 'Invalid audit request' USING ERRCODE='22023';
  END IF;
  RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('id',a.id,'rulesVersion',a.rules_version,
      'action',a.action,'actorUserId',a.actor_user_id,'reason',a.reason,'occurredAt',a.occurred_at)
      ORDER BY a.id DESC)
    FROM (SELECT * FROM public.tm_journey_policy_audit ORDER BY id DESC LIMIT p_limit) a), '[]'::jsonb);
END $$;
REVOKE ALL ON FUNCTION public.tm_list_journey_policy_audit(integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tm_list_journey_policy_audit(integer) TO authenticated;
COMMIT;
