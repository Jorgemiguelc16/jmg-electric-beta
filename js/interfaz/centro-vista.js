/* VISTA PREVIA DEL INICIO (columna central de «Mis proyectos»)
   Muestra el proyecto señalado en la lista: un unifilar simplificado, dibujado para ese tamaño con letra legible
   (interruptor general, barra del tablero y sus circuitos o, en un edificio, sus tableros), sus cifras principales y
   las acciones. Clic en el dibujo: el unifilar completo en grande. Si el proyecto tiene diseño, también su plano
   (miniatura de js/interfaz/miniaturas.js). Los datos salen de calcular() con los datos guardados del proyecto (el
   cálculo no lee la pantalla ni cambia el proyecto abierto). */

// Datos del último cálculo (se guardan en res al calcular, ver interfaz.js; los proyectos de antes se calculan aquí)
function resumenDatos(r) {
  const a = (r && r.alims && r.alims[0]) || {};
  return {
    Pi: Math.round(r.CI || 0),
    nc: (r.circ || []).length,
    nd: r.mode === "multi" ? (r.units || []).length : 0,
    ig: a.itm ? `${a.s && a.s.tri ? 3 : 2}×${a.itm} A` : "",
    al: a.S ? `${fmt(a.S, a.S < 10 ? 1 : 0)} mm²` : ""
  };
}
// Resultado del cálculo de un proyecto guardado (completo); los guardados solo en la base del navegador se leen antes
const CALC_P = new Map(),
  LEYENDO_P = new Set();
function calcProy(o) {
  if (!o || !o.res || o.res.pend > 0 || typeof calcular !== "function") return null;
  const k = o.id + "|" + o.savedAt;
  if (CALC_P.has(k)) return CALC_P.get(k);
  if (o._idb) {
    if (!LEYENDO_P.has(k) && typeof alLeer === "function") {
      LEYENDO_P.add(k);
      alLeer(LKEY + "/" + o.id)
        .then(c => {
          if (!c) return;
          CALC_P.set(k, calcSeguro(c));
          if ($("cVista").dataset.id === o.id) vistaProy(o.id);
        })
        .catch(() => {});
    }
    return null;
  }
  CALC_P.set(k, calcSeguro(o));
  return CALC_P.get(k);
}
function calcSeguro(o) {
  try {
    return calcular(JSON.parse(JSON.stringify(o)));
  } catch (e) {
    return null;
  }
}
function datosProy(o) {
  const r = o && o.res;
  if (!r || r.pend > 0) return null;
  if (r.Pi != null) return r;
  const R = calcProy(o);
  return R ? resumenDatos(R) : null;
}
// Estado del último cálculo: insignia sobria con su ícono (conforme, datos pendientes, revisar o sin calcular)
const EST_ICO = {
  okk: '<path d="M4 8.5 7 11.5 12.5 5"/>',
  pend: '<circle cx="8" cy="8" r="5.5"/><path d="M8 5v3.2l2 1.3"/>',
  bad: '<path d="M8 4v5M8 11.6v.2"/>',
  sin: '<path d="M3.5 8a4.5 4.5 0 1 0 1.4-3.3M3.5 3v2.2h2.2"/>'
};
function estProy(r) {
  const b = (c, t, tit) =>
    `<span class="c-est ${c}"${tit ? ` title="${tit}"` : ""}><svg viewBox="0 0 16 16" aria-hidden="true">${EST_ICO[c]}</svg>${t}</span>`;
  return !r
    ? b("sin", "Sin calcular", "Abra el proyecto una vez para ver su estado")
    : r.pend > 0
      ? b("pend", `${r.pend} dato${r.pend === 1 ? "" : "s"} pendiente${r.pend === 1 ? "" : "s"}`)
      : r.ok
        ? b("okk", "Conforme")
        : b("bad", "Revisar");
}

/* Unifilar simplificado (SVG de 320 × 150): acometida, medidor e interruptor general con su alimentador; la barra del
   tablero general y, colgando de ella, cada circuito (con su interruptor y su nombre) o cada tablero (con su nombre y
   unidades). Si no caben, los últimos se resumen en «+ n». */
