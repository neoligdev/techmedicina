-- REVERSÃO DO LOTE J — gerada da diferença do catálogo; só funciona com as tabelas novas vazias.
SET LOCAL lock_timeout = '5s';
DO $pre$
BEGIN
  IF NOT ((SELECT functions FROM (SELECT
 (SELECT md5(string_agg(p.proname||':'||pg_get_function_identity_arguments(p.oid)||':'||md5(pg_get_functiondef(p.oid))||':'||coalesce(p.proacl::text,''),'|' ORDER BY p.proname, pg_get_function_identity_arguments(p.oid))) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace) AS functions,
 (SELECT md5(string_agg(c.relname||':'||coalesce(c.relacl::text,''),'|' ORDER BY c.relname)) FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','S')) AS relations,
 md5(concat_ws('#',
  (SELECT string_agg(c.relname||'.'||a.attname||':'||format_type(a.atttypid,a.atttypmod)||':'||a.attnotnull||':'||coalesce(pg_get_expr(d.adbin,d.adrelid),''),'|' ORDER BY c.relname,a.attname)
     FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
    WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped),
  (SELECT string_agg(conrelid::regclass::text||'.'||conname||':'||pg_get_constraintdef(oid),'|' ORDER BY conrelid::regclass::text,conname)
     FROM pg_constraint WHERE connamespace='public'::regnamespace AND contype<>'n'),
  (SELECT string_agg(indexrelid::regclass::text||':'||pg_get_indexdef(indexrelid),'|' ORDER BY indexrelid::regclass::text)
     FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid WHERE c.relnamespace='public'::regnamespace),
  (SELECT string_agg(tgrelid::regclass::text||'.'||tgname||':'||pg_get_triggerdef(t.oid),'|' ORDER BY tgrelid::regclass::text,tgname)
     FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace AND NOT t.tgisinternal),
  (SELECT string_agg(tablename||'.'||policyname||':'||cmd||':'||array_to_string(roles,',')||':'||coalesce(qual,'')||':'||coalesce(with_check,''),'|' ORDER BY tablename,policyname)
     FROM pg_policies WHERE schemaname='public'))) AS structure,
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='738ca75af2f73b91eb897faf519e540f') THEN RAISE EXCEPTION 'LOTE ABORTADO: funcoes divergem do estado do lote aplicado'; END IF;
  IF NOT ((SELECT relations FROM (SELECT
 (SELECT md5(string_agg(p.proname||':'||pg_get_function_identity_arguments(p.oid)||':'||md5(pg_get_functiondef(p.oid))||':'||coalesce(p.proacl::text,''),'|' ORDER BY p.proname, pg_get_function_identity_arguments(p.oid))) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace) AS functions,
 (SELECT md5(string_agg(c.relname||':'||coalesce(c.relacl::text,''),'|' ORDER BY c.relname)) FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','S')) AS relations,
 md5(concat_ws('#',
  (SELECT string_agg(c.relname||'.'||a.attname||':'||format_type(a.atttypid,a.atttypmod)||':'||a.attnotnull||':'||coalesce(pg_get_expr(d.adbin,d.adrelid),''),'|' ORDER BY c.relname,a.attname)
     FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
    WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped),
  (SELECT string_agg(conrelid::regclass::text||'.'||conname||':'||pg_get_constraintdef(oid),'|' ORDER BY conrelid::regclass::text,conname)
     FROM pg_constraint WHERE connamespace='public'::regnamespace AND contype<>'n'),
  (SELECT string_agg(indexrelid::regclass::text||':'||pg_get_indexdef(indexrelid),'|' ORDER BY indexrelid::regclass::text)
     FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid WHERE c.relnamespace='public'::regnamespace),
  (SELECT string_agg(tgrelid::regclass::text||'.'||tgname||':'||pg_get_triggerdef(t.oid),'|' ORDER BY tgrelid::regclass::text,tgname)
     FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace AND NOT t.tgisinternal),
  (SELECT string_agg(tablename||'.'||policyname||':'||cmd||':'||array_to_string(roles,',')||':'||coalesce(qual,'')||':'||coalesce(with_check,''),'|' ORDER BY tablename,policyname)
     FROM pg_policies WHERE schemaname='public'))) AS structure,
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='55696c454b2692ad771c321d1a2ecda5') THEN RAISE EXCEPTION 'LOTE ABORTADO: permissoes divergem do estado do lote aplicado'; END IF;
  IF NOT ((SELECT structure FROM (SELECT
 (SELECT md5(string_agg(p.proname||':'||pg_get_function_identity_arguments(p.oid)||':'||md5(pg_get_functiondef(p.oid))||':'||coalesce(p.proacl::text,''),'|' ORDER BY p.proname, pg_get_function_identity_arguments(p.oid))) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace) AS functions,
 (SELECT md5(string_agg(c.relname||':'||coalesce(c.relacl::text,''),'|' ORDER BY c.relname)) FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','S')) AS relations,
 md5(concat_ws('#',
  (SELECT string_agg(c.relname||'.'||a.attname||':'||format_type(a.atttypid,a.atttypmod)||':'||a.attnotnull||':'||coalesce(pg_get_expr(d.adbin,d.adrelid),''),'|' ORDER BY c.relname,a.attname)
     FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
    WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped),
  (SELECT string_agg(conrelid::regclass::text||'.'||conname||':'||pg_get_constraintdef(oid),'|' ORDER BY conrelid::regclass::text,conname)
     FROM pg_constraint WHERE connamespace='public'::regnamespace AND contype<>'n'),
  (SELECT string_agg(indexrelid::regclass::text||':'||pg_get_indexdef(indexrelid),'|' ORDER BY indexrelid::regclass::text)
     FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid WHERE c.relnamespace='public'::regnamespace),
  (SELECT string_agg(tgrelid::regclass::text||'.'||tgname||':'||pg_get_triggerdef(t.oid),'|' ORDER BY tgrelid::regclass::text,tgname)
     FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace AND NOT t.tgisinternal),
  (SELECT string_agg(tablename||'.'||policyname||':'||cmd||':'||array_to_string(roles,',')||':'||coalesce(qual,'')||':'||coalesce(with_check,''),'|' ORDER BY tablename,policyname)
     FROM pg_policies WHERE schemaname='public'))) AS structure,
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='e7c6e552e70439ae8e60eaa8c433ad21') THEN RAISE EXCEPTION 'LOTE ABORTADO: estrutura diverge do estado do lote aplicado'; END IF;
END
$pre$;
DROP TRIGGER tm_routing_key_audit_immutable ON public.tm_domain_routing_key_audit;
DROP TRIGGER tm_routing_key_audit_no_truncate ON public.tm_domain_routing_key_audit;
DROP TRIGGER tm_routing_audit_immutable ON public.tm_domain_routing_audit;
DROP TRIGGER tm_routing_audit_no_truncate ON public.tm_domain_routing_audit;
DROP TRIGGER tm_routing_receipts_immutable ON public.tm_domain_routing_receipts;
DROP TRIGGER tm_routing_receipts_no_truncate ON public.tm_domain_routing_receipts;
DROP INDEX tm_domain_routing_keys_digest_unique;
DROP FUNCTION public.tm_domain_binding_established(uuid);
DROP FUNCTION public.tm_read_domain_lifecycle(uuid, uuid);
DROP FUNCTION public.tm_read_routing_ingress(text);
DROP FUNCTION public.tm_activate_routing_key(uuid, uuid, text, integer);
DROP FUNCTION public.tm_register_routing_key(uuid, uuid, text, text, timestamp with time zone, timestamp with time zone);
DROP FUNCTION public.tm_reject_domain_evidence_mutation();
CREATE OR REPLACE FUNCTION public.tm_resolve_patient_hydration_host(p_hostname text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE instant timestamptz:=clock_timestamp(); result jsonb;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Session required' USING ERRCODE='42501'; END IF;
 IF p_hostname IS NULL OR char_length(p_hostname)>253 OR p_hostname<>lower(p_hostname)
   OR p_hostname !~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$' THEN
  RAISE EXCEPTION 'Invalid hostname' USING ERRCODE='22023';
 END IF;
 SELECT jsonb_build_object('hostname',d.hostname,'clinicId',d.clinic_id,'environment',d.environment,'status',d.status) INTO result
 FROM public.tm_clinic_domains d
 JOIN public.tm_clinics clinic ON clinic.id=d.clinic_id AND clinic.is_active
 JOIN public.tm_domain_activations a ON a.domain_id=d.id AND a.activated_revision=d.revision
 JOIN public.tm_domain_routing_challenges r ON r.id=a.challenge_id AND r.domain_id=d.id AND r.domain_revision=a.source_revision
 JOIN public.tm_domain_routing_receipts saved ON saved.challenge_id=r.id
 JOIN public.tm_domain_challenges c ON c.id=r.dns_challenge_id AND c.domain_id=d.id AND c.domain_revision=a.source_revision
 JOIN public.tm_domain_dns_proofs p ON p.challenge_id=c.id AND p.domain_id=d.id AND p.domain_revision=a.source_revision
 JOIN public.tm_domain_routing_keys k ON k.project_id=r.project_id AND k.key_id=r.key_id AND k.public_key_digest=r.public_key_digest
 WHERE d.hostname=p_hostname AND d.environment='patient_pwa' AND d.status='active'
   AND a.activated_at<=instant AND a.valid_until>instant
   AND r.revoked_at IS NULL AND r.consumed_at IS NOT NULL AND r.created_at<=instant AND r.expires_at>instant
   AND r.challenge->>'hostname'=d.hostname AND r.challenge->>'environment'=d.environment
   AND (r.challenge->>'clinicId')::uuid=d.clinic_id
   AND c.revoked_at IS NULL AND c.consumed_at IS NOT NULL AND c.expires_at>instant
   AND p.verified_at<=instant AND p.expires_at>instant AND p.proof_digest=r.challenge->>'dnsProofDigest'
   AND k.is_active AND k.revoked_at IS NULL AND k.not_before<=r.created_at AND k.not_after>=r.expires_at
   AND k.not_before<=instant AND k.not_after>instant
   AND (SELECT count(*) FROM public.tm_memberships m WHERE m.user_id=auth.uid() AND m.clinic_id=d.clinic_id AND m.is_active)=1
   AND EXISTS(SELECT 1 FROM public.tm_memberships m
     JOIN public.tm_patients patient ON patient.id=m.patient_id AND patient.clinic_id=m.clinic_id AND patient.user_id=m.user_id AND patient.is_active
     JOIN public.tm_membership_grants g ON g.membership_id=m.id
     WHERE m.clinic_id=d.clinic_id AND m.user_id=auth.uid() AND m.is_active AND m.role='paciente'
       AND g.resource='hydration_records' AND g.action='read');
 RETURN result;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.tm_resolve_patient_journey_host(p_hostname text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE instant timestamptz:=clock_timestamp(); result jsonb;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Session required' USING ERRCODE='42501'; END IF;
 IF p_hostname IS NULL OR char_length(p_hostname)>253 OR p_hostname<>lower(p_hostname)
   OR p_hostname !~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$' THEN
  RAISE EXCEPTION 'Invalid hostname' USING ERRCODE='22023';
 END IF;
 SELECT jsonb_build_object('hostname',d.hostname,'clinicId',d.clinic_id,'environment',d.environment,'status',d.status) INTO result
 FROM public.tm_clinic_domains d
 JOIN public.tm_clinics clinic ON clinic.id=d.clinic_id AND clinic.is_active
 JOIN public.tm_domain_activations a ON a.domain_id=d.id AND a.activated_revision=d.revision
 JOIN public.tm_domain_routing_challenges r ON r.id=a.challenge_id AND r.domain_id=d.id AND r.domain_revision=a.source_revision
 JOIN public.tm_domain_routing_receipts saved ON saved.challenge_id=r.id
 JOIN public.tm_domain_challenges c ON c.id=r.dns_challenge_id AND c.domain_id=d.id AND c.domain_revision=a.source_revision
 JOIN public.tm_domain_dns_proofs p ON p.challenge_id=c.id AND p.domain_id=d.id AND p.domain_revision=a.source_revision
 JOIN public.tm_domain_routing_keys k ON k.project_id=r.project_id AND k.key_id=r.key_id AND k.public_key_digest=r.public_key_digest
 WHERE d.hostname=p_hostname AND d.environment='patient_pwa' AND d.status='active'
   AND a.activated_at<=instant AND a.valid_until>instant
   AND r.revoked_at IS NULL AND r.consumed_at IS NOT NULL AND r.created_at<=instant AND r.expires_at>instant
   AND r.challenge->>'hostname'=d.hostname AND r.challenge->>'environment'=d.environment
   AND (r.challenge->>'clinicId')::uuid=d.clinic_id
   AND c.revoked_at IS NULL AND c.consumed_at IS NOT NULL AND c.expires_at>instant
   AND p.verified_at<=instant AND p.expires_at>instant AND p.proof_digest=r.challenge->>'dnsProofDigest'
   AND k.is_active AND k.revoked_at IS NULL AND k.not_before<=r.created_at AND k.not_after>=r.expires_at
   AND k.not_before<=instant AND k.not_after>instant
   AND (SELECT count(*) FROM public.tm_memberships m WHERE m.user_id=auth.uid() AND m.clinic_id=d.clinic_id AND m.is_active)=1
   AND EXISTS(SELECT 1 FROM public.tm_memberships m
     JOIN public.tm_patients patient ON patient.id=m.patient_id AND patient.clinic_id=m.clinic_id AND patient.user_id=m.user_id AND patient.is_active
     JOIN public.tm_membership_grants g ON g.membership_id=m.id
     WHERE m.clinic_id=d.clinic_id AND m.user_id=auth.uid() AND m.is_active AND m.role='paciente'
       AND g.resource IN ('journey_goals','journey_events','journey_shields') AND g.action='read');
 RETURN result;
END;
$function$
;
ALTER TABLE tm_domain_routing_key_audit DROP CONSTRAINT tm_domain_routing_key_audit_action_check;
ALTER TABLE tm_domain_routing_key_audit DROP CONSTRAINT tm_domain_routing_key_audit_revision_check;
ALTER TABLE public.tm_domain_routing_key_audit ALTER COLUMN previous_revision SET NOT NULL;
ALTER TABLE tm_domain_routing_key_audit ADD CONSTRAINT tm_domain_routing_key_audit_action_check CHECK ((action = 'routing_key_revoked'::text));
ALTER TABLE tm_domain_routing_key_audit ADD CONSTRAINT tm_domain_routing_key_audit_check CHECK ((revision = (previous_revision + 1)));
DO $post$
BEGIN
  IF NOT ((SELECT functions FROM (SELECT
 (SELECT md5(string_agg(p.proname||':'||pg_get_function_identity_arguments(p.oid)||':'||md5(pg_get_functiondef(p.oid))||':'||coalesce(p.proacl::text,''),'|' ORDER BY p.proname, pg_get_function_identity_arguments(p.oid))) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace) AS functions,
 (SELECT md5(string_agg(c.relname||':'||coalesce(c.relacl::text,''),'|' ORDER BY c.relname)) FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','S')) AS relations,
 md5(concat_ws('#',
  (SELECT string_agg(c.relname||'.'||a.attname||':'||format_type(a.atttypid,a.atttypmod)||':'||a.attnotnull||':'||coalesce(pg_get_expr(d.adbin,d.adrelid),''),'|' ORDER BY c.relname,a.attname)
     FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
    WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped),
  (SELECT string_agg(conrelid::regclass::text||'.'||conname||':'||pg_get_constraintdef(oid),'|' ORDER BY conrelid::regclass::text,conname)
     FROM pg_constraint WHERE connamespace='public'::regnamespace AND contype<>'n'),
  (SELECT string_agg(indexrelid::regclass::text||':'||pg_get_indexdef(indexrelid),'|' ORDER BY indexrelid::regclass::text)
     FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid WHERE c.relnamespace='public'::regnamespace),
  (SELECT string_agg(tgrelid::regclass::text||'.'||tgname||':'||pg_get_triggerdef(t.oid),'|' ORDER BY tgrelid::regclass::text,tgname)
     FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace AND NOT t.tgisinternal),
  (SELECT string_agg(tablename||'.'||policyname||':'||cmd||':'||array_to_string(roles,',')||':'||coalesce(qual,'')||':'||coalesce(with_check,''),'|' ORDER BY tablename,policyname)
     FROM pg_policies WHERE schemaname='public'))) AS structure,
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='b0b3daa0a8a383ec0de46ba8ce472d17') THEN RAISE EXCEPTION 'LOTE ABORTADO: funcoes divergem do estado anterior'; END IF;
  IF NOT ((SELECT relations FROM (SELECT
 (SELECT md5(string_agg(p.proname||':'||pg_get_function_identity_arguments(p.oid)||':'||md5(pg_get_functiondef(p.oid))||':'||coalesce(p.proacl::text,''),'|' ORDER BY p.proname, pg_get_function_identity_arguments(p.oid))) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace) AS functions,
 (SELECT md5(string_agg(c.relname||':'||coalesce(c.relacl::text,''),'|' ORDER BY c.relname)) FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','S')) AS relations,
 md5(concat_ws('#',
  (SELECT string_agg(c.relname||'.'||a.attname||':'||format_type(a.atttypid,a.atttypmod)||':'||a.attnotnull||':'||coalesce(pg_get_expr(d.adbin,d.adrelid),''),'|' ORDER BY c.relname,a.attname)
     FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
    WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped),
  (SELECT string_agg(conrelid::regclass::text||'.'||conname||':'||pg_get_constraintdef(oid),'|' ORDER BY conrelid::regclass::text,conname)
     FROM pg_constraint WHERE connamespace='public'::regnamespace AND contype<>'n'),
  (SELECT string_agg(indexrelid::regclass::text||':'||pg_get_indexdef(indexrelid),'|' ORDER BY indexrelid::regclass::text)
     FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid WHERE c.relnamespace='public'::regnamespace),
  (SELECT string_agg(tgrelid::regclass::text||'.'||tgname||':'||pg_get_triggerdef(t.oid),'|' ORDER BY tgrelid::regclass::text,tgname)
     FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace AND NOT t.tgisinternal),
  (SELECT string_agg(tablename||'.'||policyname||':'||cmd||':'||array_to_string(roles,',')||':'||coalesce(qual,'')||':'||coalesce(with_check,''),'|' ORDER BY tablename,policyname)
     FROM pg_policies WHERE schemaname='public'))) AS structure,
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='55696c454b2692ad771c321d1a2ecda5') THEN RAISE EXCEPTION 'LOTE ABORTADO: permissoes divergem do estado anterior'; END IF;
  IF NOT ((SELECT structure FROM (SELECT
 (SELECT md5(string_agg(p.proname||':'||pg_get_function_identity_arguments(p.oid)||':'||md5(pg_get_functiondef(p.oid))||':'||coalesce(p.proacl::text,''),'|' ORDER BY p.proname, pg_get_function_identity_arguments(p.oid))) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace) AS functions,
 (SELECT md5(string_agg(c.relname||':'||coalesce(c.relacl::text,''),'|' ORDER BY c.relname)) FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','S')) AS relations,
 md5(concat_ws('#',
  (SELECT string_agg(c.relname||'.'||a.attname||':'||format_type(a.atttypid,a.atttypmod)||':'||a.attnotnull||':'||coalesce(pg_get_expr(d.adbin,d.adrelid),''),'|' ORDER BY c.relname,a.attname)
     FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
    WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped),
  (SELECT string_agg(conrelid::regclass::text||'.'||conname||':'||pg_get_constraintdef(oid),'|' ORDER BY conrelid::regclass::text,conname)
     FROM pg_constraint WHERE connamespace='public'::regnamespace AND contype<>'n'),
  (SELECT string_agg(indexrelid::regclass::text||':'||pg_get_indexdef(indexrelid),'|' ORDER BY indexrelid::regclass::text)
     FROM pg_index i JOIN pg_class c ON c.oid=i.indrelid WHERE c.relnamespace='public'::regnamespace),
  (SELECT string_agg(tgrelid::regclass::text||'.'||tgname||':'||pg_get_triggerdef(t.oid),'|' ORDER BY tgrelid::regclass::text,tgname)
     FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='public'::regnamespace AND NOT t.tgisinternal),
  (SELECT string_agg(tablename||'.'||policyname||':'||cmd||':'||array_to_string(roles,',')||':'||coalesce(qual,'')||':'||coalesce(with_check,''),'|' ORDER BY tablename,policyname)
     FROM pg_policies WHERE schemaname='public'))) AS structure,
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='a137bf472de38c914c02cde1c0f2e6b8') THEN RAISE EXCEPTION 'LOTE ABORTADO: estrutura diverge do estado anterior'; END IF;
END
$post$;
