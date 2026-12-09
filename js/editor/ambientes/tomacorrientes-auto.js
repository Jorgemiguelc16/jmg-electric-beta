/* COLOCAR TOMACORRIENTES (diseño automático, fase B2)
   En cada ambiente de vivienda, los tomacorrientes que pide el CNE-Utilización (Regla 150-702), pegados al muro y
   mirando al ambiente, repartidos parejo:
   · Dormitorio, sala, comedor y estudio, 150-702(3) y (6): ningún punto de la pared utilizable (tramos de 0.90 m o
     más, sin puertas) a más de 2 m de un tomacorriente. El borde del ambiente se recorre seguido (las esquinas no
     cortan) y se corta en cada puerta; en un tramo de L m van ⌈L/4⌉ tomacorrientes a igual distancia, y la mitad de
     ella en los extremos.
   · Pasadizo de la vivienda, 150-702(11): ningún punto a más de 4.5 m de un tomacorriente doble; corredor o escalera
     de uso público (edificio, fuera de los departamentos), 150-700(12): uno doble cada 10 m o fracción.
   · Cocina, 150-702(7): uno por refrigerador y, en el mostrador, ningún punto a más de 900 mm de un tomacorriente
     (criterio: el plano no dice dónde está el mostrador; los del mostrador van cada 1.80 m a lo largo del muro más
     largo y el del refrigerador en el siguiente).
   · Baño, 150-702(13): uno cerca del lavatorio (criterio: uno, para que el proyectista lo ubique junto a él).
   · Lavandería y depósito, 150-702(12); terraza, balcón y patio, 150-702(4) y (18): al menos uno doble.
   · Garaje, 150-702(20): uno doble por cada espacio de carro (criterio: un espacio cada 12.5 m², 2.5 × 5 m; la
     cantidad se puede cambiar).
   · Clóset, 150-702(16): ninguno.
   Puertas (criterio): las del plano de arquitectura (el arco de la hoja); no se pone un tomacorriente a menos del
   ancho de la hoja más 0.15 m de la bisagra, que es el vano y la puerta abierta contra la pared. En terraza, patio
   y garaje van a prueba de agua (09-93-19). Quedan sin circuito (se asignan después). Ventana con una fila por
   ambiente, vista previa en el plano y Ctrl+Z para deshacer, como «Colocar luminarias». */
const CT_VW = ventanaMovil(document.querySelector("#ctDlg .vw"), "jmg-electric-colocar-tomacorrientes", {
  w: 1000,
  h: 560,
  minW: 680,
  minH: 300
});
// Criterios del proyectista (m): margen de la puerta, distancia a una esquina, separación en el mostrador y área
// por espacio de carro
const CT_CRIT = { puerta: 0.15, esquina: 0.25, mostrador: 1.8, carro: 12.5 };
/* Regla de cada tipo de ambiente de vivienda: d (distancia máxima a lo largo de la pared, m), eje (distancia máxima
   a lo largo del ambiente, m), uno (al menos uno doble), coc (cocina), gar (garaje), no (ninguno) */
const CT_REGLA = {
  dorm: { d: 2, r: "150-702(3)" },
  sala: { d: 2, r: "150-702(3)" },
  com: { d: 2, r: "150-702(3)" },
  est: { d: 2, r: "150-702(3)" },
  pas: { eje: 4.5, r: "150-702(11)" },
  coc: { coc: true, r: "150-702(7)" },
  bano: { uno: true, r: "150-702(13)" },
  lav: { uno: true, r: "150-702(12)" },
  dep: { uno: true, r: "150-702(12)" },
  terr: { uno: true, pa: true, r: "150-702(4)" },
  patio: { uno: true, pa: true, r: "150-702(18)" },
  gar: { gar: true, pa: true, r: "150-702(20)" },
  arm: { no: true, r: "150-702(16)" },
  esc: { no: true, r: "" }
};
// Uso público (edificio, fuera de los departamentos): pasadizos y escaleras, uno doble cada 10 m
const CT_PUBLICO = { eje: 5, r: "150-700(12)" };
// Símbolos que se ofrecen y tomacorrientes de pared que se cuentan (y se reemplazan con «Todos»)
const CT_SIMB = ["toma", "tomaPA", "toma1"];
const ctEsToma = e => e.t === "sim" && plArt(e.k)[0] === "to" && plArt(e.k)[1] === "toma" && e.k !== "toma3";
let CT_PL = -1,
  // Elección por ambiente: { [id]: { si, k, n } }
  CT_SEL = {},
  // Propuesta a la vista en el plano (vista previa) o null
  CT_VER = null,
  // Se abrió desde la ventana de ambientes: al cerrar se vuelve a ella
  CT_VOLVER = false;

