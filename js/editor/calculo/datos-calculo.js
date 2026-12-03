/* DISEÑO AVANZADO · DATOS DEL DISEÑO PARA EL CÁLCULO
   Ventana «Datos para el cálculo» (planoCalc, js/calculo/calculo-plano.js) y escribir el cálculo en el plano.
   Antes era parte de js/diseno-avanzado.js (hasta la v3.2); se dividió por tema sin cambiar el código. Los archivos del editor comparten variables y se
   cargan en orden desde index.html (ver GUIA-DEL-CODIGO.md). */
/* ---------- Datos del diseño para el cálculo (planoCalc, js/calculo/calculo-plano.js) ---------- */
const DC_VW = ventanaMovil(document.querySelector("#dcDlg .vw"), "jmg-electric-datos-calculo", {
  w: 1160,
  h: 680,
  minW: 720,
  minH: 400
});
/* Secciones de la ventana (DC_TAB, la elegida): resumen, cada tablero, alimentadores, áreas, cargas especiales,
   avisos y cómo se mide. «Ver en el plano» es una sección propia: una vista del plano con lo elegido resaltado
   (un tablero, un circuito o los elementos de un aviso, DC_VER), sin cerrar la ventana. */
let DC_TAB = "res",
  DC_VER = { tab: "", cir: "", ids: null, t: "" };
// Qué hacer con cada aviso
const DC_AYUDA = {
  pot: "Escriba su potencia en Propiedades (o la de su tipo de luminaria).",
  ruta: "Únalas con tuberías desde la salida del tablero: la longitud se mide por el recorrido.",
  tipo: "Doble clic en el tablero y elija el tipo de cada circuito.",
  nom: "Los tableros del plano se llaman como en el cálculo: TG, TD-1, TD-2… Cámbiele el nombre (doble clic en el tablero) o agregue su piso en Vivienda › Pisos y tableros.",
  ali: "Dibuje una tubería desde el medidor hasta el TG (clic en el TG › Alimentador).",
  sis: "Elija el sistema del tablero (doble clic) o cambie el suministro del proyecto.",
  area: "Encuadre la planta que contiene el área, o márquela dentro de ella."
};
// Nombres de los tableros del cálculo (vivienda y otros usos): TG y, con pisos, el TD de cada uno
function dcNomsCalc() {
  if (MODE === "multi") return ["TG", "TSG", ...tipos.map(t => "TD-" + (t.nombre || "").replace(/^Tipo\s*/i, ""))];
  const td = pisos.length && PROY.esqPisos === "td";
  return ["TG", ...(td ? ["TD-1"] : []), ...pisos.map((_, i) => tabPiso(i + 2))];
}
// Datos del diseño que está en el editor (con los cambios aún sin aplicar)
function dcDatos() {
  const c = ctx(estado()),
    n = k => parseFloat(PROY[k]) || 0,
    R = planoCalc({ f: EPL.f, plantas: EPL.plantas, dis: dsD() }, c, {
      al_p: n("al_p"),
      tg_p: n("tg_p"),
      tc_p: n("tc_p"),
      hEnt: n("hEnt") || 3.1,
      ...(MODE === "multi" ? { nTipos: tipos.length, tipo0: (tipos[0] || {}).nombre } : {})
    }),
    noms = dcNomsCalc();
  // En el edificio, los tableros de departamento se reconocen por su tipo (ventana Tablero), no por el nombre
  if (R && MODE === "uni") {
    // Nombre que le corresponde: el primero del cálculo que ningún tablero del plano usa (botón «Renombrar»)
    const usados = new Set(R.tabs.map(t => t.nom)),
      libres = noms.filter(n => !usados.has(n));
    R.tabs
      .filter(t => t.circs.length && !noms.includes(t.nom))
      .forEach(t =>
        R.avisos.push({
          t: "aviso",
          m: `El tablero ${t.nom} no está en el cálculo (${noms.join(", ")}): sus ${t.circs.reduce((s, q) => s + q.n, 0)} salidas no se calculan`,
          ids: [t.id],
          k: "nom",
          ...(libres.length ? { ren: libres.shift() } : {})
        })
      );
  }
  return { R, noms, c };
}
/* Revisión cruzada: cada dato del cálculo, si sale del plano (verde) o de lo escrito (gris), para que se vea de
   un vistazo qué falta dibujar */
