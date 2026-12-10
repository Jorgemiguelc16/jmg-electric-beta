/* TRAZAR TUBERÍAS (diseño automático, fase B4)
   Une con tuberías las salidas de cada circuito ya asignado (Asignar circuitos, o a mano): un árbol de recorrido
   corto desde la salida del circuito en el tablero (C-1, C-2…). Cada tubería queda con su tablero y su circuito, y
   conectada a sus dos extremos; los conductores (fase, neutro, retornos y tierra) los pone el editor solo
   (dsCondAuto) y las secciones y el diámetro, el cálculo.
   Criterios del proyectista (rotulados en la ventana):
   · Árbol más corto (Prim): desde el tablero, cada vez la salida más cercana a lo ya unido; tramos rectos de borde a
     borde, sin esquivar muros (se ajustan después moviendo sus vértices).
   · Cada interruptor, desde la luminaria más cercana de su letra (si no hay, desde la más cercana del circuito).
   · Alumbrado y cargas especiales por el techo; tomacorrientes y cocina eléctrica por el piso.
   · Salidas de otra planta: por el montante dibujado (Ambientes › Montante) que une las dos plantas, el más cercano
     al tablero; si no hay, quedan sin tubería y la fila lo avisa («falta el montante»).
   · «Circuitos sin tuberías»: no se tocan los que ya tienen alguna. «Todos»: se reemplazan las de cada circuito
     (las que llevan también otros circuitos se conservan).
   Ventana con una fila por circuito, vista previa en el plano y Ctrl+Z para deshacer (pieza común:
   js/editor/ambientes/colocar-ventana.js). */
const TU = colocarVentana({
  id: "tu",
  clave: "jmg-electric-trazar-tuberias",
  tam: { w: 1000, h: 560, minW: 700, minH: 300 },
  volverA: "amb",
  nombre: ["circuito", "trazado"],
  verbo: "Trazar",
  antes: () => (tuCircuitos().length ? "" : "Primero asigne los circuitos (Insertar › Asignar circuitos)"),
  propuesta: () => tuPropuesta(),
  idDe: x => x.id,
  listo: x => x.si && x.segs.length > 0,
  cuantos: () => 1,
  pos: x =>
    x.segs.flatMap(s => [
      { x: s.a[0], y: s.a[1] },
      { x: s.b[0], y: s.b[1] }
    ]),
  cuenta: sel => {
    if (!sel.length) return "Ningún circuito elegido";
    const n = sel.reduce((s, x) => s + x.segs.length, 0),
      L = sel.reduce((s, x) => s + x.L, 0);
    return `${n} tubería${n === 1 ? "" : "s"} en ${sel.length} circuito${sel.length === 1 ? "" : "s"} · ${fmt(L, 1)} m en planta`;
  },
  aplicar: sel => tuAplicar(sel),
  dibujar: (g, x, d) => {
    g.strokeStyle = PL_OSCURO ? "#8fc1f0" : "#1f6fd6";
    g.lineWidth = 1.6 * d;
    g.setLineDash(x.piso ? [7 * d, 4 * d] : []);
    g.beginPath();
    x.segs.forEach(s => {
      const [X0, Y0] = plAPant(...s.a),
        [X1, Y1] = plAPant(...s.b);
      g.moveTo(X0, Y0);
      g.lineTo(X1, Y1);
    });
    g.stroke();
    g.setLineDash([]);
  },
  filas: L => tuFilas(L),
  cambio: () => {}
});
const tuPlanta = (x, y) => (typeof dpPlantaDe === "function" ? dpPlantaDe(x, y) : -1);
const tuMontante = e => e.t === "sim" && plMontanteDe(e).length > 0;
// Circuitos con salidas: [{ tb, i, cir, sims }] (sin los tableros generales ni los elementos del montante)
function tuCircuitos() {
  const D = dsD();
  if (!D) return [];
  const out = [];
  D.els
    .filter(e => e.t === "sim" && e.k === "tab" && e.nc && !e.gen)
    .forEach(tb => {
      for (let i = 0; i < tb.nc; i++) {
        const cir = "C-" + (i + 1),
          sims = D.els.filter(
            e => e.t === "sim" && e.k !== "tab" && e.tab === tb.id && e.cir === cir && !tuMontante(e) && dsConecta(e)
          );
        if (sims.some(s => dsClase(s))) out.push({ tb, i, cir, sims });
      }
    });
  return out;
}
/* Recorrido de un circuito: los tramos { a, b, c0, c1, desde } (a y b en el dibujo; desde: la salida del tablero) y
   las salidas que quedan sin tubería (falta el montante). */
