/* ADMINISTRADOR DE CAPAS del editor de diseño (botón Capas de la cinta)
   Ventana con todas las capas: las del diseño eléctrico (nombre, color, tipo de línea, visible, bloqueada y capa
   actual, que se pueden cambiar; nuevas capas y eliminar las vacías) y las del plano de arquitectura (solo se
   muestran, ocultan o eliminan: son una referencia). Se eligen varias con Ctrl o Mayús + clic. Una capa de
   arquitectura eliminada (EPL.capX) queda siempre oculta y fuera de la lista, y apagada en el DXF; el archivo del
   arquitecto no cambia y se restaura cuando se quiera. Los cambios van a la copia del editor, con su deshacer, como todo lo
   del editor; pasan al proyecto con Aplicar. */
const CA_VW = ventanaMovil(document.querySelector("#capasDlg .vw"), "jmg-electric-capas", {
  w: 900,
  h: 540,
  minW: 640,
  minH: 320
});
// Fila elegida (la última) y todas las elegidas
let CA_FILA = null,
  CA_SEL = new Set();
const caElegir = id => {
  CA_FILA = id;
  CA_SEL = new Set(id ? [id] : []);
};
// Capas de arquitectura eliminadas, y mostrar todas las que no lo están
const plCapX = () => new Set((EPL && EPL.capX) || []);
const plTodasVisibles = () => (EPL.ocultas = [...plCapX()]);
// Elimina (o restaura) capas del plano de arquitectura
function plEliminarCapas(L) {
  EPL.capX = [...new Set([...(EPL.capX || []), ...L])];
  EPL.ocultas = [...new Set([...EPL.ocultas, ...L])];
  PL_ASEL.clear();
  PLH.obj = -1;
}
function plRestaurarCapas() {
  const X = plCapX();
  delete EPL.capX;
  EPL.ocultas = EPL.ocultas.filter(n => !X.has(n));
}
// Las que se eliminan con «Eliminar desactivadas»: las ocultas de la arquitectura
const caApagadas = () => {
  const oc = new Set(EPL.ocultas),
    X = plCapX();
  return Object.keys(PL_MOD.capas).filter(n => PL_MOD.capas[n].n > 0 && oc.has(n) && !X.has(n));
};
function capasAbrir() {
  if (!EPL || !PL_MOD) return toast("Primero abra el plano de arquitectura en DXF");
  dsAsegurar();
  $("capasDlg").hidden = false;
  vwFondo();
  CA_VW.abrir();
  capasRender();
}
// Pestañas: capas y colores de circuitos (js/editor/dibujo/colores.js)
function caPestana(p) {
  const cir = p === "cir";
  $("caPane").hidden = cir;
  $("ccPane").hidden = !cir;
  document
    .querySelectorAll("#capasDlg [data-cct]")
    .forEach(b => b.setAttribute("aria-selected", String(b.dataset.cct === p)));
  $("caNota").style.visibility = cir ? "hidden" : "";
  capasRender();
}
function capasCerrar() {
  $("capasDlg").hidden = true;
  vwFondo();
}
// Elementos del diseño por capa
const caCuenta = () => {
  const n = {};
  dsD().els.forEach(el => (n[el.capa] = (n[el.capa] || 0) + 1));
  return n;
};
function capasRender() {
  if ($("capasDlg").hidden || !EPL || !PL_MOD) return;
  if (!$("ccPane").hidden) ccRender();
  const D = dsD(),
    m = PL_MOD,
    oc = new Set(EPL.ocultas),
    X = plCapX(),
    cnt = caCuenta(),
    f = $("caFiltro").value,
    b = ($("caBusca").value || "").trim().toLowerCase(),
    ve = n => !b || n.toLowerCase().includes(b),
    lt = v =>
      `<select data-caf="lt">${Object.entries(DS_LT)
        .map(([k, t]) => `<option value="${k}"${k === v ? " selected" : ""}>${t}</option>`)
        .join("")}</select>`;
  // Grosor de línea: fino (una línea normal, el de siempre) o en milímetros
  const gr = v =>
    `<select data-caf="gr">${DS_GROSORES.map(
      g => `<option value="${g}"${g === v ? " selected" : ""}>${g ? fmt(g, 2) + " mm" : "Fino"}</option>`
    ).join("")}</select>`;
  const filasDis = D.capas
    .filter(c => f !== "arq" && ve(c.n))
    .map(
      c =>
        `<tr data-cad="${esc(c.n)}"${CA_SEL.has("d:" + c.n) ? ' class="sel"' : ""}><td class="ca-act">${c.n === D.actual ? '<b title="Capa actual: las líneas y textos nuevos van aquí">✓</b>' : ""}</td>` +
        `<td><input type="text" data-caf="n" value="${esc(c.n)}" maxlength="60" aria-label="Nombre de la capa"></td>` +
        `<td class="ca-c"><input type="checkbox" data-caf="vis"${c.vis ? " checked" : ""} aria-label="Visible"></td>` +
        `<td class="ca-c"><input type="checkbox" data-caf="bloq"${c.bloq ? " checked" : ""} aria-label="Bloqueada"></td>` +
        `<td><input type="color" data-caf="col" value="${c.col}" aria-label="Color"></td>` +
        `<td>${lt(c.lt)}</td><td>${gr(c.gr || 0)}</td><td class="ca-or">Diseño eléctrico</td><td class="ca-n">${cnt[c.n] || 0}</td></tr>`
    )
    .join("");
  const filasArq = Object.keys(m.capas)
    .filter(n => m.capas[n].n > 0 && !X.has(n) && f !== "dis" && ve(n))
    .sort((x, y) => x.localeCompare(y, "es", { numeric: true }))
    .map(n => {
      const c = m.capas[n];
      return (
        `<tr data-caa="${esc(n)}" class="ca-arq${CA_SEL.has("a:" + n) ? " sel" : ""}"><td></td><td><span class="ca-nom">${esc(n)}</span></td>` +
        `<td class="ca-c"><input type="checkbox" data-caf="vis"${oc.has(n) ? "" : " checked"} aria-label="Visible"></td>` +
        `<td class="ca-c" title="La arquitectura es una referencia: no se mueve"><input type="checkbox" checked disabled aria-label="Bloqueada"></td>` +
        `<td><i class="ca-sw" style="background:${plColor(c.col)}"></i></td><td class="ca-lt">${c.lt === "CONTINUOUS" ? "Continua" : esc(c.lt.toLowerCase())}</td>` +
        `<td class="ca-lt">Fino</td><td class="ca-or"${c.on ? "" : ' title="Esta capa está apagada o congelada en el archivo DXF: el autor del plano la dejó oculta"'}>Arquitectura (DXF)${c.on ? "" : " · <b>apagada en el archivo</b>"}</td><td class="ca-n">${c.n}</td></tr>`
      );
    })
    .join("");
  $("caTabla").innerHTML =
    `<table class="ca-t"><thead><tr><th>Actual</th><th>Nombre</th><th>Visible</th><th>Bloqueada</th><th>Color</th><th>Tipo de línea</th><th>Grosor</th><th>Origen</th><th>Elementos</th></tr></thead><tbody>` +
    (filasDis && f !== "arq"
      ? `<tr class="ca-g"><td colspan="9">Diseño eléctrico · ${D.capas.length} capas</td></tr>` + filasDis
      : "") +
    (filasArq ? `<tr class="ca-g"><td colspan="9">Plano de arquitectura · ${EPL.nombre}</td></tr>` + filasArq : "") +
    `</tbody></table>`;
  const nd = D.capas.length,
    na = Object.keys(m.capas).filter(n => m.capas[n].n > 0 && !X.has(n)).length,
    ap = caApagadas().length;
  $("caNota").textContent =
    `${nd} capas del diseño · ${na} del plano de arquitectura (${na - ap} visibles${X.size ? `, ${X.size} eliminada${X.size > 1 ? "s" : ""}` : ""}) · capa actual: ${D.actual}`;
  caBotones();
}
function caBotones() {
  const n = CA_SEL.size,
    ap = caApagadas().length,
    x = plCapX().size;
  $("caDel").disabled = !n;
  $("caDel").textContent = n > 1 ? `Eliminar (${n})` : "Eliminar";
  $("caAct").disabled = n !== 1 || !CA_FILA || !CA_FILA.startsWith("d:");
  $("caApag").disabled = !ap;
  $("caApag").textContent = ap ? `Eliminar desactivadas (${ap})` : "Eliminar desactivadas";
  $("caRest").hidden = !x;
  $("caRest").textContent = `Restaurar eliminadas (${x})`;
}
// Un cambio de capas: a la copia del editor (con deshacer) y se vuelve a dibujar
function caCambio() {
  plPreparar();
  edCambio();
  capasRender();
}
$("caTabla").addEventListener("click", e => {
  const tr = e.target.closest("tr[data-cad], tr[data-caa]");
  if (!tr) return;
  const id = tr.dataset.cad != null ? "d:" + tr.dataset.cad : "a:" + tr.dataset.caa;
  // Ctrl: suma o quita una capa; Mayús: todas desde la última elegida
  const ctrl = e.ctrlKey || e.metaKey;
  if ((ctrl || e.shiftKey) && !e.target.closest("select, input[type=checkbox], input[type=color]")) {
    e.preventDefault();
    if (e.shiftKey && CA_FILA) {
      const F = [...$("caTabla").querySelectorAll("tr[data-cad], tr[data-caa]")].map(x =>
          x.dataset.cad != null ? "d:" + x.dataset.cad : "a:" + x.dataset.caa
        ),
        i = F.indexOf(CA_FILA),
        j = F.indexOf(id);
      if (i >= 0 && j >= 0) CA_SEL = new Set(F.slice(Math.min(i, j), Math.max(i, j) + 1));
    } else {
      if (CA_SEL.has(id)) CA_SEL.delete(id);
      else CA_SEL.add(id);
      CA_FILA = id;
    }
    return capasRender();
  }
  if (CA_FILA === id && CA_SEL.size === 1 && CA_SEL.has(id)) return;
  // La casilla de una fila que ya está entre varias elegidas no suelta las demás (cambia todas)
  if (e.target.matches('[data-caf="vis"]') && CA_SEL.size > 1 && CA_SEL.has(id)) return;
  caElegir(id);
  if (!e.target.closest("input, select")) capasRender();
  else {
    $("caTabla")
      .querySelectorAll("tr.sel")
      .forEach(x => x.classList.remove("sel"));
    tr.classList.add("sel");
    caBotones();
  }
});
// Doble clic en una capa del diseño: pasa a ser la capa actual
$("caTabla").addEventListener("dblclick", e => {
  const tr = e.target.closest("tr[data-cad]");
  if (!tr || e.target.closest("input, select")) return;
  dsD().actual = tr.dataset.cad;
  caCambio();
});
$("caTabla").addEventListener("change", e => {
  const f = e.target.closest("[data-caf]"),
    tr = e.target.closest("tr");
  if (!f || !tr) return;
  const k = f.dataset.caf;
  if (tr.dataset.caa != null) {
    const n = tr.dataset.caa,
      oc = new Set(EPL.ocultas),
      varias = CA_SEL.size > 1 && CA_SEL.has("a:" + n);
    // Con varias elegidas, todas las de arquitectura se muestran u ocultan juntas
    (varias ? [...CA_SEL].filter(x => x.startsWith("a:")).map(x => x.slice(2)) : [n]).forEach(k =>
      f.checked ? oc.delete(k) : oc.add(k)
    );
    EPL.ocultas = [...oc];
    return caCambio();
  }
  const D = dsD(),
    c = D.capas.find(x => x.n === tr.dataset.cad);
  if (!c) return;
  if (k === "n") {
    const v = f.value.replace(/[<>]/g, "").trim().slice(0, 60);
    if (!v || (v !== c.n && D.capas.some(x => x.n === v))) {
      f.value = c.n;
      return toast(v ? "Ya hay una capa con ese nombre" : "Escriba el nombre de la capa");
    }
    // Los elementos y la capa actual siguen a la capa con su nombre nuevo
    D.els.forEach(el => el.capa === c.n && (el.capa = v));
    if (D.actual === c.n) D.actual = v;
    caElegir("d:" + v);
    c.n = v;
  } else if (k === "vis" || k === "bloq") {
    c[k] = f.checked;
    if (!c.vis || c.bloq) D.els.forEach(el => el.capa === c.n && DS_SEL.delete(el.id));
  } else if (k === "col") c.col = /^#[0-9a-f]{6}$/i.test(f.value) ? f.value.toLowerCase() : c.col;
  else if (k === "lt") c.lt = DS_LT[f.value] ? f.value : "cont";
  else if (k === "gr") {
    const g = +f.value;
    if (DS_GROSORES.includes(g) && g) c.gr = g;
    else delete c.gr;
  }
  caCambio();
});
$("capasDlg").addEventListener("click", e => {
  const b = e.target.closest("[data-ca]");
  if (e.target.id === "capasDlg") return capasCerrar();
  if (!b || b.disabled) return;
  const a = b.dataset.ca,
    D = dsD();
  if (a === "cerrar") capasCerrar();
  else if (a === "max") CA_VW.maximizar();
  else if (a === "nueva") {
    let i = 1;
    while (D.capas.some(c => c.n === "E-CAPA " + i)) i++;
    D.capas.push({ n: "E-CAPA " + i, col: "#37474f", lt: "cont", vis: true, bloq: false });
    caElegir("d:E-CAPA " + i);
    caCambio();
    const inp = $("caTabla").querySelector("tr.sel input[data-caf='n']");
    if (inp) {
      inp.focus();
      inp.select();
    }
  } else if (a === "actual" && CA_FILA && CA_FILA.startsWith("d:")) {
    D.actual = CA_FILA.slice(2);
    caCambio();
  } else if (a === "borrar" && CA_SEL.size) {
    const dis = [...CA_SEL].filter(x => x.startsWith("d:")).map(x => x.slice(2)),
      arq = [...CA_SEL].filter(x => x.startsWith("a:")).map(x => x.slice(2)),
      cnt = caCuenta(),
      // Como en AutoCAD: no se elimina una capa del diseño con elementos ni la capa actual
      no = dis.filter(n => cnt[n] || n === D.actual),
      si = dis.filter(n => !no.includes(n));
    if (!si.length && !arq.length) {
      const k = cnt[no[0]] || 0;
      return toast(
        k
          ? `La capa tiene ${k} elemento${k > 1 ? "s" : ""}: muévalos a otra capa o bórrelos antes`
          : "No se puede eliminar la capa actual: elija otra como actual"
      );
    }
    D.capas = D.capas.filter(c => !si.includes(c.n));
    if (arq.length) plEliminarCapas(arq);
    caElegir(null);
    caCambio();
    const t = si.length + arq.length;
    toast(
      `${t} capa${t > 1 ? "s" : ""} eliminada${t > 1 ? "s" : ""} · Ctrl+Z para deshacer${no.length ? ` · ${no.length} del diseño no (tienen elementos o es la actual)` : ""}`
    );
  } else if (a === "apagadas") {
    const L = caApagadas();
    if (!L.length) return;
    plEliminarCapas(L);
    caElegir(null);
    caCambio();
    toast(
      `${L.length} capa${L.length > 1 ? "s" : ""} desactivada${L.length > 1 ? "s" : ""} eliminada${L.length > 1 ? "s" : ""} · Ctrl+Z para deshacer`
    );
  } else if (a === "restaurar") {
    plRestaurarCapas();
    caCambio();
  } else if (a === "todas" || a === "ninguna") {
    const f = $("caFiltro").value,
      on = a === "todas";
    if (f !== "arq") D.capas.forEach(c => (c.vis = on));
    if (f !== "dis") {
      if (on) plTodasVisibles();
      else EPL.ocultas = Object.keys(PL_MOD.capas);
    }
    caCambio();
  }
});
["caFiltro", "caBusca"].forEach(id => $(id).addEventListener("input", capasRender));
addEventListener("keydown", e => {
  if (e.key === "Escape" && !$("capasDlg").hidden && !/INPUT|SELECT/.test(document.activeElement.tagName)) {
    e.preventDefault();
    capasCerrar();
  }
});
