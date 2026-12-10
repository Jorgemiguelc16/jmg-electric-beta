/* Casos de verificación del manual («npm run manual-casos»): calcula con el motor actual los casos C1 a C8 de
   pruebas/casos.js y escribe manual/casos.js (capítulo «Casos de verificación» de la Parte III), para que el manual
   nunca muestre resultados de una versión anterior. Las descripciones de cada caso se conservan del archivo. */
const vm = require("vm");
const { readFileSync, writeFileSync } = require("fs");
const { join } = require("path");
const { crearContexto } = require("./contexto.js");

const raiz = join(__dirname, ".."),
  archivo = join(raiz, "manual", "casos.js");
const { ctx, cargar } = crearContexto();
cargar("pruebas/casos.js");
const version = vm.runInContext("VERSION", ctx);

// Descripciones escritas a mano (se conservan)
const antes = {};
try {
  const t = readFileSync(archivo, "utf8"),
    m = t.match(/const CASOS=(\[[\s\S]*\]);/);
  if (m) JSON.parse(m[1]).forEach(c => (antes[c.id] = c));
} catch (e) {}

const r2 = x => +Number(x).toFixed(2);
const casos = vm
  .runInContext("CASOS_PRUEBA", ctx)
  .filter(c => /^C\d+$/.test(c.id))
  .map(cp => {
    const p = vm.runInContext("proyectoDe", ctx)(JSON.parse(JSON.stringify(cp.p))),
      r = vm.runInContext("calcular", ctx)(p),
      multi = r.mode === "multi",
      nCir = {};
    r.circ.forEach(c => (nCir[c.tab] = (nCir[c.tab] || 0) + 1));
    const a = antes[cp.id] || {};
    return {
      id: cp.id,
      tit: a.tit || cp.tit.replace(/ \(ejemplo de la app\)$/, ""),
      desc: a.desc || "",
      sis: r.alims[0].s.nom,
      ...(multi ? {} : { area: r.area }),
      MD: r2(multi ? r.MD : r.md.MD),
      CI: r2(r.CI),
      contratada: r.contratada,
      alims: r.alims.map(x => ({
        d: x.desc,
        P: r2(x.P),
        I: r2(x.I),
        Id: r2(x.Id),
        itm: x.itm,
        cond: `${x.s.n}-1×${x.S}`,
        St: x.St,
        dv: r2(x.dVp),
        ac: r2(x.dvAc),
        ok: !!x.ok
      })),
      nCirc: r.circ.length,
      tabs: Object.entries(nCir)
        .map(([t, n]) => `${t} (${n})`)
        .join(", "),
      maxDV: r2(Math.max(0, ...r.circ.map(c => c.dVt || 0))),
      pat: r2(r.pat.Rn),
      nVar: r.pat.nVar,
      desb: r.bal && r.bal.desb != null ? +Number(r.bal.desb).toFixed(1) : null,
      icc: r2(r.iccTG),
      ok: r.alims.every(x => x.ok) && r.circ.every(c => c.ok) && !!r.pat.ok
    };
  });
writeFileSync(
  archivo,
  `/* Casos de verificación calculados con el motor de JMG - ELECTRIC ${version} («npm run manual-casos»; no lo edite a mano) */\nconst CASOS=${JSON.stringify(casos)};\n`
);
console.log(`✔ manual/casos.js · ${casos.length} casos con el motor ${version}`);
casos.forEach(c => console.log(`  ${c.id}  MD ${c.MD} W · ${c.tabs} · ${c.ok ? "conforme" : "revisar"}`));