/* Puertas del plano de arquitectura: [{ x, y, r }] (bisagra y ancho de la hoja, en unidades del dibujo) */
function ctPuertas() {
  if (typeof PL_MOD === "undefined" || !PL_MOD || !Array.isArray(PL_MOD.trazos)) return [];
  const P = [];
  PL_MOD.trazos.forEach(t => {
    if (!dpEsBarrido(t)) return;
    const R = dpRadiosPuerta(t);
    if (!R) return;
    const r = Math.hypot(R[2] - R[0], R[3] - R[1]);
    if (r > 0) P.push({ x: R[0], y: R[1], r });
  });
  return P;
}
/* Borde de un polígono pts [x0, y0, x1, y1…] (unidades del dibujo, f metros por unidad) para recorrerlo:
   { P (perímetro, en unidades), lados: [{ ax, ay, dx, dy, l, s0, nx, ny }] (n: normal hacia adentro), en(s) } */
function ctBorde(pts) {
  const n = pts.length / 2;
  let sa = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    sa += pts[2 * i] * pts[2 * j + 1] - pts[2 * j] * pts[2 * i + 1];
  }
  const g = sa >= 0 ? 1 : -1,
    lados = [];
  let P = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      ax = pts[2 * i],
      ay = pts[2 * i + 1],
      dx = pts[2 * j] - ax,
      dy = pts[2 * j + 1] - ay,
      l = Math.hypot(dx, dy);
    if (l < 1e-9) continue;
    lados.push({ ax, ay, dx, dy, l, s0: P, nx: (-g * dy) / l, ny: (g * dx) / l });
    P += l;
  }
  const en = s => {
    s = ((s % P) + P) % P;
    const L = lados.find(q => s <= q.s0 + q.l + 1e-9) || lados[lados.length - 1],
      t = Math.min(1, Math.max(0, (s - L.s0) / L.l));
    return { x: L.ax + L.dx * t, y: L.ay + L.dy * t, nx: L.nx, ny: L.ny };
  };
  return { P, lados, en };
}
/* Tramos de pared utilizable: el borde sin lo que ocupan las puertas (bisagra ± ancho de la hoja + margen).
   Devuelve [{ a, b }] en unidades a lo largo del borde (b puede pasar de P: el tramo da la vuelta) */
function ctTramos(B, puertas, f) {
  const cortes = [];
  puertas.forEach(q => {
    const R = q.r + CT_CRIT.puerta / f;
    B.lados.forEach(L => {
      // |a + t·d − h| ≤ R, con t en [0, 1]
      const ux = L.ax - q.x,
        uy = L.ay - q.y,
        A = L.l * L.l,
        b = 2 * (ux * L.dx + uy * L.dy),
        c = ux * ux + uy * uy - R * R,
        D = b * b - 4 * A * c;
      if (D <= 0) return;
      const t1 = Math.max(0, (-b - Math.sqrt(D)) / (2 * A)),
        t2 = Math.min(1, (-b + Math.sqrt(D)) / (2 * A));
      if (t2 > t1) cortes.push([L.s0 + t1 * L.l, L.s0 + t2 * L.l]);
    });
  });
  if (!cortes.length) return [{ a: 0, b: B.P, cerrado: true }];
  cortes.sort((x, y) => x[0] - y[0]);
  const U = [];
  cortes.forEach(c =>
    U.length && c[0] <= U[U.length - 1][1] + 1e-9
      ? (U[U.length - 1][1] = Math.max(U[U.length - 1][1], c[1]))
      : U.push([...c])
  );
  const T = [];
  for (let i = 0; i < U.length; i++) {
    const a = U[i][1],
      b = i + 1 < U.length ? U[i + 1][0] : U[0][0] + B.P;
    if (b - a > 1e-9) T.push({ a, b });
  }
  return T;
}
/* n posiciones parejas en un tramo [a, b] (igual distancia entre ellas y la mitad en los extremos), alejadas de
   las esquinas (CT_CRIT.esquina) cuando se puede */
