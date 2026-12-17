# Evidências de aplicação D–H (Cloud, 17/12/2026)

Pré: PG 17.11; fingerprints = pós-C (bfbbda4a / ea1ddeb8 / e93cbf65, 43 funções); simulação PG 17.5 (PGlite 0.3.16) com espelho dos dados reais: D–I ok.

| Lote | Aplicação       | Fingerprint pós (funções / relações / estrutura) | Funções | Sonda           | Linhas existentes                                          | anon             |
| ---- | --------------- | ------------------------------------------------ | ------- | --------------- | ---------------------------------------------------------- | ---------------- |
| D    | ok (guarda pós) | 9e61df38 / 9c515514 / 8b041d20                   | 47      | 10 ok, 0 falhas | inalteradas                                                | só 2 validadores |
| E    | ok (guarda pós) | f6c77ca8 / 7405bbcc / eb2c57d4                   | 55      | 17 ok, 0 falhas | inalteradas                                                | só 2 validadores |
| F    | ok (guarda pós) | 33e0060a / 55696c45 / d9356604                   | 58      | 24 ok, 0 falhas | inalteradas (domínio existente segue pending_verification) | só 2 validadores |
| G    | ok (guarda pós) | 867fb3a4 / 55696c45 / a137bf47                   | 61      | 30 ok, 0 falhas | inalteradas                                                | só 2 validadores |
| H    | ok (guarda pós) | b0b3daa0 / 55696c45 / a137bf47                   | 62      | 35 ok, 0 falhas | inalteradas                                                | só 2 validadores |

Regressão A–C (sonda-lote-c) após H: 19 ok, 0 falhas. Estado final: 35 tabelas com RLS, 053 ausente, 0 políticas JORNADA ativas, domínio existente pending_verification.