function dcCruce(R, noms) {
  const filas = [],
    f = (dato, pl, txt) => filas.push([dato, pl, txt]),
    m2 = v => `${fmt(v, 2)} m²`,
    m = v => `${fmt(v, 2)} m`,
    con = new Map(R.tabs.filter(t => t.circs.length).map(t => [t.nom, t]));
  let mat = "",
    matN = [0, 0];
  if (MODE === "multi") {
    f(
      "Alimentador general (medidor de la concesionaria → TG)",
      !!R.rutas.TG,
      R.rutas.TG ? m(R.rutas.TG.L) : `escrito: ${PROY.Lgen || "—"} m`
    );
    // Tramo TG → banco de medidores: solo cuenta si el banco no está junto al TG (Edificio)
    if (PROY.bmJunto === "0")
      f(
        "Alimentador TG → banco de medidores",
        !!R.rutas.BM,
        R.rutas.BM ? m(R.rutas.BM.L) : `escrito: ${PROY.Lbm || "—"} m`
      );
    else if (R.rutas.BM)
      f(
        "Tramo TG → banco de medidores",
        false,
        `${m(R.rutas.BM.L)} en el plano; no se calcula: el banco está «junto al TG» (Proyecto › Suministro)`
      );
    if (serv.length || con.has("TSG"))
      f(
        "Tablero de servicios generales TSG",
        con.has("TSG"),
        con.has("TSG") ? `${con.get("TSG").circs.length} circuitos del plano` : "servicios escritos"
      );
    // Cada tipo en una fila: unidades, área, circuitos y alimentador desde el banco (del plano o escritos)
    const cuenta = [],
      cel = (pl, v) => {
        cuenta.push(pl);
        return `<td class="n">${esc(v)}<small class="dc-o${pl ? " ok" : ""}">${pl ? "del plano" : "escrito"}</small></td>`;
      };
    mat =
      `<table class="dc-t dc-mat"><thead><tr><th>Tipo</th><th>Uso</th><th class="n">Unidades</th><th class="n">Área</th><th class="n">Circuitos</th><th class="n">Alimentador desde el banco</th></tr></thead><tbody>` +
      tipos
        .map((t, i) => {
          const tb = R.tabs.filter(x => x.dep === i && x.circs.length),
            a = R.areaDep[i],
            dm = tb.map(x => R.desdeMed[x.id]).filter(Boolean),
            uso = t.uso && USOS[t.uso] ? t.uso : "viv";
          return (
            `<tr><td><b>${esc(t.nombre || "Tipo " + (i + 1))}</b>${tb.length ? `<small>${tb.map(x => esc(x.nom)).join(", ")}</small>` : ""}</td><td>${esc(uso === "viv" ? "Vivienda" : USOS[uso].n)}</td>` +
            cel(
              !(t.cant > 0) && tb.length > 0,
              t.cant > 0 ? String(t.cant) : tb.length ? `${tb.length} tablero${tb.length > 1 ? "s" : ""}` : "—"
            ) +
            cel(!!(a && a.m2), a && a.m2 ? m2(a.m2) : t.area ? `${t.area} m²` : "—") +
            cel(tb.length > 0, tb.length ? String(tb.reduce((s, x) => s + x.circs.length, 0)) : "—") +
            cel(dm.length > 0, dm.length ? m(Math.max(...dm.map(r => r.L))) : t.Ld ? `${t.Ld} m` : "—") +
            "</tr>"
          );
        })
        .join("") +
      "</tbody></table>";
    matN = [cuenta.filter(Boolean).length, cuenta.length];
  } else {
    const viv = usoAct() === "viv";
    [1, ...pisos.map((p, i) => i + 2)].forEach(n => {
      const o = R.pisos[n],
        v = o ? (viv ? o.tech : o.ext || o.tech) : 0,
        esc0 = n === 1 ? PROY.area : pisos[n - 2].area;
      f(`Área del ${ORD(n)} piso`, v > 0, v > 0 ? m2(v) : `escrita: ${esc0 || "—"} m²`);
    });
    const so = R.pisos[0];
    if (so || +PROY.sot)
      f("Área del sótano", !!(so && so.sot), so && so.sot ? m2(so.sot) : `escrita: ${PROY.sot || 0} m²`);
    f("Alimentador medidor → TG", !!R.rutas.TG, R.rutas.TG ? m(R.rutas.TG.L) : `escrito: ${PROY.Lalim || "—"} m`);
    noms.forEach(n =>
      f(
        `Tablero ${n}: circuitos y salidas`,
        con.has(n),
        con.has(n) ? `${con.get(n).circs.length} circuitos del plano` : "escritos (Salidas)"
      )
    );
    if (noms.length > 1)
      noms
        .filter(n => n !== "TG")
        .forEach(n => f(`Alimentador TG → ${n}`, !!R.rutas[n], R.rutas[n] ? m(R.rutas[n].L) : "escrito"));
    const ce = R.cargas.filter(x => noms.includes(x.tab));
    f("Cargas especiales", ce.length > 0, ce.length ? `${ce.length} del plano` : `escritas: ${cargas.length}`);
  }
  f(
    "Conductor de tierra (TG → pozo)",
    !!R.rutas.PAT,
    R.rutas.PAT ? m(R.rutas.PAT.L) : `escrito: ${PROY.pzCond || "—"} m`
  );
  const np = filas.filter(x => x[1]).length + matN[0],
    nt = filas.length + matN[1];
  return {
    np,
    nt,
    html:
      `<h4>Qué toma el cálculo del plano<small>${np} de ${nt} datos salen del plano · los demás se dibujan o se escriben</small></h4>` +
      mat +
      `<table class="dc-t dc-cruce"><thead><tr><th>Dato general</th><th>Origen</th><th class="n">Valor</th></tr></thead><tbody>` +
      filas
        .map(
          ([d, pl, t]) =>
            `<tr><td><i class="dc-dot${pl ? " ok" : ""}"></i>${esc(d)}</td><td><small class="dc-o${pl ? " ok" : ""}">${pl ? "del plano" : "escrito"}</small></td><td class="n">${esc(String(t).replace(/^escrit[oa]s?: /, ""))}</td></tr>`
        )
        .join("") +
      "</tbody></table>"
  };
}
/* Áreas del edificio, por tipo: las que cuentan, el criterio de su uso (vivienda: techada interior, Regla 050-110;
   otros usos: contorno exterior, Regla 050-210) y lo que se sumaría dos veces o no entra al cálculo. Solo revisa:
   el área del cálculo es la de calculo-plano.js */
