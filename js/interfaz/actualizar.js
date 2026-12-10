/* CICLO DE CÁLCULO (continuación de js/interfaz/interfaz.js, se carga justo después)
   update(): revisa los datos que faltan, calcula, muestra los resultados y guarda; cálculo automático o manual,
   cálculo preliminar con datos pendientes, tableros del plano que el cálculo no reconoce y textos según el uso.
   Se separó de interfaz.js sin cambiar el código. */
// Textos de Vivienda y Salidas según la vivienda tenga uno o varios pisos
function uiPisos() {
  const varios = pisos.length > 0,
    td = $("esqPisos").value === "td",
    lt = id => {
      const s = $(id).closest("label").querySelector(".lt");
      return s && s.firstChild && s.firstChild.nodeType === 3 ? s.firstChild : null;
    };
  const ta = lt("area");
  if (ta) ta.nodeValue = varios ? "Área techada del 1er piso (m²)" : "Área techada (m²)";
  $("fs-sal").querySelector("legend").textContent = varios ? "Salidas · 1er piso" : "Salidas";
  $("salPisos").hidden = varios;
  document.querySelector("#fs-pisos .pisos-esq").hidden = !varios;
  $("lblLtd1").hidden = !(varios && td);
  const uU = USOS[usoAct()],
    edif = uU ? "Edificación" : "Vivienda",
    regP = uU ? (uU.regla ? `la Regla ${uU.regla}` : "la Tabla 14 (Regla 050-210)") : "la Regla 050-200";
  $("pisosLeg").innerHTML = `Pisos y tableros <small>${uU ? uU.regla || "050-210" : "050-200"}</small>`;
  $("pisosHint").textContent = varios
    ? `${edif} de ${pisos.length + 1} pisos: el alimentador general se calcula con el área total; cada tablero de piso, con ${regP} aplicada al área de su piso.`
    : `${edif} de un piso: todos los circuitos salen del tablero general TG. Agregue los pisos superiores para que cada uno tenga su tablero de distribución.`;
}
// Cálculo automático (AUTO) o manual: en manual los cambios se guardan, pero se recalcula solo con calcularAhora()
let AUTO = true,
  FORZAR = false,
  DESACT = false;
function calcularAhora() {
  const f0 = FORZAR;
  FORZAR = true;
  try {
    update();
  } finally {
    FORZAR = f0;
  }
}
function marcarDesact() {
  if (!$("desactBox"))
    $("results").insertAdjacentHTML(
      "afterbegin",
      `<div class="desact" id="desactBox"><span><b>Cálculo automático desactivado.</b> Los resultados no reflejan los últimos cambios en los datos.</span><button type="button" class="btn sm" data-calcnow>Calcular ahora (F9)</button></div>`
    );
  const st = $("wsStatus").children[1];
  if (st) st.innerHTML = `<span class="w">●</span> Resultados desactualizados · F9`;
}
/* Tableros dibujados en el plano que el cálculo no reconoce por su nombre: sus salidas no cuentan y por eso el cálculo
   pide los datos escritos. Se avisa la causa en «Para calcular, complete». */
