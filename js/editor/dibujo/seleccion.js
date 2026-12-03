/* EDITOR DE DISEÑO · SELECCIÓN AVANZADA
   Herramientas para cambiar muchos elementos a la vez (el panel Propiedades aplica lo que se cambie a todos los
   elegidos; Ctrl o Mayús + clic suma a la selección, js/editor/plano/plano-herramientas.js):
   - selección anterior e invertir la selección;
   - seleccionar similares con filtro: del mismo tipo y circuito, todo un circuito, del mismo tipo en la planta, o lo
     que aún no tiene circuito;
   - grupos con nombre: guardar una selección (EPL.dis.grp, se guarda con el proyecto) para volver a elegirla;
   - copiar y pegar propiedades (como el pincel de formato): circuito, potencia, altura, tipo de luminaria y
     encendido de un elemento modelo a los elegidos;
   - buscar y reemplazar (Ctrl+H): filtros por tipo, circuito, potencia y planta, con la cuenta en vivo; elegir lo que
     coincide o cambiarle el circuito, la potencia, la altura, el tipo de luminaria, el encendido o la capa;
   - reordenar los circuitos de un tablero (ventana Tablero, ▲ ▼): renumera C-1, C-2… en todo lo conectado, en sus
     descripciones y tipos, y en las fases fijadas y secciones elegidas del cálculo.
   Los cambios pasan por edCambio(): se guardan y se deshacen como cualquier otro. */

/* ---------- Selección anterior ----------
   edProps() avisa cada cambio de selección: la anterior es la última no vacía distinta de la actual */
let DS_ANT = [],
  DS_ULT = [];
function dsRecordarSel() {
  const cur = [...DS_SEL];
  if (cur.join() === DS_ULT.join()) return;
  if (DS_ULT.length) DS_ANT = DS_ULT;
  DS_ULT = cur;
}
// Elige los elementos dados (los que aún existen) y avisa cuántos
function dsElegir(ids, msg) {
  const D = dsD();
  if (!D) return;
  const ok = new Set(D.els.map(e => e.id));
  DS_SEL.clear();
  PL_ASEL.clear();
  ids.filter(id => ok.has(id)).forEach(id => DS_SEL.add(id));
  PLH.obj = -1;
  edProps();
  plSobreDibujar();
  if (msg) toast(DS_SEL.size ? `${msg}: ${DS_SEL.size} elemento${DS_SEL.size > 1 ? "s" : ""}` : `${msg}: ninguno`);
}
function dsSelAnterior() {
  if (!DS_ANT.length) return toast("Aún no hay una selección anterior");
  dsElegir(DS_ANT, "Selección anterior");
}
// Invertir: todo lo editable del diseño (sin las áreas) que no está elegido
function dsSelInvertir() {
  const D = dsD();
  if (!D) return;
  dsElegir(
    D.els.filter(e => dsEditable(e) && !e.ar && !DS_SEL.has(e.id)).map(e => e.id),
    "Selección invertida"
  );
}

/* ---------- Seleccionar similares con filtro ---------- */
const dsMismoCir = (e, ref) =>
  !!ref.cir && (e.tab || "") === (ref.tab || "") && (e.cir === ref.cir || (e.cx || []).includes(ref.cir));
function dsSelFiltro(f, ref) {
  const D = dsD();
  if (!D) return;
  const pl = ref ? dpPlantaEl(ref) : -1,
    cond = {
      tipoCir: e => dsTipo(e) === dsTipo(ref) && (e.cir || "") === (ref.cir || "") && (e.tab || "") === (ref.tab || ""),
      cir: e => dsMismoCir(e, ref),
      tipoPlanta: e => dsTipo(e) === dsTipo(ref) && dpPlantaEl(e) === pl,
      // Salidas con carga sin circuito y tuberías sin circuito ni alimentador
      sinCir: e => (e.t === "sim" && plArt(e.k)[0] && !e.cir) || (e.t === "tub" && !e.cir && !e.ali)
    }[f];
  if (!cond) return;
  const nom = {
    tipoCir: "Del mismo tipo y circuito",
    cir: `Circuito ${ref && ref.cir}`,
    tipoPlanta: "Del mismo tipo en esta planta",
    sinCir: "Sin circuito"
  }[f];
  dsElegir(
    D.els.filter(e => dsEditable(e) && cond(e)).map(e => e.id),
    nom
  );
}