function uniMini(R) {
  const W = 320,
    BAR = 66,
    x0 = 22,
    TINTA = "#1d2733",
    GRIS = "#6b7480",
    CU = "#a0592b",
    multi = R.mode === "multi",
    a0 = R.alims[0] || {},
    pol = a => (a && a.s && a.s.tri ? 3 : 2),
    o = [];
  const L = (x1, y1, x2, y2, w = 1.4, c = TINTA) =>
    o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}"/>`);
  const T = (x, y, t, { s = 9, b = 0, a = "start", f = TINTA } = {}) =>
    o.push(
      `<text x="${x}" y="${y}" font-size="${s}"${b ? ' font-weight="700"' : ""} text-anchor="${a}" fill="${f}">${esc(t)}</text>`
    );
  // Interruptor: aspa arriba y la cuchilla inclinada (como en el unifilar de la lámina)
  const itm = (x, y) => {
    L(x - 2.6, y - 2.6, x + 2.6, y + 2.6, 1.2);
    L(x + 2.6, y - 2.6, x - 2.6, y + 2.6, 1.2);
    L(x, y + 12, x - 6, y + 2, 1.5);
  };
  const main = multi ? "TG" : (R.tabs[0] || {}).tab || "TG";
  // Acometida, medidor e interruptor general
  L(x0, 2, x0, 14);
  o.push(`<rect x="${x0 - 8}" y="14" width="16" height="12" fill="#fff" stroke="${TINTA}" stroke-width="1.2"/>`);
  T(x0, 23.5, "Wh", { s: 6.5, b: 1, a: "middle" });
  L(x0, 26, x0, 34);
  itm(x0, 36);
  L(x0, 48, x0, BAR);
  T(x0 + 12, 22, multi ? "Acometida · banco de medidores" : "Acometida · medidor", { s: 8.5, f: GRIS });
  T(x0 + 12, 42, `Interruptor general ${pol(a0)}×${a0.itm} A`, { s: 10, b: 1 });
  if (a0.S) T(x0 + 12, 54, `Alimentador ${fmt(a0.S, a0.S < 10 ? 1 : 0)} mm²`, { s: 8.5, f: GRIS });
  // Ramas de la barra: tableros (edificio, o subtableros de la vivienda) y circuitos del tablero general
  const tabs = R.tabs
    .filter(t => t.tab !== main && t.feeder > 0)
    .map(t => ({
      box: t.tab,
      sub: ((t.desc || "").match(/(\d+) unidad/) || [])[1],
      a: R.alims[t.feeder] || {},
      t: t.desc
    }));
  const circ = multi
    ? []
    : R.circ.filter(c => c.tab === main).map(c => ({ id: c.id, itm: c.itm, t: `${c.id} · ${c.desc}` }));
  let ramas = [...circ, ...tabs];
  const x1 = 64,
    x2 = W - 6,
    cabe = Math.max(1, Math.floor((x2 - x1) / (tabs.length ? 40 : 25))),
    mas = ramas.length > cabe ? ramas.length - (cabe - 1) : 0;
  if (mas) ramas = ramas.slice(0, cabe - 1);
  const n = ramas.length + (mas ? 1 : 0),
    paso = Math.min(tabs.length ? 62 : 34, (x2 - x1) / Math.max(1, n)),
    xs = i => x1 + paso * (i + 0.5);
  const fin = Math.min(x2, xs(n - 1) + paso / 2 + 4);
  o.push(`<rect x="${x0 - 6}" y="${BAR - 2}" width="${fin - x0 + 6}" height="4" fill="${CU}"/>`);
  T(fin, BAR - 6, multi ? "Banco de medidores · barra general" : `${main} · tablero general`, {
    s: 8.5,
    b: 1,
    a: "end"
  });
  ramas.forEach((q, i) => {
    const x = xs(i);
    o.push(`<g><title>${esc(q.t || q.box)}</title>`);
    L(x, BAR + 2, x, 76);
    itm(x, 78);
    T(x + 4, 96, q.box ? `${pol(q.a)}×${q.a.itm}` : `${q.itm} A`, { s: 8 });
    if (q.box) {
      const bw = Math.min(paso - 6, 56);
      L(x, 90, x, 106);
      o.push(
        `<rect x="${x - bw / 2}" y="106" width="${bw}" height="20" rx="2" fill="#f1f4f8" stroke="#14304f" stroke-width="1.2"/>`
      );
      T(x, 120, q.box, { s: 9, b: 1, a: "middle", f: "#14304f" });
      if (q.sub) T(x, 138, `× ${q.sub}`, { s: 8, a: "middle", f: GRIS });
    } else {
      L(x, 90, x, 114);
      o.push(`<path d="M${x - 3} ${114}L${x + 3} ${114}L${x} ${121}Z" fill="${TINTA}"/>`);
      T(x, 135, q.id, { s: 9.5, b: 1, a: "middle" });
    }
    o.push("</g>");
  });
  if (mas) T(xs(n - 1), 100, `+ ${mas}`, { s: 9, b: 1, a: "middle", f: GRIS });
  return `<svg viewBox="0 0 ${W} 146" font-family="Arial, Helvetica, sans-serif" role="img" aria-label="Unifilar simplificado">${o.join("")}</svg>`;
}

// Vista previa: el proyecto que se señala en la lista
let C_FIJO = null,
  C_HOVER = null,
  C_VER = "u";
