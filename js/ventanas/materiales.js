/* MATERIALES DEL METRADO
   Ventana (cinta: Resultados › Materiales, o el botón de la vista Metrado) para elegir con qué materiales se
   describen las partidas del metrado, del presupuesto y de las especificaciones del expediente: cajas de salida y de
   paso (fierro galvanizado o PVC), tuberías (PVC-SAP o PVC-SEL), gabinetes de los tableros y tomacorrientes. Son
   criterio del proyectista y no cambian el cálculo. Cada material es una tarjeta con su descripción y, debajo, cómo
   quedan las partidas del metrado con lo elegido (vista previa). Los datos son los campos del grupo «Materiales» de
   Parámetros (fs-p-mat de index.html, KEYS del proyecto): los cambios quedan pendientes (MT_PEND) hasta «Aplicar» o
   «Aceptar», y se escriben con cambiarDato(), como en la ventana Parámetros. Los textos del metrado están en
   MAT_TXT (js/resultados/metrado.js). */
let MT_PEND = null;
const MT_VW = ventanaMovil(document.querySelector("#mtDlg .vw"), "jmg-electric-materiales", {
  w: 1040,
  h: 640,
  minW: 760,
  minH: 420
});
/* Cada grupo: su campo, su título, dónde se usa, las partidas del metrado que describe (por su ítem) y las opciones,
   cada una con su muestra (sw: color de la tarjeta) y una nota de uso (criterio de práctica, no de la norma) */
