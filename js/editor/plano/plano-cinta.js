/* EDITOR DE DISEÑO · PANELES Y CINTA
   Ancho y cierre de los paneles, pestaña Diseño del espacio de trabajo y barra de título, pestañas y cinta del editor.
   Sigue a js/editor/plano/plano-menu.js. */
/* Paneles del editor, como los del espacio de trabajo: el ancho se cambia arrastrando su borde (doble clic: el de
   siempre), se cierran con × (y se vuelven a abrir en Vista › Paneles) y se recuerdan en este navegador */
const ED_PAN = { izq: { el: "plLado", w: null }, der: { el: "edProp", w: null } },
  ED_PAN_K = "jmg-electric-editor-paneles";
function edPanGuardar() {
  try {
    localStorage.setItem(
      ED_PAN_K,
      JSON.stringify({
        izq: { oculto: !!plPanel.oculto, w: ED_PAN.izq.w },
        der: { oculto: !!edProps.oculto, w: ED_PAN.der.w }
      })
    );
  } catch (e) {}
}
const edPanAncho = () => Object.values(ED_PAN).forEach(p => ($(p.el).style.width = p.w ? p.w + "px" : ""));
try {
  const o = JSON.parse(localStorage.getItem(ED_PAN_K) || "null");
  if (o) {
    plPanel.oculto = !!(o.izq && o.izq.oculto);
    edProps.oculto = !!(o.der && o.der.oculto);
    Object.keys(ED_PAN).forEach(k => (ED_PAN[k].w = o[k] && +o[k].w > 0 ? +o[k].w : null));
  }
} catch (e) {}
edPanAncho();
document.querySelectorAll("#editor .ed-sp").forEach(sp => {
  const k = sp.dataset.esp,
    p = ED_PAN[k];
  sp.addEventListener("pointerdown", e => {
    e.preventDefault();
    try {
      sp.setPointerCapture(e.pointerId);
    } catch (_) {}
    sp.classList.add("drag");
    document.body.classList.add("arrastrando");
    const mv = ev => {
      const r = document.querySelector("#editor .ed-main").getBoundingClientRect(),
        otro = ED_PAN[k === "izq" ? "der" : "izq"],
        wo = $(otro.el).hidden ? 0 : $(otro.el).offsetWidth,
        // Las coordenadas del mouse están en píxeles de pantalla; se dividen por la escala del espacio de trabajo
        S = parseFloat(getComputedStyle($("ws")).zoom) || 1,
        w = (k === "izq" ? ev.clientX - r.left : r.right - ev.clientX) / S;
      p.w = Math.round(Math.max(170, Math.min(560, r.width / S - wo - 320, w)));
      edPanAncho();
    };
    const up = () => {
      sp.classList.remove("drag");
      document.body.classList.remove("arrastrando");
      removeEventListener("pointermove", mv);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      edPanGuardar();
    };
    addEventListener("pointermove", mv);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
  });
  sp.addEventListener("dblclick", () => {
    p.w = null;
    edPanAncho();
    edPanGuardar();
    toast("Ancho del panel restablecido");
  });
});
$("editor").addEventListener("click", e => {
  const x = e.target.closest("[data-edx]");
  if (!x) return;
  if (x.dataset.edx === "izq") plPanel.oculto = true;
  else edProps.oculto = true;
  edPanGuardar();
  plPanel();
  toast("Panel cerrado: se vuelve a abrir en Vista › Paneles");
});
new MutationObserver(() => {
  if (!ED.abierto) return;
  dsFondo();
  plPanel();
  plDibujar();
}).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-paleta"] });

/* ---------- Pestaña Diseño del espacio de trabajo: abre el editor ---------- */
$("ws").addEventListener("click", e => {
  const b = e.target.closest("#ws > .ap-ribbon [data-pl]");
  if (!b) return;
  if (b.dataset.pl === "editor") edAbrir(false);
  else if (b.dataset.pl === "abrirEd") edAbrir(true);
});

