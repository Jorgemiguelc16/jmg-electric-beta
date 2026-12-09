/* CÁLCULO DE ILUMINACIÓN · MÉTODO DE LOS LÚMENES (Norma EM.010, 2019, Art. 6)
   lumCalc() lee el diseño dibujado sobre el plano (las áreas de ambiente y las luminarias) y calcula, por cada
   ambiente, sin leer la pantalla:
   · la iluminancia que pide (la del proyecto para su tipo de ambiente: EM.010, Anexo, o criterio; ambTipo);
   · el índice del local K = 2·A / (h·P), con A el área, P el perímetro y h la altura de la luminaria sobre el plano de
     trabajo (en los ambientes cuya iluminancia del Anexo es «a nivel del suelo», el plano de trabajo es el piso);
   · el factor de utilización FU: el del tipo de luminaria (ficha del fabricante) o, si no lo tiene, el de la tabla
     genérica LUM_FU según K y las reflectancias (criterio);
   · el número de luminarias necesario N = Em·A / (Φ·FU·FM), con el flujo Φ del tipo de luminaria del ambiente;
   · con las luminarias dibujadas dentro del ambiente: la iluminancia media que dan Em = Σ(Φ·FU)·FM / A, la potencia
     instalada, la densidad de potencia (W/m²) y la energía al año (EM.010, Art. 6.8: reporte de consumo energético).
   Criterios del proyectista (Parámetros › Iluminación, lumPar): factor de mantenimiento (Art. 6.5), plano de
   trabajo, reflectancias, eficacia para los tipos sin flujo, horas de uso al día y días al año.
   Las luminarias de emergencia y de señalización no se cuentan (son otro alumbrado). Una luminaria dentro de dos
   áreas (una dentro de otra) cuenta en la más pequeña.
   No cambia el cálculo eléctrico: lo usan la ventana «Cálculo de iluminación», la revisión y la memoria. */

/* Criterios del proyectista del cálculo de iluminación (Parámetros › Iluminación; EM.010, Art. 6.5 y 6.8), de los
   datos de un proyecto: factor de mantenimiento, plano de trabajo (m), reflectancias (%), eficacia para los tipos
   sin flujo (lm/W), horas de uso al día, días de uso al año y separación máxima entre luminarias / altura útil */
function lumPar(p) {
  const g = id => (p && p[id] != null ? String(p[id]).trim() : ""),
    n = (id, def, min, max) => {
      const x = parseFloat(g(id));
      return Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : def;
    };
  return {
    fm: n("lumFM", 0.8, 0.1, 1),
    ht: n("lumHt", 0.85, 0, 3),
    rt: n("lumRt", 70, 0, 90),
    rp: n("lumRp", 50, 0, 90),
    rs: n("lumRs", 20, 0, 90),
    ef: n("lumEf", 100, 1, 300),
    hd: n("lumHd", 6, 0, 24),
    da: n("lumDa", 365, 0, 366),
    // Separación máxima entre luminarias / altura útil, para colocarlas (js/editor/ambientes/luminarias-auto.js)
    sep: n("lumSep", 1.5, 0.5, 4)
  };
}
// Índices del local de la tabla
const LUM_K = [0.6, 0.8, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5];
/* Factor de utilización genérico (criterio de la plataforma): luminaria de distribución directa (panel o downlight
   LED empotrado o adosado al techo), piso con 20 % de reflectancia. Filas: reflectancia del techo (70, 50, 30 %);
   columnas: de las paredes (50, 30, 10 %); cada lista, un valor por índice del local LUM_K. Entre valores se
   interpola; fuera de la tabla se toma el borde. Cuando el fabricante da el factor de utilización de su luminaria,
   se escribe en su tipo y reemplaza a esta tabla. */
