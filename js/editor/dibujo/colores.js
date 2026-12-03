/* EDITOR DE DISEÑO · COLORES DE CIRCUITOS
   Pestaña «Colores de circuitos» del Administrador de capas (js/editor/plano/capas.js): el color de cada circuito de cada
   tablero, con su muestra sobre el fondo de AutoCAD y sobre papel, paletas para aplicar de una vez y los mismos colores
   en todos los tableros. Se guardan con el proyecto (EPL.dis.colCir, «tablero|circuito» → color, y EPL.dis.color, con
   qué se colorea el diseño) y los usan el editor, la lámina y el DXF (dsColCir y plColorDis). El color propio de un
   elemento manda sobre el de su circuito: la pestaña dice cuántos hay y permite quitarlos. */
const CC_PAL = {
  vivos: [
    "Vivos (fondo negro de AutoCAD)",
    [
      "#ff4d4d",
      "#ffd400",
      "#3ddc3d",
      "#00d5ff",
      "#6f9bff",
      "#ff5cf4",
      "#ff9a1f",
      "#b4ff3c",
      "#c58bff",
      "#00e6a8",
      "#ff8fa3",
      "#e0c068"
    ]
  ],
  papel: ["Para imprimir", DS_PALC],
  bn: ["Blanco y negro", ["#000000"]]
};
// Fondos de las muestras: el del espacio modelo de AutoCAD y el papel
const CC_ACAD = "#212830";
let CC_TAB = "";
// Razón de contraste entre dos colores (1 a 21)
function ccContraste(a, b) {
  const l = h =>
      plRgb(h)
        .map(v => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
        .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0),
    [x, y] = [l(a), l(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
// Color que sale en AutoCAD y en papel (los mismos que dibuja el editor con cada fondo)
function ccComo(hex, dxf) {
  const o = PL_OSCURO,
    d = PL_DXF;
  PL_OSCURO = false;
  PL_DXF = dxf;
  try {
    const h = plColorDis(hex);
    // Negro en AutoCAD: es el color 7, que se ve blanco sobre el fondo oscuro
    return dxf && plRgb(h).every(v => v < 60) ? "#ffffff" : h;
  } finally {
    PL_OSCURO = o;
    PL_DXF = d;
  }
}
const ccTableros = () =>
  dsD()
    .els.filter(e => e.k === "tab" && e.nc)
    .sort((a, b) => String(a.nom || "").localeCompare(String(b.nom || ""), "es", { numeric: true }));
// Pone el color de un circuito y colorea el diseño por circuito
function ccPoner(tab, cir, hex) {
  const D = dsD();
  D.colCir = { ...(D.colCir || {}), [`${tab}|${cir}`]: hex };
  D.color = "cir";
}
function ccRender() {
  const D = dsD(),
    T = ccTableros(),
    L = T.filter(t => !CC_TAB || t.id === CC_TAB);
  if (!T.length) {
    $("ccLista").innerHTML =
      '<p class="cc-vacio">Ponga un tablero y defina sus circuitos (doble clic en el tablero).</p>';
    return;
  }
  $("ccModo").value = dsModoCol();
  $("ccTab").innerHTML =
    '<option value="">Todos los tableros</option>' +
    T.map(t => `<option value="${t.id}"${t.id === CC_TAB ? " selected" : ""}>${esc(t.nom || "Tablero")}</option>`).join(
      ""
    );
  $("ccIgual").disabled = T.length < 2 || !CC_TAB;
  $("ccIgual").textContent = CC_TAB
    ? `Usar los de ${(T.find(t => t.id === CC_TAB) || {}).nom || "este"} en todos`
    : "Usar los mismos en todos";
  // Colores propios y cuántos elementos tiene cada circuito
  const n = new Map(),
    pr = new Map();
  D.els.forEach(e => {
    if (!e.cir || (e.t !== "sim" && e.t !== "tub")) return;
    const k = `${e.tab || ""}|${e.cir}`;
    n.set(k, (n.get(k) || 0) + 1);
    if (e.col) pr.set(k, (pr.get(k) || 0) + 1);
  });
  const tot = [...pr.values()].reduce((s, v) => s + v, 0);
  $("ccPropios").hidden = !tot;
  $("ccPropios").textContent = `Quitar los colores propios (${tot})`;
  const mu = (bg, c, t) =>
    `<span class="cc-mu" style="background:${bg}"><i style="background:${c}"></i><b style="color:${c}">${t}</b></span>`;
  $("ccLista").innerHTML = L.map(tb => {
    const S = dsSalidasTab(tb).map(o => ({ ...o, col: dsColCir(o.n, tb.id) }));
    return (
      `<section class="cc-t"><h4>${esc(tb.nom || "Tablero")}<small>${S.length} circuitos</small></h4>` +
      `<table><thead><tr><th>Circuito</th><th>Color</th><th>En AutoCAD</th><th>En papel</th><th class="n">Elementos</th><th></th></tr></thead><tbody>` +
      S.map(o => {
        const k = `${tb.id}|${o.n}`,
          a = ccComo(o.col, true),
          p = ccComo(o.col, false),
          ig = S.find(x => x.n !== o.n && x.col === o.col),
          av =
            ccContraste(a, CC_ACAD) < 3
              ? "Se distingue poco en AutoCAD"
              : ig && plRgb(o.col).some(v => v > 59)
                ? `Igual que ${ig.n}`
                : "";
        return `<tr><td><b>${o.n}</b>${o.d ? `<small>${esc(o.d)}</small>` : ""}</td><td><input type="color" data-ccc="${k}" value="${o.col}" aria-label="Color de ${o.n}"></td><td>${mu(CC_ACAD, a, o.n)}</td><td>${mu("#ffffff", p, o.n)}</td><td class="n">${n.get(k) || 0}</td><td class="cc-ac">${av ? `<span class="cc-av">⚠ ${av}</span>` : ""}${pr.get(k) ? `<button type="button" class="vw-btn" data-ccp="${k}" title="Elementos con un color puesto a mano: no siguen al circuito">${pr.get(k)} con color propio · quitar</button>` : ""}${(D.colCir || {})[k] ? `<button type="button" class="vw-btn" data-ccr="${k}" title="Vuelve al color automático">Automático</button>` : ""}</td></tr>`;
      }).join("") +
      "</tbody></table></section>"
    );
  }).join("");
}
function ccCambio() {
  edCambio();
  dsCinta();
  plDibujar();
  ccRender();
}
$("capasDlg").addEventListener("change", e => {
  const D = dsD(),
    t = e.target;
  if (t.matches("[data-ccc]")) {
    const [tab, cir] = t.dataset.ccc.split("|");
    if (/^#[0-9a-f]{6}$/i.test(t.value)) ccPoner(tab, cir, t.value.toLowerCase());
    return ccCambio();
  }
  if (t.id === "ccTab") {
    CC_TAB = t.value;
    return ccRender();
  }
  if (t.id === "ccModo") {
    D.color = t.value;
    return ccCambio();
  }
  if (t.id === "ccPal") {
    const P = (CC_PAL[t.value] || [])[1];
    t.value = "";
    if (!P) return;
    ccTableros()
      .filter(tb => !CC_TAB || tb.id === CC_TAB)
      .forEach(tb => dsSalidasTab(tb).forEach((o, i) => ccPoner(tb.id, o.n, P[i % P.length])));
    ccCambio();
    toast("Colores aplicados · Ctrl+Z para deshacer");
  }
});
$("capasDlg").addEventListener("click", e => {
  const D = dsD(),
    t = e.target.closest("[data-cct]"),
    p = e.target.closest("[data-ccp]"),
    r = e.target.closest("[data-ccr]"),
    b = e.target.closest("[data-cc]");
  if (t) return caPestana(t.dataset.cct);
  const quitar = f => {
    let k = 0;
    D.els.forEach(el => {
      if (!el.col || !el.cir || (el.t !== "sim" && el.t !== "tub") || !f(el)) return;
      delete el.col;
      k++;
    });
    ccCambio();
    toast(`${k} elemento${k === 1 ? "" : "s"} sin color propio · Ctrl+Z para deshacer`);
  };
  if (p) return quitar(el => `${el.tab || ""}|${el.cir}` === p.dataset.ccp);
  if (r) {
    D.colCir = { ...D.colCir };
    delete D.colCir[r.dataset.ccr];
    if (!Object.keys(D.colCir).length) delete D.colCir;
    return ccCambio();
  }
  if (!b || b.disabled) return;
  if (b.dataset.cc === "propios") return quitar(() => true);
  if (b.dataset.cc === "auto") {
    Object.keys(D.colCir || {}).forEach(k => (!CC_TAB || k.startsWith(CC_TAB + "|")) && delete D.colCir[k]);
    if (D.colCir && !Object.keys(D.colCir).length) delete D.colCir;
    return ccCambio();
  }
  if (b.dataset.cc === "igual" && CC_TAB) {
    const c = new Map(dsSalidasTab(ccTableros().find(x => x.id === CC_TAB)).map(o => [o.n, dsColCir(o.n, CC_TAB)]));
    ccTableros().forEach(tb => dsSalidasTab(tb).forEach(o => c.has(o.n) && ccPoner(tb.id, o.n, c.get(o.n))));
    ccCambio();
    toast("Los mismos colores en todos los tableros");
  }
});
