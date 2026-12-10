/* Imprime manual/manual.html a PDF con Chrome sin ventana («npm run manual-pdf»): A4, con índice enlazado. */
import { existsSync, mkdtempSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), ".."),
  pdf = join(raiz, "manual", "JMG-ELECTRIC-Manual-v3.4.pdf"),
  chrome = [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
  ].find(existsSync),
  antes = Date.now();
spawnSync(chrome, [
  "--headless=new",
  "--disable-gpu",
  "--allow-file-access-from-files",
  `--user-data-dir=${mkdtempSync(join(tmpdir(), "jmg-man-"))}`,
  "--no-first-run",
  "--no-pdf-header-footer",
  "--virtual-time-budget=8000",
  `--print-to-pdf=${pdf}`,
  pathToFileURL(join(raiz, "manual", "manual.html")).href
]);
const s = statSync(pdf);
if (s.mtimeMs < antes) {
  console.error("✘ El PDF no se actualizó (¿está abierto en otro programa?)");
  process.exit(1);
}
console.log(`✔ ${pdf} · ${(s.size / 1e6).toFixed(1)} MB`);
