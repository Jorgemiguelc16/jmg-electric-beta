/* LÁMINAS Y EXPORTAR A DXF (editor de diseño)
   El dibujo del editor (arquitectura y diseño eléctrico) se «graba» con un lienzo de mentira (laGrabador): el mismo
   código que pinta la pantalla deja sus trazos, rellenos y textos en una lista. Con esa lista se arma:
   - la lámina en PDF (laSvg): papel A4 a A1, marco, la zona elegida a la escala del diseño, leyenda, escala gráfica,
     notas y el rótulo de la plataforma; se imprime con la ventana del navegador (Guardar como PDF);
   - el DXF del diseño en coordenadas reales (laDxf): mismas coordenadas que el plano del arquitecto, para
     superponerlo en AutoCAD; con sus capas, colores y textos (formato R12). Opcionalmente, con la arquitectura.
   Este archivo tiene el grabador y el armado de la lámina; el DXF está en js/editor/laminas/laminas-dxf.js y la ventana
   Lámina en js/editor/laminas/laminas-ventana.js. */
const LA_PX = 96 / 25.4; // unidades del SVG por milímetro de papel (como los demás planos)
const LA_K = 8; // píxeles de grabación por milímetro de papel (para que los textos pequeños se graben)
let DS_EXPORT = false;
let LA_CLIP = 0;

