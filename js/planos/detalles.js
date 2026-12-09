/* LÁMINA DE LEYENDA Y DETALLES (IE-03)
   A la izquierda, la leyenda de los símbolos de la Norma DGE (R.M. N.° 091-2002-EM/VME) que usan los planos del
   proyecto: los de las salidas que tiene (las mismas del diagrama de alturas), las canalizaciones y conductores, y
   los del unifilar. A la derecha, el detalle del pozo de puesta a tierra en corte, con la varilla, el conductor y
   la resistencia del cálculo (Reglas 060-702 y 060-712, Tabla 17) y los materiales y medidas de Parámetros › Tierra
   y metrado (criterio de diseño), con su cuadro de materiales. Abajo, notas y rótulo. Símbolos en js/planos/simbolos.js. */
function detalles(r) {
  const c = r.c,
    p = r.pat,
    pz = c.pozo,
    o = [],
    { L, T, R, C, TRI } = trazos(o);
  const { INK, NAVY, CU, GR, LN } = PAL,
    W = 1123;
  const titulo = (x, y, w, t) => {
    R(x, y, w, 18, { st: "", fi: NAVY });
    T(x + w / 2, y + 12.5, t, { s: 8.5, b: 1, a: "middle", f: "#fff" });
  };
  T(20, 28, "LEYENDA Y DETALLES", { s: 13, b: 1, f: NAVY });
  T(20, 43, "Símbolos de la Norma DGE usados en los planos del proyecto · detalle del pozo de puesta a tierra", {
    s: 8.5,
    f: GR
  });

  /* ---------- Leyenda de símbolos ---------- */
  const S = salidasAltura(r),
    hay = k => S.some(s => s.k === k),
    cod = k => (S.find(s => s.k === k) || {}).cod,
    eq = k => r.tabs.some(t => equiposDe(r, t.tab).some(([e]) => e === k));
  const G = [
    [
      "Tableros y medición",
      [
        ["tab", "Tablero de distribución empotrado", "09-91-17"],
        ["med", r.mode === "multi" ? "Medidor de energía (banco de medidores)" : "Medidor de energía", "08-80-22"]
      ]
    ],
    [
      "Alumbrado",
      [
        hay("luz") && ["luz", "Salida de alumbrado adosada o colgada en techo", "09-93-51"],
        hay("braq") && ["braq", "Salida de alumbrado adosada en pared (braquete)", "09-93-52"],
        hay("emer") && ["emer", "Luminaria de alumbrado de emergencia", "09-93-67"],
        hay("emer") && ["tomaEm", "Tomacorriente para luminaria de emergencia (letra E)", "09-93-13"],
        hay("int") && ["int", "Interruptor unipolar", "09-93-30"]
      ]
    ],
    [
      "Tomacorrientes y salidas de fuerza",
      [
        (hay("toma") || hay("tomaC")) && ["toma", "Tomacorriente monofásico con toma de tierra", "09-93-17"],
        hay("coc") && ["coc", "Salida trifásica para cocina", "09-93-18"],
        hay("aire") && [
          cod("aire") === "09-93-15" ? "aire3" : "aire",
          `Salida para aire acondicionado (${cod("aire") === "09-93-15" ? "trifásica" : "monofásica"})`,
          cod("aire")
        ],
        hay("fza") && [
          cod("fza") === "09-93-15" ? "fza3" : "fza",
          `Salida de fuerza: motor u otra carga (${cod("fza") === "09-93-15" ? "trifásica" : "monofásica"})`,
          cod("fza")
        ]
      ]
    ],
    [
      "Equipos y comunicaciones",
      [
        hay("terma") && ["terma", "Calentador de agua (terma o ducha eléctrica)", "09-93-69"],
        hay("itc") && ["itc", "Interfono (intercomunicador)", "09-93-73"]
      ]
    ],
    [
      "Canalizaciones y conductores",
      [
        ["caja", "Caja de paso", "09-93-08"],
        ["subida", "Canalización hacia arriba", "09-93-05"],
        ["bajada", "Canalización hacia abajo", "09-93-06"],
        ["neutro", "Conductor neutro", "09-93-01"],
        ["prot", "Conductor de protección", "09-93-02"]
      ]
    ],
    [
      "Diagrama unifilar",
      [
        ["itm", "Interruptor termomagnético", "07-72-21"],
        ["dif", "Interruptor diferencial", "07-72-17"],
        eq("rel") && ["rel", "Relé de sobretensión y subtensión", "07-73-01"],
        eq("med") && ["med", "Medidor de energía del tablero", "08-80-22"],
        eq("ctr") && ["ctr", "Contactor", "07-72-18"],
        eq("ctr") && ["reloj", "Reloj horario", "08-80-40"],
        eq("dps") && ["dps", "Protector contra sobretensiones (pararrayos)", "07-75-23"],
        ["pat", "Puesta a tierra de protección", "03-31-46"]
      ]
    ]
  ]
    .map(([g, it]) => [g, it.filter(Boolean)])
    .filter(([, it]) => it.length);
  const lx = 20,
    lw = 540,
    y0 = 58;
  o.push(`<g data-capa="E-LEYENDA">`);
  titulo(lx, y0, lw, "LEYENDA DE SÍMBOLOS · NORMA DGE (R.M. N.° 091-2002-EM/VME)");
  let ly = y0 + 18;
  R(lx, ly, lw, 16, { st: LN, fi: "#f3f6f9", sw: 0.8 });
  T(lx + 30, ly + 11, "SÍMBOLO", { s: 6.6, b: 1, a: "middle", f: GR });
  T(lx + 68, ly + 11, "DESCRIPCIÓN", { s: 6.6, b: 1, f: GR });
  T(lx + lw - 12, ly + 11, "CÓDIGO DGE", { s: 6.6, b: 1, a: "end", f: GR });
  ly += 16;
  G.forEach(([g, it]) => {
    R(lx, ly, lw, 15, { st: LN, fi: "#e3e9f0", sw: 0.8 });
    T(lx + 8, ly + 10.5, g.toUpperCase(), { s: 6.8, b: 1, f: NAVY });
    ly += 15;
    it.forEach(([k, d, cd]) => {
      const vertical = ["itm", "dif", "ctr", "dps", "pat", "rel"].includes(k),
        h = vertical ? 30 : 22;
      R(lx, ly, lw, h, { st: LN, fi: "#fff", sw: 0.8 });
      L(lx + 60, ly, lx + 60, ly + h, 0.8, LN);
      simboloDGE(o, k, lx + 30, ly + h / 2, vertical ? 1.15 : 0.95);
      T(lx + 68, ly + h / 2 + 3.5, d, { s: 7.8 });
      T(lx + lw - 12, ly + h / 2 + 3.5, cd, { s: 7.6, b: 1, a: "end", f: GR });
      ly += h;
    });
  });

  /* ---------- Detalle del pozo de puesta a tierra ---------- */
  const px = 580,
    pw = W - 20 - px,
    cx = px + 190,
    yG = 116,
    hp = 250,
    yH = yG + 42,
    yB = yH + hp,
    trat = p.fr < 1 && (pz.sal > 0 || pz.carb > 0);
  o.push(`</g><g data-capa="E-DETALLE">`);
  titulo(px, y0, pw, "DETALLE DEL POZO DE PUESTA A TIERRA · ESCALA S/E");
  // Escala vertical: el hoyo (su profundidad, si se indicó) y la varilla deben caber en el dibujo
  const Htot = pz.h || p.Lv + 0.6,
    cab = p.cab ?? 0.25,
    k = Math.min((hp + 42) / Htot, (hp + 34) / (p.Lv + cab)),
    yR0 = yG + cab * k,
    yR1 = yR0 + p.Lv * k;
  /* Corte del pozo, dibujado con detalle (solo líneas, rectángulos, círculos, elipses y polígonos, que el DXF
     conserva): terreno natural achurado a los costados, caja de registro de concreto con su tapa, tubo PVC que entra
     por su pared, hoyo con el relleno de tierra cernida y las capas del tratamiento, varilla de cobre con su punta y
     conector tipo Anderson; a la derecha, la conexión ampliada (A conductor, B conector, C electrodo) */
  const CON = "#c9ced5",
    BRONCE = "#b8894a",
    TIE = "#8a6a4a",
    pol = (pts, fi, st = "", sw = 0.6) =>
      o.push(
        `<polygon points="${pts.map(v => px2(v)).join(" ")}" fill="${fi}"${st ? ` stroke="${st}" stroke-width="${sw}"` : ""}/>`
      ),
    elip = (x, y, rx, ry, fi, st = INK, sw = 0.8) =>
      o.push(
        `<ellipse cx="${px2(x)}" cy="${px2(y)}" rx="${px2(rx)}" ry="${px2(ry)}" fill="${fi}" stroke="${st}" stroke-width="${sw}"/>`
      );
  let sd = 7;
  const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
  // Medio ancho del hoyo y de la caja de registro (exterior) y espesor de la pared de la caja
  const HW = 58,
    CW = 40,
    EP = 8;
  // Terreno natural a los costados del hoyo y de la caja (achurado de suelo)
  L(px + 14, yG, cx - CW, yG, 1.6);
  L(cx + CW, yG, px + pw - 14, yG, 1.6);
  for (let x = px + 20; x < px + pw - 20; x += 10)
    if (x < cx - CW - 6 || x > cx + CW + 6) {
      L(x, yG + 2, x - 7, yG + 9, 0.6, TIE);
      if ((x / 10) % 3 < 1) C(x - 2, yG + 13, 0.7, { fi: TIE, st: "" });
    }
  for (let y = yG + 18; y < yB - 4; y += 13) {
    const xi = y < yH ? cx - CW : cx - HW,
      xd = y < yH ? cx + CW : cx + HW;
    L(xi - 4, y, xi - 13, y + 9, 0.6, TIE);
    L(xi - 14, y + 4, xi - 21, y + 11, 0.6, TIE);
    L(xd + 4, y + 9, xd + 13, y, 0.6, TIE);
    L(xd + 14, y + 11, xd + 21, y + 4, 0.6, TIE);
  }
  // Hoyo: paredes y fondo; relleno de tierra negra cernida (punteado)
  R(cx - HW, yH, 2 * HW, hp, { fi: "#f4efe7", st: "" });
  L(cx - HW, yH, cx - HW, yB, 1.3);
  L(cx + HW, yH, cx + HW, yB, 1.3);
  L(cx - HW, yB, cx + HW, yB, 1.3);
  for (let i = 0; i < 150; i++)
    C(cx - HW + 3 + rnd() * (2 * HW - 6), yH + 4 + rnd() * (hp - 8), 0.55 + rnd() * 0.4, { fi: "#6b5a48", st: "" });
  // Capas del tratamiento: sal industrial (granos claros) y carbón vegetal (trozos negros)
  const capas = trat ? [yH + hp * 0.3, yH + hp * 0.66] : [];
  capas.forEach((yc, j) => {
    R(cx - HW, yc, 2 * HW, 13, { fi: j ? "#d9d6d0" : "#fbfbf8", st: GR, sw: 0.5 });
    for (let i = 0; i < (j ? 16 : 34); i++) {
      const x = cx - HW + 4 + rnd() * (2 * HW - 12),
        y = yc + 3 + rnd() * 7;
      if (j) pol([x, y, x + 3 + rnd() * 2, y - 1.5, x + 5, y + 2, x + 1, y + 3.5], "#26282b");
      else C(x, y, 0.9, { fi: "#fff", st: GR, sw: 0.4 });
    }
  });
  // Caja de registro de concreto (paredes con agregado) y su tapa, al nivel del terreno
  [
    [cx - CW, cx - CW + EP],
    [cx + CW - EP, cx + CW]
  ].forEach(([a, b]) => {
    R(a, yG, b - a, yH - yG, { fi: CON, st: INK, sw: 1 });
    for (let i = 0; i < 6; i++) {
      const x = a + 1.5 + rnd() * (b - a - 3),
        y = yG + 3 + rnd() * (yH - yG - 6);
      TRI(x, y, x + 2, y + 1, x + 0.6, y + 2.2, "#7d8794");
    }
  });
  R(cx - CW + EP, yG, 2 * (CW - EP), yH - yG, { fi: "#fbfcfd", st: "" });
  R(cx - CW - 2, yG - 7, 2 * CW + 4, 7, { fi: "#aeb6c0", st: INK, sw: 1.1 });
  for (let x = cx - CW + 4; x < cx + CW; x += 8) TRI(x, yG - 5.5, x + 2, yG - 4.5, x + 0.6, yG - 3, "#6b7480");
  R(cx - 9, yG - 10, 18, 3, { fi: "#5a6470", st: "" });
  // Varilla de cobre (con su brillo) y su punta
  R(cx - 3, yR0, 6, yR1 - yR0, { st: "#6f3f16", fi: CU, sw: 0.6 });
  R(cx - 1.4, yR0 + 2, 1.1, yR1 - yR0 - 4, { st: "", fi: "#e0a86e" });
  TRI(cx - 3, yR1, cx + 3, yR1, cx, yR1 + 8, CU);
  // Conector de bronce tipo Anderson en la cabeza de la varilla, con su perno
  R(cx - 7, yR0 - 2, 14, 10, { fi: BRONCE, st: INK, sw: 0.9 });
  R(cx + 7, yR0 + 0.5, 5, 5, { fi: "#7a5a2e", st: INK, sw: 0.7 });
  // Tubo PVC por la pared de la caja y conductor desnudo al tablero
  const yT = yG + 16,
    xT = px + 330;
  R(cx + CW - EP - 4, yT - 4, xT - (cx + CW - EP - 4), 8, { fi: "#e9edf1", st: GR, sw: 0.8 });
  L(cx + 4, yR0 - 1, cx + 12, yT, 1.5, CU);
  L(cx + 12, yT, xT, yT, 1.5, CU);
  T(xT + 4, yT + 3, "Al tablero", { s: 7.2, f: GR });
  // Marca de la conexión, ampliada en el detalle A
  o.push(
    `<circle cx="${px2(cx)}" cy="${px2(yR0 + 3)}" r="13" fill="none" stroke="${NAVY}" stroke-width="0.8" stroke-dasharray="3 2"/>`
  );
  const ax = px + pw - 76,
    ay = yG + 222,
    ar = 56;
  L(cx + 13, yR0 + 3, ax - ar, ay, 0.6, NAVY, "3 2");
  C(ax, ay, ar, { fi: "#fbfcfd", st: NAVY, sw: 1 });
  T(ax, ay - ar - 6, "DETALLE A · CONEXIÓN", { s: 7, b: 1, a: "middle", f: NAVY });
  // Electrodo (C) en cilindro, conductor (A) a su lado y conector (B) que abraza a los dos, con su perno
  R(ax - 7, ay - 40, 14, 84, { fi: CU, st: "#6f3f16", sw: 0.7 });
  R(ax - 3.5, ay - 38, 2.2, 80, { fi: "#e0a86e", st: "" });
  elip(ax, ay - 40, 7, 2.6, "#d99a5c", "#6f3f16", 0.7);
  R(ax - 15, ay - 46, 5, 64, { fi: "#d08a4a", st: "#6f3f16", sw: 0.6 });
  elip(ax - 12.5, ay - 46, 2.5, 1, "#e9b07a", "#6f3f16", 0.5);
  R(ax - 19, ay - 6, 30, 20, { fi: BRONCE, st: INK, sw: 0.9 });
  elip(ax - 4, ay - 6, 15, 3.6, "#d7ae6e", INK, 0.8);
  R(ax + 11, ay - 1, 11, 9, { fi: "#7a5a2e", st: INK, sw: 0.8 });
  R(ax + 22, ay + 1, 4, 5, { fi: "#5b4422", st: INK, sw: 0.6 });
  const letra = (l, x, y, tx, ty) => {
    L(x, y, tx, ty, 0.6, GR);
    C(tx, ty, 5.5, { fi: "#fff", st: NAVY, sw: 0.9 });
    T(tx, ty + 2.6, l, { s: 7, b: 1, a: "middle", f: NAVY });
  };
  letra("A", ax - 12.5, ay - 30, ax - 38, ay - 30);
  letra("B", ax - 19, ay + 6, ax - 40, ay + 14);
  letra("C", ax + 7, ay + 30, ax + 34, ay + 30);
  [
    ["A", "Conductor desnudo de cobre"],
    ["B", "Conector de bronce tipo Anderson"],
    ["C", "Electrodo (varilla) de cobre"]
  ].forEach(([l, t], i) => T(ax - ar, ay + ar + 12 + i * 10, `${l}  ${t}`, { s: 6.8, f: GR }));
  // Cotas: varilla (del cálculo) y, si se indicaron, profundidad y diámetro del hoyo
  const cotaV = (x, ya, yb, t) => {
    L(x, ya, x, yb, 0.7, GR);
    L(x - 3, ya + 3, x + 3, ya - 3, 0.9, GR);
    L(x - 3, yb + 3, x + 3, yb - 3, 0.9, GR);
    o.push(
      `<text x="${px2(x - 4)}" y="${px2((ya + yb) / 2)}" font-size="7.4" font-weight="700" text-anchor="middle" fill="${INK}" transform="rotate(-90 ${px2(x - 4)} ${px2((ya + yb) / 2)})">${esc(t)}</text>`
    );
  };
  cotaV(cx - 92, yR0, yR1, `Varilla ${fmt(p.Lv, 2)} m`);
  if (pz.h) cotaV(cx - 114, yG, yG + pz.h * k, `Hoyo ${fmt(pz.h, 2)} m`);
  // Profundidad que alcanza la punta de la varilla (Regla 060-702(3)(d): al menos 2.5 m)
  cotaV(pz.h ? cx - 136 : cx - 114, yG, yR1, `Profundidad ${fmt(p.prof ?? cab + p.Lv, 2)} m`);
  if (pz.d) {
    L(cx - HW, yB + 14, cx + HW, yB + 14, 0.7, GR);
    L(cx - HW - 3, yB + 17, cx - HW + 3, yB + 11, 0.9, GR);
    L(cx + HW - 3, yB + 17, cx + HW + 3, yB + 11, 0.9, GR);
    T(cx, yB + 11, `Ø ${fmt(pz.d, 2)} m`, { s: 7.4, b: 1, a: "middle" });
  }
  T(px + 18, yG - 4, "Nivel del terreno", { s: 6.8, f: GR });
  // Numeración del cuadro de materiales
  const PULGD = PULG[p.dv] || fmt(p.dv * 1000, 1) + " mm",
    nV = p.nVar,
    M = [
      [1, pz.cond + 3 * (nV - 1), "m", `Conductor desnudo de cobre de ${r.Selec} mm²`, "Conductor"],
      [2, nV, "Und.", `Varilla de ${varillaDe(p).n} Ø ${PULGD} × ${fmt(p.Lv, 2)} m`, "Varilla"],
      [3, nV, "Und.", "Conector de bronce tipo Anderson", "Conector"],
      [4, trat ? pz.sal * nV : 0, "kg", "Sal industrial (tratamiento)", "Sal"],
      [5, trat ? pz.carb * nV : 0, "kg", "Carbón vegetal (tratamiento)", "Carbón"],
      [6, pz.tierra * nV, "m³", "Tierra negra cernida, compactada por capas", "Tierra cernida"],
      [
        7,
        pz.tapa ? nV : 0,
        "Und.",
        `Tapa de concreto de ${fmt(pz.tapa, 2)} × ${fmt(pz.tapa, 2)} × ${fmt(pz.tapaE, 2)} m para la caja de registro`,
        "Tapa"
      ],
      [8, pz.pvc, "m", "Tubo PVC de protección del conductor", "Tubo PVC"]
    ].filter(m => m[1] > 0);
  const balon = (n, bx, by, tx, ty) => {
    if (!M.some(m => m[0] === n)) return;
    L(bx - 7, by, tx, ty, 0.6, GR);
    o.push(`<circle cx="${px2(bx)}" cy="${px2(by)}" r="7" fill="#fff" stroke="${NAVY}" stroke-width="1"/>`);
    T(bx, by + 3, String(n), { s: 7.5, b: 1, a: "middle", f: NAVY });
    T(bx + 10, by + 3, M.find(m => m[0] === n)[4], { s: 6.8, f: GR });
  };
  const bx = cx + 112;
  balon(7, cx - 100, yG - 20, cx - 30, yG - 6);
  balon(8, bx, yG - 16, cx + 100, yT - 4);
  balon(3, bx, yG + 44, cx + 5, yR0 + 1);
  balon(1, bx, yG + 68, cx + 60, yT);
  balon(2, bx, yH + hp * 0.5, cx + 3, yH + hp * 0.5);
  if (trat) {
    balon(4, bx, capas[0] + 6, cx + HW - 4, capas[0] + 6);
    balon(5, bx, capas[1] + 6, cx + HW - 4, capas[1] + 6);
  }
  balon(6, bx, yB - 20, cx + 40, yB - 30);
  // Datos del cálculo
  const dx = px + pw - 150;
  R(dx, yG + 34, 140, 95, { st: LN, fi: "#f3f6f9", sw: 0.8 });
  T(dx + 8, yG + 48, "DATOS DEL CÁLCULO", { s: 6.8, b: 1, f: NAVY });
  [
    `Resistividad: ${fmt(p.rho, 0)} Ω·m`,
    `Factor de tratamiento: ${fmt(p.fr, 2)}`,
    `R con una varilla: ${fmt(p.Rt, 2)} Ω`,
    nV > 1 ? `${nV} pozos: R ≈ ${fmt(p.Rn, 2)} Ω` : `Pozos: 1 (≤ 25 Ω)`,
    `Punta a ${fmt(p.prof ?? cab + p.Lv, 2)} m (mín. 2.5 m)`,
    "Reglas 060-702 y 060-712"
  ].forEach((t, i) => T(dx + 8, yG + 62 + i * 11, t, { s: 7.2 }));
  // Cuadro de materiales (cantidades totales para todos los pozos), con el cuadro técnico común de las láminas
  let my = yB + 30;
  my += cuadroSvg(o, px, my, {
    tit: `CUADRO DE MATERIALES DEL POZO DE PUESTA A TIERRA${nV > 1 ? ` · ${nV} POZOS` : ""}`,
    cols: [
      { t: "ÍTEM", w: 38, a: "middle" },
      { t: "CANT.", w: 50, a: "end" },
      { t: "UND.", w: 42, a: "middle" },
      { t: "DESCRIPCIÓN", w: pw - 130, a: "start" }
    ],
    filas: M.map(([n, q, u, d]) => [
      { t: String(n), b: 1, f: NAVY },
      { t: fmt(q, Number.isInteger(+q.toFixed(2)) ? 0 : 1), b: 1 },
      { t: u, f: GR },
      d
    ]),
    rh: 15,
    s: 7.4
  });

  /* ---------- Notas y rótulo ---------- */
  const yr = Math.max(ly, my) + 16,
    hr = 124,
    rx = W - 480,
    rw = W - 20 - rx;
  o.push(`</g>`);
  const notas = [
    "Símbolos de la Norma DGE «Símbolos gráficos en electricidad» (R.M. N.° 091-2002-EM/VME), redibujados conservando sus proporciones. Solo se listan los que usan los planos del proyecto.",
    `Varilla de ${varillaDe(p).n} de ${fmt(p.Lv, 2)} m × ${PULGD} (mínimo 2 m y ${p.mat === "acu" ? "16 mm" : "13 mm"}, Regla 060-702), con la cabeza a ${fmt(cab, 2)} m bajo el terreno y la punta a ${fmt(p.prof ?? cab + p.Lv, 2)} m de profundidad (al menos 2.5 m, Regla 060-702(3)(d)), y conductor de ${r.Selec} mm² según la Tabla 17; resistencia no mayor de 25 Ω (Regla 060-712).`,
    "Medidas del hoyo y de la caja, y cantidades de materiales: criterio de diseño (Parámetros › Tierra y metrado). Verifíquelas con el estudio de resistividad del terreno.",
    trat
      ? "Relleno de tierra cernida compactada por capas, con las capas de sal y carbón del tratamiento; puede emplearse bentonita o gel con el factor de tratamiento correspondiente."
      : "Relleno de tierra cernida compactada por capas; sin tratamiento del suelo (factor 1).",
    nV > 1 ? `Se requieren ${nV} pozos iguales, unidos entre sí con conductor desnudo de cobre.` : ""
  ].filter(Boolean);
  notasSvg(o, 20, yr, rx - 40, hr, notas);
  rotuloSvg(o, rx, yr, rw, hr, c.proj, "Leyenda y detalle del pozo de tierra · Escala S/E", "IE-03");
  const H = yr + hr + 16;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Arial, Helvetica, sans-serif"><rect width="${W}" height="${H}" fill="#fff"/><rect x="6" y="4" width="${W - 12}" height="${H - 10}" fill="none" stroke="${NAVY}" stroke-width="1.5"/>${o.join("")}</svg>`;
  return { svg, W, H };
}
function cardDetalles(r, nro) {
  const u = detalles(r);
  return `<section class="card"><h2><span><span class="num">${nro}</span>Leyenda y detalles</span></h2>
  <div class="unif">${u.svg}</div><div class="body"><p class="hint">Leyenda de los símbolos de la Norma DGE que usan los planos del proyecto y detalle del pozo de puesta a tierra: la varilla, el conductor y la resistencia salen del cálculo; las medidas y materiales, de Parámetros › Tierra y metrado. Se descarga en DXF, PNG y SVG desde la cinta (Planos).</p></div></section>`;
}
