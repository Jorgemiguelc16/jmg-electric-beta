/* DISEÑO ELÉCTRICO · CONDUCTORES DE CADA TUBERÍA
   Fases, retornos, neutro y tierra contados por el recorrido del circuito (criterio de la plataforma). */
/* Conductores de cada tubería por el recorrido de su circuito (criterio de la plataforma): desde el tablero, la fase
   llega a cada interruptor y a las salidas que no se encienden con uno; cada tecla (letra) devuelve un retorno por el
   camino de las tuberías hasta sus luminarias; entre dos interruptores de tres vías van los dos viajeros; el neutro (o
   la segunda fase en 220 V) y la tierra llegan a cada salida con carga. Devuelve, por tubería, los de cada circuito:
   { f: fase, v: neutro o segunda fase, r: retornos y viajeros, t: tierra }. Los circuitos trifásicos, los que no salen
   de su tablero y las tuberías junto a un interruptor sin letra se quedan con el conteo simple (dsCondTub). */
function dsRedCond(D, tri) {
  const por = new Map(D.els.map(e => [e.id, e])),
    tol = 0.01 / (EPL && EPL.f > 0 ? EPL.f : 1),
    tres = typeof DP_3V !== "undefined" ? DP_3V : new Set(),
    grupos = new Map(),
    out = new Map();
  D.els.forEach(t => {
    if (t.t !== "tub" || t.ali || !t.cir || !t.tab || !Array.isArray(t.pts) || t.pts.length < 4) return;
    new Set([t.cir, ...(t.cx || [])]).forEach(c => {
      const k = t.tab + "|" + c;
      (grupos.get(k) || grupos.set(k, []).get(k)).push(t);
    });
  });
  grupos.forEach((lista, k) => {
    const i0 = k.indexOf("|"),
      tab = k.slice(0, i0),
      cir = k.slice(i0 + 1),
      tb = por.get(tab);
    if (!tb || tb.k !== "tab" || tri.has(k)) return;
    // Nodos: los artefactos («D:id») y los vértices de las tuberías; la punta suelta sobre otra tubería, unida a ella
    const alias = new Map(),
      nodo = (t, i) => {
        const n = t.pts.length / 2;
        let id =
          i === 0 && t.c0 && por.get(t.c0)
            ? "D:" + t.c0
            : i === n - 1 && t.c1 && por.get(t.c1)
              ? "D:" + t.c1
              : `V:${t.id}:${i}`;
        for (let g = 0; alias.has(id) && g < 50; g++) id = alias.get(id);
        return id;
      };
    lista.forEach(t => {
      const n = t.pts.length / 2;
      [
        [0, t.c0],
        [n - 1, t.c1]
      ].forEach(([i, c]) => {
        if (c && por.get(c)) return;
        const x = t.pts[2 * i],
          y = t.pts[2 * i + 1],
          yo = `V:${t.id}:${i}`;
        for (const o of lista) {
          if (o === t) continue;
          for (let j = 0; j < o.pts.length; j += 2)
            if (Math.abs(o.pts[j] - x) < tol && Math.abs(o.pts[j + 1] - y) < tol) {
              const a = nodo(o, j / 2);
              if (a !== yo) alias.set(yo, a);
              return;
            }
        }
      });
    });
    const ady = new Map(),
      une = (a, b, t) => {
        if (a === b) return;
        (ady.get(a) || ady.set(a, []).get(a)).push([b, t]);
        (ady.get(b) || ady.set(b, []).get(b)).push([a, t]);
      };
    lista.forEach(t => {
      for (let i = 0; i + 1 < t.pts.length / 2; i++) une(nodo(t, i), nodo(t, i + 1), t);
    });
    // Árbol desde el tablero (por número de tramos)
    const raiz = "D:" + tab;
    if (!ady.has(raiz)) return;
    const par = new Map([[raiz, null]]),
      prof = new Map([[raiz, 0]]),
      cola = [raiz];
    for (let q = 0; q < cola.length; q++) {
      const u = cola[q];
      ady.get(u).forEach(([w, t]) => {
        if (par.has(w)) return;
        par.set(w, { p: u, t });
        prof.set(w, prof.get(u) + 1);
        cola.push(w);
      });
    }
    // Artefactos del circuito unidos al tablero: interruptores por letra, luminarias encendidas por ellos y cargas
    const N = s => "D:" + s.id,
      sims = D.els.filter(s => s.t === "sim" && s.tab === tab && s.cir === cir && par.has(N(s))),
      ints = sims.filter(dsEsInt),
      sinLetra = ints.filter(s => !s.enc),
      porL = new Map(),
      lumL = new Map(),
      fase = new Set(),
      carga = [],
      steiner = [];
    ints.forEach(s => dsLetras(s).forEach(l => (porL.get(l) || porL.set(l, []).get(l)).push(s)));
    sims.forEach(s => {
      const cl = plArt(s.k)[0];
      if (!cl || dsEsInt(s)) return;
      carga.push(N(s));
      const l = cl === "al" && s.enc;
      if (l && porL.has(l)) (lumL.get(l) || lumL.set(l, []).get(l)).push(N(s));
      else fase.add(N(s));
    });
    sinLetra.forEach(s => fase.add(N(s)));
    porL.forEach((sw, l) => {
      const lu = lumL.get(l) || [];
      if (sw.length >= 2 && sw.every(s => tres.has(s.k))) {
        // Tres vías: la fase al más cercano al tablero, los viajeros entre ellos y el retorno desde el último
        const o = [...sw].sort((a, b) => prof.get(N(a)) - prof.get(N(b)));
        fase.add(N(o[0]));
        steiner.push([o.map(N), 2]);
        steiner.push([[N(o[o.length - 1]), ...lu], 1]);
      } else
        sw.forEach(s => {
          fase.add(N(s));
          steiner.push([[N(s), ...lu], 1]);
        });
    });
    // Cuántos de un conjunto quedan aguas abajo de cada tramo (el tramo se nombra por su nodo hijo)
    const contar = L => {
      const c = new Map();
      new Set(L).forEach(x => {
        for (let y = x, g = 0; y !== raiz && par.get(y) && g < 1e5; y = par.get(y).p, g++)
          c.set(y, (c.get(y) || 0) + 1);
      });
      return c;
    };
    const cF = contar(fase),
      cV = contar(carga),
      R = new Map();
    // Un tramo une a un grupo (interruptor y sus luminarias) si deja a unos de un lado y a otros del otro
    steiner.forEach(([L, m]) => {
      const S = new Set(L);
      if (S.size < 2) return;
      contar(S).forEach((n, y) => n < S.size && R.set(y, (R.get(y) || 0) + m));
    });
    const res = new Map();
    par.forEach((e, y) => {
      if (!e) return;
      const o = res.get(e.t) || res.set(e.t, { f: 0, v: 0, r: 0, t: 0 }).get(e.t);
      if (cF.get(y)) o.f = 1;
      if (cV.get(y)) o.v = o.t = 1;
      o.r = Math.max(o.r, R.get(y) || 0);
    });
    const junto = new Set(sinLetra.map(s => s.id));
    res.forEach((o, t) => {
      if (junto.has(t.c0) || junto.has(t.c1) || !(o.f + o.v + o.r)) return;
      (out.get(t.id) || out.set(t.id, new Map()).get(t.id)).set(cir, o);
    });
  });
  return out;
}
/* Conductores de una tubería: los del recorrido de cada circuito (dsRedCond) o, si no se pudo seguir, el conteo
   simple (fase y neutro o dos fases, tres fases en un trifásico; la del interruptor, la fase y un retorno por tecla o
   los de su tipo, sin tierra: DC_RET, criterio). Devuelve el total { f, n, r, t } y los conductores activos de cada
   circuito (act: [{ cir, k }], para la sección). */
