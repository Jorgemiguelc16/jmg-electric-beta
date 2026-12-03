/* EDITOR DE DISEÑO · POTENCIAS DEL DISEÑO
   Ventana para revisar y cambiar la potencia de las salidas de todo el diseño sin elegirlas en el plano:
   - a la izquierda, el árbol del diseño: todo, cada tablero y cada circuito (y lo que no tiene circuito), con sus
     salidas y su carga conectada;
   - al centro, las salidas del alcance elegido agrupadas por artefacto, tipo de luminaria y potencia: la potencia de
     cada grupo se cambia de una vez; cada grupo se despliega para cambiar salidas sueltas (con su circuito y su
     ambiente), y con las casillas se marcan grupos o salidas para ponerles una misma potencia, volver a la de su
     tipo o de Parámetros, o elegirlas en el plano;
   - abajo, la carga conectada del alcance antes y después de los cambios.
   La potencia de una salida es la propia (el.p) o, si no tiene, la de su tipo de luminaria o la de Parámetros
   (dsPotEl, js/editor/dibujo/diseno-propiedades.js). Los cambios quedan pendientes (PO_PEND: id → potencia, o null para
   quitar la propia) hasta Aplicar o Aceptar, y pasan por edCambio(): se guardan y se deshacen como los demás. */
let PO_PEND = null,
  PO_ALC = "*",
  PO_CLASE = "",
  PO_ABIERTOS = new Set(),
  PO_MARC = new Set();
const PO_VW = ventanaMovil(document.querySelector("#poDlg .vw"), "jmg-electric-potencias", {
  w: 1100,
  h: 660,
  minW: 760,
  minH: 400
});
const PO_CLASES = { "": "Todas", al: "Alumbrado", to: "Tomacorrientes", esp: "Cargas especiales" };
// Salidas con carga del diseño (las que suma el cálculo)
const poSalidas = () =>
  dsD().els.filter(e => e.t === "sim" && DS_CAT[e.k] && DS_CAT[e.k].u && plArt(e.k)[0] && dsVis(e));
// Potencia con lo pendiente: la escrita en la ventana o la de la salida
const poPot = e => (PO_PEND && e.id in PO_PEND ? (PO_PEND[e.id] ?? dsPotBase(e)) : dsPotEl(e));
const poPropia = e => (PO_PEND && e.id in PO_PEND ? PO_PEND[e.id] != null : e.p != null);
// Origen de la potencia de una salida: propia, de su tipo de luminaria o de Parámetros
function poOrigen(e) {
  if (poPropia(e)) return "Propia";
  const t = dsLumT(e.lt);
  return t && t.w > 0 ? `Tipo ${t.id}` : "Parámetros";
}
function potencias(abrir) {
  if (!abrir) {
    PO_PEND = null;
    $("poDlg").hidden = true;
    vwFondo();
    return;
  }
  if (!dsD() || !PL_MOD) return;
  PO_PEND = {};
  PO_MARC = new Set();
  PO_ABIERTOS = new Set();
  PO_FIL = "";
  if ($("poFil")) $("poFil").value = "";
  // Si hay salidas elegidas en el plano, se abre en su circuito (si es uno solo)
  const s = dsSel().filter(e => e.t === "sim" && e.cir);
  PO_ALC = s.length && s.every(e => e.cir === s[0].cir && e.tab === s[0].tab) ? `${s[0].tab}|${s[0].cir}` : "*";
  $("poDlg").hidden = false;
  vwFondo();
  PO_VW.abrir();
  poRender();
}
// Salidas del alcance (todo, un tablero «t:id», un circuito «id|C-n» o «-» sin circuito) y de la clase elegida
function poDelAlcance() {
  return poSalidas().filter(e => {
    if (PO_CLASE && plArt(e.k)[0] !== PO_CLASE) return false;
    if (PO_ALC === "*") return true;
    if (PO_ALC === "-") return !e.cir;
    if (PO_ALC.startsWith("t:")) return e.tab === PO_ALC.slice(2);
    return `${e.tab || ""}|${e.cir || ""}` === PO_ALC;
  });
}
const poW = v => (v >= 1000 ? `${fmt(v / 1000, 2)} kW` : `${fmt(v, 0)} W`);
/* Árbol: todo el diseño, los tableros (plegables) con sus circuitos y lo que no tiene circuito, en columnas de
   salidas y carga; cada circuito con su descripción y las marcas de lo que lleva (A alumbrado, T tomacorrientes,
   E cargas especiales). El filtro (PO_FIL) deja los tableros o circuitos cuyo nombre o descripción lo contiene. */