/* ---------- Editor: barra de título, pestañas y cinta ---------- */
$("editor").addEventListener("click", e => {
  const ed = e.target.closest("[data-ed]"),
    tab = e.target.closest("[data-tab-e]"),
    tg = e.target.closest("[data-edtg]");
  if (ed && !ed.disabled) {
    const a = ed.dataset.ed;
    if (a === "undo") edHist(-1);
    else if (a === "redo") edHist(1);
    else if (a === "aplicar") edAplicar();
    else if (a === "guardar") {
      edAplicar();
      guardarAhora();
    } else if (a === "aceptar") {
      edAplicar();
      edCerrar();
    } else if (a === "cancelar") edCancelar();
    return;
  }
  if (tab) {
    if (DSU.cintaMin) edCinta(true);
    $("editor")
      .querySelectorAll("[data-tab-e]")
      .forEach(t => t.classList.toggle("on", t === tab));
    $("editor")
      .querySelectorAll("[data-rib-e]")
      .forEach(r => (r.hidden = r.dataset.ribE !== tab.dataset.tabE));
    edColAjustar();
    return;
  }
  if (tg) {
    const v = tg.dataset.edtg;
    return v === "rej" || v === "forz" || v === "polar" ? dsAlternarRejilla(v, v === "polar") : edAlternar(v, false);
  }
  const b = e.target.closest("[data-pl]");
  if (!b || b.disabled) return;
  const a = b.dataset.pl;
  if (a === "abrir") return $("plArchivo").click();
  if (a === "actarq") {
    if (!EPL || !PL_MOD) return toast("Primero abra el plano de arquitectura en DXF");
    PLH.actArq = true;
    toast("Elija la versión nueva del plano de arquitectura (DXF): se compara con la actual y el diseño se conserva");
    return $("plArchivo").click();
  }
  if (a === "cambios") return dpCambiosAbrir();
  if (a === "fondo") {
    const v = $("edFondo");
    v.hidden = !v.hidden;
    if (v.hidden) return;
    dsFondoLista();
    const ed = $("editor").getBoundingClientRect(),
      r = b.getBoundingClientRect(),
      S = parseFloat(getComputedStyle($("ws")).zoom) || 1;
    Object.assign(v.style, {
      top: (r.bottom - ed.top) / S + 4 + "px",
      left: Math.max(4, Math.min((r.left - ed.left) / S, ed.width / S - 290)) + "px",
      right: "auto",
      bottom: "auto"
    });
    return;
  }
  if (a === "panel" || a === "props") {
    if (a === "panel") plPanel.oculto = !plPanel.oculto;
    else edProps.oculto = !edProps.oculto;
    edPanGuardar();
    plPanel();
    plTam();
    return plDibujar();
  }
  if (a === "sel") return plHerr(null);
  if (a === "flip") {
    // Con una tubería en curso, invierte su próxima curva; si no, las curvas de lo seleccionado
    if (dsEsTub(PLH.h)) {
      PLH.lado = -(PLH.lado || 1);
      return plSobreDibujar();
    }
    return dsCurvar("invertir");
  }
  if (a === "capas") return capasAbrir();
  if (a === "revisar") return revAbrir();
  if (a === "plantillas") return plaAbrir();
  if (a === "versiones") return verAbrir();
  if (a === "ruta") return dpRuta();
  if (a === "rep" || a === "rmur") return dpIniciarRep(a);
  if (a === "metrado") return metAbrir();
  if (a === "calc") return dcAbrir();
  if (a === "potencias") return potencias(true);
  if (a === "reemplazar") return brAbrir();
  if (a === "lums") return lumAbrir();
  if (a === "muros") return murAbrir();
  if (a === "amb") return ambAbrir();
  if (a === "lux") return luxAbrir();
  if (a === "ilum") return ilAbrir();
  if (a === "lcauto") {
    LC.volver = false;
    return lcAbrir();
  }
  if (a === "ctauto") {
    CT.volver = false;
    return ctAbrir();
  }
  if (a === "itauto") {
    IT.volver = false;
    return itAbrir();
  }
  if (a === "acauto") {
    ASC.volver = false;
    return acAbrir();
  }
  if (a === "tuauto") {
    TU.volver = false;
    return tuAbrir();
  }
  if (a === "buscar") return buAbrir();
  if (a === "presentar") return edPresentar(true);
  if (a === "atajos") return atjAbrir();
  if (a === "lamina") return lamAbrir();
  if (a === "lamplanta") {
    dsAsegurar();
    return lamPorPlanta();
  }
  if (a === "lamtodas") {
    dsAsegurar();
    return lamImprimir(true);
  }
  // Expediente con el diseño tal como está en el editor (se guarda solo en el proyecto): el mismo diálogo del cálculo
  if (a === "expediente") {
    edGuardarYa();
    if (PRINT && entregable()) pdfDialogo(true);
    else if (!LAST) toast("Complete los datos del cálculo para generar el expediente");
    return;
  }
  if (a === "dxfdis" || a === "dxftodo") return lamDxf(a === "dxftodo");
  if (a === "biblio") return bibAbrir();
  if (a === "fila" || a === "espejo") return dsIniciarCopia(a);
  if (a === "girar") return dsGirar();
  if (a === "borrar") return edBorrar(false);
  if (a === "copiar") {
    dsCopiar();
    return dsPegar();
  }
  if (a === "quitar") {
    if (!EPL) return toast("El proyecto no tiene plano de arquitectura");
    return confirmar(
      "¿Quitar el plano de arquitectura?",
      `<p>El diseño deja de usar <b>${esc(EPL.nombre)}</b> y se pierden su escala, capas ocultas, plantas encuadradas${EPL.dis && EPL.dis.els.length ? ` y <b>los ${EPL.dis.els.length} elementos del diseño eléctrico</b>` : ""} (al aplicar los cambios). El archivo DXF de su computadora no cambia; puede volver a abrirlo.</p>`,
      "Quitar",
      ok => {
        if (!ok) return;
        EPL = null;
        PL_MOD = PL_SHA = null;
        PLH.obj = -1;
        plHerr(null);
        plPreparar();
        edCambio();
      }
    );
  }
  if (!PL_MOD) return toast("Primero abra el plano de arquitectura en DXF");
  if (a === "ajustar") plAjustar();
  else if (a === "fondo0") {
    DSU.fondo = "tema";
    DSU.calido = 0;
    DSU.brillo = 100;
    dsGuardarPref();
    dsCinta();
    dsFondo();
  } else if (a === "zprev") plVistaAnterior();
  else if (a === "acercar") plZoom(1.5);
  else if (a === "alejar") plZoom(1 / 1.5);
  else if (a === "todas" || a === "ninguna") {
    if (a === "todas") plTodasVisibles();
    else EPL.ocultas = Object.keys(PL_MOD.capas);
    PLH.obj = -1;
    plPreparar();
    edCambio();
  } else if (PL_NOMH[a] || a.startsWith("col:")) {
    if (a.startsWith("col:") || DS_HERR[a]) DS_SEL.clear();
    plHerr(PLH.h === a ? null : a);
  }
});
$("plArchivo").addEventListener("change", e => {
  plAbrir(e.target.files[0]);
  e.target.value = "";
});
$("plVacioB").addEventListener("click", () => $("plArchivo").click());
$("plTenue").addEventListener("change", e => {
  if (!EPL) return;
  EPL.tenue = e.target.checked;
  // Atenuado: la ventana de selección toma solo el diseño (un clic aún elige la arquitectura); se suelta lo elegido
  if (EPL.tenue) {
    PL_ASEL.clear();
    PLH.obj = -1;
  }
  PL_COL.clear();
  edCambio();
});
$("plUnidad").addEventListener("change", e => {
  if (!EPL || e.target.value === "x") return;
  EPL.f = +e.target.value;
  EPL.de = "manual";
  edCambio();
  toast("Unidad del dibujo cambiada: compruébela midiendo una cota conocida");
});
edInfo();