function dsCondTub(t, red, tri, n380, por) {
  const cirs = [...new Set([t.cir, ...(t.cx || [])])],
    rc = red.get(t.id),
    sw = [t.c0, t.c1].map(id => por.get(id)).filter(s => s && dsEsInt(s)),
    c = { f: 0, n: 0, r: 0, t: false },
    act = [];
  if (sw.length && !(rc && cirs.some(x => rc.has(x)))) {
    const k = Math.max(
      ...sw.map(s => Math.max((typeof DC_RET !== "undefined" && DC_RET[s.k]) || 2, 1 + dsLetras(s).length))
    );
    c.f = 1;
    c.r = Math.min(12, k - 1);
    act.push({ cir: t.cir, k });
    return { c, act };
  }
  cirs.forEach(cir => {
    const o = rc && rc.get(cir);
    if (o) {
      c.f += o.f + (n380 ? 0 : o.v);
      c.n += n380 ? o.v : 0;
      c.r += o.r;
      if (o.t) c.t = true;
      act.push({ cir, k: o.f + o.v + o.r });
      return;
    }
    const f3 = tri.has((t.tab || "") + "|" + cir),
      f = f3 ? 3 : n380 ? 1 : 2,
      n = !f3 && n380 ? 1 : 0;
    c.f += f;
    c.n += n;
    c.t = true;
    act.push({ cir, k: f + n });
  });
  c.f = Math.min(12, c.f);
  c.n = Math.min(6, c.n);
  c.r = Math.min(12, c.r);
  return { c, act };
}
// Circuitos trifásicos del diseño («tablero|circuito»): los que tienen alguna salida trifásica (como en el cálculo)
function dsCirTri(D) {
  const tri = new Set();
  D.els.forEach(s => {
    if (s.t !== "sim" || !s.cir) return;
    const cl = plArt(s.k)[0],
      f3 = cl === "esp" ? (s.fs || (PL_ESP[s.k] || [])[1]) === 3 : PL_TRI.has(s.k) || s.fs === 3;
    if (f3) tri.add((s.tab || "") + "|" + s.cir);
  });
  return tri;
}
/* Conductores por defecto de cada tubería de circuito (marcas de la norma), según el sistema del proyecto y el
   recorrido del circuito (dsRedCond): la fase, el neutro (con 380/220 V; en monofásico 220 V los dos conductores son
   fases), los retornos (R) de los interruptores y la tierra (T). Solo en las tuberías sin conductores o con los
   automáticos (condA): si el proyectista los cambia, se respetan. Las secciones y el diámetro los escribe el cálculo
   («Datos para el cálculo»). */
