/* EDITOR DE DISEÑO · VENTANA TABLERO
   Nombre, sistema, tipo, circuitos (con su orden) y esquema del tablero. Se abre con doble clic. */
/* ---------- Ventana Tablero (doble clic en un tablero): nombre y circuitos, que salen del tablero como C-1, C-2… ---------- */
const TA_VW = ventanaMovil(document.querySelector("#tabDlg .vw"), "jmg-electric-tablero", {
  w: 540,
  h: 620,
  minW: 380,
  minH: 300
});
/* TA_ORD: orden de los circuitos en la ventana (el circuito original de cada fila); con ▲ ▼ se reordenan y, al
   aceptar, se renumeran en todo lo conectado (dsRenumerar, js/editor/dibujo/seleccion.js) */
let TA_ID = null,
  TA_ORD = [];
function tabAbrir(id) {
  const el = dsD() && dsD().els.find(e => e.id === id);
  if (!el || el.k !== "tab") return;
  TA_ID = id;
  TA_ORD = Array.from({ length: el.nc || 0 }, (v, i) => i);
  $("taNom").value = el.nom || "";
  $("taN").value = el.nc || 6;
  $("taFs").value = el.fs === 3 ? "3" : el.fs === 1 ? "1" : "";
  // Tablero general (solo alimentadores): el TG de un edificio lo es por defecto mientras no tenga circuitos
  $("taGen").value =
    el.gen || (el.gen === undefined && !el.nc && MODE === "multi" && (el.nom || "TG") === "TG") ? "1" : "";
  // Edificio: a qué tipo de departamento pertenece (el cálculo toma de él sus salidas y su alimentador)
  $("taDepL").hidden = MODE !== "multi";
  $("taDep").innerHTML =
    '<option value="">— TG, servicios generales u otro —</option>' +
    tipos
      .map(
        (t, i) =>
          `<option value="${i}"${el.dep === i ? " selected" : ""}>${esc(t.nombre || "Tipo " + (i + 1))}</option>`
      )
      .join("");
  tabLista(el.cd || [], el.ct || []);
  tabTipo();
  tabEsquema();
  $("tabDlg").hidden = false;
  vwFondo();
  TA_VW.abrir();
  setTimeout(() => {
    $("taN").focus();
    $("taN").select();
  }, 30);
}
function tabCerrar() {
  $("tabDlg").hidden = true;
  TA_ID = null;
  vwFondo();
}
// Lista de circuitos con su descripción (opcional), según el número elegido
function tabLista(cd, ct) {
  const n = Math.max(1, Math.min(60, Math.round(+$("taN").value) || 1)),
    prev = [...$("taLista").querySelectorAll("input")].map(i => i.value),
    prevT = [...$("taLista").querySelectorAll("select")].map(i => i.value),
    d = cd || prev,
    tt = ct || prevT,
    // Circuito original de cada fila (después de reordenar con ▲ ▼)
    org = i => TA_ORD[i] ?? i,
    // Tipo automático: el de las salidas conectadas a cada circuito
    auto = i => {
      const c = { al: 0, to: 0, esp: 0 };
      dsD().els.forEach(e => {
        const k = e.tab === TA_ID && e.cir === "C-" + (org(i) + 1) && dsClase(e);
        if (k) c[k]++;
      });
      return c.esp && !c.al && !c.to ? "esp" : c.al > c.to ? "al" : c.to ? "tg" : "";
    };
  $("taLista").innerHTML = Array.from({ length: n }, (v, i) => {
    const a = auto(i);
    const mov =
      org(i) !== i ? ` <small class="ta-era" title="Antes era C-${org(i) + 1}">era C-${org(i) + 1}</small>` : "";
    return `<div class="ta-fila"><b>C-${i + 1}${mov}</b><span class="ta-mov"><button type="button" data-tam="${i}|-1" title="Subir (cambia su número con el de arriba)" aria-label="Subir C-${i + 1}"${i ? "" : " disabled"}>▲</button><button type="button" data-tam="${i}|1" title="Bajar (cambia su número con el de abajo)" aria-label="Bajar C-${i + 1}"${i < n - 1 ? "" : " disabled"}>▼</button></span><select aria-label="Tipo del circuito C-${i + 1}" title="Tipo del circuito, para el cálculo"><option value="">${a ? "Auto: " + PL_TCIR[a].toLowerCase() : "Automático"}</option>${Object.entries(
      PL_TCIR
    )
      .map(([k, t]) => `<option value="${k}"${tt[i] === k ? " selected" : ""}>${t}</option>`)
      .join(
        ""
      )}</select><input type="text" maxlength="60" value="${esc(d[i] || "")}" placeholder="Descripción (opcional): sala y comedor, cocina…" aria-label="Descripción del circuito C-${i + 1}"></div>`;
  }).join("");
  const el = dsD().els.find(e => e.id === TA_ID),
    usados = dsD()
      .els.filter(e => e.t === "tub" && e.tab === TA_ID && e.cir && parseInt(e.cir.slice(2), 10) > n)
      .map(e => e.cir);
  $("taNota").textContent = usados.length
    ? `Atención: hay tuberías conectadas a ${[...new Set(usados)].join(", ")}, que dejarían de existir.`
    : el && el.nc
      ? "Las salidas aparecen al frente del tablero; las tuberías que empiezan en una salida toman su circuito."
      : "Al aceptar, el tablero muestra sus salidas C-1, C-2…: empiece cada tubería en la suya.";
}
function tabAceptar() {
  const el = dsD() && dsD().els.find(e => e.id === TA_ID);
  if (!el) return tabCerrar();
  const n = Math.max(1, Math.min(60, Math.round(+$("taN").value) || 1)),
    cd = [...$("taLista").querySelectorAll("input")]
      .slice(0, n)
      .map(i => i.value.replace(/[<>]/g, "").trim().slice(0, 60));
  while (cd.length && !cd[cd.length - 1]) cd.pop();
  const ct = [...$("taLista").querySelectorAll("select")].slice(0, n).map(s => (PL_TCIR[s.value] ? s.value : ""));
  while (ct.length && !ct[ct.length - 1]) ct.pop();
  el.nom = $("taNom").value.replace(/[<>]/g, "").trim().slice(0, 20) || el.nom || "TG";
  // Tablero general: sin salidas de circuitos (las tuberías de alimentador llegan a su borde)
  if ($("taGen").value === "1") {
    el.gen = true;
    el.nc = 0;
    if ($("taFs").value) el.fs = +$("taFs").value;
    else delete el.fs;
    tabCerrar();
    edCambio();
    return toast(`${el.nom}: tablero general, solo alimentadores (dibújelos con la tubería «Alimentador»)`);
  }
  delete el.gen;
  // Circuitos reordenados con ▲ ▼: se renumeran en todo lo conectado y en el cálculo (fases y secciones elegidas)
  const mapa = {};
  for (let i = 0; i < n; i++) {
    const o = TA_ORD[i] ?? i;
    if (o !== i && o < (el.nc || 0)) mapa["C-" + (o + 1)] = "C-" + (i + 1);
  }
  if (Object.keys(mapa).length) dsRenumerar(el, mapa);
  el.nc = n;
  if ($("taFs").value) el.fs = +$("taFs").value;
  else delete el.fs;
  if (MODE === "multi") {
    if ($("taDep").value !== "") el.dep = +$("taDep").value;
    else delete el.dep;
  }
  if (cd.length) el.cd = cd;
  else delete el.cd;
  if (ct.length) el.ct = ct;
  else delete el.ct;
  tabCerrar();
  edCambio();
  toast(`${el.nom}: ${n} circuito${n > 1 ? "s" : ""} (C-1 a C-${n}). Empiece cada tubería en su salida`);
}
// ▲ ▼: intercambia dos circuitos de lugar (con su descripción y su tipo)
$("taLista").addEventListener("click", e => {
  const b = e.target.closest("[data-tam]");
  if (!b) return;
  const [i, d] = b.dataset.tam.split("|").map(Number),
    j = i + d,
    cd = [...$("taLista").querySelectorAll("input")].map(x => x.value),
    ct = [...$("taLista").querySelectorAll("select")].map(x => x.value);
  if (j < 0 || j >= cd.length) return;
  [cd[i], cd[j]] = [cd[j], cd[i]];
  [ct[i], ct[j]] = [ct[j], ct[i]];
  const a = TA_ORD[i] ?? i;
  TA_ORD[i] = TA_ORD[j] ?? j;
  TA_ORD[j] = a;
  tabLista(cd, ct);
  tabEsquema();
});
$("taN").addEventListener("input", () => {
  tabLista();
  tabEsquema();
});
["taFs", "taDep", "taNom"].forEach(id => $(id).addEventListener("input", tabEsquema));
["taFs", "taDep"].forEach(id => $(id).addEventListener("change", tabEsquema));
$("taGen").addEventListener("change", () => {
  tabTipo();
  tabEsquema();
});
// Tablero general: sin número de circuitos ni lista de circuitos
function tabTipo() {
  const g = $("taGen").value === "1";
  $("taNL").hidden = g;
  $("taLista").hidden = g;
  if (g)
    $("taNota").textContent =
      "Tablero general: sin circuitos derivados; sus alimentadores se dibujan con la tubería «Alimentador» hasta su borde.";
  else tabLista();
}
/* Esquema del tablero en su ventana (ilustrativo, no es un plano): de dónde llega, su interruptor general, sus barras
   según el sistema (trifásico 380/220 V: R, S, T, N y tierra; 220 V: dos o tres fases y tierra, sin neutro) y sus
   salidas. El TG de un edificio muestra también su salida al banco de medidores y, si es el caso, al TSG. El sistema
   «del proyecto» es el del suministro o, en un tablero de departamento, el de su medidor. */
