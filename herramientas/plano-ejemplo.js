/* Genera manual/plano-ejemplo.dxf, la vivienda con la que el manual enseña a diseñar («node herramientas/plano-ejemplo.js»).
   Cualquier usuario puede descargarla para practicar. Es un DXF R12 (lo abre toda versión de AutoCAD), en metros:
   12 × 9 m con sala-comedor, cocina, lavandería, pasadizo, dos dormitorios y baño; muros de 0.15 m, puertas, ventanas,
   muebles y nombres, cada cosa en su capa. */
const fs = require("fs");
const path = require("path");

const L = [];
const g = (...p) => {
  for (let i = 0; i < p.length; i += 2)
    L.push(String(p[i]), typeof p[i + 1] === "number" ? num(p[i], p[i + 1]) : p[i + 1]);
};
// Los códigos enteros (62, 70…) van sin decimales; las coordenadas, con cuatro
const num = (c, v) => (c >= 60 && c < 100 ? String(v) : v.toFixed(4));
const linea = (capa, x1, y1, x2, y2) => g(0, "LINE", 8, capa, 10, x1, 20, y1, 30, 0, 11, x2, 21, y2, 31, 0);
const arco = (capa, x, y, r, a, b) => g(0, "ARC", 8, capa, 10, x, 20, y, 30, 0, 40, r, 50, a, 51, b);
const circ = (capa, x, y, r) => g(0, "CIRCLE", 8, capa, 10, x, 20, y, 30, 0, 40, r);
const texto = (capa, x, y, h, t) =>
  g(
    0,
    "TEXT",
    8,
    capa,
    10,
    x,
    20,
    y,
    30,
    0,
    40,
    h,
    1,
    t.replace(/[^\x20-\x7e]/g, c => "\\U+" + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")),
    72,
    1,
    11,
    x,
    21,
    y,
    31,
    0
  );
const rect = (capa, x1, y1, x2, y2) => {
  linea(capa, x1, y1, x2, y1);
  linea(capa, x2, y1, x2, y2);
  linea(capa, x2, y2, x1, y2);
  linea(capa, x1, y2, x1, y1);
};

const E = 0.075, // medio espesor del muro
  W = 12,
  H = 9;
/* Muros: [horizontal?, posición del eje, desde, hasta, vanos: [desde, hasta, tipo]]
   Vanos: «v» ventana, «p…» puerta (bisagra en i/f, abre a +/-), «» libre */
const MUROS = [
  [
    1,
    0,
    0,
    W,
    [
      [1.2, 3.6, "v"],
      [5, 5.9, "pi+"],
      [8.2, 10.4, "v"]
    ]
  ],
  [
    1,
    H,
    0,
    W,
    [
      [1.1, 2.7, "v"],
      [4.6, 5.7, "v"],
      [7.2, 9, "v"],
      [10.5, 11.1, "v"]
    ]
  ],
  [
    0,
    0,
    0,
    H,
    [
      [1.6, 3.6, "v"],
      [6.6, 7.8, "v"]
    ]
  ],
  [0, W, 0, H, [[1.2, 2.8, "v"]]],
  [1, 5.5, 0, 6.5, [[2.7, 3.5, "pi-"]]],
  [0, 3.8, 5.5, H, [[6.9, 7.6, "pi+"]]],
  [0, 6.5, 0, H, [[4.2, 5, ""]]],
  [1, 4, 6.5, W, [[7, 7.8, "pi-"]]],
  [
    1,
    5.1,
    6.5,
    W,
    [
      [7, 7.8, "pi+"],
      [10.1, 10.8, "pi+"]
    ]
  ],
  [0, 9.6, 5.1, H, []]
];
// Encabezado y capas
const CAPAS = [
  ["MUROS", 7],
  ["PUERTAS", 30],
  ["VENTANAS", 4],
  ["MUEBLES", 8],
  ["SANITARIOS", 5],
  ["TEXTOS", 7],
  ["COTAS", 3]
];
g(0, "SECTION", 2, "HEADER", 9, "$ACADVER", 1, "AC1009", 9, "$INSUNITS", 70, 6);
g(9, "$EXTMIN", 10, -1.2, 20, -1.2, 30, 0, 9, "$EXTMAX", 10, 13.2, 20, 10.2, 30, 0, 0, "ENDSEC");
g(0, "SECTION", 2, "TABLES", 0, "TABLE", 2, "LTYPE", 70, 1);
g(0, "LTYPE", 2, "CONTINUOUS", 70, 0, 3, "Solid line", 72, 65, 73, 0, 40, 0, 0, "ENDTAB");
g(0, "TABLE", 2, "LAYER", 70, CAPAS.length);
CAPAS.forEach(([n, c]) => g(0, "LAYER", 2, n, 70, 0, 62, c, 6, "CONTINUOUS"));
g(0, "ENDTAB", 0, "ENDSEC", 0, "SECTION", 2, "ENTITIES");

// Muros: la unión de sus rectángulos (sin los vanos), para que las esquinas salgan limpias
const R = [];
MUROS.forEach(([h, p, a, b, V]) => {
  let d = a - E;
  [...V].concat([[b + E, 0]]).forEach(([x, y]) => {
    R.push(h ? [d, p - E, x, p + E] : [p - E, d, p + E, x]);
    d = y;
  });
});
const uni = k => [...new Set(R.flatMap(r => [r[k], r[k + 2]]).map(v => +v.toFixed(4)))].sort((a, b) => a - b),
  xs = uni(0),
  ys = uni(1),
  lleno = (i, j) => {
    const x = (xs[i] + xs[i + 1]) / 2,
      y = (ys[j] + ys[j + 1]) / 2;
    return R.some(r => x > r[0] && x < r[2] && y > r[1] && y < r[3]);
  };
// Bordes entre una celda llena y una vacía; los tramos seguidos se juntan en una sola línea
const bordes = (n, m, cambia, dibuja) => {
  for (let j = 0; j <= m; j++) {
    let ini = -1;
    for (let i = 0; i <= n; i++) {
      const b = i < n && cambia(i, j);
      if (b && ini < 0) ini = i;
      if (!b && ini >= 0) {
        dibuja(ini, i, j);
        ini = -1;
      }
    }
  }
};
const nx = xs.length - 1,
  ny = ys.length - 1;
bordes(
  nx,
  ny,
  (i, j) => lleno(i, j) !== lleno(i, j - 1),
  (a, b, j) => linea("MUROS", xs[a], ys[j], xs[b], ys[j])
);
bordes(
  ny,
  nx,
  (j, i) => lleno(i, j) !== lleno(i - 1, j),
  (a, b, i) => linea("MUROS", xs[i], ys[a], xs[i], ys[b])
);

// Puertas (hoja y giro) y ventanas (tres líneas)
MUROS.forEach(([h, p, , , V]) =>
  V.forEach(([a, b, t]) => {
    const P = (u, v) => (h ? [u, v] : [v, u]),
      l = (c, u1, v1, u2, v2) => linea(c, ...P(u1, v1), ...P(u2, v2));
    if (t === "v") [-E, 0, E].forEach(d => l("VENTANAS", a, p + d, b, p + d));
    else if (t) {
      const w = b - a,
        s = t[2] === "+" ? 1 : -1;
      l("PUERTAS", a, p, a, p + s * w);
      const [cx, cy] = P(a, p);
      if (h) arco("PUERTAS", cx, cy, w, s > 0 ? 0 : 270, s > 0 ? 90 : 360);
      else arco("PUERTAS", cx, cy, w, s > 0 ? 0 : 90, s > 0 ? 90 : 180);
    }
  })
);
// Muebles y aparatos
const m = (...a) => rect("MUEBLES", ...a);
m(0.4, 3.9, 2.6, 4.7); // sofá
m(0.9, 2.5, 2.1, 3.2); // mesa de centro
m(3.6, 1.6, 5.2, 2.7); // comedor
[
  [3.8, 1.1],
  [4.6, 1.1],
  [3.8, 2.8],
  [4.6, 2.8]
].forEach(([x, y]) => m(x, y, x + 0.4, y + 0.4));
m(0.1, 8.3, 3.7, 8.9); // mesada de cocina
m(0.1, 5.7, 0.8, 6.4); // refrigeradora
[
  [2.9, 8.45],
  [3.3, 8.45],
  [2.9, 8.75],
  [3.3, 8.75]
].forEach(([x, y]) => circ("MUEBLES", x, y, 0.1));
rect("SANITARIOS", 1.4, 8.4, 2.1, 8.8); // lavadero de cocina
m(5.5, 8.1, 6.3, 8.8); // lavadora
m(9.4, 0.9, 11.8, 2.5); // cama 1
m(9.4, 2.6, 9.9, 3.1);
m(6.7, 0.2, 7.3, 2.6); // ropero 1
m(6.7, 6.9, 8.6, 8.4); // cama 2
m(9, 5.3, 9.45, 7.2); // ropero 2
rect("SANITARIOS", 9.7, 7.9, 11.9, 8.9);
texto("SANITARIOS", 10.3, 8.3, 0.14, "DUCHA");
circ("SANITARIOS", 11.6, 7.2, 0.22);
rect("SANITARIOS", 11.5, 5.7, 11.9, 6.3);
// Nombres y cotas
[
  [3.2, 3.45, "SALA - COMEDOR"],
  [1.9, 7.2, "COCINA"],
  [5.15, 6.6, "LAVANDERÍA"],
  [9.6, 4.45, "PASADIZO"],
  [9.9, 3.4, "DORMITORIO 1"],
  [7.75, 6.5, "DORMITORIO 2"],
  [10.6, 6.6, "BAÑO"]
].forEach(([x, y, t]) => texto("TEXTOS", x, y, 0.22, t));
linea("COTAS", 0, -0.9, W, -0.9);
linea("COTAS", -0.9, 0, -0.9, H);
texto("COTAS", W / 2, -0.8, 0.22, "12.00");
texto("COTAS", -1.2, H / 2, 0.22, "9.00");
g(0, "ENDSEC", 0, "EOF", 0, "");
L.splice(-2);
const dest = path.join(__dirname, "..", "manual", "plano-ejemplo.dxf");
fs.writeFileSync(dest, L.join("\r\n") + "\r\n");
console.log(`✔ ${path.relative(process.cwd(), dest)} (${L.length / 2} pares)`);
