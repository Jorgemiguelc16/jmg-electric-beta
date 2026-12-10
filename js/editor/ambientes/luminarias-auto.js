/* COLOCAR LUMINARIAS (diseño automático, fase B1)
   En cada ambiente del diseño, las luminarias que pide el cálculo de iluminación (método de los lúmenes, lumCalc), en
   una matriz uniforme y centrada: filas × columnas alineadas con el ambiente (con su muro más largo), con la misma
   separación entre luminarias y la mitad de ella hacia las paredes. Se elige la matriz de al menos N luminarias con
   la separación más pareja en los dos sentidos (y la menor cantidad de más); en un ambiente que no es rectangular
   (en L, por ejemplo) solo cuentan los puntos que caen dentro.
   Ventana con una fila por ambiente (tipo de luminaria, cantidad, matriz, separaciones e iluminancia que darían),
   vista previa en el plano y colocación de todo de una vez (Ctrl+Z deshace). Por defecto, solo los ambientes sin
   luminarias; «Todos» reemplaza las de alumbrado normal que tienen. Las luminarias quedan sin circuito.
   La separación entre luminarias (y la mitad hacia la pared) no pasa de la máxima: altura útil × la relación de
   Parámetros › Iluminación (lumSep, criterio del proyectista, 1.5 por defecto) o la del tipo de luminaria (sep: haz
   abierto 1.5, medio 1.2, cerrado 1.0 u otro valor de la ficha), para que la iluminación sea uniforme. */
/* La ventana (pieza común: js/editor/ambientes/colocar-ventana.js). LC.sel: elección por ambiente { [id]: { si, lt } };
   LC.volver: se abrió desde el cálculo de iluminación y al cerrar se vuelve a él */
const LC = colocarVentana({
  id: "lc",
  clave: "jmg-electric-colocar-luminarias",
  tam: { w: 1040, h: 560, minW: 680, minH: 300 },
  volverA: "cal",
  nombre: ["luminaria", "colocada"],
  antes: () =>
    (dsD().lums || []).some(t => !t.emer && (t.lm > 0 || t.w > 0))
      ? ""
      : "Agregue primero un tipo de luminaria con su potencia o su flujo (Tipos de luminaria)",
  propuesta: () => lcPropuesta(),
  idDe: x => x.a.id,
  listo: x => x.si && x.M,
  cuantos: x => x.M.pos.length,
  quitar: x => x.a.ids,
  pos: x => x.M.pos,
  sims: x => x.M.pos.map(p => ({ k: x.k, x: p.x, y: p.y, r: x.M.ang ? (x.M.ang + 360) % 360 : 0 })),
  extra: x => ({ lt: x.lt }),
  // El ambiente se calcula con el tipo elegido
  alColocar: x => {
    if (x.el && x.el.ar && x.lt !== x.a.ref) x.el.ar.lt = x.lt;
  },
  filas: L => lcFilas(L),
  cambio: (t, d) => {
    if (d.lcLt !== undefined) LC.sel[d.lcLt] = { ...(LC.sel[d.lcLt] || {}), lt: t.value };
  }
});

/* Matriz uniforme y centrada de al menos N puntos en el polígono pts [x0, y0, x1, y1…] (unidades del dibujo, f metros
   por unidad), con la separación no mayor que smax (m; 0: sin límite). Devuelve { nx, ny, su, sv (separaciones en
   m, a lo largo y a lo ancho), sep (cumple smax), ang (grados), pos: [{ x, y }] } o null. */
