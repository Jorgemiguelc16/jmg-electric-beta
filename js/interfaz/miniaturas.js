/* MINIATURAS DEL PLANO (vista previa del Inicio, pestaña «Plano»)
   Un proyecto con diseño eléctrico guarda una imagen (JPEG) de su plano con el diseño; se toma al guardar mientras el
   editor tiene el plano cargado. Se guarda aparte, en la base del navegador («<LKEY>#m/<id>»), para no agrandar el
   proyecto ni su archivo .json, y se borra con el proyecto. El unifilar de la vista previa no es una imagen: se
   dibuja con los datos del cálculo (js/interfaz/centro-vista.js). */
const MINI_PRE = LKEY + "#m/",
  MINI_W = 464,
  MINI_H = 240,
  // En memoria: id → { k: "d", img: data URL }
  MINIS = new Map();
let MINI_T = null;
// Se pide después de guardar el proyecto; se toma unos segundos después del último cambio
function miniProgramar() {
  if (typeof indexedDB === "undefined") return;
  clearTimeout(MINI_T);
  MINI_T = setTimeout(() => miniHacer().catch(() => {}), 2500);
}
// El plano con el diseño del proyecto abierto (solo con el editor cargado)
function miniFuente() {
  try {
    const d = typeof dsD === "function" && PL_MOD && dsD();
    if (d && (d.els || []).length && typeof laSvg === "function") {
      const r = laSvg();
      if (r && r.dib) {
        // La zona dibujada viene en mm; el SVG usa sus propias unidades (viewBox)
        const k = (+(r.svg.match(/viewBox="0 0 ([\d.]+)/) || [])[1] || r.W) / r.W,
          [x0, y0, x1, y1] = r.dib.map(v => v * k);
        return { k: "d", svg: r.svg, vb: [x0, y0, x1 - x0, y1 - y0], g: 2.4 };
      }
    }
  } catch (e) {}
  return null;
}
async function miniHacer() {
  const id = PID;
  if (!id || esEjemplo()) return;
  const f = miniFuente();
  if (!f) return;
  const img = await miniImagen(f);
  if (!img || id !== PID) return;
  const m = { k: "d", img };
  MINIS.set(id, m);
  await alPut(MINI_PRE + id, m);
}
// SVG → JPEG con fondo blanco, el dibujo centrado y los trazos más gruesos (g veces) para que se lean en pequeño
function miniImagen(f) {
  let s = f.svg.replace(/<svg([^>]*?)\swidth="[^"]*"/, "<svg$1").replace(/<svg([^>]*?)\sheight="[^"]*"/, "<svg$1");
  s = s.replace(/viewBox="[^"]*"/, `viewBox="${f.vb.map(v => Math.round(v * 100) / 100).join(" ")}"`);
  if (f.g) s = s.replace(/stroke-width="([\d.]+)"/g, (x, sw) => `stroke-width="${Math.round(sw * f.g * 100) / 100}"`);
  s = s.replace("<svg", `<svg width="${MINI_W * 2}" height="${MINI_H * 2}" preserveAspectRatio="xMidYMid meet"`);
  return new Promise(ok => {
    const im = new Image(),
      url = URL.createObjectURL(new Blob([s], { type: "image/svg+xml" }));
    im.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = MINI_W;
        c.height = MINI_H;
        const g = c.getContext("2d");
        g.fillStyle = "#fff";
        g.fillRect(0, 0, MINI_W, MINI_H);
        g.imageSmoothingQuality = "high";
        g.drawImage(im, 0, 0, MINI_W, MINI_H);
        ok(c.toDataURL("image/jpeg", 0.85));
      } catch (e) {
        ok(null);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    im.onerror = () => {
      URL.revokeObjectURL(url);
      ok(null);
    };
    im.src = url;
  });
}
// Lee de la base los planos de los proyectos de la lista; si el de la vista previa tiene, la vuelve a mostrar
async function miniPintar(ids = []) {
  if (typeof indexedDB === "undefined") return;
  let nuevo = false;
  for (const id of ids) {
    if (MINIS.has(id)) continue;
    const m = await alLeer(MINI_PRE + id).catch(() => null);
    // Solo las del plano (las del unifilar de versiones de prueba anteriores no se usan)
    if (m && m.k === "d" && m.img) {
      MINIS.set(id, m);
      nuevo = nuevo || $("cVista").dataset.id === id;
    } else if (m) alPut(MINI_PRE + id).catch(() => {});
  }
  if (nuevo) vistaProy($("cVista").dataset.id);
}
// Al eliminar un proyecto, su miniatura también
function miniBorrar(id) {
  MINIS.delete(id);
  if (typeof indexedDB !== "undefined") alPut(MINI_PRE + id).catch(() => {});
}