/* ---------- Grupos con nombre (EPL.dis.grp: [{ n, ids }]) ---------- */
const dsGrupos = () => (dsD() && dsD().grp) || [];
function dsGuardarGrupo() {
  const D = dsD(),
    ids = [...DS_SEL];
  if (!D || !ids.length) return toast("Elija primero lo que quiere guardar como grupo");
  plPedir("Nombre del grupo", `Grupo ${dsGrupos().length + 1}`, v => {
    plPedir(null);
    const n = String(v).replace(/[<>]/g, "").trim().slice(0, 40);
    if (!n) return toast("Escriba un nombre para el grupo");
    D.grp = [{ n, ids }, ...dsGrupos().filter(g => g.n !== n)].slice(0, 30);
    edCambio();
    toast(`Grupo «${n}» guardado (${ids.length} elementos): clic derecho en un lugar vacío para elegirlo`);
  });
}
function dsElegirGrupo(i) {
  const g = dsGrupos()[i];
  if (g) dsElegir(g.ids, `Grupo «${g.n}»`);
}
function dsQuitarGrupo(i) {
  const D = dsD(),
    g = dsGrupos()[i];
  if (!g) return;
  D.grp = dsGrupos().filter((x, j) => j !== i);
  if (!D.grp.length) delete D.grp;
  edCambio();
  toast(`Grupo «${g.n}» quitado (los elementos no cambian)`);
}

/* ---------- Copiar y pegar propiedades ----------
   Del modelo se copia lo que tiene propio: circuito, potencia, altura, tipo de luminaria y encendido. Al pegar, cada
   elegido toma lo que le corresponde (la potencia si usa la misma unidad, la altura si se monta en el muro, el tipo
   de luminaria si es de alumbrado y el encendido si lo admite). */
let DS_PINCEL = null;
function dsCopiarProps(el) {
  if (!el || el.t !== "sim") return;
  const p = {};
  ["cir", "tab", "p", "h", "lt", "enc"].forEach(k => {
    if (el[k] != null && el[k] !== "") p[k] = el[k];
  });
  DS_PINCEL = { n: DS_CAT[el.k] ? DS_CAT[el.k].n : "elemento", k: el.k, p };
  const q = [
    p.cir && "circuito",
    p.p != null && "potencia",
    p.h != null && "altura",
    p.lt && "tipo",
    p.enc && "encendido"
  ]
    .filter(Boolean)
    .join(", ");
  toast(`Propiedades copiadas (${q || "sin datos propios"}): elija otros y clic derecho › Pegar propiedades`);
}
function dsPegarProps() {
  const P = DS_PINCEL,
    sel = dsSel().filter(e => e.t === "sim" && dsEditable(e) && DS_CAT[e.k]);
  if (!P || !sel.length) return;
  const u0 = (DS_CAT[P.k] || {}).u;
  let n = 0;
  sel.forEach(e => {
    const c = DS_CAT[e.k],
      a = JSON.stringify(e);
    if (P.p.cir) {
      e.cir = P.p.cir;
      if (P.p.tab) e.tab = P.p.tab;
      else delete e.tab;
    }
    if (P.p.p != null && c.u && c.u === u0) e.p = P.p.p;
    if (P.p.h != null && c.h) e.h = P.p.h;
    if (P.p.lt && dsClase(e) === "al") e.lt = P.p.lt;
    if (P.p.enc && dsConEnc(e)) e.enc = P.p.enc;
    if (JSON.stringify(e) !== a) n++;
  });
  edCambio();
  edProps();
  toast(n ? `Propiedades de «${P.n}» pegadas en ${n} elemento${n > 1 ? "s" : ""}` : "Nada que cambiar");
}

