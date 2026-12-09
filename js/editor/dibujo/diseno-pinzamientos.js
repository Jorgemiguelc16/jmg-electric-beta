/* DISEÑO ELÉCTRICO · PINZAMIENTOS Y ENCAJE EN EL MURO
   Los cuadritos para mover vértices, curvas y letras, y el encaje de los símbolos de pared. */
/* ---------- Pinzamientos: vértices, curvatura de cada tramo, centro, radio y línea de cota ---------- */
// Posición de la letra del tipo de un símbolo (su primer texto movible, con el corrimiento dt)
function dsPosLetra(el) {
  const p = dsPrims(el.k).find(q => dsEsLetra(el.k, q));
  if (!p) return null;
  const dt = el.dt || [0, 0];
  return dsAMundo(el, p.a[0] + dt[0], p.a[1] + dt[1] - p.a[2] * 0.35);
}
// Pinzamiento de giro: por encima del símbolo (o al final del texto), a la vista
function dsPosGiro(el) {
  if (el.t === "txt") {
    const r = ((el.r || 0) * Math.PI) / 180,
      l = el.ht * 0.62 * el.s.length + dsMm(3);
    return [el.x + l * Math.cos(r), el.y + l * Math.sin(r)];
  }
  dsPrims(el.k);
  return dsAMundo(el, 0, DS_BB[el.k][1] - 7);
}
function dsAgarres(el) {
  if (dsEsTabla(el)) return [{ t: "ins", x: el.x, y: el.y }];
  if (el.t === "sim" || el.t === "txt") {
    const out = [{ t: "ins", x: el.x, y: el.y }],
      [gx, gy] = dsPosGiro(el);
    out.push({ t: "giro", x: gx, y: gy });
    const pl = el.t === "sim" && dsPosLetra(el);
    if (pl) out.push({ t: "letra", x: pl[0], y: pl[1] });
    return out;
  }
  if (el.t === "cir")
    return [
      { t: "ins", x: el.x, y: el.y },
      { t: "rad", x: el.x + el.rad, y: el.y }
    ];
  if (el.t === "cot") {
    const G = dsCotaGeo(el);
    return [
      { t: "a", x: el.a[0], y: el.a[1] },
      { t: "b", x: el.b[0], y: el.b[1] },
      { t: "o", x: (G.pa[0] + G.pb[0]) / 2, y: (G.pa[1] + G.pb[1]) / 2 }
    ];
  }
  if (el.t === "dir")
    return [
      { t: "v", i: 0, x: el.pts[0], y: el.pts[1] },
      { t: "v", i: 1, x: el.pts[2], y: el.pts[3] }
    ];
  const g = [];
  for (let i = 0; i < el.pts.length; i += 2) g.push({ t: "v", i: i / 2, x: el.pts[i], y: el.pts[i + 1] });
  dsTramos(el).forEach(t => g.push({ t: "m", i: t.i, x: t.m[0], y: t.m[1] }));
  return g;
}
// Pinzamiento de un elemento seleccionado bajo el cursor (en píxeles), o null
function dsAgarreEn(X, Y) {
  if (DS_SEL.size > 30) return null;
  const r = 7 * plDpr();
  for (const el of dsSel()) {
    if (!dsEditable(el)) continue;
    for (const a of dsAgarres(el)) {
      const [x, y] = plAPant(a.x, a.y);
      if (Math.abs(x - X) <= r && Math.abs(y - Y) <= r) return { id: el.id, ...a };
    }
  }
  return null;
}
// Arrastre de un pinzamiento hasta q (orig: el elemento antes de empezar)
function dsAgarreMover(ag, q) {
  dsAgarreMover1(ag, q);
  const el = dsD().els.find(e => e.id === ag.id);
  // Un artefacto que se mueve o gira arrastra las puntas de sus tuberías
  if (el && el.t === "sim") dsReconectar();
}
function dsAgarreMover1(ag, q) {
  dsIdxSucio();
  const el = dsD().els.find(e => e.id === ag.id);
  if (!el) return;
  const o = JSON.parse(ag.orig);
  if (ag.t === "ins") {
    const dx = q[0] - ag.x,
      dy = q[1] - ag.y;
    if (o.pts) el.pts = o.pts.map((v, i) => v + (i % 2 ? dy : dx));
    else if (o.a) {
      el.a = [o.a[0] + dx, o.a[1] + dy];
      el.b = [o.b[0] + dx, o.b[1] + dy];
    } else {
      el.x = o.x + dx;
      el.y = o.y + dy;
    }
  } else if (ag.t === "giro") {
    // El pinzamiento está arriba del símbolo (a 90° de su eje) o al final del texto (sobre su eje)
    let a = (Math.atan2(q[1] - el.y, q[0] - el.x) * 180) / Math.PI - (el.t === "sim" ? 90 : 0);
    const paso = PLH.libre ? (DSU.giro ? 0 : 15) : DSU.giro;
    if (paso) a = Math.round(a / paso) * paso;
    else if (DSU.polar && !PLH.libre) {
      // Imán: cerca (a menos de 4°) de un múltiplo del ángulo de enganche, se pega a él
      const inc = DSU.polarInc || 15,
        ak = Math.round(a / inc) * inc;
      if (Math.abs(a - ak) < 4) a = ak;
    }
    el.r = Math.round((((a % 360) + 360) % 360) * 100) / 100;
  } else if (ag.t === "letra") {
    // Corrimiento de la letra en unidades del símbolo: el punto q llevado a las coordenadas del símbolo
    const p = dsPrims(el.k).find(x => dsEsLetra(el.k, x)),
      u = dsUk(el.k),
      r = ((el.r || 0) * Math.PI) / 180,
      wx = (q[0] - el.x) / u,
      wy = (q[1] - el.y) / u,
      a = wx * Math.cos(r) + wy * Math.sin(r),
      b = wx * Math.sin(r) - wy * Math.cos(r);
    el.dt = [+(a - p.a[0]).toFixed(2), +(b - (p.a[1] - p.a[2] * 0.35)).toFixed(2)];
  } else if (ag.t === "v") {
    el.pts[2 * ag.i] = q[0];
    el.pts[2 * ag.i + 1] = q[1];
  } else if (ag.t === "m") {
    const t = dsTramos(o)[ag.i],
      b = (el.b || []).slice();
    while (b.length < dsTramos(el).length) b.push(0);
    b[ag.i] = dsCurvDe(t.a, t.b, q);
    el.b = b;
  } else if (ag.t === "rad") el.rad = Math.max(1e-6, Math.hypot(q[0] - el.x, q[1] - el.y));
  else if (ag.t === "a" || ag.t === "b") el[ag.t] = [q[0], q[1]];
  else if (ag.t === "o") el.o = dsCotaO(el, q);
  plDibujar();
}

