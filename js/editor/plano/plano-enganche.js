/* EDITOR DE DISEÑO · ENGANCHE Y SELECCIÓN DE OBJETOS
   Enganches, orto y polar, y encontrar el objeto o el texto de la arquitectura bajo el cursor. */
/* ---------- Enganche y orto ----------
   Enganches (como la referencia a objetos de AutoCAD), cada uno activable en la barra de estado: extremo, punto
   medio, centro e inserción (puntos del plano y del diseño), intersección de dos líneas, perpendicular desde el
   punto anterior y cercano (el punto de una línea más próximo al cursor). Los puntos tienen prioridad; después,
   la intersección, la perpendicular y el cercano. La sensibilidad es la distancia en píxeles alrededor del cursor.
   Con Mayús presionada no se engancha nada (para colocar en un punto cercano y no justo en él). */
const PL_ENG = {
  1: "Extremo",
  2: "Punto medio",
  3: "Centro",
  4: "Inserción",
  5: "Cercano",
  6: "Perpendicular",
  7: "Intersección",
  8: "Salida de circuito",
  9: "Conexión",
  10: "Tablero"
};
const PL_REF = { 1: "fin", 2: "med", 3: "cen", 4: "ins", 5: "cer", 6: "per", 7: "int", 9: "con", 10: "con" };
const plDistPS = (x, y, ax, ay, bx, by) => {
  const dx = bx - ax,
    dy = by - ay,
    l2 = dx * dx + dy * dy,
    t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
  return Math.hypot(ax + t * dx - x, ay + t * dy - y);
};
// Elementos del diseño que se están moviendo (no se enganchan a sí mismos)
const plMoviendo = () => (PLH.arr ? new Set(dsSel().map(el => el.id)) : PLH.agarre ? new Set([PLH.agarre.id]) : null);
// Tramos rectos visibles a menos de r del punto: de la arquitectura (por su índice) y del diseño; con muros, solo
// las líneas continuas de la arquitectura (los ejes y las proyecciones van con tipo de línea discontinuo)
function plSegmentos(x, y, r, muros) {
  const out = [],
    I = PL_IDX,
    fuera = plMoviendo();
  if (I) {
    const oc = new Set(EPL.ocultas),
      n = Math.ceil(r / I.tam),
      ci = Math.floor((x - I.x0) / I.tam),
      cj = Math.floor((y - I.y0) / I.tam),
      vistos = new Set();
    // Hasta 40 celdas alrededor (en planos pequeños, las celdas del índice son pequeñas)
    if (n <= 40)
      for (let a = ci - n; a <= ci + n; a++)
        for (let b = cj - n; b <= cj + n; b++)
          for (const i of I.trz.get(a + "," + b) || []) {
            if (vistos.has(i)) continue;
            vistos.add(i);
            const t = PL_MOD.trazos[i];
            if (oc.has(t.capa) || PL_BORR.has(t.e) || (muros && t.lt)) continue;
            const p = t.p,
              m = t.c ? p.length : p.length - 2;
            for (let j = 0; j < m; j += 2) {
              const s = [p[j], p[j + 1], p[(j + 2) % p.length], p[(j + 3) % p.length]];
              if (plDistPS(x, y, ...s) <= r) out.push(s);
            }
          }
  }
  const D = dsD();
  if (D)
    dsCercanos(x, y, r).forEach(el => {
      if (!dsVis(el) || (fuera && fuera.has(el.id))) return;
      dsLineas(el).forEach(p => {
        for (let j = 0; j + 3 < p.length; j += 2) {
          const s = [p[j], p[j + 1], p[j + 2], p[j + 3]];
          if (plDistPS(x, y, ...s) <= r) out.push(s);
        }
      });
    });
  return out.slice(0, 800);
}
// Punto de una línea visible más cercano a (x, y), a menos de r (con muros, para encajar símbolos en el muro)
function plSegCercano(x, y, r, muros) {
  let mejor = null;
  for (const [ax, ay, bx, by] of plSegmentos(x, y, r, muros)) {
    const dx = bx - ax,
      dy = by - ay,
      l2 = dx * dx + dy * dy;
    if (!l2) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)),
      p = [ax + t * dx, ay + t * dy],
      d = Math.hypot(p[0] - x, p[1] - y);
    if (!mejor || d < mejor.d) mejor = { p, d, a: [ax, ay], b: [bx, by] };
  }
  return mejor;
}
// Intersección de dos tramos, o null
function plCruce(s, t) {
  const [x1, y1, x2, y2] = s,
    [x3, y3, x4, y4] = t,
    d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(d) < 1e-12) return null;
  const a = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d,
    b = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / d;
  return a >= -1e-9 && a <= 1 + 1e-9 && b >= -1e-9 && b <= 1 + 1e-9 ? [x1 + a * (x2 - x1), y1 + a * (y2 - y1)] : null;
}
// Punto de enganche más cercano al cursor, o null: [x, y, tipo]
function plEnganche(x, y) {
  if (!PL_IDX || !$("plSnap").checked || PLH.libre) return null;
  const I = PL_IDX,
    R = DSU.ref,
    r = (DSU.sens * plDpr()) / PLV.s,
    n = Math.ceil(r / I.tam);
  if (n > 40) return null;
  const ci = Math.floor((x - I.x0) / I.tam),
    cj = Math.floor((y - I.y0) / I.tam),
    oc = new Set(EPL.ocultas),
    sn = PL_MOD.snap,
    vale = k => R[PL_REF[k]] !== false;
  // Tubería: la punta se conecta al artefacto cercano (en su borde); la salida del tablero va primero
  if (!PLH.ali && (dsEsTub(PLH.h) || (PLH.agarre && PLH.agarre.t === "v"))) {
    const s = dsSalidaEn(x, y, r * 1.6);
    // (sobre el cuerpo del tablero manda el menú de sus salidas)
    if (s && !dsTableroEn(x, y, 0)) return [s.o.p[0], s.o.p[1], 8, { cir: s.o.n, tab: s.tb.id, nom: s.tb.nom || "" }];
  }
  if (vale(9)) {
    const c = dsEngancheCon(x, y, r);
    if (c) {
      // Sobre el cuerpo del tablero: el menú de sus salidas; fuera de él, la salida más cercana
      if (c[2] === 10 && dsTableroEn(x, y, 0)) return c;
      const sal = dsPuntosEnganche(dsCercanos(x, y, r))
        .filter(q => q[2] === 8 && Math.hypot(q[0] - x, q[1] - y) < r)
        .sort((p, q) => Math.hypot(p[0] - x, p[1] - y) - Math.hypot(q[0] - x, q[1] - y))[0];
      return sal || c;
    }
  }
  let mejor = null,
    md = r;
  const fuera = plMoviendo(),
    del = dsD() ? dsCercanos(x, y, r).filter(el => !(fuera && fuera.has(el.id))) : [];
  for (const q of dsPuntosEnganche(del)) {
    const dd = Math.hypot(q[0] - x, q[1] - y);
    if (dd < md && vale(q[2])) {
      md = dd;
      mejor = q;
    }
  }
  for (let a = ci - n; a <= ci + n; a++)
    for (let b = cj - n; b <= cj + n; b++) {
      const l = I.pts.get(a + "," + b);
      if (l)
        for (const i of l) {
          const dd = Math.hypot(sn[i] - x, sn[i + 1] - y);
          // Un extremo gana a un punto medio que esté casi a la misma distancia
          if (dd < md - (sn[i + 2] === 1 ? -r * 0.15 : 0) && vale(sn[i + 2])) {
            if (oc.has(PL_MOD.snapC[i / 3]) || PL_BORR.has(PL_MOD.snapE[i / 3])) continue;
            md = dd;
            mejor = [sn[i], sn[i + 1], sn[i + 2]];
          }
        }
    }
  if (mejor || !(R.int || R.per || R.cer)) return mejor;
  const segs = plSegmentos(x, y, r);
  // Intersección de dos líneas
  if (R.int !== false && segs.length > 1) {
    const L = Math.min(segs.length, 160);
    for (let i = 0; i < L; i++)
      for (let j = i + 1; j < L; j++) {
        const c = plCruce(segs[i], segs[j]);
        if (!c) continue;
        const dd = Math.hypot(c[0] - x, c[1] - y);
        if (dd < md) {
          md = dd;
          mejor = [c[0], c[1], 7];
        }
      }
    if (mejor) return mejor;
  }
  // Perpendicular desde el punto anterior
  const u = PLH.pts[PLH.pts.length - 1];
  if (R.per !== false && u)
    for (const [ax, ay, bx, by] of segs) {
      const dx = bx - ax,
        dy = by - ay,
        l2 = dx * dx + dy * dy,
        t = l2 ? ((u[0] - ax) * dx + (u[1] - ay) * dy) / l2 : -1;
      if (t < 0 || t > 1) continue;
      const f = [ax + t * dx, ay + t * dy],
        dd = Math.hypot(f[0] - x, f[1] - y);
      if (dd < md) {
        md = dd;
        mejor = [f[0], f[1], 6];
      }
    }
  if (mejor) return mejor;
  // Cercano: el punto de la línea más próximo al cursor
  if (R.cer !== false) {
    const s = plSegCercano(x, y, r);
    if (s) return [s.p[0], s.p[1], 5];
  }
  return null;
}
function plPuntoActual() {
  if (!PLH.cur) return null;
  let p = PLH.eng ? [PLH.eng[0], PLH.eng[1]] : PLH.cur.slice();
  if (!PLH.eng && DSU.forz && !PLH.libre) p = dsAlaRejilla(p);
  const u =
    PLH.pts[PLH.pts.length - 1] ||
    (PLH.arr && PLH.arr.base) ||
    (PLH.agarre && !["m", "o", "giro", "letra"].includes(PLH.agarre.t) ? [PLH.agarre.x, PLH.agarre.y] : null);
  PLH.polar = null;
  if (u && $("plOrto").checked && !PLH.eng) {
    if (Math.abs(p[0] - u[0]) > Math.abs(p[1] - u[1])) p = [p[0], u[1]];
    else p = [u[0], p[1]];
  } else if (
    u &&
    DSU.polar &&
    !PLH.eng &&
    !PLH.libre &&
    (PLH.h || PLH.arr) &&
    PLH.h !== "rep" &&
    !(PLH.h === "rmur" && PLH.pts.length > 1)
  ) {
    // Rastreo polar: cerca de un múltiplo del ángulo elegido, el cursor se alinea a esa dirección
    const dx = p[0] - u[0],
      dy = p[1] - u[1],
      dist = Math.hypot(dx, dy),
      inc = (DSU.polarInc * Math.PI) / 180,
      a = Math.atan2(dy, dx),
      ak = Math.round(a / inc) * inc;
    // Imán: a menos de 14 píxeles de la dirección, o a menos de 3° de ella
    const da = Math.abs(Math.atan2(Math.sin(a - ak), Math.cos(a - ak)));
    if (dist * PLV.s > 10 * plDpr() && (Math.sin(da) * dist * PLV.s < 14 * plDpr() || da < (3 * Math.PI) / 180)) {
      const l = dist * Math.cos(a - ak);
      p = [u[0] + l * Math.cos(ak), u[1] + l * Math.sin(ak)];
      PLH.polar = { u, ang: ak };
    }
  }
  return p;
}
// Trazo visible más cercano a un punto (a menos de r en unidades del dibujo)
function plObjeto(x, y, r) {
  const I = PL_IDX;
  if (!I) return -1;
  const oc = new Set(EPL.ocultas),
    n = Math.ceil(r / I.tam),
    ci = Math.floor((x - I.x0) / I.tam),
    cj = Math.floor((y - I.y0) / I.tam),
    vistos = new Set();
  let mejor = -1,
    md = r;
  for (let a = ci - n; a <= ci + n; a++)
    for (let b = cj - n; b <= cj + n; b++)
      for (const i of I.trz.get(a + "," + b) || []) {
        if (vistos.has(i)) continue;
        vistos.add(i);
        const t = PL_MOD.trazos[i];
        if (oc.has(t.capa) || PL_BORR.has(t.e)) continue;
        const dd = plDistTrazo(t, x, y);
        if (dd < md) {
          md = dd;
          mejor = i;
        }
      }
  return mejor;
}
/* Textos de la arquitectura: su recuadro en el dibujo (esquinas, con su giro y su alineación; el ancho aproximado
   de Arial, 0.7 de la altura por letra) y el texto que está bajo el punto x, y (con un margen r) */