const LUM_FU = {
  70: {
    50: [0.47, 0.56, 0.62, 0.68, 0.72, 0.78, 0.82, 0.85, 0.88, 0.9],
    30: [0.4, 0.49, 0.55, 0.61, 0.66, 0.73, 0.77, 0.8, 0.84, 0.87],
    10: [0.35, 0.44, 0.5, 0.56, 0.61, 0.68, 0.73, 0.76, 0.81, 0.84]
  },
  50: {
    50: [0.45, 0.53, 0.59, 0.64, 0.68, 0.73, 0.77, 0.79, 0.82, 0.84],
    30: [0.39, 0.47, 0.53, 0.58, 0.62, 0.68, 0.72, 0.75, 0.79, 0.81],
    10: [0.34, 0.42, 0.48, 0.54, 0.58, 0.64, 0.69, 0.72, 0.76, 0.79]
  },
  30: {
    50: [0.43, 0.51, 0.56, 0.61, 0.64, 0.69, 0.72, 0.74, 0.77, 0.79],
    30: [0.38, 0.46, 0.51, 0.56, 0.6, 0.65, 0.68, 0.71, 0.74, 0.76],
    10: [0.34, 0.41, 0.47, 0.52, 0.56, 0.62, 0.66, 0.68, 0.72, 0.74]
  }
};
// Interpolación lineal de y(x) en una lista de puntos xs (creciente), con el borde fuera de ella
function lumInterp(xs, ys, x) {
  if (x <= xs[0]) return ys[0];
  const n = xs.length - 1;
  if (x >= xs[n]) return ys[n];
  let i = 0;
  while (x > xs[i + 1]) i++;
  return ys[i] + ((ys[i + 1] - ys[i]) * (x - xs[i])) / (xs[i + 1] - xs[i]);
}
/* Factor de utilización de la tabla genérica: K y reflectancias de techo, paredes y piso (en %). El piso corrige
   en 0.25 % por cada punto sobre o bajo el 20 % de la tabla (criterio). Dos decimales. */
function lumFU(K, rt, rp, rs) {
  const T = [30, 50, 70],
    W = [10, 30, 50],
    porTecho = T.map(t =>
      lumInterp(
        W,
        W.map(w => lumInterp(LUM_K, LUM_FU[t][w], K)),
        rp
      )
    ),
    fu = lumInterp(T, porTecho, rt) * (1 + 0.0025 * (rs - 20));
  return Math.round(fu * 100) / 100;
}
// Índice del local: K = 2·A / (h·P); A en m², P en m, h en m sobre el plano de trabajo
const lumIndice = (A, P, h) => (A > 0 && P > 0 && h > 0 ? (2 * A) / (h * P) : 0);
// Número de luminarias necesario: N = Em·A / (Φ·FU·FM), redondeado hacia arriba
const lumNecesarias = (Em, A, lm, fu, fm) =>
  Em > 0 && A > 0 && lm > 0 && fu > 0 && fm > 0 ? Math.ceil((Em * A) / (lm * fu * fm) - 1e-9) : 0;
// Perímetro de un polígono [x0, y0, x1, y1…] (unidades del dibujo)
function lumPerim(p) {
  let s = 0;
  for (let i = 0, n = p.length; i < n; i += 2) {
    const j = (i + 2) % n;
    s += Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]);
  }
  return s;
}
// Luminarias de alumbrado de emergencia y de señalización: no se cuentan en la iluminancia
const LUM_EMER = new Set(["emer", "emerB"]);