/* Cinta Insertar en pantallas angostas (1366 o 1536 px): si sus grupos no caben, el grupo marcado data-plegable
   (Colocación) se pliega en un botón «Colocar ▾» que abre sus mismos comandos debajo, como en las cintas de Office.
   Con espacio, se ve completo como siempre. Un clic en un comando, fuera del panel o Esc lo cierran. */
function edColCerrar() {
  const g = document.querySelector("#editor .rgrp[data-plegable].abierto");
  if (!g) return;
  g.classList.remove("abierto");
  g.querySelector("[data-edcol]").setAttribute("aria-expanded", "false");
  g.closest(".ed-ribbon").classList.remove("col-abierto");
}
function edColAjustar() {
  const g = document.querySelector("#editor .rgrp[data-plegable]");
  if (!g || g.closest(".rib").hidden) return;
  edColCerrar();
  g.classList.remove("plegado");
  const cinta = g.closest(".ed-ribbon").getBoundingClientRect();
  if (!cinta.width) return;
  g.classList.toggle("plegado", g.getBoundingClientRect().right > cinta.right - 4);
}
new ResizeObserver(() => edColAjustar()).observe(document.querySelector("#editor .ed-ribbon"));
document.addEventListener("click", e => {
  const b = e.target.closest("#editor [data-edcol]");
  if (b) {
    const g = b.closest(".rgrp"),
      abrir = !g.classList.contains("abierto");
    edColCerrar();
    if (abrir) {
      g.classList.add("abierto");
      b.setAttribute("aria-expanded", "true");
      g.closest(".ed-ribbon").classList.add("col-abierto");
    }
    return;
  }
  // La casilla «Encajar en el muro» deja el panel abierto; un comando o un clic fuera lo cierran
  if (!e.target.closest("#editor .rgrp.plegado.abierto label")) edColCerrar();
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && document.querySelector("#editor .rgrp[data-plegable].abierto")) edColCerrar();
});