function ctReparto(B, T, n, f) {
  const L = T.b - T.a,
    e = CT_CRIT.esquina / f,
    vert = B.lados.map(q => q.s0),
    S = [];
  for (let i = 0; i < n; i++) {
    let s = T.a + ((i + 0.5) * L) / n;
    for (const v0 of vert)
      for (const v of [v0, v0 + B.P]) {
        if (Math.abs(s - v) < e && L > 2 * e) {
          const s2 = s >= v ? v + e : v - e;
          if (s2 > T.a && s2 < T.b) s = s2;
        }
      }
    S.push(s);
  }
  return S;
}
// Mayor distancia de un punto de la pared al tomacorriente más cercano (m), en un tramo con las posiciones S
function ctHueco(T, S, f) {
  if (!S.length) return Infinity;
  const s = [...S].sort((x, y) => x - y);
  // Tramo abierto: los extremos hasta el primero y el último; borde sin puertas: la vuelta completa
  let h = T.cerrado ? (T.b - T.a - (s[s.length - 1] - s[0])) / 2 : Math.max(s[0] - T.a, T.b - s[s.length - 1]);
  for (let i = 1; i < s.length; i++) h = Math.max(h, (s[i] - s[i - 1]) / 2);
  return h * f;
}
// Punto de los tramos más cercano a (x, y): { s }
function ctCercano(B, Ts, x, y) {
  let mejor = null;
  Ts.forEach(T => {
    B.lados.forEach(L => {
      for (const k of [0, B.P]) {
        const a = Math.max(T.a, L.s0 + k),
          b = Math.min(T.b, L.s0 + L.l + k);
        if (b <= a) continue;
        const t = ((x - L.ax) * L.dx + (y - L.ay) * L.dy) / (L.l * L.l),
          s = Math.min(b, Math.max(a, L.s0 + k + t * L.l)),
          p = B.en(s),
          d = Math.hypot(p.x - x, p.y - y);
        if (!mejor || d < mejor.d) mejor = { s, d };
      }
    });
  });
  return mejor;
}
// Paredes rectas utilizables: cada tramo cortado en las esquinas (para «el muro más largo»), de mayor a menor
function ctPiezas(B, Ts) {
  const P = [];
  Ts.forEach(T =>
    B.lados.forEach(L => {
      for (const k of [0, B.P]) {
        const a = Math.max(T.a, L.s0 + k),
          b = Math.min(T.b, L.s0 + L.l + k);
        if (b - a > 1e-9) P.push({ a, b });
      }
    })
  );
  return P.sort((x, y) => y.b - y.a - (x.b - x.a));
}
// Eje largo del ambiente (como la matriz de luminarias): puntos sobre la línea media, n a lo largo
function ctEje(pts, n) {
  const M = lcMatriz(pts, 1, 1, 0);
  if (!M) return { P: [], L: 0 };
  const a = (M.ang * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a),
    loc = [];
  for (let i = 0; i < pts.length; i += 2) loc.push(pts[i] * c + pts[i + 1] * s, -pts[i] * s + pts[i + 1] * c);
  const us = loc.filter((v, i) => i % 2 === 0),
    vs = loc.filter((v, i) => i % 2 === 1),
    u0 = Math.min(...us),
    u1 = Math.max(...us),
    v0 = Math.min(...vs),
    v1 = Math.max(...vs),
    largo = u1 - u0 >= v1 - v0,
    W = largo ? u1 - u0 : v1 - v0,
    m = largo ? (v0 + v1) / 2 : (u0 + u1) / 2,
    P = [];
  for (let i = 0; i < n; i++) {
    const t = (largo ? u0 : v0) + ((i + 0.5) * W) / n,
      [u, v] = largo ? [t, m] : [m, t];
    P.push({ x: u * c - v * s, y: u * s + v * c });
  }
  return { P, L: W };
}
/* Tomacorrientes de un ambiente. pts: polígono; regla: de CT_REGLA (o CT_PUBLICO); puertas: ctPuertas(); f: m por
   unidad; nFijo: cantidad elegida (garaje); m2: área.
   Devuelve { pos: [{ x, y, nx, ny }] (punto del muro y normal hacia adentro), util (m de pared utilizable),
   hueco (m, la mayor distancia de la pared a un tomacorriente; solo con la regla de la pared) } */
