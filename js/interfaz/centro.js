/* CENTRO DE INGENIERÍA (INICIO)
   Contadores, lista «Mis proyectos» (los guardados más recientes, con el estado del último cálculo y un buscador) y
   accesos rápidos. La vista previa del proyecto señalado está en js/interfaz/centro-vista.js. */
// Cada proyecto guarda al calcularse un resumen (res): datos pendientes, conforme o no y máxima demanda (ver update y estado)
// Foto de cada proyecto en la lista, según su tipo y uso (img/proy-*.jpg); en la vista previa va su diagrama
const CIMG_USO = {
  oficinas: ["oficina", "bancos", "cortes"],
  eventos: ["clubes", "teatros", "auditorios"],
  industria: ["comercial", "garajes", "almacenaje"]
};
function imgProy(o, t = tipoProy(o)) {
  if (t.k !== "otro") return `img/proy-${t.k === "multi" ? "edificio" : "vivienda"}.jpg`;
  const k = Object.keys(CIMG_USO).find(k => CIMG_USO[k].includes(o.uso));
  return `img/proy-${k || "comercio"}.jpg`;
}
const icoSt = (c, d) =>
  `<div class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg></div>`;
function tipoProy(o) {
  if (o.MODE === "multi") return { k: "multi", tag: "Edificio", n: "Edificio multifamiliar" };
  const U = USOS[o.uso];
  if (U) return { k: "otro", tag: U.n.split(/[ ,]/)[0], n: U.n };
  return { k: "viv", tag: "Vivienda", n: "Vivienda unifamiliar" };
}
function descProy(o, t) {
  // Corto, para una línea de la tabla: 1φ monofásico, 3φ trifásico
  const sis = { mono220: "1φ 220 V", tri380: "3φ 380/220 V", tri220: "3φ 220 V" };
  if (t.k === "multi") {
    // Departamentos del cuadro de tipos o, si el edificio se calcula desde el plano, los del diseño
    let n = (o.tipos || []).reduce((s, x) => s + (+x.cant > 0 ? Math.round(+x.cant) : 0), 0);
    if (!n) n = (datosProy(o) || {}).nd || 0;
    return `${n ? `${n} dpto${n === 1 ? "" : "s"} · ` : ""}${sis[o.sistG] || ""}`;
  }
  const a = (+o.area || 0) + (o.pisos || []).reduce((s, p) => s + (+p.area || 0), 0);
  return `${a > 0 ? fmt(a, 0) + " m² · " : ""}${sis[o.sist] || ""}`;
}
const fechaCorta = d => {
  const x = new Date(d);
  if (isNaN(x)) return "";
  const h = new Date();
  return x.toDateString() === h.toDateString()
    ? "hoy " + x.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hour12: false })
    : x.toLocaleDateString("es-PE", { day: "2-digit", month: "short" });
};
// Búsqueda en la lista (sin tildes ni mayúsculas)
const sinTilde = t =>
  String(t || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
function centro() {
  if (!$("cProys")) return;
  const arr = Object.values(libLoad())
    .filter(o => o && o.id)
    .sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt)));
  const ok = arr.filter(o => o.res && !o.res.pend && o.res.ok).length,
    pe = arr.filter(o => o.res && o.res.pend > 0).length,
    u = arr[0];
  $("cStats").innerHTML =
    `<div class="c-st">${icoSt("#8a6a00", '<path d="M3 6h7l2 2h9v11H3z"/>')}<div><span>Proyectos guardados</span><b>${arr.length}</b></div></div>` +
    `<div class="c-st">${icoSt("#1f8a4c", '<path d="M5 12.5 10 17l9-10"/>')}<div><span>Completos y conformes</span><b>${ok}</b></div></div>` +
    `<div class="c-st">${icoSt("#a86b12", '<path d="M12 3 2.5 20h19z"/><path d="M12 10v4.5M12 17.2v.3"/>')}<div><span>Con datos pendientes</span><b>${pe}</b></div></div>` +
    `<div class="c-st">${icoSt("#8a6a00", '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}<div><span>Último editado</span><b class="s">${u ? `${esc(u.p_nombre)} <small>${fechaCorta(u.savedAt)}</small>` : "—"}</b></div></div>`;
  $("cVistaCol").hidden = !arr.length;
  if (!arr.length) {
    $("cProys").innerHTML =
      `<div class="c-vacio"><p><b>Aún no tienes proyectos guardados.</b> Crea el primero o abre un ejemplo para conocer la plataforma; los proyectos se guardan solo en este navegador.</p>
    <div class="acts-row"><button type="button" class="btn sm" data-c="nuevo">Nuevo proyecto</button><button type="button" class="btn sec sm" data-c="ej" data-v="uni">Ejemplo de vivienda</button><button type="button" class="btn sec sm" data-c="ej" data-v="multi">Ejemplo de edificio</button><button type="button" class="btn sec sm" data-c="ej" data-v="com">Ejemplo de oficina</button></div></div>`;
    return;
  }
  // Lista de los más recientes (dos líneas por proyecto), o de los que coinciden con la búsqueda
  const q = sinTilde($("cBuscar") && $("cBuscar").value).trim(),
    lista = q ? arr.filter(o => sinTilde(`${o.p_nombre} ${o.p_ubic} ${o.p_prop}`).includes(q)) : arr;
  const MAX = 6,
    filas = lista
      .slice(0, MAX)
      .map(o => {
        const t = tipoProy(o),
          r = o.res;
        return `<div class="c-it${o.id === PID ? " fix" : ""}" data-id="${o.id}" title="Clic para fijarlo en la vista previa"><img src="${imgProy(o, t)}" alt="">
        <span class="c-nm"><b>${esc(o.p_nombre)}</b><span class="c-tag">${esc(t.tag)}</span>
        <small>${[esc((o.p_ubic || "").split(",")[0]), descProy(o, t), fechaCorta(o.savedAt)].filter(Boolean).join(" · ")}</small></span>
        <span class="c-md"><b>${r && r.MD ? `${fmt(r.MD / 1000, 2)} <small>kW</small>` : "—"}</b>${estProy(r)}</span>
        <button type="button" class="btn sm" data-c="abrir" data-id="${o.id}">${r && r.pend > 0 ? "Continuar" : "Abrir"}</button></div>`;
      })
      .join("");
  const pie = q
    ? `${lista.length ? `${Math.min(lista.length, MAX)} de ${lista.length} con «${esc($("cBuscar").value.trim())}».` : `Ningún proyecto coincide con «${esc($("cBuscar").value.trim())}».`}`
    : arr.length > MAX
      ? `Los ${MAX} más recientes de ${arr.length}.`
      : `${arr.length} proyecto${arr.length === 1 ? "" : "s"} en este navegador.`;
  $("cProys").innerHTML =
    (filas ? `<div class="c-lista">${filas}</div>` : "") +
    `<p class="c-pie">${pie} <button type="button" class="linkbtn" data-c="todos">Duplicar, exportar y más →</button></p>`;
  const ver = lista.slice(0, MAX).map(o => o.id);
  if (!ver.includes(C_FIJO)) C_FIJO = null;
  if (ver.length) vistaProy(C_FIJO || ver[0]);
  else $("cVista").innerHTML = `<p class="c-vnada">Escriba otro nombre o lugar para buscar.</p>`;
  if (typeof miniPintar === "function") miniPintar(ver);
}
$("cBuscar").addEventListener("input", () => centro());
$("tab-inicio").addEventListener("click", e => {
  const b = e.target.closest("[data-c],[data-herr]");
  if (!b) return;
  if (b.dataset.herr) {
    setTab("herr");
    const el = $(b.dataset.herr)?.closest(".card");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      el.classList.add("resalta");
      setTimeout(() => el.classList.remove("resalta"), 1600);
    }
    return;
  }
  const a = b.dataset.c;
  if (a === "abrir") {
    const o = libLoad()[b.dataset.id];
    if (o) {
      aplicar(o);
      setTab("calculo");
      abrirSegunFlujo();
    }
  } else if (a === "todos") setTab("proy");
  else if (a === "nuevo") asistente(true, "uni");
  else if (a === "diseno") {
    // Proyecto abierto: espacio de trabajo en la pestaña Diseño; si no hay, uno nuevo
    const n = $("p_nombre").value.trim();
    if (n && !/^EJEMPLO\b/.test(n)) {
      setTab("calculo");
      document.querySelector('#ws [data-tab-r="diseno"]')?.click();
    } else asistente(true, "uni");
  } else if (a === "pdf" || a === "metrado") {
    // Expediente o metrado del proyecto de la vista previa, o del abierto; sin proyecto, la lista para elegir uno
    const o = b.dataset.id && libLoad()[b.dataset.id];
    if (o && o.id !== PID) aplicar(o);
    const n = $("p_nombre").value.trim();
    if (!n || /^EJEMPLO\b/.test(n)) return setTab("proy");
    setTab("calculo");
    if (a === "pdf") pdfDialogo(true);
    else verVista("metrado");
  } else if (a === "ej") cargarEjemplo(b.dataset.v);
});
{
  const nv = NOVEDADES[0];
  if (nv) {
    $("cVer").textContent = nv[0];
  }
}
