/* EDITOR DE DISEÑO · ALIMENTADORES EN CAJAS DE PASO Y MONTANTES
   Qué alimentadores pasan por cada caja o montante, su número, su uso y su rótulo. */
/* ---------- Alimentadores que pasan por las cajas de paso y los montantes ----------
   Con el recorrido de cada alimentador (planoCalc: ids de rutas y desdeMed), qué alimentadores pasan por cada caja
   de paso o montante, sus conductores del cálculo, el número de cada caja (CP-1, CP-2…) y el rótulo automático
   («Sube por muro para TD-02, TD-03 y TD-04»). El número, el rótulo y el conductor de protección de cada
   alimentador en el tramo compartido son criterio del proyectista. */
// Alimentador del cálculo (LAST.alims) que llega a un tablero del plano
function dcAliDe(tbF) {
  if (!LAST || !LAST.alims) return null;
  const nom = tbF.nom || "TG";
  return (
    LAST.alims.find(x =>
      tbF.dep != null && LAST.mode === "multi"
        ? x.pKey === "tipo" && LAST.T[x.ti] && LAST.T[x.ti]._i === tbF.dep
        : nom === "TG"
          ? x === LAST.alims[0]
          : x.desc.endsWith("→ " + nom) || x.desc.includes("→ " + nom + " ") || (nom === "TSG" && x.pKey === "servP")
    ) || null
  );
}
// Conductores de un alimentador: «2-1×10 + 1×10 T mm²»
const dcTxtAli = a => `${a.s.n}-1×${a.S} + 1×${a.St} T mm²`;
/* Alimentadores del plano: cada tablero con el recorrido de su alimentador (ids de tuberías y artefactos), el
   medidor del banco del que sale (M-1, M-2…) y sus conductores del cálculo (si se calculó con el diseño). El
   recorrido es desde su medidor del banco si lo tiene; si no, desde el TG. */
function dcAlimentadores(R) {
  if (R === undefined) R = dcDatos().R;
  if (!R) return [];
  const D = dsD(),
    meds = D.els.filter(e => e.k === "bmed").flatMap(b => dsMedidoresBanco(b)),
    conPlano = !!(LAST && LAST.plano);
  return D.els
    .filter(e => e.k === "tab")
    .map(tb => {
      const nom = tb.nom || "TG",
        ms = meds.filter(m => m.tab && m.tab === nom),
        desdeBanco = ms.length > 0 || (MODE === "multi" && tb.dep != null),
        r =
          nom === "TG"
            ? R.rutas.TG
            : desdeBanco
              ? R.desdeMed[tb.id] || R.rutas[nom]
              : R.rutas[nom] || R.desdeMed[tb.id];
      if (!r || !r.ids) return null;
      return {
        tb,
        nom,
        med: ms.length === 1 ? ms[0].n : "",
        ids: new Set(r.ids),
        a: conPlano ? dcAliDe(tb) : null
      };
    })
    .filter(Boolean);
}
// Conductores de uno o varios alimentadores en una tubería, y su diámetro (40 % de ocupación, como los circuitos)
function dcEscribirAli(t, A, noms) {
  if (A.length === 1) {
    const a = A[0],
      fa = a.s.tri ? 3 : 2;
    t.cond = { f: fa, n: Math.max(0, a.s.n - fa), t: true };
    delete t.condA;
    if (a.tubo && DS_DIAS.includes(a.tubo.mm)) t.dia = a.tubo.mm;
    t.sec = `${dcTxtAli(a)} (alimentador${noms ? " " + noms[0] : ""})`;
    return;
  }
  let F = 0,
    N = 0,
    area = 0;
  const grupos = new Map();
  A.forEach(a => {
    const fa = a.s.tri ? 3 : 2;
    F += fa;
    N += Math.max(0, a.s.n - fa);
    area += a.s.n * (OD[a.S] || 0) ** 2 + (OD[a.St] || 0) ** 2;
    const k = `${a.s.n}-1×${a.S} + 1×${a.St} T`;
    grupos.set(k, (grupos.get(k) || 0) + 1);
  });
  area = (area * Math.PI) / 4;
  const tb = TUBOS.find(([, , di]) => area <= (0.4 * Math.PI * di * di) / 4);
  t.cond = { f: Math.min(12, F), n: Math.min(6, N), t: true };
  delete t.condA;
  if (tb && DS_DIAS.includes(tb[0])) t.dia = tb[0];
  const sec = [...grupos].map(([k, c]) => (c > 1 ? `${c}×(${k})` : k)).join(" + ") + " mm²",
    a = ` (alimentadores ${noms.join(", ")})`;
  t.sec = (sec + (sec.length + a.length <= 160 ? a : "")).slice(0, 160);
}
// Alimentadores que pasan por un elemento (caja de paso o canalización vertical)
const dcAliPor = (el, AL) => AL.filter(x => x.ids.has(el.id));
// «TD-02, TD-03 y TD-04»
const dcLista = l => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " y " + l[l.length - 1]);
/* Texto del rótulo de una caja o un montante: hacia dónde va cada alimentador que pasa. Con montante: sube a los
   tableros de los pisos de arriba, baja a los de abajo y llega a los de su piso; sin él, pasa. */
