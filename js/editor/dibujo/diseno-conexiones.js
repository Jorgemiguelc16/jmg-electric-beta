/* DISEÑO ELÉCTRICO · ÍNDICE ESPACIAL Y CONEXIONES
   Índice espacial (cuadrícula) para que el cursor responda en proyectos grandes; conexiones de las tuberías con
   los artefactos, circuitos que pasan a lo conectado y conductores automáticos contados por el recorrido.
   Antes era parte de js/diseno.js (hasta la v3.2); se dividió por tema sin cambiar el código. Los archivos del editor comparten variables y se
   cargan en orden desde index.html (ver GUIA-DEL-CODIGO.md). */
/* ---------- Índice espacial del diseño ----------
   Para que el cursor responda al instante en proyectos grandes: el rectángulo de cada elemento se anota en las
   celdas de una cuadrícula que tapa; al mover el cursor (tocar, enganchar, conectar) y al dibujar, solo se revisan
   los elementos de las celdas cercanas o visibles. El índice se rehace cuando el diseño cambia (DS_IDXV). */
let DS_IDX = null,
  DS_IDXV = 0;
const dsIdxSucio = () => DS_IDXV++;
function dsIdx() {
  const D = dsD();
  if (DS_IDX && DS_IDX.D === D && DS_IDX.v === DS_IDXV && DS_IDX.n === D.els.length) return DS_IDX;
  const bb = new Map(),
    pos = new Map();
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  D.els.forEach((el, i) => {
    let b;
    try {
      b = dsBBox(el);
    } catch (e) {
      b = null;
    }
    if (!b || !b.every(Number.isFinite)) return;
    bb.set(el, b);
    pos.set(el, i);
    x0 = Math.min(x0, b[0]);
    y0 = Math.min(y0, b[1]);
    x1 = Math.max(x1, b[2]);
    y1 = Math.max(y1, b[3]);
  });
  // Sin elementos: un índice vacío (con números finitos)
  if (!bb.size) x0 = y0 = x1 = y1 = 0;
  // Celdas de alrededor de 1/150 del diseño (al menos 0.25 m)
  const tam = Math.max((x1 - x0) / 150, (y1 - y0) / 150, 0.25 / (EPL ? EPL.f : 1)) || 1,
    cel = new Map(),
    grandes = [];
  bb.forEach((b, el) => {
    const i0 = Math.floor((b[0] - x0) / tam),
      i1 = Math.floor((b[2] - x0) / tam),
      j0 = Math.floor((b[1] - y0) / tam),
      j1 = Math.floor((b[3] - y0) / tam);
    // Los elementos que tapan muchas celdas (una leyenda, una tubería muy larga) van aparte y se revisan siempre
    if ((i1 - i0 + 1) * (j1 - j0 + 1) > 400) return grandes.push(el);
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const k = i + "," + j;
        (cel.get(k) || cel.set(k, []).get(k)).push(el);
      }
  });
  return (DS_IDX = { D, v: DS_IDXV, n: D.els.length, bb, pos, cel, grandes, tam, x0, y0 });
}
// Elementos cuyo rectángulo toca el rectángulo [xa, ya, xb, yb] (sin repetir)
function dsEnZona(xa, ya, xb, yb) {
  if (!dsD() || ![xa, ya, xb, yb].every(Number.isFinite)) return [];
  const I = dsIdx();
  if (!I.bb.size) return [];
  const out = new Set(),
    i0 = Math.floor((xa - I.x0) / I.tam),
    i1 = Math.floor((xb - I.x0) / I.tam),
    j0 = Math.floor((ya - I.y0) / I.tam),
    j1 = Math.floor((yb - I.y0) / I.tam),
    toca = el => {
      const b = I.bb.get(el);
      return b && b[0] <= xb && b[2] >= xa && b[1] <= yb && b[3] >= ya;
    };
  if ((i1 - i0 + 1) * (j1 - j0 + 1) > 40000) return I.D.els.filter(toca);
  for (let i = i0; i <= i1; i++)
    for (let j = j0; j <= j1; j++) for (const el of I.cel.get(i + "," + j) || []) if (toca(el)) out.add(el);
  I.grandes.forEach(el => toca(el) && out.add(el));
  return [...out];
}
const dsCercanos = (x, y, r) => dsEnZona(x - r, y - r, x + r, y + r);
function dsHit(x, y, r) {
  const D = dsD();
  if (!D) return null;
  // Solo los cercanos, en el orden del dibujo; se recorre desde el final: los símbolos y textos van al final para
  // revisarse primero
  const I = dsIdx(),
    cand = dsCercanos(x, y, r).sort((a, b) => I.pos.get(a) - I.pos.get(b)),
    orden = [
      ...cand.filter(el => el.t !== "sim" && el.t !== "txt"),
      ...cand.filter(el => el.t === "sim" || el.t === "txt")
    ];
  for (let i = orden.length - 1; i >= 0; i--) {
    const el = orden[i];
    if (!dsEditable(el)) continue;
    if (el.t === "sim") {
      const u = dsUk(el.k),
        rr = ((el.r || 0) * Math.PI) / 180,
        wx = (x - el.x) / u,
        wy = (y - el.y) / u,
        a = wx * Math.cos(rr) + wy * Math.sin(rr),
        b = wx * Math.sin(rr) - wy * Math.cos(rr),
        bb = dsBBs(el.k),
        t = r / u;
      if (a >= bb[0] - t && a <= bb[2] + t && b >= bb[1] - t && b <= bb[3] + t) return el.id;
    } else if (el.t === "txt" || dsEsTabla(el)) {
      const b = dsBBox(el);
      if (x >= b[0] - r && x <= b[2] + r && y >= b[1] - r && y <= b[3] + r) return el.id;
    } else {
      if (dsLineas(el).some(p => dsDistSeg(p, x, y) <= r)) return el.id;
      // El texto de la cota o de la directriz también la toca
      if (el.t === "cot" || el.t === "dir") {
        const b = dsBBox(el);
        if (el.t === "dir" && x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]) return el.id;
      }
    }
  }
  return null;
}
// Puntos de enganche del diseño (o de los elementos dados): inserciones (4), extremos y vértices (1), puntos
// medios (2) y centros (3)
function dsPuntosEnganche(lista) {
  const D = dsD(),
    out = [];
  if (!D) return out;
  for (const el of lista || D.els) {
    if (!dsVis(el)) continue;
    if (dsEsTabla(el)) out.push([el.x, el.y, 4]);
    else if (el.t === "sim" || el.t === "txt") {
      out.push([el.x, el.y, 4]);
      // Salidas de circuito del tablero (tipo 8), con su circuito
      if (el.k === "tab")
        dsSalidasTab(el).forEach(o => out.push([o.p[0], o.p[1], 8, { cir: o.n, tab: el.id, nom: el.nom || "" }]));
    } else if (el.t === "cir") out.push([el.x, el.y, 3]);
    else if (el.t === "cot") out.push([...el.a, 1], [...el.b, 1]);
    else if (el.t === "dir") out.push([el.pts[0], el.pts[1], 1], [el.pts[2], el.pts[3], 1]);
    else {
      for (let i = 0; i < el.pts.length; i += 2) out.push([el.pts[i], el.pts[i + 1], 1]);
      dsTramos(el).forEach(t => out.push([...t.m, 2]));
    }
  }
  return out;
}

