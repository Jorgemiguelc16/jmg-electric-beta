/* ASIGNAR CIRCUITOS (diseño automático, fase B3b)
   Reparte las salidas del plano (alumbrado, tomacorrientes y cargas especiales) en circuitos de los tableros
   dibujados: cada salida queda con su tablero y su circuito (el.tab, el.cir) y el tablero con sus circuitos, su tipo
   y su descripción (nc, ct, cd). Los interruptores toman el circuito de las luminarias de su letra.
   Norma (los mismos límites que revisa el cálculo desde el plano, js/calculo/calculo-plano.js):
   · Regla 070-3000: alumbrado «según la carga», hasta el 80 % del ITM de referencia de Parámetros (3); tomacorrientes,
     hasta el máximo de salidas por circuito de Parámetros (1). Con «máximo de salidas» también el alumbrado.
   · Lavandería, CNE-U 150-704(7): su propio circuito. Cargas especiales (terma, cocina eléctrica, aire, fuerza): una
     por circuito.
   Criterios del proyectista (rotulados en la ventana):
   · Tablero de cada salida: el de su planta (si hay varios, el más cercano); en un edificio, el del tipo de
     departamento del ambiente. Si su planta no tiene tablero, el TG (llega por el montante).
   · Circuitos separados de alumbrado, tomacorrientes, tomacorrientes de la cocina y de la lavandería, y cargas
     especiales, en ese orden en el tablero. Se llenan desde el ambiente más cercano al tablero sin partir un ambiente
     (salvo que no quepa en un circuito solo). La descripción es la lista de sus ambientes.
   · «Salidas sin circuito»: no se tocan las asignadas y los circuitos nuevos siguen a los del tablero. «Todas»:
     se vuelven a repartir todas (las tuberías conservan el circuito que tenían: revíselas o vuelva a trazarlas).
   Ventana con una fila por circuito, vista previa en el plano (el circuito junto a cada salida) y Ctrl+Z para
   deshacer (pieza común: js/editor/ambientes/colocar-ventana.js). */
const ASC = colocarVentana({
  id: "ac",
  clave: "jmg-electric-asignar-circuitos",
  tam: { w: 1060, h: 580, minW: 720, minH: 300 },
  volverA: "amb",
  nombre: ["circuito", "asignado"],
  verbo: "Asignar",
  antes: () => (acTableros().length ? "" : "Primero coloque el tablero en el plano (Insertar › Tablero)"),
  propuesta: () => acPropuesta(),
  idDe: x => x.id,
  listo: x => x.si && x.cir,
  cuantos: () => 1,
  pos: x => x.pts,
  cuenta: sel => {
    if (!sel.length) return "Ningún circuito elegido";
    const n = sel.reduce((s, x) => s + x.els.length, 0),
      t = new Set(sel.map(x => x.tb.id)).size;
    return `${sel.length} circuito${sel.length === 1 ? "" : "s"} en ${t} tablero${t === 1 ? "" : "s"} · ${n} salida${n === 1 ? "" : "s"} (los interruptores siguen a su luminaria)`;
  },
  aplicar: sel => acAplicar(sel),
  dibujar: (g, x) => {
    g.font = "600 12px Arial";
    g.fillStyle = PL_OSCURO ? "#8fc1f0" : "#1f6fd6";
    x.pts.forEach(p => {
      const [X, Y] = plAPant(p.x, p.y);
      g.fillText(x.cir, X + 6, Y - 6);
    });
  },
  filas: L => acFilas(L),
  cambio: () => {}
});
// Orden de los tipos de circuito en el tablero y su texto en la ventana
const AC_TIPOS = [
  ["al", "Alumbrado"],
  ["tg", "Tomacorrientes"],
  ["coc", "Tomacorrientes cocina"],
  ["lav", "Tomacorrientes lavandería"],
  ["esp", "Carga especial"]
];
// Tableros con circuitos derivados (no los generales, que solo tienen alimentadores)
const acTableros = () =>
  (dsD() ? dsD().els : []).filter(
    e =>
      e.t === "sim" &&
      e.k === "tab" &&
      !(e.gen || (e.gen === undefined && !e.nc && MODE === "multi" && (e.nom || "TG") === "TG"))
  );
