export declare const BASE_UUID_SUFFIX: string;
export declare const STANDARD_SERVICES: Readonly<Record<string, number>>;
export declare const STANDARD_CHARACTERISTICS: Readonly<
  Record<number, { name: string; kind: string; sensitive?: boolean }>
>;
type BleData = Uint8Array | ArrayBuffer | ArrayBufferView | number[];
export declare function normalizeUuid(input: string | number): string | null;
export declare function shortUuid(uuid: string | number): number | null;
export declare function parseUuidList(text: string): { valid: string[]; invalid: string[] };
export declare function bytesToHex(data: BleData): string;
export declare function parseUtf8(data: BleData): string;
export declare function parseBatteryLevel(
  data: BleData,
): { ok: true; percent: number } | { ok: false; error: string; raw?: number };
export declare function parseBodySensorLocation(
  data: BleData,
): { ok: true; location: string; raw?: number } | { ok: false; error: string };
export declare function parseHeartRateMeasurement(data: BleData):
  | {
      ok: true;
      bpm: number;
      sensorContact: "detected" | "not_detected" | "unsupported";
      energyKj: number | null;
      rrMs: number[];
    }
  | { ok: false; error: string };
export declare function decodeCharacteristic(
  uuid: string | number,
  data: BleData,
):
  | { known: false; hex: string }
  | { known: true; name: string; sensitive: boolean; value: unknown; hex: string };
export declare function describeProperties(
  props: Record<string, unknown> | null | undefined,
): string[];
export declare function maskSensitive(text: string): string;