/* ---------- Buscar y reemplazar (Ctrl+H) ---------- */
const BR_VW = ventanaMovil(document.querySelector("#brDlg .vw"), "jmg-electric-reemplazar", {
  w: 560,
  h: 620,
  minW: 440,
  minH: 360
});
// Circuitos del diseño: «tablero|C-n» con su nombre
function brCircuitos() {
  const D = dsD();
  return D.els
    .filter(e => e.k === "tab" && e.nc)
    .sort((a, b) => String(a.nom || "").localeCompare(String(b.nom || ""), "es", { numeric: true }))
    .flatMap(tb =>
      dsSalidasTab(tb).map(o => [`${tb.id}|${o.n}`, `${tb.nom || "Tablero"} · ${o.n}${o.d ? " · " + o.d : ""}`])
    );
}
function brAbrir() {
  const D = dsD();
  if (!D || !PL_MOD) return;
  const tipos = [...new Set(D.els.filter(e => e.t === "sim" && DS_CAT[e.k] && e.k !== "tab").map(e => e.k))].sort(
      (a, b) => DS_CAT[a].n.localeCompare(DS_CAT[b].n, "es")
    ),
    cirs = brCircuitos(),
    op = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`;
  $("brTipo").innerHTML =
    op("*", "Cualquier salida con carga") + op("", "Cualquier símbolo") + tipos.map(k => op(k, DS_CAT[k].n)).join("");
  $("brCir").innerHTML = op("", "Cualquiera") + op("-", "Sin circuito") + cirs.map(([v, t]) => op(v, t)).join("");
  $("brPl").innerHTML = op("", "Todas") + EPL.plantas.map((p, i) => op(String(i), p.n)).join("");
  $("brPlL").hidden = EPL.plantas.length < 2;
  $("brRCir").innerHTML =
    op("", "No cambiar") + op("-", "Quitar el circuito") + cirs.map(([v, t]) => op(v, t)).join("");
  $("brRLt").innerHTML = op("", "No cambiar") + (D.lums || []).map(t => op(t.id, `${t.id} · ${dsLumTxt(t)}`)).join("");
  $("brRLtL").hidden = !(D.lums || []).length;
  $("brRCapa").innerHTML = op("", "No cambiar") + D.capas.map(c => op(c.n, c.n)).join("");
  ["brPot", "brRPot", "brRH", "brREnc"].forEach(id => ($(id).value = ""));
  $("brSoloSel").checked = DS_SEL.size > 1;
  $("brSoloSelL").hidden = DS_SEL.size < 2;
  // Con un solo elemento elegido, se propone buscar los de su tipo y circuito
  const s = dsSel()[0];
  if (DS_SEL.size === 1 && s && s.t === "sim") {
    $("brTipo").value = s.k;
    if (s.cir && s.tab) $("brCir").value = `${s.tab}|${s.cir}`;
  }
  $("brDlg").hidden = false;
  vwFondo();
  BR_VW.abrir();
  brRender();
}
function brCerrar() {
  $("brDlg").hidden = true;
  vwFondo();
}
// Elementos que coinciden con los filtros
function brCoinciden() {
  const D = dsD(),
    tipo = $("brTipo").value,
    cir = $("brCir").value,
    pot = $("brPot").value.trim() === "" ? null : parseFloat($("brPot").value.replace(",", ".")),
    pl = $("brPl").value,
    solo = $("brSoloSel").checked && DS_SEL.size > 1;
  return D.els.filter(e => {
    if (e.t !== "sim" || !DS_CAT[e.k] || e.k === "tab" || !dsEditable(e)) return false;
    if (solo && !DS_SEL.has(e.id)) return false;
    if (tipo === "*" ? !plArt(e.k)[0] : tipo && e.k !== tipo) return false;
    if (cir === "-" ? !!e.cir : cir && `${e.tab || ""}|${e.cir || ""}` !== cir) return false;
    if (pot !== null && Math.abs((dsPotEl(e) || 0) - pot) > 1e-6) return false;
    if (pl !== "" && dpPlantaEl(e) !== +pl) return false;
    return true;
  });
}
function brRender() {
  const L = brCoinciden(),
    cuenta = {};
  L.forEach(e => (cuenta[e.k] = (cuenta[e.k] || 0) + 1));
  $("brN").textContent = L.length ? `${L.length} elemento${L.length > 1 ? "s" : ""} coinciden` : "Nada coincide";
  $("brDet").innerHTML = Object.entries(cuenta)
    .sort((a, b) => b[1] - a[1])
    .map(([k, n]) => `<span>${esc(DS_CAT[k].n)} <b>${n}</b></span>`)
    .join("");
  const cambia =
    $("brRCir").value ||
    $("brRPot").value.trim() ||
    $("brRH").value.trim() ||
    $("brRLt").value ||
    $("brREnc").value.trim() ||
    $("brRCapa").value;
  $("brElegir").disabled = !L.length;
  $("brReemplazar").disabled = !L.length || !cambia;
  $("brReemplazar").textContent = L.length ? `Reemplazar en ${L.length}` : "Reemplazar";
}
// Cambia en lo que coincide lo que se pidió; cada elemento solo lo que le corresponde
function brReemplazar() {
  const L = brCoinciden(),
    rc = $("brRCir").value,
    num = id => ($(id).value.trim() === "" ? null : parseFloat($(id).value.replace(",", "."))),
    rp = num("brRPot"),
    rh = num("brRH"),
    rlt = $("brRLt").value,
    renc = $("brREnc")
      .value.replace(/[^a-zA-Z0-9,\s]/g, "")
      .trim()
      .slice(0, 15),
    rcapa = $("brRCapa").value;
  if (rp !== null && !(rp >= 0 && rp <= 100000)) return toast("Escriba una potencia válida");
  if (rh !== null && !(rh >= 0 && rh <= 10)) return toast("Escriba una altura entre 0 y 10 m");
  let n = 0;
  L.forEach(e => {
    const c = DS_CAT[e.k],
      a = JSON.stringify(e);
    if (rc === "-") {
      delete e.cir;
      delete e.tab;
    } else if (rc) {
      const [tb, ci] = rc.split("|");
      e.tab = tb;
      e.cir = ci;
    }
    if (rp !== null && c.u) e.p = rp;
    if (rh !== null && c.h) e.h = rh;
    if (rlt && dsClase(e) === "al") e.lt = rlt;
    if (renc && dsConEnc(e)) e.enc = renc;
    if (rcapa) e.capa = rcapa;
    if (JSON.stringify(e) !== a) n++;
  });
  edCambio();
  edProps();
  brRender();
  toast(n ? `Reemplazado en ${n} elemento${n > 1 ? "s" : ""} (Ctrl+Z lo deshace)` : "Nada que cambiar");
}
$("brDlg").addEventListener("input", brRender);
$("brDlg").addEventListener("change", brRender);
$("brDlg").addEventListener("click", e => {
  if (e.target.id === "brDlg") return brCerrar();
  const b = e.target.closest("[data-br]");
  if (!b) return;
  const a = b.dataset.br;
  if (a === "cerrar") return brCerrar();
  if (a === "max") return BR_VW.maximizar();
  if (a === "elegir") {
    const ids = brCoinciden().map(x => x.id);
    brCerrar();
    return dsElegir(ids, "Elegidos");
  }
  if (a === "reemplazar") return brReemplazar();
});
$("brDlg").addEventListener("keydown", e => {
  if (e.key === "Escape") {
    e.preventDefault();
    brCerrar();
  }
  e.stopPropagation();
});

/* ---------- Reordenar los circuitos de un tablero ----------
   mapa: { "C-3": "C-1", … } (nombre anterior → nuevo). Cambia el circuito de todo lo conectado al tablero (también
   los «Lleva también» de las tuberías) y las claves «tablero·circuito» de las fases fijadas y las secciones elegidas
   del cálculo, para que cada circuito conserve lo suyo. Las descripciones y tipos los reordena la ventana. */
function dsRenumerar(tb, mapa) {
  const D = dsD(),
    m = k => (k in mapa ? mapa[k] : k);
  if (!D || !Object.keys(mapa).length) return;
  D.els.forEach(e => {
    if (e.tab !== tb.id) return;
    if (e.cir) e.cir = m(e.cir);
    if (Array.isArray(e.cx)) e.cx = e.cx.map(m);
  });
  const nom = tb.nom || "",
    remap = o => {
      if (!o) return o;
      const n = {};
      Object.entries(o).forEach(([k, v]) => {
        const [t, c] = k.split("·");
        n[t === nom && c in mapa ? `${t}·${mapa[c]}` : k] = v;
      });
      return n;
    };
  // Los colores de los circuitos siguen a su circuito
  if (D.colCir)
    D.colCir = Object.fromEntries(
      Object.entries(D.colCir).map(([k, v]) => {
        const [t, c] = k.split("|");
        return [t === tb.id ? `${t}|${m(c)}` : k, v];
      })
    );
  if (typeof FIX !== "undefined" && FIX[MODE]) FIX[MODE] = remap(FIX[MODE]);
  if (typeof SECF !== "undefined" && SECF[MODE]) SECF[MODE] = remap(SECF[MODE]);
}
