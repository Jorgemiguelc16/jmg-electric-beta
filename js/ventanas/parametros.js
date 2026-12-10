/* PARÁMETROS DE DISEÑO
   Ventana (cinta: Parámetros › Parámetros de diseño) con todos los criterios del proyecto, armada a partir de los
   mismos campos del formulario de parámetros (fieldsets fs-p-… de index.html): mismas opciones, mismos textos de
   ayuda (HLP) y mismas normas, de modo que nunca se desincronizan.
   - A la izquierda, un buscador y las secciones, cada una con cuántos parámetros tiene, cuántos difieren del valor de
     la plataforma y cuántos cambios hay sin aplicar.
   - Al centro, la sección con su norma y su explicación, y cada parámetro en una tarjeta: su nombre, si lo fija una
     norma (con la referencia) o es criterio del proyectista, su unidad, su explicación completa, el valor de la
     plataforma con «Restablecer» y, si se cambió, el valor anterior. Con texto en el buscador, los parámetros de
     todas las secciones que coinciden.
   - A la derecha, el efecto en el cálculo: los resultados principales antes y después de los cambios pendientes, la
     lista de esos cambios y la franja del proyecto (vista previa).
   Los cambios quedan pendientes (PP_PEND) hasta «Aplicar» o «Aceptar»; entonces se escriben en los campos del
   formulario con cambiarDato(), como si se hubieran escrito allí, y el cálculo, las validaciones y el historial
   (deshacer) funcionan igual. */
let PP_PEND = null,
  PP_TAB = "car",
  PP_BUS = "";
const PP_VW = ventanaMovil(document.querySelector("#ppDlg .vw"), "jmg-electric-parametros", {
  w: 1180,
  h: 680,
  minW: 760,
  minH: 420
});
// Secciones: los grupos del formulario que reúne cada una, su título y su ícono (trazos de 24 × 24)
const PP_TABS = {
  car: ["fs-p-car"],
  cond: ["fs-p-cond"],
  prot: ["fs-p-prot", "fs-p-dv"],
  pat: ["fs-p-pat", "fs-p-pozo", "fs-p-met"],
  alt: ["fs-p-alt"],
  lum: ["fs-p-lum"],
  bm: ["fs-p-bm"],
  mat: ["fs-p-mat"]
};
const PP_SEC = {
  car: ["Cargas y circuitos", "M4 6h16M4 12h10M4 18h6M17 15l3 3-3 3"],
  cond: ["Conductores", "M3 8c4 0 4 8 9 8s5-8 9-8M3 12h3M18 12h3"],
  prot: ["Protección y ΔV", "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z M9 12l2 2 4-4"],
  pat: ["Tierra y metrado", "M12 3v10M6 13h12M8 16h8M10 19h4"],
  alt: ["Alturas", "M6 3v18M3 6l3-3 3 3M3 18l3 3 3-3M12 8h8M12 12h6M12 16h8"],
  lum: ["Iluminación", "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"],
  bm: ["Banco de medidores", "M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM13 13h7v6h-7z"],
  mat: ["Materiales", "M4 4h7v7H4zM13 4h7v7h-7zM4 15h16M4 19h11"]
};
function parametros(abrir) {
  if (abrir) {
    PP_PEND = {};
    $("ppDlg").hidden = false;
    vwFondo();
    PP_VW.abrir();
    renderParam();
  } else {
    PP_PEND = null;
    $("ppDlg").hidden = true;
    vwFondo();
    // Abierta desde el cálculo de iluminación: se vuelve a él
    if (typeof ilVolver === "function") ilVolver();
  }
}
// Texto propio de una etiqueta (sin el de su control)
const ppTexto = lb =>
  [...lb.childNodes]
    .filter(n => n.nodeType === 3 || (n.nodeType === 1 && n.classList.contains("lt")))
    .map(n => n.textContent)
    .join("")
    .trim();