function planoFueraAviso() {
  let PD;
  try {
    PD = planoDatos(estado());
  } catch {
    return "";
  }
  // Proyecto que se calcula con el diseño: lo que falta se dibuja en el editor
  const ir = `<button type="button" class="btn sm" data-abred>Abrir el editor de diseño</button>`;
  if (!PD.fuera.length)
    return PROY.calPlano === "1"
      ? `<p class="falta-plano"><b>Este proyecto se calcula con el diseño del plano.</b> Las salidas, las longitudes y las áreas salen del dibujo: coloque los tableros con sus circuitos, las salidas y las tuberías; lo que el plano aún no tiene se pide abajo. ${ir}</p>`
      : "";
  const s = PD.fuera.map(t => `<b>${esc(t.nom)}</b> (${t.n} salida${t.n === 1 ? "" : "s"})`).join(", ");
  // Un tablero fuera y un nombre libre del cálculo: se renombra con un clic
  const ren =
    PD.fuera.length === 1 && PD.libres.length
      ? `<button type="button" class="btn sm" data-renplano="${esc(String(PD.fuera[0].id))}" data-nom="${esc(PD.libres[0])}">Llamarlo ${esc(PD.libres[0])}</button> `
      : "";
  return `<p class="falta-plano"><b>El plano tiene ${PD.fuera.length === 1 ? "el tablero" : "los tableros"} ${s}, pero el cálculo solo tiene ${esc(PD.noms.join(", "))}.</b> Sus salidas no se cuentan y por eso se piden escritas. ${ren ? `Si es el tablero general, llámelo ${esc(PD.libres[0])}: ` : ""}${ren}También puede cambiarle el nombre en el Editor de diseño (doble clic en el tablero o «Renombrar» en Revisar diseño), o agregar su piso en Vivienda › Pisos y tableros. ${ir}</p>`;
}
document.addEventListener("click", e => {
  if (e.target.closest("[data-abred]")) edAbrir(!PLANO);
  const rn = e.target.closest("[data-renplano]");
  if (rn) planoRenombrar(rn.dataset.renplano, rn.dataset.nom);
});
// Cambia el nombre de un tablero del plano (en el editor, si está abierto; si no, en el diseño guardado del proyecto)
function planoRenombrar(id, nom) {
  const D = ED.abierto && typeof dsD === "function" ? dsD() : PLANO && PLANO.dis,
    el = D && D.els.find(x => String(x.id) === String(id));
  if (!el) return;
  const ant = el.nom || "TG";
  el.nom = nom;
  if (ED.abierto) edCambio();
  else {
    saveDraft();
    histPush();
  }
  calcularAhora();
  toast(`El tablero ${ant} ahora se llama ${nom}: sus salidas entran al cálculo`);
}
/* Cálculo preliminar: con datos pendientes, el proyecto que se calcula con el diseño se calcula igual con lo que ya
   tiene (el plano y lo escrito), para ver cómo va mientras se dibuja. Lo que falta cuenta como 0 (salidas, potencias, áreas), 1 m (longitudes) o 1
   unidad (departamentos de un tipo). El resultado lleva la marca «preliminar» y la lista de pendientes; el Excel,
   el expediente y los planos se habilitan solo con el proyecto completo. Sin tipos de departamento no hay cálculo. */
// Solo con «Calcular con el diseño» y un plano que ya tiene tableros con circuitos o áreas (un proyecto vacío no)
const prelimPosible = () =>
  PROY.calPlano === "1" && !!(PLANO && PLANO.dis && PLANO.dis.els.some(e => (e.k === "tab" && e.nc) || e.ar));
function estadoParcial(D, F) {
  if (F.some(x => x.id === "add_tipos")) return null;
  const P = JSON.parse(JSON.stringify(D));
  for (const x of F) {
    const m = /^(tipos|cargasT|cargas|pisos|serv)_(.+)_(\d+)$/.exec(x.id),
      k = m ? m[2] : x.id,
      v = k === "cant" ? 1 : /^L|_L$/.test(k) ? 1 : 0;
    if (m) {
      const o = (P[m[1]] || [])[+m[3]];
      if (o) o[k] = v;
    } else P[k] = String(v);
  }
  return P;
}
/* Cálculo por partes: qué del resultado preliminar depende de un dato que falta (y se muestra «pendiente» en vez de
   un número de relleno) y qué ya es definitivo.
   · md: falta un dato de la carga (área, salidas, potencias, unidades): la máxima demanda y todos los alimentadores.
   · al: alimentadores pendientes (por la máxima demanda o por su longitud); dv: alimentadores cuya ΔV acumulada
     depende de una longitud que falta (la suya o la de uno aguas arriba).
   · circ: circuitos con un dato propio pendiente; cdv: circuitos cuya ΔV total depende de un alimentador pendiente.
   Cada parte guarda los datos que faltan (por: clave → textos), para el «title». */
