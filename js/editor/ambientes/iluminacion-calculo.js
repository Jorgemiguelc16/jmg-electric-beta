/* PESTAÑA «CÁLCULO DE ILUMINACIÓN» (ventana «Ambientes e iluminación», js/editor/ambientes/ambientes.js)
   Método de los lúmenes por ambiente del diseño (motor: lumCalc, js/calculo/iluminacion-calc.js): la iluminancia que
   pide su tipo de ambiente (EM.010, Anexo, o criterio), el índice del local, el factor de utilización, cuántas
   luminarias hacen falta y, con las dibujadas, la iluminancia que dan, la densidad de potencia y la energía al año.
   Por ambiente se elige el tipo de luminaria con que se cuenta (por defecto, el más usado en él o el primero del
   proyecto). Los criterios (factor de mantenimiento, reflectancias, horas de uso…) están en Parámetros › Iluminación
   y el flujo y el factor de utilización de cada tipo, en la ventana Tipos de luminaria. */
let IL_PL = -1,
  // Se abrió otra ventana desde esta pestaña: al cerrarla se vuelve aquí
  IL_VOLVER = false;
const IL_EST = {
  ok: "Cumple",
  bajo: "Bajo lo pedido",
  sinLum: "Sin luminarias",
  sinAmb: "Sin tipo de ambiente",
  sinLux: "Sin iluminancia"
};
// Cálculo del diseño que está en el editor, con los criterios del proyecto
function ilCalc() {
  if (!amHayPlano()) return null;
  return lumCalc({ f: EPL.f, plantas: EPL.plantas, dis: dsD() }, ctx(estado()), lumPar(PROY));
}
function ilAbrir() {
  if (!amHayPlano()) return toast("Primero abra el plano de arquitectura en DXF");
  amVentana("cal");
}
// Vuelve a esta pestaña al cerrar la ventana que se abrió desde ella (Tipos de luminaria o Parámetros)
function ilVolver() {
  if (!IL_VOLVER) return;
  IL_VOLVER = false;
  if (amHayPlano()) amVentana("cal");
}
function ilRender() {
  if ($("ambDlg").hidden || AM_TAB !== "cal") return;
  const R = ilCalc();
  if (!R) {
    $("ilLista").innerHTML =
      '<p class="rev-ok">El cálculo de iluminación se hace con los ambientes marcados sobre el plano: abra el editor de diseño con su plano DXF, marque los ambientes («Detectar ambientes») y dibuje las luminarias.</p>';
    $("ilCuenta").textContent = "";
    $("ilPlanta").hidden = true;
    $("ilTabN").textContent = "";
    return;
  }
  const pl = EPL.plantas,
    solo = $("ilSoloMal").checked,
    tipos = (dsD().lums || []).filter(t => !t.emer),
    m = (v, d = 0) => fmt(v, d),
    mal = a => a.estado === "bajo" || a.estado === "sinLum";
  $("ilPlanta").innerHTML =
    `<option value="-1">${pl.length ? "Todas las plantas" : "Todo el diseño"}</option>` +
    pl.map((p, i) => `<option value="${i}"${i === IL_PL ? " selected" : ""}>${esc(p.n)}</option>`).join("");
  $("ilPlanta").hidden = !pl.length;
  const A = R.areas
    .filter(a => (IL_PL < 0 || a.ip === IL_PL) && (!solo || mal(a)))
    .sort((a, b) => a.ip - b.ip || dpOrdAmb(a.amb) - dpOrdAmb(b.amb) || a.nom.localeCompare(b.nom));
  const fila = a => {
    const el = dsD().els.find(e => e.id === a.id),
      elegido = el && el.ar && el.ar.lt,
      op =
        `<option value="">${a.ref && !elegido ? `${esc(a.ref)} (automático)` : "Automático"}</option>` +
        tipos
          .map(
            t =>
              `<option value="${t.id}"${t.id === elegido ? " selected" : ""}>${esc(t.id)} · ${esc(t.n || "")}</option>`
          )
          .join(""),
      falta = a.N != null && a.n < a.N ? a.N - a.n : 0;
    return `<div class="il-fila il-${a.estado}"><span class="il-nom"><b>${esc(a.nom || a.tipo || "Ambiente")}</b><small>${a.tipo ? esc(a.tipo) : "<em>sin tipo de ambiente</em>"}</small></span><span class="am-n">${a.Em == null ? "—" : m(a.Em)}${a.suelo ? '<em title="El Anexo da esta iluminancia a nivel del suelo">en el piso</em>' : ""}</span><span class="am-n">${m(a.m2, 2)}<em>K ${m(a.K, 2)} · h ${m(a.h, 2)} m</em></span><select data-il-lt="${a.id}" aria-label="Tipo de luminaria con que se calcula ${esc(a.nom)}"${tipos.length ? "" : " disabled"}>${op}</select><span class="am-n" title="${a.fuFab ? "Factor de utilización del fabricante (tipo de luminaria)" : "Factor de utilización de la tabla genérica (criterio), según K y las reflectancias"}">${m(a.fu, 2)}<em>${a.fuFab ? "fabricante" : "tabla"}</em></span><span class="am-n" title="${a.lm ? `Flujo de ${a.ref}: ${m(a.lm)} lm${a.lmEst ? " (estimado con la eficacia de Parámetros)" : ""}` : ""}">${a.N == null ? "—" : `<b>${a.N}</b>`}<em>${a.lm ? `${m(a.lm)} lm${a.lmEst ? " ≈" : ""}` : a.sinRef ? "sin tipo" : ""}</em></span><span class="am-n">${a.n}${falta ? `<em class="il-falta">faltan ${falta}</em>` : ""}</span><span class="am-n il-res">${a.n ? m(a.EmR) : "—"}${a.est ? '<em title="Algún flujo es estimado con la eficacia de Parámetros">estimado</em>' : ""}</span><span class="am-n">${a.n ? m(a.Wm2, 1) : "—"}<em>${a.n ? `${m(a.W)} W` : ""}</em></span><span class="il-est">${IL_EST[a.estado]}</span><button type="button" class="vw-btn" data-il-ver="${a.id}" title="Ver el ambiente y sus luminarias en el plano">Ver</button></div>`;
  };
  const P = R.par,
    nMal = R.areas.filter(mal).length;
  $("ilLista").innerHTML = R.areas.length
    ? `<div class="il-fila il-cab"><span>Ambiente</span><span class="am-n" title="Iluminancia mantenida mínima del tipo de ambiente (EM.010, Anexo, o criterio)">Pedida (lx)</span><span class="am-n" title="Área, índice del local K y altura de la luminaria sobre el plano de trabajo">Área (m²)</span><span title="Tipo de luminaria con que se calcula cuántas hacen falta">Luminaria</span><span class="am-n" title="Factor de utilización">FU</span><span class="am-n" title="Luminarias necesarias: N = Em·A / (Φ·FU·FM)">Necesarias</span><span class="am-n" title="Luminarias de alumbrado dibujadas dentro del ambiente (sin las de emergencia)">Dibujadas</span><span class="am-n" title="Iluminancia media que dan las luminarias dibujadas: Σ(Φ·FU)·FM / A">Resultante (lx)</span><span class="am-n" title="Densidad de potencia de alumbrado">W/m²</span><span>Estado</span><span></span></div>` +
      (A.map(fila).join("") || '<p class="rev-ok">Ningún ambiente con ese filtro.</p>') +
      `<div class="il-tot"><span>Total del diseño: <b>${R.tot.n}</b> luminaria${R.tot.n === 1 ? "" : "s"} · <b>${m(R.tot.W)} W</b> · ${m(R.tot.Wm2, 1)} W/m² en ${m(R.tot.m2, 1)} m² · energía <b>${m(R.tot.kWh)} kWh al año</b> (${m(P.hd, 1)} h al día, ${m(P.da)} días)</span></div>` +
      `<p class="il-par">Método de los lúmenes (EM.010, Art. 6). Criterios del proyectista: factor de mantenimiento <b>${m(P.fm, 2)}</b>, plano de trabajo a <b>${m(P.ht, 2)} m</b>, reflectancias techo / paredes / piso <b>${m(P.rt)} / ${m(P.rp)} / ${m(P.rs)} %</b>, <b>${m(P.ef)} lm/W</b> para los tipos sin flujo. El factor de utilización es el del fabricante (si se escribe en el tipo de luminaria) o el de una tabla genérica de luminaria directa (criterio). Las luminarias de emergencia no se cuentan.</p>`
    : '<p class="rev-ok">Aún no hay ambientes. Márquelos en la pestaña «Ambientes del diseño» («Detectar ambientes») y elija su tipo: la iluminancia que pide cada uno sale de su tipo.</p>';
  $("ilCuenta").innerHTML = R.areas.length
    ? `${R.areas.length} ambiente${R.areas.length === 1 ? "" : "s"}${nMal ? ` · <b class="lux-bajo">${nMal} no cumple${nMal === 1 ? "" : "n"}</b>` : " · todos cumplen o no piden iluminancia"}`
    : "";
  $("ilTabN").textContent = nMal ? String(nMal) : "";
}
$("amPaneCal").addEventListener("change", e => {
  const t = e.target;
  if (t.id === "ilPlanta") {
    IL_PL = +t.value;
    return ilRender();
  }
  if (t.id === "ilSoloMal") return ilRender();
  if (t.dataset.ilLt !== undefined) {
    const el = dsD().els.find(x => String(x.id) === t.dataset.ilLt);
    if (!el || !el.ar) return;
    if (/^L[0-9]{1,3}$/.test(t.value)) el.ar.lt = t.value;
    else delete el.ar.lt;
    edCambio();
    ilRender();
  }
});
$("amPaneCal").addEventListener("click", e => {
  const v = e.target.closest("[data-il-ver]");
  if (v) {
    const a = (ilCalc() || { areas: [] }).areas.find(x => String(x.id) === v.dataset.ilVer);
    return a && dsVerIds([a.id, ...a.ids]);
  }
  const b = e.target.closest("[data-il]");
  if (!b) return;
  // La otra ventana se abre sola (esta se cierra) y, al cerrarla, se vuelve aquí
  if (b.dataset.il === "auto") {
    ambCerrar();
    LC_VOLVER = true;
    return lcAbrir();
  }
  IL_VOLVER = true;
  ambCerrar();
  if (b.dataset.il === "lum") lumAbrir();
  else abrirParametros("lum");
});