let PO_CERR = new Set(),
  PO_FIL = "";
const poComp = L => {
  const c = { al: 0, to: 0, esp: 0 };
  L.forEach(e => c[plArt(e.k)[0]]++);
  return c;
};
const poMarcas = L => {
  const c = poComp(L);
  return [
    c.al && '<i class="po-m al" title="Alumbrado">A</i>',
    c.to && '<i class="po-m to" title="Tomacorrientes">T</i>',
    c.esp && '<i class="po-m esp" title="Cargas especiales">E</i>'
  ]
    .filter(Boolean)
    .join("");
};
function poArbol() {
  const D = dsD(),
    S = poSalidas(),
    q = biNorm(PO_FIL.trim()),
    suma = L => L.reduce((s, e) => s + poPot(e), 0),
    fila = (k, cls, tit, sub, L, extra = "") =>
      `<button type="button" class="po-n ${cls}${PO_ALC === k ? " on" : ""}${L.some(e => e.id in PO_PEND) ? " mod" : ""}" data-poa="${esc(k)}" aria-current="${PO_ALC === k}">${extra}<span class="po-nt"><b>${tit}</b>${sub ? `<small>${sub}</small>` : ""}</span><span class="po-mk">${poMarcas(L)}</span><span class="po-c">${L.length}</span><span class="po-c">${fmt(suma(L), 0)}</span></button>`;
  const tabs = D.els
    .filter(e => e.k === "tab" && e.nc)
    .sort((a, b) => String(a.nom || "").localeCompare(String(b.nom || ""), "es", { numeric: true }));
  let h = q ? "" : fila("*", "po-todo", "Todo el diseño", `${tabs.length} tablero${tabs.length === 1 ? "" : "s"}`, S);
  tabs.forEach(tb => {
    const Lt = S.filter(e => e.tab === tb.id),
      cirs = dsSalidasTab(tb)
        .map(o => ({ o, L: Lt.filter(e => e.cir === o.n) }))
        .filter(({ o, L }) => L.length || o.d),
      okTab = !q || biNorm(`${tb.nom || ""}`).includes(q),
      vis = cirs.filter(({ o }) => okTab || biNorm(`${o.n} ${o.d || ""}`).includes(q));
    if (q && !vis.length) return;
    const cerr = PO_CERR.has(tb.id) && !q;
    h += fila(
      "t:" + tb.id,
      "po-tab",
      esc(tb.nom || "Tablero"),
      `${cirs.length} circuito${cirs.length === 1 ? "" : "s"}`,
      Lt,
      `<span class="po-pl" data-pop="${tb.id}" role="button" aria-label="${cerr ? "Desplegar" : "Plegar"}" aria-expanded="${!cerr}">${cerr ? "▸" : "▾"}</span>`
    );
    if (!cerr) vis.forEach(({ o, L }) => (h += fila(`${tb.id}|${o.n}`, "po-cir", o.n, esc(o.d || ""), L)));
  });
  const sin = S.filter(e => !e.cir);
  if (sin.length && (!q || biNorm("sin circuito").includes(q))) h += fila("-", "po-sin", "Sin circuito", "", sin);
  return h || '<p class="po-vacio">Ningún tablero o circuito coincide.</p>';
}
// Grupos: mismo artefacto, mismo tipo de luminaria, misma potencia y mismo origen
function poGrupos(L) {
  const g = new Map();
  L.forEach(e => {
    const k = [e.k, e.lt || "", poPot(e), poOrigen(e)].join("|");
    if (!g.has(k)) g.set(k, []);
    g.get(k).push(e);
  });
  return [...g.entries()]
    .map(([k, els]) => ({ k, els }))
    .sort(
      (a, b) => DS_CAT[a.els[0].k].n.localeCompare(DS_CAT[b.els[0].k].n, "es") || poPot(b.els[0]) - poPot(a.els[0])
    );
}
function poRender() {
  if (!PO_PEND) return;
  const D = dsD();
  $("poArbol").innerHTML = poArbol();
  // Encabezado del alcance
  const tb = PO_ALC.startsWith("t:")
      ? D.els.find(e => e.id === PO_ALC.slice(2))
      : PO_ALC.includes("|")
        ? D.els.find(e => e.id === PO_ALC.split("|")[0])
        : null,
    alc =
      PO_ALC === "*"
        ? "Todo el diseño"
        : PO_ALC === "-"
          ? "Salidas sin circuito"
          : PO_ALC.startsWith("t:")
            ? `Tablero ${tb ? tb.nom || "" : ""}`
            : `${tb ? tb.nom || "Tablero" : ""} · ${PO_ALC.split("|")[1]}`;
  const Ltodo = poSalidas().filter(e =>
      PO_ALC === "*"
        ? true
        : PO_ALC === "-"
          ? !e.cir
          : PO_ALC.startsWith("t:")
            ? e.tab === PO_ALC.slice(2)
            : `${e.tab || ""}|${e.cir || ""}` === PO_ALC
    ),
    cp = poComp(Ltodo),
    resumen = [
      cp.al && `${cp.al} de alumbrado`,
      cp.to && `${cp.to} tomacorriente${cp.to > 1 ? "s" : ""}`,
      cp.esp && `${cp.esp} carga${cp.esp > 1 ? "s" : ""} especial${cp.esp > 1 ? "es" : ""}`
    ]
      .filter(Boolean)
      .join(" · ");
  $("poCab").innerHTML =
    `<div class="po-ct"><h3>${esc(alc)}</h3><small>${Ltodo.length} salida${Ltodo.length === 1 ? "" : "s"}${resumen ? " · " + resumen : ""}</small></div><button type="button" class="vw-btn" data-pob="verplano" title="Elige estas salidas en el plano y acerca la vista"${Ltodo.length ? "" : " disabled"}>Ver en el plano</button><div class="po-clases" role="tablist">${Object.entries(
      PO_CLASES
    )
      .map(([k, t]) => `<button type="button" data-pocl="${k}" aria-selected="${PO_CLASE === k}">${t}</button>`)
      .join("")}</div>`;
  const L = poDelAlcance(),
    G = poGrupos(L);
  // Casillas: solo las salidas del alcance que siguen marcadas
  const ids = new Set(L.map(e => e.id));
  PO_MARC = new Set([...PO_MARC].filter(id => ids.has(id)));
  const nombre = e => {
      const c = DS_CAT[e.k],
        t = dsLumT(e.lt);
      return `${esc(c.n)}${t ? ` <span class="po-lt">${esc(t.id)} · ${esc(t.n || "")}</span>` : ""}`;
    },
    u = e => DS_CAT[e.k].u,
    fila = g => {
      const e0 = g.els[0],
        todos = g.els.every(e => PO_MARC.has(e.id)),
        alguno = g.els.some(e => PO_MARC.has(e.id)),
        abierto = PO_ABIERTOS.has(g.k),
        mod = g.els.some(e => e.id in PO_PEND),
        sub = g.els.reduce((s, e) => s + poPot(e), 0);
      let h = `<tr class="po-g${mod ? " mod" : ""}"><td><input type="checkbox" data-pog="${esc(g.k)}" aria-label="Marcar el grupo"${todos ? " checked" : ""}${!todos && alguno ? ' data-mixto="1"' : ""}></td><td><button type="button" class="po-exp" data-poe="${esc(g.k)}" aria-expanded="${abierto}" title="Ver cada salida">${abierto ? "▾" : "▸"}</button>${nombre(e0)}</td><td class="n">${g.els.length}</td><td class="n"><span class="po-in"><input type="number" min="0" max="100000" step="1" data-pogv="${esc(g.k)}" value="${poPot(e0)}" aria-label="Potencia de cada una"><i>${u(e0)}</i></span></td><td class="po-or${poOrigen(e0) === "Propia" ? " pro" : ""}">${poOrigen(e0)}</td><td class="n"><b>${fmt(sub, 0)}</b> ${u(e0)}</td></tr>`;
      if (abierto)
        h += g.els
          .map(e => {
            const amb = typeof dpAmbienteDe === "function" ? dpAmbienteDe(e.x, e.y) : "",
              t = D.els.find(x => x.id === e.tab);
            return `<tr class="po-e${e.id in PO_PEND ? " mod" : ""}"><td><input type="checkbox" data-poi="${e.id}" aria-label="Marcar la salida"${PO_MARC.has(e.id) ? " checked" : ""}></td><td class="po-ubi">${e.cir ? `${esc(t ? t.nom || "" : "")} · ${esc(e.cir)}` : "Sin circuito"}${amb ? ` · ${esc(amb)}` : ""}<button type="button" class="po-ver" data-pov="${e.id}" title="Ver en el plano">Ver</button></td><td></td><td class="n"><span class="po-in"><input type="number" min="0" max="100000" step="1" data-poiv="${e.id}" value="${poPot(e)}" aria-label="Potencia de esta salida"><i>${u(e)}</i></span></td><td class="po-or${poOrigen(e) === "Propia" ? " pro" : ""}">${poOrigen(e)}</td><td></td></tr>`;
          })
          .join("");
      return h;
    };
  $("poTabla").innerHTML = G.length
    ? `<table class="po-t"><thead><tr><th></th><th>Salida</th><th class="n">Cant.</th><th class="n">Potencia c/u</th><th>Origen</th><th class="n">Subtotal</th></tr></thead><tbody>${G.map(fila).join("")}</tbody></table>`
    : '<p class="po-vacio">No hay salidas con carga en este alcance.</p>';
  document.querySelectorAll("#poTabla [data-mixto]").forEach(c => (c.indeterminate = true));
  // Barra de lo marcado y resumen
  const nm = PO_MARC.size;
  $("poMarc").textContent = nm
    ? `${nm} salida${nm > 1 ? "s" : ""} marcada${nm > 1 ? "s" : ""}`
    : "Marque grupos o salidas para cambiarlas juntas";
  ["poPoner", "poBase", "poElegir"].forEach(id => ($(id).disabled = !nm));
  $("poW").disabled = !nm;
  const antes = L.reduce((s, e) => s + dsPotEl(e), 0),
    desp = L.reduce((s, e) => s + poPot(e), 0),
    n = Object.keys(PO_PEND).filter(id => {
      const e = D.els.find(x => x.id === id);
      return e && (PO_PEND[id] ?? null) !== (e.p ?? null);
    }).length;
  $("poRes").innerHTML =
    `Carga conectada de «${esc(alc)}»: <b>${poW(antes)}</b>${desp !== antes ? ` → <b class="po-nuevo">${poW(desp)}</b>` : ""} · ${L.length} salida${L.length === 1 ? "" : "s"}`;
  $("poApply").disabled = !n;
  $("poNota").textContent = n ? `${n} salida${n > 1 ? "s" : ""} con cambios sin aplicar` : "";
}
// Pone una potencia (o null: la de su tipo o Parámetros) a las salidas dadas
function poPoner(els, v) {
  els.forEach(e => {
    const nv = v === null || v === "" ? null : +v;
    if ((nv ?? null) === (e.p ?? null)) delete PO_PEND[e.id];
    else PO_PEND[e.id] = nv;
  });
}
const poGrupo = k => poGrupos(poDelAlcance()).find(g => g.k === k);
function poAplicar() {
  const D = dsD(),
    ids = Object.keys(PO_PEND || {});
  if (!ids.length) return;
  let n = 0;
  ids.forEach(id => {
    const e = D.els.find(x => x.id === id);
    if (!e) return;
    const v = PO_PEND[id];
    if ((v ?? null) === (e.p ?? null)) return;
    if (v == null) delete e.p;
    else e.p = v;
    n++;
  });
  PO_PEND = {};
  edCambio();
  edProps();
  toast(`Potencia cambiada en ${n} salida${n === 1 ? "" : "s"} (Ctrl+Z lo deshace)`);
  poRender();
}
$("poDlg").addEventListener("input", e => {
  if (e.target.id !== "poFil") return;
  PO_FIL = e.target.value;
  $("poArbol").innerHTML = poArbol();
});
$("poDlg").addEventListener("click", e => {
  if (e.target.id === "poDlg") return potencias(false);
  const pl = e.target.closest("[data-pop]");
  if (pl) {
    const id = pl.dataset.pop;
    PO_CERR.has(id) ? PO_CERR.delete(id) : PO_CERR.add(id);
    return ($("poArbol").innerHTML = poArbol());
  }
  const ex2 = e.target.closest("[data-pox]");
  if (ex2) {
    PO_CERR = new Set(
      ex2.dataset.pox === "cerrar"
        ? dsD()
            .els.filter(x => x.k === "tab")
            .map(x => x.id)
        : []
    );
    return ($("poArbol").innerHTML = poArbol());
  }
  const a = e.target.closest("[data-poa]");
  if (a) {
    PO_ALC = a.dataset.poa;
    PO_MARC = new Set();
    return poRender();
  }
  const cl = e.target.closest("[data-pocl]");
  if (cl) {
    PO_CLASE = cl.dataset.pocl;
    return poRender();
  }
  const ex = e.target.closest("[data-poe]");
  if (ex) {
    const k = ex.dataset.poe;
    PO_ABIERTOS.has(k) ? PO_ABIERTOS.delete(k) : PO_ABIERTOS.add(k);
    return poRender();
  }
  const v = e.target.closest("[data-pov]");
  if (v) {
    const id = v.dataset.pov;
    potencias(false);
    return dsElegir([id], "Salida");
  }
  const b = e.target.closest("[data-pob]");
  if (!b) return;
  const act = b.dataset.pob,
    marc = poDelAlcance().filter(x => PO_MARC.has(x.id));
  if (act === "poner") {
    const w = $("poW").value.trim();
    if (w === "" || !(+w >= 0 && +w <= 100000)) return toast("Escriba la potencia que pone a las marcadas");
    poPoner(marc, +w);
    return poRender();
  }
  if (act === "base") {
    poPoner(marc, null);
    return poRender();
  }
  if (act === "verplano") {
    // Todas las salidas del alcance (sin el filtro de clase), elegidas y a la vista
    const ids = poSalidas()
      .filter(x =>
        PO_ALC === "*"
          ? true
          : PO_ALC === "-"
            ? !x.cir
            : PO_ALC.startsWith("t:")
              ? x.tab === PO_ALC.slice(2)
              : `${x.tab || ""}|${x.cir || ""}` === PO_ALC
      )
      .map(x => x.id);
    potencias(false);
    dsElegir(ids, "Salidas a la vista");
    const bb = dsSel().map(dsBBox);
    if (bb.length) {
      const x0 = Math.min(...bb.map(q => q[0])),
        y0 = Math.min(...bb.map(q => q[1])),
        x1 = Math.max(...bb.map(q => q[2])),
        y1 = Math.max(...bb.map(q => q[3])),
        m = Math.max(x1 - x0, y1 - y0, 2 / EPL.f) * 0.15;
      plVer(x0 - m, y0 - m, x1 + m, y1 + m);
    }
    return;
  }
  if (act === "elegir") {
    const ids = marc.map(x => x.id);
    potencias(false);
    return dsElegir(ids, "Salidas marcadas");
  }
  if (act === "ok") {
    poAplicar();
    return potencias(false);
  }
  if (act === "apply") return poAplicar();
  if (act === "cancel") return potencias(false);
  if (act === "max") return PO_VW.maximizar();
});
$("poDlg").addEventListener("change", e => {
  const t = e.target;
  if (t.matches("[data-pog]")) {
    const g = poGrupo(t.dataset.pog);
    if (g) g.els.forEach(x => (t.checked ? PO_MARC.add(x.id) : PO_MARC.delete(x.id)));
    return poRender();
  }
  if (t.matches("[data-poi]")) {
    t.checked ? PO_MARC.add(t.dataset.poi) : PO_MARC.delete(t.dataset.poi);
    return poRender();
  }
  if (t.matches("[data-pogv]")) {
    const g = poGrupo(t.dataset.pogv);
    if (g && t.value !== "" && +t.value >= 0) poPoner(g.els, +t.value);
    return poRender();
  }
  if (t.matches("[data-poiv]")) {
    const x = dsD().els.find(y => y.id === t.dataset.poiv);
    if (x && t.value !== "" && +t.value >= 0) poPoner([x], +t.value);
    return poRender();
  }
});
$("poDlg").addEventListener("keydown", e => {
  if (e.key === "Escape") {
    e.preventDefault();
    potencias(false);
  } else if (e.key === "Enter" && e.target.matches("input[type=number]")) {
    e.preventDefault();
    e.target.dispatchEvent(new Event("change", { bubbles: true }));
  }
  e.stopPropagation();
});
