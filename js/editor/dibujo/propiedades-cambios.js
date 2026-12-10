/* DISEÑO ELÉCTRICO · CAMBIOS EN LAS PROPIEDADES Y RESUMEN (continuación de js/editor/dibujo/diseno-propiedades.js,
   se carga justo después)
   Lo que pasa al cambiar un dato o hacer clic en el panel de propiedades, y el resumen del diseño en el panel izquierdo
   (un clic los selecciona). Se separó de diseno-propiedades.js sin cambiar el código. */
function dsPropCambio(e) {
  const f = e.target.closest("[data-dsp]");
  if (!f || !DS_SEL.size) return;
  const k = f.dataset.dsp,
    v = f.type === "checkbox" ? (f.checked ? "1" : "") : f.value.trim();
  dsSel().forEach(el => {
    if (k === "condF" || k === "condN" || k === "condT" || k === "condR") {
      if (el.t !== "tub") return;
      const c = { f: 0, n: false, t: false, ...(el.cond || {}) };
      if (k === "condF") c.f = Math.max(0, Math.min(12, parseInt(v, 10) || 0));
      else if (k === "condN") c.n = Math.max(0, Math.min(6, parseInt(v, 10) || 0));
      else if (k === "condR") c.r = Math.max(0, Math.min(12, parseInt(v, 10) || 0));
      else c.t = !!v;
      c.n = dsNeutros(c);
      if (!c.r) delete c.r;
      // Elegidos por el proyectista: ya no se cambian solos
      delete el.condA;
      el.cond = c;
      return;
    }
    if (k === "dia") {
      if (el.t === "tub") el.dia = DS_DIAS.includes(+v) ? +v : undefined;
      return;
    }
    if (k === "enc") {
      if (dsConEnc(el)) el.enc = dsEncLimpio(v, el);
      return;
    }
    if (k === "capa") {
      if (v) el.capa = v;
    } else if (k === "r") el.r = Math.round(((((parseFloat(v) || 0) % 360) + 360) % 360) * 100) / 100;
    else if (k === "col") el.col = /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : el.col;
    else if (k === "h") el.h = v === "" ? undefined : Math.max(0, parseFloat(v) || 0);
    else if (k === "p") el.p = v === "" ? undefined : Math.max(0, parseFloat(v) || 0);
    else if (k === "arn" && el.ar) {
      el.ar.n = v.replace(/[<>]/g, "").slice(0, 60);
      // Sin tipo de ambiente: se toma del nombre
      if (!el.ar.amb && el.ar.tp !== "ext" && plAmbDe(el.ar.n)) el.ar.amb = plAmbDe(el.ar.n);
    } else if (k === "aramb" && el.ar) {
      if (ambValido(v)) el.ar.amb = v;
      else delete el.ar.amb;
    } else if (k === "artp" && el.ar) el.ar.tp = PL_TAREA[v] ? v : "tech";
    else if (k === "ardep" && el.ar) {
      if (v === "") delete el.ar.dep;
      else el.ar.dep = +v;
    } else if (k === "cx" && el.t === "tub") {
      const s = new Set(el.cx || []);
      if (f.checked) s.add(f.value);
      else s.delete(f.value);
      s.delete(el.cir);
      el.cx = [...s].sort((a, b) => parseInt(a.slice(2), 10) - parseInt(b.slice(2), 10));
      if (!el.cx.length) delete el.cx;
    } else if (k === "lt") {
      if (v !== "-") el.lt = /^L[0-9]{1,3}$/.test(v) ? v : undefined;
    } else if (k === "cn") el.cn = v.replace(/[<>]/g, "").trim().slice(0, 60) || undefined;
    else if (k === "ctp") el.ctp = TIPOS[v] ? v : undefined;
    else if (k === "fs") el.fs = v === "3" ? 3 : 1;
    else if (k === "mman" && el.k === "bmed") {
      if (v === "1") el.mman = true;
      else delete el.mman;
    } else if (k === "bmn" && el.k === "bmed") {
      const n = Math.max(0, Math.min(40, Math.round(+v) || 0)),
        m = (el.meds || []).slice(0, n);
      while (m.length < n) m.push({ d: "", f: 1 });
      if (m.length) el.meds = m;
      else delete el.meds;
    } else if (/^bm[df]\d+$/.test(k) && el.k === "bmed" && el.meds) {
      const i = +k.slice(3),
        m = el.meds[i];
      if (m && k[2] === "d") m.d = v.replace(/[<>]/g, "").slice(0, 20);
      else if (m) m.f = v === "3" ? 3 : 1;
    } else if ((k === "etq" || k === "cirt" || k === "nsal") && v !== "~" && dsConEtq(el)) {
      // Etiquetas propias del elemento; vacío: como en todo el plano
      if (k === "etq" && el.t === "tub") ["no", "total", "tramo"].includes(v) ? (el.etq = v) : delete el.etq;
      else if (k === "cirt" && el.t === "tub") v ? (el.cirt = v === "1") : delete el.cirt;
      else if (k === "nsal" && el.t === "sim") v ? (el.nsal = v === "1") : delete el.nsal;
    } else if (k === "num" && el.k === "bmed") {
      if (v === "1") el.num = true;
      else delete el.num;
    } else if (k === "elc") el.elc = v === "1" || undefined;
    else if (k === "ali") {
      // Alimentador: sin circuito (no lo hereda ni lo pasa a lo conectado)
      el.ali = v === "1" || undefined;
      if (el.ali) {
        delete el.cir;
        delete el.tab;
      }
    } else if (k === "cir") {
      // «tablero|circuito»; «~»: varios distintos (no se cambia); vacío: sin circuito
      if (v === "~" || el.k === "tab") return;
      const [tb, cir] = v.split("|");
      if (!cir) {
        delete el.cir;
        delete el.tab;
      } else {
        el.cir = cir.replace(/[<>]/g, "").slice(0, 12);
        if (tb) el.tab = tb;
      }
    } else if (k === "s") {
      el.s = v.replace(/[<>]/g, "").slice(0, 200) || el.s;
      // Escrito a mano: deja de ser rótulo automático
      delete el.aut;
    } else if (k === "uso" && PL_PASO.has(el.k)) {
      // Alimentador: sin circuito (no lo toma de lo conectado); circuito: se elige debajo o lo toma de su tubería
      if (v === "ali") {
        el.ali = true;
        delete el.cir;
        delete el.tab;
      } else el.ali = false;
    } else if (k === "kmon" && dpSimbolosMon(el).includes(v)) {
      el.k = v;
      // Una caja toma su número (CP-n) al guardar el cambio; otro símbolo no lo lleva
      if (!DS_CAJAS.has(v)) delete el.nom;
    } else if (k === "nom" && DS_CAJAS.has(el.k)) {
      const n = v.replace(/[<>]/g, "").slice(0, 20);
      if (n && dsD().els.some(o => o !== el && DS_CAJAS.has(o.k) && o.nom === n)) toast(`Ya hay una caja ${n}`);
      else if (n) el.nom = n;
    } else if (k === "tit")
      el.tit = v.replace(/[<>]/g, "").slice(0, 60) || (el.t === "cua" ? "CUADRO DE CIRCUITOS" : "LEYENDA");
    else if (k === "ht") el.ht = Math.max(0.01, parseFloat(v) || 0.1) / EPL.f;
    else if (k === "rad") el.rad = Math.max(0.01, parseFloat(v) || 0.1) / EPL.f;
    else if (k === "modo") {
      if (el.t === "tub") {
        el.modo = ["piso", "pared"].includes(v) ? v : "techo";
        // La tubería pasa a la capa de su recorrido si estaba en la del otro
        if (el.capa === DS_SIS.tubT.capa || el.capa === DS_SIS.tubP.capa)
          el.capa = el.modo === "piso" ? DS_SIS.tubP.capa : DS_SIS.tubT.capa;
      } else if (el.t === "cot") el.modo = ["alin", "h", "v"].includes(v) ? v : "alin";
    }
  });
  edCambio();
  // Otro número de medidores del banco (o de dónde salen): su tabla cambia
  if (k === "bmn" || k === "mman" || k === "kmon" || k === "uso" || k === "cir") edProps();
}
function dsPropClic(e) {
  const b = e.target.closest("[data-dsa]");
  if (!b) return;
  const a = b.dataset.dsa;
  if (a === "girar") dsGirar();
  else if (a === "rotulo") dcPonerRotulo();
  else if (a === "ambtipo")
    luxElegir(
      dsSel()
        .filter(o => o.ar)
        .map(o => o.id)
    );
  else if (a === "simbolo") siAbrir(dsSel()[0].k);
  else if (a === "condcir") {
    const t = dsSel()[0];
    let n = 0;
    dsD().els.forEach(o => {
      if (o.t === "tub" && o !== t && o.cir === t.cir && (o.tab || "") === (t.tab || "")) {
        if (t.cond) o.cond = { ...t.cond };
        else delete o.cond;
        if (t.condA) o.condA = true;
        else delete o.condA;
        if (t.dia) o.dia = t.dia;
        n++;
      }
    });
    edCambio();
    toast(`Conductores iguales en ${n + 1} tubería${n ? "s" : ""} del circuito ${t.cir}`);
  } else if (a === "juntar") {
    const g = dsTubRepetidas(dsSel()[0])[0];
    if (g) dsJuntarTubs(g.map(o => o.id));
    edProps();
  } else if (a === "condauto") {
    dsSel().forEach(t => {
      if (t.t === "tub" && t.cir && !t.ali) {
        delete t.cond;
        delete t.condA;
      }
    });
    edCambio();
    edProps();
  } else if (a === "colcapa" || a === "letra0") {
    dsSel().forEach(el => delete el[a === "colcapa" ? "col" : "dt"]);
    edCambio();
  } else if (a === "borrar") edBorrar(false);
  else if (a === "copiar") {
    dsCopiar();
    dsPegar();
  } else if (a === "tablero") tabAbrir(dsSel()[0].id);
  else if (a === "lums") lumAbrir();
  else dsCurvar(a);
}
["edPropC", "elC"].forEach(id => {
  $(id).addEventListener("change", dsPropCambio);
  $(id).addEventListener("click", dsPropClic);
});