/* Cálculo de todos los ambientes del diseño. PL: { f, plantas, dis } (como planoCalc); c: ctx() (alturas de
   montaje, c.alt); L: los criterios de lumPar().
   Devuelve { areas: [...], tot, par, tipos } o null sin diseño; tipos: los tipos de luminaria de alumbrado normal
   con su flujo (lm, lmEst), su factor de utilización del fabricante (fu o null) y cuántas hay dibujadas (usadas).
   Por ambiente:
   id, nom, amb, tipo (nombre del tipo de ambiente), piso, m2, per, Em (pedida, lux o null), suelo (plano de trabajo
   en el piso), hm (altura de montaje), h (sobre el plano de trabajo), K, ref (tipo de luminaria de referencia),
   lm y fu de referencia, fuFab (el FU es del fabricante), N (necesarias; null sin iluminancia o sin tipo de
   luminaria, sinRef), n (dibujadas) e ids, sinFlujo (sin flujo ni potencia), est (algún flujo estimado), sumF
   (Σ Φ·FU de las dibujadas), EmR (resultante), W, Wm2, kWh, em y luxEst (referencia del Anexo y si la iluminancia
   es de la norma o criterio) y estado: «ok», «bajo» (menos que la pedida), «sinLum» (sin luminarias), «sinAmb»
   (sin tipo de ambiente) o «sinLux» (el tipo no tiene iluminancia). */