// Nombre y unidad de un parámetro: «Desperdicio … (%)» → ["Desperdicio …", "%"]
function ppNombre(lb) {
  const t = ppTexto(lb),
    m = t.match(/^(.*?)\s*\(([^()]{1,8})\)$/);
  return m && !/\d/.test(m[2].replace(/[²³]/g, "")) ? [m[1], m[2]] : [t, ""];
}
/* Origen de un parámetro según su explicación: «Criterio», «Concesionaria» o «Dato del proyecto» si la explicación
   empieza así; si no, la referencia a la norma si la nombra (Regla, Tabla, Art., Norma, EM.010, A.120, NTP, IEC) */
function ppOrigen(ay) {
  // Si la explicación empieza diciendo que es criterio, lo es aunque cite la norma que lo pide (EM.010, Art. 6.5)
  if (/^criterio/i.test(String(ay || "").trim())) return ["crit", "Criterio"];
  // Valores que da la concesionaria o que salen del proyecto (medidos en campo o de la arquitectura)
  if (/^dato de la concesionaria/i.test(String(ay || "").trim())) return ["conc", "Concesionaria"];
  if (/^dato del proyecto/i.test(String(ay || "").trim())) return ["dato", "Dato del proyecto"];
  const t = String(ay || ""),
    m = t.match(
      /(Reglas? \d{3}-\d{3,4}(?:\(\d+\))?(?:\([a-z]\))?|Tabla \d+[A-Z]?|EM\.010(?:, Art\. [\d.]+)?|A\.120(?:, Art\. \d+)?|A\.130|NTP [\d.\-]+|IEC [\d\-]+|Norma DGE)/
    );
  if (m) return ["norma", m[1]];
  if (/criterio/i.test(t)) return ["crit", "Criterio"];
  return ["", ""];
}
const PP_ORIG_TIT = {
  norma: "Lo fija la norma",
  crit: "Criterio del proyectista: editable",
  conc: "Lo da la concesionaria: confirme el de su proyecto",
  dato: "Dato del proyecto: medido en campo o de la arquitectura"
};
// Texto de un valor: el de la opción en las listas
const ppValTxt = (c, v) =>
  c.tagName === "SELECT" ? ([...c.options].find(o => o.value === String(v))?.textContent ?? v) : v === "" ? "—" : v;
// Campos (etiqueta y control) de una sección
const ppCampos = sec =>
  PP_TABS[sec]
    .flatMap(fid => ($(fid) ? [...$(fid).querySelectorAll("label")] : []))
    .filter(lb => {
      const c = lb.querySelector("input,select");
      return c && c.id;
    });
