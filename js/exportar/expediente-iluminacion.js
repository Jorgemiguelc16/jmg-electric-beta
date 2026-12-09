/* EXPEDIENTE TÉCNICO · CÁLCULO DE ILUMINACIÓN (RNE EM.010, Art. 6)
   Subcapítulo de la memoria de cálculo con el método de los lúmenes (r.ilum, js/calculo/iluminacion-calc.js): los
   criterios del proyectista con las suposiciones del factor de mantenimiento (Art. 6.5), las fórmulas, el resultado
   por ambiente y el reporte de consumo energético del alumbrado (Art. 6.8). Lo llama expediente()
   (js/exportar/expediente.js) con sus ayudas de tablas y notación (H: tbl, kv, mi, sb, fr, mx, el capítulo n1 y la
   última ecuación nEc). Devuelve { html, ne } (ne: la última ecuación numerada) o null sin cálculo. */
function exIluminacion(r, H) {
  const IL = r.ilum;
  if (!IL) return null;
  const { tbl, kv, mi, sb, fr, mx, n1, nEc } = H,
    P = IL.par,
    EST = { ok: "Cumple", bajo: "Bajo lo pedido", sinLum: "Sin luminarias", sinAmb: "Sin tipo", sinLux: "Sin valor" },
    A = [...IL.areas].sort((a, b) => a.ip - b.ip || a.nom.localeCompare(b.nom));
  let ec = nEc;
  const eq = () => `<em class="ex-eq">(${n1}.${++ec})</em>`;
  let h = `<p>Se calcula la iluminancia media de cada ambiente del diseño por el método de los lúmenes, como pide la Norma EM.010 (Art. 6.1), con los criterios que fija el proyectista (Art. 6.5). La iluminancia pedida es la mantenida mínima del Anexo de la norma para el tipo de ambiente, o la que fija el proyectista donde se indica «criterio».</p>`;
  h += kv(
    [
      ["Factor de mantenimiento (FM)", `${fmt(P.fm, 2)} · criterio del proyectista (Art. 6.5)`],
      ["Suposiciones del factor de mantenimiento", esc(IL.sup || "—")],
      [
        "Plano de trabajo",
        `${fmt(P.ht, 2)} m sobre el piso (en el piso donde el Anexo da la iluminancia a nivel del suelo)`
      ],
      ["Reflectancias techo / paredes / piso", `${fmt(P.rt, 0)} / ${fmt(P.rp, 0)} / ${fmt(P.rs, 0)} %`],
      ["Flujo de los tipos sin dato del fabricante", `potencia × ${fmt(P.ef, 0)} lm/W (criterio)`],
      ["Uso del alumbrado", `${fmt(P.hd, 1)} h al día · ${fmt(P.da, 0)} días al año (criterio)`]
    ],
    "Criterios del cálculo de iluminación",
    "Fuente: Norma EM.010, Art. 6; criterios del proyectista."
  );
  h += `<div class="ex-calc ex-form"><dl>
      <dt>Índice del local</dt><dd>${mx(`${mi("K")} = ${fr(`2 · ${mi("A")}`, `${mi("h")} · ${mi("P")}`)}`)}<span class="ex-dn">${mi("A")}: área; ${mi("P")}: perímetro; ${mi("h")}: altura de la luminaria sobre el plano de trabajo</span>${eq()}</dd>
      <dt>Luminarias necesarias</dt><dd>${mx(`${mi("N")} = ${fr(`${sb("E", "m")} · ${mi("A")}`, `${mi("Φ")} · ${mi("FU")} · ${mi("FM")}`)}`)}<span class="ex-dn">redondeado hacia arriba; ${mi("Φ")}: flujo de la luminaria; ${mi("FU")}: factor de utilización</span>${eq()}</dd>
      <dt>Iluminancia resultante</dt><dd>${mx(`${sb("E", "m")} = ${fr(`Σ(${mi("Φ")} · ${mi("FU")}) · ${mi("FM")}`, mi("A"))}`)}<span class="ex-dn">con las luminarias dibujadas dentro del ambiente</span>${eq()}</dd></dl></div>`;
  h += tbl(
    ["Ambiente", "Em pedida (lx)", "A (m²)", "K", "Luminaria", "FU", "N", "Dibujadas", "Em (lx)", "W/m²", "Estado"],
    A.map(a => [
      `${esc(a.nom || a.tipo || "Ambiente")}${a.tipo ? `<br><small>${esc(a.tipo)}${a.em ? ` · EM.010, Anexo ${esc(a.em)}` : ""}${a.luxEst && a.luxEst !== "norma" ? " · criterio" : ""}</small>` : ""}`,
      a.Em == null ? "—" : fmt(a.Em, 0),
      fmt(a.m2, 2),
      fmt(a.K, 2),
      a.ref ? `${esc(a.ref)} · ${fmt(a.lm, 0)} lm${a.lmEst ? " (est.)" : ""}` : "—",
      `${fmt(a.fu, 2)}${a.fuFab ? "" : "*"}`,
      a.N == null ? "—" : String(a.N),
      String(a.n),
      a.n ? `<b>${fmt(a.EmR, 0)}</b>` : "—",
      a.n ? fmt(a.Wm2, 1) : "—",
      a.estado === "ok" ? "Cumple" : `<b>${EST[a.estado]}</b>`
    ]),
    "",
    "Cálculo de iluminación por ambiente (método de los lúmenes)",
    "Fuente: cálculo del proyecto. * Factor de utilización de una tabla genérica de luminaria de distribución directa (criterio); sin asterisco, el del fabricante. (est.) flujo estimado con la eficacia."
  );
  h += kv(
    [
      ["Luminarias de alumbrado dibujadas", String(IL.tot.n)],
      ["Potencia instalada de alumbrado", `${fmt(IL.tot.W, 0)} W`],
      ["Área de los ambientes calculados", `${fmt(IL.tot.m2, 2)} m²`],
      ["Densidad de potencia de alumbrado", `${fmt(IL.tot.Wm2, 1)} W/m²`],
      [
        "Energía de alumbrado al año",
        `<b>${fmt(IL.tot.kWh, 0)} kWh</b> (${fmt(IL.tot.W, 0)} W × ${fmt(P.hd, 1)} h × ${fmt(P.da, 0)} días)`
      ]
    ],
    "Reporte de consumo energético del alumbrado",
    "Fuente: Norma EM.010, Art. 6.8; horas y días de uso: criterio del proyectista."
  );
  h += `<p class="ex-nota">Es un cálculo de iluminancia media. No se cuentan las luminarias de emergencia ni de señalización. La uniformidad (Uo) y el deslumbramiento (UGR) que el Anexo indica como referencia se verifican con la fotometría de la luminaria elegida.</p>`;
  return { html: h, ne: ec };
}