function lumCalc(PL, c, L) {
  const dis = PL && PL.dis;
  if (!dis || !Array.isArray(dis.els)) return null;
  const f = PL.f > 0 ? PL.f : 1,
    A = c.alt,
    els = dis.els,
    tipos = (dis.lums || []).filter(t => t && t.id),
    lums = new Map(tipos.map(t => [t.id, t])),
    plantas = PL.plantas || [],
    plantaDe = (x, y) => plantas.findIndex(p => x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1),
    // Flujo de un tipo: el de la ficha o potencia × eficacia (estimado)
    flujo = t => (t && t.lm > 0 ? { lm: t.lm, est: false } : { lm: ((t && t.w) || 0) * L.ef, est: true }),
    // Luminarias de alumbrado normal
    lumEls = els.filter(e => {
      if (e.t !== "sim" || plArt(e.k)[0] !== "al" || LUM_EMER.has(e.k)) return false;
      const t = e.lt && lums.get(e.lt);
      return !(t && t.emer);
    }),
    areas = els
      .filter(e => e.ar && e.t === "lin" && Array.isArray(e.pts) && e.pts.length >= 6 && e.ar.tp !== "ext")
      .map(e => ({ e, a: plAreaPol(e.pts) }))
      .filter(o => o.a > 0);
  // Cada luminaria, en el área más pequeña que la contiene
  const dentro = new Map(areas.map(o => [o.e, []]));
  lumEls.forEach(s => {
    let mejor = null;
    areas.forEach(o => {
      if ((!mejor || o.a < mejor.a) && plDentro(s.x, s.y, o.e.pts)) mejor = o;
    });
    if (mejor) dentro.get(mejor.e).push(s);
  });
  // Tipo de referencia del proyecto: el primer tipo de alumbrado normal con flujo o potencia
  const ref0 = tipos.find(t => !t.emer && (t.lm > 0 || t.w > 0)) || null;
  const R = areas.map(({ e, a }) => {
    const m2 = a * f * f,
      per = lumPerim(e.pts) * f,
      t = e.ar.amb ? ambTipo(e.ar.amb) : null,
      Em = t && t.lux != null ? t.lux : null,
      suelo = !!(t && /nivel del suelo/i.test(t.nota || "")),
      S = dentro.get(e);
    let cx = 0,
      cy = 0;
    for (let i = 0; i < e.pts.length; i += 2) {
      cx += e.pts[i];
      cy += e.pts[i + 1];
    }
    const ip = plantaDe((cx * 2) / e.pts.length, (cy * 2) / e.pts.length),
      piso = plantas.length ? (ip >= 0 ? plPisoPlanta(plantas[ip], ip) : null) : 1;
    // Altura de montaje: la media de las luminarias del ambiente (la suya o la de Parámetros); sin ellas, el techo
    const alt = s => (Number.isFinite(s.h) ? s.h : plArt(s.k)[1] === "braq" ? A.braq : A.techo),
      hm = S.length ? S.reduce((x, s) => x + alt(s), 0) / S.length : A.techo,
      h = Math.max(0.1, hm - (suelo ? 0 : L.ht)),
      K = lumIndice(m2, per, h),
      fuDe = tp => (tp && tp.fu > 0 ? tp.fu : lumFU(K, L.rt, L.rp, L.rs));
    // Resultado de las luminarias dibujadas
    let sumF = 0,
      W = 0,
      sinFlujo = 0,
      est = false;
    const cuenta = {};
    S.forEach(s => {
      const tp = s.lt && lums.get(s.lt),
        p = Number.isFinite(s.p) ? s.p : tp && tp.w > 0 ? tp.w : 0;
      let lm = 0;
      if (tp) {
        const fl = flujo(tp);
        lm = fl.lm;
        if (fl.est) est = true;
        cuenta[tp.id] = (cuenta[tp.id] || 0) + 1;
      } else if (p > 0) {
        lm = p * L.ef;
        est = true;
      }
      if (!(lm > 0)) sinFlujo++;
      sumF += lm * fuDe(tp);
      W += p;
    });
    // Tipo de referencia: el elegido para el ambiente, el más usado en él o el primero del proyecto
    const masUsado = Object.keys(cuenta).sort((x, y) => cuenta[y] - cuenta[x])[0],
      ref = (e.ar.lt && lums.get(e.ar.lt)) || (masUsado && lums.get(masUsado)) || ref0,
      fr = ref ? flujo(ref) : { lm: 0, est: false },
      fu = ref ? fuDe(ref) : lumFU(K, L.rt, L.rp, L.rs),
      N = Em != null && fr.lm > 0 ? lumNecesarias(Em, m2, fr.lm, fu, L.fm) : null,
      EmR = m2 > 0 ? (sumF * L.fm) / m2 : 0,
      estado = !e.ar.amb
        ? "sinAmb"
        : Em == null
          ? "sinLux"
          : !S.length
            ? Em > 0
              ? "sinLum"
              : "ok"
            : EmR + 1e-6 < Em
              ? "bajo"
              : "ok";
    return {
      id: e.id,
      nom: e.ar.n || "",
      amb: e.ar.amb || "",
      tipo: t ? t.n : "",
      piso,
      ip,
      m2,
      per,
      Em,
      suelo,
      hm,
      h,
      K,
      ref: ref ? ref.id : "",
      lm: fr.lm,
      lmEst: fr.est,
      fu,
      fuFab: !!(ref && ref.fu > 0),
      N,
      n: S.length,
      ids: S.map(s => s.id),
      sinFlujo,
      est,
      sumF,
      EmR,
      W,
      Wm2: m2 > 0 ? W / m2 : 0,
      kWh: (W * L.hd * L.da) / 1000,
      estado,
      em: t ? t.em || "" : "",
      luxEst: t ? t.est : "",
      ...(N === null && Em != null && !ref ? { sinRef: true } : {})
    };
  });
  const tot = R.reduce(
    (o, r) => {
      o.m2 += r.m2;
      o.W += r.W;
      o.kWh += r.kWh;
      o.n += r.n;
      if (r.N) o.N += r.N;
      if (r.estado === "bajo" || r.estado === "sinLum") o.bajo++;
      return o;
    },
    { m2: 0, W: 0, kWh: 0, n: 0, N: 0, bajo: 0 }
  );
  tot.Wm2 = tot.m2 > 0 ? tot.W / tot.m2 : 0;
  const usadas = {};
  lumEls.forEach(s => s.lt && (usadas[s.lt] = (usadas[s.lt] || 0) + 1));
  return {
    areas: R,
    tot,
    par: { ...L },
    tipos: tipos
      .filter(t => !t.emer)
      .map(t => ({
        id: t.id,
        n: t.n || "",
        w: t.w || 0,
        lm: flujo(t).lm,
        lmEst: flujo(t).est,
        fu: t.fu > 0 ? t.fu : null,
        usadas: usadas[t.id] || 0
      }))
  };
}