function prelimPartes(F, r) {
  const P = { md: false, al: new Set(), dv: new Set(), circ: new Set(), cdv: new Set(), por: {} },
    motivo = (k, l) => (P.por[k] = [...(P.por[k] || []), l]),
    alim = (j, l, dv) => {
      if (j < 0) return;
      P.al.add(j);
      motivo("a" + j, l);
      if (dv) {
        // Su ΔV acumulada y la de lo que alimenta: el general, todo
        r.alims.forEach((a, i) => {
          if (i !== j && j !== 0) return;
          P.dv.add(i);
          motivo("v" + i, l);
        });
        r.circ.forEach(q => {
          if (j !== 0 && q.feeder !== j) return;
          P.cdv.add(q.key);
          motivo("w" + q.key, l);
        });
      }
    },
    circ = (f, l) =>
      r.circ.forEach(q => {
        if (q.src && f(q.src)) {
          P.circ.add(q.key);
          motivo("c" + q.key, l);
        }
      }),
    alimDe = tab => r.alims.findIndex(a => new RegExp(`→ (tablero )?${tab}\\b`).test(a.desc));
  F.forEach(x => {
    const m = /^(tipos|cargasT|cargas|pisos|serv)_(.+)_(\d+)$/.exec(x.id),
      k = m ? m[2] : x.id,
      i = m ? +m[3] : -1,
      L = /^L|_L$/.test(k);
    if (!L) {
      P.md = true;
      motivo("md", x.l);
    }
    if (!m) {
      if (k === "Lalim" || k === "Lgen") alim(0, x.l, true);
      else if (k === "Lbm")
        alim(
          r.alims.findIndex(a => a.pKey === "bm"),
          x.l,
          true
        );
      else if (k === "Lms")
        alim(
          r.alims.findIndex(a => a.pKey === "servP"),
          x.l,
          true
        );
      else if (k === "Ltd1") alim(alimDe("TD-1"), x.l, true);
      else {
        // Salidas del 1er piso (o de la vivienda de un piso): sus grupos de circuitos
        const g = k.split("_")[0];
        if (["al", "tg", "tc"].includes(g)) circ(s => s.t === "grp" && s.k === g, x.l);
      }
      return;
    }
    const lista = m[1];
    if (lista === "pisos") {
      if (k === "Ld") alim(alimDe(tabPiso(i + 2)), x.l, true);
      else if (k !== "area") circ(s => s.t === "piso" && s.i === i && s.k === k.split("_")[0], x.l);
    } else if (lista === "tipos") {
      if (k === "Ld")
        alim(
          r.alims.findIndex(a => a.pKey === "tipo" && r.T[a.ti] && r.T[a.ti]._i === i),
          x.l,
          true
        );
      else if (["nAl", "nTo", "Lc"].includes(k)) circ(s => s.t === "tipo" && s.i === i, x.l);
    } else circ(s => s.t === lista && s.i === i, x.l);
  });
  // Sin la máxima demanda, ningún alimentador es definitivo
  if (P.md) r.alims.forEach((a, j) => (P.al.add(j), motivo("a" + j, "la máxima demanda")));
  return P;
}
// Celda o texto «pendiente», con los datos que faltan en el title
const pendTxt = (P, k, t = "pendiente") => {
  const m = [...new Set(P.por[k] || [])];
  return `<span class="pend-v" title="${esc(m.length ? "Falta: " + m.join("; ") : "Faltan datos del proyecto")}">${t}</span>`;
};
/* Máxima demanda, alimentador general y ΔV máxima de un resultado (resumen y cálculo en vivo del editor); en uno
   preliminar, null lo que está pendiente, y la ΔV solo de lo que ya es definitivo */