function dcRotuloTexto(el, AL) {
  const pas = dcAliPor(el, AL);
  if (!pas.length) return "";
  const D = dsD(),
    por = new Map(D.els.map(e => [e.id, e])),
    cad = plMontanteTodo(el, por),
    nom = l => dcLista(l.map(x => x.nom)),
    piso = e => {
      const i = dpPlantaEl(e);
      return i >= 0 ? dpPisoDe(i) : null;
    },
    p0 = piso(el),
    G = { sube: [], baja: [], llega: [], pasa: [] };
  pas.forEach(x => {
    const p = piso(x.tb);
    if (!cad.some(id => x.ids.has(id)) || p0 === null || p === null) G.pasa.push(x);
    else G[p > p0 ? "sube" : p < p0 ? "baja" : "llega"].push(x);
  });
  return [
    G.sube.length && `Sube por muro para ${nom(G.sube)}`,
    G.baja.length && `Baja por muro para ${nom(G.baja)}`,
    G.llega.length && `Llega para ${nom(G.llega)}`,
    G.pasa.length && `${G.pasa.length > 1 ? "Pasan los alimentadores" : "Pasa el alimentador"} de ${nom(G.pasa)}`
  ]
    .filter(Boolean)
    .join(" · ");
}
// Rótulos automáticos (aut: el elemento que rotulan): su texto sigue a los alimentadores que pasan
function dcRotulosAuto() {
  const D = dsD(),
    R = D.els.filter(e => e.aut && (e.t === "txt" || e.t === "dir"));
  if (!R.length) return;
  let AL;
  try {
    AL = dcAlimentadores();
  } catch (e) {
    return;
  }
  const por = new Map(D.els.map(e => [e.id, e]));
  R.forEach(t => {
    const el = por.get(t.aut);
    // Sin la caja o el montante que rotulaba: queda como texto propio
    if (!el) return delete t.aut;
    const s = dcRotuloTexto(el, AL);
    if (s) t.s = s.slice(0, t.t === "dir" ? 120 : 200);
  });
}
// Rótulo de la caja o el montante elegido: una directriz desde él (o se elige la que ya tiene)
function dcPonerRotulo() {
  const el = dsSel()[0];
  if (!el) return;
  const D = dsD(),
    ya = D.els.find(e => e.aut === el.id);
  if (ya) {
    DS_SEL.clear();
    DS_SEL.add(ya.id);
    edProps();
    plMostrar();
    return toast("Esta caja ya tiene su rótulo: quedó elegido");
  }
  const s = dcRotuloTexto(el, dcAlimentadores());
  if (!s)
    return toast(
      "Por aquí no pasa ningún alimentador: únalo con tuberías del banco de medidores (o del TG) hasta los tableros"
    );
  const capa = dsCapaPara("dir"),
    d = 1.2 / EPL.f;
  dsCapa(capa);
  const r = dsAgregar({
    t: "dir",
    pts: [el.x, el.y, el.x + d, el.y + d],
    s: s.slice(0, 120),
    ht: dsMm(2.5),
    capa,
    aut: el.id
  });
  DS_SEL.clear();
  DS_SEL.add(r.id);
  edCambio();
  edProps();
  toast("Rótulo puesto: se actualiza solo con los tableros a los que va. Si cambia su texto, deja de actualizarse");
}
// Cajas de paso numeradas (CP-1, CP-2…): la nueva o la copiada toma el número siguiente (criterio del proyectista)
function dsNombrarCajas() {
  const cj = dsD().els.filter(e => e.t === "sim" && DS_CAJAS.has(e.k));
  if (!cj.length) return;
  const num = n => +(/^CP-(\d+)$/.exec(n || "") || [])[1] || 0,
    ya = new Set();
  let max = Math.max(0, ...cj.map(e => num(e.nom)));
  cj.forEach(e => {
    if (!e.nom || ya.has(e.nom)) e.nom = "CP-" + ++max;
    ya.add(e.nom);
  });
}
/* Uso de una caja o canalización: alimentador o circuito. Elegido por el proyectista (el.ali, o su circuito) o, si no,
   el que se ve: alimentador si pasa uno o es parte de un montante sin circuito; circuito en lo demás */
