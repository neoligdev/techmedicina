// Parsers e utilidades GATT para a ferramenta de diagnóstico da pulseira H59.
// Somente características PADRÃO publicadas pelo Bluetooth SIG (GATT Specification
// Supplement / Assigned Numbers). Nada aqui é específico do fabricante: serviços
// desconhecidos são apenas listados e registrados em hexadecimal, sem interpretação.

export const BASE_UUID_SUFFIX = "-0000-1000-8000-00805f9b34fb";

/** Serviços padrão que a ferramenta sabe ler. */
export const STANDARD_SERVICES = Object.freeze({
  device_information: 0x180a,
  battery_service: 0x180f,
  heart_rate: 0x180d,
});

/** Características padrão interpretadas. */
export const STANDARD_CHARACTERISTICS = Object.freeze({
  0x2a29: { name: "manufacturer_name", kind: "utf8" },
  0x2a24: { name: "model_number", kind: "utf8" },
  0x2a25: { name: "serial_number", kind: "utf8", sensitive: true },
  0x2a27: { name: "hardware_revision", kind: "utf8" },
  0x2a26: { name: "firmware_revision", kind: "utf8" },
  0x2a28: { name: "software_revision", kind: "utf8" },
  0x2a19: { name: "battery_level", kind: "battery" },
  0x2a37: { name: "heart_rate_measurement", kind: "heart_rate" },
  0x2a38: { name: "body_sensor_location", kind: "body_sensor_location" },
});

const BODY_SENSOR_LOCATIONS = ["other", "chest", "wrist", "finger", "hand", "ear_lobe", "foot"];

/** Converte um UUID de 16 bits, 32 bits ou 128 bits para a forma canônica de 128 bits. */
export function normalizeUuid(input) {
  if (typeof input === "number") {
    if (!Number.isInteger(input) || input < 0 || input > 0xffffffff) return null;
    return input.toString(16).padStart(8, "0") + BASE_UUID_SUFFIX;
  }
  if (typeof input !== "string") return null;
  const s = input.trim().toLowerCase().replace(/^0x/, "");
  if (/^[0-9a-f]{4}$/.test(s)) return "0000" + s + BASE_UUID_SUFFIX;
  if (/^[0-9a-f]{8}$/.test(s)) return s + BASE_UUID_SUFFIX;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(s)) return s;
  return null;
}

/** Retorna o número de 16 bits se o UUID estiver na base do SIG; senão null. */
export function shortUuid(uuid) {
  const n = normalizeUuid(uuid);
  if (!n || !n.endsWith(BASE_UUID_SUFFIX) || !n.startsWith("0000")) return null;
  return parseInt(n.slice(4, 8), 16);
}

/** Lê a lista de UUIDs colada pelo usuário (vírgula, espaço ou quebra de linha). */
export function parseUuidList(text) {
  const valid = [];
  const invalid = [];
  for (const token of String(text ?? "").split(/[\s,;]+/)) {
    if (!token) continue;
    const n = normalizeUuid(token);
    if (n) {
      if (!valid.includes(n)) valid.push(n);
    } else invalid.push(token);
  }
  return { valid, invalid };
}

function toBytes(data) {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (ArrayBuffer.isView(data))
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  if (Array.isArray(data)) return Uint8Array.from(data);
  throw new TypeError("dados BLE inválidos");
}

export function bytesToHex(data) {
  return Array.from(toBytes(data), (b) => b.toString(16).padStart(2, "0")).join(" ");
}

export function parseUtf8(data) {
  return new TextDecoder("utf-8", { fatal: false }).decode(toBytes(data)).replace(/\0+$/, "");
}

/** Battery Level (0x2A19): uint8, 0–100 %. */
export function parseBatteryLevel(data) {
  const b = toBytes(data);
  if (b.length < 1) return { ok: false, error: "vazio" };
  const v = b[0];
  if (v > 100) return { ok: false, error: "fora_da_faixa", raw: v };
  return { ok: true, percent: v };
}

/** Body Sensor Location (0x2A38): uint8 enumerado. */
export function parseBodySensorLocation(data) {
  const b = toBytes(data);
  if (b.length < 1) return { ok: false, error: "vazio" };
  const loc = BODY_SENSOR_LOCATIONS[b[0]];
  return loc ? { ok: true, location: loc } : { ok: true, location: "reserved", raw: b[0] };
}

/**
 * Heart Rate Measurement (0x2A37).
 * flags bit0: formato (0 = uint8, 1 = uint16); bits1-2: contato do sensor;
 * bit3: energia gasta presente (uint16, kJ); bit4: intervalos RR presentes
 * (uint16 cada, resolução 1/1024 s). Little-endian.
 */
export function parseHeartRateMeasurement(data) {
  const b = toBytes(data);
  if (b.length < 2) return { ok: false, error: "curto" };
  const flags = b[0];
  const hr16 = (flags & 0x01) !== 0;
  const contactSupported = (flags & 0x04) !== 0;
  const contactDetected = (flags & 0x02) !== 0;
  const energyPresent = (flags & 0x08) !== 0;
  const rrPresent = (flags & 0x10) !== 0;
  let i = 1;
  const need = (n) => i + n <= b.length;
  let bpm;
  if (hr16) {
    if (!need(2)) return { ok: false, error: "curto" };
    bpm = b[i] | (b[i + 1] << 8);
    i += 2;
  } else {
    bpm = b[i];
    i += 1;
  }
  let energyKj = null;
  if (energyPresent) {
    if (!need(2)) return { ok: false, error: "curto" };
    energyKj = b[i] | (b[i + 1] << 8);
    i += 2;
  }
  const rrMs = [];
  if (rrPresent) {
    if ((b.length - i) % 2 !== 0) return { ok: false, error: "rr_incompleto" };
    while (i < b.length) {
      const raw = b[i] | (b[i + 1] << 8);
      rrMs.push(Math.round((raw * 1000) / 1024));
      i += 2;
    }
  }
  return {
    ok: true,
    bpm,
    sensorContact: contactSupported
      ? contactDetected
        ? "detected"
        : "not_detected"
      : "unsupported",
    energyKj,
    rrMs,
  };
}

/** Interpreta uma característica padrão; para as desconhecidas, retorna só o hex. */
export function decodeCharacteristic(uuid, data) {
  const short = shortUuid(uuid);
  const spec = short !== null ? STANDARD_CHARACTERISTICS[short] : undefined;
  const hex = bytesToHex(data);
  if (!spec) return { known: false, hex };
  let value;
  switch (spec.kind) {
    case "utf8":
      value = parseUtf8(data);
      break;
    case "battery":
      value = parseBatteryLevel(data);
      break;
    case "heart_rate":
      value = parseHeartRateMeasurement(data);
      break;
    case "body_sensor_location":
      value = parseBodySensorLocation(data);
      break;
    default:
      value = null;
  }
  return { known: true, name: spec.name, sensitive: spec.sensitive === true, value, hex };
}

/** Lista as propriedades declaradas de uma característica (BluetoothCharacteristicProperties). */
export function describeProperties(props) {
  const names = [
    "broadcast",
    "read",
    "writeWithoutResponse",
    "write",
    "notify",
    "indicate",
    "authenticatedSignedWrites",
    "reliableWrite",
    "writableAuxiliaries",
  ];
  return names.filter((n) => props && props[n] === true);
}

/** Mascara valores sensíveis (ex.: número de série) antes de exportar. */
export function maskSensitive(text) {
  const s = String(text ?? "");
  if (s.length <= 4) return "****";
  return "*".repeat(s.length - 4) + s.slice(-4);
}
