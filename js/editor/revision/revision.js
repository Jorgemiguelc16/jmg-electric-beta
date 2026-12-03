/* DISEÑO ELÉCTRICO · REVISIÓN, BIBLIOTECA Y TABLERO
   Revisión del diseño, biblioteca de símbolos de la Norma DGE y ventana Tablero (nombre y circuitos).
   Antes era parte de js/diseno.js (hasta la v3.2); se dividió por tema sin cambiar el código. Los archivos del editor comparten variables y se
   cargan en orden desde index.html (ver GUIA-DEL-CODIGO.md). */
/* ---------- Revisión del diseño ----------
   Avisos para un diseño profesional: lo que no está conectado, artefactos y tuberías sin circuito, circuitos con
   más salidas que el criterio, tuberías con más curvas que el criterio entre dos cajas o artefactos, tomacorrientes
   sin conductor de protección marcado, letras de encendido sin interruptor (o sin luminarias) y tableros sin
   circuitos. Los límites son criterios de la plataforma, editables en la ventana; verifíquelos con el CNE. */
// duc: alcance desde la ducha o tina para los interruptores (CNE-U 170-326(3) no da la distancia; criterio: 0.6 m,
// la zona 2 de los baños de la IEC 60364-7-701)
const dsCrit = () => ({ sal: 12, cur: 360, duc: 0.6, ...((dsD() && dsD().crit) || {}) });
// Curvas de una tubería: suma de los cambios de dirección (en los vértices y en los arcos), en grados
function dsGiroTotal(el) {
  const P = dsCurva(el);
  let tot = 0,
    a0 = null;
  for (let i = 2; i < P.length; i += 2) {
    const dx = P[i] - P[i - 2],
      dy = P[i + 1] - P[i - 1];
    if (Math.hypot(dx, dy) < 1e-9) continue;
    const a = Math.atan2(dy, dx);
    if (a0 !== null) {
      let d = Math.abs(a - a0);
      if (d > Math.PI) d = 2 * Math.PI - d;
      tot += d;
    }
    a0 = a;
  }
  return (tot * 180) / Math.PI;
}
function dsVerificar() {
  const D = dsD(),
    out = [];
  if (!D) return out;
  const C = dsCrit(),
    por = new Map(D.els.map(e => [e.id, e])),
    sims = D.els.filter(dsConecta),
    tubs = D.els.filter(e => e.t === "tub" && dsVis(e)),
    s = (n, a, b) => `${n} ${n === 1 ? a : b}`,
    add = (nivel, t, ids, d) => ids.length && out.push({ nivel, t, ids, d });
  const sl = dsSueltos();
  add(
    "aviso",
    s(sl.sims.length, "artefacto sin tubería", "artefactos sin tubería"),
    sl.sims.map(e => e.id),
    "Conéctelos con una tubería a su circuito."
  );
  add(
    "aviso",
    s(sl.puntas.length, "punta de tubería suelta", "puntas de tubería sueltas"),
    [...new Set(sl.puntas.map(o => o.el.id))],
    "Llévelas a un artefacto, a una caja o a la salida del tablero."
  );
  const sinCir = [
    ...sims.filter(e => !e.cir && !["can", "tie"].includes(DS_CAT[e.k].s) && !PL_MED.has(e.k)),
    ...tubs.filter(
      e =>
        !e.cir &&
        !e.ali &&
        ![e.c0, e.c1].some(id => por.get(id) && (PL_MED.has(por.get(id).k) || por.get(id).k === "pat"))
    )
  ];
  add(
    "aviso",
    s(sinCir.length, "elemento sin circuito", "elementos sin circuito"),
    sinCir.map(e => e.id),
    "Empiece las tuberías en una salida del tablero: el circuito pasa solo a lo conectado."
  );
  /* Salidas por circuito: solo las que alimentan una carga (luminarias, tomacorrientes y cargas especiales), como en
     el cálculo (clase del artefacto en PL_ART); los interruptores, cajas y comunicaciones no son salidas */
  const grupos = new Map();
  sims.forEach(e => {
    if (!e.cir || !plArt(e.k)[0]) return;
    const k = (e.tab || "") + "|" + e.cir;
    (grupos.get(k) || grupos.set(k, []).get(k)).push(e);
  });
  grupos.forEach((l, k) => {
    if (l.length <= C.sal) return;
    const tb = por.get(k.split("|")[0]);
    add(
      "aviso",
      `${l[0].cir}${tb && tb.nom ? " de " + tb.nom : ""}: ${l.length} salidas`,
      l.map(e => e.id),
      `Más de ${C.sal} salidas en un circuito (criterio): considere dividirlo.`
    );
  });
  // Curvas entre cajas
  tubs.forEach(t => {
    const g = dsGiroTotal(t);
    if (g > C.cur + 0.5)
      add(
        "aviso",
        `Tubería${t.cir ? " de " + t.cir : ""} con ${Math.round(g)}° de curvas`,
        [t.id],
        `Más de ${C.cur}° entre dos cajas o artefactos (criterio; verifique la regla del CNE): ponga una caja de paso.`
      ) && (out[out.length - 1].caja = t.id);
  });
  // Tuberías repetidas entre los mismos dos puntos: se juntan en una que lleva todos los circuitos
  dsTubRepetidas().forEach(g => {
    const tb = por.get(g[0].tab);
    add(
      "aviso",
      `${[...new Set(g.flatMap(t => [t.cir, ...(t.cx || [])]))].join(" y ")}${tb && tb.nom ? " de " + tb.nom : ""}: ${g.length} tuberías entre los mismos puntos`,
      g.map(t => t.id),
      "Júntelas en una sola tubería que lleve todos los circuitos (Lleva también): el cálculo aplica la Tabla 5C."
    ) && (out[out.length - 1].juntar = g.map(t => t.id).join(","));
  });
  // Tomacorrientes sin conductor de protección marcado
  const sinT = tubs.filter(
    t =>
      t.cond &&
      !t.cond.t &&
      [t.c0, t.c1].some(id => por.get(id) && DS_CAT[por.get(id).k] && DS_CAT[por.get(id).k].g === "Tomacorrientes")
  );
  add(
    "aviso",
    s(
      sinT.length,
      "tubería de tomacorrientes sin conductor de protección",
      "tuberías de tomacorrientes sin conductor de protección"
    ),
    sinT.map(e => e.id),
    "Marque la tierra (T) en sus conductores."
  );
  // Encendidos
  const luz = new Map(),
    intr = new Map();
  D.els.forEach(e => {
    if (!e.enc || !dsConEnc(e)) return;
    const m = dsEsInt(e) ? intr : luz;
    // Un interruptor doble o triple enciende cada letra de sus teclas
    dsLetras(e).forEach(l => (m.get(l) || m.set(l, []).get(l)).push(e));
  });
  luz.forEach((l, k) => {
    if (!intr.has(k))
      add(
        "aviso",
        `Encendido «${k}» sin interruptor`,
        l.map(e => e.id),
        `Ponga la letra «${k}» al interruptor que enciende estas luminarias.`
      );
  });
  intr.forEach((l, k) => {
    if (!luz.has(k))
      add(
        "info",
        `Interruptor «${k}» sin luminarias`,
        l.map(e => e.id),
        `Ninguna luminaria tiene la letra «${k}».`
      );
  });
  // Tableros
  D.els.forEach(tb => {
    if (tb.k !== "tab" || !dsVis(tb) || tb.gen) return;
    if (!tb.nc)
      return add(
        "aviso",
        `${tb.nom || "Tablero"} sin circuitos`,
        [tb.id],
        "Doble clic en el tablero para definir sus circuitos."
      );
    // Salidas con tubería (por cualquiera de sus puntas); una juntada lleva el suyo y los de «Lleva también»
    const usados = new Set(tubs.filter(t => t.c0 === tb.id || t.c1 === tb.id).flatMap(t => [t.cir, ...(t.cx || [])])),
      libres = dsSalidasTab(tb)
        .filter(o => !usados.has(o.n))
        .map(o => o.n);
    if (libres.length)
      add(
        "info",
        `${tb.nom || "Tablero"}: ${libres.join(", ")} sin tubería`,
        [tb.id],
        "Salidas del tablero que aún no tienen tubería (o reservas)."
      );
  });
  // Tuberías sin conductores indicados
  const sinCond = tubs.filter(t => !t.cond);
  add(
    "info",
    s(sinCond.length, "tubería sin conductores indicados", "tuberías sin conductores indicados"),
    sinCond.map(e => e.id),
    "Clic en el medio de la tubería para elegir sus conductores."
  );
  dpVerificar(add);
  // Reglas de seguridad del CNE-Utilización por ambiente (baños, lavandería, escaleras, circuitos independientes)
  dpVerifNorma(add);
  // Datos para el cálculo: salidas sin potencia o sin recorrido, circuitos mezclados, tableros que no coinciden
  dcAvisos().forEach(a => {
    if (a.t === "info") return;
    // Un tablero que no está en el cálculo deja sus salidas sin calcular: es un aviso, con su botón «Renombrar»
    add(a.t === "error" || a.k === "nom" ? "aviso" : "info", a.m, a.ids.length ? a.ids : ["-"], DC_AYUDA[a.k] || "") &&
      a.ren &&
      (out[out.length - 1].ren = { id: a.ids[0], nom: a.ren });
  });
  // Primero lo de seguridad, luego los avisos y al final las notas
  const ord = { seg: 0, aviso: 1, info: 2 };
  return out.sort((a, b) => ord[a.nivel] - ord[b.nivel]);
}
const REV_VW = ventanaMovil(document.querySelector("#revDlg .vw"), "jmg-electric-revision", {
  w: 620,
  h: 520,
  minW: 420,
  minH: 280
});
let REV_L = [];
function revAbrir() {
  if (!dsD()) return;
  $("revDlg").hidden = false;
  vwFondo();
  REV_VW.abrir();
  revRender();
  plSobreDibujar();
}
function revCerrar() {
  $("revDlg").hidden = true;
  vwFondo();
  plSobreDibujar();
}
/* Duchas y tinas del plano, al final de la revisión: de dónde salen (marcadas a mano o reconocidas por su bloque o su
   capa), con «Ver» y «Quitar». Desde ellas se miden las distancias del baño (CNE-U 150-702(14), 150-700(13), 170-326) */
