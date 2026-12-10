/* Capturas del manual («npm run manual-capturas»): abre la plataforma en Chrome sin ventana, diseña la vivienda de
   ejemplo (manual/plano-ejemplo.dxf) y guarda en manual/img las pantallas de la guía paso a paso, con números rojos
   sobre lo que explica el texto. Con un nombre («npm run manual-capturas -- g-potencias»), solo esa captura. */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { abrirApp, esperar, raiz } from "./chrome.mjs";
import { imagenCompartir } from "./imagen-compartir.mjs";

const { cdp, ev, cerrar } = await abrirApp();
const SOLO = process.argv[2] || "";
await cdp("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1.4, mobile: false });
await esperar(1200);

/* Captura con marcas: [[selector o [x, y], número]…]. El número va en la esquina superior izquierda del elemento.
   recorte: [x, y, ancho, alto] en píxeles de la pantalla */
async function foto(nombre, marcas = [], recorte) {
  if (SOLO && SOLO !== nombre) return;
  await esperar(500);
  await ev(`(() => {
    document.querySelectorAll("#toast, .toast").forEach(t => (t.style.display = "none"));
    ${JSON.stringify(marcas)}.forEach(([s, n]) => {
      let x, y;
      if (Array.isArray(s)) [x, y] = s;
      else {
        const e = [...document.querySelectorAll(s)].find(q => q.getBoundingClientRect().width);
        if (!e) throw new Error("No está: " + s);
        const r = e.getBoundingClientRect();
        x = r.left; y = r.top;
      }
      const d = document.createElement("div");
      d.className = "marca-manual";
      d.textContent = n;
      d.style.cssText = "position:fixed;z-index:99999;width:24px;height:24px;border-radius:50%;background:#d81b1b;color:#fff;border:2px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,.5);font:700 13px/20px Arial;text-align:center;box-sizing:border-box;left:" + Math.max(2, x - 20) + "px;top:" + Math.max(2, y - 14) + "px";
      document.body.appendChild(d);
    });
    return 1;
  })()`);
  const s = await cdp("Page.captureScreenshot", {
    format: "jpeg",
    quality: 86,
    ...(recorte ? { clip: { x: recorte[0], y: recorte[1], width: recorte[2], height: recorte[3], scale: 1 } } : {})
  });
  writeFileSync(join(raiz, "manual", "img", nombre + ".jpg"), Buffer.from(s.result.data, "base64"));
  await ev(
    `document.querySelectorAll(".marca-manual").forEach(x => x.remove()); document.querySelectorAll("#toast, .toast").forEach(t => (t.style.display = "")); 1`
  );
  console.log("✔", nombre);
}
const cinta = t => ev(`document.querySelector('#editor [data-tab-e="${t}"]').click(); 1`);

// Proyecto: vivienda de 12 × 9 m, calculada con el diseño
await ev(`(() => {
  document.querySelectorAll(".welcome, #acceso").forEach(x => (x.hidden = true));
  document.body.classList.remove("sin-acceso", "wl-open");
  cargarEjemplo("uni");
  const p = { p_nombre: "Mi primera vivienda", p_prop: "Familia de ejemplo", p_ubic: "Arequipa, Perú", p_proy: "Proyectista de ejemplo", calPlano: "1" };
  Object.entries(p).forEach(([k, v]) => cambiarDato(k, v));
  pisos.length = 0; cargas.length = 0;
  calcularAhora();
  return 1;
})()`);
await esperar(700);
await ev(
  "abrirWS(); document.querySelector('[data-tab-r=\"diseno\"]').click(); document.querySelector('#ws > .ap-ribbon [data-pl=\"editor\"]').click(); 1"
);
await esperar(500);
await ev("document.querySelectorAll('.welcome, #acceso').forEach(x => (x.hidden = true)); 1");
await foto("g-abrir", [['#editor [data-pl="abrir"]', 1]]);
await cdp("DOM.enable");
const doc = await cdp("DOM.getDocument", {});
const q = await cdp("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: "#plArchivo" });
await cdp("DOM.setFileInputFiles", { nodeId: q.result.nodeId, files: [join(raiz, "manual", "plano-ejemplo.dxf")] });
for (let i = 0; i < 80 && !(await ev("!!PL_MOD && $('plCarga').hidden")); i++) await esperar(100);
await ev("document.querySelectorAll('.welcome, #acceso').forEach(x => (x.hidden = true)); plAjustar(); 1");
await foto("g-editor", [
  ["#editor .ed-ribbon", 1],
  ["#plLado", 2],
  [[560, 330], 3],
  ["#edProp", 4],
  ['[data-ed="aceptar"]', 5],
  ["#edAvance, #plEstadoU", 6]
]);

// Planta y ambientes
await ev(
  `(() => { EPL.plantas = [{ n: "1er piso", x0: -1.6, y0: -1.4, x1: 12.6, y1: 9.6 }]; plPreparar(); edCambio(); return 1; })()`
);
await foto("g-planta", [
  ['#editor [data-pl="planta"]', 1],
  ["#plPlantas", 2]
]);
await ev("ambAbrir(); document.querySelector('#ambDlg [data-am=\"detectar\"]').click(); 1");
await esperar(500);
for (let i = 0; i < 100 && (await ev("AM_OCUP")); i++) await esperar(100);
await foto("g-ambientes", [['#ambDlg [data-am="detectar"]', 1]]);
await ev("ambCerrar(); 1");

// Diseño automático: tipos de luminaria con su flujo, propuesta de luminarias y de tomacorrientes (sin colocarlas)
await ev(`(() => {
  dsD().lums = [{ id: "L1", n: "Panel LED 60 × 60", w: 36, lm: 3600 }, { id: "L2", n: "Downlight LED", w: 18, lm: 1800, sep: 1.2 }];
  edCambio(); lcAbrir(); return 1;
})()`);
await esperar(500);
await foto("g-colocar-lum", [
  ["#lcModo", 1],
  ["#lcLista .lc-fila:not(.il-cab) input", 2],
  ["#lcLista select", 3],
  ["#lcLista .lc-mat", 4],
  ['#lcDlg [data-lc="ver"]', 5],
  ['#lcDlg [data-lc="colocar"]', 6]
]);
await ev(`document.querySelector('#lcDlg [data-lc="ver"]').click(); 1`);
await esperar(500);
await foto("g-colocar-lum-ver", [["#plCmd", 1]]);
await ev("LC.pedido('N'); LC.cerrar(false); ctAbrir(); 1");
await esperar(500);
await foto("g-colocar-tomas", [
  ["#ctModo", 1],
  ["#ctLista .ct-fila:not(.il-cab) input", 2],
  ["#ctCuenta", 3],
  ['#ctDlg [data-ct="ver"]', 4],
  ['#ctDlg [data-ct="colocar"]', 5]
]);
await ev(`document.querySelector('#ctDlg [data-ct="ver"]').click(); 1`);
await esperar(500);
await foto("g-colocar-tomas-ver", [["#plCmd", 1]]);
await ev("CT.pedido('N'); CT.cerrar(false); plAjustar(); 1");

// Tablero y artefactos
await ev(`(() => {
  const s = (k, x, y, r, cir, o = {}) => dsAgregar({ t: "sim", k, x, y, r, capa: dsCapa(DS_SIS[DS_CAT[k].s].capa).n, ...(cir ? { cir, tab: TB } : {}), ...o });
  window.TB = dsAgregar({ t: "sim", k: "tab", x: 6.24, y: 1.5, r: 90, capa: "E-TABLEROS", nom: "TG", nc: 7, cd: ["Alumbrado sala y cocina", "Alumbrado dormitorios", "Tomacorrientes sala", "Tomacorrientes dormitorios", "Tomacorrientes cocina", "Lavandería", "Terma"], ct: ["al", "al", "tg", "tg", "tc", "tc", "esp"] }).id;
  window.A = {
    med: s("med", 4.3, -0.33, 0),
    l: [[1.6, 2], [4.4, 2.1], [1.6, 4.3], [4.4, 4.4]].map(([x, y]) => s("luz", x, y, 0, "C-1", { enc: "a" })),
    lc: s("luz", 1.9, 6.6, 0, "C-1", { enc: "b" }), ll: s("luz", 5.15, 7.4, 0, "C-1", { enc: "c" }),
    d1: s("luz", 8.6, 1.8, 0, "C-2", { enc: "d" }), d2: s("luz", 7.9, 7.6, 0, "C-2", { enc: "e" }),
    ba: s("luz", 10.7, 7.3, 0, "C-2", { enc: "f" }), pa: s("luz", 8.6, 4.75, 0, "C-2", { enc: "g" }),
    ia: s("int", 6.2, 0.5, 90, "C-1", { enc: "a" }), ib: s("int", 2.3, 5.75, 90, "C-1", { enc: "b" }), ic: s("int", 4.05, 6.4, 0, "C-1", { enc: "c" }),
    id: s("int", 8.15, 3.75, 270, "C-2", { enc: "d" }), ie: s("int", 8.2, 5.35, 90, "C-2", { enc: "e" }), if: s("int", 11.2, 5.35, 90, "C-2", { enc: "f" }), ig: s("int", 6.75, 5.0, 0, "C-2", { enc: "g" }),
    t1: s("toma", 0.32, 1.1, 0, "C-3"), t2: s("toma", 0.32, 4.4, 0, "C-3"), t3: s("toma", 4.4, 0.32, 90, "C-3"),
    t4: s("toma", 11.7, 3.3, 180, "C-4"), t5: s("toma", 11.7, 0.6, 180, "C-4"), t6: s("toma", 6.8, 8.6, 0, "C-4"), t7: s("toma", 9.35, 8.5, 180, "C-4"), t8: s("tomaPA", 9.9, 6.1, 0, "C-4"),
    k1: s("toma", 0.32, 7.95, 0, "C-5"), k2: s("toma", 3.5, 8.0, 180, "C-5"), k3: s("toma", 1.2, 5.8, 90, "C-5"),
    v1: s("tomaPA", 6.2, 7.6, 180, "C-6"), te: s("terma", 5.9, 6.2, 180, "C-7", { p: 1500 })
  };
  edCambio(); plVer(-1.6, -1.4, 12.6, 9.6);
  return 1;
})()`);
await cinta("insertar");
await foto("g-insertar", [
  ['#editor [data-pl="biblio"]', 1],
  ['#editor [data-pl="col:luz"]', 2],
  ['#editor [data-pl="col:int"]', 3],
  ['#editor [data-pl="col:toma"]', 4],
  ['#editor [data-pl="col:tab"]', 5]
]);
await ev("tabAbrir(TB); 1");
// Para la foto, las luminarias dibujadas con el tipo L1 (luego vuelven a quedar sin tipo, como en la guía)
await ev(
  'window.LT0 = dsD().els.filter(e => e.k === "luz"); LT0.forEach(e => (e.lt = "L1")); edCambio(); ilAbrir(); 1'
);
await esperar(500);
await foto("g-iluminacion", [
  ['#ambDlg [data-am-tab="cal"]', 1],
  ["#ilLista .il-fila:not(.il-cab)", 2],
  ["#ilSoloMal", 3],
  ['#ambDlg [data-il="auto"]', 4],
  ['#ambDlg [data-il="par"]', 5]
]);
await ev("ambCerrar(); LT0.forEach(e => delete e.lt); edCambio(); 1");
await foto("g-tablero", [
  ["#taNom", 1],
  ["#taN", 2],
  ["#taLista .ta-mov", 3],
  ["#taLista select", 4],
  ["#taLista input", 5]
]);
await ev("tabCerrar(); $('dsVerAreas').click(); 1");

// Tuberías: de la salida del tablero a la salida más cercana, y así hasta la última
await ev(`(() => {
  const D = dsD(), tb = D.els.find(e => e.id === TB), sal = n => dsSalidasTab(tb).find(o => o.n === n).p;
  let k = 0;
  const tubo = (a, b, cir, modo, p) => {
    const cb = dsCentroCon(b), p0 = p || dsBorde(a, ...cb), p1 = dsBorde(b, p0[0], p0[1]);
    const h = modo === "piso" ? "tubP" : "tubT", capa = dsCapaPara(h);
    dsCapa(capa);
    dsAgregar({ t: "tub", pts: [...p0, ...p1], b: [DS_BUL * (k++ % 2 ? -1 : 1)], modo, capa, c0: p ? TB : a.id, c1: b.id, cir, tab: TB });
  };
  const cadena = (cir, modo, L) => L.forEach((e, i) => (i ? tubo(L[i - 1], e, cir, modo) : tubo(null, e, cir, modo, sal(cir))));
  const X = A;
  cadena("C-1", "techo", [X.l[1], X.l[0], X.l[2], X.l[3], X.lc, X.ll]);
  tubo(X.l[1], X.ia, "C-1", "techo"); tubo(X.lc, X.ib, "C-1", "techo"); tubo(X.ll, X.ic, "C-1", "techo");
  cadena("C-2", "techo", [X.d1, X.pa, X.d2, X.ba]);
  tubo(X.d1, X.id, "C-2", "techo"); tubo(X.d2, X.ie, "C-2", "techo"); tubo(X.ba, X.if, "C-2", "techo"); tubo(X.pa, X.ig, "C-2", "techo");
  cadena("C-3", "piso", [X.t3, X.t1, X.t2]);
  cadena("C-4", "piso", [X.t5, X.t4, X.t8, X.t7, X.t6]);
  cadena("C-5", "piso", [X.k3, X.k1, X.k2]);
  cadena("C-6", "piso", [X.v1]);
  cadena("C-7", "techo", [X.te]);
  dsAgregar({ t: "tub", pts: [...dsBorde(X.med, ...dsCentroCon(tb)), ...dsBorde(tb, ...dsCentroCon(X.med))], modo: "piso", capa: dsCapaPara("tubP"), c0: X.med.id, c1: TB, ali: true });
  edCambio();
  return 1;
})()`);
await cinta("dibujo");
await foto("g-tuberias", [
  ['#editor [data-pl="tubT"]', 1],
  ['#editor [data-pl="tubP"]', 2],
  ['#editor [data-pl="ruta"]', 3],
  ["#dsCirT", 4],
  ["#dsVerAreas", 5]
]);
await ev("edGuardarYa(); calcularAhora(); 1");
await esperar(900);

// Varias a la vez
await cinta("inicio");
await ev("DS_SEL.clear(); A.l.forEach(e => DS_SEL.add(e.id)); edProps(); plSobreDibujar(); 1");
await foto("g-varias", [
  [[560, 330], 1],
  ["#edPropC .ed-pt", 2]
]);
await ev(
  "DS_SEL.clear(); edProps(); plSobreDibujar(); potencias(true); document.querySelectorAll('#poTabla [data-pog]')[0].click(); 1"
);
await foto("g-potencias", [
  ["#poFil", 1],
  ["#poArbol .po-cir", 2],
  ["#poTabla [data-pog]", 3],
  ["#poTabla [data-pogv]", 4],
  ["#poPoner", 5],
  ["#poCab .vw-btn", 6],
  ["#poApply", 7]
]);
await ev(
  "potencias(false); brAbrir(); $('brTipo').value = 'luz'; $('brCir').value = TB + '|C-1'; $('brRPot').value = '18'; brRender(); 1"
);
await foto("g-reemplazar", [
  ["#brTipo", 1],
  ["#brN", 2],
  ["#brRPot", 3],
  ["#brReemplazar", 4]
]);
await ev("brCerrar(); dcAbrir(); document.querySelector('#dcNav .dc-tb').click(); 1");
await foto("g-datos", [
  ["#dcUsar", 1],
  ["#dcNav .dc-tb", 2],
  ['#dcNav [data-dct="ver"]', 3],
  ["#dcC section:not([hidden]) .dc-t", 4]
]);
await ev(
  "$('dcC').querySelector('section:not([hidden]) [data-dcv]').click(); $('dcVC').value = 'C-1'; $('dcVC').dispatchEvent(new Event('change', { bubbles: true })); 1"
);
await foto("g-ver", [
  ["#dcVT", 1],
  ["#dcVC", 2],
  ['#dcC [data-dc="ir"]', 3]
]);
await ev("dcCerrar(); revAbrir(); 1");
await foto("g-revision", [
  ["#revSal", 1],
  ["#revLista .rev-it", 2],
  ["#revLista [data-revi]", 3]
]);
await ev("revCerrar(); capasAbrir(); $('caFiltro').value = 'arq'; EPL.ocultas = ['MUEBLES']; capasRender(); 1");
await foto("g-capas", [
  ['#capasDlg [data-ca="nueva"]', 1],
  ["#caDel", 2],
  ["#caApag", 3],
  ['#caTabla [data-caf="vis"]', 4]
]);
await ev(
  "EPL.ocultas = []; $('caFiltro').value = ''; caPestana('cir'); $('ccPal').value = 'vivos'; $('ccPal').dispatchEvent(new Event('change', { bubbles: true })); 1"
);
await foto("g-colores", [
  ["#ccModo", 1],
  ["#ccPal", 2],
  ["#ccLista [data-ccc]", 3],
  ["#ccLista .cc-mu", 4],
  ["#ccIgual", 5]
]);
await ev("caPestana('capas'); capasCerrar(); 1");
await cinta("salida");
await ev("lamAbrir(); 1");
await esperar(900);
await foto("g-lamina", [
  ["#laTam", 1],
  ["#laEsc", 2],
  ["#laZona", 3],
  ["#lamDlg .vw-btn.def", 4]
]);
await ev("(() => { const d = dsD(), e = d.etq; d.etq = 'no'; window.OG_SVG = laSvg().svg; d.etq = e; })(); 1");
await ev("lamCerrar(); 1");
await cinta("revision");
await foto("g-avance", [["#editor [data-rib-e='revision']", 1]]);
await ev("edGuardarYa(); document.querySelector('[data-ed=aceptar]').click(); 1");
await esperar(900);
await ev(
  "document.querySelectorAll('.welcome:not([hidden]) .vw-btn.def').forEach(b => b.click()); calcularAhora(); abrirWS(); verVista('resumen'); 1"
);
await esperar(700);
await ev("window.OG_R = vivoDatos(LAST); 1");
await foto("g-resultados", [
  ["#exTree", 1],
  ["#apDoc", 2],
  [".ap-status", 3]
]);
await ev("parametros(true); document.querySelector('[data-ppt=cond]').click(); 1");
await esperar(400);
await foto("g-parametros", [
  ["#ppBus", 1],
  ["#ppTabs [aria-selected=true]", 2],
  ["#ppBody .pp-tag", 3],
  ["#ppBody .pp-c-pie", 4],
  ["#ppImp", 5],
  ["#ppApply", 6]
]);
await ev("parametros(false); materiales(true); 1");
await foto("g-materiales", [
  ["#mtMain .mt-op", 1],
  ["#mtMain .mt-tab", 2],
  ["#mtRes", 3],
  ["#mtApply", 4]
]);
await ev("materiales(false); verVista('detalles'); 1");
await esperar(500);
await foto("g-detalles");
// Pantallas de la parte II
for (const v of ["resumen", "cuadro", "alturas", "tableros", "unifilar"]) {
  await ev(`verVista("${v}"); 1`);
  await esperar(600);
  await foto("g-" + v);
  if (v === "unifilar") await ev("window.OG_UNI = document.querySelector('#apDoc svg').outerHTML; 1");
}
await ev("pdfDialogo(true); 1");
await foto("g-pdf");
await ev("pdfDialogo(false); dxfDialogo(true); 1");
await foto("g-dxf");
await ev(
  "dxfDialogo(false); cargarEjemplo('uni'); verVista('demanda'); $('add_pisos').click(); calcularAhora(); datosProyecto(true, 'pis'); 1"
);
await esperar(500);
await foto("g-pisos");
await ev("datosProyecto(false); 1");
if (!SOLO || SOLO === "g-inicio") {
  await ev("guardarAhora && guardarAhora(); 1");
  for (const [m, n, u] of [
    ["multi", "Edificio multifamiliar Los Pinos", "Cayma, Arequipa"],
    ["com", "Oficinas administrativas", "Yanahuara, Arequipa"]
  ]) {
    await ev(
      `(() => { cargarEjemplo(${JSON.stringify(m)}); cambiarDato("p_nombre", ${JSON.stringify(n)}); cambiarDato("p_ubic", ${JSON.stringify(u)}); calcularAhora(); return 1; })()`
    );
    await esperar(500);
    await ev("guardarAhora && guardarAhora(); 1");
    await esperar(400);
  }
}
await ev("cerrarWS(); setTab('inicio'); scrollTo(0, 0); 1");
await esperar(800);
await foto("g-inicio");
await ev("asistente(true, 'uni'); 1");
await foto("g-asistente", [
  ["#wizard .wz-mode", 1],
  ["#wizard .wz-flujo .wz-mode", 2],
  ["#wz_nombre", 3]
]);
// Imagen que se ve al compartir el enlace (og.png): no lleva la versión, para que no quede desactualizada
if (!SOLO || SOLO === "og") {
  await cdp("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  await ev(imagenCompartir);
  await esperar(1200);
  const s = await cdp("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(raiz, "og.png"), Buffer.from(s.result.data, "base64"));
  console.log("✔ og.png");
}
cerrar();
process.exit(0);