/* ---------- Conexiones: tuberías que llegan a los artefactos ----------
   Cada artefacto (luminaria, tomacorriente, interruptor, caja…) recibe tuberías: la punta de la tubería se atrae a
   él cuando queda cerca (imán) y termina en su borde, hacia el tramo que llega. La tubería guarda el artefacto de
   su inicio (c0) y de su final (c1): si el artefacto se mueve o gira, la tubería lo sigue; el circuito de la
   tubería pasa al artefacto. El tablero se conecta por sus salidas C-1, C-2… */
const DS_CON = {};
// Forma de llegada de cada símbolo, en sus unidades: su círculo principal o, si no tiene, su rectángulo
function dsFormaCon(k) {
  if (DS_CON[k]) return DS_CON[k];
  const b = dsBBs(k),
    w = b[2] - b[0],
    h = b[3] - b[1];
  let c = null;
  dsPrims(k).forEach(p => {
    if (p.t === "c" && (!c || p.a[2] > c.a[2])) c = p;
  });
  return (DS_CON[k] =
    c && c.a[2] >= 0.2 * Math.min(w, h)
      ? { c: [c.a[0], c.a[1]], r: c.a[2] }
      : { c: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], w: w / 2, h: h / 2 });
}
// Del dibujo a las unidades del símbolo (lo inverso de dsAMundo)
function dsALocal(el, x, y) {
  const u = dsUk(el.k),
    r = ((el.r || 0) * Math.PI) / 180,
    c = Math.cos(r),
    s = Math.sin(r),
    wx = (x - el.x) / u,
    wy = (y - el.y) / u;
  return [wx * c + wy * s, wx * s - wy * c];
}
const dsCentroCon = el => {
  const f = dsFormaCon(el.k);
  return dsAMundo(el, f.c[0], f.c[1]);
};
/* Hasta dónde llega el dibujo del símbolo k desde el punto c en la dirección (dx, dy), en sus unidades: el punto más
   lejano donde esa recta toca una de sus líneas, círculos, elipses, rectángulos o triángulos (o la «S» del
   interruptor; no las letras del tipo, que se pueden mover). Así la tubería llega justo al dibujo, sin dejar un
   espacio. null si la recta no toca nada. */