function dcAreasEdificio(R) {
  const D = dsD(),
    pol = new Map(D.els.filter(e => e.ar && Array.isArray(e.pts)).map(e => [e.id, e.pts])),
    cen = p => {
      let x = 0,
        y = 0;
      for (let i = 0; i < p.length; i += 2) {
        x += p[i];
        y += p[i + 1];
      }
      return [x / (p.length / 2), y / (p.length / 2)];
    },
    m2 = v => `${fmt(v, 2)} m²`,
    cuenta = a => a.tp === "tech" || a.tp === "ext",
    avisos = [];
  let h =
    `<table class="dc-t"><thead><tr><th>Tipo</th><th>Criterio de su uso</th><th>Áreas marcadas que cuentan</th><th class="n">Para el cálculo</th></tr></thead><tbody>` +
    tipos
      .map((t, i) => {
        const viv = !(t.uso && USOS[t.uso]) || t.uso === "viv",
          as = R.areas.filter(a => a.dep === i && cuenta(a)),
          o = R.areaDep[i],
          mal = as.filter(a => a.tp !== (viv ? "tech" : "ext"));
        // Un área dentro de otra del mismo tipo: las dos se suman
        as.forEach(a =>
          as.forEach(b => {
            if (a === b || a.m2 >= b.m2 || !pol.get(a.id) || !pol.get(b.id)) return;
            const [x, y] = cen(pol.get(a.id));
            if (plDentro(x, y, pol.get(b.id)))
              avisos.push({
                m: `«${a.n || "Área"}» (${m2(a.m2)}) está dentro de «${b.n || "Área"}» (${m2(b.m2)}), las dos del tipo ${t.nombre || i + 1}: se suman dos veces. Si es un ambiente, márquelo como «No se cuenta».`,
                ids: [a.id, b.id]
              });
          })
        );
        mal.forEach(a =>
          avisos.push({
            m: `«${a.n || "Área"}» del tipo ${t.nombre || i + 1} está marcada como ${PL_TAREA[a.tp].toLowerCase()}; en ${viv ? "vivienda se usa el área techada por dimensiones interiores (Regla 050-110)" : "otros usos se usa el contorno exterior (Regla 050-210)"}.`,
            ids: [a.id]
          })
        );
        if (o && o.junto)
          avisos.push({
            m: `Las áreas del tipo ${t.nombre || i + 1} quedan junto a ${o.junto.length} de sus tableros: el área de un tipo es la de un solo departamento.`,
            ids: o.junto.flatMap(j => j.ids)
          });
        return `<tr><td><b>${esc(t.nombre || "Tipo " + (i + 1))}</b></td><td>${viv ? "Vivienda: techada, dimensiones interiores (050-110)" : `${esc(USOS[t.uso].n)}: contorno exterior (050-210)`}</td><td>${as.length ? as.map(a => `${esc(a.n || "Área")} <span class="dc-m">${m2(a.m2)}</span>`).join(" + ") : '<span class="dc-m">ninguna: se usa el área escrita</span>'}</td><td class="n"><b>${o && o.m2 ? m2(o.m2) : t.area ? `${t.area} m²` : "—"}</b><small class="dc-o${o && o.m2 ? " ok" : ""}">${o && o.m2 ? "del plano" : "escrita"}</small></td></tr>`;
      })
      .join("") +
    "</tbody></table>";
  const sin = R.areas.filter(a => !Number.isInteger(a.dep) && cuenta(a));
  if (sin.length)
    avisos.push({
      m: `${sin.map(a => `«${a.n || "Área"}» (${m2(a.m2)})`).join(", ")} no ${sin.length > 1 ? "son" : "es"} de ningún tipo y no entra${sin.length > 1 ? "n" : ""} al cálculo. Elija su tipo con doble clic o márquel${sin.length > 1 ? "as" : "a"} como «No se cuenta».`,
      ids: sin.map(a => a.id)
    });
  h += avisos
    .map(
      a =>
        `<div class="rev-it aviso"><i>⚠</i><span>${esc(a.m)}</span><span class="pla-b"><button type="button" class="vw-btn" data-dcv="${a.ids.join(",")}">Ver</button></span></div>`
    )
    .join("");
  return { h, n: avisos.length };
}
// Avisos para la revisión del diseño (solo si el diseño tiene tableros con circuitos)
function dcAvisos() {
  if (!EPL || !dsD() || !dsD().els.some(e => (e.k === "tab" && e.nc) || e.ar)) return [];
  return dcDatos().R.avisos;
}
function dcAbrir() {
  if (!EPL || !PL_MOD) return toast("Primero abra el plano de arquitectura en DXF");
  dsAsegurar();
  DC_TAB = "res";
  DC_VER = { tab: "", cir: "", ids: null, t: "" };
  $("dcDlg").hidden = false;
  vwFondo();
  DC_VW.abrir();
  dcRender();
}
function dcCerrar() {
  $("dcDlg").hidden = true;
  vwFondo();
}
let DC_AV = [];
const DC_ESCRIBIR = `<p class="dc-nota"><button type="button" class="vw-btn" data-dc="escribir">Escribir en el plano los conductores y diámetros del cálculo</button> Pone en cada tubería sus conductores (fases, neutros y tierra), sus secciones y el diámetro de la tubería según todos los circuitos que lleva (40 % de ocupación). En el tramo que comparten varios alimentadores (del banco a una caja de paso, un montante), los de todos ellos, cada uno con su conductor de protección (criterio del proyectista). En las tuberías de los interruptores, sus retornos (criterio: unipolar 2, doble o de tres vías 3, de cuatro vías 4 conductores, sin tierra).</p>`;
/* ---------- Ver en el plano ----------
   Elementos que se resaltan: los de un aviso o enlace (DC_VER.ids) o las salidas del tablero y circuito elegidos */
