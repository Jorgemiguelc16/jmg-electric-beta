/* Mapa del código («npm run mapa»), solo para desarrollo.
   Lee el código tal como está (no guarda nada) y dice dónde está cada cosa de la pantalla:
   - «npm run mapa»: un renglón por archivo de js/ (en el orden de carga) con qué hace, cuántas funciones tiene y
     cuántas pruebas de la interfaz lo usan.
   - «npm run mapa -- potencias»: lo que tenga ese texto (sin importar tildes ni mayúsculas) en los textos de la
     pantalla (index.html y los textos del código), funciones, archivos, estilos y pruebas, con archivo:línea.
   - «npm run mapa -- js/editor/calculo/potencias.js»: el resumen de ese archivo (funciones, elementos de la
     pantalla que usa y pruebas que lo tocan).
   herramientas/probar.mjs usa pruebasDe() para elegir las pruebas de la interfaz de lo que cambió. */
const fs = require("fs");
const path = require("path");

const raiz = path.join(__dirname, "..");
const leer = f => fs.readFileSync(path.join(raiz, f), "utf8").replace(/\r\n/g, "\n");
const norm = t => String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/* ---------- Lectura del código ---------- */
function cargar() {
  const html = leer("index.html");
  const js = [...html.matchAll(/<script src="(js\/[^"?]+)/g)].map(m => m[1]);
  const css = [...html.matchAll(/<link rel="stylesheet" href="(css\/[^"?]+)/g)].map(m => m[1]);
  const archivos = js.map(f => {
    const t = leer(f),
      L = t.split("\n"),
      defs = [],
      ids = new Set();
    // Qué hace: el primer comentario del archivo, hasta el primer punto
    const c = t.match(/^\/\*([\s\S]*?)\*\//);
    const desc = c
      ? c[1]
          .replace(/\s+/g, " ")
          .trim()
          .replace(/^(.{40,150}?\.)\s.*$/, "$1")
          .slice(0, 160)
      : "";
    // Definiciones globales: funciones y constantes del nivel superior (y las de una misma declaración)
    let cadena = false;
    L.forEach((l, i) => {
      let m = l.match(/^(?:async\s+)?function\s*\*?\s*([\w$]+)/) || l.match(/^(?:const|let|var)\s+([\w$]+)/);
      if (m) {
        defs.push([m[1], i + 1]);
        cadena = /^(const|let|var)\s/.test(l) && !/;\s*$/.test(l);
        return;
      }
      if (/^\S/.test(l)) cadena = false;
      else if (cadena && (m = l.match(/^ {2}([\w$]+) = /))) defs.push([m[1], i + 1]);
    });
    for (const m of t.matchAll(/\$\(\s*["'`]([\w-]+)["'`]\s*\)|getElementById\(\s*["'`]([\w-]+)/g))
      ids.add(m[1] || m[2]);
    for (const m of t.matchAll(/["'`(\s,]#([A-Za-z][\w-]*)/g)) ids.add(m[1]);
    return { f, L, desc, defs, ids };
  });
  // Pruebas de la interfaz: nombre, archivo, línea y palabras que usa
  const dirP = "herramientas/pruebas-ui";
  const pruebas = [];
  for (const a of fs
    .readdirSync(path.join(raiz, dirP))
    .filter(x => x.endsWith(".mjs"))
    .sort()) {
    const t = leer(dirP + "/" + a),
      partes = t.split(/\n(?= {2}prueba\()/);
    let linea = 1;
    for (const p of partes) {
      const m = p.match(/^ {2}prueba\(\s*"([^"]+)"/);
      if (m)
        pruebas.push({
          nombre: m[1],
          archivo: dirP + "/" + a,
          linea,
          palabras: new Set(p.match(/[A-Za-z_$][\w$-]*/g))
        });
      linea += p.split("\n").length;
    }
  }
  const estilos = css.map(f => ({ f, L: leer(f).split("\n") }));
  return { html, htmlL: html.split("\n"), archivos, pruebas, estilos };
}

// Palabras demasiado comunes para unir un archivo con una prueba
const COMUNES = new Set(["$", "fmt", "esc", "PROY", "LAST", "HLP", "KEYS", "radio", "calcular"]);

/* Pruebas de la interfaz que tocan estos archivos: las que usan sus funciones o los elementos de la pantalla que
   el archivo maneja. Devuelve { prueba → [archivos] } */
function pruebasDe(rutas, M = cargar()) {
  const res = new Map();
  for (const r of rutas) {
    const a = M.archivos.find(x => x.f === r.replace(/\\/g, "/"));
    if (!a) continue;
    const nombres = a.defs.map(d => d[0]).filter(n => !COMUNES.has(n) && n.length > 2);
    for (const p of M.pruebas)
      if (nombres.some(n => p.palabras.has(n)) || [...a.ids].some(i => p.palabras.has(i))) {
        if (!res.has(p)) res.set(p, []);
        res.get(p).push(a.f);
      }
  }
  return res;
}

/* ---------- Consultas ---------- */
const MAX = 14;
function seccion(titulo, filas, max = MAX) {
  if (!filas.length) return;
  console.log(`\n${titulo} (${filas.length})`);
  filas.slice(0, max).forEach(x => console.log("  " + x));
  if (filas.length > max) console.log(`  … y ${filas.length - max} más (busque algo más preciso)`);
}
const corto = (t, n = 90) => {
  t = t.trim().replace(/\s+/g, " ");
  return t.length > n ? t.slice(0, n - 1) + "…" : t;
};

function resumen(M) {
  console.log("Mapa del código · js/ en el orden de carga · funciones · pruebas de la interfaz que lo usan\n");
  for (const a of M.archivos) {
    const n = pruebasDe([a.f], M).size;
    console.log(
      `${a.f.slice(3).padEnd(42)} ${String(a.defs.length).padStart(3)} f ${String(n).padStart(3)} p  ${corto(a.desc, 80)}`
    );
  }
  console.log(
    `\n${M.archivos.length} archivos, ${M.pruebas.length} pruebas de la interfaz. «npm run mapa -- texto» para buscar.`
  );
}

function archivo(M, r) {
  const a = M.archivos.find(x => x.f === r.replace(/\\/g, "/"));
  if (!a) return console.log("No está en index.html: " + r);
  console.log(`${a.f}: ${a.desc}\n${a.L.length} líneas`);
  seccion("Funciones y constantes", [a.defs.map(([n, l]) => `${n}:${l}`).join("  ")]);
  seccion("Elementos de la pantalla que usa (id)", [[...a.ids].sort().join(" ")]);
  seccion(
    "Pruebas de la interfaz que lo tocan",
    [...pruebasDe([a.f], M).keys()].map(p => `${p.archivo}:${p.linea}  ${p.nombre}`),
    999
  );
}

function buscar(M, q) {
  const n = norm(q),
    tiene = t => norm(t).includes(n);
  console.log(`Mapa: «${q}»`);
  // Pantalla: index.html, sin las etiquetas; cada renglón con el id más cercano hacia arriba
  const pant = [],
    idsPant = new Set();
  M.htmlL.forEach((l, i) => {
    const vis = l.replace(/<[^>]*>?/g, " ").replace(/^[^<]*>/, " "),
      tit = (l.match(/(?:title|aria-label|placeholder)="([^"]*)"/) || [])[1] || "";
    if (!tiene(vis) && !tiene(tit) && !(l.includes('id="') && tiene((l.match(/id="([^"]+)"/) || [])[1]))) return;
    let id = "";
    for (let k = i; k >= Math.max(0, i - 12) && !id; k--) id = (M.htmlL[k].match(/ id="([^"]+)"/) || [])[1] || "";
    if (id) idsPant.add(id);
    pant.push(`index.html:${i + 1}${id ? "  #" + id : ""}  ${corto(tiene(vis) ? vis : "title: " + tit, 80)}`);
  });
  seccion("Pantalla (index.html)", pant);
  // Textos dentro del código (ventanas armadas desde js) y quién usa los elementos encontrados
  const txt = [],
    usa = [];
  for (const a of M.archivos)
    a.L.forEach((l, i) => {
      if (/["'`]/.test(l) && tiene((l.match(/(["'`])(?:(?!\1).)*\1/g) || []).join(" ")))
        txt.push(`${a.f}:${i + 1}  ${corto(l, 90)}`);
      else if ([...idsPant].some(id => l.includes(`"${id}"`) || l.includes(`#${id}`)))
        usa.push(`${a.f}:${i + 1}  ${corto(l, 90)}`);
    });
  seccion("Textos en el código", txt);
  seccion("Código que usa esos elementos", usa);
  seccion(
    "Funciones y constantes",
    M.archivos.flatMap(a => a.defs.filter(([d]) => tiene(d)).map(([d, l]) => `${d}  ${a.f}:${l}`))
  );
  seccion(
    "Archivos",
    M.archivos.filter(a => tiene(a.f) || tiene(a.desc)).map(a => `${a.f}  ${corto(a.desc, 80)}`)
  );
  const est = [];
  for (const e of M.estilos)
    e.L.forEach((l, i) => {
      if (/^[^\s/*].*\{/.test(l) && (tiene(l) || [...idsPant].some(id => l.includes("#" + id))))
        est.push(`${e.f}:${i + 1}  ${corto(l, 80)}`);
    });
  seccion("Estilos", est);
  const ar = M.archivos.filter(a => a.defs.some(([d]) => tiene(d))).map(a => a.f);
  const pr = new Set([...M.pruebas.filter(p => tiene(p.nombre)), ...pruebasDe(ar, M).keys()]);
  seccion(
    "Pruebas de la interfaz",
    [...pr].map(p => `${p.archivo}:${p.linea}  ${p.nombre}`)
  );
}

if (require.main === module) {
  const q = process.argv.slice(2).join(" ").trim(),
    M = cargar();
  if (!q) resumen(M);
  else if (/^js\/.+\.js$/.test(q.replace(/\\/g, "/"))) archivo(M, q);
  else buscar(M, q);
}
module.exports = { cargar, pruebasDe, norm };
