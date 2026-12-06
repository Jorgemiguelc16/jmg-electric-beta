/* Pruebas de lo que cambió («npm run probar»), solo para desarrollo: para trabajar rápido entre cambio y cambio.
   Mira los archivos cambiados (git status) y corre solo las pruebas que los tocan:
   - siempre: las del cálculo (34 casos) y del cálculo desde el plano, que tardan segundos;
   - formato (Prettier) de los archivos cambiados, y ESLint con el orden de carga si cambió algo de js/ o index.html;
   - planos, DXF y una muestra del Excel (uno de cada cuatro casos) solo si cambió lo que los dibuja;
   - de la interfaz, solo los archivos de herramientas/pruebas-ui/ con pruebas que usan lo cambiado (según
     herramientas/mapa.js). Lo que falla se repite una vez: si pasa al repetir, se avisa.
   «npm run probar -- potencias colores»: además, las pruebas de la interfaz cuyo nombre tenga esas palabras.
   Antes de publicar se corre siempre todo: «npm run verificar». */
import { execSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { raiz } from "./chrome.mjs";

const { cargar, pruebasDe, norm } = createRequire(import.meta.url)("./mapa.js");
const temas = process.argv.slice(2).filter(a => !a.startsWith("--"));

// Archivos cambiados respecto del último commit (también los nuevos); en un cambio de nombre, el nombre nuevo
const cambiados = execSync("git status --porcelain --untracked-files=all", { cwd: raiz, encoding: "utf8" })
  .split("\n")
  .filter(Boolean)
  .map(l => l.slice(3).split(" -> ").pop().replace(/^"|"$/g, ""))
  .filter(f => !f.startsWith("node_modules/"));
const hay = re => cambiados.some(f => re.test(f));

const M = cargar();
const archivosUI = new Set(),
  porque = [];
// Pruebas de la interfaz que usan lo cambiado
for (const [p, fs] of pruebasDe(
  cambiados.filter(f => f.startsWith("js/")),
  M
)) {
  archivosUI.add(
    p.archivo
      .split("/")
      .pop()
      .replace(/\.mjs$/, "")
  );
  porque.push(`${p.nombre}  ← ${[...new Set(fs)].map(f => f.split("/").pop()).join(", ")}`);
}
// Pruebas de la interfaz cambiadas
cambiados
  .filter(f => f.startsWith("herramientas/pruebas-ui/"))
  .forEach(f =>
    archivosUI.add(
      f
        .split("/")
        .pop()
        .replace(/\.mjs$/, "")
    )
  );
// Pruebas por tema pedido
for (const t of temas)
  for (const p of M.pruebas.filter(x => norm(x.nombre).includes(norm(t)))) {
    archivosUI.add(
      p.archivo
        .split("/")
        .pop()
        .replace(/\.mjs$/, "")
    );
    porque.push(`${p.nombre}  ← «${t}»`);
  }
// index.html cambiado sin pruebas elegidas: la prueba general de las ventanas
if (hay(/^index\.html$/) && !archivosUI.size) archivosUI.add("01-proyecto-ventanas");

const pasos = [];
const formato = cambiados.filter(f => /\.(js|mjs|css|html)$/.test(f) && !f.startsWith("pruebas/"));
if (formato.length) pasos.push(["Formato (Prettier)", "npx", ["prettier", "--check", ...formato]]);
if (hay(/^(js\/|index\.html)/)) pasos.push(["ESLint y orden de carga", "node", ["herramientas/revisar.js"]]);
pasos.push(["Cálculo (34 casos)", "node", ["herramientas/pruebas.js"]]);
pasos.push(["Cálculo desde el plano", "node", ["herramientas/pruebas-calc-plano.js"]]);
if (hay(/^js\/(planos|calculo|base|editor\/(laminas|dibujo|calculo))\//))
  pasos.push(["Planos (huellas)", "node", ["herramientas/pruebas-planos.js"]]);
if (hay(/^js\/(editor\/(plano|laminas|dibujo)|exportar)\/|^herramientas\/dxf/))
  pasos.push(["DXF", "node", ["herramientas/pruebas-dxf.js"]]);
if (hay(/^js\/(exportar|calculo|base|resultados)\//))
  pasos.push(["Excel (muestra de 9 casos)", "node", ["herramientas/pruebas-excel.mjs", "--muestra"]]);
if (archivosUI.size)
  pasos.push([
    `Interfaz (${[...archivosUI].sort().join(", ")})`,
    "node",
    ["herramientas/pruebas-ui.mjs", "--archivos=" + [...archivosUI].sort().join(",")]
  ]);

console.log(
  cambiados.length
    ? `Cambiados (${cambiados.length}): ${cambiados.slice(0, 12).join(", ")}${cambiados.length > 12 ? "…" : ""}`
    : "No hay archivos cambiados."
);
if (porque.length) {
  console.log("Pruebas de la interfaz elegidas:");
  [...new Set(porque)].slice(0, 20).forEach(x => console.log("  " + x));
}
const t0 = Date.now(),
  res = [];
for (const [nombre, cmd, args] of pasos) {
  const t = Date.now();
  let r = spawnSync(cmd, args, { cwd: raiz, encoding: "utf8", shell: process.platform === "win32" });
  let nota = "";
  if (r.status !== 0 && /Interfaz/.test(nombre)) {
    // Las pruebas de la interfaz a veces fallan por el tiempo de Chrome: se repiten una vez
    const r2 = spawnSync(cmd, args, { cwd: raiz, encoding: "utf8", shell: process.platform === "win32" });
    if (r2.status === 0) nota = " (falló una vez y pasó al repetir)";
    r = r2.status === 0 ? r2 : r;
  }
  const ok = r.status === 0,
    s = ((Date.now() - t) / 1000).toFixed(0);
  res.push(ok);
  console.log(`${ok ? "✔" : "✘"} ${nombre} · ${s} s${nota}`);
  if (!ok)
    (r.stdout + r.stderr)
      .split("\n")
      .filter(l => /✘|error|Error|warn/.test(l))
      .slice(0, 15)
      .forEach(l => console.log("    " + l.trim()));
}
const mal = res.filter(x => !x).length;
console.log(
  `\n${mal ? `✘ ${mal} de ${res.length} fallaron` : `✔ Todo bien (${res.length} pasos)`} en ${((Date.now() - t0) / 1000).toFixed(0)} s.` +
    " Antes de publicar: npm run verificar."
);
process.exit(mal ? 1 : 0);
