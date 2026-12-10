/* EXPORTAR LOS PLANOS · ARCHIVO DXF Y PNG (continuación de js/planos/exportar-planos.js, se carga justo después)
   svgDxf(): un plano a DXF de AutoCAD 2013; svgDxfVarias() y svgDxfJuntar(): varias láminas en un DXF; dxfEnBase():
   las entidades en la base de AutoCAD; svgPng(): el SVG a imagen PNG. Se separó de exportar-planos.js sin cambiar
   el código. */
// Texto con lo que no es ASCII como \U+XXXX (lo lee cualquier versión de AutoCAD, sea cual sea la codificación del archivo)
const dxfAscii = t =>
  Array.from(String(t))
    .map(ch => (ch.codePointAt(0) < 128 ? ch : "\\U+" + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")))
    .join("");
/* Texto para el archivo: tal cual (un DXF nuevo); en el DXF del arquitecto, leído byte a byte, en bytes UTF-8 (AutoCAD
   2007 en adelante, op.cod = "utf8") o con \U+XXXX (versiones anteriores, op.cod = "ascii") */
const dxfTexto = (t, op = {}) =>
  op.cod === "ascii"
    ? dxfAscii(t)
    : op.cod === "utf8"
      ? Array.from(new TextEncoder().encode(String(t)), b => String.fromCharCode(b)).join("")
      : t;
const DXF_ESTILOS = [
  ["JMG_ARIAL", "arial.ttf"],
  ["JMG_ARIAL_N", "arialbd.ttf"],
  ["JMG_ARIAL_K", "ariali.ttf"],
  ["JMG_ARIAL_NK", "arialbi.ttf"]
];
// El DXF de una lámina
function svgDxf(svgTxt, op = {}) {
  const p = svgDxfPiezas(svgTxt, op);
  return dxfEnBase(p.ents, {
    capas: p.capas,
    tipos: [...p.tipos],
    estilos: DXF_ESTILOS,
    ext: [0, 0, p.lam[0], p.lam[1]]
  });
}
/* Varias láminas en un solo DXF, ordenadas como en una mesa de trabajo: de izquierda a derecha, con 40 mm entre ellas,
   hasta cuatro por fila (una fila nueva para las de otro grupo, como las plantas), cada una con su título encima
   (capa E-INDICE). hojas: [{ svg, tit, grupo }] en el orden en que van */
function svgDxfVarias(hojas, op = {}) {
  const p = svgDxfJuntar(hojas, op);
  return dxfEnBase(p.ents, { capas: p.capas, tipos: p.tipos, estilos: DXF_ESTILOS, ext: p.ext });
}
/* Las entidades de varias láminas en filas, desde la esquina superior izquierda (x0, y0) y a la escala m (unidades del
   dibujo por mm de papel: 1 en un archivo de láminas; en el plano del arquitecto, la de su escala). */
function svgDxfJuntar(hojas, op = {}, { x0 = 0, y0 = 0, m = 1 } = {}) {
  const ents = [],
    capas = new Map(),
    tipos = new Map(),
    G = 40 * m,
    opm = { ...op, m };
  let x = x0,
    y = y0,
    altoFila = 0,
    nFila = 0,
    grupo = null,
    xMax = x0,
    yMin = y0;
  hojas.forEach(h => {
    // Tamaño de la lámina antes de ubicarla
    const [w0, h0] = svgDxfPiezas(h.svg, op).lam,
      w = w0 * m,
      hh = h0 * m;
    if (nFila && (nFila >= 4 || h.grupo !== grupo)) {
      x = x0;
      y -= altoFila + G * 1.5;
      altoFila = 0;
      nFila = 0;
    }
    grupo = h.grupo;
    const p = svgDxfPiezas(h.svg, opm, x, y - hh);
    for (const e of p.ents) ents.push(e);
    p.capas.forEach(([c, v]) => capas.set(c, v));
    p.tipos.forEach((v, kk) => tipos.set(kk, v));
    if (h.tit)
      ents.push([
        "TEXT",
        8,
        "E-INDICE",
        62,
        op.colores === "capas" ? 256 : op.colores === "mono" ? 7 : 2,
        100,
        "AcDbText",
        10,
        x.toFixed(6),
        20,
        (y + 8 * m).toFixed(6),
        30,
        "0.0",
        40,
        (10 * m).toFixed(6),
        1,
        dxfTexto(String(h.tit).slice(0, 200), op),
        7,
        "JMG_ARIAL_N",
        100,
        "AcDbText"
      ]);
    xMax = Math.max(xMax, x + w);
    yMin = Math.min(yMin, y - hh);
    altoFila = Math.max(altoFila, hh);
    x += w + G;
    nFila++;
  });
  capas.set("E-INDICE", 2);
  return { ents, capas: [...capas], tipos: [...tipos], ext: [x0, yMin, xMax, y0 + 24 * m] };
}
/* Escribe las entidades en la base de AutoCAD 2013 (DXF_BASE_2013, js/planos/dxf-base.js): sus capas, tipos de línea y
   estilos de texto en las tablas, las entidades en el espacio modelo con identificadores desde $HANDSEED, la extensión
   del dibujo y la vista al abrir (toda la lámina). Devuelve el texto del archivo (UTF-8, como AutoCAD 2007 en adelante). */
function dxfEnBase(ents, { capas, tipos, estilos, ext }, base = DXF_BASE_2013) {
  /* base: la base vacía o el DXF del arquitecto (leído byte a byte; lo agregado es ASCII y el resto queda igual).
     Sin $HANDSEED o sin el registro del espacio modelo (R12, o un archivo sin identificadores), null */
  const nl = /\r\n/.test(base.slice(0, 2000)) ? "\r\n" : "\n",
    L = base.split(/\r?\n/),
    c = i => (L[i] || "").trim();
  let sec = "",
    tabla = "",
    reg = null,
    iSeed = -1,
    iEnt = -1,
    ms = "",
    vp = null;
  const T = {},
    regs = [],
    hdr = {};
  for (let i = 0; i + 1 < L.length; i += 2) {
    const kk = c(i),
      v = c(i + 1);
    if (kk === "0") {
      if (reg) regs.push(reg);
      reg = null;
      if (v === "SECTION") sec = "?";
      else if (v === "ENDSEC") {
        if (sec === "ENTITIES") iEnt = i;
        sec = "";
      } else if (v === "TABLE") tabla = "?";
      else if (v === "ENDTAB") {
        if (T[tabla]) T[tabla].fin = i;
        tabla = "";
      } else if (sec === "TABLES" && tabla) reg = { tabla, i, g: {} };
      continue;
    }
    if (sec === "?" && kk === "2") sec = v;
    else if (tabla === "?" && kk === "2") {
      tabla = v;
      T[v] = { h: "", fin: -1, n: new Set() };
    } else if (tabla && !reg && kk === "5" && T[tabla]) T[tabla].h = v;
    else if (reg) {
      if (!(kk in reg.g)) reg.g[kk] = v;
      (reg.pos = reg.pos || {})[kk] = reg.pos[kk] ?? i + 1;
    }
    if (sec === "HEADER" && kk === "9") hdr[v] = i + 2;
  }
  if (reg) regs.push(reg);
  regs.forEach(r => {
    if (T[r.tabla] && r.g[2] !== undefined) T[r.tabla].n.add(r.g[2].toUpperCase());
    if (r.tabla === "BLOCK_RECORD" && /^\*model_space$/i.test(r.g[2] || "")) ms = r.g[5];
    if (r.tabla === "VPORT" && /^\*active$/i.test(r.g[2] || "")) vp = r;
  });
  iSeed = hdr.$HANDSEED;
  if (iSeed === undefined || !ms || !T.LAYER || T.LAYER.fin < 0 || iEnt < 0) return null;
  let h = parseInt(c(iSeed + 1), 16);
  const id = () => (h++).toString(16).toUpperCase(),
    rec = (tb, tipo, sub, campos) => [
      0,
      tipo,
      5,
      id(),
      330,
      T[tb].h,
      100,
      "AcDbSymbolTableRecord",
      100,
      sub,
      ...campos
    ],
    ins = {},
    poner = (i, a) => (ins[i] = (ins[i] || []).concat(a)),
    lay0 = regs.find(r => r.tabla === "LAYER" && r.g[2] === "0");
  // Cada nombre una sola vez (varias láminas pueden traer la misma capa o el mismo tipo de línea)
  const nuevo = (tb, nom) => !T[tb].n.has(String(nom).toUpperCase()) && (T[tb].n.add(String(nom).toUpperCase()), true);
  (T.LTYPE && T.LTYPE.fin >= 0 ? tipos : [])
    .filter(([nom]) => nuevo("LTYPE", nom))
    .forEach(([nom, pat]) =>
      poner(
        T.LTYPE.fin,
        rec("LTYPE", "LTYPE", "AcDbLinetypeTableRecord", [
          2,
          nom,
          70,
          0,
          3,
          "Trazos",
          72,
          65,
          73,
          pat.length,
          40,
          pat.reduce((a, b) => a + b, 0).toFixed(4),
          ...pat.flatMap((v, i) => [49, (i % 2 ? -v : v).toFixed(4), 74, 0])
        ])
      )
    );
  (T.STYLE && T.STYLE.fin >= 0 ? estilos : [])
    .filter(([nom]) => nuevo("STYLE", nom))
    .forEach(([nom, fuente]) =>
      poner(
        T.STYLE.fin,
        rec("STYLE", "STYLE", "AcDbTextStyleTableRecord", [
          2,
          nom,
          70,
          0,
          40,
          "0.0",
          41,
          "1.0",
          50,
          "0.0",
          71,
          0,
          42,
          "2.5",
          3,
          fuente,
          4,
          ""
        ])
      )
    );
  capas
    .filter(([nom]) => nuevo("LAYER", nom))
    .forEach(([nom, col, fl]) =>
      poner(
        T.LAYER.fin,
        rec("LAYER", "LAYER", "AcDbLayerTableRecord", [
          2,
          nom,
          70,
          fl || 0,
          62,
          col,
          6,
          "Continuous",
          ...(nom === "Defpoints" ? [290, 0] : []),
          370,
          -3,
          ...(lay0 && lay0.g[390] ? [390, lay0.g[390]] : [])
        ])
      )
    );
  poner(
    iEnt,
    ents.flatMap(([tipo, ...g]) => [0, tipo, 5, id(), 330, ms, 100, "AcDbEntity", ...g])
  );
  // Extensión y vista al abrir: toda la lámina con un margen
  const cx = (ext[0] + ext[2]) / 2,
    cy = (ext[1] + ext[3]) / 2,
    alto = (ext[3] - ext[1]) * 1.05,
    pon = (i, v) => i !== undefined && (L[i] = String(v));
  if (hdr.$EXTMIN !== undefined) {
    pon(hdr.$EXTMIN + 1, ext[0].toFixed(4));
    pon(hdr.$EXTMIN + 3, ext[1].toFixed(4));
  }
  if (hdr.$EXTMAX !== undefined) {
    pon(hdr.$EXTMAX + 1, ext[2].toFixed(4));
    pon(hdr.$EXTMAX + 3, ext[3].toFixed(4));
  }
  if (vp && vp.pos) {
    pon(vp.pos[12], cx.toFixed(4));
    pon(vp.pos[22], cy.toFixed(4));
    pon(vp.pos[40], alto.toFixed(4));
    pon(vp.pos[41], ((ext[2] - ext[0]) / (ext[3] - ext[1])).toFixed(4));
  }
  L[iSeed + 1] = h.toString(16).toUpperCase();
  return dxfUnir(L, ins, nl);
}
// Líneas del archivo con lo agregado antes de cada posición (sin «...»: con muchas entidades desbordaría la pila)
function dxfUnir(L, ins, nl) {
  const out = [];
  for (let i = 0; i < L.length; i++) {
    const a = ins[i];
    if (a) for (let j = 0; j < a.length; j++) out.push(String(a[j]));
    out.push(L[i]);
  }
  return out.join(nl);
}
function svgPng(svg, scale = 2) {
  return new Promise((ok, ko) => {
    const img = new Image();
    img.onload = () => {
      try {
        const cv = document.createElement("canvas");
        cv.width = img.width * scale;
        cv.height = img.height * scale;
        const g = cv.getContext("2d");
        g.fillStyle = "#fff";
        g.fillRect(0, 0, cv.width, cv.height);
        g.drawImage(img, 0, 0, cv.width, cv.height);
        ok(cv.toDataURL("image/png"));
      } catch (e) {
        ko(e);
      }
    };
    img.onerror = () => ko(new Error("No se pudo dibujar el diagrama"));
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });
}