function vistaProy(id) {
  const o = libLoad()[id];
  if (!o || !$("cVista")) return;
  document.querySelectorAll("#cProys .c-it").forEach(e => {
    e.classList.toggle("sel", e.dataset.id === id);
    e.classList.toggle("pin", e.dataset.id === C_FIJO);
  });
  $("cFijo").hidden = !C_FIJO;
  const t = tipoProy(o),
    r = o.res,
    d = datosProy(o) || {},
    R = calcProy(o),
    m = typeof MINIS !== "undefined" && MINIS.get(id),
    plano = m && m.k === "d" && m.img;
  const fila = (k, v) => (v ? `<div><span>${k}</span><b>${v}</b></div>` : ""),
    kw = w => (w ? `${fmt(w / 1000, 2)} <small>kW</small>` : "—");
  const ver = plano && (C_VER === "d" || !R) ? "d" : R ? "u" : "f";
  const fig =
    ver === "u"
      ? `<button type="button" class="c-vuni" data-c="ampliar" data-id="${id}" title="Ver el unifilar completo">${uniMini(R)}<span>Unifilar · clic para ampliar</span></button>`
      : ver === "d"
        ? `<div class="c-vimg"><img src="${plano}" alt="Plano con el diseño"><span>Diseño</span></div>`
        : `<div class="c-vimg"><img src="${imgProy(o, t)}" alt=""><span>${r && r.pend > 0 ? "Complete los datos para ver su unifilar" : ""}</span></div>`;
  $("cVista").dataset.id = id;
  $("cVista").innerHTML =
    (plano && R
      ? `<div class="c-vtab"><button type="button" data-vt="u"${ver === "u" ? ' class="on"' : ""}>Unifilar</button><button type="button" data-vt="d"${ver === "d" ? ' class="on"' : ""}>Plano</button></div>`
      : "") +
    `${fig}
    <h3>${esc(o.p_nombre)}<span class="c-tag">${esc(t.tag)}</span></h3>
    <div class="c-vnum"><div><span>Máx. demanda</span><b>${kw(r && r.MD)}</b></div><div><span>Pot. instalada</span><b>${kw(d.Pi)}</b></div><div><span>Circuitos</span><b>${d.nc || "—"}</b></div></div>
    <div class="c-vdat">${fila("Lugar y datos", [esc((o.p_ubic || "").split(",")[0]), descProy(o, t)].filter(Boolean).join(" · "))}${fila("Estado", `<small>${fechaCorta(o.savedAt)}</small>${estProy(r)}`)}</div>
    <div class="c-vact"><button type="button" class="btn sm" data-c="abrir" data-id="${id}">${r && r.pend > 0 ? "Continuar" : "Abrir"}</button><button type="button" class="btn sec sm" data-c="pdf" data-id="${id}">Expediente PDF</button><button type="button" class="btn sec sm" data-c="metrado" data-id="${id}">Metrado</button></div>`;
}
// Unifilar completo en grande (el mismo de la lámina), sobre la página
function ampliarUni(id) {
  const o = libLoad()[id],
    R = calcProy(o);
  if (!R || typeof unifilar !== "function") return;
  let u;
  try {
    u = unifilar(R);
  } catch (e) {
    return;
  }
  const v = document.createElement("div");
  v.className = "c-ampliar";
  v.innerHTML = `<div class="c-amp-box" role="dialog" aria-label="Diagrama unifilar"><div class="c-amp-h"><b>${esc(o.p_nombre)}</b><span>Diagrama unifilar</span><button type="button" class="btn sm" data-c="abrir" data-id="${id}">Abrir proyecto</button><button type="button" class="c-amp-x" aria-label="Cerrar" title="Cerrar (Esc)">✕</button></div><div class="c-amp-c">${u.svg}</div></div>`;
  const cerrar = () => {
    v.remove();
    removeEventListener("keydown", tecla);
  };
  const tecla = e => e.key === "Escape" && cerrar();
  v.addEventListener("click", e => {
    if (e.target === v || e.target.closest(".c-amp-x")) cerrar();
    else if (e.target.closest("[data-c=abrir]")) {
      cerrar();
      const p = libLoad()[id];
      if (p) {
        aplicar(p);
        setTab("calculo");
        abrirSegunFlujo();
      }
    }
  });
  addEventListener("keydown", tecla);
  document.body.appendChild(v);
}
// Pasar el mouse muestra el proyecto (con una pausa corta, para no cambiarlo al cruzar la lista); con uno fijado, no cambia
$("cProys").addEventListener("mouseover", e => {
  const it = e.target.closest(".c-it");
  clearTimeout(C_HOVER);
  if (it && !C_FIJO && !it.classList.contains("sel")) C_HOVER = setTimeout(() => vistaProy(it.dataset.id), 140);
});
$("cProys").addEventListener("mouseleave", () => clearTimeout(C_HOVER));
$("cProys").addEventListener("click", e => {
  const it = e.target.closest(".c-it");
  if (!it || e.target.closest("button")) return;
  C_FIJO = C_FIJO === it.dataset.id ? null : it.dataset.id;
  vistaProy(it.dataset.id);
});
$("cFijo").addEventListener("click", () => {
  C_FIJO = null;
  vistaProy($("cVista").dataset.id);
});
$("cVista").addEventListener("click", e => {
  const b = e.target.closest("[data-vt]");
  if (b) {
    C_VER = b.dataset.vt;
    vistaProy($("cVista").dataset.id);
  } else if (e.target.closest("[data-c=ampliar]")) {
    e.stopPropagation();
    ampliarUni($("cVista").dataset.id);
  }
});