/* ---------- Grabador: un contexto 2D que guarda lo que se dibuja ---------- */
function laGrabador() {
  const mul = (m, n) => [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5]
  ];
  const g = {
    m: [1, 0, 0, 1, 0, 0],
    pila: [],
    items: [],
    camino: [],
    sub: null,
    strokeStyle: "#000",
    fillStyle: "#000",
    lineWidth: 1,
    font: "10px Arial",
    textAlign: "left",
    textBaseline: "alphabetic",
    globalAlpha: 1,
    lineCap: "butt",
    lineJoin: "miter",
    guiones: [],
    capa: "0",
    T(x, y) {
      const m = this.m;
      return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    },
    esc() {
      const m = this.m;
      return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
    },
    save() {
      this.pila.push({
        m: this.m,
        strokeStyle: this.strokeStyle,
        fillStyle: this.fillStyle,
        lineWidth: this.lineWidth,
        font: this.font,
        textAlign: this.textAlign,
        textBaseline: this.textBaseline,
        globalAlpha: this.globalAlpha,
        guiones: this.guiones
      });
    },
    restore() {
      const s = this.pila.pop();
      if (s) Object.assign(this, s);
    },
    setTransform(a, b, c, d, e, f) {
      this.m = [a, b, c, d, e, f];
    },
    translate(x, y) {
      this.m = mul(this.m, [1, 0, 0, 1, x, y]);
    },
    rotate(t) {
      this.m = mul(this.m, [Math.cos(t), Math.sin(t), -Math.sin(t), Math.cos(t), 0, 0]);
    },
    scale(x, y) {
      this.m = mul(this.m, [x, 0, 0, y, 0, 0]);
    },
    setLineDash(a) {
      this.guiones = a || [];
    },
    getLineDash() {
      return this.guiones;
    },
    beginPath() {
      this.camino = [];
      this.sub = null;
    },
    moveTo(x, y) {
      this.sub = { p: [this.T(x, y)] };
      this.camino.push(this.sub);
    },
    lineTo(x, y) {
      if (!this.sub) return this.moveTo(x, y);
      this.sub.p.push(this.T(x, y));
    },
    closePath() {
      if (this.sub) this.sub.c = true;
    },
    arc(x, y, r, a0, a1, ccw) {
      let d = a1 - a0;
      if (ccw) d = d > 0 ? d - 2 * Math.PI * Math.ceil(d / (2 * Math.PI)) : d;
      else if (d < 0) d += 2 * Math.PI * Math.ceil(-d / (2 * Math.PI));
      const llena = Math.abs(d) >= 2 * Math.PI - 1e-6,
        n = Math.max(8, Math.ceil((Math.abs(d) / (2 * Math.PI)) * 48));
      for (let i = 0; i <= n; i++) {
        const a = a0 + (d * i) / n,
          px = x + r * Math.cos(a),
          py = y + r * Math.sin(a);
        if (i === 0 && (!this.sub || llena)) this.moveTo(px, py);
        else this.lineTo(px, py);
      }
      // Círculo completo: se guarda también como círculo (CIRCLE en el DXF)
      if (llena) {
        this.sub.c = true;
        this.sub.circ = [...this.T(x, y), r * this.esc()];
      }
    },
    ellipse(x, y, rx, ry, rot, a0, a1) {
      const n = 48;
      for (let i = 0; i <= n; i++) {
        const a = a0 + ((a1 - a0) * i) / n,
          u = rx * Math.cos(a),
          v = ry * Math.sin(a),
          px = x + u * Math.cos(rot) - v * Math.sin(rot),
          py = y + u * Math.sin(rot) + v * Math.cos(rot);
        if (i === 0) this.moveTo(px, py);
        else this.lineTo(px, py);
      }
      this.sub.c = true;
    },
    rect(x, y, w, h) {
      this.moveTo(x, y);
      this.lineTo(x + w, y);
      this.lineTo(x + w, y + h);
      this.lineTo(x, y + h);
      this.closePath();
    },
    stroke() {
      const w = this.lineWidth * this.esc(),
        dash = this.guiones.length ? this.guiones.map(v => v * this.esc()) : null;
      this.camino.forEach(s => {
        if (s.p.length > 1 || s.circ)
          this.items.push({ t: "l", p: s.p, c: !!s.c, circ: s.circ, col: this.strokeStyle, w, dash, capa: this.capa });
      });
    },
    fill() {
      const pol = this.camino.filter(s => s.p.length > 2);
      if (pol.length && this.fillStyle && this.fillStyle !== "transparent")
        this.items.push({
          t: "f",
          pol: pol.map(s => ({ p: s.p, circ: s.circ })),
          col: this.fillStyle,
          capa: this.capa
        });
    },
    strokeRect(x, y, w, h) {
      this.beginPath();
      this.rect(x, y, w, h);
      this.stroke();
    },
    fillRect(x, y, w, h) {
      this.beginPath();
      this.rect(x, y, w, h);
      this.fill();
    },
    clearRect() {},
    measureText(t) {
      const px = parseFloat((/([\d.]+)px/.exec(this.font) || [0, 10])[1]);
      return { width: String(t).length * px * 0.55 };
    },
    fillText(s, x, y) {
      const px = parseFloat((/([\d.]+)px/.exec(this.font) || [0, 10])[1]),
        m = this.m;
      this.items.push({
        t: "t",
        s: String(s),
        p: this.T(x, y),
        h: px * this.esc(),
        ang: Math.atan2(m[1], m[0]),
        al: this.textAlign,
        bl: this.textBaseline,
        b: /700|bold/.test(this.font),
        it: /italic/.test(this.font),
        col: this.fillStyle,
        capa: this.capa
      });
    },
    strokeText() {}
  };
  return g;
}
// Color de un estilo del lienzo («#rrggbb», «#rgb» o «rgba(…)») en #rrggbb
function laHex(c) {
  c = String(c || "").trim();
  if (/^#[0-9a-f]{6}$/i.test(c)) return c.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(c))
    return (
      "#" +
      [...c.slice(1)]
        .map(x => x + x)
        .join("")
        .toLowerCase()
    );
  const m = /rgba?\(([^)]+)\)/.exec(c);
  if (m) {
    const v = m[1].split(",").map(Number);
    return (
      "#" +
      v
        .slice(0, 3)
        .map(x => Math.round(x).toString(16).padStart(2, "0"))
        .join("")
    );
  }
  return "#000000";
}