function dsCondAuto() {
  const D = dsD();
  if (!D) return;
  const sk = (typeof MODE !== "undefined" && MODE === "multi" ? PROY.sistG : PROY.sist) || "mono220",
    por = new Map(D.els.map(e => [e.id, e])),
    tri = dsCirTri(D),
    red = dsRedCond(D, tri);
  D.els.forEach(t => {
    if (t.t !== "tub" || t.ali || !t.cir || (t.cond && !t.condA)) return;
    const { c } = dsCondTub(t, red, tri, sk === "tri380", por);
    if (!c.r) delete c.r;
    t.cond = c;
    t.condA = true;
  });
}
// Tuberías que se mueven o giran sin su artefacto: dejan de estar conectadas a él
function dsDesligar(sel) {
  const ids = new Set(sel.map(el => el.id));
  sel.forEach(t => {
    if (t.t !== "tub") return;
    ["c0", "c1"].forEach(c => {
      if (t[c] && !ids.has(t[c])) delete t[c];
    });
  });
}
// Al soltar la punta de una tubería: queda conectada al artefacto donde cayó, o suelta
function dsAgarreSoltar(ag, eng) {
  const el = dsD() && dsD().els.find(e => e.id === ag.id);
  if (!el || el.t !== "tub") return;
  if (ag.t === "ins") return dsDesligar([el]);
  if (ag.t !== "v") return;
  const n = el.pts.length / 2,
    c = ag.i === 0 ? "c0" : ag.i === n - 1 ? "c1" : null;
  if (!c) return;
  if (eng && eng[2] === 9) {
    el[c] = eng[3].con;
    dsHeredar(el);
  } else delete el[c];
}
// Lo que no está conectado: artefactos sin tubería y puntas de tubería que no llegan a nada
function dsSueltos() {
  const D = dsD(),
    out = { sims: [], puntas: [] };
  if (!D) return out;
  const tubs = D.els.filter(e => e.t === "tub" && dsVis(e)),
    con = new Set(),
    tol = 0.01 / (EPL ? EPL.f : 1);
  tubs.forEach(t => [t.c0, t.c1].forEach(c => c && con.add(c)));
  D.els.forEach(el => {
    // Un piso por el que el montante solo pasa (enlazado abajo y arriba) no necesita tubería en ese piso
    if (dsConecta(el) && !con.has(el.id) && !(el.mon && el.mon2)) out.sims.push(el);
  });
  // Una punta que toca un vértice de otra tubería (derivación) también cuenta como conectada
  const toca = (t, x, y) =>
    tubs.some(o => {
      if (o === t) return false;
      for (let i = 0; i < o.pts.length; i += 2) if (Math.hypot(o.pts[i] - x, o.pts[i + 1] - y) < tol) return true;
      return false;
    });
  tubs.forEach(t => {
    const n = t.pts.length;
    if (!t.c0 && !t.tab && !toca(t, t.pts[0], t.pts[1])) out.puntas.push({ el: t, p: [t.pts[0], t.pts[1]] });
    if (!t.c1 && !toca(t, t.pts[n - 2], t.pts[n - 1])) out.puntas.push({ el: t, p: [t.pts[n - 2], t.pts[n - 1]] });
  });
  return out;
}
// Conecta las puntas sueltas que ya están sobre un artefacto (por ejemplo, las dibujadas antes de esta versión)
function dsConectarAuto() {
  const D = dsD();
  if (!D) return 0;
  let k = 0;
  const tol = dsMm(1);
  // Puntas sobre una salida de tablero: la tubería queda saliendo de ella
  const sal = D.els.filter(e => e.k === "tab").flatMap(tb => dsSalidasTab(tb).map(o => ({ ...o, tb })));
  const salEn = (x, y) => sal.find(o => Math.hypot(o.p[0] - x, o.p[1] - y) < tol * 3);
  D.els.forEach(t => {
    if (t.t !== "tub") return;
    const n = t.pts.length;
    if (!t.c0 || !t.c1) {
      const a = !t.c0 && salEn(t.pts[0], t.pts[1]),
        b = !a && !t.c1 && salEn(t.pts[n - 2], t.pts[n - 1]);
      if (b) dsInvertirTub(t);
      const o = a || b;
      if (o) {
        t.c0 = o.tb.id;
        t.tab = o.tb.id;
        t.cir = o.n;
        k++;
      }
    }
    if (!t.c0 && !t.tab) {
      const s = dsArtefactoEn(t.pts[0], t.pts[1], tol);
      if (s && s.id !== t.c1) {
        t.c0 = s.id;
        k++;
      }
    }
    if (!t.c1) {
      const s = dsArtefactoEn(t.pts[n - 2], t.pts[n - 1], tol);
      if (s && s.id !== t.c0) {
        t.c1 = s.id;
        k++;
      }
    }
    dsHeredar(t);
  });
  return k;
}
// Marcas naranjas de lo no conectado (solo en el editor)
function dsDibSueltos(g) {
  if (!DSU.sueltos || dsU() * PLV.s * 17 < 6) return;
  const s = dsSueltos(),
    d = plDpr(),
    nar = PL_OSCURO ? "#ff9b4a" : "#e8590c";
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.lineWidth = 1.4 * d;
  const punto = (X, Y, r) => {
    g.beginPath();
    g.arc(X, Y, r, 0, 2 * Math.PI);
    g.fillStyle = nar;
    g.fill();
    g.strokeStyle = PL_OSCURO ? "#111922" : "#fff";
    g.stroke();
  };
  s.puntas.forEach(o => punto(...plAPant(o.p[0], o.p[1]), 3.5 * d));
  s.sims.forEach(el => {
    const b = dsBBox(el),
      [X, Y] = plAPant(b[2], b[3]);
    punto(X + 2 * d, Y - 2 * d, 3 * d);
  });
  g.restore();
}
