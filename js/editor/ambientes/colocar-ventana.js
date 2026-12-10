/* VENTANAS DE COLOCACIÓN AUTOMÁTICA (pieza común del diseño automático)
   Lo que comparten «Colocar luminarias» (js/editor/ambientes/luminarias-auto.js) y «Colocar tomacorrientes»
   (js/editor/ambientes/tomacorrientes-auto.js), y lo que usará la fase B3: la ventana con una fila por ambiente y la
   lista de plantas, el contador y los botones, «Todos» y «Ninguno», la colocación de todo de una vez (Ctrl+Z deshace
   todo), la vista previa en el plano con la pregunta en la línea de comandos (S: colocar · N: volver a la ventana) y
   la vuelta a la ventana desde la que se abrió. Cada archivo pone solo lo suyo: la propuesta y sus filas.
   colocarVentana(o) devuelve el estado de la ventana (pl: planta elegida, sel: elección por ambiente, vista: la
   propuesta a la vista en el plano, volver: se abrió desde otra ventana) y sus acciones. o:
   - id: prefijo de los elementos de index.html («lc»: #lcDlg, #lcPlanta, #lcLista, #lcCuenta, data-lc…);
   - clave y tam: dónde se recuerdan la posición y el tamaño de la ventana, y su tamaño ({ w, h, minW, minH });
   - volverA: la pestaña de la ventana Ambientes a la que se vuelve («cal» o «amb»);
   - nombre: [singular, participio, plural si no es el singular + «s»] para los avisos («luminaria», «colocada»);
   - antes(): texto del aviso si todavía no se puede abrir (además de tener el plano), o "";
   - propuesta(): las filas, cada una con su ambiente; idDe(x): su clave en sel; listo(x): se puede colocar;
   - cuantos(x): cuántos símbolos coloca; quitar(x): ids que reemplaza; pos(x): sus puntos, para encuadrar la vista;
   - sims(x): [{ k, x, y, r }] los símbolos a colocar; extra(x): datos más de cada símbolo; alColocar(x): después;
   - filas(L): escribe la lista; cuentaMas(): texto que sigue al contador; cambio(t, d): un cambio en una fila;
   - para las ventanas que no colocan símbolos sino que cambian los del plano («Asignar circuitos»): verbo (en vez de
     «Colocar»), cuenta(sel): el texto del contador, aplicar(sel): hace el cambio y devuelve { n, txt } (txt: el aviso)
     y dibujar(g, x, d): la vista previa de una fila (en vez de los símbolos de sims). */