function dsAlcanceSim(k, c, dx, dy) {
  let t = -1;
  const [ox, oy] = c,
    seg = (ax, ay, bx, by) => {
      const ex = bx - ax,
        ey = by - ay,
        den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-12) return;
      const s = ((ax - ox) * ey - (ay - oy) * ex) / den,
        u = ((ax - ox) * dy - (ay - oy) * dx) / den;
      if (s >= 0 && u >= -1e-9 && u <= 1 + 1e-9 && s > t) t = s;
    },
    // Elipse (o círculo) de centro (ex, ey) y semiejes rx, ry
    eli = (ex, ey, rx, ry) => {
      const px = (ox - ex) / rx,
        py = (oy - ey) / ry,
        vx = dx / rx,
        vy = dy / ry,
        A = vx * vx + vy * vy,
        B = 2 * (px * vx + py * vy),
        C = px * px + py * py - 1,
        D = B * B - 4 * A * C;
      if (D < 0 || !A) return;
      const s = (-B + Math.sqrt(D)) / (2 * A);
      if (s >= 0 && s > t) t = s;
    };
  dsPrims(k).forEach(p => {
    const a = p.a;
    if (p.t === "l") seg(a[0], a[1], a[2], a[3]);
    else if (p.t === "c") eli(a[0], a[1], a[2], a[2]);
    else if (p.t === "e") eli(a[0], a[1], a[2], a[3]);
    else if (p.t === "r" || p.t === "t") {
      if (p.t === "t" && dsEsLetra(k, p)) return;
      let [x0, y0, w, h] = a;
      if (p.t === "t") {
        w = a[2] * 0.6 * p.tx.length;
        h = a[2] * 0.8;
        x0 = p.an === "middle" ? a[0] - w / 2 : a[0];
        y0 = a[1] - h;
      }
      seg(x0, y0, x0 + w, y0);
      seg(x0 + w, y0, x0 + w, y0 + h);
      seg(x0 + w, y0 + h, x0, y0 + h);
      seg(x0, y0 + h, x0, y0);
    } else if (p.t === "p")
      for (let i = 0; i + 1 < a.length; i += 2) {
        const j = i + 2 < a.length - 1 ? i + 2 : 0;
        seg(a[i], a[i + 1], a[j], a[j + 1]);
      }
  });
  return t >= 0 ? t : null;
}
// Punto del borde del artefacto en la dirección de (x, y): allí termina la tubería, tocando el dibujo del símbolo
function dsBorde(el, x, y) {
  const f = dsFormaCon(el.k),
    [a, b] = dsALocal(el, x, y);
  let dx = a - f.c[0],
    dy = b - f.c[1];
  const d = Math.hypot(dx, dy);
  if (d < 1e-9) return dsCentroCon(el);
  dx /= d;
  dy /= d;
  const t = dsAlcanceSim(el.k, f.c, dx, dy);
  if (t !== null) return dsAMundo(el, f.c[0] + dx * t, f.c[1] + dy * t);
  // Sin dibujo en esa dirección (un símbolo que no rodea su centro): el punto del dibujo más cercano a la tubería
  const q = dsCercaSim(el.k, a, b);
  return q ? dsAMundo(el, q[0], q[1]) : dsCentroCon(el);
}
// Punto del dibujo del símbolo k más cercano a (x, y), en sus unidades (sin las letras del tipo)
function dsCercaSim(k, x, y) {
  let m = Infinity,
    r = null;
  const prueba = (px, py) => {
      const d = Math.hypot(px - x, py - y);
      if (d < m) {
        m = d;
        r = [px, py];
      }
    },
    seg = (ax, ay, bx, by) => {
      const ex = bx - ax,
        ey = by - ay,
        L = ex * ex + ey * ey || 1,
        s = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / L));
      prueba(ax + s * ex, ay + s * ey);
    },
    caja = (x0, y0, w, h) => {
      seg(x0, y0, x0 + w, y0);
      seg(x0 + w, y0, x0 + w, y0 + h);
      seg(x0 + w, y0 + h, x0, y0 + h);
      seg(x0, y0 + h, x0, y0);
    };
  dsPrims(k).forEach(p => {
    const a = p.a;
    if (p.t === "l") seg(a[0], a[1], a[2], a[3]);
    else if (p.t === "c") {
      const d = Math.hypot(x - a[0], y - a[1]) || 1;
      prueba(a[0] + ((x - a[0]) / d) * a[2], a[1] + ((y - a[1]) / d) * a[2]);
    } else if (p.t === "e")
      for (let i = 0; i < 72; i++) {
        const q = (i * Math.PI) / 36;
        prueba(a[0] + a[2] * Math.cos(q), a[1] + a[3] * Math.sin(q));
      }
    else if (p.t === "r") caja(a[0], a[1], a[2], a[3]);
    else if (p.t === "t" && !dsEsLetra(k, p)) {
      const w = a[2] * 0.6 * p.tx.length,
        h = a[2] * 0.8;
      caja(p.an === "middle" ? a[0] - w / 2 : a[0], a[1] - h, w, h);
    } else if (p.t === "p")
      for (let i = 0; i + 1 < a.length; i += 2) {
        const j = i + 2 < a.length - 1 ? i + 2 : 0;
        seg(a[i], a[i + 1], a[j], a[j + 1]);
      }
  });
  return r;
}
// Radio en que el artefacto atrae la punta de la tubería (en el dibujo)
const dsRadioCon = el => {
  const f = dsFormaCon(el.k);
  return (f.r || Math.max(f.w, f.h)) * dsUk(el.k);
};
const dsConecta = el => !!(el && el.t === "sim" && el.k !== "tab" && DS_CAT[el.k] && dsVis(el));
// Tablero bajo el punto (dentro de su rectángulo, con r de tolerancia)
function dsTableroEn(x, y, r) {
  return (
    dsCercanos(x, y, r).find(el => {
      if (el.t !== "sim" || el.k !== "tab" || !dsVis(el)) return false;
      const [a, b] = dsALocal(el, x, y),
        bb = dsBBs("tab"),
        t = r / dsUk("tab");
      return a >= bb[0] - t && a <= bb[2] + t && b >= bb[1] - t && b <= bb[3] + t;
    }) || null
  );
}
// Salida de tablero más cercana a (x, y), a menos de r: { tb, o } o null
function dsSalidaEn(x, y, r) {
  let mejor = null,
    md = r;
  dsCercanos(x, y, r + dsMm(20)).forEach(tb => {
    if (tb.k !== "tab" || !dsVis(tb)) return;
    dsSalidasTab(tb).forEach(o => {
      const d = Math.hypot(o.p[0] - x, o.p[1] - y);
      if (d < md) {
        md = d;
        mejor = { tb, o };
      }
    });
  });
  return mejor;
}
// Empieza una tubería desde una salida del tablero o desde un artefacto, por el techo, la pared o el piso
function dsSacarTub(desde, modo) {
  DS_SEL.clear();
  plHerr(modo === "piso" ? "tubP" : "tubT");
  PLH.modoT = modo;
  if (desde.o)
    dsPuntoTub(desde.o.p, [
      desde.o.p[0],
      desde.o.p[1],
      8,
      { cir: desde.o.n, tab: desde.tb.id, nom: desde.tb.nom || "" }
    ]);
  else {
    const c = dsCentroCon(desde.el);
    dsPuntoTub(c, [c[0], c[1], 9, { con: desde.el.id, nom: DS_CAT[desde.el.k].n }]);
  }
  toast(
    `Tubería por ${modo === "piso" ? "el piso" : modo === "pared" ? "la pared" : "el techo"}: haga clic en cada punto; clic derecho o Intro para terminar`
  );
}
// Invierte el sentido de una tubería (para que empiece en el tablero)
function dsInvertirTub(el) {
  const q = [];
  for (let i = el.pts.length - 2; i >= 0; i -= 2) q.push(el.pts[i], el.pts[i + 1]);
  el.pts = q;
  if (el.b)
    el.b = el.b
      .slice(0, el.pts.length / 2 - 1)
      .reverse()
      .map(k => -k);
  const c0 = el.c0;
  if (el.c1) el.c0 = el.c1;
  else delete el.c0;
  if (c0) el.c1 = c0;
  else delete el.c1;
}
// Artefacto que atrae un punto (x, y), con r de tolerancia
function dsArtefactoEn(x, y, r) {
  let mejor = null,
    md = Infinity;
  dsCercanos(x, y, r).forEach(el => {
    if (!dsConecta(el)) return;
    const c = dsCentroCon(el),
      dd = Math.hypot(c[0] - x, c[1] - y);
    if (dd <= dsRadioCon(el) + r && dd < md) {
      md = dd;
      mejor = el;
    }
  });
  return mejor;
}
// Punto anterior a la punta que se está colocando: al dibujar una tubería o al arrastrar la punta de una
function dsContextoCon() {
  if (dsEsTub(PLH.h)) return { ref: PLH.pts[PLH.pts.length - 1] || null };
  const ag = PLH.agarre,
    el = ag && ag.t === "v" && dsD() ? dsD().els.find(e => e.id === ag.id) : null;
  if (!el || el.t !== "tub") return null;
  const n = el.pts.length / 2;
  if (ag.i === 0) return { ref: [el.pts[2], el.pts[3]] };
  if (ag.i === n - 1) return { ref: [el.pts[2 * n - 4], el.pts[2 * n - 3]] };
  return null;
}
// Enganche de conexión (tipo 9): el borde del artefacto cercano, hacia el punto anterior
function dsEngancheCon(x, y, r) {
  const cx = dsContextoCon();
  if (!cx) return null;
  const el = dsArtefactoEn(x, y, r);
  if (!el) {
    // Sobre el tablero (al dibujar una tubería): un clic muestra sus salidas para elegir una
    const tb = dsEsTub(PLH.h) && dsTableroEn(x, y, r);
    return tb ? [tb.x, tb.y, 10, { tabla: tb.id, nom: tb.nom || "el tablero" }] : null;
  }
  const p = cx.ref ? dsBorde(el, cx.ref[0], cx.ref[1]) : dsCentroCon(el);
  return [p[0], p[1], 9, { con: el.id, nom: DS_CAT[el.k].n }];
}
// El circuito (y su tablero) de la tubería pasa a los artefactos que aún no tienen
function dsHeredar(t) {
  if (!t.cir) return;
  ["c0", "c1"].forEach(c => {
    const s = t[c] && dsD().els.find(e => e.id === t[c]);
    if (s && s.k !== "tab" && !s.cir) {
      s.cir = t.cir;
      if (t.tab) s.tab = t.tab;
    }
  });
}
// Las puntas conectadas siguen a su artefacto (al moverlo, girarlo o editarlo)
function dsReconectar() {
  const D = dsD();
  if (!D) return;
  const por = new Map(D.els.filter(e => e.t === "sim").map(e => [e.id, e]));
  D.els.forEach(t => {
    if (t.t !== "tub" || !(t.c0 || t.c1)) return;
    const n = t.pts.length / 2;
    for (let vuelta = 0; vuelta < (n === 2 ? 2 : 1); vuelta++)
      ["c0", "c1"].forEach(c => {
        if (!t[c]) return;
        const s = por.get(t[c]);
        if (!s) return delete t[c];
        // Una tubería que se arrastra sola (sin su artefacto) se desconecta al soltarla
        if (PLH.arr && DS_SEL.has(t.id) && !DS_SEL.has(s.id)) return;
        const i = c === "c0" ? 0 : n - 1,
          j = c === "c0" ? 1 : n - 2;
        let p;
        if (s.k === "tab" && t.ali) p = dsBorde(s, t.pts[2 * j], t.pts[2 * j + 1]);
        else if (s.k === "tab") {
          // En el tablero: la salida de su circuito (si el tablero ya no la tiene, se suelta)
          const o = dsSalidasTab(s).find(q => q.n === t.cir);
          if (!o) return delete t[c];
          p = o.p;
        } else p = dsBorde(s, t.pts[2 * j], t.pts[2 * j + 1]);
        t.pts[2 * i] = p[0];
        t.pts[2 * i + 1] = p[1];
      });
  });
}
// El circuito se propaga por lo conectado: de la tubería a sus artefactos y de ellos a las tuberías sin circuito
function dsPropagarCircuitos() {
  const D = dsD();
  if (!D) return;
  const por = new Map(D.els.map(e => [e.id, e])),
    tubs = D.els.filter(e => e.t === "tub" && !e.ali && (e.c0 || e.c1));
  // «Lleva también» no repite el circuito propio (queda así si se cambia el circuito de la tubería)
  tubs.forEach(t => {
    if (t.cx && t.cx.includes(t.cir)) {
      t.cx = t.cx.filter(c => c !== t.cir);
      if (!t.cx.length) delete t.cx;
    }
  });
  for (let vuelta = 0, cambio = true; cambio && vuelta < 50; vuelta++) {
    cambio = false;
    tubs.forEach(t => {
      // Una caja o canalización de alimentador (elegido así) no toma ni pasa circuitos
      const ss = [t.c0, t.c1].map(id => por.get(id)).filter(s => s && s.k !== "tab" && s.ali !== true);
      if (t.cir)
        ss.forEach(s => {
          if (!s.cir) {
            s.cir = t.cir;
            if (t.tab) s.tab = t.tab;
            cambio = true;
          }
        });
      else {
        const s = ss.find(x => x.cir);
        if (s) {
          t.cir = s.cir;
          if (s.tab) t.tab = s.tab;
          cambio = true;
        }
      }
    });
  }
  /* El tablero del circuito: una tubería o un artefacto con su circuito escrito a mano (sin tablero) lo toma de lo
     conectado con el mismo circuito, o del tablero de donde sale. Sin tablero, el cálculo no lo encuentra y la salida
     queda «sin recorrido de tubería» aunque se vea conectada. */
  for (let vuelta = 0, cambio = true; cambio && vuelta < 50; vuelta++) {
    cambio = false;
    tubs.forEach(t => {
      if (!t.cir) return;
      const ext = [t.c0, t.c1].map(id => por.get(id)).filter(Boolean);
      if (!t.tab) {
        const tb = ext.find(s => s.k === "tab"),
          s = ext.find(x => x.k !== "tab" && x.cir === t.cir && x.tab);
        if (tb || s) {
          t.tab = tb ? tb.id : s.tab;
          cambio = true;
        }
      }
      if (t.tab)
        ext.forEach(s => {
          if (s.k !== "tab" && s.cir === t.cir && !s.tab) {
            s.tab = t.tab;
            cambio = true;
          }
        });
    });
  }
}
