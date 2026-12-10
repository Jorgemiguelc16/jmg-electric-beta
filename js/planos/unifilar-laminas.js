/* DIAGRAMA UNIFILAR · LÁMINAS (continuación de js/planos/unifilar.js, se carga justo después)
   Reparte el unifilar en láminas IE-01, IE-01A… y arma su tarjeta en la vista Planos. Se separó de unifilar.js sin
   cambiar el código. */
/* Láminas del unifilar: la primera (IE-01) lleva la acometida, el medidor o el banco de medidores, el alimentador
   general y, en una vivienda, el tablero general; los demás tableros entran mientras el texto más pequeño del dibujo
   (7 px) siga midiendo al menos 1.8 mm impreso en la lámina elegida (la menor altura de la norma ISO 3098 de
   rotulado técnico, adoptada como criterio); los que no caben pasan a IE-01A, IE-01B… */
const TXT_MIN_MM = 1.8;
const laminaPlano = () => {
  try {
    const l = JSON.parse(localStorage.getItem("jmg-electric-dxf") || "{}").lamina;
    if (LAMINAS[l]) return l;
  } catch (e) {}
  return "A3";
};
function unifilarHojas(r, lam = laminaPlano()) {
  const [lw, lh] = LAMINAS[lam] || LAMINAS.A3,
    cabe = u => Math.min((lw - 20) / u.W, (lh - 20) / u.H) * 7 * 0.72 >= TXT_MIN_MM - 1e-9,
    hojas = [];
  let act = r.mode === "uni" ? [r.tabs[0]] : [],
    cab = true;
  (r.mode === "uni" ? r.tabs.slice(1) : r.tabs).forEach(tb => {
    const prueba = [...act, tb];
    if (cabe(unifilar(r, { tabs: prueba, cab })) || (!act.length && !cab)) act = prueba;
    else {
      hojas.push({ tabs: act, cab });
      act = [tb];
      cab = false;
    }
  });
  hojas.push({ tabs: act, cab });
  const n = hojas.length,
    nom = i => (i ? "IE-01" + "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[i - 1] : "IE-01");
  return hojas
    .map((h, i) => ({
      ...unifilar(r, {
        tabs: h.tabs,
        cab: h.cab,
        hoja: nom(i),
        parte: n > 1 ? `${i + 1}/${n}` : "",
        sigue: i < n - 1 ? nom(i + 1) : ""
      }),
      hoja: nom(i),
      lam
    }))
    .map(h => ({ ...h, mm: Math.min((lw - 20) / h.W, (lh - 20) / h.H) * 7 * 0.72 }));
}
function cardUnifilar(r, nro) {
  const hs = unifilarHojas(r),
    chicas = hs.filter(h => h.mm < TXT_MIN_MM - 1e-9),
    u = { svg: hs.map(h => h.svg).join('</div><div class="unif">') };
  return `<section class="card"><h2><span><span class="num">${nro}</span>Diagrama unifilar</span></h2>
  <div class="unif">${u.svg}</div><div class="body"><p class="hint">Generado automáticamente a partir del cálculo: protecciones, conductores, diferenciales, puesta a tierra y cuadro de cargas exigido por la EM.010 (Art. 8). Se incluye también en la memoria de Excel.${hs.length > 1 ? ` Dividido en ${hs.length} láminas (${hs.map(h => h.hoja).join(", ")})${chicas.length ? "." : " "}${chicas.length ? "" : `para que, impreso en ${hs[0].lam}, ningún texto quede menor de 1.8 mm; la lámina se elige en Planos.`}` : ""}${chicas.length ? ` <strong>Impreso en ${hs[0].lam}, el texto quedaría menor de 1.8 mm (${chicas.map(h => `${h.hoja}: ${fmt(h.mm, 1)} mm`).join(", ")}): elija una lámina más grande en Planos.</strong>` : ""}</p></div></section>`;
}

// Casilla de la cinta (Planos › Unifilar vertical): cambia el dibujo en pantalla y en las descargas
{
  const ck = typeof document !== "undefined" && document.getElementById("optUnifV");
  if (ck && ck.addEventListener) {
    ck.checked = UNIF_VERTICAL;
    ck.addEventListener("change", () => {
      UNIF_VERTICAL = ck.checked;
      try {
        localStorage.setItem("jmg-electric-unif-vertical", UNIF_VERTICAL ? "1" : "0");
      } catch (e) {}
      if (LAST) render(LAST);
    });
  }
}

// Lámina del plano (Planos › Lámina): divide el unifilar en pantalla y en las descargas; es la misma de la ventana DXF
{
  const sl = typeof document !== "undefined" && document.getElementById("optLamina");
  if (sl && sl.addEventListener) {
    sl.value = laminaPlano();
    sl.addEventListener("change", () => {
      try {
        const o = JSON.parse(localStorage.getItem("jmg-electric-dxf") || "{}");
        o.lamina = sl.value;
        localStorage.setItem("jmg-electric-dxf", JSON.stringify(o));
      } catch (e) {}
      if (LAST) render(LAST);
    });
  }
}
