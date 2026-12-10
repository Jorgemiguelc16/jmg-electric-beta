/* Pruebas de la interfaz · Editor de diseño: ambientes, revisión de seguridad, tuberías al borde de los artefactos y presentación.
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
  prueba("Ambientes: nombres del plano, tipo de ambiente, detección y ventana", async ok => {
    await ejemplo("uni");
    await abrirPlano();
    // Reconocimiento del nombre: debe empezar con el ambiente (no notas ni leyendas)
    const k = await J(
      `["SALA", "SS.HH.", "BAÑOS MUJERES", "PATIO DE SERVICIO", "COMEDOR - COCINA", "Dorm. 1", "ASENTAMIENTO URBANO", "TOMACORRIENTE - COCINA", "en baños", "Jardinera"].map(plAmbDe)`
    );
    ok(
      k.join() === "sala,bano,bano,lav,coc,dorm,,,,",
      `tipo por el nombre escrito: ${k.map(x => x || "—").join(", ")}`
    );
    const R = await J("dpRotulos().map(r => [r.amb, r.n]).sort()");
    ok(R.length === 3, `tres nombres de ambientes en el plano de prueba (${R.length})`);
    ok(
      R.some(([a, n]) => a === "bano" && n === "BAÑO - COCINA"),
      "texto de dos líneas (COCINA / BAÑO): gana el baño, por prioridad"
    );
    // Detección desde la ventana (sin plantas encuadradas: lo visible en pantalla)
    await clic('#editor [data-pl="amb"]');
    ok(!(await ev("$('ambDlg').hidden")), "la cinta abre la ventana Ambientes");
    await clic('#ambDlg [data-am="detectar"]');
    for (let i = 0; i < 100 && (await ev("AM_OCUP || !AM_RES")); i++) await esperar(100);
    const A = await J(
      "dsD().els.filter(e => e.ar).map(e => ({ n: e.ar.n, amb: e.ar.amb, tp: e.ar.tp, m2: +dsM2(e).toFixed(2), p: !!e.ar.p }))"
    );
    ok(A.length === 2, `dos ambientes detectados (${A.length})`);
    const sala = A.find(a => a.amb === "sala"),
      der = A.find(a => a.amb === "bano");
    ok(sala && sala.n === "SALA" && sala.tp === "tech", "la sala: su nombre, su tipo y techada");
    ok(sala && Math.abs(sala.m2 - 48) < 0.6, `la sala mide unos 48 m² (${sala && sala.m2})`);
    ok(der && /DORMITORIO NIÑOS/.test(der.n), `dos nombres en un mismo ambiente se juntan (${der && der.n})`);
    ok(
      A.every(a => a.p),
      "cada ambiente guarda su punto (para volver a medirlo si cambia la arquitectura)"
    );
    ok(
      (await ev("$('amLista').querySelectorAll('.am-fila:not(.am-cab)').length")) === 2,
      "la ventana lista los dos ambientes"
    );
    ok(
      /50 lx|100 lx/.test(await ev("$('amLista').textContent")) &&
        /150-702\(3\)/.test(await ev("$('amLista').textContent")),
      "muestra la iluminancia de la EM.010 y la regla del CNE"
    );
    // Cambiar el tipo en la ventana: el botón del tipo abre la ventana para elegirlo
    await ev(`(() => { const id = dsD().els.find(e => e.ar && e.ar.amb === "bano").id;
    $('amLista').querySelector('[data-am-tipo="' + id + '"]').click(); return 1; })()`);
    ok(
      await ev("!$('ambDlg').hidden && AM_TAB === 'lux' && !!LX_PICK && LX_G === 'viv'"),
      "el botón del tipo abre la ventana para elegirlo, en los de vivienda"
    );
    await ev(`document.querySelector('#lxLista [data-lx-pick="dorm"]').click(); 1`);
    ok(
      (await J("dsD().els.filter(e => e.ar && e.ar.amb === 'dorm').length")) === 1,
      "el tipo cambiado en la ventana queda en el ambiente"
    );
    // Detectar otra vez no duplica
    await clic('#ambDlg [data-am="detectar"]');
    for (let i = 0; i < 100 && (await ev("AM_OCUP")); i++) await esperar(100);
    ok((await J("dsD().els.filter(e => e.ar).length")) === 2, "detectar otra vez no duplica los ambientes");
    await ev("ambCerrar(); 1");
    // Propiedades del área y validación al guardar
    await ev("dsVerIds([dsD().els.find(e => e.ar && e.ar.amb === 'sala').id]); 1");
    ok(
      await ev("!!document.querySelector('[data-dsa=\"ambtipo\"]')"),
      "las propiedades del área tienen el tipo de ambiente"
    );
    ok(
      (await J("disValido(JSON.parse(JSON.stringify(EPL.dis))).els.filter(e => e.ar && e.ar.amb).length")) === 2 &&
        !(await J(
          "!!(disValido({ els: [{ id: 'd1', t: 'lin', pts: [0,0,1,0,1,1], c: true, capa: 'E-AREAS', ar: { tp: 'tech', n: 'x', amb: 'constructor' } }] }).els[0].ar.amb)"
        )),
      "el tipo de ambiente se guarda y se valida"
    );
    ok(
      (await J("dpRotuloEn(dsD().els.find(e => e.ar && e.ar.amb === 'sala').pts).n")) === "SALA",
      "al marcar un área con un clic se propone el nombre escrito adentro"
    );
    // Ocultar las áreas (cinta › Áreas y ambientes): solo la vista; siguen en el proyecto y en las verificaciones
    const v0 = await J("dsVerificar().length");
    await clic("#dsVerAreas");
    ok(
      !(await J("dsCapa('E-AREAS').vis")) &&
        (await J("dsD().els.filter(e => e.ar && e.ar.amb).length")) === 2 &&
        (await J("dsVerificar().length")) === v0,
      "«Mostrar las áreas» las oculta sin quitarlas ni cambiar la revisión"
    );
    await ev("plHerr('areaR'); 1");
    ok(
      (await J("dsCapa('E-AREAS').vis")) && (await ev("$('dsVerAreas').checked")),
      "al marcar un área nueva, las áreas ocultas se vuelven a mostrar"
    );
    await ev("plHerr(null); 1");
    await clic('[data-ed="cancelar"]');
    await ev(
      "document.querySelector('.welcome:not([hidden]) .vw-btn.def, .welcome:not([hidden]) .btn:not(.sec)')?.click(); 1"
    );
  });

  prueba("Revisión: reglas de seguridad del CNE por ambiente (baño, lavandería, circuitos y escalera)", async ok => {
    await ejemplo("uni");
    await abrirPlano();
    await ev("document.body.classList.remove('sin-acceso'); $('acceso').hidden = true; 1");
    // Ambientes: baño (x 0–6), lavandería (x 6–10) y una escalera dentro del baño; la columna (círculo en 3, 4) es
    // la ducha, marcada a mano desde la arquitectura
    const R = await J(`(() => {
    const X = ${OX}, Y = ${OY}, ar = (x0, y0, x1, y1, amb) => dsAgregar({ t: "lin", c: true, capa: "E-AREAS", pts: [X + x0, Y + y0, X + x1, Y + y0, X + x1, Y + y1, X + x0, Y + y1], ar: { tp: "tech", n: "", amb } });
    ar(0, 0, 6, 8, "bano"); ar(6, 0, 10, 8, "lav"); ar(4.5, 6.5, 5.5, 7.5, "esc");
    const tb = dsAgregar({ t: "sim", k: "tab", x: X + 0.5, y: Y + 0.5, r: 0, capa: "E-TABLEROS", nom: "TG", nc: 6 }),
      s = (k, x, y, cir, o = {}) => dsAgregar({ t: "sim", k, x: X + x, y: Y + y, r: 0, capa: "E-DIBUJO", cir, tab: tb.id, ...o });
    s("toma", 3.3, 4, "C-1"); s("toma", 3.8, 4, "C-1"); s("int", 3, 4.5, "C-1");
    s("toma", 8, 6, "C-2"); s("luz", 2, 7, "C-2");
    s("aire", 8, 2, "C-3", { p: 1500 }); s("toma", 1, 1, "C-3");
    s("fza", 1, 3, "C-4", { p: 4000 }); s("toma", 1, 2, "C-4");
    s("luz", 5, 7, "C-5", { enc: "a" }); s("int3", 4.6, 6.6, "C-5", { enc: "a" });
    const col = PL_MOD.trazos.find(t => t.ent === "CIRCLE");
    PL_ASEL.clear(); PL_ASEL.add(col.e);
    return { tb: tb.id };
  })()`);
    await ev("edMenuAccion('ducha'); 1");
    ok(
      (await J("EPL.duchas.length")) === 1,
      "la ducha se marca desde la arquitectura (clic derecho › Es una ducha o tina)"
    );
    ok((await J("dpDuchas().length")) === 1, "la ducha marcada se reconoce");
    const V = await J("dsVerificar().map(o => [o.nivel, o.t])"),
      hay = (nv, re) => V.some(([n, t]) => n === nv && re.test(t));
    ok(hay("seg", /tomacorriente a 0\.15 m de la ducha/), "150-702(14): tomacorriente a menos de 500 mm de la ducha");
    ok(hay("aviso", /tomacorriente a 0\.65 m de la ducha/), "150-702(14): a menos de 1 m, aviso");
    ok(
      hay("seg", /interruptor a 0\.35 m de la ducha/),
      "170-326(3): interruptor al alcance desde la ducha (criterio 0.6 m)"
    );
    ok(hay("seg", /C-2.*lavandería comparten el circuito/), "150-704(7): la lavandería sin circuito independiente");
    ok(hay("seg", /C-3.*aire acondicionado comparte/), "150-704(12): el aire acondicionado sin circuito independiente");
    ok(hay("seg", /C-4.*20\.20 A comparte/), "150-702(2): carga de más de 15 A sin circuito independiente");
    ok(hay("seg", /tres vías/), "170-328: escalera con un solo interruptor de tres vías");
    ok(V[0][0] === "seg", "lo de seguridad va primero en la lista");
    // Con el segundo interruptor de tres vías, la escalera cumple
    await ev(
      `(() => { dsAgregar({ t: "sim", k: "int3", x: ${OX} + 5.4, y: ${OY} + 7.4, r: 0, capa: "E-DIBUJO", cir: "C-5", tab: "${R.tb}", enc: "a" }); return 1; })()`
    );
    ok(
      !(await J("dsVerificar().some(o => /tres vías/.test(o.t))")),
      "con interruptores de tres vías arriba y abajo, la escalera cumple"
    );
    // Diferencial: el circuito del cálculo (con el diseño) sin diferencial
    const dif =
      await J(`(() => { const L0 = LAST; LAST = { circ: [{ src: { t: "plano", tab: "${R.tb}", cir: "C-1" } }] };
    const v = dsVerificar().some(o => o.nivel === "seg" && /sin interruptor diferencial/.test(o.t));
    LAST = { circ: [{ src: { t: "plano", tab: "${R.tb}", cir: "C-1" }, idName: "ID-1" }] };
    const w = dsVerificar().some(o => /sin interruptor diferencial/.test(o.t));
    LAST = L0; return [v, w]; })()`);
    ok(dif[0] && !dif[1], "150-700(13): tomacorriente del baño sin diferencial (y con ID-1, cumple)");
    // Salidas por circuito: los interruptores no son salidas (como en el cálculo); 12 luminarias y su interruptor cumplen
    const sal = await J(`(() => { const X = ${OX}, Y = ${OY}, n = [];
      for (let i = 0; i < 12; i++) n.push(dsAgregar({ t: "sim", k: "luz", x: X + 1 + i * 0.3, y: Y + 5, r: 0, capa: "E-ALUMBRADO", cir: "C-9", tab: "${R.tb}" }).id);
      dsAgregar({ t: "sim", k: "int", x: X + 1, y: Y + 5.5, r: 0, capa: "E-ALUMBRADO", cir: "C-9", tab: "${R.tb}" });
      const a = dsVerificar().some(o => /^C-9.*salidas/.test(o.t));
      dsAgregar({ t: "sim", k: "luz", x: X + 5, y: Y + 5, r: 0, capa: "E-ALUMBRADO", cir: "C-9", tab: "${R.tb}" });
      const b = dsVerificar().find(o => /^C-9.*salidas/.test(o.t));
      return [a, b ? b.t : ""]; })()`);
    ok(
      !sal[0] && /13 salidas/.test(sal[1]),
      "la revisión cuenta como salidas solo las que tienen carga (el interruptor no), como el cálculo"
    );
    // Criterio editable del alcance desde la ducha
    await ev(
      "revAbrir(); $('revDuc').value = '0.3'; $('revDuc').dispatchEvent(new Event('change', { bubbles: true })); 1"
    );
    ok(
      (await J("dsCrit().duc")) === 0.3 && !(await J("dsVerificar().some(o => /interruptor a 0.35 m/.test(o.t))")),
      "el alcance desde la ducha es un criterio editable"
    );
    ok(
      /de seguridad/.test(await ev("$('revNota').textContent")) &&
        (await ev("!!document.querySelector('#revLista .rev-it.seg .rev-seg')")),
      "la ventana marca lo de seguridad"
    );
    await ev("revCerrar(); 1");
    ok(
      (await J("planoValido({ ...EPL, duchas: [EPL.duchas[0], -1, 'x'] }).duchas.length")) === 1,
      "la ducha marcada se guarda y se valida"
    );
    // Los rectángulos se ven al marcar (o con la revisión abierta); clic derecho dentro de uno elige esa ducha o tina
    ok(await J("DP_VER_DUCHAS"), "al marcar una ducha se ven los rectángulos");
    const ePrim = await J("EPL.duchas[0]"),
      cen =
        await J(`(() => { const u = dpDuchas()[0], [X, Y] = plAPant((u.caja[0] + u.caja[2]) / 2, (u.caja[1] + u.caja[3]) / 2), r = plBase.getBoundingClientRect();
      return [r.left + (X * r.width) / plBase.width, r.top + (Y * r.height) / plBase.height]; })()`);
    await ev("DS_SEL.clear(); PL_ASEL.clear(); 1");
    for (const type of ["mousePressed", "mouseReleased"])
      await cdp("Input.dispatchMouseEvent", { type, x: cen[0], y: cen[1], button: "right", buttons: 2, clickCount: 1 });
    await esperar(150);
    ok(
      (await J("[...PL_ASEL]")).join() === String(ePrim) &&
        /No es una ducha o tina/.test(await ev("ED_MENU.hidden ? '' : ED_MENU.textContent")),
      "clic derecho dentro del rectángulo: elige la ducha y ofrece «No es una ducha o tina»"
    );
    await ev("edMenuCerrar(); 1");
    // Una reconocida por el nombre de su bloque también se puede quitar (y no vuelve a reconocerse)
    const eAuto = await J(
      `(() => { const t = PL_MOD.trazos.find(t => t.ent === "LINE" && t.e !== ${ePrim}); t.bl = "TINA-01"; return t.e; })()`
    );
    ok(
      (await J(`dpDuchas().find(u => u.e === ${eAuto})?.por || ""`)).includes("bloque «TINA-01»"),
      "se reconoce por el nombre de su bloque"
    );
    await ev(`revAbrir(); 1`);
    ok(
      (await J("document.querySelectorAll('#revLista [data-revdq]').length")) === 2 &&
        /Reconocida por su bloque/.test(await ev("$('revLista').textContent")),
      "la revisión lista las duchas y tinas con su origen y «Quitar»"
    );
    await ev(`document.querySelector('#revLista [data-revdq="${eAuto}"]').click(); 1`);
    ok(
      !(await J(`dpDuchas().some(u => u.e === ${eAuto})`)) && (await J(`EPL.noduchas.includes(${eAuto})`)),
      "«Quitar» saca también la reconocida por su nombre"
    );
    ok(
      (await J(`planoValido({ ...EPL, noduchas: [${eAuto}, -3, 'x'] }).noduchas.join()`)) === String(eAuto),
      "la ducha quitada se guarda y se valida"
    );
    await ev(`PL_ASEL.clear(); PL_ASEL.add(${eAuto}); edMenuAccion('ducha'); 1`);
    ok(
      (await J(`dpDuchas().some(u => u.e === ${eAuto} && u.m)`)) && !(await J("!!EPL.noduchas")),
      "volver a marcarla la recupera"
    );
    await ev("revCerrar(); DP_VER_DUCHAS = false; 1");
    ok(!(await J("dpVerDuchas()")), "fuera de la revisión, «Ocultar las duchas y tinas» las quita de la vista");
    await clic('[data-ed="cancelar"]');
    await ev(
      "document.querySelector('.welcome:not([hidden]) .vw-btn.def, .welcome:not([hidden]) .btn:not(.sec)')?.click(); 1"
    );
  });

  prueba(
    "Cálculo de iluminación: pestaña por ambiente, tipo de luminaria del ambiente, FU del fabricante y aviso en la revisión",
    async ok => {
      await ejemplo("uni");
      await abrirPlano();
      await ev("document.body.classList.remove('sin-acceso'); $('acceso').hidden = true; 1");
      // Oficina de 6 × 4 m (EM.010 «ofi2», 500 lx) con 3 paneles de 4000 lm
      const R = await J(`(() => {
    const X = ${OX}, Y = ${OY}, u = 1 / EPL.f, D = dsD();
    D.lums = [{ id: "L1", n: "Panel LED", w: 40, lm: 4000 }, { id: "L2", n: "Downlight LED", w: 18, lm: 1800 }];
    const a = dsAgregar({ t: "lin", c: true, capa: "E-AREAS", pts: [X, Y, X + 6 * u, Y, X + 6 * u, Y + 4 * u, X, Y + 4 * u], ar: { tp: "tech", n: "Oficina prueba", amb: "ofi2" } });
    [1, 3, 5].forEach(x => dsAgregar({ t: "sim", k: "luz", x: X + x * u, y: Y + u, r: 0, capa: "E-ALUMBRADO", lt: "L1" }));
    edCambio();
    return { a: a.id };
  })()`);
      const area = `ilCalc().areas.find(a => a.id === ${JSON.stringify(R.a)})`;
      await clic('#editor [data-pl="ilum"]');
      ok(
        !(await J("$('ambDlg').hidden || $('amPaneCal').hidden")) && (await J("AM_TAB")) === "cal",
        "la cinta abre la pestaña Cálculo de iluminación"
      );
      const A = await J(area),
        fila = () => ev(`$('ilLista').querySelector('[data-il-lt="${R.a}"]').closest('.il-fila').textContent`);
      ok(
        A.Em === 500 && A.n === 3 && A.estado === "bajo" && A.N > 3 && A.ref === "L1",
        `oficina con 3 paneles: pide 500 lx, faltan luminarias (${A.N} necesarias, ${Math.round(A.EmR)} lx)`
      );
      const f1 = await fila();
      ok(/Bajo lo pedido/.test(f1) && new RegExp(`faltan ${A.N - 3}`).test(f1), "la fila dice cuántas faltan");
      ok(
        await J("dsVerificar().some(o => o.nivel === 'aviso' && /menos iluminancia que la pedida/.test(o.t))"),
        "la revisión avisa del ambiente con menos iluminancia que la pedida"
      );
      // Tipo de luminaria del ambiente: con el downlight hacen falta más
      await poner(`#ilLista [data-il-lt="${R.a}"]`, "L2");
      const B = await J(area);
      ok(
        B.ref === "L2" && B.N > A.N && (await J(`dsD().els.find(e => e.id === ${JSON.stringify(R.a)}).ar.lt`)) === "L2",
        "el tipo elegido para el ambiente se guarda y da otra cantidad"
      );
      // FU del fabricante en la ventana de tipos; al cerrarla se vuelve a la pestaña
      await clic('#amPaneCal [data-il="lum"]');
      ok(!(await J("$('lumDlg').hidden")) && (await J("$('ambDlg').hidden")), "«Tipos de luminaria» abre su ventana");
      await poner("#luLista [data-lu-k=fu]", "0.9");
      ok((await J("dsD().lums[0].fu")) === 0.9, "el FU del fabricante queda en el tipo");
      await ev("lumCerrar(); 1");
      ok(
        !(await J("$('ambDlg').hidden")) && (await J("AM_TAB")) === "cal",
        "al cerrar Tipos de luminaria se vuelve al cálculo"
      );
      await poner(`#ilLista [data-il-lt="${R.a}"]`, "");
      const C = await J(area);
      ok(C.fuFab && C.fu === 0.9 && C.N < A.N, `con el FU del fabricante (0.9) hacen falta menos (${C.N})`);
      // Con las que faltan, cumple y el aviso se va
      await J(`(() => {
    const X = ${OX}, Y = ${OY}, u = 1 / EPL.f;
    for (let i = 0; i < ${A.N}; i++) dsAgregar({ t: "sim", k: "luz", x: X + (0.5 + (i % 5)) * u, y: Y + 3 * u, r: 0, capa: "E-ALUMBRADO", lt: "L1" });
    edCambio();
    return 1;
  })()`);
      await ev("ambRender(); 1");
      ok(
        (await J(area)).estado === "ok" && /Cumple/.test(await fila()),
        "con las luminarias necesarias, el ambiente cumple"
      );
      ok(
        !(await J("dsVerificar().some(o => /menos iluminancia que la pedida/.test(o.t))")),
        "sin el aviso en la revisión"
      );
      ok(/kWh al año/.test(await ev("$('ilLista').textContent")), "el total muestra la energía al año");
      // Memoria: el resultado lleva el cálculo de iluminación (r.ilum) y el Excel y el expediente lo muestran
      const M = JSON.parse(
        await ev(`(async () => {
    const L0 = LAST, p = estado();
    p.PLANO = EPL;
    LAST = calcular(p);
    try {
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(await exportar());
      const ws = wb.getWorksheet("Iluminación"), fx = [];
      ws.eachRow(rw => rw.eachCell(c => c.formula && fx.push(c.formula)));
      const hojas = wb.worksheets.map(w => w.name),
        ex = expediente(LAST, "formal", []);
      return JSON.stringify({ ilum: !!LAST.ilum, hojas, fx: fx.join(" "), anexos: hojas.indexOf("Anexos") - hojas.indexOf("Iluminación"), ex: /Cálculo de iluminación/.test(ex) && /Reporte de consumo energético/.test(ex) && /Limpieza|Ambiente limpio/.test(ex) });
    } finally {
      LAST = L0;
    }
  })()`)
      );
      ok(
        M.ilum && M.hojas.includes("Iluminación") && M.anexos === 1,
        "el Excel lleva la hoja Iluminación antes de Anexos"
      );
      ok(
        /ROUNDUP\(/.test(M.fx) && /\*\$E\$\d+\*\$E\$\d+\/1000/.test(M.fx),
        "la hoja calcula con fórmulas: luminarias necesarias y energía con las horas y los días"
      );
      ok(M.ex, "el expediente lleva el cálculo de iluminación, sus suposiciones y el reporte de energía");
      await ev("ambCerrar(); 1");
      await clic('[data-ed="cancelar"]');
      await ev(
        "document.querySelector('.welcome:not([hidden]) .vw-btn.def, .welcome:not([hidden]) .btn:not(.sec)')?.click(); 1"
      );
    }
  );

  prueba("Colocar luminarias: matriz uniforme y centrada, vista previa y deshacer", async ok => {
    await ejemplo("uni");
    await abrirPlano();
    await ev("document.body.classList.remove('sin-acceso'); $('acceso').hidden = true; 1");
    // La matriz: centrada, con la misma separación y la mitad hacia las paredes
    const M = await J(`(() => {
    const r = (w, h) => [0, 0, w, 0, w, h, 0, h];
    const of = lcMatriz(r(6, 4), 6, 1, 3),
      pa = lcMatriz(r(10, 2), 2, 1, 3),
      L = [0, 0, 8, 0, 8, 3, 3, 3, 3, 8, 0, 8],
      el = lcMatriz(L, 5, 1, 3),
      c = Math.cos(Math.PI / 6), s = Math.sin(Math.PI / 6),
      rot = lcMatriz(r(6, 4).map((v, i, a) => (i % 2 ? a[i - 1] * s + v * c : v * c - a[i + 1] * s)), 6, 1, 3);
    return {
      of: of && [of.nx, of.ny, of.su, of.sv, of.pos.map(p => p.x + "," + p.y).join(" ")],
      pa: pa && [pa.nx, pa.ny, pa.su, pa.sv],
      el: el && [el.pos.length, el.pos.every(p => plDentro(p.x, p.y, L))],
      rot: rot && [rot.nx * rot.ny, Math.round(rot.su * 100), Math.round(rot.sv * 100), Math.round(rot.ang)]
    };
  })()`);
    ok(
      M.of && M.of[0] === 3 && M.of[1] === 2 && M.of[2] === 2 && M.of[3] === 2 && M.of[4] === "1,1 3,1 5,1 1,3 3,3 5,3",
      `oficina 6 × 4 con 6: matriz 3 × 2 cada 2 m, a 1 m de las paredes (${M.of})`
    );
    ok(
      M.pa && M.pa[0] === 4 && M.pa[1] === 1 && M.pa[2] === 2.5,
      `pasadizo 10 × 2 con 2: la separación máxima pide 4 en fila cada 2.5 m (${M.pa})`
    );
    ok(M.el && M.el[0] >= 5 && M.el[1], `ambiente en L: todas dentro y al menos las pedidas (${M.el})`);
    ok(
      M.rot && M.rot[0] === 6 && M.rot[1] === 200 && M.rot[2] === 200 && Math.abs(M.rot[3]) === 30,
      `ambiente girado 30°: la matriz se alinea con sus muros (${M.rot})`
    );
    // En el plano: una oficina sin luminarias y una sala con una
    const R = await J(`(() => {
    const X = ${OX}, Y = ${OY}, u = 1 / EPL.f, D = dsD();
    D.lums = [{ id: "L1", n: "Panel LED", w: 40, lm: 4000 }];
    dsAgregar({ t: "lin", c: true, capa: "E-AREAS", pts: [X, Y, X + 6 * u, Y, X + 6 * u, Y + 4 * u, X, Y + 4 * u], ar: { tp: "tech", n: "Oficina auto", amb: "ofi2" } });
    dsAgregar({ t: "lin", c: true, capa: "E-AREAS", pts: [X + 8 * u, Y, X + 13 * u, Y, X + 13 * u, Y + 4 * u, X + 8 * u, Y + 4 * u], ar: { tp: "tech", n: "Sala auto", amb: "ofi2" } });
    dsAgregar({ t: "sim", k: "luz", x: X + 9 * u, y: Y + u, r: 0, capa: "E-ALUMBRADO", lt: "L1" });
    edCambio();
    return { n0: D.els.length };
  })()`);
    const area = nom => `ilCalc().areas.find(a => a.nom === ${JSON.stringify(nom)})`,
      nLum = "dsD().els.filter(e => e.t === 'sim' && e.lt === 'L1').length";
    await esperar(700);
    await ev("ilAbrir(); 1");
    await clic('#amPaneCal [data-il="auto"]');
    ok(
      !(await J("$('lcDlg').hidden")) && (await J("$('ambDlg').hidden")),
      "«Colocar luminarias» abre su ventana desde el cálculo"
    );
    const of = await J(area("Oficina auto")),
      filas = await J(
        "[...document.querySelectorAll('#lcDlg .lc-fila')].map(f => [f.querySelector('[data-lc-si]')?.checked, f.textContent])"
      );
    const fo = filas.find(f => /Oficina auto/.test(f[1])),
      fs = filas.find(f => /Sala auto/.test(f[1]));
    ok(fo && fo[0] && /3 × 2/.test(fo[1]), "la oficina sin luminarias viene marcada con su matriz 3 × 2");
    ok(fs && !fs[0] && /ya tiene/.test(fs[1]), "la sala que ya tiene luminarias no se toca (solo ambientes sin)");
    // Vista previa: la línea de comandos pregunta; N vuelve a la ventana
    await clic('#lcDlg [data-lc="ver"]');
    ok(
      (await J("$('lcDlg').hidden")) &&
        /¿Colocar 6 luminarias/.test(await ev("$('plCmdL').textContent")) &&
        (await J("LC.vista.length")) >= 1,
      "la vista previa cierra la ventana y pregunta en la línea de comandos"
    );
    await ev("LC.pedido('N'); 1");
    ok(!(await J("$('lcDlg').hidden")) && (await J(nLum)) === 1, "con N vuelve a la ventana sin colocar nada");
    // Colocar: la oficina cumple; el diseño vuelve al cálculo
    await clic('#lcDlg [data-lc="colocar"]');
    const of2 = await J(area("Oficina auto"));
    ok(
      (await J(nLum)) === 7 && of2.n === 6 && of2.estado === "ok" && of.estado === "sinLum",
      `colocadas las 6 de la oficina: cumple (${Math.round(of2.EmR)} lx)`
    );
    ok(
      (await J("$('lcDlg').hidden")) && !(await J("$('ambDlg').hidden")) && (await J("AM_TAB")) === "cal",
      "al colocar se vuelve al cálculo de iluminación"
    );
    // Ctrl+Z deshace todo de una vez
    await ev("edHist(-1); 1");
    ok((await J(nLum)) === 1 && (await J(area("Oficina auto"))).n === 0, "deshacer quita todas las colocadas");
    // «Todos»: reemplaza la que tiene la sala por su matriz
    await ev("lcAbrir(); $('lcModo').value = 'todos'; LC.render(); 1");
    await clic('#lcDlg [data-lc="colocar"]');
    const sa = await J(area("Sala auto"));
    ok(
      sa.n >= sa.N && sa.N > 1 && (await J(nLum)) === 6 + sa.n,
      `«Todos» reemplaza la luminaria de la sala por su matriz (${sa.n})`
    );
    ok((await J("dsD().els.length")) === R.n0 - 1 + 6 + sa.n, "la luminaria que tenía la sala se quitó");
    // Separación máxima del tipo de luminaria: se elige (haz cerrado 1.0) o se escribe otro valor
    await ev("ambCerrar(); lumAbrir(); 1");
    const sepTxt = await ev(
      "[...document.querySelector('#luLista [data-lu-k=sepT]').options].map(o => o.textContent).join('|')"
    );
    ok(
      /Del proyecto · 1.5\|Haz abierto · 1.5\|Haz medio · 1.2\|Haz cerrado · 1.0\|Otro valor/.test(sepTxt),
      `Tipos de luminaria: separación máxima del proyecto, usual u otra (${sepTxt})`
    );
    await poner("#luLista [data-lu-k=sepT]", "1");
    const rs = () => J(`lcPropuesta().find(x => x.a.nom === "Oficina auto").rs`);
    ok((await J("dsD().lums[0].sep")) === 1 && (await rs()) === 1, "con «Haz cerrado» se coloca con 1.0 × altura útil");
    await poner("#luLista [data-lu-k=sepT]", "otro");
    ok(
      !!(await J("document.querySelector('#luLista [data-lu-k=sep]')")),
      "«Otro valor» muestra el número para escribir"
    );
    await poner("#luLista [data-lu-k=sep]", "0.8");
    ok(
      (await J("dsD().lums[0].sep")) === 0.8 &&
        (await rs()) === 0.8 &&
        (await J("document.querySelector('#luLista [data-lu-k=sepT]').value")) === "otro",
      "el valor escrito (0.8) queda en el tipo"
    );
    await poner("#luLista [data-lu-k=sepT]", "");
    ok(!(await J("'sep' in dsD().lums[0]")) && (await rs()) === 1.5, "«Del proyecto» vuelve al valor de Parámetros");
    await ev("lumCerrar(); $('lcModo').value = 'sin'; ambCerrar(); 1");
    await clic('[data-ed="cancelar"]');
    await ev(
      "document.querySelector('.welcome:not([hidden]) .vw-btn.def, .welcome:not([hidden]) .btn:not(.sec)')?.click(); 1"
    );
  });

  prueba("Colocar tomacorrientes: reglas del CNE 150-702, puertas, vista previa y deshacer", async ok => {
    await ejemplo("uni");
    await abrirPlano();
    await ev("document.body.classList.remove('sin-acceso'); $('acceso').hidden = true; 1");
    // Las reglas, en metros (f = 1), sobre ambientes rectangulares
    const T = await J(`(() => {
    const r = (w, h) => [0, 0, w, 0, w, h, 0, h],
      t = (pts, amb, pu = [], m2 = 0) => ctTomas(pts, CT_REGLA[amb], pu, 1, 0, m2),
      // Dormitorio 4 × 4.5 con la puerta (hoja de 0.9 m) en la esquina de abajo a la izquierda
      pu = [{ x: 0.1, y: 0, r: 0.9 }],
      d = t(r(4, 4.5), "dorm", pu),
      lejos = d.pos.every(p => Math.hypot(p.x - 0.1, p.y) >= 0.9 + 0.15 - 1e-6),
      pegados = d.pos.every(p => Math.min(Math.abs(p.x), Math.abs(p.x - 4), Math.abs(p.y), Math.abs(p.y - 4.5)) < 1e-6),
      dentro = d.pos.every(p => plDentro(p.x + p.nx * 0.1, p.y + p.ny * 0.1, r(4, 4.5)));
    return {
      dorm: [d.pos.length, +d.util.toFixed(2), +d.hueco.toFixed(2), lejos, pegados, dentro],
      sinPuerta: t(r(4, 4.5), "dorm").pos.length,
      coc: t(r(4, 3), "coc").pos.length,
      gar: t(r(6, 5), "gar", [], 30).pos.length,
      pas: t(r(10, 1.2), "pas").pos.length,
      bano: t(r(2, 1.5), "bano").pos.length,
      arm: t(r(2, 1), "arm").pos.length,
      corto: t([0, 0, 0.8, 0, 0.8, 0.8, 0, 0.8], "bano", [{ x: 0.4, y: 0, r: 0.7 }]).pos.length
    };
  })()`);
    ok(
      T.dorm[0] === 4 && T.dorm[1] === 14.8 && T.dorm[2] <= 2 && T.dorm[3] && T.dorm[4] && T.dorm[5],
      `dormitorio 4 × 4.5 con puerta: 4 en 14.80 m de pared útil (sin 1.15 m abajo y 1.05 m a la izquierda), ningún punto a más de 2 m (${T.dorm[2]}), lejos de la puerta, pegados al muro y mirando adentro`
    );
    ok(T.sinPuerta === 5, `sin puerta, todo el contorno (17 m): 5 (${T.sinPuerta})`);
    ok(T.coc === 4, `cocina 4 × 3: 3 en el mostrador (cada 1.80 m) y 1 del refrigerador (${T.coc})`);
    ok(T.gar === 2 && T.pas === 2, `garaje de 30 m²: 2 espacios (${T.gar}); pasadizo de 10 m: 2 (${T.pas})`);
    ok(T.bano === 1 && T.arm === 0 && T.corto === 0, "baño: 1; clóset: ninguno; sin pared de 0.90 m: ninguno");
    ok(
      (await J("ctReglaTxt({ ...CT_PUBLICO })")) === "1 cada 10 m" &&
        (await J(
          "(() => { const m = MODE; MODE = 'multi'; const r = ctRegla({ amb: 'pas' }).r; MODE = m; return r; })()"
        )) === "150-700(12)",
      "pasadizo de uso público de un edificio: uno doble cada 10 m, 150-700(12)"
    );
    // En el plano: un dormitorio sin tomacorrientes, una sala con uno, una terraza y una oficina (no es vivienda)
    await J(`(() => {
    const X = ${OX}, Y = ${OY}, u = 1 / EPL.f, rc = (x0, y0, w, h, n, amb) => dsAgregar({ t: "lin", c: true, capa: "E-AREAS", pts: [X + x0 * u, Y + y0 * u, X + (x0 + w) * u, Y + y0 * u, X + (x0 + w) * u, Y + (y0 + h) * u, X + x0 * u, Y + (y0 + h) * u], ar: { tp: "tech", n, amb } });
    rc(0, 0, 4, 4.5, "Dorm auto", "dorm");
    rc(5, 0, 4, 3, "Sala auto", "sala");
    rc(10, 0, 3, 2, "Terraza auto", "terr");
    rc(14, 0, 4, 4, "Oficina auto", "ofi2");
    dsAgregar({ t: "sim", k: "toma", x: X + 5 * u, y: Y + 1.5 * u, r: 0, capa: "E-TOMACORRIENTES" });
    edCambio();
    return 1;
  })()`);
    await esperar(700);
    const nTo = "dsD().els.filter(ctEsToma).length",
      fila = nom => `ctPropuesta().find(x => x.nom === ${JSON.stringify(nom)})`;
    await ev("ambAbrir(); 1");
    await clic('#ambDlg [data-am="tomas"]');
    ok(
      !(await J("$('ctDlg').hidden")) && (await J("$('ambDlg').hidden")),
      "«Colocar tomacorrientes» abre su ventana desde Ambientes"
    );
    const F = await J(
      "[...document.querySelectorAll('#ctLista .ct-fila')].slice(1).map(f => [f.querySelector('[data-ct-si]').checked, f.textContent])"
    );
    const fx = n => F.find(f => f[1].includes(n)) || [false, ""];
    ok(
      fx("Dorm auto")[0] && /150-702\(3\)/.test(fx("Dorm auto")[1]),
      "el dormitorio viene marcado con su regla 150-702(3)"
    );
    ok(!fx("Sala auto")[0] && /ya tiene 1/.test(fx("Sala auto")[1]), "la sala que ya tiene uno no se toca");
    ok(
      fx("Terraza auto")[0] && (await J(`${fila("Terraza auto")}.k`)) === "tomaPA",
      "la terraza lleva el tomacorriente a prueba de agua (150-702(4))"
    );
    ok(!fx("Oficina auto")[0] && /no es de vivienda/.test(fx("Oficina auto")[1]), "la oficina queda a criterio");
    // Vista previa; N vuelve a la ventana
    await clic('#ctDlg [data-ct="ver"]');
    const n = await J("CT.vista.reduce((s, x) => s + x.n, 0)");
    ok(
      (await J("$('ctDlg').hidden")) &&
        new RegExp(`¿Colocar ${n} tomacorrientes`).test(await ev("$('plCmdL').textContent")),
      "la vista previa pregunta en la línea de comandos"
    );
    await ev("CT.pedido('N'); 1");
    ok(!(await J("$('ctDlg').hidden")) && (await J(nTo)) === 1, "con N vuelve a la ventana sin colocar nada");
    // Colocar y volver a Ambientes; Ctrl+Z quita todo
    await clic('#ctDlg [data-ct="colocar"]');
    ok((await J(nTo)) === 1 + n && n >= 6, `colocados ${n} tomacorrientes`);
    ok(
      (await J("$('ctDlg').hidden")) && !(await J("$('ambDlg').hidden")) && (await J("AM_TAB")) === "amb",
      "al colocar se vuelve a Ambientes"
    );
    ok(
      (await J("dsD().els.filter(e => e.k === 'tomaPA').length")) === 1 &&
        (await J(`${fila("Dorm auto")}.ids.length`)) === (await J(`${fila("Dorm auto")}.n`)),
      "el dormitorio quedó con los suyos y la terraza con 1 a prueba de agua"
    );
    await ev("edHist(-1); 1");
    ok((await J(nTo)) === 1, "deshacer quita todos los colocados");
    // «Todos» reemplaza el de la sala
    await ev("ambCerrar(); ctAbrir(); $('ctModo').value = 'todos'; CT.render(); 1");
    const sa = await J(`${fila("Sala auto")}.n`);
    await clic('#ctDlg [data-ct="colocar"]');
    ok(
      (await J(`${fila("Sala auto")}.ids.length`)) === sa && sa >= 3,
      `«Todos» reemplaza el tomacorriente de la sala por los que pide la regla (${sa})`
    );
    await ev("$('ctModo').value = 'sin'; ambCerrar(); 1");
    await clic('[data-ed="cancelar"]');
    await ev(
      "document.querySelector('.welcome:not([hidden]) .vw-btn.def, .welcome:not([hidden]) .btn:not(.sec)')?.click(); 1"
    );
  });

  prueba(
    "Colocar interruptores: junto a la puerta, letras, escalera de tres vías y baño (170-326, 170-328)",
    async ok => {
      await ejemplo("uni");
      await abrirPlano();
      await ev("document.body.classList.remove('sin-acceso'); $('acceso').hidden = true; 1");
      /* En el plano (m): dormitorio, baño con ducha y escalera, con sus puertas hacia el pasadizo (muro de 0.20 m);
       el pasadizo ya tiene su interruptor. Cada puerta: bisagra en el borde del ambiente, hoja de 0.80 m cerrada a
       lo largo del muro y abierta hacia adentro */
      await J(`(() => {
    const X = ${OX}, Y = ${OY}, u = 1 / EPL.f, D = dsD(),
      P = (x, y) => [X + x * u, Y + y * u],
      rc = (x0, y0, x1, y1, n, amb) => dsAgregar({ t: "lin", c: true, capa: "E-AREAS", pts: [...P(x0, y0), ...P(x1, y0), ...P(x1, y1), ...P(x0, y1)], ar: { tp: "tech", n, amb } }),
      puerta = (hx, hy, e) => {
        const p = [];
        for (let i = 0; i <= 8; i++) {
          const a = (-Math.PI / 2) * (i / 8);
          p.push(...P(hx + 0.8 * Math.cos(a), hy + 0.8 * Math.sin(a)));
        }
        PL_MOD.trazos.push({ ent: "ARC", capa: "A-PUERTAS", p, e });
      };
    D.lums = [{ id: "L1", n: "Panel LED", w: 40, lm: 4000 }];
    rc(0, 0, 4, 4.5, "Dorm int", "dorm");
    rc(4.2, 2.7, 6.2, 4.5, "Baño int", "bano");
    rc(7, 0, 9, 4.5, "Esc int", "esc");
    rc(0, 4.7, 9, 6, "Pas int", "pas");
    puerta(0.3, 4.5, 990001);
    puerta(4.4, 4.5, 990002);
    puerta(7.2, 4.5, 990003);
    PL_MOD.trazos.push({ ent: "LINE", capa: "A-DUCHA", p: [...P(5.4, 3.8), ...P(6.1, 4.4)], e: 990004 });
    const luz = (x, y, enc) => dsAgregar({ t: "sim", k: "luz", x: X + x * u, y: Y + y * u, r: 0, capa: "E-ALUMBRADO", lt: "L1", ...(enc ? { enc } : {}) });
    luz(2, 2, "c");
    luz(5.2, 3.2);
    luz(8, 2);
    luz(4, 5.3, "a");
    dsAgregar({ t: "sim", k: "int", x: X + 1 * u, y: Y + 5.9 * u, r: 0, capa: "E-ALUMBRADO", enc: "a" });
    edCambio();
    return 1;
  })()`);
      await esperar(700);
      const fila = nom => `itPropuesta().find(x => x.nom === ${JSON.stringify(nom)})`,
        enM = nom =>
          J(
            `(() => { const x = ${fila(nom)}, u = 1 / EPL.f; return x && x.P && [+((x.P.x - ${OX}) / u).toFixed(2), +((x.P.y - ${OY}) / u).toFixed(2)]; })()`
          ),
        nInt = "dsD().els.filter(dsEsInt).length";
      await ev("ambAbrir(); 1");
      await clic('#ambDlg [data-am="ints"]');
      ok(
        !(await J("$('itDlg').hidden")) && (await J("$('ambDlg').hidden")),
        "«Colocar interruptores» abre su ventana desde Ambientes"
      );
      const F = await J(
        "[...document.querySelectorAll('#itLista .it-fila')].slice(1).map(f => [f.querySelector('[data-it-si]').checked, f.textContent])"
      );
      const fx = n => F.find(f => f[1].startsWith(n)) || [false, ""];
      ok(
        fx("Dorm int")[0] && fx("Baño int")[0] && fx("Esc int")[0] && /Pas int/.test(fx("Dorm int")[1]),
        "dormitorio, baño y escalera vienen marcados, con su puerta hacia el pasadizo"
      );
      ok(!fx("Pas int")[0] && /ya tiene 1/.test(fx("Pas int")[1]), "el pasadizo que ya tiene interruptor no se toca");
      const pd = await enM("Dorm int");
      ok(
        pd && pd[0] === 1.25 && pd[1] === 4.5 && (await J(`${fila("Dorm int")}.letra`)) === "c",
        `dormitorio: del lado de la manija, a 0.15 m del vano (${pd}), con la letra que ya tenían sus luminarias (c)`
      );
      const pb = await enM("Baño int");
      ok(
        (await J(`${fila("Baño int")}.fuera`)) && pb && pb[1] === 4.7 && /170-326/.test(fx("Baño int")[1]),
        `baño con ducha junto a la puerta: el interruptor va por fuera, en el pasadizo (${pb}), 170-326(3)`
      );
      ok(
        (await J(`${fila("Esc int")}.k`)) === "int3" && /170-328\(1\)/.test(fx("Esc int")[1]),
        "escalera: interruptor de tres vías, 170-328(1)"
      );
      const le = await J("itPropuesta().filter(x => x.si).map(x => x.letra)");
      ok(
        new Set(le).size === le.length && !le.includes("a"),
        `letras distintas y sin repetir la del pasadizo (${le.join(", ")})`
      );
      // Vista previa; N vuelve a la ventana
      await clic('#itDlg [data-it="ver"]');
      ok(
        (await J("$('itDlg').hidden")) && /¿Colocar 3 interruptores/.test(await ev("$('plCmdL').textContent")),
        "la vista previa pregunta en la línea de comandos"
      );
      await ev("IT.pedido('N'); 1");
      ok(!(await J("$('itDlg').hidden")) && (await J(nInt)) === 1, "con N vuelve a la ventana sin colocar nada");
      // Colocar: los interruptores y las luminarias quedan con la misma letra; Ctrl+Z quita todo
      const antes = await J("itPropuesta().filter(x => x.si).map(x => [x.letra, x.lums])");
      await clic('#itDlg [data-it="colocar"]');
      ok((await J(nInt)) === 4, "colocados 3 interruptores");
      ok(
        await J(`(() => {
      const D = dsD();
      return ${JSON.stringify(antes)}.every(([l, lums]) => {
        return lums.every(id => D.els.find(e => e.id === id).enc === l) && D.els.some(e => dsEsInt(e) && e.enc === l);
      }) && D.els.filter(e => e.k === "int3").length === 1;
    })()`),
        "cada luminaria quedó con la letra de su interruptor; uno de tres vías en la escalera"
      );
      ok((await J("$('itDlg').hidden")) && !(await J("$('ambDlg').hidden")), "al colocar se vuelve a Ambientes");
      await ev("edHist(-1); 1");
      ok((await J(nInt)) === 1, "deshacer quita todos los colocados");
      await ev("PL_MOD.trazos = PL_MOD.trazos.filter(t => !(t.e >= 990001 && t.e <= 990004)); ambCerrar(); 1");
      await clic('[data-ed="cancelar"]');
      await ev(
        "document.querySelector('.welcome:not([hidden]) .vw-btn.def, .welcome:not([hidden]) .btn:not(.sec)')?.click(); 1"
      );
    }
  );
  prueba(
    "Asignar circuitos: Regla 070-3000, cocina, lavandería, carga especial, interruptores y deshacer",
    async ok => {
      await ejemplo("uni");
      await abrirPlano();
      await ev("document.body.classList.remove('sin-acceso'); $('acceso').hidden = true; 1");
      // Tablero TG; sala, cocina, lavandería (con terma) y dormitorio; luminarias de 600 W (alumbrado según la carga:
      // hasta el 80 % de 16 A, 2534 W con fp 0.9)
      await J(`(() => {
    const X = ${OX}, Y = ${OY}, u = 1 / EPL.f, D = dsD(),
      P = (x, y) => [X + x * u, Y + y * u],
      rc = (x0, y0, x1, y1, n, amb) => dsAgregar({ t: "lin", c: true, capa: "E-AREAS", pts: [...P(x0, y0), ...P(x1, y0), ...P(x1, y1), ...P(x0, y1)], ar: { tp: "tech", n, amb } }),
      s = (k, x, y, o = {}) => dsAgregar({ t: "sim", k, x: X + x * u, y: Y + y * u, r: 0, capa: DS_SIS[DS_CAT[k].s].capa, ...o });
    D.lums = [{ id: "L1", n: "Panel LED", w: 600, lm: 4000 }];
    s("tab", 5.5, 4.5, { nom: "TG" });
    rc(0, 0, 5, 4, "Sala ac", "sala");
    rc(6, 0, 9, 4, "Cocina ac", "coc");
    rc(10, 0, 12, 3, "Lavandería ac", "lav");
    rc(0, 5, 4, 9, "Dorm ac", "dorm");
    [[1, 1], [2.5, 2], [4, 3]].forEach(([x, y]) => s("luz", x, y, { lt: "L1", enc: "a" }));
    [[7, 1], [8, 3]].forEach(([x, y]) => s("luz", x, y, { lt: "L1" }));
    s("luz", 11, 1.5, { lt: "L1" });
    [[1, 6], [3, 8]].forEach(([x, y]) => s("luz", x, y, { lt: "L1" }));
    [[0.1, 1], [0.1, 3], [4.9, 1], [2, 3.9]].forEach(([x, y]) => s("toma", x, y));
    [[6.1, 1], [6.1, 3], [8.9, 2]].forEach(([x, y]) => s("toma", x, y));
    s("toma", 10.1, 1);
    [[0.1, 6], [3.9, 6], [2, 8.9]].forEach(([x, y]) => s("toma", x, y));
    s("terma", 11.5, 2.5);
    s("int", 4.8, 3.8, { enc: "a" });
    edCambio();
    return 1;
  })()`);
      await esperar(700);
      await ev("ambAbrir(); 1");
      await clic('#ambDlg [data-am="circ"]');
      ok(
        !(await J("$('acDlg').hidden")) && (await J("$('ambDlg').hidden")),
        "«Asignar circuitos» abre su ventana desde Ambientes"
      );
      const L = await J(`(() => {
      const D = dsD(), por = new Map(D.els.map(e => [e.id, e])), amb = e => (D.els.find(a => a.ar && plDentro(e.x, e.y, a.pts)) || { ar: {} }).ar.n;
      return acPropuesta().map(x => ({ cir: x.cir, tipo: x.tipo, ct: x.ct, n: x.els.length, P: x.P, amb: [...new Set(x.els.map(id => amb(por.get(id))))] }));
    })()`);
      const al = L.filter(x => x.tipo === "al"),
        lim = await J("0.8 * ctx(estado()).alItm * SIST.mono220.V * ctx(estado()).fp");
      ok(
        al.length === 3 && al.every(x => x.P <= lim + 1e-6) && al.reduce((s, x) => s + x.n, 0) === 8,
        `alumbrado de 4800 W en 3 circuitos, cada uno hasta el 80 % del ITM (${al.map(x => x.P).join(", ")} W ≤ ${Math.round(lim)} W)`
      );
      const amb = al.flatMap(x => x.amb);
      ok(
        new Set(amb).size === amb.length,
        `ningún ambiente partido entre circuitos de alumbrado (${al.map(x => x.amb.join("+")).join(" | ")})`
      );
      const ti = t => L.filter(x => x.tipo === t);
      ok(
        ti("tg").length === 1 && ti("tg")[0].n === 7 && ti("coc").length === 1 && ti("coc")[0].ct === "tc",
        "tomacorrientes de sala y dormitorio en un circuito (7 ≤ 12); los de la cocina en el suyo"
      );
      ok(
        ti("lav").length === 1 && ti("lav")[0].n === 1 && ti("esp").length === 1,
        "lavandería en su propio circuito (150-704(7)) y la terma en uno solo"
      );
      ok(
        L.map(x => x.cir).join(" ") === "C-1 C-2 C-3 C-4 C-5 C-6 C-7",
        `circuitos numerados en orden: alumbrado, tomacorrientes, cocina, lavandería y carga especial (${L.map(x => x.cir + ":" + x.tipo).join(" ")})`
      );
      // Vista previa; N vuelve a la ventana
      await clic('#acDlg [data-ac="ver"]');
      ok(
        (await J("$('acDlg').hidden")) && /¿Asignar 7 circuitos/.test(await ev("$('plCmdL').textContent")),
        "la vista previa pregunta en la línea de comandos"
      );
      await ev("ASC.pedido('N'); 1");
      ok(
        !(await J("$('acDlg').hidden")) && (await J("dsD().els.filter(e => e.cir).length")) === 0,
        "con N vuelve a la ventana sin asignar nada"
      );
      await clic('#acDlg [data-ac="colocar"]');
      const T = await J(`(() => {
      const D = dsD(), tb = D.els.find(e => e.k === "tab"), it = D.els.find(e => e.k === "int"),
        lu = D.els.find(e => e.k === "luz" && e.enc === "a");
      return { nc: tb.nc, ct: (tb.ct || []).join(","), cd: tb.cd || [], sin: D.els.filter(e => dsClase(e) && e.k !== "tab" && !e.cir).length,
        int: it.cir === lu.cir && it.tab === tb.id };
    })()`);
      ok(
        T.nc === 7 && T.ct === "al,al,al,tg,tc,tc,esp" && T.sin === 0,
        `el tablero queda con 7 circuitos y sus tipos (${T.ct}); ninguna salida sin circuito`
      );
      ok(T.cd.some(d => /^Sala ac/i.test(d)) && T.cd[6] === "Terma eléctrica", `descripciones: ${T.cd.join(" | ")}`);
      ok(T.int, "el interruptor toma el circuito de las luminarias de su letra");
      ok((await J("$('acDlg').hidden")) && !(await J("$('ambDlg').hidden")), "al asignar se vuelve a Ambientes");
      await ev("ambCerrar(); acAbrir(); 1");
      ok(
        /No hay salidas sin circuito/.test(await ev("$('acLista').textContent")),
        "con todo asignado no queda nada que repartir"
      );
      await ev("ASC.cerrar(false); edHist(-1); 1");
      ok(
        (await J("dsD().els.filter(e => e.cir).length")) === 0 &&
          !(await J("dsD().els.find(e => e.k === 'tab').nc || 0")),
        "deshacer quita los circuitos de las salidas y del tablero"
      );
      await clic('[data-ed="cancelar"]');
      await ev(
        "document.querySelector('.welcome:not([hidden]) .vw-btn.def, .welcome:not([hidden]) .btn:not(.sec)')?.click(); 1"
      );
    }
  );
  prueba(
    "Trazar tuberías: árbol desde el tablero, interruptor desde su luminaria, piso y techo, montante entre plantas",
    async ok => {
      await ejemplo("uni");
      await abrirPlano();
      await ev("document.body.classList.remove('sin-acceso'); $('acceso').hidden = true; 1");
      // Dos plantas; TG en la primera con C-1 (alumbrado: dos luminarias, su interruptor y una luminaria en la segunda
      // planta) y C-2 (dos tomacorrientes)
      await J(`(() => {
    const X = ${OX}, Y = ${OY}, u = 1 / EPL.f, D = dsD(),
      s = (k, x, y, o = {}) => dsAgregar({ t: "sim", k, x: X + x * u, y: Y + y * u, r: 0, capa: DS_SIS[DS_CAT[k].s].capa, ...o });
    EPL.plantas = [{ n: "1er piso", x0: X - u, y0: Y - u, x1: X + 11 * u, y1: Y + 8 * u }, { n: "2do piso", x0: X + 12 * u, y0: Y - u, x1: X + 24 * u, y1: Y + 8 * u }];
    plPreparar();
    const tb = s("tab", 1, 1, { nom: "TG", nc: 2, ct: ["al", "tg"] }), c1 = { tab: tb.id, cir: "C-1" }, c2 = { tab: tb.id, cir: "C-2" };
    s("luz", 3, 3, { ...c1, enc: "a" });
    s("luz", 7, 3, { ...c1, enc: "b" });
    s("int", 7, 6, { ...c1, enc: "a" });
    s("luz", 16, 3, { ...c1, enc: "a" });
    s("toma", 4, 0.2, c2);
    s("toma", 8, 0.2, c2);
    edCambio();
    return 1;
  })()`);
      await esperar(700);
      await ev("ambAbrir(); 1");
      await clic('#ambDlg [data-am="tubs"]');
      ok(
        !(await J("$('tuDlg').hidden")) && (await J("$('ambDlg').hidden")),
        "«Trazar tuberías» abre su ventana desde Ambientes"
      );
      const fila = c => `tuPropuesta().find(x => x.cir === "${c}")`;
      ok(
        (await J(`${fila("C-1")}.falta`)) === 1 &&
          /falta el montante a 2do piso/.test(await ev("$('tuLista').textContent")),
        "sin montante, la luminaria de la otra planta queda sin tubería y la fila lo avisa"
      );
      // Montante entre las dos plantas
      await J(`(() => {
    const X = ${OX}, Y = ${OY}, u = 1 / EPL.f,
      a = dsAgregar({ t: "sim", k: "subida", x: X + 9 * u, y: Y + 5 * u, r: 0, capa: "E-DIBUJO" }),
      b = dsAgregar({ t: "sim", k: "bajada", x: X + 21 * u, y: Y + 5 * u, r: 0, capa: "E-DIBUJO" });
    dpEnlazar(a, b);
    edCambio(); TU.render();
    return 1;
  })()`);
      const R = await J(`(() => {
      const D = dsD(), por = new Map(D.els.map(e => [e.id, e])), tb = D.els.find(e => e.k === "tab");
      return tuPropuesta().map(x => ({ cir: x.cir, n: x.segs.length, falta: x.falta, piso: x.piso,
        desdeTab: x.segs.filter(s => s.c0 === tb.id).length,
        mon: x.segs.filter(s => ["subida", "bajada"].includes((por.get(s.c0) || por.get(s.c1) || {}).k) || ["subida", "bajada"].includes((por.get(s.c1) || {}).k)).length,
        int: x.segs.filter(s => (por.get(s.c1) || {}).k === "int").map(s => por.get(s.c0).enc) }));
    })()`);
      const [r1, r2] = R;
      ok(
        r1.falta === 0 && r1.n === 5 && r1.desdeTab === 1 && r1.mon === 2,
        `alumbrado: 5 tuberías, una sola desde el tablero, por el montante a la otra planta (${JSON.stringify(r1)})`
      );
      ok(
        r1.int.length === 1 && r1.int[0] === "a" && !r1.piso,
        "el interruptor sale de la luminaria de su letra; alumbrado por el techo"
      );
      ok(r2.n === 2 && r2.desdeTab === 1 && r2.piso, "tomacorrientes: 2 tuberías por el piso desde el tablero");
      // Vista previa y trazado
      await clic('#tuDlg [data-tu="ver"]');
      ok(
        /¿Trazar 2 circuitos/.test(await ev("$('plCmdL').textContent")),
        "la vista previa pregunta en la línea de comandos"
      );
      await ev("TU.pedido('N'); 1");
      await clic('#tuDlg [data-tu="colocar"]');
      const T = await J(`(() => {
      const D = dsD(), t = D.els.filter(e => e.t === "tub"),
        r = planoCalc({ f: EPL.f, plantas: EPL.plantas, dis: D }, ctx(estado()), { al_p: 100, tg_p: 180, tc_p: 180, hEnt: 3.1 });
      return { n: t.length, conCir: t.every(e => e.tab && e.cir && e.c0 && e.c1), piso: t.filter(e => e.modo === "piso").length,
        cond: t.every(e => e.cond && e.condA), sin: r.avisos.filter(a => /sin recorrido/.test(a.m)).map(a => a.m) };
    })()`);
      ok(
        T.n === 7 && T.conCir && T.piso === 2,
        `7 tuberías con su tablero, su circuito y conectadas a sus dos extremos (${T.n})`
      );
      ok(T.cond, "con sus conductores automáticos");
      ok(
        !T.sin.length,
        `el cálculo encuentra el recorrido de todas las salidas, también la de la otra planta${T.sin.length ? ": " + T.sin.join(" | ") : ""}`
      );
      await ev("ambCerrar(); tuAbrir(); 1");
      ok(
        /ya tiene/.test(await ev("$('tuLista').textContent")),
        "los circuitos con tuberías no se tocan en «Circuitos sin tuberías»"
      );
      await ev("TU.cerrar(false); edHist(-1); 1");
      ok((await J("dsD().els.filter(e => e.t === 'tub').length")) === 0, "deshacer quita todas las tuberías trazadas");
      await clic('[data-ed="cancelar"]');
      await ev(
        "document.querySelector('.welcome:not([hidden]) .vw-btn.def, .welcome:not([hidden]) .btn:not(.sec)')?.click(); 1"
      );
    }
  );
  prueba("Editor de diseño: la tubería llega justo al dibujo de cada artefacto (sin espacio)", async ok => {
    await ejemplo("uni");
    await abrirPlano();
    // Para cada símbolo (y girado), una tubería que llega desde lejos: su punta debe quedar sobre el dibujo
    const R = await J(`(() => {
    const dSeg = (x, y, a, b, c, d) => { const ex = c - a, ey = d - b, L = ex * ex + ey * ey || 1, s = Math.max(0, Math.min(1, ((x - a) * ex + (y - b) * ey) / L)); return Math.hypot(x - a - s * ex, y - b - s * ey); };
    const dist = (k, x, y) => { let m = Infinity; dsPrims(k).forEach(p => { const a = p.a;
      if (p.t === "l") m = Math.min(m, dSeg(x, y, ...a));
      else if (p.t === "c") m = Math.min(m, Math.abs(Math.hypot(x - a[0], y - a[1]) - a[2]));
      else if (p.t === "e") for (let i = 0; i < 720; i++) { const q = i * Math.PI / 360; m = Math.min(m, Math.hypot(x - a[0] - a[2] * Math.cos(q), y - a[1] - a[3] * Math.sin(q))); }
      else if (p.t === "r") { const [x0, y0, w, h] = a; m = Math.min(m, dSeg(x, y, x0, y0, x0 + w, y0), dSeg(x, y, x0 + w, y0, x0 + w, y0 + h), dSeg(x, y, x0 + w, y0 + h, x0, y0 + h), dSeg(x, y, x0, y0 + h, x0, y0)); }
      else if (p.t === "p") for (let i = 0; i + 1 < a.length; i += 2) { const j = i + 2 < a.length - 1 ? i + 2 : 0; m = Math.min(m, dSeg(x, y, a[i], a[i + 1], a[j], a[j + 1])); }
      else if (p.t === "t" && !dsEsLetra(k, p)) { const w = a[2] * 0.6 * p.tx.length, h = a[2] * 0.8, x0 = p.an === "middle" ? a[0] - w / 2 : a[0], y0 = a[1] - h; m = Math.min(m, dSeg(x, y, x0, y0, x0 + w, y0), dSeg(x, y, x0 + w, y0, x0 + w, y0 + h), dSeg(x, y, x0 + w, y0 + h, x0, y0 + h), dSeg(x, y, x0, y0 + h, x0, y0)); } }); return m; };
    const out = [];
    ["int", "int3", "conm", "toma", "luz", "braq", "aire", "tomaMult", "telTV", "posLuz", "subida"].forEach((k, i) => [0, 37].forEach(r => {
      const s = dsAgregar({ t: "sim", k, x: ${OX} + 1 + (i % 6) * 1.5, y: ${OY} + 2 + Math.floor(i / 6) * 2 + (r ? 1 : 0), r, capa: "E-DIBUJO" }),
        t = dsAgregar({ t: "tub", pts: [s.x - 0.8, s.y + 0.6, s.x, s.y], c: false, modo: "techo", capa: "E-TUBERIAS-TECHO", c1: s.id });
      edCambio();
      const [a, b] = dsALocal(s, t.pts[2], t.pts[3]);
      out.push([k, r, +dist(k, a, b).toFixed(4)]);
    }));
    return out; })()`);
    const mal = R.filter(x => x[2] > 0.01);
    ok(
      !mal.length,
      `${R.length} llegadas, todas sobre el dibujo del símbolo${mal.length ? " · con espacio: " + JSON.stringify(mal) : ""}`
    );
    ok(
      R.some(x => x[0] === "int") && R.some(x => x[1] === 37),
      "incluye el interruptor (antes quedaba a 4 unidades) y símbolos girados"
    );
    await clic('[data-ed="cancelar"]');
    await ev(
      "document.querySelector('.welcome:not([hidden]) .vw-btn.def, .welcome:not([hidden]) .btn:not(.sec)')?.click(); 1"
    );
  });

  prueba(
    "Cinta Insertar: en una laptop (1366 px) el grupo Colocación se pliega en «Colocar ▾»; con espacio, completo",
    async ok => {
      await ejemplo("uni");
      await abrirPlano();
      await clic('[data-tab-e="insertar"]');
      await esperar(200);
      const g = "document.querySelector('#editor .rgrp[data-plegable]')";
      ok(
        (await J(`${g}.classList.contains('plegado')`)) &&
          (await J(
            `${g}.getBoundingClientRect().right <= document.querySelector('#editor .ed-ribbon').getBoundingClientRect().right`
          )),
        "a 1366 px el grupo se pliega y entra en la cinta"
      );
      await clic("#editor [data-edcol]");
      ok(
        (await J(`${g}.classList.contains('abierto')`)) &&
          (await J("document.querySelector('#editor [data-pl=\"lcauto\"]').getBoundingClientRect().width > 0")),
        "«Colocar ▾» abre los comandos debajo (Colocar luminarias a la vista)"
      );
      await clic('#editor [data-pl="ctauto"]');
      ok(
        !(await J(`${g}.classList.contains('abierto')`)) && !(await J("$('ctDlg').hidden")),
        "un comando del panel se ejecuta y el panel se cierra"
      );
      await ev("CT.cerrar(false); 1");
      await cdp("Emulation.setDeviceMetricsOverride", {
        width: 1920,
        height: 900,
        deviceScaleFactor: 1,
        mobile: false
      });
      await esperar(300);
      ok(!(await J(`${g}.classList.contains('plegado')`)), "a 1920 px el grupo se ve completo, como siempre");
      await cdp("Emulation.setDeviceMetricsOverride", {
        width: 1366,
        height: 768,
        deviceScaleFactor: 1,
        mobile: false
      });
      await esperar(300);
      await clic('[data-ed="cancelar"]');
      await ev(
        "document.querySelector('.welcome:not([hidden]) .vw-btn.def, .welcome:not([hidden]) .btn:not(.sec)')?.click(); 1"
      );
    }
  );

  prueba("Editor de diseño: presentación y paneles ocultos sin perder el plano ni el zoom", async ok => {
    await ejemplo("uni");
    await abrirPlano();
    const vista = () => J("({ w: plLienzo.clientWidth, h: plLienzo.clientHeight, s: PLV.s, cx: PLV.cx, cy: PLV.cy })");
    const v0 = await vista();
    await ev("edPresentar(true); 1");
    await esperar(400);
    const v1 = await vista();
    ok(
      v1.w > v0.w && v1.h >= v0.h,
      `en la presentación el plano ocupa la pantalla (${v0.w}×${v0.h} → ${v1.w}×${v1.h})`
    );
    await ev("edPresentar(false); 1");
    await esperar(400);
    const v2 = await vista();
    ok(
      v2.w === v0.w && Math.abs(v2.s / v0.s - 1) < 1e-6 && Math.abs(v2.cx - v0.cx) < 1e-6,
      `al salir vuelve el mismo tamaño y el mismo zoom (${v0.s.toFixed(3)} → ${v2.s.toFixed(3)})`
    );
    await ev("plPanel.oculto = true; plPanel(); 1");
    await esperar(400);
    const v3 = await vista(),
      der = await J("$('edProp').clientWidth");
    ok(
      v3.w > v0.w && der > 100,
      `sin el panel izquierdo, el plano se agranda y las propiedades siguen a la derecha (${v3.w}, ${der})`
    );
    await ev("plPanel.oculto = false; plPanel(); 1");
    await clic('[data-ed="cancelar"]');
    await ev(
      "document.querySelector('.welcome:not([hidden]) .vw-btn.def, .welcome:not([hidden]) .btn:not(.sec)')?.click(); 1"
    );
  });

  prueba(
    "Editor de diseño: circuito desplegable, asignar circuito, tablero del circuito y conductores automáticos",
    async ok => {
      await ejemplo("uni");
      await abrirPlano();
      // Un tablero TD-1 (el proyecto solo tiene TG) con dos luminarias; la segunda tubería, con su circuito escrito a mano
      // (sin tablero), como pasaba al escribir «C-1» en Propiedades
      const ids = await J(`(() => {
    const D = dsD(), a = o => dsAgregar(o).id;
    const tb = a({ t: "sim", k: "tab", x: ${OX} + 3, y: ${OY} + 7.9, r: 180, capa: "E-TABLEROS", nom: "TD-1", nc: 3 }),
      l1 = a({ t: "sim", k: "luz", x: ${OX} + 3, y: ${OY} + 5, r: 0, capa: "E-ALUMBRADO", cir: "C-1", tab: tb }),
      l2 = a({ t: "sim", k: "luz", x: ${OX} + 3, y: ${OY} + 2, r: 0, capa: "E-ALUMBRADO", cir: "C-1" }),
      l3 = a({ t: "sim", k: "luz", x: ${OX} + 5, y: ${OY} + 2, r: 0, capa: "E-ALUMBRADO" });
    const t1 = a({ t: "tub", pts: [${OX} + 3, ${OY} + 7.6, ${OX} + 3, ${OY} + 5], c: false, modo: "techo", capa: "E-TUBERIAS-TECHO", c0: tb, c1: l1, cir: "C-1", tab: tb }),
      t2 = a({ t: "tub", pts: [${OX} + 3, ${OY} + 5, ${OX} + 3, ${OY} + 2], c: false, modo: "techo", capa: "E-TUBERIAS-TECHO", c0: l1, c1: l2, cir: "C-1" });
    edCambio();
    return { tb, l1, l2, l3, t1, t2 };
  })()`);
      const el = id => J(`dsD().els.find(e => e.id === "${id}")`);
      // El circuito escrito a mano toma el tablero de lo conectado: el cálculo ya encuentra su recorrido
      ok(
        (await el(ids.t2)).tab === ids.tb && (await el(ids.l2)).tab === ids.tb,
        "la tubería y la luminaria con el circuito escrito a mano toman el tablero de lo conectado"
      );
      // Conductores automáticos: monofásico 220 V, dos fases y tierra
      const c1 = (await el(ids.t1)).cond;
      ok(
        c1 && c1.f === 2 && !c1.n && c1.t && (await el(ids.t1)).condA,
        `conductores automáticos en 220 V: 2 fases y tierra (${JSON.stringify(c1)})`
      );
      // Con 380/220 V: fase y neutro
      const sist0 = await ev("PROY.sist");
      await ev(`PROY.sist = "tri380"; edCambio(); 1`);
      const c2 = (await el(ids.t1)).cond;
      ok(c2.f === 1 && c2.n === 1 && c2.t, `con 380/220 V: fase, neutro y tierra (${JSON.stringify(c2)})`);
      await ev(`PROY.sist = ${JSON.stringify(sist0)}; edCambio(); 1`);
      // Si el proyectista los cambia, se respetan
      await ev(`DS_SEL.clear(); DS_SEL.add("${ids.t1}"); edProps(); 1`);
      await poner('#edPropC [data-dsp="condF"]', 3);
      ok((await el(ids.t1)).cond.f === 3 && !(await el(ids.t1)).condA, "elegidos a mano: ya no cambian solos");
      ok(await ev(`!!$('edPropC').querySelector('[data-dsa="condauto"]')`), "botón para volver a los automáticos");
      await clic('#edPropC [data-dsa="condauto"]');
      ok((await el(ids.t1)).condA && (await el(ids.t1)).cond.f === 2, "«Conductores automáticos» los vuelve a marcar");
      // Circuito: desplegable con las salidas de cada tablero, agrupadas
      await ev(`DS_SEL.clear(); DS_SEL.add("${ids.l3}"); edProps(); 1`);
      const op = await J(
        `[...$('edPropC').querySelectorAll('select[data-dsp="cir"] option')].map(o => o.value + "/" + (o.parentElement.label || ""))`
      );
      ok(
        op.includes(`${ids.tb}|C-1/TD-1`) && op.includes(`${ids.tb}|C-3/TD-1`) && op[0] === "/",
        `desplegable de circuitos agrupado por tablero (${op.length} opciones)`
      );
      await poner('#edPropC select[data-dsp="cir"]', `${ids.tb}|C-2`);
      const l3 = await el(ids.l3);
      ok(l3.cir === "C-2" && l3.tab === ids.tb, "al elegir un circuito se guarda también su tablero");
      // Varias a la vez: clic derecho › Asignar circuito › C-3
      await ev(`DS_SEL.clear(); ["${ids.l2}", "${ids.l3}"].forEach(i => DS_SEL.add(i)); edProps(); 1`);
      ok(
        (await ev(`$('edPropC').querySelector('select[data-dsp="cir"]').value`)) === "~",
        "con circuitos distintos, el desplegable dice «(varios)»"
      );
      await ev(`edMenuAccion("asigcir"); 1`);
      ok(
        await ev(`!!$('edMenu').querySelector('[data-edm="asig:${ids.tb}|C-3"]')`),
        "menú «Asignar circuito» con las salidas del tablero"
      );
      await clic(`#edMenu [data-edm="asig:${ids.tb}|C-3"]`);
      ok(
        (await el(ids.l2)).cir === "C-3" && (await el(ids.l3)).cir === "C-3" && (await el(ids.l3)).tab === ids.tb,
        "las dos luminarias pasan a C-3 de una vez"
      );
      await ev(
        `["${ids.l2}"].forEach(i => { const e = dsD().els.find(x => x.id === i); e.cir = "C-1"; }); edCambio(); 1`
      );
      // TD-1 no está en el cálculo: aviso (no nota) con el botón «Renombrar a TG»
      await ev("revAbrir(); 1");
      const it = await J(`REV_L.findIndex(o => /TD-1 no está en el cálculo/.test(o.t))`);
      ok(
        it >= 0 &&
          (await J(`REV_L[${it}].nivel`)) === "aviso" &&
          (await ev(`!!document.querySelector('[data-revr="${it}"]')`)),
        "«TD-1 no está en el cálculo» como aviso, con botón «Renombrar a TG»"
      );
      await clic(`[data-revr="${it}"]`);
      ok((await el(ids.tb)).nom === "TG", "el botón renombra el tablero a TG");
      ok(!(await J(`REV_L.some(o => /no está en el cálculo/.test(o.t))`)), "y el aviso desaparece de la revisión");
      await ev("revCerrar(); 1");
      await clic('[data-ed="cancelar"]');
      await ev(
        "document.querySelector('.welcome:not([hidden]) .vw-btn.def, .welcome:not([hidden]) .btn:not(.sec)')?.click(); 1"
      );
    }
  );
};