function plCajaTexto(t) {
  const ls = String(t.s || "").split("\n"),
    h = t.h,
    w = Math.max(...ls.map(l => l.length)) * h * 0.7 * (t.w || 1),
    lh = h * 1.667,
    alto = h + (ls.length - 1) * lh,
    ax = t.ha === "center" ? 0.5 : t.ha === "right" || t.ha === "end" ? 1 : 0,
    // Borde superior del recuadro respecto del punto de inserción (y hacia arriba)
    arriba =
      t.va === "top" || t.va === "hanging"
        ? 0
        : t.va === "bottom"
          ? alto
          : t.va === "middle"
            ? alto / 2
            : t.mt
              ? alto / 2
              : h,
    x0 = -ax * w,
    c = Math.cos(t.rot || 0),
    sn = Math.sin(t.rot || 0);
  return [
    [x0, arriba],
    [x0 + w, arriba],
    [x0 + w, arriba - alto - h * 0.25],
    [x0, arriba - alto - h * 0.25]
  ].map(([u, v]) => [t.x + u * c - v * sn, t.y + u * sn + v * c]);
}
function plTextoEn(x, y, r) {
  let mejor = null;
  for (const t of PL_TX || []) {
    const P = plCajaTexto(t),
      c = Math.cos(-(t.rot || 0)),
      sn = Math.sin(-(t.rot || 0)),
      lc = ([px, py]) => [(px - t.x) * c - (py - t.y) * sn, (px - t.x) * sn + (py - t.y) * c],
      Q = P.map(lc),
      [u, v] = lc([x, y]);
    if (u >= Q[0][0] - r && u <= Q[1][0] + r && v <= Q[0][1] + r && v >= Q[2][1] - r) {
      if (!mejor || t.h < mejor.h) mejor = t;
    }
  }
  return mejor;
}
function plDistTrazo(t, x, y) {
  const p = t.p;
  let md = Infinity;
  const n = t.c ? p.length : p.length - 2;
  for (let j = 0; j < n; j += 2) {
    const ax = p[j],
      ay = p[j + 1],
      bx = p[(j + 2) % p.length],
      by = p[(j + 3) % p.length],
      dx = bx - ax,
      dy = by - ay,
      l2 = dx * dx + dy * dy,
      u = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
    md = Math.min(md, Math.hypot(ax + u * dx - x, ay + u * dy - y));
  }
  return md;
}
const plLargo = t => {
  let l = 0;
  for (let j = 2; j < t.p.length; j += 2) l += Math.hypot(t.p[j] - t.p[j - 2], t.p[j + 1] - t.p[j - 1]);
  if (t.c && t.p.length > 4) l += Math.hypot(t.p[0] - t.p[t.p.length - 2], t.p[1] - t.p[t.p.length - 1]);
  return l;
};
// Área encerrada por un trazo cerrado (fórmula del polígono), en unidades del dibujo al cuadrado
const plArea = t => {
  let a = 0;
  for (let j = 0; j < t.p.length; j += 2) {
    const k = (j + 2) % t.p.length;
    a += t.p[j] * t.p[k + 1] - t.p[k] * t.p[j + 1];
  }
  return Math.abs(a) / 2;
};