function dcVerIds() {
  if (DC_VER.ids) return DC_VER.ids;
  return dsD()
    .els.filter(
      e =>
        (e.id === DC_VER.tab && !DC_VER.cir) ||
        (e.t === "sim" &&
          plArt(e.k)[0] &&
          (!DC_VER.tab || e.tab === DC_VER.tab) &&
          (!DC_VER.cir || e.cir === DC_VER.cir) &&
          e.tab)
    )
    .map(e => e.id);
}
function dcVerHtml(tabs) {
  const tb = tabs.find(t => t.id === DC_VER.tab),
    ids = new Set(dcVerIds()),
    els = dsD().els.filter(e => ids.has(e.id)),
    cta = new Map(),
    nom = t => dsNomTipo(dsTipo(t));
  let w = 0;
  els.forEach(e => {
    cta.set(nom(e), (cta.get(nom(e)) || 0) + 1);
    if (e.t === "sim" && plArt(e.k)[0]) w += dsPotEl(e) || 0;
  });
  return (
    `<div class="dc-ver"><div class="dc-vb"><label>Tablero<select id="dcVT"><option value="">Todos</option>${tabs.map(t => `<option value="${t.id}"${t.id === DC_VER.tab ? " selected" : ""}>${esc(t.nom)}</option>`).join("")}</select></label>` +
    `<label>Circuito<select id="dcVC"${tb ? "" : " disabled"}><option value="">Todos</option>${tb ? tb.circs.map(q => `<option${q.cir === DC_VER.cir ? " selected" : ""} value="${q.cir}">${q.cir}${q.desc ? " · " + esc(q.desc) : ""}</option>`).join("") : ""}</select></label>` +
    (DC_VER.ids ? `<span class="dc-vsel">${esc(DC_VER.t || "Lo elegido")}</span>` : "") +
    `<span class="ca-sep"></span><button type="button" class="vw-btn" data-dc="ir"${els.length ? "" : " disabled"} title="Cierra la ventana y elige estos elementos en el editor">Ir al plano</button></div>` +
    `<div class="dc-vc"><canvas id="dcCan" aria-label="Vista del plano"></canvas><aside><b>${els.length} elemento${els.length === 1 ? "" : "s"}</b>${w ? `<span>${fmt(w, 0)} W conectados</span>` : ""}<ul>${[...cta].map(([t, n]) => `<li>${esc(t)}<em>${n}</em></li>`).join("")}</ul></aside></div></div>`
  );
}
// Dibuja el plano (arquitectura en gris y el diseño) alrededor de lo elegido, con cada elemento resaltado
function dcVista() {
  const cv = $("dcCan");
  if (!cv || !PL_MOD) return;
  const ids = new Set(dcVerIds()),
    els = dsD().els.filter(e => ids.has(e.id)),
    W = plW(),
    H = plH();
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d");
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, W, H);
  const bb = els.map(dsBBox),
    z = bb.length
      ? [
          Math.min(...bb.map(b => b[0])),
          Math.min(...bb.map(b => b[1])),
          Math.max(...bb.map(b => b[2])),
          Math.max(...bb.map(b => b[3]))
        ]
      : plExtUtil(),
    m = Math.max((z[2] - z[0]) * 0.08, (z[3] - z[1]) * 0.08, 2 / EPL.f),
    vPLV = { ...PLV },
    vOsc = PL_OSCURO,
    vFondo = PL_FONDO,
    vCol = new Map(PL_COL),
    vSuel = DSU.sueltos;
  try {
    Object.assign(PLV, {
      cx: (z[0] + z[2]) / 2,
      cy: (z[1] + z[3]) / 2,
      s: Math.min(W / (z[2] - z[0] + 2 * m), H / (z[3] - z[1] + 2 * m))
    });
    PL_OSCURO = false;
    PL_FONDO = "#ffffff";
    PL_COL.clear();
    DS_EXPORT = true;
    DSU.sueltos = false;
    const [x0, y0] = plADib(0, H),
      [x1, y1] = plADib(W, 0);
    laArq(g, [x0, y0, x1, y1], "gris");
    g.globalAlpha = 0.45;
    dsPintar(g);
    g.globalAlpha = 1;
    els.forEach(e => {
      const [X, Y] = plAPant(...dpCentro(e)),
        b = dsBBox(e),
        r = Math.max(9, Math.min(26, (Math.max(b[2] - b[0], b[3] - b[1]) / 2) * PLV.s * 1.3));
      g.beginPath();
      if (e.k === "tab") g.rect(X - r, Y - r, 2 * r, 2 * r);
      else g.arc(X, Y, r, 0, 2 * Math.PI);
      g.fillStyle = "rgba(31, 111, 214, 0.22)";
      g.fill();
      g.lineWidth = 2.5;
      g.setLineDash([]);
      g.strokeStyle = e.k === "tab" ? "#c62828" : "#1f6fd6";
      g.stroke();
    });
  } finally {
    Object.assign(PLV, vPLV);
    PL_OSCURO = vOsc;
    PL_FONDO = vFondo;
    PL_COL.clear();
    vCol.forEach((v, k) => PL_COL.set(k, v));
    DS_EXPORT = false;
    DSU.sueltos = vSuel;
  }
}
function dcRender() {
  if ($("dcDlg").hidden) return;
  const { R, noms } = dcDatos(),
    usa = PROY.calPlano === "1",
    sucio = edSnap() !== ED.base,
    // ΔV del último cálculo (solo si el cálculo ya usa este diseño)
    L = usa && !sucio && LAST && LAST.plano ? LAST : null,
    m = v => fmt(v, 2),
    ver = (ids, t = "Ver") =>
      ids && ids.length ? `<button type="button" class="vw-btn" data-dcv="${ids.join(",")}">${t}</button>` : "";
  $("dcUsar").value = usa ? "1" : "";
  $("dcEst").innerHTML = !usa
    ? "El cálculo usa los datos escritos: elija «Sí» para calcular con este diseño."
    : sucio
      ? `El cálculo usa el diseño aplicado: <button type="button" class="linkbtn" data-dc="aplicar">aplique los cambios</button> para actualizarlo.`
      : "El cálculo usa este diseño.";
  let h = "";
  // Secciones: [clave, título, dato al costado, contenido, estado]; cierra() guarda lo escrito hasta aquí
  const S = [],
    cierra = (k, t, n = "", est = "") => {
      if (h) S.push([k, t, n, h, est]);
      h = "";
    };
  const tabs = R ? R.tabs : [],
    cr = R ? dcCruce(R, noms) : null,
    ar = R && MODE === "multi" ? dcAreasEdificio(R) : null;
  // Resumen: lo dibujado y lo que falta revisar
  if (R) {
    const conC = tabs.filter(t => t.circs.length),
      nc = conC.reduce((s, t) => s + t.circs.length, 0),
      ns = conC.reduce((s, t) => s + t.circs.reduce((a, q) => a + q.n, 0), 0),
      nav = R.avisos.length + (ar ? ar.n : 0),
      dvMax = L ? Math.max(0, ...L.circ.filter(x => x.src && x.src.t === "plano").map(x => x.dVt)) : null,
      k = (v, t, cls = "") => `<div class="dc-k${cls}"><b>${v}</b><span>${t}</span></div>`;
    h +=
      `<div class="dc-res">` +
      k(conC.length, conC.length === 1 ? "tablero con circuitos" : "tableros con circuitos") +
      k(nc, "circuitos") +
      k(ns, "salidas conectadas") +
      k(`${cr.np}/${cr.nt}`, "datos del plano") +
      (dvMax !== null ? k(`${m(dvMax)} %`, "ΔV máxima de circuito", dvMax > DV_TOT ? " bad" : " ok") : "") +
      k(nav, nav === 1 ? "aviso por revisar" : "avisos por revisar", nav ? " bad" : " ok") +
      `</div>`;
    h += cr.html;
  }
  let pieRes = "";
  if (L) pieRes = DC_ESCRIBIR;
  if (!tabs.length)
    h +=
      '<p class="rev-ok">El diseño aún no tiene tableros. Ponga el tablero (Biblioteca › Tableros y medición), defina sus circuitos con doble clic y saque las tuberías desde sus salidas.</p>';
  h += pieRes;
  cierra("res", "Resumen", cr ? `${cr.np}/${cr.nt}` : "");
  tabs.forEach(tb => {
    const dep = MODE === "multi" && Number.isInteger(tb.dep) ? tipos[tb.dep] : null,
      en = dep || noms.includes(tb.nom),
      dm = R.desdeMed[tb.id];
    h += `<h4>${esc(tb.nom)}${tb.fs ? ` <small>${tb.fs === 3 ? "trifásico" : "monofásico"}</small>` : ""}<small class="${en ? "" : "bad"}">${dep ? `departamento ${esc(dep.nombre || "")}${tb.depAuto ? " (el único tipo)" : ""}` : en ? "en el cálculo" : MODE === "multi" ? "elija su tipo de departamento con doble clic" : `no está en el cálculo (${noms.join(", ")})`}</small>${dm && tb.nom !== "TG" ? `<small>desde el medidor: ${m(dm.L)} m</small>` : ""} ${ver([tb.id, ...tb.circs.flatMap(q => q.sal.map(o => o.id))], "Ver en el plano")}</h4>`;
    const fin = () =>
      cierra(
        "t:" + tb.id,
        esc(tb.nom),
        tb.circs.length ? `${fmt(tb.circs.reduce((s, q) => s + q.P, 0) / 1000, 2)} kW` : "",
        en ? "ok" : "bad"
      );
    if (!tb.circs.length) {
      h +=
        MODE === "multi" && tb.nom === "TG"
          ? '<p class="dc-nota">Tablero general del edificio: alimenta el banco de medidores y los servicios generales; sus circuitos propios son opcionales.</p>'
          : '<p class="dc-nota">Sin circuitos con carga: defina sus circuitos con doble clic y conecte las salidas.</p>';
      return fin();
    }
    h +=
      `<table class="dc-t"><thead><tr><th>Circuito</th><th>Tipo</th><th class="n">Salidas</th><th class="n">Carga conectada</th><th class="n">Hasta la salida más alejada</th><th class="n">Agrupados</th>${L ? '<th class="n">ΔV total</th>' : ""}</tr></thead><tbody>` +
      tb.circs
        .map(q => {
          const qq = L && L.circ.find(x => x.src && x.src.t === "plano" && x.src.tab === tb.id && x.src.cir === q.cir),
            pd = q.sal.filter(o => o.de === "Parámetros").length,
            tp = [...new Set(q.sal.filter(o => o.de.startsWith("tipo")).map(o => o.de.slice(5)))];
          return `<tr><td><b>${q.cir}</b>${q.desc ? `<small>${esc(q.desc)}</small>` : ""}</td><td>${PL_TCIR[q.tipo]}${q.auto ? "<small>automático</small>" : ""}</td><td class="n"><button type="button" class="linkbtn" data-dcv="${q.sal.map(o => o.id).join(",")}" title="Elige y muestra sus salidas">${q.n}</button></td><td class="n">${fmt(q.P, 0)} W<small>${[pd ? `${pd} con la de Parámetros` : "", tp.length ? `tipo ${tp.join(", ")}` : ""].filter(Boolean).join(" · ")}</small></td><td class="n${q.est ? " bad" : ""}">${q.lej ? `<button type="button" class="linkbtn" data-dcv="${q.lej}" title="Ver la salida más alejada">${m(q.L)} m</button>` : `${m(q.L)} m`}<small>${q.est ? "estimada: hay salidas sin tubería" : `${m(q.Lh)} tubería + ${m(q.Lv)} vertical`}</small></td><td class="n">${q.ng}<small>Tabla 5C: ${fmt(fa5C(q.ng), 2)}</small></td>${L ? `<td class="n ${qq && qq.ok ? "ok" : "bad"}">${qq ? m(qq.dVt) + " %" : "—"}</td>` : ""}</tr>`;
        })
        .join("") +
      `</tbody><tfoot><tr><td>Total</td><td>${tb.circs.length} circuitos</td><td class="n">${tb.circs.reduce((s, q) => s + q.n, 0)}</td><td class="n">${fmt(
        tb.circs.reduce((s, q) => s + q.P, 0),
        0
      )} W</td><td></td><td></td>${L ? "<td></td>" : ""}</tr></tfoot></table>`;
    fin();
  });
  // Alimentadores
  if (tabs.length) {
    const ali = R.rutas,
      fila = (n, r, alt) =>
        `<tr><td>${n}</td><td class="n">${r ? `${m(r.L)} m<small>${m(r.Lh)} tubería + ${m(r.L - r.Lh)} vertical</small>` : "—"}</td><td>${r ? "del plano" : esc(alt)}</td></tr>`;
    h +=
      `<h4>Alimentadores<small>tuberías marcadas como alimentador, por los montantes</small></h4><table class="dc-t"><thead><tr><th>Tramo</th><th>Longitud</th><th>Origen</th></tr></thead><tbody>` +
      fila(
        MODE === "multi" ? "Medidor de la concesionaria → TG (general)" : "Medidor → TG",
        ali.TG,
        `sin tubería del medidor al TG: se usa la escrita (${(MODE === "multi" ? PROY.Lgen : PROY.Lalim) || "—"} m)`
      ) +
      (MODE === "multi"
        ? // Edificio: cada departamento se alimenta desde su medidor en el banco (el TG solo alimenta el banco y el TSG)
          (PROY.bmJunto === "0"
            ? fila(
                "TG → banco de medidores",
                ali.BM,
                `sin recorrido en el plano: se usa la escrita (${PROY.Lbm || "—"} m)`
              )
            : "") +
          tabs
            .filter(t => t.circs.length && Number.isInteger(t.dep))
            .map(t =>
              fila(
                `Banco → ${esc(t.nom)} (${esc((tipos[t.dep] || {}).nombre || "")})`,
                R.desdeMed[t.id],
                `sin recorrido en el plano: se usa la escrita (${(tipos[t.dep] || {}).Ld || "—"} m)`
              )
            )
            .join("") +
          (con =>
            con ? fila("TG → TSG (servicios generales)", ali.TSG, "sin recorrido en el plano: se usa la escrita") : "")(
            tabs.some(t => t.nom === "TSG" && t.circs.length)
          )
        : noms
            .filter(n => n !== "TG")
            .map(n => fila(`TG → ${n}`, ali[n], "sin recorrido en el plano: se usa la escrita en Pisos y tableros"))
            .join("")) +
      "</tbody></table>";
  }
  cierra("ali", "Alimentadores");
  // Áreas del edificio: por tipo
  if (ar) h += `<h4>Áreas por tipo<small>las que entran a la máxima demanda de cada tipo</small></h4>` + ar.h;
  // Áreas por piso (vivienda y otros usos)
  else if (R && R.areas.length) {
    const viv = usoAct() === "viv",
      P = Object.keys(R.pisos)
        .map(Number)
        .sort((a, b) => a - b),
      cel = v => (v ? `${fmt(v, 2)} m²` : "—");
    h +=
      `<h4>Áreas<small>${viv ? "vivienda: techadas por dimensiones interiores (Regla 050-110)" : "otros usos: contorno exterior (Regla 050-210)"}</small> ${ver(
        R.areas.map(a => a.id),
        "Ver todas"
      )}</h4><table class="dc-t"><thead><tr><th>Piso</th><th>Techada (interior)</th><th>Contorno exterior</th><th>Aulas o alta intensidad</th><th>Libre no techada</th><th>Para el cálculo</th></tr></thead><tbody>` +
      P.map(n => {
        const o = R.pisos[n],
          usa = n === 0 ? o.sot * 0.75 : viv ? o.tech : o.ext || o.tech;
        return `<tr><td>${dpNomPiso(n)}</td><td class="n">${cel(n === 0 ? o.sot : o.tech)}</td><td class="n">${cel(o.ext)}</td><td class="n">${cel(o.aulas)}</td><td class="n">${cel(o.libre)}</td><td class="n"><b>${n === 0 ? (viv ? `${fmt(o.sot, 2)} × 75 %` : cel(o.sot)) : cel(usa)}</b>${!viv && n > 0 && !o.ext && o.tech ? '<small class="bad">falta el contorno exterior</small>' : ""}</td></tr>`;
      }).join("") +
      "</tbody></table>";
    // Pisos del plano que el cálculo aún no tiene
    const max = Math.max(...P),
      faltan = max - 1 - pisos.length;
    if (faltan > 0 && MODE === "uni")
      h += `<p class="dc-nota">El plano tiene áreas hasta el ${dpNomPiso(max)}; el cálculo tiene ${pisos.length + 1} piso${pisos.length ? "s" : ""}. <button type="button" class="linkbtn" data-dc="pisos">Agregar ${faltan} piso${faltan > 1 ? "s" : ""} al cálculo</button></p>`;
  }
  cierra("are", "Áreas", ar && ar.n ? String(ar.n) : "", ar && ar.n ? "bad" : "");
  // Cargas especiales
  if (R && R.cargas.length)
    h +=
      `<h4>Cargas especiales<small>para la máxima demanda (Regla 050-200) y su circuito</small></h4><table class="dc-t"><thead><tr><th>Descripción</th><th>Tipo de carga</th><th>Potencia</th><th>Fases</th><th>Circuito</th><th></th></tr></thead><tbody>` +
      R.cargas
        .map(
          x =>
            `<tr><td>${esc(x.nombre)}</td><td>${esc(TIPOS[x.tipo])}</td><td class="n">${fmt(x.p, 0)} W</td><td>${x.fases === 3 ? "Trifásica" : "Monofásica"}${x.elec ? "<small>con electrónica</small>" : ""}</td><td>${esc(x.tab)} ${x.cir}</td><td>${ver([x.id])}</td></tr>`
        )
        .join("") +
      "</tbody></table>";
  cierra("esp", "Cargas especiales", R ? String(R.cargas.length) : "");
  // Avisos
  DC_AV = R ? R.avisos : [];
  if (DC_AV.length)
    h +=
      `<h4>Avisos<small>${DC_AV.length}</small></h4>` +
      DC_AV.map(
        (a, i) =>
          `<div class="rev-it ${a.t === "error" ? "aviso" : "info"}"><i>${a.t === "info" ? "ℹ" : "⚠"}</i><span>${esc(a.m)}<small>${esc(DC_AYUDA[a.k] || "")}</small></span><span class="pla-b"><button type="button" class="vw-btn" data-dca="${i}">Ver</button></span></div>`
      ).join("");
  cierra("av", "Avisos", String(DC_AV.length), "bad");
  h += `<h4>Cómo se mide<small>criterio de la plataforma</small></h4><p class="dc-nota">El recorrido es el camino más corto por las tuberías del circuito, desde el tablero hasta cada salida, con las derivaciones. Se suman los tramos verticales: la tubería por el techo va a la altura del techo (${m(+PROY.hTecho || 2.9)} m) y la del piso a 0 m; en cada artefacto se sube o se baja hasta su altura de montaje (la suya o la de Parámetros › Alturas) y en el tablero desde su borde superior; la tubería por la pared va a la altura del artefacto donde empieza. Cada montante suma la altura de entrepiso (${m(+PROY.hEnt || 3.1)} m) por piso. La potencia de cada salida es la suya o, si no tiene, la de su tipo de luminaria o la de Parámetros (W por salida). La caída de tensión se calcula con la carga conectada del circuito hasta la salida más alejada (Regla 050-102); la sección es la menor que cumple la capacidad y esa caída. Agrupamiento: cada circuito usa el factor de la Tabla 5C (ítem 1) según el mayor número de circuitos que van juntos en alguna de sus tuberías (entre dos columnas de la tabla, la del número mayor). Áreas: en vivienda se suman las techadas por dimensiones interiores (Regla 050-110) y el sótano al 75 %; en otros usos, el contorno exterior (Regla 050-210); el piso de cada área es el de su planta. Los tableros y pisos que no están dibujados se calculan con los datos escritos.</p>`;
  cierra("como", "Cómo se mide");
  // Ver en el plano: sección propia
  S.push(["ver", "Ver en el plano", "", dcVerHtml(tabs), ""]);
  if (!S.some(x => x[0] === DC_TAB)) DC_TAB = "res";
  const ic = { res: "▦", ali: "⎓", are: "▱", esp: "⚡", av: "⚠", como: "?", ver: "◎" },
    btn = ([k, t, n, , e]) =>
      `<button type="button" role="tab" data-dct="${k}" aria-selected="${k === DC_TAB}" class="${k.startsWith("t:") ? "dc-tb" : ""}"><i>${ic[k] || "▤"}</i><span>${t}</span>${n ? `<em class="${k === "av" || k === "are" ? e : ""}">${n}</em>` : ""}</button>`,
    de = f => S.filter(f).map(btn).join("");
  $("dcNav").innerHTML =
    de(x => x[0] === "res") +
    de(x => x[0] === "ver") +
    (tabs.length ? `<p>Tableros</p>${de(x => x[0].startsWith("t:"))}` : "") +
    `<p>Más datos</p>${de(x => ["ali", "are", "esp", "av", "como"].includes(x[0]))}`;
  $("dcC").innerHTML = S.map(
    ([k, , , c]) => `<section data-dcs="${k}"${k === DC_TAB ? "" : " hidden"}>${c}</section>`
  ).join("");
  if (DC_TAB === "ver") dcVista();
}
/* Conductores de la tubería de un interruptor (retornos; criterio de la plataforma, editable en la tubería): el
   unipolar lleva la fase y su retorno (2), el bipolar o doble la fase y dos retornos (3), el de tres vías tres
   conductores (3) y el de cuatro vías cuatro (4); sin conductor de protección */