function vivoDatos(r) {
  const PD = r.pend,
    dvs = [
      ...r.alims.filter((a, i) => !(PD && (PD.al.has(i) || PD.dv.has(i)))).map(a => a.dvAc),
      ...r.circ.filter(c => !(PD && (PD.circ.has(c.key) || PD.cdv.has(c.key)))).map(c => c.dVt)
    ];
  return {
    md: PD && PD.md ? null : r.mode === "multi" ? r.MD : r.md.MD,
    a0: PD && PD.al.has(0) ? null : r.alims[0],
    dv: dvs.length ? Math.max(...dvs) : null
  };
}
// Aviso del resultado preliminar, con los datos que faltan (clic: ir al dato)
function prelimCard(F) {
  return `<section class="card falta-card prelim"><h2><span>Resultado preliminar</span><span class="ref">${F.length} dato${F.length > 1 ? "s" : ""} pendiente${F.length > 1 ? "s" : ""}</span></h2><div class="body">
      <p class="hint">Se calculó por partes con lo que el proyecto tiene hasta ahora: lo que ya tiene sus datos es definitivo; lo que depende de un dato que falta dice <i>pendiente</i> (pase el mouse para ver cuál). Los diagramas, los tableros y el metrado son provisionales. El Excel, el expediente y los planos se habilitan con el proyecto completo.</p>
      ${planoFueraAviso()}
      <ul class="faltan">${F.map(x => `<li><button type="button" class="linkbtn" data-foco="${x.id}">${esc(x.l)}</button></li>`).join("")}</ul></div></section>`;
}
// Resultado listo para entregar (Excel, expediente, planos): calculado y sin datos pendientes; si no, lo avisa
function entregable() {
  if (LAST && !LAST.prelim) return true;
  toast(
    LAST
      ? `Resultado preliminar: complete ${LAST.prelim.length === 1 ? "el dato pendiente" : `los ${LAST.prelim.length} datos pendientes`} para exportar`
      : "Complete los datos para exportar"
  );
  return false;
}
function update() {
  if (!AUTO && !FORZAR) {
    DESACT = true;
    saveDraft();
    hdrEstado();
    histPush();
    marcarDesact();
    return;
  }
  DESACT = false;
  uiPisos();
  // Edificio: la longitud TG → banco de medidores solo si el banco no está junto al TG
  if ($("LbmBox")) $("LbmBox").hidden = PROY.bmJunto !== "0";
  // y el diámetro máximo de la tubería TG → banco, solo si el banco está junto al TG
  if ($("tgbmBox")) $("tgbmBox").hidden = PROY.bmJunto === "0";
  // y el porcentaje de los locales de otro uso en el alimentador general, solo si hay locales
  if ($("fLocBox")) $("fLocBox").hidden = !LISTS.tipos.arr.some(t => t.uso && t.uso !== "viv");
  const F = faltantes();
  // Con datos pendientes: cálculo preliminar con lo que el proyecto tiene (si se puede); si no, la lista de lo que falta
  let r = null;
  if (F.length && prelimPosible()) {
    const D = estadoParcial(estado(), F);
    try {
      r = D ? calcular(D) : null;
      if (!r || !r.alims || !r.alims.length) r = null;
    } catch (e) {
      r = null;
    }
    if (r) {
      r.prelim = F;
      r.pend = prelimPartes(F, r);
    }
  }
  if (F.length && !r) {
    LAST = null;
    PRINT = null;
    $("btnXlsx").disabled = true;
    $("btnPrint").disabled = true;
    document.querySelectorAll(".inv").forEach(e => e.classList.remove("inv"));
    const c = ctx();
    $("projline").innerHTML =
      `<span>Proyecto: <b>${esc(c.proj.nombre || "—")}</b></span><span>Propietario: <b>${esc(c.proj.prop || "—")}</b></span><span>Ubicación: <b>${esc(c.proj.ubic || "—")}</b></span><span>Proyectista: <b>${esc(c.proj.proy || "—")}</b></span>`;
    $("results").innerHTML =
      `<section class="card falta-card"><h2><span>Para calcular, complete</span><span class="ref">${F.length} dato${F.length > 1 ? "s" : ""} pendiente${F.length > 1 ? "s" : ""}</span></h2><div class="body">
      <p class="hint">Los resultados aparecen automáticamente al completar los datos marcados en ámbar. Haga clic en un dato para ir a él.</p>
      ${planoFueraAviso()}
      <ul class="faltan">${F.map(x => `<li><button type="button" class="linkbtn" data-foco="${x.id}">${esc(x.l)}</button></li>`).join("")}</ul>
      <p class="hint">¿Prefiere explorar primero? <button type="button" class="linkbtn" data-ej2="${MODE === "uni" && usoAct() !== "viv" ? "com" : MODE}">Cargue un proyecto de ejemplo</button>.</p></div></section>`;
    vistasCinta(null, {});
    RESUMEN = { pend: F.length, tot: F.total };
    planoResumen(null);
    saveDraft();
    hdrEstado();
    wsRefresh(F);
    return;
  }
  const errs = F.length ? [] : validar();
  if (!r && MODE === "multi" && !tipos.some(t => t.cant > 0) && !planoDatos(estado()).deps.size) {
    LAST = null;
    $("btnXlsx").disabled = true;
    $("results").innerHTML =
      `<section class="card"><h2>Revise los datos de entrada</h2><div class="body"><ul class="alerts">${errs.map(t => `<li class="bad"><span>${esc(t)}</span></li>`).join("")}</ul></div></section>`;
    saveDraft();
    return;
  }
  // El Excel y el expediente, solo con el proyecto completo
  $("btnXlsx").disabled = $("btnPrint").disabled = !!F.length;
  // El motor recibe los datos del proyecto (el mismo objeto que se guarda en el .json) y no lee la pantalla
  if (!r) r = calcular(estado());
  const c = r.c;
  LAST = r;
  RESUMEN = {
    pend: F.length,
    tot: F.total,
    ok: !F.length && r.alims.every(a => a.ok) && r.circ.every(q => q.ok),
    MD: Math.round(r.mode === "multi" ? r.MD : r.md.MD),
    // Para la vista previa del Inicio (js/interfaz/centro.js)
    ...resumenDatos(r)
  };
  $("projline").innerHTML =
    `<span>Proyecto: <b>${esc(c.proj.nombre || "—")}</b></span><span>Propietario: <b>${esc(c.proj.prop || "—")}</b></span><span>Ubicación: <b>${esc(c.proj.ubic || "—")}</b></span><span>Proyectista: <b>${esc(c.proj.proy || "—")}</b></span>`;
  render(r);
  if (F.length) PRINT = null;
  planoResumen(r);
  saveDraft();
  hdrEstado();
  wsRefresh(F);
  if (F.length) $("results").insertAdjacentHTML("afterbegin", prelimCard(F));
  if (errs.length)
    $("results").insertAdjacentHTML(
      "afterbegin",
      `<section class="card"><h2>Revise los datos de entrada</h2><div class="body"><ul class="alerts">${errs.map(t => `<li class="bad"><span>${esc(t)}</span></li>`).join("")}</ul></div></section>`
    );
}