function tuRuta(C, por) {
  const { tb, i, sims } = C,
    o = dsSalidasTab(tb)[i];
  if (!o) return { segs: [], falta: sims, sinMon: [] };
  const D = dsD(),
    pb = tuPlanta(tb.x, tb.y),
    ctr = e => dsCentroCon(e),
    d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2,
    segs = [],
    falta = [],
    sinMon = new Set(),
    ints = sims.filter(dsEsInt),
    nodos = sims.filter(s => !dsEsInt(s)),
    porP = new Map();
  nodos.forEach(s => {
    const ip = tuPlanta(...ctr(s));
    if (!porP.has(ip)) porP.set(ip, []);
    porP.get(ip).push(s);
  });
  // Montantes que unen la planta del tablero con cada una de las otras (el más cercano al tablero)
  const cadenas = plCadenas(
      D.els.filter(e => tuMontante(e) && e.ali !== true),
      por
    ),
    raices = new Map([[pb, [{ p: o.p, sal: true }]]]);
  [...porP.keys()]
    .filter(ip => ip !== pb)
    .forEach(ip => {
      let mejor = null;
      cadenas.forEach(ch => {
        const a = ch.find(e => tuPlanta(e.x, e.y) === pb),
          b = ch.find(e => tuPlanta(e.x, e.y) === ip);
        if (a && b && (!mejor || d2(ctr(a), [tb.x, tb.y]) < d2(ctr(mejor[0]), [tb.x, tb.y]))) mejor = [a, b];
      });
      if (!mejor) {
        falta.push(...porP.get(ip));
        sinMon.add(ip);
        porP.delete(ip);
        return;
      }
      if (!porP.has(pb)) porP.set(pb, []);
      if (!porP.get(pb).includes(mejor[0])) porP.get(pb).push(mejor[0]);
      raices.set(ip, [{ el: mejor[1] }]);
    });
  // Árbol más corto en cada planta (Prim): desde sus raíces, cada vez la salida más cercana a lo ya unido
  porP.forEach((L, ip) => {
    const unidos = (raices.get(ip) || [{ p: o.p, sal: true }]).slice(),
      resto = L.slice(),
      pt = u => (u.el ? ctr(u.el) : u.p);
    while (resto.length) {
      let m = null;
      unidos.forEach(u =>
        resto.forEach((s, j) => {
          const d = d2(pt(u), ctr(s));
          if (!m || d < m.d) m = { d, u, j };
        })
      );
      const s = resto.splice(m.j, 1)[0],
        u = m.u,
        a = u.el ? dsBorde(u.el, ...ctr(s)) : u.p,
        b = dsBorde(s, a[0], a[1]);
      segs.push({ a, b, c0: u.el ? u.el.id : tb.id, c1: s.id, desde: !!u.sal });
      unidos.push({ el: s });
    }
  });
  // Interruptores: desde la luminaria más cercana de su letra (o del circuito) en su planta
  const lums = sims.filter(s => dsClase(s) === "al");
  ints.forEach(s => {
    const ip = tuPlanta(...ctr(s)),
      L = dsLetras(s).map(l => l.trim()),
      enP = lums.filter(e => tuPlanta(...ctr(e)) === ip && !falta.includes(e)),
      cand = enP.filter(e => dsLetras(e).some(l => L.includes(l.trim()))),
      C2 = cand.length ? cand : enP;
    if (!C2.length) return falta.push(s);
    const e = C2.reduce((m, q) => (!m || d2(ctr(q), ctr(s)) < d2(ctr(m), ctr(s)) ? q : m), null),
      a = dsBorde(e, ...ctr(s));
    segs.push({ a, b: dsBorde(s, a[0], a[1]), c0: e.id, c1: s.id });
  });
  return { segs, falta, sinMon: [...sinMon] };
}
function tuPropuesta() {
  const D = dsD();
  if (!D) return [];
  const f = EPL.f || 1,
    modo = $("tuModo").value,
    por = new Map(D.els.map(e => [e.id, e])),
    pl = EPL.plantas || [];
  return tuCircuitos()
    .filter(C => TU.pl < 0 || [C.tb, ...C.sims].some(e => tuPlanta(e.x, e.y) === TU.pl))
    .map(C => {
      const { tb, i, cir, sims } = C,
        id = `${tb.id}|${cir}`,
        S = TU.sel[id] || {},
        tubs = D.els.filter(
          t => t.t === "tub" && !t.ali && t.tab === tb.id && (t.cir === cir || (t.cx || []).includes(cir))
        ),
        bloq = modo === "sin" && tubs.length > 0,
        cargo = sims.filter(s => dsClase(s)),
        ct = (tb.ct || [])[i] || "",
        piso =
          cargo.every(s => dsClase(s) === "to") ||
          (cargo.every(s => dsClase(s) === "esp") && cargo.every(s => s.k === "coc")),
        R = bloq ? { segs: [], falta: [], sinMon: [] } : tuRuta(C, por);
      return {
        id,
        tb,
        cir,
        tipo:
          PL_TCIR[ct] ||
          (piso ? "Tomacorrientes" : cargo.every(s => dsClase(s) === "esp") ? "Carga especial" : "Alumbrado"),
        nSal: sims.length,
        piso,
        segs: R.segs,
        falta: R.falta.length,
        sinMon: R.sinMon.map(ip => (pl[ip] ? pl[ip].n : "otra planta")),
        L: R.segs.reduce((s, q) => s + Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), 0) * f,
        quitar: bloq ? [] : tubs.filter(t => !t.cx || !t.cx.length).map(t => t.id),
        compartidas: tubs.filter(t => t.cx && t.cx.length).length,
        tiene: tubs.length,
        bloq,
        si: !bloq && R.segs.length > 0 && S.si !== false
      };
    })
    .sort(
      (a, b) =>
        (a.tb.nom || "TG").localeCompare(b.tb.nom || "TG", "es", { numeric: true }) || acNum(a.cir) - acNum(b.cir)
    );
}
// Traza las tuberías de los circuitos elegidos; devuelve { n, txt }
function tuAplicar(sel) {
  const D = dsD(),
    quitar = new Set(sel.flatMap(x => x.quitar));
  if (quitar.size) D.els = D.els.filter(e => !quitar.has(e.id));
  DS_SEL.clear();
  let n = 0;
  sel.forEach(x => {
    const h = x.piso ? "tubP" : "tubT",
      capa = dsCapaPara(h);
    dsCapa(capa);
    x.segs.forEach(s => {
      const t = dsAgregar({
        t: "tub",
        pts: [...s.a, ...s.b],
        c: false,
        modo: x.piso ? "piso" : "techo",
        capa,
        c0: s.c0,
        c1: s.c1,
        tab: x.tb.id,
        cir: x.cir
      });
      DS_SEL.add(t.id);
      n++;
    });
  });
  const falta = sel.reduce((s, x) => s + x.falta, 0);
  return {
    n,
    txt: `${n} tubería${n === 1 ? "" : "s"} en ${sel.length} circuito${sel.length === 1 ? "" : "s"}${quitar.size ? ` (se quitaron ${quitar.size})` : ""}${falta ? ` · ${falta} salida${falta === 1 ? "" : "s"} sin tubería: falta el montante` : ""} · revise los tramos que crucen muros`
  };
}
function tuNota(x) {
  if (x.bloq) return `ya tiene ${x.tiene} tubería${x.tiene === 1 ? "" : "s"}`;
  const t = [];
  if (x.sinMon.length) t.push(`falta el montante a ${x.sinMon.join(", ")}: ${x.falta} sin tubería`);
  else if (x.falta) t.push(`${x.falta} sin tubería (interruptor sin luminaria en su planta)`);
  if (x.quitar.length) t.push(`reemplaza ${x.quitar.length}`);
  if (x.compartidas)
    t.push(
      `${x.compartidas} compartida${x.compartidas === 1 ? "" : "s"} con otros circuitos: se conserva${x.compartidas === 1 ? "" : "n"}`
    );
  return t.join(" · ");
}
// Filas de la ventana: una por circuito
function tuFilas(L) {
  const fila = x =>
    `<div class="tu-fila${x.si ? "" : " lc-bloq"}"><input type="checkbox" data-tu-si="${x.id}"${x.si ? " checked" : ""}${x.bloq || !x.segs.length ? " disabled" : ""} aria-label="Trazar ${esc(x.cir)} de ${esc(x.tb.nom || "TG")}"><span><b>${esc(x.tb.nom || "TG")}</b></span><span class="am-n"><b>${esc(x.cir)}</b></span><span>${esc(x.tipo)}</span><span class="am-n">${x.nSal}</span><span class="am-n">${x.segs.length || "—"}</span><span class="am-n">${x.segs.length ? fmt(x.L, 1) : "—"}</span><span>${x.piso ? "Piso" : "Techo"}</span><span class="lc-nota">${esc(tuNota(x))}</span></div>`;
  $("tuLista").innerHTML = L.length
    ? `<div class="tu-fila il-cab"><span></span><span>Tablero</span><span class="am-n">Circuito</span><span>Tipo</span><span class="am-n" title="Salidas e interruptores del circuito">Salidas</span><span class="am-n">Tuberías</span><span class="am-n" title="Largo en planta, sin las bajadas a las salidas (las suma el cálculo)">Largo (m)</span><span>Por</span><span></span></div>` +
      L.map(fila).join("")
    : '<p class="rev-ok">No hay circuitos con salidas. Asígnelos primero (Asignar circuitos).</p>';
}
const tuAbrir = () => TU.abrir();
const tuSobre = (g, d) => TU.sobre(g, d);
