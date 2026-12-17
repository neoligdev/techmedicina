// Verificação de bancada da ferramenta H59 com um dispositivo BLE SIMULADO
// (injetado no navegador). Não representa a pulseira real: só exercita a interface.
const { chromium } = require("playwright");
const file = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  await p.addInitScript(() => {
    const base = (s) => `0000${s}-0000-1000-8000-00805f9b34fb`;
    const writes = [];
    window.__writes = writes;
    window.__requestOptions = null;
    const mkChar = (uuid, props, value, notifyValue) => {
      const listeners = [];
      return {
        uuid,
        properties: Object.fromEntries(
          ["read", "notify", "write"].map((k) => [k, props.includes(k)]),
        ),
        readValue: async () => new DataView(Uint8Array.from(value).buffer),
        writeValue: async () => writes.push(uuid),
        addEventListener: (_t, fn) => listeners.push(fn),
        startNotifications: async () => {
          setTimeout(
            () =>
              listeners.forEach((fn) =>
                fn({ target: { value: new DataView(Uint8Array.from(notifyValue).buffer) } }),
              ),
            50,
          );
        },
      };
    };
    const services = [
      {
        uuid: base("180d"),
        chars: [
          mkChar(base("2a37"), ["notify"], [], [0x00, 71]),
          mkChar(base("2a38"), ["read"], [2]),
        ],
      },
      { uuid: base("180f"), chars: [mkChar(base("2a19"), ["read", "notify"], [64], [63])] },
      {
        uuid: base("180a"),
        chars: [mkChar(base("2a25"), ["read"], [...new TextEncoder().encode("SN99887766")])],
      },
      {
        uuid: "11111111-2222-3333-4444-555555555555",
        chars: [
          mkChar("11111111-2222-3333-4444-555555555556", ["notify", "write"], [], [0xab, 0xcd]),
        ],
      },
    ];
    navigator.bluetooth = {
      requestDevice: async (opts) => {
        window.__requestOptions = opts;
        return {
          name: "SIMULADO",
          addEventListener: () => {},
          gatt: {
            connect: async () => ({
              getPrimaryServices: async () =>
                services.map((s) => ({ uuid: s.uuid, getCharacteristics: async () => s.chars })),
            }),
            disconnect: () => {},
          },
        };
      },
    };
  });
  await p.goto(file);
  await p.fill("#uuids", "11111111-2222-3333-4444-555555555555, lixo");
  await p.click("#conectar");
  await p.waitForSelector("text=enumeracao_concluida", { timeout: 3000 }).catch(() => {});
  await p.waitForFunction(() =>
    document.querySelector("#log").textContent.includes("enumeracao_concluida"),
  );
  for (const btn of await p.$$("button:has-text('Ouvir notificações')")) await btn.click();
  await p.waitForTimeout(300);
  const log = await p.textContent("#log");
  const summary = await p.textContent("#resumo");
  const opts = await p.evaluate(() => window.__requestOptions);
  const writes = await p.evaluate(() => window.__writes);
  const checks = {
    pediu_servicos_padrao_e_colados:
      opts.optionalServices.includes("11111111-2222-3333-4444-555555555555") &&
      opts.optionalServices.includes(0x180d),
    uuid_invalido_registrado: log.includes("uuid_ignorado"),
    resumo_fc: /Frequência cardíaca padrão \(0x180D\): ENCONTRADO/.test(summary),
    resumo_outros: summary.includes("11111111-2222-3333-4444-555555555555"),
    leu_local_pulso: log.includes('"location":"wrist"'),
    leu_bateria: log.includes('"percent":64'),
    serie_mascarada: log.includes("******7766") && !log.includes("SN99887766"),
    notificacao_fc: log.includes('"bpm":71'),
    notificacao_desconhecida_hex: log.includes('"hex":"ab cd"'),
    nenhuma_escrita: writes.length === 0,
    sem_erros: errs.length === 0,
  };
  console.log(JSON.stringify(checks, null, 1));
  if (errs.length) console.log(errs);
  await b.close();
  process.exit(Object.values(checks).every(Boolean) ? 0 : 1);
})();