// Textos que cambian con el uso de la edificación (vivienda o un uso de la Tabla 14)
function uiUso() {
  const u = usoAct(),
    U = USOS[u],
    viv = u === "viv";
  $("wsModoTxt").textContent = $("modeTxt").textContent = nomEdif();
  if ($("wsModo")) $("wsModo").textContent = nomEdif();
  $("vivLeg").innerHTML = viv
    ? "Vivienda <small>050-110 · 050-200</small>"
    : "Edificación <small>050-210 · Tabla 14</small>";
  $("areaLbl").textContent = viv ? "Área techada (m²)" : "Área según dimensiones exteriores (m²)";
  $("vivHint").textContent = viv
    ? "Área de vivienda: 100 % de pisos dedicados a vivienda más 75 % del sótano. Alimentador: del medidor al tablero general."
    : `Área servida según las dimensiones exteriores, incluido el sótano (Regla ${U.regla || "050-210"}). Alimentador: del medidor al tablero general.`;
  NODETIT.vivienda = viv ? "Vivienda" : "Edificación";
  if (NODE === "vivienda" && $("propSub")) $("propSub").textContent = NODETIT.vivienda;
  const comun = ` Sin corriente mínima de 40 A; alimentadores con 1.25 × I por ser carga continua (Regla 050-104(3)). Tomacorrientes: ${VA_TOMA_COM} VA por salida como criterio de diseño.`;
  $("usoHint").textContent = viv
    ? ""
    : U.regla
      ? `${U.n} (Regla ${U.regla}): ${U.wE ? (U.resta ? `${U.wE} W/m² en ${U.lblE.toLowerCase()} y ${U.w} W/m² en el resto` : `${U.w} W/m² en todo el edificio más ${U.wE} W/m² en ${U.lblE.toLowerCase()}`) : `${U.w} W/m²`}, más las cargas especiales a su potencia nominal; a toda esa carga se aplica ${U.f1} % hasta 900 m² y, en edificaciones mayores, ${U.f1} % a los primeros 900 m² y ${U.f2} % al exceso.` +
        comun
      : `${U.n}: ${U.w} W/m² con factor de demanda del ${U.fd.map(([l, , f]) => `${f} %${l < Infinity ? ` en los primeros ${l} m²` : U.fd.length > 1 ? " en el exceso" : ""}`).join(" y ")} (Tabla 14), más las cargas especiales a su potencia nominal.` +
        comun;
  // Área especial (aulas o alta intensidad): solo en escuelas y hospitales
  $("aEBox").hidden = !U?.wE;
  if (U?.wE) $("aELbl").textContent = `${U.lblE} (m²)`;
  $("vivLeg").innerHTML = viv
    ? "Vivienda <small>050-110 · 050-200</small>"
    : `Edificación <small>${U.regla ? U.regla : "050-210 · Tabla 14"}</small>`;
  if (typeof renderList === "function" && pisos.length) renderList("pisos");
}
