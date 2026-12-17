import "@tanstack/react-start/server-only";
import { z } from "zod";

/**
 * Consulta TXT por DNS sobre HTTPS (RFC 8484, formato JSON). Funciona tanto em Node quanto no Cloudflare
 * Workers, onde node:dns não está disponível. Para reduzir o risco de um resolvedor comprometido ou com
 * cache envenenado, consulta resolvedores independentes e só devolve os registros que TODOS retornaram.
 */
export const DEFAULT_DOH_ENDPOINTS = [
  "https://cloudflare-dns.com/dns-query",
  "https://dns.google/resolve",
] as const;

const answerSchema = z
  .object({
    Status: z.number().int(),
    Answer: z
      .array(
        z
          .object({ name: z.string(), type: z.number().int(), data: z.string().max(4096) })
          .passthrough(),
      )
      .max(256)
      .optional(),
  })
  .passthrough();

/** Separa a representação textual de um TXT ("a" "b" com escapes \" \\ \DDD) em seus pedaços. */
export function parseTxtData(data: string): string[] | null {
  const chunks: string[] = [];
  let i = 0;
  while (i < data.length) {
    if (data[i] === " ") {
      i++;
      continue;
    }
    if (data[i] !== '"') {
      // Alguns resolvedores devolvem um único pedaço sem aspas.
      if (chunks.length === 0 && !data.includes('"')) return [data];
      return null;
    }
    i++;
    let chunk = "";
    let closed = false;
    while (i < data.length) {
      const c = data[i]!;
      if (c === "\\") {
        const next = data.slice(i + 1, i + 4);
        if (/^\d{3}$/.test(next)) {
          chunk += String.fromCharCode(Number(next));
          i += 4;
        } else if (i + 1 < data.length) {
          chunk += data[i + 1];
          i += 2;
        } else return null;
      } else if (c === '"') {
        closed = true;
        i++;
        break;
      } else {
        chunk += c;
        i++;
      }
    }
    if (!closed) return null;
    chunks.push(chunk);
  }
  return chunks;
}

const sameName = (a: string, b: string) =>
  a.toLowerCase().replace(/\.$/, "") === b.toLowerCase().replace(/\.$/, "");

async function queryOne(
  endpoint: string,
  name: string,
  fetcher: typeof fetch,
  signal?: AbortSignal,
) {
  const url = new URL(endpoint);
  url.searchParams.set("name", name);
  url.searchParams.set("type", "TXT");
  const response = await fetcher(url, {
    headers: { Accept: "application/dns-json" },
    redirect: "error",
    cache: "no-store",
    ...(signal ? { signal } : {}),
  });
  if (!response.ok) throw new Error("DoH unavailable");
  const body = answerSchema.parse(await response.json());
  if (body.Status === 3) return []; // NXDOMAIN: nenhum registro.
  if (body.Status !== 0) throw new Error("DoH failure");
  const records: string[][] = [];
  for (const answer of body.Answer ?? []) {
    if (answer.type !== 16 || !sameName(answer.name, name)) continue; // ignora CNAME e outros nomes
    const chunks = parseTxtData(answer.data);
    if (chunks) records.push(chunks);
  }
  return records;
}

export function createDohTxtResolver(
  endpoints: readonly string[] = DEFAULT_DOH_ENDPOINTS,
  fetcher: typeof fetch = fetch,
) {
  if (endpoints.length < 1) throw new Error("DoH endpoints required");
  return async (name: string): Promise<string[][]> => {
    const results = await Promise.all(
      endpoints.map((endpoint) => queryOne(endpoint, name, fetcher)),
    );
    const key = (chunks: string[]) => chunks.join("");
    const [first, ...rest] = results;
    return first!.filter((chunks) =>
      rest.every((other) => other.some((o) => key(o) === key(chunks))),
    );
  };
}
