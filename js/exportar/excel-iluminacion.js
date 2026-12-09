/* MEMORIA EN EXCEL · ILUMINACIÓN: cálculo de iluminación por el método de los lúmenes (Norma EM.010, Art. 6), con
   fórmulas: los criterios del proyectista (factor de mantenimiento, horas y días de uso) son celdas de entrada, y el
   índice del local, las luminarias necesarias, la iluminancia resultante, la densidad de potencia y la energía al
   año se calculan con ellas. Incluye los datos de entrada, los resultados por ambiente y el reporte de consumo
   energético que pide el Art. 6.8. El factor de utilización es un valor (el del fabricante o el de la tabla
   genérica, criterio), porque sale de una tabla.
   Parte de exportar() (js/exportar/excel.js), solo si el resultado tiene el cálculo de iluminación (r.ilum: el
   diseño tiene ambientes que piden iluminancia). Va antes de Anexos. */
function excelIluminacion(X) {
  const { r, K, F, NH, wsI, setup, cell, span, inp, val, cabecera, seccion, thead, nota, tot, cfmt } = X;
  if (!wsI || !r.ilum) return;
  const IL = r.ilum,
    P = IL.par,
    ws = wsI,
    LT = 19,
    r2 = v => Math.round(v * 100) / 100;
  setup(ws, "landscape", [20, 22, 8, 8, 8, 8, 7, 7, 9, 9, 7, 9, 9, 10, 9, 8, 8, 10, 16]);
  let t = cabecera(
    ws,
    LT,
    "CÁLCULO DE ILUMINACIÓN · MÉTODO DE LOS LÚMENES (EM.010, ART. 6)",
    `Hoja ${NH - 1} de ${NH}`
  );

  /* ---------- 1. Datos y criterios ---------- */
  t = seccion(ws, t, LT, "1. DATOS Y CRITERIOS DEL CÁLCULO");
  const ref = {},
    dato = (k, txt, v, fmt, obs) => {
      span(ws, t, 1, 4, txt, { box: 1, fill: K.lab, size: 8.5, bold: 1, color: K.navy });
      cell(ws, t, 5, v, { ...inp, fmt });
      span(ws, t, 6, LT, obs, { size: 7.5, color: K.grey, it: 1, ind: 1, wrap: 1 });
      ws.getRow(t).height = 17;
      ref[k] = `$E$${t}`;
      t++;
    };
  dato(
    "fm",
    "Factor de mantenimiento (FM)",
    P.fm,
    "0.00",
    "Criterio del proyectista: la EM.010 (Art. 6.5) pide establecerlo y anotar sus suposiciones."
  );
  span(ws, t, 1, 4, "Suposiciones del factor de mantenimiento", {
    box: 1,
    fill: K.lab,
    size: 8.5,
    bold: 1,
    color: K.navy
  });
  span(ws, t, 5, LT, IL.sup || "—", { box: 1, size: 8.5, wrap: 1, ind: 1 });
  ws.getRow(t).height = 17;
  t++;
  dato("ht", "Plano de trabajo sobre el piso (m)", P.ht, "0.00", "Criterio: altura donde se calcula la iluminancia.");
  dato(
    "rt",
    "Reflectancia del techo (%)",
    P.rt,
    "0",
    "Criterio: con las de paredes y piso dan el factor de utilización."
  );
  dato("rp", "Reflectancia de las paredes (%)", P.rp, "0", "Criterio.");
  dato("rs", "Reflectancia del piso (%)", P.rs, "0", "Criterio.");
  dato(
    "ef",
    "Eficacia para los tipos sin flujo (lm/W)",
    P.ef,
    "0",
    "Criterio: flujo = potencia × eficacia, solo si falta el de la ficha del fabricante."
  );
  dato("hd", "Horas de uso al día", P.hd, "0.0", "Criterio: para el consumo de energía (Art. 6.8).");
  dato("da", "Días de uso al año", P.da, "0", "Criterio.");
  t++;

  /* ---------- 2. Tipos de luminaria ---------- */
  t = seccion(ws, t, LT, "2. TIPOS DE LUMINARIA");
  t = thead(ws, t, [
    [1, 1, "Tipo"],
    [2, 6, "Descripción"],
    [7, 8, "Potencia (W)"],
    [9, 10, "Flujo (lm)"],
    [11, 13, "Origen del flujo"],
    [14, 15, "FU del fabricante"],
    [16, 17, "Dibujadas"]
  ]);
  IL.tipos.forEach(x => {
    cell(ws, t, 1, x.id, { ...val, bold: 1 });
    span(ws, t, 2, 6, x.n || "—", { box: 1, ind: 1, size: 8.5 });
    span(ws, t, 7, 8, x.w, { ...val, fmt: "0.#" });
    span(ws, t, 9, 10, Math.round(x.lm), { ...val, fmt: "#,##0" });
    span(ws, t, 11, 13, x.lmEst ? `Estimado (${P.ef} lm/W)` : "Ficha del fabricante", {
      ...val,
      size: 8,
      color: x.lmEst ? K.copper : K.ink
    });
    span(ws, t, 14, 15, x.fu ?? "Tabla (criterio)", { ...val, size: 8, fmt: "0.00" });
    span(ws, t, 16, 17, x.usadas, { ...val, fmt: "0" });
    t++;
  });
  if (!IL.tipos.length) {
    span(ws, t, 1, LT, "Sin tipos de luminaria: las luminarias se calculan con su potencia y la eficacia.", {
      it: 1,
      size: 8,
      color: K.grey
    });
    t++;
  }
  t++;

  /* ---------- 3. Cálculo por ambiente ---------- */
  t = seccion(ws, t, LT, "3. CÁLCULO POR AMBIENTE");
  t = thead(ws, t, [
    [1, 1, "Ambiente"],
    [2, 2, "Tipo de ambiente"],
    [3, 3, "Em pedida (lx)"],
    [4, 4, "EM.010 Anexo"],
    [5, 5, "Área A (m²)"],
    [6, 6, "Perímetro P (m)"],
    [7, 7, "h (m)"],
    [8, 8, "K"],
    [9, 9, "Luminaria"],
    [10, 10, "Φ (lm)"],
    [11, 11, "FU"],
    [12, 12, "N necesarias"],
    [13, 13, "Dibujadas"],
    [14, 14, "Σ Φ·FU (lm)"],
    [15, 15, "Em resultante (lx)"],
    [16, 16, "Potencia (W)"],
    [17, 17, "W/m²"],
    [18, 18, "Energía (kWh/año)"],
    [19, 19, "Estado"]
  ]);
  const t0 = t,
    EST = {
      sinLum: "REVISAR: sin luminarias",
      sinAmb: "OBSERVACIÓN: sin tipo de ambiente",
      sinLux: "OBSERVACIÓN: sin iluminancia"
    },
    A = [...IL.areas].sort((a, b) => a.ip - b.ip || a.nom.localeCompare(b.nom));
  A.forEach(a => {
    const sm = { ...val, size: 8.5 };
    cell(ws, t, 1, a.nom || a.tipo || "Ambiente", { box: 1, ind: 1, size: 8.5, shrink: 1 });
    cell(ws, t, 2, a.tipo || "—", { box: 1, ind: 1, size: 8, shrink: 1, color: a.tipo ? K.ink : K.grey });
    cell(ws, t, 3, a.Em ?? "—", { ...sm, fmt: "0" });
    cell(ws, t, 4, a.em ? (a.luxEst === "norma" ? a.em : `${a.em} · criterio`) : a.Em != null ? "criterio" : "—", {
      ...sm,
      size: 7.5
    });
    cell(ws, t, 5, r2(a.m2), { ...sm, fmt: "0.00" });
    cell(ws, t, 6, r2(a.per), { ...sm, fmt: "0.00" });
    cell(ws, t, 7, r2(a.h), { ...sm, fmt: "0.00" });
    cell(ws, t, 8, F(`IF(G${t}*F${t}>0,2*E${t}/(G${t}*F${t}),0)`, a.K), { ...sm, fmt: "0.00" });
    cell(ws, t, 9, a.ref || "—", sm);
    cell(ws, t, 10, a.lm ? Math.round(a.lm) : "—", { ...sm, fmt: "#,##0" });
    cell(ws, t, 11, a.fu, { ...sm, fmt: "0.00" });
    cell(ws, t, 12, a.N != null ? F(`ROUNDUP(C${t}*E${t}/(J${t}*K${t}*${ref.fm}),0)`, a.N) : "—", {
      ...sm,
      bold: 1,
      fmt: "0"
    });
    cell(ws, t, 13, a.n, { ...sm, fmt: "0" });
    cell(ws, t, 14, Math.round(a.sumF), { ...sm, fmt: "#,##0" });
    cell(ws, t, 15, F(`IF(E${t}>0,N${t}*${ref.fm}/E${t},0)`, a.EmR), { ...sm, bold: 1, fmt: "0" });
    cell(ws, t, 16, a.W, { ...sm, fmt: "0.#" });
    cell(ws, t, 17, F(`IF(E${t}>0,P${t}/E${t},0)`, a.Wm2), { ...sm, fmt: "0.0" });
    cell(ws, t, 18, F(`P${t}*${ref.hd}*${ref.da}/1000`, a.kWh), { ...sm, fmt: "#,##0" });
    cell(
      ws,
      t,
      19,
      a.estado === "ok" || a.estado === "bajo"
        ? F(`IF(O${t}>=C${t},"CONFORME","REVISAR")`, a.estado === "ok" ? "CONFORME" : "REVISAR")
        : EST[a.estado],
      { ...sm, size: 7.5, bold: 1, wrap: 1 }
    );
    ws.getRow(t).height = 18;
    t++;
  });
  const t1 = t - 1,
    S = col => `SUM(${col}${t0}:${col}${t1})`;
  span(ws, t, 1, 4, "Total", { box: 1, bold: 1, h: "right" });
  cell(ws, t, 5, F(S("E"), r2(IL.tot.m2)), { ...val, fmt: "0.00" });
  for (let k = 6; k <= 12; k++) cell(ws, t, k, null, val);
  cell(ws, t, 13, F(S("M"), IL.tot.n), { ...val, fmt: "0" });
  cell(ws, t, 14, null, val);
  cell(ws, t, 15, null, val);
  cell(ws, t, 16, F(S("P"), IL.tot.W), { ...val, fmt: "0.#" });
  cell(ws, t, 17, F(`IF(E${t}>0,P${t}/E${t},0)`, IL.tot.Wm2), { ...val, fmt: "0.0" });
  cell(ws, t, 18, F(S("R"), IL.tot.kWh), { ...val, fmt: "#,##0" });
  cell(ws, t, 19, null, val);
  tot(ws, t, 1, LT);
  const tT = t;
  cfmt(ws, `S${t0}:S${t1}`);
  ws.pageSetup.printTitlesRow = `${t0 - 1}:${t0 - 1}`;
  t += 2;

  /* ---------- 4. Reporte de consumo energético ---------- */
  t = seccion(ws, t, LT, "4. REPORTE DE CONSUMO ENERGÉTICO DEL ALUMBRADO (EM.010, ART. 6.8)");
  [
    ["Luminarias de alumbrado dibujadas", F(`M${tT}`, IL.tot.n), "0"],
    ["Potencia instalada de alumbrado (W)", F(`P${tT}`, IL.tot.W), "#,##0.#"],
    ["Área de los ambientes calculados (m²)", F(`E${tT}`, r2(IL.tot.m2)), "#,##0.00"],
    ["Densidad de potencia de alumbrado (W/m²)", F(`Q${tT}`, IL.tot.Wm2), "0.0"],
    [
      "Energía de alumbrado al año (kWh)",
      F(`P${tT}*${ref.hd}*${ref.da}/1000`, IL.tot.kWh),
      "#,##0",
      `${P.hd} h al día × ${P.da} días al año (criterio)`
    ]
  ].forEach(([txt, v, fmt, obs]) => {
    span(ws, t, 1, 4, txt, { box: 1, fill: K.lab, size: 8.5, bold: 1, color: K.navy });
    cell(ws, t, 5, v, { ...val, bold: 1, fmt });
    if (obs) span(ws, t, 6, LT, obs, { size: 7.5, color: K.grey, it: 1, ind: 1 });
    ws.getRow(t).height = 17;
    t++;
  });
  t++;
  nota(
    ws,
    t,
    LT,
    `Método de los lúmenes: índice del local K = 2·A / (h·P), con h la altura de la luminaria sobre el plano de trabajo (en los ambientes cuya iluminancia el Anexo da a nivel del suelo, sobre el piso); luminarias necesarias N = Em·A / (Φ·FU·FM); iluminancia media resultante Em = Σ(Φ·FU)·FM / A con las luminarias dibujadas dentro de cada ambiente. Iluminancia pedida: la mantenida mínima del Anexo de la Norma EM.010 para el tipo de ambiente, o la que fija el proyectista (criterio). El factor de utilización es el que da el fabricante para su luminaria o, si no lo tiene, el de una tabla genérica de luminaria de distribución directa según K y las reflectancias (criterio de la plataforma). No se cuentan las luminarias de emergencia ni de señalización. Es un cálculo de iluminancia media: la uniformidad y el deslumbramiento (UGR) del Anexo se verifican con la fotometría de la luminaria elegida.`
  );
}
