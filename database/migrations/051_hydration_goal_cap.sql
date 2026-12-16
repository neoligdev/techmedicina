-- 051: teto técnico provisório de 5.000 mL para a META diária de hidratação (diretriz do proprietário, 16/12/2026).
-- Não é recomendação médica: a meta continua individual e informada pelo paciente/equipe.
-- Escopo: somente a meta. Registros de consumo (tm_hydration_records) não são truncados nem limitados aqui.
-- Exceções autorizadas por profissional ainda não existem: dependem de regra clínica aprovada (pendente).
-- Histórico preservado: a 045 não é editada; linhas e recibos já gravados não são alterados.
-- A trava vale para novas gravações (INSERT ou UPDATE que defina meta acima do teto).
CREATE FUNCTION public.tm_enforce_hydration_goal_cap()
RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
  IF jsonb_typeof(NEW.settings->'dailyGoalMl')='number'
     AND (NEW.settings->>'dailyGoalMl')::numeric>5000 THEN
    RAISE EXCEPTION 'Invalid goal' USING ERRCODE='22023';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.tm_enforce_hydration_goal_cap() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER tm_hydration_goal_cap
BEFORE INSERT OR UPDATE OF settings ON public.tm_hydration_preferences
FOR EACH ROW EXECUTE FUNCTION public.tm_enforce_hydration_goal_cap();
