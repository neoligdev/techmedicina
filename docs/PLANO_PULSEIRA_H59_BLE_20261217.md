# Pulseira H59 — integração BLE direta: auditoria, ferramenta de diagnóstico e roteiro

Data: 17/12/2026. Frente paralela, que **não interfere** na homologação do Cloud: nenhuma migração, nenhum endpoint e nenhuma mudança no aplicativo publicado.

## 1. Regras desta frente

- Não inventar protocolos, comandos ou métricas. Só se interpreta o que tem especificação pública (Bluetooth SIG) ou o que for observado e confirmado em bancada.
- Não modificar firmware, não enviar comandos proprietários e não gravar características.
- OpenH59 e projetos semelhantes são **referência a investigar**, não prova de compatibilidade (PRD §6).
- Dados só de um dispositivo de teste usado pela equipe. Nenhum dado de paciente.

## 2. Auditoria do repositório

| Item                       | Situação                                                                                                                                                                                                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Código BLE / Web Bluetooth | **Não existe** (nenhum `navigator.bluetooth`, nenhum adaptador).                                                                                                                                                                                                          |
| Menções na interface       | `patient-home.tsx` (~1302), `health-dashboard.tsx` (~154), `plans/types.ts` (142–153), `clinic-policies-panel.tsx` (~726): textos e opções de plano, sem integração.                                                                                                      |
| Cadastro de dispositivos   | Rascunhos em `src/lib/devices/registration-*.server.ts` e rotas `api/platform/device-registration-*`, sobre as migrações 037–040, **somente locais (fora do Cloud)**.                                                                                                     |
| PRD                        | §6: cadeia planejada H59MAX → BLE → aplicativo → API → banco → IA, compatibilidade não confirmada. §25: gestão central da pulseira. §344: sincronização em segundo plano não garantida em PWA; iOS/Safari exige estudo à parte. Pendência sobre firmware e identificador. |

Conclusão: não há adaptador para auditar; o ponto de partida é descobrir o que a pulseira expõe.

## 3. Ferramenta de diagnóstico (entregue)

`tools/h59-diagnostico/` é uma página local que não entra no aplicativo publicado.

- `gatt.mjs` tem parsers das características padrão:
  - Device Information (0x180A: fabricante, modelo, série mascarada, revisões);
  - Battery Level (0x2A19);
  - Heart Rate Measurement (0x2A37: formato uint8/uint16, contato do sensor, energia em kJ, intervalos RR em 1/1024 s);
  - Body Sensor Location (0x2A38).
- `app.mjs` (interface em `index.html`):
  1. conecta pelo Web Bluetooth e enumera todos os serviços e características liberados, com suas propriedades;
  2. lê automaticamente só as características padrão;
  3. as desconhecidas são lidas em hexadecimal sob clique;
  4. "Ouvir notificações" é sempre opcional;
  5. exporta um registro em JSON.
- Segurança:
  - nenhuma chamada `writeValue`;
  - nenhuma rede (CSP `connect-src 'none'`);
  - número de série mascarado;
  - o teste automatizado garante a ausência de escrita e de rede no código.
- Testes: `src/lib/devices/ble/h59-diagnostic-gatt.test.ts` (15 casos).
- Limitação conhecida: ativar notificações grava o descritor padrão CCCD. É o mecanismo normal do BLE, não um comando do fabricante.

## 4. Roteiro dos primeiros testes físicos

**Etapa 0, preparação** (proprietário):

- pulseira H59/H59MAX de teste, carregada;
- celular Android com Chrome e o app **nRF Connect** (Nordic);
- notebook com Chrome.
- Anotar modelo, lote e versão de firmware, se o app do fabricante mostrar.

**Etapa 1, varredura passiva** (nRF Connect, sem conectar). Registrar:

- nome anunciado;
- UUIDs de serviço no anúncio;
- dados do fabricante (company ID);
- RSSI;
- intervalo de anúncio.

Repetir com o app do fabricante fechado e com ele aberto: algumas pulseiras não anunciam enquanto estão vinculadas a outro celular.

**Etapa 2, mapa GATT** (nRF Connect, conectando). Exportar a lista de serviços e características com propriedades. Não gravar nada.

**Etapa 3, ferramenta local** (Chrome):

1. Colar os UUIDs da etapa 2 em `tools/h59-diagnostico`.
2. Conectar.
3. Conferir se aparecem os serviços padrão 0x180D, 0x180F e 0x180A.
4. Exportar o JSON.

**Etapa 4, validação das medidas padrão** (somente se 0x180D existir):

- Ouvir 0x2A37 por 5 minutos em repouso.
- Comparar o BPM com uma referência (oxímetro ou contagem manual): **verificação de engenharia, não validação clínica**.
- Registrar a taxa de notificações e se há intervalos RR.

**Etapa 5, diagnóstico de viabilidade.** Classificar o resultado:

- **A**: serviços padrão suficientes. É possível integrar no PWA (Chrome/Android) só com padrões.
- **B**: os dados estão só em serviços proprietários. Exige documentação do fabricante ou engenharia reversa autorizada, uma decisão do proprietário sobre risco jurídico e técnico. Nada será interpretado sem essa decisão.
- **C**: não é possível conectar sem o app do fabricante (vínculo exclusivo, criptografia). Avaliar parceria, SDK oficial ou outro dispositivo.

**Etapa 6, plataformas.**

- Android/Chrome é o alvo inicial.
- iOS não tem Web Bluetooth no Safari: exige aplicativo nativo ou casca (ex.: Capacitor), uma decisão separada.
- Sincronização em segundo plano não é garantida em PWA (PRD §344).

## 5. Depois do diagnóstico (fora deste incremento)

Só com resultado **A** confirmado em bancada:

1. Adaptador `src/lib/devices/ble/` com os mesmos parsers (em TypeScript) e uma interface `DeviceAdapter`.
2. Vínculo do dispositivo ao paciente sobre as migrações 037–040 (que exigem autorização para o Cloud).
3. Envio das medidas à API com consentimento, origem "pulseira" e procedência registrada.
4. Uso pela IA só depois de validação clínica, decisão do proprietário e do responsável médico.

## 6. Decisões do proprietário

1. Disponibilizar a pulseira de teste e executar as etapas 0–3 (ou autorizar que alguém da equipe o faça).
2. Se o resultado for B: aceitar ou não a análise de protocolo proprietário.
3. Prioridade do iOS (aplicativo nativo) frente ao PWA no Android.