/* ---------- Grabar el plano: arquitectura de la zona y diseño eléctrico ---------- */
// Dibuja con el grabador y devuelve sus elementos. cx, cy: centro de la zona; s: píxeles por unidad del dibujo
function laGrabar({ cx, cy, s, zona, arq, colorArq, leyenda, cuadro, cuadros, ocl, sinDis }) {
  // Capas del diseño que esta lámina no muestra
  const vis = dsD().capas.map(c => [c, c.vis]);
  (ocl || []).forEach(n => {
    const c = dsD().capas.find(x => x.n === n);
    if (c) c.vis = false;
  });
  const g = laGrabador(),
    vPLV = { ...PLV },
    vSuel = DSU.sueltos,
    vOsc = PL_OSCURO,
    vFondo = PL_FONDO,
    vCol = new Map(PL_COL);
  Object.assign(PLV, { cx, cy, s });
  DSU.sueltos = false;
  PL_OSCURO = false;
  PL_FONDO = "#ffffff";
  PL_COL.clear();
  DS_EXPORT = true;
  try {
    if (arq) laArq(g, zona, colorArq);
    if (!sinDis) dsPintar(g);
    if (leyenda) {
      g.capa = "E-LEYENDA";
      dsDibLeyenda(g, leyenda, "#14212e", s, 1.2);
    }
    [...(cuadro ? [cuadro] : []), ...(cuadros || [])].forEach(cu => {
      g.capa = "E-LEYENDA";
      dsDibCuadro(g, cu, "#14212e", s, 1.2);
    });
  } finally {
    Object.assign(PLV, vPLV);
    DSU.sueltos = vSuel;
    PL_OSCURO = vOsc;
    PL_FONDO = vFondo;
    PL_COL.clear();
    vCol.forEach((v, k) => PL_COL.set(k, v));
    DS_EXPORT = false;
    vis.forEach(([c, v]) => (c.vis = v));
  }
  return g.items;
}
// Arquitectura visible dentro de la zona: líneas, rellenos y textos, en gris, negro o sus colores
function laArq(g, z, modo) {
  const m = PL_MOD,
    oc = new Set(EPL.ocultas),
    dentro = p => {
      let x0 = Infinity,
        y0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity;
      for (let i = 0; i < p.length; i += 2) {
        x0 = Math.min(x0, p[i]);
        x1 = Math.max(x1, p[i]);
        y0 = Math.min(y0, p[i + 1]);
        y1 = Math.max(y1, p[i + 1]);
      }
      return x1 >= z[0] && x0 <= z[2] && y1 >= z[1] && y0 <= z[3];
    },
    color = c => (modo === "negro" ? "#000000" : modo === "gris" ? "#8a939d" : plColor(c));
  m.trazos.forEach(t => {
    if (oc.has(t.capa) || PL_BORR.has(t.e) || !dentro(t.p)) return;
    g.capa = "ARQ-" + t.capa;
    g.beginPath();
    for (let i = 0; i < t.p.length; i += 2) {
      const [X, Y] = plAPant(t.p[i], t.p[i + 1]);
      if (i) g.lineTo(X, Y);
      else g.moveTo(X, Y);
    }
    if (t.c) g.closePath();
    if (t.k === "l") {
      g.strokeStyle = color(t.col);
      g.lineWidth = 0.13 * LA_K;
      g.setLineDash([]);
      g.stroke();
    } else {
      g.fillStyle = modo === "color" ? plColor(t.col) : "#e4e7eb";
      g.fill();
    }
  });
  const s = PLV.s;
  m.textos.forEach(t => {
    if (oc.has(t.capa) || PL_BORR.has(t.e) || t.x < z[0] || t.x > z[2] || t.y < z[1] || t.y > z[3]) return;
    const hp = t.h * s,
      [X, Y] = plAPant(t.x, t.y);
    g.capa = "ARQ-" + t.capa;
    g.save();
    g.translate(X, Y);
    g.rotate(-t.rot);
    g.font = `${hp / 0.72}px Arial, sans-serif`;
    g.fillStyle = color(t.col);
    g.textAlign = t.ha;
    const ls = t.s.split("\n"),
      lh = hp * 1.667;
    g.textBaseline = t.mt ? (t.va === "top" ? "top" : t.va === "bottom" ? "bottom" : "middle") : t.va;
    const y0 = t.va === "top" ? 0 : t.va === "bottom" ? -(ls.length - 1) * lh : (-(ls.length - 1) * lh) / 2;
    ls.forEach((l, i) => g.fillText(l, 0, y0 + i * lh));
    g.restore();
  });
}