function ppTarjeta(lb) {
  const c = lb.querySelector("input,select"),
    id = c.id,
    v = id in PP_PEND ? PP_PEND[id] : c.value,
    mod = id in PP_PEND,
    def = typeof DEFV !== "undefined" ? DEFV[id] : undefined,
    [nom, uni] = ppNombre(lb),
    ay = lb.dataset.ayuda || c.dataset.ayuda || "",
    [tipo, ref] = ppOrigen(ay),
    inv = c.classList.contains("inv") ? " tc-falta" : "",
    a = `data-pp="${id}" aria-label="${esc(nom)}"`;
  const ctl =
    c.tagName === "SELECT"
      ? `<select ${a}>${[...c.options].map(o => `<option value="${esc(o.value)}"${o.value === v ? " selected" : ""}>${esc(o.textContent)}</option>`).join("")}</select>`
      : `<input ${a} type="${c.type}"${["step", "min", "max", "list"].map(k => (c.getAttribute(k) ? ` ${k}="${esc(c.getAttribute(k))}"` : "")).join("")} value="${esc(v)}">`;
  const distinto = def !== undefined && String(v) !== String(def),
    // Valores usuales para elegir (data-ops="valor:nombre:detalle|…"); el número se puede escribir igual
    ops = (c.dataset.ops || "")
      .split("|")
      .filter(Boolean)
      .map(o => o.split(":"))
      .map(
        ([x, n, d]) =>
          `<button type="button" class="pp-op${parseFloat(v) === parseFloat(x) ? " on" : ""}" data-ppop="${id}" data-v="${esc(x)}" title="${esc(d ? `${n}: ${d}` : n)}">${esc(n)} · ${esc(fmt(parseFloat(x), 1))}</button>`
      )
      .join("");
  return `<div class="pp-c${mod ? " mod" : ""}${inv}" data-ppc="${id}">
    <div class="pp-c-cab"><label class="pp-c-nom" for="pp-${id}">${esc(nom)}</label>${tipo ? `<span class="pp-tag ${tipo}" title="${PP_ORIG_TIT[tipo]}">${esc(ref)}</span>` : ""}</div>
    <div class="pp-c-ctl fc-e pp-f">${ctl.replace(`data-pp="${id}"`, `data-pp="${id}" id="pp-${id}"`)}${uni ? `<span class="pp-uni">${esc(uni)}</span>` : ""}</div>${ops ? `<div class="pp-ops">${ops}</div>` : ""}
    ${ay ? `<p class="pp-c-ay">${esc(ay)}</p>` : ""}
    <div class="pp-c-pie">${def !== undefined ? `<span>Plataforma: <b>${esc(ppValTxt(c, def))}${uni && c.tagName !== "SELECT" ? " " + esc(uni) : ""}</b></span>` : ""}${mod ? `<span class="pp-antes">Antes: ${esc(ppValTxt(c, c.value))}</span>` : ""}${distinto ? `<button type="button" class="pp-rest" data-ppr="${id}" title="Volver al valor de la plataforma">↺ Restablecer</button>` : ""}</div>
  </div>`;
}
// Encabezado de un grupo del formulario: su título, su norma y su explicación
function ppGrupo(fid, campos) {
  const fs = $(fid);
  if (!fs) return "";
  const lg = fs.querySelector("legend"),
    tit = [...lg.childNodes]
      .filter(n => n.nodeType === 3)
      .map(n => n.textContent)
      .join("")
      .trim(),
    norma = lg.querySelector("small")?.textContent || "",
    hint = [...fs.querySelectorAll(".hint")].map(p => p.textContent.trim()).join(" ");
  return `<section class="pp-grp"><header><h3>${esc(tit)}</h3>${norma ? `<span class="pp-tag ${/criterio/i.test(norma) ? "crit" : /concesionaria/i.test(norma) ? "conc" : "norma"}">${esc(norma)}</span>` : ""}</header>${hint ? `<p class="pp-grp-d">${esc(hint)}</p>` : ""}<div class="pp-cards">${campos.map(ppTarjeta).join("")}</div></section>`;
}
// Navegación: cada sección con sus parámetros, los distintos de la plataforma y los cambios pendientes
function ppNav() {
  $("ppTabs").innerHTML = Object.entries(PP_SEC)
    .map(([k, [t, ico]]) => {
      const cs = ppCampos(k),
        ids = cs.map(lb => lb.querySelector("input,select").id),
        dif = ids.filter(id => DEFV[id] !== undefined && String($(id).value) !== String(DEFV[id])).length,
        pen = ids.filter(id => id in PP_PEND).length;
      return `<button type="button" role="tab" data-ppt="${k}" aria-selected="${k === PP_TAB && !PP_BUS}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ico}"/></svg><span><b>${esc(t)}</b><small>${cs.length} parámetros${dif ? ` · ${dif} propio${dif > 1 ? "s" : ""}` : ""}</small></span>${pen ? `<em title="Cambios sin aplicar">${pen}</em>` : ""}</button>`;
    })
    .join("");
}
function renderParam() {
  if (!PP_PEND) return;
  ppNav();
  const q = PP_BUS.trim().toLowerCase();
  if (q) {
    // Búsqueda en todas las secciones: por nombre, explicación o valor de la lista
    const hits = Object.keys(PP_TABS).flatMap(k =>
      ppCampos(k)
        .filter(lb => `${ppTexto(lb)} ${lb.dataset.ayuda || ""}`.toLowerCase().includes(q))
        .map(lb => [k, lb])
    );
    $("ppCab").innerHTML =
      `<h2>Resultados de «${esc(PP_BUS.trim())}»</h2><p>${hits.length} parámetro${hits.length === 1 ? "" : "s"} en todas las secciones</p>`;
    $("ppBody").innerHTML = hits.length
      ? Object.keys(PP_SEC)
          .filter(k => hits.some(h => h[0] === k))
          .map(
            k =>
              `<section class="pp-grp"><header><h3>${esc(PP_SEC[k][0])}</h3></header><div class="pp-cards">${hits
                .filter(h => h[0] === k)
                .map(h => ppTarjeta(h[1]))
                .join("")}</div></section>`
          )
          .join("")
      : '<p class="pp-vacio">Ningún parámetro coincide. Pruebe con otra palabra (por ejemplo «caída», «tierra» o «altura»).</p>';
  } else {
    const cs = ppCampos(PP_TAB);
    $("ppCab").innerHTML =
      `<h2>${esc(PP_SEC[PP_TAB][0])}</h2><p>${cs.length} parámetros · se guardan con el proyecto. Cada uno indica de dónde sale su valor: la norma, el criterio del proyectista, la concesionaria o los datos del proyecto.</p>`;
    $("ppBody").innerHTML = PP_TABS[PP_TAB].map(fid =>
      ppGrupo(
        fid,
        cs.filter(lb => lb.closest("fieldset").id === fid)
      )
    ).join("");
  }
  ppPie();
}
// Efecto en el cálculo: los resultados principales antes y después de los cambios pendientes
let PP_T = null;
function ppRes() {
  const el = $("ppRes");
  if (!el) return;
  const hay = Object.keys(PP_PEND || {}).length,
    r = hay ? previaCampos(PP_PEND) : LAST;
  el.className = "tc-res" + (hay ? " previa" : "");
  el.innerHTML = franjaProyecto(r, hay && !!r);
  const res = x => {
    if (!x) return null;
    const a = x.alims[0];
    return {
      md: fmt((x.mode === "multi" ? x.MD : x.md.MD) / 1000, 2) + " kW",
      ali: `${a.s.n}-1×${a.S} mm²`,
      itm: `${a.s.tri ? 3 : 2}×${a.itm ?? "—"} A`,
      dv: fmt(Math.max(...x.alims.map(z => z.dvAc), ...x.circ.map(q => q.dVt)), 2) + " %",
      nc: String(x.circ.length),
      ok: x.alims.every(z => z.ok) && x.circ.every(q => q.ok) ? "Conforme" : "Revisar"
    };
  };
  const A = res(LAST),
    B = hay ? res(r) : A,
    filas = [
      ["Máxima demanda", "md"],
      ["Alimentador", "ali"],
      ["Interruptor", "itm"],
      ["ΔV máxima", "dv"],
      ["Circuitos", "nc"],
      ["Estado", "ok"]
    ];
  const cambios = Object.entries(PP_PEND || {}).map(([id, v]) => {
    const c = $(id),
      lb = c && c.closest("label");
    return `<li><b>${esc(lb ? ppNombre(lb)[0] : id)}</b><span>${esc(ppValTxt(c, c.value))} → <i>${esc(ppValTxt(c, v))}</i></span></li>`;
  });
  $("ppImp").innerHTML = A
    ? `<h4>Efecto en el cálculo</h4><table class="pp-ef"><thead><tr><th></th><th>Actual</th><th>${hay ? "Con los cambios" : "—"}</th></tr></thead><tbody>${filas
        .map(([t, k]) => {
          const b = B ? B[k] : "—",
            cam = hay && B && b !== A[k];
          return `<tr${cam ? ' class="cam"' : ""}><td>${t}</td><td>${esc(A[k])}</td><td>${hay ? esc(b) : ""}</td></tr>`;
        })
        .join(
          ""
        )}</tbody></table><h4>Cambios sin aplicar</h4>${cambios.length ? `<ul class="pp-cam">${cambios.join("")}</ul>` : '<p class="pp-vacio">Ninguno. Cambie un parámetro para ver aquí su efecto antes de aplicarlo.</p>'}`
    : '<p class="pp-vacio">Complete los datos del proyecto para ver el efecto de los parámetros en el cálculo.</p>';
}
function ppPie() {
  clearTimeout(PP_T);
  PP_T = setTimeout(ppRes, 200);
  const n = Object.keys(PP_PEND || {}).length;
  $("ppApply").disabled = !n;
  $("ppNota").textContent = n ? `${n} cambio${n > 1 ? "s" : ""} sin aplicar` : "";
}
// Escribe los valores en los datos del proyecto (PROY, con sus efectos) y recalcula
function aplicarParam() {
  const ids = Object.keys(PP_PEND || {});
  if (!ids.length) return;
  ids.forEach(id => cambiarDato(id, PP_PEND[id]));
  PP_PEND = {};
  calcularAhora();
  histPush();
  toast("Parámetros aplicados");
  renderParam();
}
// Marca un parámetro como cambiado (o no, si vuelve a su valor) sin redibujar la tarjeta que se está escribiendo
function ppMarcar(id, v) {
  if (String(v) === String($(id).value)) delete PP_PEND[id];
  else PP_PEND[id] = v;
  const card = document.querySelector(`#ppBody [data-ppc="${id}"]`);
  if (card) card.classList.toggle("mod", id in PP_PEND);
  ppPie();
}
$("ppDlg").addEventListener("input", e => {
  if (e.target.id === "ppBus") {
    PP_BUS = e.target.value;
    return renderParam();
  }
  const el = e.target.closest("[data-pp]");
  if (!el || !PP_PEND) return;
  ppMarcar(el.dataset.pp, el.value);
});
// Al terminar de escribir o al elegir, la tarjeta se redibuja (valor anterior, restablecer) y la navegación también
$("ppDlg").addEventListener("change", e => {
  const el = e.target.closest("[data-pp]");
  if (!el || !PP_PEND) return;
  ppMarcar(el.dataset.pp, el.value);
  const id = el.dataset.pp,
    lb = $(id) && $(id).closest("label"),
    card = document.querySelector(`#ppBody [data-ppc="${id}"]`);
  if (lb && card) {
    card.outerHTML = ppTarjeta(lb);
    const otro = document.querySelector(`#ppBody [data-pp="${id}"]`);
    if (otro && document.activeElement === document.body) otro.focus({ preventScroll: true });
  }
  ppNav();
});
$("ppDlg").addEventListener("click", e => {
  const t = e.target.closest("[data-ppt]");
  if (t) {
    PP_TAB = t.dataset.ppt;
    PP_BUS = "";
    $("ppBus").value = "";
    renderParam();
    $("ppBody").scrollTop = 0;
    return;
  }
  const op = e.target.closest("[data-ppop]");
  if (op) {
    ppMarcar(op.dataset.ppop, op.dataset.v);
    return renderParam();
  }
  const rs = e.target.closest("[data-ppr]");
  if (rs) {
    const id = rs.dataset.ppr;
    ppMarcar(id, DEFV[id]);
    return renderParam();
  }
  const b = e.target.closest("[data-ppa]");
  if (!b) return;
  const a = b.dataset.ppa;
  if (a === "ok") {
    aplicarParam();
    parametros(false);
  } else if (a === "apply") aplicarParam();
  else if (a === "cancel") parametros(false);
  else if (a === "max") PP_VW.maximizar();
});
// Enter en un dato aplica, como en la ficha del circuito; Esc cierra sin aplicar
$("ppDlg").addEventListener("keydown", e => {
  if (e.target.matches("[data-pp]") && e.key === "Enter") {
    e.preventDefault();
    ppMarcar(e.target.dataset.pp, e.target.value);
    aplicarParam();
  }
});
addEventListener("keydown", e => {
  if (e.key === "Escape" && !$("ppDlg").hidden) parametros(false);
});