const dsUsoPaso = (el, pas) =>
  el.ali ? "ali" : el.ali === false || el.cir ? "cir" : pas.length || el.mon || el.mon2 ? "ali" : "cir";
// Nombres cortos del elemento del montante en el panel de propiedades (el completo, en la ayuda de cada opción)
const DP_MON_CORTO = {
  subida: "Canalización que sube",
  bajada: "Canalización que baja",
  atrav: "Canalización que atraviesa",
  caja: "Caja general",
  cajaCuad: "Caja cuadrada"
};
// Propiedades de una caja de paso o una canalización: su uso, su número y los alimentadores que pasan (o su circuito)
function dsPropsPaso(el, campo, circ) {
  let AL = [];
  try {
    AL = dcAlimentadores();
  } catch (e) {
    AL = [];
  }
  const pas = dcAliPor(el, AL),
    conRot = dsD().els.some(e => e.aut === el.id),
    uso = dsUsoPaso(el, pas);
  const tipos = dpSimbolosMon(el);
  let h =
    campo(
      "Uso",
      `<select data-dsp="uso"><option value="ali"${uso === "ali" ? " selected" : ""}>Alimentador</option><option value="cir"${uso === "cir" ? " selected" : ""}>Circuito</option></select>`
    ) +
    // Montante: el elemento de este piso (canalización vertical o caja de paso), criterio del proyectista
    (tipos.length
      ? campo(
          "Tipo",
          `<select data-dsp="kmon" title="Elemento del montante en este piso; el montante sigue enlazado igual (criterio del proyectista)">${tipos
            .map(
              k =>
                `<option value="${k}"${k === el.k ? " selected" : ""} title="${esc(DS_CAT[k].n)}">${DP_MON_CORTO[k] || esc(DS_CAT[k].n)}</option>`
            )
            .join("")}</select>`
        )
      : "") +
    (DS_CAJAS.has(el.k)
      ? campo("Número", `<input type="text" data-dsp="nom" value="${esc(el.nom || "")}" maxlength="20">`)
      : "");
  // De un circuito: su circuito, como las salidas (la caja no se cuenta como salida)
  if (uso === "cir")
    return (
      h +
      campo("Circuito", circ(el.cir, el.tab)) +
      `<p class="ds-crit">Caja o paso del circuito: no es una salida (no suma carga); la longitud sigue por ella.</p>`
    );
  h += dsSec(`Alimentadores que pasan${pas.length ? ` (${pas.length})` : ""}`);
  if (!pas.length) return h + dsPasosPaso(el);
  return (
    h +
    `<table class="ds-ali"><tbody>${pas
      .map(
        x =>
          `<tr><td>${x.med ? `${esc(x.med)} → ` : ""}<b>${esc(x.nom)}</b></td><td>${x.a ? esc(dcTxtAli(x.a)) : "—"}</td></tr>`
      )
      .join("")}</tbody></table>` +
    (pas.some(x => !x.a)
      ? `<p class="ds-ali-n">Los conductores salen del cálculo: calcule el proyecto con el diseño (Datos para el cálculo).</p>`
      : "") +
    `<div class="ed-pb"><button type="button" class="btn sec sm" data-dsa="rotulo" title="Directriz con el texto «Sube por muro para…», que se actualiza sola">${
      conRot ? "Ver su rótulo" : "Poner rótulo en el plano"
    }</button></div>`
  );
}
/* Sin alimentadores que pasen: qué tiene y qué le falta a la caja o al montante, paso a paso (llega del banco o del
   TG, sube a otra planta, sale hacia un tablero) */
