import { describe, expect, it } from "vitest";
import {
  bytesToHex,
  decodeCharacteristic,
  describeProperties,
  maskSensitive,
  normalizeUuid,
  parseBatteryLevel,
  parseBodySensorLocation,
  parseHeartRateMeasurement,
  parseUuidList,
  shortUuid,
} from "../../../../tools/h59-diagnostico/gatt.mjs";

describe("normalização de UUID", () => {
  it("expande 16 e 32 bits para a base do SIG", () => {
    expect(normalizeUuid("180D")).toBe("0000180d-0000-1000-8000-00805f9b34fb");
    expect(normalizeUuid("0x2a37")).toBe("00002a37-0000-1000-8000-00805f9b34fb");
    expect(normalizeUuid(0x180f)).toBe("0000180f-0000-1000-8000-00805f9b34fb");
    expect(normalizeUuid("0000fee7")).toBe("0000fee7-0000-1000-8000-00805f9b34fb");
  });
  it("aceita 128 bits e rejeita lixo", () => {
    expect(normalizeUuid("6E400001-B5A3-F393-E0A9-E50E24DCCA9E")).toBe(
      "6e400001-b5a3-f393-e0a9-e50e24dcca9e",
    );
    expect(normalizeUuid("xyz")).toBeNull();
    expect(normalizeUuid(-1)).toBeNull();
  });
  it("shortUuid só para a base do SIG", () => {
    expect(shortUuid("00002a19-0000-1000-8000-00805f9b34fb")).toBe(0x2a19);
    expect(shortUuid("6e400001-b5a3-f393-e0a9-e50e24dcca9e")).toBeNull();
  });
  it("lista colada separa válidos, inválidos e remove duplicados", () => {
    const r = parseUuidList("fee7, 0xFEE7\nnada 180a");
    expect(r.valid).toEqual([
      "0000fee7-0000-1000-8000-00805f9b34fb",
      "0000180a-0000-1000-8000-00805f9b34fb",
    ]);
    expect(r.invalid).toEqual(["nada"]);
  });
});

describe("Heart Rate Measurement (0x2A37)", () => {
  it("uint8 sem campos opcionais", () => {
    expect(parseHeartRateMeasurement([0x00, 72])).toEqual({
      ok: true,
      bpm: 72,
      sensorContact: "unsupported",
      energyKj: null,
      rrMs: [],
    });
  });
  it("uint16, contato detectado, energia e RR", () => {
    // flags: 0x01 uint16 | 0x06 contato suportado+detectado | 0x08 energia | 0x10 RR
    const data = [0x1f, 0x2c, 0x01, 0x10, 0x00, 0x00, 0x04, 0x00, 0x02];
    const r = parseHeartRateMeasurement(data);
    expect(r).toEqual({
      ok: true,
      bpm: 300,
      sensorContact: "detected",
      energyKj: 16,
      rrMs: [1000, 500],
    });
  });
  it("contato suportado mas não detectado", () => {
    const r = parseHeartRateMeasurement([0x04, 60]);
    expect(r.ok && r.sensorContact).toBe("not_detected");
  });
  it("rejeita pacotes truncados", () => {
    expect(parseHeartRateMeasurement([0x00])).toEqual({ ok: false, error: "curto" });
    expect(parseHeartRateMeasurement([0x01, 0x48])).toEqual({ ok: false, error: "curto" });
    expect(parseHeartRateMeasurement([0x10, 60, 0x00])).toEqual({
      ok: false,
      error: "rr_incompleto",
    });
    expect(parseHeartRateMeasurement([0x08, 60, 0x01])).toEqual({ ok: false, error: "curto" });
  });
});

describe("Battery Level e Body Sensor Location", () => {
  it("bateria em faixa e fora de faixa", () => {
    expect(parseBatteryLevel([87])).toEqual({ ok: true, percent: 87 });
    expect(parseBatteryLevel([101])).toEqual({ ok: false, error: "fora_da_faixa", raw: 101 });
    expect(parseBatteryLevel([])).toEqual({ ok: false, error: "vazio" });
  });
  it("local do sensor", () => {
    expect(parseBodySensorLocation([2])).toEqual({ ok: true, location: "wrist" });
    expect(parseBodySensorLocation([9])).toEqual({ ok: true, location: "reserved", raw: 9 });
  });
});

describe("decodificação genérica", () => {
  it("característica desconhecida fica só em hex", () => {
    expect(
      decodeCharacteristic("6e400003-b5a3-f393-e0a9-e50e24dcca9e", new Uint8Array([0xab, 0x01])),
    ).toEqual({
      known: false,
      hex: "ab 01",
    });
  });
  it("strings do Device Information e marcação de sensível", () => {
    const enc = new TextEncoder();
    const m = decodeCharacteristic("2a29", enc.encode("Fabricante X\0"));
    expect(m).toMatchObject({
      known: true,
      name: "manufacturer_name",
      value: "Fabricante X",
      sensitive: false,
    });
    const s = decodeCharacteristic("2a25", enc.encode("SN123456"));
    expect(s).toMatchObject({ known: true, name: "serial_number", sensitive: true });
  });
  it("DataView e ArrayBuffer", () => {
    const buf = new Uint8Array([0x00, 0x48]).buffer;
    expect(bytesToHex(new DataView(buf))).toBe("00 48");
    expect(decodeCharacteristic(0x2a37, buf)).toMatchObject({ known: true, value: { bpm: 72 } });
  });
  it("propriedades e máscara", () => {
    expect(describeProperties({ read: true, notify: true, write: false })).toEqual([
      "read",
      "notify",
    ]);
    expect(describeProperties(null)).toEqual([]);
    expect(maskSensitive("SN123456")).toBe("****3456");
    expect(maskSensitive("ab")).toBe("****");
  });
});

describe("a ferramenta nunca escreve no dispositivo", () => {
  it("app.mjs não usa writeValue nem comandos", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const src = readFileSync(resolve(process.cwd(), "tools/h59-diagnostico/app.mjs"), "utf8");
    expect(src).not.toMatch(
      /writeValue|writeValueWithResponse|writeValueWithoutResponse|writeDescriptor/,
    );
    expect(src).not.toMatch(/fetch\(|XMLHttpRequest|WebSocket|sendBeacon/);
  });
});

describe("versão em arquivo único", () => {
  it("está atualizada em relação aos fontes e mantém a rede bloqueada", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const scriptPath: string = resolve(process.cwd(), "scripts/build-h59-standalone.mjs");
    const mod = (await import(/* @vite-ignore */ scriptPath)) as {
      buildStandalone: () => string;
      STANDALONE_PATH: string;
    };
    const committed = readFileSync(mod.STANDALONE_PATH, "utf8");
    expect(committed).toBe(mod.buildStandalone());
    expect(committed).toContain("connect-src 'none'");
    expect(committed).not.toMatch(/writeValue|fetch\(|XMLHttpRequest|WebSocket/);
  });
});