const DC_RET = {
  int2: 3,
  int2G: 3,
  int2PE: 3,
  int3: 3,
  int3PA: 3,
  conm: 3,
  int2v: 3,
  int4: 4,
  conmInt: 4
};
/* Conductores y diámetro de cada tubería según el último cálculo con el diseño: suma los de todos los circuitos que
   lleva; en monofásico 220 V los dos conductores son fases, con 380/220 V fase y neutro; una tierra, la mayor */
function dcEscribir() {
  if (!LAST || !LAST.plano) return toast("Primero calcule con el diseño");
  const D = dsD(),
    por = new Map(D.els.map(e => [e.id, e])),
    Q = new Map(LAST.circ.filter(q => q.src && q.src.t === "plano").map(q => [q.src.tab + "|" + q.id, q])),
    n380 = LAST.sk === "tri380",
    tri = dsCirTri(D),
    red = dsRedCond(D, tri),
    AL = dcAlimentadores();
  let n = 0,
    ret = 0,
    comp = 0;
  D.els.forEach(t => {
    // Alimentadores y conductor de tierra: los del cálculo, según el tablero o el pozo al que llegan
    const fin = [t.c0, t.c1].map(id => por.get(id)).filter(Boolean),
      pozo = fin.some(s => s.k === "pat"),
      tbF = fin.find(s => s.k === "tab");
    if (
      t.t === "tub" &&
      !t.cir &&
      (pozo || tbF) &&
      fin.some(s => s.k === "pat" || PL_MED.has(s.k) || s.k === "tab") &&
      (t.ali || pozo || fin.some(s => PL_MED.has(s.k)))
    ) {
      if (pozo) {
        const S = LAST.Selec;
        t.cond = { f: 0, n: 0, t: true };
        delete t.condA;
        t.sec = `1×${S} mm² (tierra)`;
        n++;
        return;
      }
      // Edificio con el banco lejos del TG: la tubería entre el TG y el banco es la del alimentador TG → banco
      const aBM =
          LAST.mode === "multi" && (tbF.nom || "TG") === "TG" && fin.some(s => s.k === "bmed")
            ? LAST.alims.find(x => x.pKey === "bm")
            : null,
        a = aBM || dcAliDe(tbF);
      // Banco junto al TG: la tubería del TG al banco lleva las fases y neutros de todos los suministros
      if (!aBM && LAST.tgbm && LAST.mode === "multi" && (tbF.nom || "TG") === "TG" && fin.some(s => s.k === "bmed")) {
        const g = LAST.tgbm;
        t.cond = { f: Math.min(12, g.nf), n: Math.min(6, g.nn), t: false };
        delete t.condA;
        if (g.tubos[0].mm && DS_DIAS.includes(g.tubos[0].mm)) t.dia = g.tubos[0].mm;
        t.sec = `${g.n} conductores (${g.tubos.length > 1 ? g.tubos.length + " tuberías" : "1 tubería"}; ver resultados)`;
        n++;
        return;
      }
      if (!a) return;
      dcEscribirAli(t, [a]);
      n++;
      return;
    }
    /* Tramo de alimentadores que no llega a un tablero (del banco a una caja de paso, el montante, de una caja a
       otra): los conductores de todos los alimentadores que pasan por él */
    if (t.t === "tub" && !t.cir && AL.length) {
      const pas = AL.filter(x => x.a && x.ids.has(t.id));
      if (pas.length) {
        dcEscribirAli(
          t,
          pas.map(x => x.a),
          pas.map(x => x.nom)
        );
        n++;
        if (pas.length > 1) comp++;
        return;
      }
    }
    if (t.t !== "tub" || t.ali || !t.cir || !t.tab) return;
    if (![t.cir, ...(t.cx || [])].some(c => Q.has(t.tab + "|" + c))) return;
    // Conductores por el recorrido del circuito (fase, retornos, neutro y tierra), cada uno con la sección de su circuito
    const { c, act } = dsCondTub(t, red, tri, n380, por);
    let St = 0,
      a = 0;
    const sec = new Map();
    act.forEach(({ cir, k }) => {
      const q = Q.get(t.tab + "|" + cir);
      if (!q || !k) return;
      if (c.t) St = Math.max(St, q.St);
      a += k * OD[q.S] ** 2;
      // Conductores de la misma sección, juntos: «4-1×2.5»
      sec.set(q.S, (sec.get(q.S) || 0) + k);
    });
    if (!sec.size) return;
    a = ((a + (St ? OD[St] ** 2 : 0)) * Math.PI) / 4;
    const tb = TUBOS.find(([, , di]) => a <= (0.4 * Math.PI * di * di) / 4);
    if (!c.r) delete c.r;
    t.cond = c;
    delete t.condA;
    if (tb && DS_DIAS.includes(tb[0])) t.dia = tb[0];
    t.sec =
      `${[...sec].map(([S, k]) => `${k}-1×${S}`).join(" + ")}${St ? ` + 1×${St} T` : ""} mm²` +
      (c.r ? ` (${c.f + dsNeutros(c)} + ${c.r} retorno${c.r > 1 ? "s" : ""})` : "");
    if (c.r) ret++;
    else n++;
  });
  D.cirt = true;
  edCambio();
  toast(
    `Conductores y diámetros del cálculo en ${n + ret} tubería${n + ret === 1 ? "" : "s"}${ret ? ` (${ret} de interruptores, con sus retornos)` : ""}${comp ? `; ${comp} con varios alimentadores juntos` : ""}`
  );
}
$("dcDlg").addEventListener("click", e => {
  if (e.target.id === "dcDlg") return dcCerrar();
  const b = e.target.closest("[data-dc]"),
    v = e.target.closest("[data-dcv]"),
    a = e.target.closest("[data-dca]");
  if (b && b.dataset.dc === "cerrar") return dcCerrar();
  if (b && b.dataset.dc === "max") return DC_VW.maximizar();
  if (b && b.dataset.dc === "aplicar") {
    edAplicar();
    return dcRender();
  }
  if (b && b.dataset.dc === "escribir") {
    dcEscribir();
    return dcRender();
  }
  if (b && b.dataset.dc === "pisos") {
    // Se agregan con el mismo botón del formulario (el cálculo, el historial y las listas funcionan igual)
    const R = dcDatos().R,
      falta = Math.max(...Object.keys(R.pisos).map(Number)) - 1 - pisos.length;
    for (let i = 0; i < falta; i++) $("add_pisos").click();
    toast(
      `${falta} piso${falta > 1 ? "s" : ""} agregado${falta > 1 ? "s" : ""} al cálculo (Vivienda › Pisos y tableros)`
    );
    return dcRender();
  }
  const t = e.target.closest("[data-dct]");
  if (t) {
    DC_TAB = t.dataset.dct;
    if (DC_TAB === "ver") DC_VER.ids = null;
    dcRender();
    return ($("dcC").scrollTop = 0);
  }
  if (b && b.dataset.dc === "ir") {
    const ids = dcVerIds();
    dcCerrar();
    return dsVerIds(ids);
  }
  // «Ver»: la sección Ver en el plano, con esos elementos resaltados
  if (v || a) {
    const ids = (v ? v.dataset.dcv.split(",") : DC_AV[+a.dataset.dca].ids) || [],
      tb = v && dsD().els.find(x => x.id === ids[0] && x.k === "tab");
    DC_VER = tb
      ? { tab: tb.id, cir: "", ids: null, t: "" }
      : { tab: "", cir: "", ids, t: a ? "Elementos del aviso" : `Elementos elegidos (${ids.length})` };
    DC_TAB = "ver";
    dcRender();
    $("dcC").scrollTop = 0;
  }
});
$("dcDlg").addEventListener("change", e => {
  if (e.target.id === "dcVT" || e.target.id === "dcVC") {
    DC_VER = { tab: $("dcVT").value, cir: e.target.id === "dcVT" ? "" : $("dcVC").value, ids: null, t: "" };
    return dcRender();
  }
  if (e.target.id !== "dcUsar") return;
  // Se escribe en el dato del proyecto como si se eligiera allí: el cálculo y el historial lo toman
  const s = $("calPlano");
  s.value = e.target.value;
  s.dispatchEvent(new Event("input", { bubbles: true }));
  s.dispatchEvent(new Event("change", { bubbles: true }));
  toast(
    e.target.value ? "El proyecto se calcula con el diseño del plano" : "El proyecto se calcula con los datos escritos"
  );
  setTimeout(dcRender, 50);
});
$("dcDlg").addEventListener("keydown", e => {
  if (e.key === "Escape") {
    e.preventDefault();
    dcCerrar();
  }
  e.stopPropagation();
});