function dsPasosPaso(el) {
  const D = dsD(),
    por = new Map(D.els.map(e => [e.id, e])),
    cad = [el, ...plMontanteTodo(el, por).map(id => por.get(id))],
    tubs = e => D.els.filter(t => t.t === "tub" && (t.c0 === e.id || t.c1 === e.id)),
    otro = (t, e) => por.get(t.c0 === e.id ? t.c1 : t.c0),
    nomC = e => esc(e.nom || (DS_CAT[e.k] ? DS_CAT[e.k].n.toLowerCase() : "canalización")),
    planta = e => {
      const i = dpPlantaEl(e);
      return i >= 0 ? EPL.plantas[i].n : "fuera de las plantas";
    };
  // Llega: una tubería de la cadena viene del banco, de un medidor o de un tablero
  let llega = null;
  cad.forEach(e =>
    tubs(e).forEach(t => {
      const o = otro(t, e);
      if (!llega && o && (PL_MED.has(o.k) || o.k === "tab")) llega = { e, o };
    })
  );
  const ok = (b, txt) => `<li class="${b ? "si" : "no"}"><span>${b ? "✔" : "✘"}</span> ${txt}</li>`,
    filas = [
      llega
        ? ok(
            true,
            `Llega del ${llega.o.k === "tab" ? esc(llega.o.nom || "tablero") : "banco de medidores"} a ${nomC(llega.e)} (${esc(planta(llega.e))})`
          )
        : ok(false, "No llega ninguna tubería del banco de medidores ni del TG")
    ];
  if (cad.length > 1) filas.push(ok(true, `Montante: ${cad.map(e => `${nomC(e)} (${esc(planta(e))})`).join(" → ")}`));
  else
    filas.push(
      `<li class="op"><span>·</span> Sin montante: si sube a otro piso, clic derecho › Crear montante a otra planta…</li>`
    );
  // Sale hacia el tablero: una tubería de la cadena llega a otro tablero, pero sin ser alimentador
  const aTab = cad.find(e =>
    tubs(e).some(t => {
      const o = otro(t, e);
      return o && o.k === "tab" && (!llega || o !== llega.o);
    })
  );
  const ult = cad[cad.length - 1];
  filas.push(
    aTab
      ? ok(false, `La tubería de ${nomC(aTab)} al tablero no es alimentador: elíjala y márquela como Alimentador`)
      : ok(
          false,
          `Falta la tubería de ${nomC(ult)} (${esc(planta(ult))}) al tablero: dibújela desde el tablero con su opción Alimentador`
        )
  );
  return `<ul class="ds-pasos">${filas.join("")}</ul>`;
}
