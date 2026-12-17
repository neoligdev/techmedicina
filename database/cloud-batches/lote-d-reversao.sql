-- REVERSÃO DO LOTE D — gerada da diferença do catálogo; só funciona com as tabelas novas vazias.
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='9e61df38c91180310feb19d6b71150a8') THEN RAISE EXCEPTION 'LOTE ABORTADO: funcoes divergem do estado do lote aplicado'; END IF;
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='9c515514dc9675684f963b3bf7936ff4') THEN RAISE EXCEPTION 'LOTE ABORTADO: permissoes divergem do estado do lote aplicado'; END IF;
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='8b041d201946b5dd33712cef288da227') THEN RAISE EXCEPTION 'LOTE ABORTADO: estrutura diverge do estado do lote aplicado'; END IF;
  IF NOT ((SELECT count(*) FROM public.tm_domain_dns_proofs)=0) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_domain_dns_proofs tem dados; reversao exigiria perda de dados'; END IF;
  IF NOT ((SELECT count(*) FROM public.tm_domain_challenge_audit)=0) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_domain_challenge_audit tem dados; reversao exigiria perda de dados'; END IF;
  IF NOT ((SELECT count(*) FROM public.tm_domain_challenges)=0) THEN RAISE EXCEPTION 'LOTE ABORTADO: tm_domain_challenges tem dados; reversao exigiria perda de dados'; END IF;
END
$pre$;
DROP TABLE public.tm_domain_dns_proofs;
DROP TABLE public.tm_domain_challenge_audit;
DROP TABLE public.tm_domain_challenges;
DROP FUNCTION public.tm_read_domain_dns_proof(uuid, uuid);
DROP FUNCTION public.tm_record_domain_dns_proof(uuid, uuid, uuid, integer, timestamp with time zone, text);
DROP FUNCTION public.tm_read_domain_challenge(uuid);
DROP FUNCTION public.tm_issue_domain_challenge(uuid, integer, text, timestamp with time zone);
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='bfbbda4aed4ff569dab5001512e6ee33') THEN RAISE EXCEPTION 'LOTE ABORTADO: funcoes divergem do estado anterior'; END IF;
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='ea1ddeb818fbb9cca02a6b520be7ba32') THEN RAISE EXCEPTION 'LOTE ABORTADO: permissoes divergem do estado anterior'; END IF;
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
 (SELECT count(*) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace)::int AS function_count) f)='e93cbf656aa673a6fe0204e1b0cf1f2c') THEN RAISE EXCEPTION 'LOTE ABORTADO: estrutura diverge do estado anterior'; END IF;
END
$post$;