/* ---------- Resumen del diseño (panel izquierdo): cuántos hay de cada cosa; un clic los selecciona ---------- */
function dsResumen(ya) {
  const D = dsD();
  if (!ya && D && D.els.length > 3000) {
    clearTimeout(dsResumen.t);
    dsResumen.t = setTimeout(() => dsResumen(true), 300);
    return;
  }
  dsResumen0();
}
function dsResumen0() {
  const D = dsD(),
    box = $("dsResumen");
  if (!D || !PL_MOD) {
    box.innerHTML = "";
    $("dsN").textContent = "";
    return;
  }
  const cuenta = {},
    largo = {};
  // Filtro por planta (con dos o más plantas encuadradas)
  const P = EPL.plantas,
    f = $("dsPlF");
  if (DP_F >= P.length) DP_F = -1;
  f.hidden = P.length < 2;
  f.innerHTML =
    `<option value="-1">Todas</option>` + P.map((p, i) => `<option value="${i}">${esc(p.n)}</option>`).join("");
  f.value = String(DP_F);
  dpFiltrar(D.els).forEach(el => {
    const t = dsTipo(el);
    cuenta[t] = (cuenta[t] || 0) + 1;
    if (el.t === "tub") largo[t] = (largo[t] || 0) + dsLargo(el);
  });
  $("dsN").textContent = D.els.length || "";
  const sl = dsSueltos(),
    hayTub = D.els.some(e => e.t === "tub"),
    s = (n, a, b) => `${n} ${n === 1 ? a : b}`,
    aviso =
      sl.sims.length || sl.puntas.length
        ? `<div class="ds-aviso"><b>Sin conectar:</b> ${[sl.sims.length ? s(sl.sims.length, "artefacto sin tubería", "artefactos sin tubería") : "", sl.puntas.length ? s(sl.puntas.length, "punta de tubería suelta", "puntas de tubería sueltas") : ""].filter(Boolean).join(" · ")}<div><button type="button" data-dsx="elegir">Elegirlos</button>${hayTub ? '<button type="button" data-dsx="auto" title="Conecta las puntas que ya están sobre un artefacto">Conectar automáticamente</button>' : ""}</div></div>`
        : hayTub
          ? '<div class="ds-aviso ok">✓ Todas las tuberías y artefactos están conectados</div>'
          : "";
  const vf = D.els.length ? dsVerificar() : [],
    rv = vf.filter(o => o.nivel === "aviso").length,
    rs = vf.filter(o => o.nivel === "seg").length;
  const revision = D.els.length
    ? `<div class="ds-aviso${rv || rs ? "" : " ok"}${rs ? " seg" : ""}"><b>Revisión:</b> ${[rs ? `${rs} de seguridad` : "", rv ? `${rv} aviso${rv > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ") || "sin avisos"}<div><button type="button" data-dsx="rev">Revisar diseño</button></div></div>`
    : "";
  const orden = [
    ...Object.keys(DS_CAT),
    "tub-techo",
    "tub-piso",
    "area",
    "lin",
    "cir",
    "txt",
    "cot",
    "dir",
    "ley",
    "cua"
  ].filter(t => cuenta[t]);
  box.innerHTML = orden.length
    ? aviso +
      revision +
      orden
        .map(
          t =>
            `<button type="button" class="ds-fila" data-dst="${t}" title="Seleccionar todos">${DS_CAT[t] ? (dsModoCol() === "tipo" ? dsIcono(t).replace('class="ds-ico"', `class="ds-ico" style="color:${plColorDis(DS_COLT[t])}"`) : dsIcono(t)) : `<i class="ds-ico ds-lin${t === "tub-piso" ? " piso" : ""}"></i>`}<span>${dsNomTipo(t)}</span><em>${largo[t] ? plFm(largo[t]) + " m" : cuenta[t]}</em></button>`
        )
        .join("")
    : `<p class="pl-nota">Coloque luminarias, interruptores, tomacorrientes, tableros y tuberías desde las pestañas <b>Insertar</b> y <b>Dibujo</b>. Aquí verá cuántos hay de cada uno y los metros de tubería.</p>`;
}
$("dsPlF").addEventListener("change", e => {
  DP_F = +e.target.value;
  e.target.blur();
  dsResumen();
});
$("dsResumen").addEventListener("click", e => {
  const b = e.target.closest("[data-dst]"),
    x = e.target.closest("[data-dsx]");
  if (b) dsSelTipo(b.dataset.dst);
  else if (x && x.dataset.dsx === "rev") revAbrir();
  else if (x && x.dataset.dsx === "auto") {
    const k = dsConectarAuto();
    if (k) edCambio();
    toast(
      k
        ? `${k} punta${k > 1 ? "s" : ""} conectada${k > 1 ? "s" : ""}`
        : "No hay puntas sobre un artefacto: arrastre cada punta suelta hasta su artefacto"
    );
  } else if (x) {
    const sl = dsSueltos();
    DS_SEL.clear();
    PL_ASEL.clear();
    sl.sims.forEach(el => DS_SEL.add(el.id));
    sl.puntas.forEach(o => DS_SEL.add(o.el.id));
    PLH.obj = -1;
    edProps();
    plSobreDibujar();
  }
});