function tabEsquema() {
  const box = $("taEsq");
  if (!box) return;
  const nom = ($("taNom").value.trim() || "TG").toUpperCase(),
    multi = MODE === "multi",
    dep = multi && $("taDep").value !== "" ? tipos[+$("taDep").value] : null,
    skP = (multi ? PROY.sistG : PROY.sist) || (multi ? "tri380" : "mono220"),
    // Sistema del proyecto para este tablero: un departamento con medidor monofásico va en 220 V
    skDef = dep && !(dep.fases === "3" && SIST[skP].tri) ? "mono220" : skP,
    fs = $("taFs").value,
    sk = fs === "3" ? (SIST[skP].tri ? skP : "tri380") : fs === "1" ? "mono220" : skDef,
    S = SIST[sk] || SIST.mono220,
    tri = S.tri,
    // Con 380/220 V hay neutro: un tablero monofásico lleva fase y neutro; en 220 V, dos fases
    conN = sk === "tri380" || (!tri && skP === "tri380"),
    esTG = nom === "TG",
    n = Math.max(1, Math.min(60, Math.round(+$("taN").value) || 1)),
    llega = esTG
      ? multi
        ? "del medidor de la concesionaria"
        : "del medidor"
      : dep
        ? "de su medidor en el banco"
        : nom === "TSG"
          ? PROY.tsgDe === "tg"
            ? "directo del TG"
            : "de su medidor en el banco"
          : "del TG",
    barras = [...(tri ? ["R", "S", "T"] : conN ? ["F"] : ["L1", "L2"]), ...(conN ? ["N"] : []), "PE"],
    col = {
      R: "#c62828",
      F: "#c62828",
      S: "#1b1b1b",
      T: "#1565c0",
      L1: "#c62828",
      L2: "#1b1b1b",
      N: "#8a9199",
      PE: "#2f7a4b"
    },
    gen = $("taGen").value === "1",
    D = dsD(),
    // Alimentadores: en el edificio, al banco (y al TSG si sale del TG); en un tablero general, también a los demás
    // tableros del plano
    otros = gen
      ? [
          ...new Set(D.els.filter(e => e.k === "tab" && e.id !== TA_ID && e.nom && e.nom !== "TSG").map(e => e.nom))
        ].filter(x => !multi || x === "TSG")
      : [],
    hayBM = multi ? esTG || gen : gen && D.els.some(e => e.k === "bmed"),
    extra = [
      ...(hayBM ? ["Banco"] : []),
      ...(multi && (esTG || gen) && PROY.tsgDe === "tg" ? ["TSG"] : []),
      ...otros
    ].slice(0, 8),
    circs = gen ? 0 : n,
    salidas = [...extra, ...Array.from({ length: Math.min(circs, 8 - extra.length) }, (v, i) => `C-${i + 1}`)],
    mas = circs - (salidas.length - extra.length),
    W = 460,
    x0 = 120,
    y0 = 34,
    dy = 13,
    yb = i => y0 + i * dy,
    yf = yb(barras.length - 1),
    paso = Math.min(40, (W - x0 - 40) / Math.max(1, salidas.length + (mas > 0 ? 1 : 0))),
    o = [];
  // Llegada e interruptor general
  o.push(`<text x="8" y="14" class="t">Llega ${esc(llega)}</text>`);
  o.push(`<line x1="24" y1="18" x2="24" y2="${yb(0) - 12}" class="c"/>`);
  o.push(
    `<rect x="12" y="${yb(0) - 12}" width="24" height="${yf - yb(0) + 24}" rx="3" class="ig"/><text x="24" y="${yf + 26}" class="t m">IG ${tri ? 3 : 2}P</text>`
  );
  // Barras con su nombre y color
  barras.forEach((b, i) => {
    const y = yb(i);
    o.push(
      // Las fases y el neutro salen del interruptor general; la tierra va directa a su barra
      `<line x1="${b === "PE" ? 70 : 36}" y1="${y}" x2="${W - 18}" y2="${y}" stroke="${col[b]}" stroke-width="${b === "PE" ? 2 : 3}"${b === "N" ? ' stroke-dasharray="6 3"' : ""}/>`,
      `<rect x="44" y="${y - 6}" width="22" height="12" rx="2" fill="#fbfaf7"/><text x="55" y="${y + 3.5}" class="b" text-anchor="middle" fill="${col[b]}">${b}</text>`
    );
  });
  /* Salidas: los alimentadores (al banco, al TSG o a otros tableros) toman todas las fases y el neutro; cada circuito,
     su fase (R, S y T en turno; en 220 V, las dos fases) y el neutro. Un punto marca la barra a la que se conecta; la
     salida sale desde la primera de ellas */
  const fases = barras.filter(b => b !== "N" && b !== "PE");
  let k = 0;
  salidas.forEach((s, i) => {
    const x = x0 + i * paso + paso / 2,
      ext = i < extra.length,
      con = ext || !tri ? [...fases, ...(conN ? ["N"] : [])] : [fases[k++ % 3], ...(conN ? ["N"] : [])],
      y1 = Math.min(...con.map(b => yb(barras.indexOf(b))));
    o.push(
      `<line x1="${x}" y1="${y1}" x2="${x}" y2="${yf + 16}" class="c${ext ? " ext" : ""}"/>`,
      ...con.map(
        b =>
          `<circle cx="${x}" cy="${yb(barras.indexOf(b))}" r="2.6" fill="${col[b]}" stroke="#fff" stroke-width="0.8"/>`
      ),
      `<rect x="${x - 4}" y="${yf + 16}" width="8" height="10" class="itm${ext ? " ext" : ""}"/>`,
      `<line x1="${x}" y1="${yf + 26}" x2="${x}" y2="${yf + 36}" class="c${ext ? " ext" : ""}"/>`,
      ext
        ? `<text x="${x}" y="${yf + 47}" class="t m e">→ ${esc(s)}</text>`
        : `<text x="${x}" y="${yf + 47}" class="t m">${s}</text>`
    );
  });
  if (mas > 0) o.push(`<text x="${x0 + salidas.length * paso + paso / 2}" y="${yf + 30}" class="t m">+${mas}</text>`);
  const H = yf + 54,
    txt = `${esTG ? (multi ? "Tablero general del edificio" : "Tablero general") : nom === "TSG" ? "Tablero de servicios generales" : dep ? `Tablero del ${esc(dep.nombre || "departamento")}` : "Tablero de distribución"} · ${conN && !tri ? "Monofásico 220 V (fase y neutro)" : S.nom}${fs ? "" : ", del proyecto"} · interruptor general ${tri ? "tripolar" : "bipolar"} · barras ${barras.join("-")}${gen ? " · solo alimentadores" : ""}${extra.length ? ` · alimentadores a: ${extra.map(x => (x === "Banco" ? "banco de medidores" : x)).join(", ")}` : ""}`;
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="${txt}">${o.join("")}</svg><p>${txt}. Esquema ilustrativo.</p>`;
}
$("tabDlg").addEventListener("click", e => {
  if (e.target.id === "tabDlg") return tabCerrar();
  const b = e.target.closest("[data-ta]");
  if (!b) return;
  const a = b.dataset.ta;
  if (a === "ok") tabAceptar();
  else if (a === "cerrar") tabCerrar();
  else if (a === "max") TA_VW.maximizar();
  else if (a === "mas" || a === "menos") {
    $("taN").value = Math.max(1, Math.min(60, (+$("taN").value || 0) + (a === "mas" ? 1 : -1)));
    tabLista();
  }
});
$("tabDlg").addEventListener("keydown", e => {
  if (e.key === "Enter") {
    e.preventDefault();
    tabAceptar();
  } else if (e.key === "Escape") {
    e.preventDefault();
    tabCerrar();
  }
  e.stopPropagation();
});