function lcMatriz(pts, N, f = 1, smax = 0) {
  if (!(N >= 1) || !Array.isArray(pts) || pts.length < 6) return null;
  const n = pts.length / 2;
  // Orientación: la del muro más largo, llevada a ±45° (la matriz se alinea con el ambiente)
  let Lm = 0,
    ang = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      dx = pts[2 * j] - pts[2 * i],
      dy = pts[2 * j + 1] - pts[2 * i + 1],
      l = Math.hypot(dx, dy);
    if (l > Lm) {
      Lm = l;
      ang = Math.atan2(dy, dx);
    }
  }
  ang -= Math.round(ang / (Math.PI / 2)) * (Math.PI / 2);
  if (Math.abs(ang) < 1e-9) ang = 0;
  const c = Math.cos(ang),
    s = Math.sin(ang),
    loc = [];
  for (let i = 0; i < n; i++) loc.push(pts[2 * i] * c + pts[2 * i + 1] * s, -pts[2 * i] * s + pts[2 * i + 1] * c);
  let u0 = Infinity,
    u1 = -Infinity,
    v0 = Infinity,
    v1 = -Infinity;
  for (let i = 0; i < loc.length; i += 2) {
    u0 = Math.min(u0, loc[i]);
    u1 = Math.max(u1, loc[i]);
    v0 = Math.min(v0, loc[i + 1]);
    v1 = Math.max(v1, loc[i + 1]);
  }
  const W = u1 - u0,
    H = v1 - v0;
  if (!(W > 0 && H > 0)) return null;
  /* Matrices de nx × ny con al menos N puntos dentro. La elegida: la de menos luminarias con la separación (y la
     mitad hacia la pared) no mayor que smax, y entre ellas la más pareja en los dos sentidos. Si ninguna cumple la
     separación (smax muy chico), la de menos luminarias sin ese límite */
  const Wm = W * f,
    Hm = H * f,
    tx = Math.min(40, Math.max(N, smax > 0 ? Math.ceil(Wm / smax) : 1) + 2),
    ty = Math.min(40, Math.max(N, smax > 0 ? Math.ceil(Hm / smax) : 1) + 2);
  let mejor = null,
    sinSep = null,
    masDentro = null;
  for (let nx = 1; nx <= tx; nx++)
    for (let ny = 1; ny <= ty; ny++) {
      if (nx * ny < N || nx * ny > 4 * N + 40) continue;
      const P = [];
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const u = u0 + ((i + 0.5) * W) / nx,
            v = v0 + ((j + 0.5) * H) / ny;
          if (plDentro(u, v, loc)) P.push([u, v]);
        }
      const su = Wm / nx,
        sv = Hm / ny,
        o = { nx, ny, su, sv, P, score: P.length - N + 0.5 * Math.abs(Math.log(su / sv)) };
      if (!masDentro || P.length > masDentro.P.length) masDentro = o;
      if (P.length < N) continue;
      if (!sinSep || o.score < sinSep.score - 1e-9) sinSep = o;
      if (smax > 0 && (su > smax + 1e-9 || sv > smax + 1e-9)) continue;
      if (!mejor || o.score < mejor.score - 1e-9) mejor = o;
    }
  const m = mejor || sinSep || masDentro;
  if (!m || !m.P.length) return null;
  return {
    nx: m.nx,
    ny: m.ny,
    su: m.su,
    sv: m.sv,
    sep: !(smax > 0) || m === mejor,
    ang: Math.round(((ang * 180) / Math.PI) * 100) / 100,
    pos: m.P.map(([u, v]) => ({ x: u * c - v * s, y: u * s + v * c }))
  };
}
// Símbolo para un tipo de luminaria: el más usado en el diseño con ese tipo; si no hay, el centro de luz
function lcSimbolo(lt) {
  const cuenta = {};
  dsD().els.forEach(e => {
    if (e.t === "sim" && e.lt === lt && dsClase(e) === "al" && !LUM_EMER.has(e.k)) cuenta[e.k] = (cuenta[e.k] || 0) + 1;
  });
  return Object.keys(cuenta).sort((a, b) => cuenta[b] - cuenta[a])[0] || "luz";
}
// Propuesta por ambiente (los que piden iluminancia), con la elección de la ventana
function lcPropuesta() {
  const R = ilCalc();
  if (!R) return [];
  const D = dsD(),
    P = R.par,
    tipos = (D.lums || []).filter(t => !t.emer),
    modo = $("lcModo").value,
    porId = new Map(D.els.map(e => [String(e.id), e]));
  return R.areas
    .filter(a => a.Em != null && a.Em > 0 && (LC.pl < 0 || a.ip === LC.pl))
    .sort((a, b) => a.ip - b.ip || dpOrdAmb(a.amb) - dpOrdAmb(b.amb) || a.nom.localeCompare(b.nom))
    .map(a => {
      const el = porId.get(String(a.id)),
        S = LC.sel[a.id] || {},
        lt = S.lt && tipos.some(t => t.id === S.lt) ? S.lt : a.ref && tipos.some(t => t.id === a.ref) ? a.ref : "",
        t = tipos.find(x => x.id === lt) || null,
        fl = t ? lumFlujo(t) : { lm: 0 },
        fu = t && t.fu > 0 ? t.fu : lumFU(a.K, P.rt, P.rp, P.rs),
        N = t ? lumNecesarias(a.Em, a.m2, fl.lm, fu, P.fm) : 0,
        // Separación máxima: altura útil × la relación del tipo de luminaria o, sin ella, la de Parámetros › Iluminación
        rs = t && t.sep > 0 ? t.sep : P.sep,
        M = N ? lcMatriz(el.pts, N, EPL.f || 1, rs * a.h) : null,
        tiene = a.n,
        bloq = modo === "sin" && tiene > 0,
        n = M ? M.pos.length : 0;
      return {
        a,
        el,
        lt,
        t,
        N,
        M,
        tiene,
        bloq,
        si: !bloq && !!M && S.si !== false,
        EmR: n && a.m2 > 0 ? (n * fl.lm * fu * P.fm) / a.m2 : 0,
        rs,
        smax: rs * a.h,
        k: lt ? lcSimbolo(lt) : "luz"
      };
    });
}
const lcAbrir = () => LC.abrir();
const lcSobre = (g, d) => LC.sobre(g, d);
// Filas de la ventana: una por ambiente que pide iluminancia
function lcFilas(L) {
  const tipos = (dsD().lums || []).filter(t => !t.emer),
    m = (v, d = 0) => fmt(v, d);
  const fila = x => {
    const a = x.a,
      op = tipos
        .map(
          t => `<option value="${t.id}"${t.id === x.lt ? " selected" : ""}>${esc(t.id)} · ${esc(t.n || "")}</option>`
        )
        .join(""),
      nota = x.bloq
        ? `ya tiene ${x.tiene}`
        : !x.t
          ? "elija el tipo"
          : !x.M
            ? "no se pudo ubicar"
            : x.tiene
              ? `reemplaza ${x.tiene}`
              : !x.M.sep
                ? "separación mayor que la máxima"
                : x.M.pos.length > x.N
                  ? `${x.M.pos.length - x.N} más por la matriz y la separación`
                  : "";
    return `<div class="lc-fila${x.bloq ? " lc-bloq" : ""}"><input type="checkbox" data-lc-si="${a.id}"${x.si ? " checked" : ""}${x.bloq || !x.M ? " disabled" : ""} aria-label="Colocar en ${esc(a.nom)}"><span class="il-nom"><b>${esc(a.nom || a.tipo || "Ambiente")}</b><small>${esc(a.tipo)}</small></span><span class="am-n">${m(a.Em)}</span><span class="am-n">${m(a.m2, 2)}</span><select data-lc-lt="${a.id}" aria-label="Tipo de luminaria para ${esc(a.nom)}">${x.lt ? "" : '<option value="">— elija —</option>'}${op}</select><span class="am-n"><b>${x.N || "—"}</b></span><span class="am-n lc-mat">${x.M ? `${x.M.nx} × ${x.M.ny}` : "—"}<em>${x.M ? `${x.M.pos.length} luminaria${x.M.pos.length === 1 ? "" : "s"}` : ""}</em></span><span class="am-n" title="Máxima: ${m(x.smax, 2)} m = ${m(x.rs, 2)} × altura útil ${m(x.a.h, 2)} m${x.t && x.t.sep > 0 ? ` (del tipo ${esc(x.lt)})` : " (Parámetros › Iluminación)"}">${x.M ? `${m(x.M.su, 2)} × ${m(x.M.sv, 2)}` : "—"}<em>${x.M ? `a la pared ${m(x.M.su / 2, 2)} y ${m(x.M.sv / 2, 2)}` : ""}</em></span><span class="am-n il-res">${x.M ? m(x.EmR) : "—"}</span><span class="lc-nota">${nota}</span></div>`;
  };
  $("lcLista").innerHTML = L.length
    ? `<div class="lc-fila il-cab"><span></span><span>Ambiente</span><span class="am-n">Pedida (lx)</span><span class="am-n">Área (m²)</span><span>Luminaria</span><span class="am-n" title="Luminarias necesarias: N = Em·A / (Φ·FU·FM)">N</span><span class="am-n" title="Luminarias a lo largo × a lo ancho del ambiente">Matriz</span><span class="am-n" title="Separación entre luminarias a lo largo × a lo ancho del ambiente; a la pared, la mitad">Separación (m)</span><span class="am-n" title="Iluminancia media con la matriz">Em (lx)</span><span></span></div>` +
      L.map(fila).join("")
    : '<p class="rev-ok">No hay ambientes que pidan iluminancia. Marque los ambientes y elija su tipo (Ambientes del diseño).</p>';
}
