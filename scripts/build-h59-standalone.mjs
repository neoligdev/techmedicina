// Gera uma versão em arquivo único da ferramenta de diagnóstico H59, que abre
// com duplo clique (file://), sem Node nem servidor. O script fica embutido e é
// autorizado na CSP pelo seu hash SHA-256; a rede continua bloqueada.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "tools", "h59-diagnostico");
export const STANDALONE_PATH = resolve(root, "h59-diagnostico-arquivo-unico.html");

export function buildStandalone() {
  const gatt = readFileSync(resolve(root, "gatt.mjs"), "utf8").replace(/^export /gm, "");
  const app = readFileSync(resolve(root, "app.mjs"), "utf8").replace(
    /^import \{[\s\S]*?\} from "\.\/gatt\.mjs";\n/m,
    "",
  );
  if (/^import /m.test(app)) throw new Error("app.mjs tem imports não suportados no arquivo único");
  const script = `\n"use strict";\n${gatt}\n${app}\n`;
  const hash = createHash("sha256").update(script, "utf8").digest("base64");
  let html = readFileSync(resolve(root, "index.html"), "utf8");
  html = html.replace("script-src 'self'", `script-src 'sha256-${hash}'`);
  const tag = '<script type="module" src="./app.mjs"></script>';
  if (!html.includes(tag)) throw new Error("tag de script não encontrada em index.html");
  html = html.replace(tag, () => `<script type="module">${script}</script>`);
  return `<!-- Arquivo gerado por scripts/build-h59-standalone.mjs. Não editar à mão. -->\n${html}`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  writeFileSync(STANDALONE_PATH, buildStandalone());
  console.log("gerado:", STANDALONE_PATH);
}