const acNum = cir => (/^C-\d+$/.test(cir || "") ? +cir.slice(2) : 0);
// Texto de una lista de ambientes para la descripción del circuito (hasta 60 caracteres, como la ventana Tablero)
function acDesc(noms) {
  let t = [...new Set(noms)].join(", ").toLowerCase();
  t = t.charAt(0).toUpperCase() + t.slice(1);
  return t.length > 60 ? t.slice(0, 59) + "…" : t;
}
// Límite de un circuito según la Regla 070-3000 y Parámetros: { carga: W máximos } o { n: salidas máximas }
function acLimite(tipo, c) {
  if (tipo === "esp") return { n: 1 };
  if (tipo === "al" && c.alSal === "carga") return { carga: 0.8 * c.alItm * SIST.mono220.V * c.fp };
  return { n: c.maxSal };
}
function acPropuesta() {
  const D = dsD();
  if (!D) return [];
  const c = ctx(estado()),
    modo = $("acModo").value,
    tabs = acTableros(),
    plantaDe = (x, y) => (typeof dpPlantaDe === "function" ? dpPlantaDe(x, y) : -1),
    areas = D.els
      .filter(e => e.ar && e.t === "lin" && Array.isArray(e.pts) && e.pts.length >= 6 && e.ar.tp !== "ext")
      .map(e => ({ e, a: plAreaPol(e.pts) }))
      .filter(o => o.a > 0),
    areaDe = (x, y) => {
      let m = null;
      areas.forEach(o => {
        if ((!m || o.a < m.a) && plDentro(x, y, o.e.pts)) m = o;
      });
      return m ? m.e : null;
    },
    d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2,
    tabP = new Map(tabs.map(t => [t, plantaDe(t.x, t.y)])),
    tg = tabs.find(t => (t.nom || "TG") === "TG");
  // Tablero de una salida (criterio): el de su departamento (edificio), el de su planta (el más cercano) o el TG
  const tabDe = (s, ip, ar) => {
    let C = tabs;
    if (MODE === "multi") {
      const dep = ar && ar.ar.dep != null ? ar.ar.dep : null,
        m = tabs.filter(t => (dep === null ? t.dep == null : t.dep === dep));
      if (m.length) C = m;
    }
    const enP = C.filter(t => tabP.get(t) === ip),
      L = enP.length ? enP : tg && C.includes(tg) ? [tg] : C;
    return L.reduce((m, t) => (!m || d2(t, s) < d2(m, s) ? t : m), null);
  };
  // Salidas que se reparten
  const sal = D.els.filter(e => {
    const k = dsClase(e);
    if (!k || e.k === "tab") return false;
    if (modo === "sin" && e.cir) return false;
    return ASC.pl < 0 || plantaDe(e.x, e.y) === ASC.pl;
  });
  // Base de cada tablero: los circuitos que quedan (sin tocar)
  const quedan = new Set(modo === "sin" ? [] : sal.map(e => e.id)),
    base = new Map(
      tabs.map(t => [
        t,
        modo === "sin"
          ? t.nc || 0
          : D.els.reduce(
              (m, e) =>
                e.tab === t.id && e.t === "sim" && !quedan.has(e.id) && dsClase(e) ? Math.max(m, acNum(e.cir)) : m,
              0
            )
      ])
    );
  // Grupos: tablero → tipo → ambiente → salidas
  const G = new Map();
  sal.forEach(s => {
    const ip = plantaDe(s.x, s.y),
      ar = areaDe(s.x, s.y),
      tb = tabDe(s, ip, ar ? { ar: ar.ar } : null);
    if (!tb) return;
    const cl = dsClase(s),
      amb = ar && ar.ar.amb,
      tipo = cl === "al" ? "al" : cl === "esp" ? "esp" : amb === "coc" ? "coc" : amb === "lav" ? "lav" : "tg";
    if (!G.has(tb)) G.set(tb, new Map());
    const T = G.get(tb);
    if (!T.has(tipo)) T.set(tipo, new Map());
    const A = T.get(tipo),
      k = ar || "—";
    if (!A.has(k)) A.set(k, { ar, ip, els: [] });
    A.get(k).els.push(s);
  });
  const filas = [];
  [...G.entries()]
    .sort((a, b) => (a[0].nom || "TG").localeCompare(b[0].nom || "TG", "es", { numeric: true }))
    .forEach(([tb, T]) => {
      const ipT = tabP.get(tb),
        nomA = g => (g.ar ? g.ar.ar.n || (PL_AMB[g.ar.ar.amb] || {}).n || "ambiente" : "sin ambiente"),
        cen = g => {
          const e = g.els;
          return { x: e.reduce((s, q) => s + q.x, 0) / e.length, y: e.reduce((s, q) => s + q.y, 0) / e.length };
        };
      AC_TIPOS.forEach(([tipo, tt]) => {
        const A = T.get(tipo);
        if (!A) return;
        const lim = acLimite(tipo, c),
          // Primero los ambientes de la planta del tablero, del más cercano al más lejano
          amb = [...A.values()].sort(
            (a, b) => (a.ip !== ipT) - (b.ip !== ipT) || a.ip - b.ip || d2(cen(a), tb) - d2(cen(b), tb)
          ),
          cab = (cir, s) =>
            lim.carga
              ? cir.P + s.reduce((t, q) => t + dsPotEl(q), 0) <= lim.carga + 1e-9
              : cir.els.length + s.length <= lim.n,
          C = [];
        let cur = null;
        const nuevo = () => {
          cur = { els: [], P: 0, noms: [], otra: false };
          C.push(cur);
        };
        const poner = (s, g) => {
          cur.els.push(s);
          cur.P += dsPotEl(s);
          cur.noms.push(nomA(g));
          if (g.ip !== ipT) cur.otra = true;
        };
        amb.forEach(g => {
          const els = g.els.slice().sort((a, b) => d2(a, tb) - d2(b, tb));
          if (tipo !== "esp" && cur && cab(cur, els)) return els.forEach(s => poner(s, g));
          // Un ambiente que cabe entero en un circuito nuevo no se parte; si no cabe en ninguno, se llena por partes
          if (cur && cab({ els: [], P: 0 }, els)) nuevo();
          els.forEach(s => {
            if (!cur || !cab(cur, [s])) nuevo();
            poner(s, g);
          });
        });
        C.forEach((q, i) => {
          const id = `${tb.id}|${tipo}|${i}`,
            S = ASC.sel[id] || {};
          filas.push({
            id,
            tb,
            tipo,
            tt,
            ct: tipo === "coc" || tipo === "lav" ? "tc" : tipo,
            els: q.els.map(s => s.id),
            pts: q.els.map(s => ({ x: s.x, y: s.y })),
            P: q.P,
            I: q.P / (SIST.mono220.V * c.fp),
            desc:
              tipo === "esp" ? q.els[0].cn || (PL_ESP[q.els[0].k] || [])[2] || DS_CAT[q.els[0].k].n : acDesc(q.noms),
            otra: q.otra,
            lim,
            si: S.si !== false
          });
        });
      });
    });
  // Números de los circuitos elegidos: siguen a los que quedan en el tablero
  const sig = new Map(tabs.map(t => [t, base.get(t)]));
  filas.forEach(x => {
    if (!x.si) return;
    const n = sig.get(x.tb) + 1;
    sig.set(x.tb, n);
    x.cir = "C-" + n;
  });
  filas.base = base;
  return filas;
}
// Asigna los circuitos elegidos; devuelve { n, txt }
function acAplicar(sel) {
  const D = dsD(),
    modo = $("acModo").value,
    tabs = acTableros(),
    plantaDe = (x, y) => (typeof dpPlantaDe === "function" ? dpPlantaDe(x, y) : -1),
    enAlcance = e => ASC.pl < 0 || plantaDe(e.x, e.y) === ASC.pl,
    base = acPropuesta().base;
  // «Todas»: se quita el circuito de las salidas y los interruptores del alcance, y el tablero queda con los suyos
  if (modo === "todos") {
    D.els.forEach(e => {
      if ((dsClase(e) || dsEsInt(e)) && e.k !== "tab" && enAlcance(e)) {
        delete e.cir;
        delete e.tab;
      }
    });
    tabs.forEach(t => {
      const b = base.get(t) || 0;
      t.nc = b || undefined;
      if (!t.nc) delete t.nc;
      if (t.ct) t.ct = t.ct.slice(0, b);
      if (t.cd) t.cd = t.cd.slice(0, b);
    });
  }
  const por = new Map(D.els.map(e => [e.id, e]));
  sel.forEach(x => {
    const i = acNum(x.cir) - 1,
      t = x.tb;
    x.els.forEach(id => {
      const e = por.get(id);
      if (!e) return;
      e.tab = t.id;
      e.cir = x.cir;
    });
    t.nc = Math.max(t.nc || 0, i + 1);
    t.ct = Array.from({ length: t.nc }, (v, j) => (t.ct || [])[j] || "");
    t.cd = Array.from({ length: t.nc }, (v, j) => (t.cd || [])[j] || "");
    t.ct[i] = x.ct;
    t.cd[i] = x.desc.slice(0, 60);
  });
  tabs.forEach(t => {
    ["ct", "cd"].forEach(k => {
      if (!Array.isArray(t[k])) return;
      while (t[k].length && !t[k][t[k].length - 1]) t[k].pop();
      if (!t[k].length) delete t[k];
    });
  });
  // Interruptores sin circuito: el de una luminaria de su planta con su letra o, si no, el del alumbrado de su ambiente
  let nI = 0;
  const lums = D.els.filter(e => dsClase(e) === "al" && e.cir && e.tab);
  D.els.forEach(s => {
    if (!dsEsInt(s) || s.cir || !enAlcance(s)) return;
    const ip = plantaDe(s.x, s.y),
      L = dsLetras(s).map(l => l.trim()),
      m =
        lums.find(e => plantaDe(e.x, e.y) === ip && dsLetras(e).some(l => L.includes(l.trim()))) ||
        lums.find(e => {
          const a = D.els.find(q => q.ar && q.t === "lin" && plDentro(s.x, s.y, q.pts) && plDentro(e.x, e.y, q.pts));
          return !!a;
        });
    if (!m) return;
    s.tab = m.tab;
    s.cir = m.cir;
    nI++;
  });
  const nT = new Set(sel.map(x => x.tb.id)).size;
  return {
    n: sel.length,
    txt: `${sel.length} circuito${sel.length === 1 ? "" : "s"} asignado${sel.length === 1 ? "" : "s"} en ${nT} tablero${nT === 1 ? "" : "s"}${nI ? ` · ${nI} interruptor${nI === 1 ? "" : "es"} con su luminaria` : ""}`
  };
}
// Nota de una fila: la regla que limita el circuito y lo que hay que revisar
function acNota(x) {
  const t = [];
  if (x.tipo === "al" && x.lim.carga) t.push(`hasta el 80 % del ITM de referencia, 070-3000(3)`);
  else if (x.tipo === "esp") t.push("circuito propio");
  else t.push(`hasta ${x.lim.n} salidas, 070-3000(1)`);
  if (x.tipo === "lav") t.push("independiente, 150-704(7)");
  if (x.otra) t.push("salidas de otra planta: por el montante");
  return t.join(" · ");
}
// Filas de la ventana: una por circuito
function acFilas(L) {
  const fila = x =>
    `<div class="ac-fila${x.si ? "" : " lc-bloq"}"><input type="checkbox" data-ac-si="${x.id}"${x.si ? " checked" : ""} aria-label="Asignar ${esc(x.tt)} de ${esc(x.tb.nom || "TG")}"><span><b>${esc(x.tb.nom || "TG")}</b></span><span class="am-n"><b>${x.cir || "—"}</b></span><span>${esc(x.tt)}</span><span class="il-nom" title="${esc(x.desc)}">${esc(x.desc)}</span><span class="am-n">${x.els.length}</span><span class="am-n">${fmt(x.P, 0)}</span><span class="am-n">${fmt(x.I, 2)}</span><span class="lc-nota">${esc(acNota(x))}</span></div>`;
  $("acLista").innerHTML = L.length
    ? `<div class="ac-fila il-cab"><span></span><span>Tablero</span><span class="am-n">Circuito</span><span>Tipo</span><span>Ambientes</span><span class="am-n" title="Salidas de alumbrado, tomacorrientes o cargas especiales (los interruptores no cuentan)">Salidas</span><span class="am-n" title="Potencia de las salidas: la propia, la del tipo de luminaria o la de Parámetros">Carga (W)</span><span class="am-n">Corriente (A)</span><span></span></div>` +
      L.map(fila).join("")
    : '<p class="rev-ok">No hay salidas sin circuito. Para volver a repartirlas todas, elija «Todas las salidas».</p>';
}
const acAbrir = () => ASC.abrir();
const acSobre = (g, d) => ASC.sobre(g, d);