const MT_GRUPOS = [
  {
    k: "matCajaSal",
    t: "Cajas de salida",
    u: "Salidas de alumbrado (octogonal 100 × 40 mm), tomacorrientes, interruptores y fuerza (rectangular 100 × 55 × 50 mm)",
    p: x => /^OE\.5\.2\.1\./.test(x.cod) && !/Caja de paso/.test(x.desc),
    o: [
      {
        v: "fg",
        n: "Fierro galvanizado",
        sw: "metal",
        d: "Pesada; resiste el golpe y la vibración del vaciado. La práctica usual para empotrar en losas y muros de concreto."
      },
      {
        v: "pvc",
        n: "PVC",
        sw: "pvc",
        d: "Liviana, más económica y sin corrosión. Usual en muros de albañilería, tabiquería seca (drywall) y ambientes húmedos."
      }
    ]
  },
  {
    k: "matCajaPaso",
    t: "Cajas de paso",
    u: "Cuadradas de 100 × 100 × 50 mm en los recorridos de las tuberías",
    p: x => /Caja de paso/.test(x.desc),
    o: [
      { v: "fg", n: "Fierro galvanizado", sw: "metal", d: "Para losas y muros de concreto, o donde quedan expuestas." },
      { v: "pvc", n: "PVC", sw: "pvc", d: "Para muros de albañilería y tabiquería, con tuberías de PVC." }
    ]
  },
  {
    k: "matTubo",
    t: "Tuberías",
    u: "Tuberías de los circuitos y alimentadores, con sus curvas y uniones",
    p: x => /^OE\.5\.2\.2\./.test(x.cod),
    o: [
      {
        v: "sap",
        n: "PVC-SAP (pesada)",
        sw: "sap",
        d: "Pared gruesa; para losas y pisos, donde recibe el peso del concreto y el tránsito de la obra."
      },
      {
        v: "sel",
        n: "PVC-SEL (liviana)",
        sw: "sel",
        d: "Pared delgada y más económica; para muros y tabiques. Verifique que la acepten en losas el proyecto y la supervisión."
      }
    ]
  },
  {
    k: "matTab",
    t: "Gabinetes de los tableros de distribución",
    u: "Tableros de la vivienda, de cada departamento y de servicios generales (el de cada tablero también se elige en su ficha)",
    p: x => /^OE\.5\.2\.[67]\./.test(x.cod) && !/Tablero general TG/.test(x.desc),
    o: [
      {
        v: "auto",
        n: "PVC y metálico",
        sw: "mixto",
        d: "PVC empotrable con tapa transparente hasta 24 polos; metálico en el TSG y en los de más polos."
      },
      {
        v: "pvc",
        n: "PVC donde se pueda",
        sw: "pvc",
        d: "PVC hasta 24 polos, también el TSG; metálico en los de más polos (no hay de PVC de catálogo)."
      },
      {
        v: "metal",
        n: "Metálico",
        sw: "metal",
        d: "Todos metálicos, con puerta, chapa y mandil: más robustos, para locales comerciales y áreas comunes."
      }
    ]
  },
  {
    k: "matToma",
    t: "Tomacorrientes",
    u: "Aparatos de los tomacorrientes (complementos del metrado)",
    p: x => /^C\./.test(x.cod) && /Tomacorriente/.test(x.desc),
    o: [
      { v: "doble", n: "Dobles", sw: "toma2", d: "Dos tomas por salida con toma de tierra, 16 A, 250 V: lo usual." },
      { v: "simple", n: "Simples", sw: "toma1", d: "Una toma por salida con toma de tierra, 16 A, 250 V." }
    ]
  }
];
// Materiales que no se eligen aquí: dónde se fijan
const MT_FIJOS = [
  ["Tablero general del edificio", "Metálico, con interruptor en caja moldeada y barras de cobre (siempre)"],
  ["Conductores", "Según el tipo de cable: Parámetros › Conductores"],
  ["Pozo de puesta a tierra", "Varilla, conector, caja y tratamiento: Parámetros › Tierra y metrado"],
  ["Luminarias", "LED, según el cálculo de iluminación y los tipos de luminaria del diseño"]
];
const mtValor = k => (k in (MT_PEND || {}) ? MT_PEND[k] : $(k).value);
function materiales(abrir) {
  if (!abrir) {
    MT_PEND = null;
    $("mtDlg").hidden = true;
    vwFondo();
    return;
  }
  if (DESACT) calcularAhora();
  if (!LAST) return toast("Complete los datos para elegir los materiales del metrado");
  MT_PEND = {};
  $("mtDlg").hidden = false;
  vwFondo();
  MT_VW.abrir();
  mtRender();
}
// Muestra de un material: un cuadrito con su color y textura (CSS)
const mtMuestra = sw => `<i class="mt-sw mt-sw-${sw}" aria-hidden="true"></i>`;
function mtRender() {
  if (!MT_PEND) return;
  const hay = Object.keys(MT_PEND).length,
    r = (hay && previaCampos(MT_PEND)) || LAST,
    M = metrado(r),
    M0 = hay ? metrado(LAST) : M,
    antes = new Set(M0.filter(x => !x.sec).map(x => x.desc));
  $("mtMain").innerHTML = MT_GRUPOS.map(g => {
    const v = mtValor(g.k),
      filas = M.filter(x => !x.sec && g.p(x)),
      mod = g.k in MT_PEND;
    return `<section class="mt-g${mod ? " mod" : ""}"><header><div><h3>${esc(g.t)}</h3><p>${esc(g.u)}</p></div>${mod ? '<span class="mt-pend">Por aplicar</span>' : ""}</header>
      <div class="mt-ops" role="radiogroup" aria-label="${esc(g.t)}">${g.o
        .map(
          o =>
            `<button type="button" role="radio" class="mt-op${o.v === v ? " on" : ""}" aria-checked="${o.v === v}" data-mt="${g.k}" data-mv="${o.v}">${mtMuestra(o.sw)}<span><b>${esc(o.n)}</b><small>${esc(o.d)}</small></span></button>`
        )
        .join("")}</div>
      ${
        filas.length
          ? `<table class="mt-tab"><thead><tr><th>Ítem</th><th>Así queda en el metrado</th><th>Cant.</th></tr></thead><tbody>${filas
              .map(
                x =>
                  `<tr${antes.has(x.desc) ? "" : ' class="nuevo"'}><td>${esc(x.cod)}</td><td>${esc(x.desc)}</td><td>${fmt(x.cant, 0)} ${esc(x.und)}</td></tr>`
              )
              .join("")}</tbody></table>`
          : '<p class="mt-vacio">El proyecto no tiene partidas de este grupo.</p>'
      }</section>`;
  }).join("");
  // Resumen: lo elegido, lo fijo y las partidas que quedan sin precio unitario
  const sinPrecio = M.filter(x => !x.sec && MT_GRUPOS.some(g => g.p(x)) && (PRESU.p[x.desc] ?? null) === null).length;
  $("mtRes").innerHTML =
    `<h4>Elegidos</h4><dl>${MT_GRUPOS.map(g => {
      const o = g.o.find(x => x.v === mtValor(g.k)) || g.o[0];
      return `<dt>${esc(g.t)}</dt><dd${g.k in MT_PEND ? ' class="mod"' : ""}>${mtMuestra(o.sw)}${esc(o.n)}</dd>`;
    }).join("")}</dl>` +
    `<h4>Fijos</h4><dl>${MT_FIJOS.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl>` +
    `<div class="mt-nota"><b>Precios unitarios.</b> Cada material tiene su propio precio: al cambiarlo, la partida toma el precio que ya le puso a ese material (en este u otro proyecto) o queda sin precio. ${sinPrecio ? `Con lo elegido, <b>${sinPrecio} partida${sinPrecio > 1 ? "s" : ""}</b> de materiales no tiene${sinPrecio > 1 ? "n" : ""} precio.` : "Todas las partidas de materiales tienen precio."}</div>` +
    `<button type="button" class="vw-btn" data-mta="precios">Precios unitarios…</button>`;
  const n = Object.keys(MT_PEND).length;
  $("mtApply").disabled = !n;
  $("mtNota").textContent = n ? `${n} cambio${n > 1 ? "s" : ""} sin aplicar` : "";
}
// Escribe lo elegido en los datos del proyecto (con su historial) y recalcula
function mtAplicar() {
  const ks = Object.keys(MT_PEND || {});
  if (!ks.length) return;
  ks.forEach(k => cambiarDato(k, MT_PEND[k]));
  MT_PEND = {};
  calcularAhora();
  histPush();
  toast("Materiales aplicados al metrado, al presupuesto y al expediente");
  mtRender();
}
$("mtDlg").addEventListener("click", e => {
  const op = e.target.closest("[data-mt]");
  if (op) {
    const k = op.dataset.mt,
      v = op.dataset.mv;
    if (v === $(k).value) delete MT_PEND[k];
    else MT_PEND[k] = v;
    return mtRender();
  }
  const b = e.target.closest("[data-mta]");
  if (!b) return;
  const a = b.dataset.mta;
  if (a === "ok") {
    mtAplicar();
    materiales(false);
  } else if (a === "apply") mtAplicar();
  else if (a === "cancel") materiales(false);
  else if (a === "max") MT_VW.maximizar();
  else if (a === "def") {
    // Los de la plataforma: el primero de cada grupo
    MT_GRUPOS.forEach(g => {
      if ($(g.k).value === g.o[0].v) delete MT_PEND[g.k];
      else MT_PEND[g.k] = g.o[0].v;
    });
    mtRender();
  } else if (a === "help") {
    const p = $("mtAyuda");
    p.hidden = !p.hidden;
    b.setAttribute("aria-expanded", String(!p.hidden));
  } else if (a === "precios") {
    if (Object.keys(MT_PEND).length) mtAplicar();
    materiales(false);
    preciosUnitarios(true);
  }
});
addEventListener("keydown", e => {
  if (e.key === "Escape" && !$("mtDlg").hidden) materiales(false);
});
