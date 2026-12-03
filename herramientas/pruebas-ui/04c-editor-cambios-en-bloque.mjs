/* Pruebas de la interfaz · Editor de diseño: selección, reemplazar, potencias, lámina de todo el diseño, capas y colores.
   Se cargan desde herramientas/pruebas-ui.mjs, en el orden del nombre del archivo; reciben los ayudantes comunes. */
export default ({
  prueba,
  ev,
  J,
  cdp,
  esperar,
  raiz,
  join,
  readFileSync,
  writeFileSync,
  mkdtempSync,
  tmpdir,
  dxfR12Problemas,
  dxf2013Problemas,
  poner,
  clic,
  raton,
  dobleClic,
  tecla,
  deshacer,
  ejemplo,
  OX,
  OY,
  abrirPlano,
  clicPlano,
  orden,
  ctrlZ,
  teclaE,
  moverPlano,
  arrastrarPlano
}) => {
  prueba("Editor de diseño: Ctrl + clic suma luminarias a la selección y se cambian todas a la vez", async ok => {
    await ejemplo("uni");
    await abrirPlano();
    const ids = await J(`(() => { const X = ${OX}, Y = ${OY};
      return [2, 4, 6].map(dx => dsAgregar({ t: "sim", k: "luz", x: X + dx, y: Y + 4, r: 0, capa: "E-ALUMBRADO" }).id); })()`);
    await ev("edCambio(); plSobreDibujar(); 1");
    // Clic en la pantalla sobre un elemento, con o sin Ctrl
    const clicEl = async (id, mod = 0) => {
      const [x, y] =
        await J(`(() => { const el = dsD().els.find(e => e.id === "${id}"), [X, Y] = plAPant(el.x, el.y), r = plBase.getBoundingClientRect();
        return [r.left + (X * r.width) / plBase.width, r.top + (Y * r.height) / plBase.height]; })()`);
      for (const type of ["mousePressed", "mouseReleased"])
        await cdp("Input.dispatchMouseEvent", {
          type,
          x,
          y,
          button: "left",
          buttons: type === "mousePressed" ? 1 : 0,
          clickCount: 1,
          modifiers: mod
        });
      await esperar(450);
    };
    await clicEl(ids[0]);
    await clicEl(ids[1], 2);
    await clicEl(ids[2], 2);
    ok((await J("DS_SEL.size")) === 3, "Ctrl + clic suma a la selección sin soltar las anteriores");
    ok(/3 elementos seleccionados/.test(await ev("$('edPropC').textContent")), "Propiedades: los 3 a la vez");
    await clicEl(ids[1], 2);
    ok(
      (await J("DS_SEL.size")) === 2 && !(await J(`DS_SEL.has("${ids[1]}")`)),
      "Ctrl + clic sobre uno elegido lo quita"
    );
    await clicEl(ids[1]);
    ok((await J("DS_SEL.size")) === 1 && (await J(`DS_SEL.has("${ids[1]}")`)), "un clic sin Ctrl elige solo ese");
    await clic('[data-ed="cancelar"]');
    await ev(
      "document.querySelector('.welcome:not([hidden]) .vw-btn.def, .welcome:not([hidden]) .btn:not(.sec)')?.click(); 1"
    );
  });

  prueba("Selección avanzada: filtros, anterior, invertir, grupos, propiedades, reemplazar y renumerar", async ok => {
    await ejemplo("uni");
    await abrirPlano();
    const R = await J(`(() => { const X = ${OX}, Y = ${OY};
      const tb = dsAgregar({ t: "sim", k: "tab", x: X + 0.5, y: Y + 0.5, r: 0, capa: "E-TABLEROS", nom: "TG", nc: 3 }),
        s = (k, x, cir, o = {}) => dsAgregar({ t: "sim", k, x: X + x, y: Y + 3, r: 0, capa: k === "luz" ? "E-ALUMBRADO" : "E-TOMACORRIENTES", ...(cir ? { cir, tab: tb.id } : {}), ...o }).id;
      return { tb: tb.id, l1: s("luz", 1, "C-1"), l2: s("luz", 2, "C-1"), l3: s("luz", 3, "C-2"), t1: s("toma", 4, "C-1"), l4: s("luz", 5, "") }; })()`);
    await ev("edCambio(); 1");
    const sel = () => J("[...DS_SEL].sort()");
    await ev(`dsSelFiltro("tipoCir", dsD().els.find(e => e.id === "${R.l1}")); 1`);
    ok((await sel()).join() === [R.l1, R.l2].sort().join(), "… del mismo tipo y circuito: las luminarias del C-1");
    await ev(`dsSelFiltro("cir", dsD().els.find(e => e.id === "${R.l1}")); 1`);
    ok(
      (await sel()).includes(R.t1) && !(await sel()).includes(R.l3),
      "Todo el circuito C-1 (luminarias y tomacorriente)"
    );
    await ev('dsSelFiltro("sinCir"); 1');
    ok((await sel()).includes(R.l4) && !(await sel()).includes(R.l1), "Lo que no tiene circuito");
    await ev("dsSelAnterior(); 1");
    ok((await sel()).includes(R.t1), "Selección anterior: vuelve la del circuito");
    await ev(`DS_SEL.clear(); DS_SEL.add("${R.l1}"); edProps(); dsSelInvertir(); 1`);
    ok(!(await sel()).includes(R.l1) && (await sel()).includes(R.l2), "Invertir la selección");
    // Grupos con nombre: se guardan con el proyecto y se validan
    await ev(`DS_SEL.clear(); DS_SEL.add("${R.l1}"); DS_SEL.add("${R.l3}"); edProps(); dsGuardarGrupo(); 1`);
    await ev("plPedir.fn('Pista de baile'); 1");
    await ev("DS_SEL.clear(); dsElegirGrupo(0); 1");
    ok(
      (await sel()).join() === [R.l1, R.l3].sort().join() &&
        (await J("disValido(JSON.parse(JSON.stringify(EPL.dis))).grp[0].n")) === "Pista de baile",
      "Grupo con nombre: se vuelve a elegir y se guarda"
    );
    // Copiar y pegar propiedades
    await ev(
      `dsD().els.find(e => e.id === "${R.l1}").p = 18; dsCopiarProps(dsD().els.find(e => e.id === "${R.l1}")); DS_SEL.clear(); DS_SEL.add("${R.l4}"); DS_SEL.add("${R.t1}"); dsPegarProps(); 1`
    );
    ok(
      (await J(`(e => [e.p, e.cir])(dsD().els.find(e => e.id === "${R.l4}"))`)).join() === "18,C-1" &&
        (await J(`dsD().els.find(e => e.id === "${R.t1}").p ?? null`)) === null,
      "Pegar propiedades: la luminaria toma potencia y circuito; el tomacorriente no toma los W de la luminaria"
    );
    // Buscar y reemplazar
    await ev(
      `DS_SEL.clear(); edProps(); brAbrir(); $("brTipo").value = "luz"; $("brCir").value = "${R.tb}|C-1"; brRender(); 1`
    );
    ok(/3 elementos coinciden/.test(await ev("$('brN').textContent")), "Buscar: luminarias del C-1");
    await ev(`$("brRCir").value = "${R.tb}|C-3"; $("brRPot").value = "12"; brRender(); $("brReemplazar").click(); 1`);
    ok(
      (await J(
        `["${R.l1}", "${R.l2}", "${R.l4}"].map(id => (e => e.cir + "/" + e.p)(dsD().els.find(e => e.id === id))).join()`
      )) === "C-3/12,C-3/12,C-3/12",
      "Reemplazar: circuito y potencia en todas las que coinciden"
    );
    await ev("brCerrar(); 1");
    // Renumerar: el C-2 pasa a ser C-1 (y viceversa), con la sección elegida del cálculo
    await ev(
      `SECF[MODE] = { "TG·C-2": 4 }; tabAbrir("${R.tb}"); document.querySelector('#taLista [data-tam="1|-1"]').click(); 1`
    );
    ok(/era C-2/.test(await ev("$('taLista').textContent")), "▲ ▼ en la ventana del tablero (con «era C-2»)");
    await ev("tabAceptar(); 1");
    ok(
      (await J(`dsD().els.find(e => e.id === "${R.l3}").cir`)) === "C-1" &&
        (await J(`dsD().els.find(e => e.id === "${R.t1}").cir`)) === "C-2" &&
        (await J("SECF[MODE]['TG·C-1']")) === 4,
      "Al aceptar, se renumeran lo conectado y la sección elegida del cálculo"
    );
    ok(
      (await J("disValido({ els: [], crit: { sal: 12, cur: 360, duc: 0.8 } }).crit.duc")) === 0.8,
      "el alcance desde la ducha (criterio) se conserva al abrir el proyecto"
    );
    await ev("SECF[MODE] = {}; 1");
    await clic('[data-ed="cancelar"]');
    await ev(
      "document.querySelector('.welcome:not([hidden]) .vw-btn.def, .welcome:not([hidden]) .btn:not(.sec)')?.click(); 1"
    );
  });

  prueba("Potencias del diseño: por tablero y circuito, grupos, salidas sueltas, marcar y aplicar", async ok => {
    await ejemplo("uni");
    await abrirPlano();
    const R = await J(`(() => { const X = ${OX}, Y = ${OY};
      const tb = dsAgregar({ t: "sim", k: "tab", x: X + 0.5, y: Y + 0.5, r: 0, capa: "E-TABLEROS", nom: "TG", nc: 2 }),
        s = (k, x, cir, o = {}) => dsAgregar({ t: "sim", k, x: X + x, y: Y + 3, r: 0, capa: "E-ALUMBRADO", cir, tab: tb.id, ...o }).id;
      return { tb: tb.id, a: s("luz", 1, "C-1"), b: s("luz", 2, "C-1"), c: s("luz", 3, "C-2", { p: 18 }), t: s("toma", 4, "C-2") }; })()`);
    await ev("edCambio(); potencias(true); 1");
    ok(
      /TG/.test(await ev("$('poArbol').textContent")) &&
        (await J("document.querySelectorAll('#poTabla tr.po-g').length")) === 3,
      "árbol de tableros y circuitos; salidas agrupadas por artefacto y potencia"
    );
    // Un circuito: sus salidas
    await ev(`document.querySelector('[data-poa="${R.tb}|C-1"]').click(); 1`);
    ok((await J("poDelAlcance().length")) === 2, "el alcance de un circuito muestra solo sus salidas");
    // Cambiar la potencia del grupo y aplicar
    await ev(
      `(i => { i.value = "15"; i.dispatchEvent(new Event("change", { bubbles: true })); })(document.querySelector("[data-pogv]")); 1`
    );
    ok(/→/.test(await ev("$('poRes').textContent")), "la carga conectada antes y después");
    await ev("document.querySelector('[data-pob=apply]').click(); 1");
    ok(
      (await J(`["${R.a}", "${R.b}"].map(id => dsD().els.find(e => e.id === id).p).join()`)) === "15,15",
      "cambiar la potencia de un grupo la pone a todas sus salidas"
    );
    // Todo el diseño: marcar el grupo de 18 W y volver a la de Parámetros
    await ev(
      `document.querySelector('[data-poa="*"]').click(); PO_MARC = new Set(["${R.c}"]); poRender(); document.querySelector('[data-pob=base]').click(); document.querySelector('[data-pob=ok]').click(); 1`
    );
    ok(
      (await J(`dsD().els.find(e => e.id === "${R.c}").p ?? null`)) === null && (await ev("$('poDlg').hidden")),
      "«Volver a la de su tipo o Parámetros» quita la potencia propia"
    );
    // Árbol: filtrar, plegar y «Ver en el plano»
    await ev("potencias(true); 1");
    await poner("#poFil", "C-2");
    ok(
      (await J(
        "[...document.querySelectorAll('#poArbol .po-cir')].map(b => b.querySelector('b').textContent).join()"
      )) === "C-2",
      "el filtro deja solo los circuitos que coinciden"
    );
    await poner("#poFil", "");
    await ev(`document.querySelector('[data-pop="${R.tb}"]').click(); 1`);
    ok((await J("document.querySelectorAll('#poArbol .po-cir').length")) === 0, "un tablero se pliega");
    await ev(
      `document.querySelector('[data-pox="abrir"]').click(); document.querySelector('[data-poa="${R.tb}|C-2"]').click(); 1`
    );
    ok(
      /2 salidas · 1 de alumbrado · 1 tomacorriente/.test(await ev("$('poCab').textContent")),
      "resumen de lo que tiene el circuito"
    );
    await ev("document.querySelector('[data-pob=verplano]').click(); 1");
    ok(
      (await ev("$('poDlg').hidden")) && (await J("[...DS_SEL].sort().join()")) === [R.c, R.t].sort().join(),
      "«Ver en el plano» elige sus salidas en el plano"
    );
    await clic('[data-ed="cancelar"]');
    await ev(
      "document.querySelector('.welcome:not([hidden]) .vw-btn.def, .welcome:not([hidden]) .btn:not(.sec)')?.click(); 1"
    );
  });

  prueba("Lámina de todo el diseño: las plantas juntas, con su nombre y sin símbolos encimados", async ok => {
    await ejemplo("uni");
    await abrirPlano();
    // Dos plantas muy separadas (como en un archivo de arquitectura con varios pisos)
    const r = await J(`(() => { const X = ${OX}, Y = ${OY};
      EPL.plantas = [{ n: "1er piso", x0: X - 1, y0: Y - 1, x1: X + 11, y1: Y + 9 }, { n: "2do piso", x0: X + 199, y0: Y - 1, x1: X + 211, y1: Y + 9 }];
      [2, 202].forEach(dx => dsAgregar({ t: "sim", k: "luz", x: X + dx, y: Y + 4, r: 0, capa: "E-ALUMBRADO" }));
      dsAgregar({ t: "sim", k: "luz", x: X + 100, y: Y + 4, r: 0, capa: "E-ALUMBRADO" });
      const l = laSvg({ ...LA_DEF, zona: "todo" });
      return [l.esc, l.svg.includes("PLANTA 1ER PISO") && l.svg.includes("PLANTA 2DO PISO"), l.aviso, laPartes({ ...LA_DEF, zona: "todo" }).length]; })()`);
    ok(r[0] <= 75 && r[1], "las plantas van juntas, cada una con su nombre, a una escala de plano");
    ok(/1 elemento fuera de las plantas/.test(r[2]) && r[3] === 1, "avisa lo que queda fuera de las plantas");
    await clic('[data-ed="cancelar"]');
    await ev(
      "document.querySelector('.welcome:not([hidden]) .vw-btn.def, .welcome:not([hidden]) .btn:not(.sec)')?.click(); 1"
    );
  });

  prueba("Capas: eliminar las de arquitectura (varias, desactivadas y clic derecho), restaurar y DXF", async ok => {
    await ejemplo("uni");
    await abrirPlano();
    await clic('#editor [data-pl="capas"]');
    const filas = () => J("[...document.querySelectorAll('#caTabla tr[data-caa]')].map(x => x.dataset.caa)");
    const F = await filas(),
      vis = await J("Object.keys(PL_MOD.capas).filter(n => PL_MOD.capas[n].n && !EPL.ocultas.includes(n))");
    // Desactivadas: las dos que el archivo trae apagadas
    await clic("#caApag");
    ok(
      (await filas()).length === F.length - 2 && (await J("EPL.capX.sort().join()")) === "CONGELADA,OCULTA",
      "«Eliminar desactivadas» las quita todas de una vez"
    );
    // Varias con Ctrl y Eliminar
    const [a, b] = vis;
    await ev(
      `["${a}", "${b}"].forEach((n, i) => [...document.querySelectorAll("#caTabla tr[data-caa]")].find(x => x.dataset.caa === n).querySelector(".ca-nom").dispatchEvent(new MouseEvent("click", { bubbles: true, ctrlKey: i > 0 }))); 1`
    );
    ok((await ev("$('caDel').textContent")) === "Eliminar (2)", "Ctrl + clic elige varias capas");
    await clic("#caDel");
    ok(
      (await filas()).length === F.length - 4 && (await J(`["${a}", "${b}"].every(n => EPL.ocultas.includes(n))`)),
      "se eliminan las elegidas, también las del plano de arquitectura"
    );
    await clic('[data-ca="todas"]');
    ok((await J("EPL.ocultas.length")) === 4, "«Mostrar todas» no trae de vuelta las eliminadas");
    ok((await J("planoValido({ ...EPL }).capX.length")) === 4, "se guardan con el proyecto");
    // DXF: apagadas en la tabla de capas
    ok(
      await J(
        `(() => { const s = ["0","SECTION","2","TABLES","0","LAYER","2","${a}","70","0","62","3","0","LAYER","2","X1","62","5","0","ENDSEC","0","EOF",""].join("\\n"), r = laApagarCapas(s, ["${a}"]).split("\\n"); return r[11] === "-3" && r[17] === "5"; })()`
      ),
      "en el DXF quedan apagadas (las demás no cambian)"
    );
    await clic("#caRest");
    ok((await filas()).length === F.length && !(await J("!!EPL.capX")), "«Restaurar eliminadas» las devuelve");
    await clic('[data-ca="cerrar"]');
    await clic('[data-ed="cancelar"]');
    await ev(
      "document.querySelector('.welcome:not([hidden]) .vw-btn.def, .welcome:not([hidden]) .btn:not(.sec)')?.click(); 1"
    );
  });

  prueba(
    "Colores de circuitos: elegir, paletas, mismos en todos, colores propios, lámina, DXF y guardado",
    async ok => {
      await ejemplo("uni");
      await abrirPlano();
      const R = await J(`(() => { const X = ${OX}, Y = ${OY},
      tab = (x, nom) => dsAgregar({ t: "sim", k: "tab", x: X + x, y: Y + 0.5, r: 0, capa: "E-TABLEROS", nom, nc: 2 }).id,
      a = tab(0.5, "TD-1"), b = tab(8, "TD-2"),
      l = dsAgregar({ t: "sim", k: "luz", x: X + 3, y: Y + 4, r: 0, capa: "E-ALUMBRADO", cir: "C-1", tab: a, col: "#123456" }).id;
      return { a, b, l }; })()`);
      await ev("edCambio(); 1");
      await clic('#editor [data-pl="capas"]');
      await clic('[data-cct="cir"]');
      ok(
        (await J("document.querySelectorAll('#ccLista [data-ccc]').length")) === 4 && (await ev("$('caPane').hidden")),
        "pestaña con los circuitos de cada tablero"
      );
      await poner(`[data-ccc="${R.a}|C-1"]`, "#ffd400");
      const col = () => J(`dsColorEl(dsD().els.find(e => e.id === "${R.l}"), dsCapa("E-ALUMBRADO"))`);
      ok((await col()) === "#123456", "un color propio manda sobre el del circuito");
      await clic("#ccPropios");
      ok(
        (await col()) === "#ffd400" && (await ev("dsModoCol()")) === "cir",
        "al quitarlo, sigue el color del circuito"
      );
      // Los mismos en todos los tableros
      await poner("#ccTab", R.a);
      await clic("#ccIgual");
      ok((await J(`dsColCir("C-1", "${R.b}")`)) === "#ffd400", "los mismos colores en todos los tableros");
      // AutoCAD: el color exacto; en papel, más oscuro para que se lea
      ok(
        (await J("ccComo('#ffd400', true)")) === "#ffd400" && (await J("ccComo('#ffd400', false)")) !== "#ffd400",
        "en AutoCAD sale el color elegido; en papel se oscurece si es muy claro"
      );
      ok(
        (await J("laDxf(false, 'exacto').E.some((v, i, E) => v === 420 && E[i + 1] === 0xffd400)")) &&
          !(await J("laDxf(false, true).E.includes(420)")),
        "el DXF lleva el color exacto (y el más cercano en versiones antiguas)"
      );
      ok(
        (await J(
          "(() => { PL_DXF = true; const h = plColorDis('#14304f'); PL_DXF = false; return plLum(plRgb(h)); })()"
        )) > 0.5,
        "los demás colores oscuros se aclaran en AutoCAD"
      );
      await poner("#ccPal", "vivos");
      ok(
        (await J(`dsColCir("C-2", "${R.a}")`)) === "#ffd400" &&
          (await J("Object.keys(disValido(JSON.parse(JSON.stringify(EPL.dis))).colCir).length")) === 4,
        "paleta aplicada al tablero elegido; se guarda con el proyecto"
      );
      await ev(`dsRenumerar(dsD().els.find(e => e.id === "${R.a}"), { "C-1": "C-2", "C-2": "C-1" }); 1`);
      ok(
        (await J(`dsColCir("C-1", "${R.a}")`)) === "#ffd400",
        "al reordenar los circuitos, cada uno conserva su color"
      );
      await clic('[data-cct="capas"]');
      await clic('[data-ca="cerrar"]');
      await clic('[data-ed="cancelar"]');
      await ev(
        "document.querySelector('.welcome:not([hidden]) .vw-btn.def, .welcome:not([hidden]) .btn:not(.sec)')?.click(); 1"
      );
    }
  );
};