function ctTomas(pts, regla, puertas, f = 1, nFijo = 0, m2 = 0) {
  if (!regla || regla.no || !Array.isArray(pts) || pts.length < 6) return { pos: [], util: 0 };
  const B = ctBorde(pts);
  if (!B.lados.length) return { pos: [], util: 0 };
  const Ts = ctTramos(B, puertas || [], f).filter(T => (T.b - T.a) * f >= 0.9 - 1e-9),
    util = Ts.reduce((s, T) => s + (T.b - T.a) * f, 0),
    largos = ctPiezas(B, Ts).filter(T => (T.b - T.a) * f >= 0.9 - 1e-9),
    S = [];
  let hueco = null;
  if (!Ts.length || !largos.length) return { pos: [], util: 0 };
  if (regla.d) {
    // Ningún punto de la pared utilizable a más de d m: ⌈L/2d⌉ por tramo, y uno más si una esquina lo pide
    hueco = 0;
    Ts.forEach(T => {
      let n = Math.max(1, Math.ceil(((T.b - T.a) * f) / (2 * regla.d) - 1e-9)),
        P = ctReparto(B, T, n, f);
      while (ctHueco(T, P, f) > regla.d + 1e-6 && n < 60) P = ctReparto(B, T, ++n, f);
      hueco = Math.max(hueco, ctHueco(T, P, f));
      S.push(...P);
    });
  } else if (regla.eje) {
    // A lo largo del ambiente: uno cada 2·eje m, en el punto de la pared más cercano a la línea media
    const L0 = ctEje(pts, 1).L * f,
      n = Math.max(1, Math.ceil(L0 / (2 * regla.eje) - 1e-9));
    ctEje(pts, n).P.forEach(p => {
      const c = ctCercano(B, Ts, p.x, p.y);
      if (c) S.push(c.s);
    });
  } else if (regla.coc) {
    // Mostrador: el muro más largo, cada CT_CRIT.mostrador m; refrigerador: el siguiente (o uno más en el mismo)
    const T = largos[0],
      n = Math.max(1, Math.ceil(((T.b - T.a) * f) / CT_CRIT.mostrador - 1e-9));
    if (largos[1]) S.push(...ctReparto(B, T, n, f), ...ctReparto(B, largos[1], 1, f));
    else S.push(...ctReparto(B, T, n + 1, f));
  } else if (regla.gar) {
    const n = nFijo > 0 ? nFijo : Math.max(1, Math.floor(m2 / CT_CRIT.carro + 1e-9));
    S.push(...ctReparto(B, largos[0], n, f));
  } else if (regla.uno) S.push(...ctReparto(B, largos[0], 1, f));
  return { pos: S.map(s => B.en(s)), util, hueco };
}
// Regla de un ambiente: la de su tipo de vivienda; pasadizos y escaleras de un edificio fuera de los departamentos,
// la de uso público
function ctRegla(ar) {
  const t = ar && ar.amb ? ambTipo(ar.amb) : null;
  if (!t) return { sin: true };
  if (t.g !== "viv" || t.propio) return { noViv: true, t };
  if (MODE === "multi" && ar.dep == null && (ar.amb === "pas" || ar.amb === "esc")) return { ...CT_PUBLICO, t };
  return { ...(CT_REGLA[ar.amb] || { no: true, r: "" }), t };
}
// Propuesta por ambiente, con la elección de la ventana
function ctPropuesta() {
  const D = dsD();
  if (!D) return [];
  const f = EPL.f || 1,
    modo = $("ctModo").value,
    puertas = ctPuertas(),
    pl = EPL.plantas || [],
    areas = D.els
      .filter(e => e.ar && e.t === "lin" && Array.isArray(e.pts) && e.pts.length >= 6 && e.ar.tp !== "ext")
      .map(e => ({ e, a: plAreaPol(e.pts) }))
      .filter(o => o.a > 0),
    tomas = new Map(areas.map(o => [o.e, []]));
  // Cada tomacorriente, en el área más pequeña que lo contiene
  D.els.filter(ctEsToma).forEach(s => {
    let mejor = null;
    areas.forEach(o => {
      if ((!mejor || o.a < mejor.a) && plDentro(s.x, s.y, o.e.pts)) mejor = o;
    });
    if (mejor) tomas.get(mejor.e).push(s.id);
  });
  return areas
    .map(({ e, a }) => {
      let cx = 0,
        cy = 0;
      for (let i = 0; i < e.pts.length; i += 2) {
        cx += e.pts[i];
        cy += e.pts[i + 1];
      }
      cx /= e.pts.length / 2;
      cy /= e.pts.length / 2;
      return { e, m2: a * f * f, ip: pl.findIndex(p => cx >= p.x0 && cx <= p.x1 && cy >= p.y0 && cy <= p.y1) };
    })
    .filter(o => CT_PL < 0 || o.ip === CT_PL)
    .map(({ e, m2, ip }) => {
      const R = ctRegla(e.ar),
        S = CT_SEL[e.id] || {},
        k = CT_SIMB.includes(S.k) ? S.k : R.pa ? "tomaPA" : "toma",
        nGar = R.gar ? (S.n > 0 ? S.n : Math.max(1, Math.floor(m2 / CT_CRIT.carro + 1e-9))) : 0,
        T = R.sin || R.noViv ? { pos: [], util: 0 } : ctTomas(e.pts, R, puertas, f, nGar, m2),
        ids = tomas.get(e),
        bloq = modo === "sin" && ids.length > 0,
        n = T.pos.length;
      return {
        e,
        id: e.id,
        nom: e.ar.n || (R.t ? R.t.n : "") || "Ambiente",
        tipo: R.t ? R.t.n : "",
        ip,
        m2,
        R,
        k,
        T,
        n,
        nGar,
        ids,
        bloq,
        si: !bloq && n > 0 && S.si !== false
      };
    })
    .sort((a, b) => a.ip - b.ip || dpOrdAmb(a.e.ar.amb) - dpOrdAmb(b.e.ar.amb) || a.nom.localeCompare(b.nom));
}
function ctAbrir() {
  if (!amHayPlano()) return toast("Primero abra el plano de arquitectura en DXF");
  CT_VER = null;
  $("ctDlg").hidden = false;
  vwFondo();
  CT_VW.abrir();
  ctRender();
}
function ctCerrar(volver = true) {
  $("ctDlg").hidden = true;
  vwFondo();
  if (volver && CT_VOLVER) {
    CT_VOLVER = false;
    amVentana("amb");
  }
}
// Nota de una fila: por qué no se colocan o qué revisar
function ctNota(x) {
  if (x.R.sin) return "elija el tipo de ambiente";
  if (x.R.noViv) return "no es de vivienda: a criterio del proyectista";
  if (x.R.no) return x.R.r ? "el CNE no pide tomacorrientes aquí" : "el CNE no lo exige";
  if (x.bloq) return `ya tiene ${x.ids.length}`;
  if (!x.n) return "sin pared utilizable (0.90 m o más, sin puertas)";
  const t = [];
  if (x.ids.length) t.push(`reemplaza ${x.ids.length}`);
  if (x.R.coc) t.push("revise el mostrador y el refrigerador; ninguno detrás del fregadero, 150-702(9)");
  if (x.e.ar.amb === "bano") t.push("ubíquelo junto al lavatorio, a 1 m de la ducha");
  if (x.e.ar.amb === "lav") t.push("con su circuito independiente, 150-704(7)");
  return t.join(" · ");
}
// Texto de la regla de una fila
function ctReglaTxt(R) {
  if (R.sin || R.noViv) return "—";
  if (R.d) return `pared ≤ ${fmt(R.d, 1)} m`;
  if (R.eje) return R.eje === CT_PUBLICO.eje ? "1 cada 10 m" : `≤ ${fmt(R.eje, 1)} m`;
  if (R.coc) return `refrigerador + mostrador ≤ ${fmt(CT_CRIT.mostrador / 2, 1)} m`;
  if (R.gar) return "1 por carro";
  if (R.uno) return "al menos 1 doble";
  return "ninguno";
}
function ctRender() {
  if ($("ctDlg").hidden) return;
  const pl = EPL.plantas,
    L = ctPropuesta(),
    m = (v, d = 0) => fmt(v, d),
    nPu = ctPuertas().length;
  $("ctPlanta").innerHTML =
    `<option value="-1">${pl.length ? "Todas las plantas" : "Todo el diseño"}</option>` +
    pl.map((p, i) => `<option value="${i}"${i === CT_PL ? " selected" : ""}>${esc(p.n)}</option>`).join("");
  $("ctPlanta").hidden = !pl.length;
  const fila = x => {
    const op = CT_SIMB.map(
        k => `<option value="${k}"${k === x.k ? " selected" : ""}>${esc(DS_CAT[k].n)}</option>`
      ).join(""),
      R = x.R,
      cant = R.gar
        ? `<input type="number" data-ct-n="${x.id}" value="${x.nGar}" min="1" max="20" step="1" title="Espacios para un carro (criterio: uno cada ${m(CT_CRIT.carro, 1)} m²)" aria-label="Espacios para un carro en ${esc(x.nom)}">`
        : `<b>${x.n || "—"}</b>`;
    return `<div class="ct-fila${x.bloq || !x.n ? " lc-bloq" : ""}"><input type="checkbox" data-ct-si="${x.id}"${x.si ? " checked" : ""}${x.bloq || !x.n ? " disabled" : ""} aria-label="Colocar en ${esc(x.nom)}"><span class="il-nom"><b>${esc(x.nom)}</b><small>${esc(x.tipo || "sin tipo")}</small></span><span title="${esc(R.t && R.t.cne ? R.t.cne : "")}">${esc(ctReglaTxt(R))}<em>${R.r ? `CNE ${esc(R.r)}` : ""}</em></span><span class="am-n">${x.T.util ? m(x.T.util, 2) : "—"}</span><span class="am-n">${cant}</span><span class="am-n" title="Mayor distancia de un punto de la pared utilizable al tomacorriente más cercano">${x.T.hueco != null && x.n ? m(x.T.hueco, 2) : "—"}</span><select data-ct-k="${x.id}" aria-label="Símbolo para ${esc(x.nom)}"${R.sin || R.noViv || R.no ? " disabled" : ""}>${op}</select><span class="lc-nota">${esc(ctNota(x))}</span></div>`;
  };
  const sel = L.filter(x => x.si),
    n = sel.reduce((s, x) => s + x.n, 0);
  $("ctLista").innerHTML = L.length
    ? `<div class="ct-fila il-cab"><span></span><span>Ambiente</span><span>Regla</span><span class="am-n" title="Pared utilizable: tramos de 0.90 m o más, sin puertas (150-702(6))">Pared útil (m)</span><span class="am-n">Cantidad</span><span class="am-n" title="Mayor distancia de un punto de la pared utilizable al tomacorriente más cercano (máximo 2 m, 150-702(3))">Distancia máx. (m)</span><span>Símbolo</span><span></span></div>` +
      L.map(fila).join("")
    : '<p class="rev-ok">No hay ambientes en el diseño. Márquelos primero (Ambientes del diseño › Detectar ambientes).</p>';
  $("ctCuenta").textContent =
    (sel.length
      ? `${n} tomacorriente${n === 1 ? "" : "s"} en ${sel.length} ambiente${sel.length === 1 ? "" : "s"}`
      : "Ningún ambiente elegido") +
    (nPu
      ? ` · ${nPu} puerta${nPu === 1 ? "" : "s"} en el plano`
      : " · no se encontraron puertas en el plano: revise los vanos");
  const bC = document.querySelector('#ctDlg [data-ct="colocar"]');
  bC.disabled = !sel.length;
  bC.textContent = sel.length ? `Colocar ${n}` : "Colocar";
  document.querySelector('#ctDlg [data-ct="ver"]').disabled = !sel.length;
}
// Posición y giro de cada tomacorriente de una fila (pegado al muro, mirando al ambiente)
const ctSims = x => x.T.pos.map(p => ({ k: x.k, ...dsApoyar(x.k, [p.x, p.y], -p.nx, -p.ny) }));
// Coloca los tomacorrientes de la propuesta (una sola vez en el historial: Ctrl+Z deshace todo)
function ctColocar(L) {
  const sel = L.filter(x => x.si && x.n);
  if (!sel.length) return 0;
  const D = dsD(),
    quitar = new Set(sel.flatMap(x => x.ids));
  if (quitar.size) D.els = D.els.filter(e => !quitar.has(e.id));
  DS_SEL.clear();
  let n = 0;
  sel.forEach(x => {
    const capa = DS_SIS[DS_CAT[x.k].s].capa;
    dsCapa(capa);
    ctSims(x).forEach(s => {
      DS_SEL.add(dsAgregar({ t: "sim", k: s.k, x: s.x, y: s.y, r: s.r, capa }).id);
      n++;
    });
  });
  edCambio();
  plSobreDibujar();
  toast(
    `${n} tomacorriente${n === 1 ? "" : "s"} colocado${n === 1 ? "" : "s"} en ${sel.length} ambiente${sel.length === 1 ? "" : "s"}${quitar.size ? ` (se quitaron ${quitar.size})` : ""} · Ctrl+Z para deshacer`
  );
  return n;
}
// Vista previa en el plano: los tomacorrientes fantasma mientras se confirma en la línea de comandos
function ctPedido(v) {
  const L = CT_VER;
  CT_VER = null;
  plPedir(null);
  if (/^s/i.test(v) && L) {
    ctColocar(L);
    if (CT_VOLVER) {
      CT_VOLVER = false;
      amVentana("amb");
    }
  } else {
    plSobreDibujar();
    ctAbrir();
  }
}
function ctVer() {
  const L = ctPropuesta().filter(x => x.si && x.n);
  if (!L.length) return;
  CT_VER = L.map(x => ({ ...x, S: ctSims(x) }));
  ctCerrar(false);
  const pts = L.flatMap(x => x.T.pos),
    xs = pts.map(p => p.x),
    ys = pts.map(p => p.y),
    mg = 2 / (EPL.f || 1),
    n = pts.length;
  plVer(Math.min(...xs) - mg, Math.min(...ys) - mg, Math.max(...xs) + mg, Math.max(...ys) + mg);
  plPedir(`¿Colocar ${n} tomacorriente${n === 1 ? "" : "s"}? (S: sí · N: volver a la ventana)`, "S", ctPedido);
  plSobreDibujar();
}
function ctSobre(g, d) {
  if (!CT_VER || $("plCmdIn").hidden || plPedir.fn !== ctPedido) return;
  const gv = PL_OSCURO ? "#8fc1f0" : "#1f6fd6";
  g.save();
  g.globalAlpha = 0.6;
  CT_VER.forEach(x =>
    x.S.forEach(s => {
      const [X, Y] = plAPant(s.x, s.y);
      dsDibSim(g, s.k, X, Y, (s.r * Math.PI) / 180, dsUk(s.k) * PLV.s, gv, null, d);
    })
  );
  g.restore();
}
$("ctDlg").addEventListener("click", e => {
  if (e.target.id === "ctDlg") return ctCerrar();
  const b = e.target.closest("[data-ct]");
  if (!b) return;
  const a = b.dataset.ct;
  if (a === "cerrar") return ctCerrar();
  if (a === "max") return CT_VW.maximizar();
  if (a === "todos" || a === "ninguno") {
    ctPropuesta().forEach(x => (CT_SEL[x.id] = { ...(CT_SEL[x.id] || {}), si: a === "todos" }));
    return ctRender();
  }
  if (a === "ver") return ctVer();
  if (a === "colocar") {
    const n = ctColocar(ctPropuesta());
    if (n) ctCerrar();
  }
});
$("ctDlg").addEventListener("change", e => {
  const t = e.target,
    d = t.dataset;
  if (t.id === "ctPlanta") CT_PL = +t.value;
  else if (d.ctSi !== undefined) CT_SEL[d.ctSi] = { ...(CT_SEL[d.ctSi] || {}), si: t.checked };
  else if (d.ctK !== undefined) CT_SEL[d.ctK] = { ...(CT_SEL[d.ctK] || {}), k: t.value };
  else if (d.ctN !== undefined)
    CT_SEL[d.ctN] = { ...(CT_SEL[d.ctN] || {}), n: Math.max(1, Math.min(20, Math.round(+t.value) || 1)) };
  ctRender();
});
$("ctDlg").addEventListener("keydown", e => {
  if (e.key === "Escape") {
    e.preventDefault();
    ctCerrar();
  }
  e.stopPropagation();
});