function colocarVentana(o) {
  const P = o.id,
    dlg = $(P + "Dlg"),
    btn = a => dlg.querySelector(`[data-${P}="${a}"]`),
    nom = n => (n === 1 ? o.nombre[0] : o.nombre[2] || `${o.nombre[0]}s`),
    amb = n => `ambiente${n === 1 ? "" : "s"}`,
    verbo = o.verbo || "Colocar";
  const C = { pl: -1, sel: {}, vista: null, volver: false };
  C.vw = ventanaMovil(dlg.querySelector(".vw"), o.clave, o.tam);
  C.abrir = () => {
    if (!amHayPlano()) return toast("Primero abra el plano de arquitectura en DXF");
    const no = o.antes ? o.antes() : "";
    if (no) return toast(no);
    C.vista = null;
    dlg.hidden = false;
    vwFondo();
    C.vw.abrir();
    C.render();
  };
  C.cerrar = (volver = true) => {
    dlg.hidden = true;
    vwFondo();
    if (volver && C.volver) {
      C.volver = false;
      amVentana(o.volverA);
    }
  };
  C.render = () => {
    if (dlg.hidden) return;
    const pl = EPL.plantas,
      L = o.propuesta(),
      mas = o.cuentaMas ? o.cuentaMas() : "";
    $(P + "Planta").innerHTML =
      `<option value="-1">${pl.length ? "Todas las plantas" : "Todo el diseño"}</option>` +
      pl.map((p, i) => `<option value="${i}"${i === C.pl ? " selected" : ""}>${esc(p.n)}</option>`).join("");
    $(P + "Planta").hidden = !pl.length;
    o.filas(L);
    const sel = L.filter(x => x.si),
      n = sel.reduce((s, x) => s + o.cuantos(x), 0);
    $(P + "Cuenta").textContent = o.cuenta
      ? o.cuenta(sel)
      : (sel.length ? `${n} ${nom(n)} en ${sel.length} ${amb(sel.length)}` : "Ningún ambiente elegido") + mas;
    btn("colocar").disabled = !sel.length;
    btn("ver").disabled = !sel.length;
    btn("colocar").textContent = sel.length ? `${verbo} ${n}` : verbo;
  };
  // Coloca los símbolos de la propuesta (una sola vez en el historial: Ctrl+Z deshace todo)
  C.colocar = L => {
    const sel = L.filter(o.listo);
    if (!sel.length) return 0;
    if (o.aplicar) {
      const r = o.aplicar(sel);
      edCambio();
      plSobreDibujar();
      toast(`${r.txt} · Ctrl+Z para deshacer`);
      return r.n;
    }
    const D = dsD(),
      quitar = new Set(sel.flatMap(o.quitar));
    if (quitar.size) D.els = D.els.filter(e => !quitar.has(e.id));
    DS_SEL.clear();
    let n = 0;
    sel.forEach(x => {
      const capa = DS_SIS[DS_CAT[x.k].s].capa;
      dsCapa(capa);
      o.sims(x).forEach(s => {
        DS_SEL.add(dsAgregar({ t: "sim", k: s.k, x: s.x, y: s.y, r: s.r, capa, ...(o.extra ? o.extra(x) : {}) }).id);
        n++;
      });
      if (o.alColocar) o.alColocar(x);
    });
    edCambio();
    plSobreDibujar();
    toast(
      `${n} ${nom(n)} ${o.nombre[1]}${n === 1 ? "" : "s"} en ${sel.length} ${amb(sel.length)}${quitar.size ? ` (se quitaron ${quitar.size})` : ""} · Ctrl+Z para deshacer`
    );
    return n;
  };
  // Respuesta a la pregunta de la vista previa: S coloca; cualquier otra vuelve a la ventana
  C.pedido = v => {
    const L = C.vista;
    C.vista = null;
    plPedir(null);
    if (/^s/i.test(v) && L) {
      C.colocar(L);
      if (C.volver) {
        C.volver = false;
        amVentana(o.volverA);
      }
    } else {
      plSobreDibujar();
      C.abrir();
    }
  };
  // Vista previa en el plano: los símbolos fantasma mientras se confirma en la línea de comandos
  C.ver = () => {
    const L = o.propuesta().filter(o.listo);
    if (!L.length) return;
    C.vista = L.map(x => ({ ...x, S: o.sims ? o.sims(x) : [] }));
    C.cerrar(false);
    const pts = L.flatMap(o.pos),
      xs = pts.map(p => p.x),
      ys = pts.map(p => p.y),
      mg = 2 / (EPL.f || 1);
    plVer(Math.min(...xs) - mg, Math.min(...ys) - mg, Math.max(...xs) + mg, Math.max(...ys) + mg);
    const n = L.reduce((s, x) => s + o.cuantos(x), 0);
    plPedir(`¿${verbo} ${n} ${nom(n)}? (S: sí · N: volver a la ventana)`, "S", C.pedido);
    plSobreDibujar();
  };
  C.sobre = (g, d) => {
    if (!C.vista || $("plCmdIn").hidden || plPedir.fn !== C.pedido) return;
    const gv = PL_OSCURO ? "#8fc1f0" : "#1f6fd6";
    g.save();
    g.globalAlpha = 0.6;
    C.vista.forEach(x => {
      if (o.dibujar) return o.dibujar(g, x, d);
      x.S.forEach(s => {
        const [X, Y] = plAPant(s.x, s.y);
        dsDibSim(g, s.k, X, Y, (s.r * Math.PI) / 180, dsUk(s.k) * PLV.s, gv, null, d);
      });
    });
    g.restore();
  };
  dlg.addEventListener("click", e => {
    if (e.target === dlg) return C.cerrar();
    const b = e.target.closest(`[data-${P}]`);
    if (!b) return;
    const a = b.dataset[P];
    if (a === "cerrar") return C.cerrar();
    if (a === "max") return C.vw.maximizar();
    if (a === "todos" || a === "ninguno") {
      o.propuesta().forEach(x => (C.sel[o.idDe(x)] = { ...(C.sel[o.idDe(x)] || {}), si: a === "todos" }));
      return C.render();
    }
    if (a === "ver") return C.ver();
    if (a === "colocar") {
      const n = C.colocar(o.propuesta());
      if (n) C.cerrar();
    }
  });
  dlg.addEventListener("change", e => {
    const t = e.target,
      d = t.dataset,
      si = d[P + "Si"];
    if (t.id === P + "Planta") C.pl = +t.value;
    else if (si !== undefined) C.sel[si] = { ...(C.sel[si] || {}), si: t.checked };
    else o.cambio(t, d);
    C.render();
  });
  dlg.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      e.preventDefault();
      C.cerrar();
    }
    e.stopPropagation();
  });
  return C;
}