function revDuchas() {
  const du = dpDuchas();
  if (!du.length) return "";
  return (
    `<div class="rev-sub">Duchas y tinas del plano (${du.length}) · desde ellas se miden las distancias del baño</div>` +
    du
      .map((u, i) => {
        const amb = dpAmbienteDe((u.caja[0] + u.caja[2]) / 2, (u.caja[1] + u.caja[3]) / 2);
        return `<div class="rev-it info"><i>▭</i><span>Ducha o tina ${i + 1}${amb ? " · " + esc(amb) : ""}<small>${u.m ? "Marcada a mano" : "Reconocida por " + esc(u.por)}</small></span><span class="pla-b"><button type="button" class="vw-btn" data-revdq="${u.e}" title="Ya no se toma como ducha o tina">Quitar</button><button type="button" class="vw-btn" data-revdv="${u.e}" title="Muestra la ducha o tina en el plano">Ver</button></span></div>`;
      })
      .join("")
  );
}
function revRender() {
  if ($("revDlg").hidden) return;
  const C = dsCrit();
  $("revSal").value = C.sal;
  $("revCur").value = C.cur;
  $("revDuc").value = C.duc;
  REV_L = dsVerificar();
  const av = REV_L.filter(o => o.nivel === "aviso").length,
    sg = REV_L.filter(o => o.nivel === "seg").length;
  $("revLista").innerHTML = REV_L.length
    ? REV_L.map(
        (o, i) =>
          `<div class="rev-it ${o.nivel}"><i>${o.nivel === "seg" ? "⛔" : o.nivel === "aviso" ? "⚠" : "ℹ"}</i><span>${o.nivel === "seg" ? '<em class="rev-seg">Seguridad</em>' : ""}${esc(o.t)}<small>${esc(o.d)}</small></span><span class="pla-b">${o.ren ? `<button type="button" class="vw-btn" data-revr="${i}" title="Le pone al tablero el nombre que tiene en el cálculo">Renombrar a ${esc(o.ren.nom)}</button>` : ""}${o.caja ? `<button type="button" class="vw-btn" data-revc="${o.caja}" title="Parte la tubería en el medio de su recorrido con una caja de paso">Poner caja</button>` : ""}${o.juntar ? `<button type="button" class="vw-btn" data-revj="${o.juntar}" title="Deja una sola tubería con todos los circuitos y sus conductores">Juntar</button>` : ""}<button type="button" class="vw-btn" data-revi="${i}" title="Elige y muestra estos elementos">Ver</button></span></div>`
      ).join("")
    : '<p class="rev-ok">✓ Sin observaciones: el diseño está conectado y completo.</p>';
  $("revLista").insertAdjacentHTML("beforeend", revDuchas());
  $("revNota").textContent = REV_L.length
    ? `${sg ? `${sg} de seguridad · ` : ""}${av} aviso${av === 1 ? "" : "s"} · ${REV_L.length - av - sg} nota${REV_L.length - av - sg === 1 ? "" : "s"}`
    : "";
}
$("revDlg").addEventListener("click", e => {
  if (e.target.id === "revDlg") return revCerrar();
  const b = e.target.closest("[data-rev]"),
    v = e.target.closest("[data-revi]");
  if (b && b.dataset.rev === "cerrar") return revCerrar();
  const rn = e.target.closest("[data-revr]");
  if (rn) {
    const o = REV_L[+rn.dataset.revr],
      tb = dsD().els.find(x => x.id === o.ren.id);
    if (tb) {
      tb.nom = o.ren.nom;
      edCambio();
      toast(`Tablero renombrado a ${o.ren.nom}: sus circuitos entran al cálculo`);
    }
    return revRender();
  }
  const pj = e.target.closest("[data-revj]");
  if (pj) {
    dsJuntarTubs(pj.dataset.revj.split(","));
    return revRender();
  }
  const dq = e.target.closest("[data-revdq]");
  if (dq) {
    dpMarcarDucha([+dq.dataset.revdq], false);
    edCambio();
    toast("Ya no se toma como ducha o tina");
    revRender();
    return plSobreDibujar();
  }
  const dv = e.target.closest("[data-revdv]"),
    du = dv && dpDuchas().find(u => u.e === +dv.dataset.revdv);
  if (du) {
    revCerrar();
    DP_VER_DUCHAS = true;
    DS_SEL.clear();
    PL_ASEL.clear();
    PL_ASEL.add(du.e);
    const [x0, y0, x1, y1] = du.caja,
      m = Math.max(x1 - x0, y1 - y0, 2 / EPL.f) * 0.8;
    plVer(x0 - m, y0 - m, x1 + m, y1 + m);
    edProps();
    return plSobreDibujar();
  }
  const pc = e.target.closest("[data-revc]");
  if (pc) {
    dpPonerCaja(pc.dataset.revc);
    return revRender();
  }
  if (b && b.dataset.rev === "max") return REV_VW.maximizar();
  if (v) {
    const o = REV_L[+v.dataset.revi];
    revCerrar();
    DS_SEL.clear();
    PL_ASEL.clear();
    o.ids.forEach(id => DS_SEL.add(id));
    const bb = dsSel().map(dsBBox);
    if (bb.length) {
      const x0 = Math.min(...bb.map(q => q[0])),
        y0 = Math.min(...bb.map(q => q[1])),
        x1 = Math.max(...bb.map(q => q[2])),
        y1 = Math.max(...bb.map(q => q[3])),
        m = Math.max(x1 - x0, y1 - y0, 2 / EPL.f) * 0.35;
      plVer(x0 - m, y0 - m, x1 + m, y1 + m);
    }
    edProps();
    plSobreDibujar();
  }
});
$("revDlg").addEventListener("change", e => {
  if (!["revSal", "revCur", "revDuc"].includes(e.target.id)) return;
  const D = dsD(),
    C = dsCrit();
  D.crit = {
    sal: Math.max(1, Math.min(100, Math.round(+$("revSal").value) || C.sal)),
    cur: Math.max(90, Math.min(720, +$("revCur").value || C.cur)),
    duc: Math.max(0, Math.min(3, parseFloat(String($("revDuc").value).replace(",", ".")) || C.duc))
  };
  edCambio();
  revRender();
});
$("revDlg").addEventListener("keydown", e => {
  if (e.key === "Escape") {
    e.preventDefault();
    revCerrar();
  }
  e.stopPropagation();
});
