/* EDITOR DE DISEÑO · BIBLIOTECA DE SÍMBOLOS
   Ventana con todos los símbolos de la Norma DGE, por grupos, con buscador. */
/* ---------- Biblioteca de símbolos: todos los de la Norma DGE, por grupos, con buscador y los usados hace poco ---------- */
const BI_VW = ventanaMovil(document.querySelector("#bibDlg .vw"), "jmg-electric-biblioteca", {
  w: 860,
  h: 600,
  minW: 520,
  minH: 340
});
const BI_REC = "jmg-electric-simbolos-recientes";
let BI_GRUPO = "";
const biRecientes = () => {
  try {
    return (JSON.parse(localStorage.getItem(BI_REC) || "[]") || []).filter(k => DS_CAT[k]).slice(0, 12);
  } catch (e) {
    return [];
  }
};
function biUsado(k) {
  if (!DS_CAT[k]) return;
  try {
    localStorage.setItem(BI_REC, JSON.stringify([k, ...biRecientes().filter(x => x !== k)].slice(0, 12)));
  } catch (e) {}
}
// Texto para buscar sin tildes ni mayúsculas
const biNorm = s =>
  String(s)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const BI_SIS = {
  alu: "alumbrado",
  tom: "tomacorrientes",
  fza: "fuerza",
  tab: "tableros",
  com: "comunicaciones telecomunicaciones",
  can: "canalizacion",
  tie: "tierra"
};
function bibAbrir() {
  if (!EPL || !PL_MOD) return toast("Primero abra el plano de arquitectura en DXF");
  dsAsegurar();
  $("bibDlg").hidden = false;
  vwFondo();
  BI_VW.abrir();
  $("biBusca").value = "";
  bibRender();
  setTimeout(() => $("biBusca").focus(), 30);
}
function bibCerrar() {
  $("bibDlg").hidden = true;
  vwFondo();
}
// Claves que cumplen la búsqueda (todas las palabras, en el nombre, el código, el grupo o el sistema)
function biBuscar(q) {
  const pal = biNorm(q).split(/\s+/).filter(Boolean);
  return Object.keys(DS_CAT).filter(k => {
    const c = DS_CAT[k],
      t = biNorm(`${c.n} ${c.c} ${c.g} ${BI_SIS[c.s] || ""} ${k}`);
    return pal.every(p => t.includes(p));
  });
}
function bibRender() {
  if ($("bibDlg").hidden) return;
  const q = $("biBusca").value.trim(),
    todas = biBuscar(q),
    rec = q ? [] : biRecientes(),
    cuenta = g => todas.filter(k => DS_CAT[k].g === g).length;
  if (BI_GRUPO && BI_GRUPO !== "rec" && !cuenta(BI_GRUPO)) BI_GRUPO = "";
  if (BI_GRUPO === "rec" && !rec.length) BI_GRUPO = "";
  $("biGrupos").innerHTML =
    `<button type="button" data-big=""${BI_GRUPO ? "" : ' class="on"'}>Todos<i>${todas.length}</i></button>` +
    (rec.length
      ? `<button type="button" data-big="rec"${BI_GRUPO === "rec" ? ' class="on"' : ""}>Usados hace poco<i>${rec.length}</i></button>`
      : "") +
    (dpBloques().length
      ? `<button type="button" data-big="blq"${BI_GRUPO === "blq" ? ' class="on"' : ""}>Mis bloques<i>${dpBloques().length}</i></button>`
      : "") +
    DS_GRUPOS.map(g => {
      const n = cuenta(g);
      return n
        ? `<button type="button" data-big="${esc(g)}"${BI_GRUPO === g ? ' class="on"' : ""}>${esc(g)}<i>${n}</i></button>`
        : "";
    }).join("");
  const tarjeta = k =>
      `<div class="bi-s" role="button" tabindex="0" data-bik="${k}" title="${esc(DS_CAT[k].n)} · ${dsCodTxt(k)}">${dsSimb(k) ? '<i class="bi-crit">criterio</i>' : ""}<button type="button" class="bi-ed" data-bie="${k}" title="Editar este símbolo (criterio del proyectista)" aria-label="Editar este símbolo">✎</button>${dsIcono(k)}<b>${esc(DS_CAT[k].n)}</b><small>${DS_CAT[k].c}</small></div>`,
    bloque = (tit, ks) =>
      ks.length ? `<h4>${esc(tit)}</h4><div class="bi-lista">${ks.map(tarjeta).join("")}</div>` : "";
  let h;
  if (BI_GRUPO === "blq") h = dpTarjetasBloques("");
  else if (BI_GRUPO === "rec") h = bloque("Usados hace poco", rec);
  else if (BI_GRUPO)
    h = bloque(
      BI_GRUPO,
      todas.filter(k => DS_CAT[k].g === BI_GRUPO)
    );
  else
    h =
      bloque("Usados hace poco", rec) +
      dpTarjetasBloques(q) +
      DS_GRUPOS.map(g =>
        bloque(
          g,
          todas.filter(k => DS_CAT[k].g === g)
        )
      ).join("");
  $("biRejilla").innerHTML =
    h ||
    `<p class="bi-vacio">Ningún símbolo coincide con «${esc(q)}». Pruebe con otra palabra o con el código de la norma.</p>`;
  $("biN").textContent = q ? `${todas.length} de ${Object.keys(DS_CAT).length} símbolos` : `${todas.length} símbolos`;
}
// Elige un símbolo: se cierra la ventana y queda listo para colocarlo
function bibElegir(k) {
  if (!DS_CAT[k]) return;
  biUsado(k);
  bibCerrar();
  if (PLH.h === "rep" || PLH.h === "rmur") {
    PLH.repK = k;
    return plOrden();
  }
  DS_SEL.clear();
  plHerr("col:" + k);
}
$("biBusca").addEventListener("input", () => {
  BI_GRUPO = "";
  bibRender();
  $("biRejilla").scrollTop = 0;
});
$("bibDlg").addEventListener("click", e => {
  if (e.target.id === "bibDlg") return bibCerrar();
  const s = e.target.closest("[data-bik]"),
    g = e.target.closest("[data-big]"),
    b = e.target.closest("[data-bi]"),
    ed = e.target.closest("[data-bie]"),
    bx = e.target.closest("[data-blqx]"),
    bq = e.target.closest("[data-blq]");
  if (ed) return siAbrir(ed.dataset.bie);
  if (bx) {
    const L = dpBloques(),
      n = L[+bx.dataset.blqx] && L[+bx.dataset.blqx].n;
    L.splice(+bx.dataset.blqx, 1);
    dpGuardarBloques(L);
    toast(`Bloque «${n}» eliminado`);
    return bibRender();
  }
  if (bq) return dpUsarBloque(+bq.dataset.blq);
  if (s) return bibElegir(s.dataset.bik);
  if (g) {
    BI_GRUPO = g.dataset.big;
    bibRender();
    $("biRejilla").scrollTop = 0;
  } else if (b && b.dataset.bi === "cerrar") bibCerrar();
  else if (b && b.dataset.bi === "max") BI_VW.maximizar();
});
$("bibDlg").addEventListener("keydown", e => {
  if (e.key === "Escape") {
    e.preventDefault();
    bibCerrar();
  } else if (e.key === "Enter" && e.target.id === "biBusca") {
    e.preventDefault();
    const p = $("biRejilla").querySelector("[data-bik]");
    if (p) bibElegir(p.dataset.bik);
  } else if (e.key === "Enter" && e.target.dataset && e.target.dataset.bik) {
    e.preventDefault();
    bibElegir(e.target.dataset.bik);
  } else if (e.key === "ArrowDown" && e.target.id === "biBusca") {
    e.preventDefault();
    const p = $("biRejilla").querySelector("[data-bik]");
    if (p) p.focus();
  }
  e.stopPropagation();
});
