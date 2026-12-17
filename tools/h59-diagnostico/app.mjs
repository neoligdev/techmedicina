import {
  STANDARD_SERVICES,
  normalizeUuid,
  decodeCharacteristic,
  describeProperties,
  maskSensitive,
  parseUuidList,
} from "./gatt.mjs";

const $ = (id) => document.getElementById(id);
const session = {
  startedAt: new Date().toISOString(),
  userAgent: navigator.userAgent,
  device: null,
  services: [],
  events: [],
};
let device = null;

function log(type, detail) {
  const entry = { at: new Date().toISOString(), type, ...detail };
  session.events.push(entry);
  $("log").textContent += `${entry.at} ${type} ${JSON.stringify(detail)}\n`;
  $("log").scrollTop = $("log").scrollHeight;
}

function safeValue(decoded) {
  if (decoded.known && decoded.sensitive)
    return { ...decoded, value: maskSensitive(String(decoded.value)), hex: "(oculto)" };
  return decoded;
}

if (!("bluetooth" in navigator)) {
  $("suporte").textContent =
    "Este navegador não oferece Web Bluetooth. Use Chrome ou Edge no Android, Windows, macOS ou Linux. iOS/Safari não suporta.";
  $("conectar").disabled = true;
} else {
  $("suporte").textContent =
    "Web Bluetooth disponível. A página precisa ser aberta via https:// ou http://localhost.";
}

$("conectar").addEventListener("click", async () => {
  const { valid, invalid } = parseUuidList($("uuids").value);
  if (invalid.length) log("uuid_ignorado", { invalid });
  const optionalServices = [...Object.values(STANDARD_SERVICES), ...valid];
  const prefix = $("prefixo").value.trim();
  const options =
    $("filtro").checked && prefix
      ? { filters: [{ namePrefix: prefix }], optionalServices }
      : { acceptAllDevices: true, optionalServices };
  try {
    device = await navigator.bluetooth.requestDevice(options);
    session.device = { name: device.name ?? null };
    log("dispositivo_escolhido", { name: device.name ?? null });
    device.addEventListener("gattserverdisconnected", () => {
      log("desconectado", {});
      $("desconectar").disabled = true;
    });
    const server = await device.gatt.connect();
    log("conectado", {});
    $("desconectar").disabled = false;
    $("exportar").disabled = false;
    await enumerate(server);
  } catch (err) {
    log("erro", { name: err?.name, message: err?.message });
  }
});

$("anotar").addEventListener("click", () => {
  const text = $("nota").value.trim().slice(0, 300);
  if (!text) return;
  log("anotacao", { text });
  $("nota").value = "";
});

$("desconectar").addEventListener("click", () => device?.gatt?.disconnect());

$("exportar").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(session, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `h59-diagnostico-${session.startedAt.replace(/[:.]/g, "-")}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});

async function enumerate(server) {
  const container = $("servicos");
  container.textContent = "";
  session.services = [];
  let services = [];
  try {
    services = await server.getPrimaryServices();
  } catch (err) {
    log("erro_servicos", { name: err?.name, message: err?.message });
    return;
  }
  for (const service of services) {
    const svcRecord = { uuid: service.uuid, characteristics: [] };
    session.services.push(svcRecord);
    const box = document.createElement("div");
    box.className = "svc";
    box.innerHTML = `<strong>Serviço</strong> <code></code>`;
    box.querySelector("code").textContent = service.uuid;
    container.appendChild(box);
    let chars = [];
    try {
      chars = await service.getCharacteristics();
    } catch (err) {
      log("erro_caracteristicas", { service: service.uuid, message: err?.message });
    }
    for (const ch of chars) {
      const props = describeProperties(ch.properties);
      const rec = { uuid: ch.uuid, properties: props };
      svcRecord.characteristics.push(rec);
      const row = document.createElement("div");
      row.className = "chr";
      const label = document.createElement("code");
      label.textContent = `${ch.uuid} [${props.join(", ")}]`;
      row.appendChild(label);
      const out = document.createElement("div");
      out.className = "muted";
      row.appendChild(out);
      box.appendChild(row);

      const decodedProbe = decodeCharacteristic(ch.uuid, new Uint8Array());
      if (props.includes("read") && decodedProbe.known) {
        try {
          const v = await ch.readValue();
          const d = safeValue(decodeCharacteristic(ch.uuid, v));
          rec.read = d;
          out.textContent = JSON.stringify(d);
          log("leitura", { characteristic: ch.uuid, decoded: d });
        } catch (err) {
          log("erro_leitura", { characteristic: ch.uuid, message: err?.message });
        }
      } else if (props.includes("read")) {
        const btn = document.createElement("button");
        btn.textContent = "Ler (hex)";
        btn.addEventListener("click", async () => {
          try {
            const v = await ch.readValue();
            const d = decodeCharacteristic(ch.uuid, v);
            out.textContent = d.hex;
            log("leitura", { characteristic: ch.uuid, decoded: d });
          } catch (err) {
            log("erro_leitura", { characteristic: ch.uuid, message: err?.message });
          }
        });
        row.appendChild(btn);
      }
      if (props.includes("notify") || props.includes("indicate")) {
        const btn = document.createElement("button");
        btn.textContent = "Ouvir notificações";
        btn.addEventListener("click", async () => {
          try {
            ch.addEventListener("characteristicvaluechanged", (ev) => {
              const d = safeValue(decodeCharacteristic(ch.uuid, ev.target.value));
              out.textContent = d.known ? JSON.stringify(d.value) : d.hex;
              log("notificacao", { characteristic: ch.uuid, decoded: d });
            });
            await ch.startNotifications();
            btn.disabled = true;
            log("notificacoes_ativadas", { characteristic: ch.uuid });
          } catch (err) {
            log("erro_notificacao", { characteristic: ch.uuid, message: err?.message });
          }
        });
        row.appendChild(btn);
      }
    }
  }
  log("enumeracao_concluida", { services: session.services.length });
  renderSummary();
}

const STANDARD_LABELS = {
  device_information: "Informações do dispositivo (0x180A)",
  battery_service: "Bateria (0x180F)",
  heart_rate: "Frequência cardíaca padrão (0x180D)",
};

function renderSummary() {
  const found = new Set(session.services.map((s) => s.uuid));
  const ul = $("resumo");
  ul.textContent = "";
  const add = (text) => {
    const li = document.createElement("li");
    li.textContent = text;
    ul.appendChild(li);
  };
  const standard = [];
  for (const [key, short] of Object.entries(STANDARD_SERVICES)) {
    const present = found.has(normalizeUuid(short));
    standard.push({ service: key, present });
    add(`${STANDARD_LABELS[key] ?? key}: ${present ? "ENCONTRADO" : "não encontrado"}`);
  }
  const standardUuids = new Set(Object.values(STANDARD_SERVICES).map((v) => normalizeUuid(v)));
  const others = session.services.filter((s) => !standardUuids.has(s.uuid));
  add(
    others.length
      ? `Outros serviços liberados (não interpretados): ${others.length} — ${others.map((s) => s.uuid).join(", ")}`
      : "Outros serviços: nenhum liberado. Para vê-los, liste os UUIDs em chrome://bluetooth-internals e cole no campo acima.",
  );
  session.summary = { standard, otherServices: others.map((s) => s.uuid) };
}