/* ---------- Encaje en el muro: los símbolos de pared se apoyan en la línea más cercana y giran con ella ---------- */
function dsAlinear(k, q) {
  const c = DS_CAT[k];
  if (!c || !c.m || !DSU.alinear) return null;
  const s = plSegCercano(q[0], q[1], (26 * plDpr()) / PLV.s, true);
  if (!s) return null;
  let vx = s.p[0] - q[0],
    vy = s.p[1] - q[1],
    d = Math.hypot(vx, vy);
  // Con el cursor justo sobre la línea, el símbolo queda a su izquierda
  if (d < 1e-9) {
    const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) || 1;
    vx = -(s.b[1] - s.a[1]) / L;
    vy = (s.b[0] - s.a[0]) / L;
    d = 1;
  }
  return { ...dsApoyar(k, s.p, vx / d, vy / d), seg: s };
}
/* Símbolo de pared k apoyado en el punto p del muro: (nx, ny), unitario, va del símbolo hacia el muro; el lado del
   símbolo que se apoya mira en esa dirección. Devuelve { x, y, r } (r en grados) */
function dsApoyar(k, p, nx, ny) {
  const c = DS_CAT[k];
  dsPrims(k);
  const b = DS_BB[k],
    u = dsUk(k),
    // Lado del símbolo que mira al muro: izquierdo, de abajo o de arriba (unidades del símbolo, y hacia abajo)
    th = c.m === "izq" ? Math.atan2(-ny, -nx) : c.m === "arriba" ? Math.atan2(-nx, ny) : Math.atan2(nx, -ny),
    ext = c.m === "izq" ? -b[0] : c.m === "arriba" ? -b[1] : b[3],
    r = Math.round((((((th * 180) / Math.PI) % 360) + 360) % 360) * 100) / 100;
  return { x: p[0] - nx * ext * u, y: p[1] - ny * ext * u, r };
}
