/* CÁLCULO · DATOS DEL DISEÑO EN EL PLANO
   planoCalc() lee el diseño eléctrico dibujado sobre el plano (PLANO.dis, js/editor/diseno-*.js) y devuelve lo que el cálculo
   necesita, sin leer la pantalla: por cada tablero, sus circuitos con las salidas conectadas, la carga conectada
   (Regla 050-102(3)) y la longitud hasta la salida más alejada (Regla 050-102(1) y (2)), medida por las tuberías
   más los tramos verticales según las alturas de montaje; las cargas especiales dibujadas, y los recorridos de los
   alimentadores (del medidor al TG y del TG a cada TD, por los montantes). Parte del motor de js/calculo/calculo.js: lo usa
   calcUni (js/calculo/calculo-vivienda.js) cuando el proyecto se calcula con el diseño, y la ventana «Datos para el
   cálculo» del editor.
   Criterios de la plataforma (no los fija el CNE), explicados en la ventana y en el manual:
   - recorrido: el camino más corto por las tuberías del circuito, desde el tablero hasta cada salida;
   - tramos verticales: la tubería por el techo va a la altura del techo y la del piso a 0 m; en cada artefacto se
     suma lo que sube o baja hasta su altura de montaje (la suya o la de Parámetros › Alturas), y en el tablero
     desde su borde superior; la tubería por la pared va a la altura del artefacto donde empieza;
   - montantes: cada par subida–bajada suma la altura de entrepiso por cada piso que atraviesa;
   - potencia de cada salida: la suya; si no tiene, la de su tipo de luminaria o la de Parámetros (W por salida);
   - agrupamiento (Tabla 5C, ítem 1): el mayor número de circuitos que van juntos en alguna tubería del circuito;
   - áreas: las marcadas en el plano, por piso (Regla 050-110: dimensiones interiores en vivienda; Regla 050-210:
     exteriores en otros usos; esa elección la hace calcUni). */
/* Datos del diseño para el cálculo. PL: el plano del proyecto ({ f, plantas, dis }); c: ctx() del proyecto;
   v: { al_p, tg_p, tc_p, hEnt } (W por salida y altura de entrepiso). Devuelve null si no hay diseño. */
function planoCalc(PL, c, v) {
  const dis = PL && PL.dis;
  if (!dis || !Array.isArray(dis.els)) return null;
  const f = PL.f > 0 ? PL.f : 1,
    A = c.alt,
    T = A.techo,
    els = dis.els,
    por = new Map(els.map(e => [e.id, e])),
    tubs0 = els.filter(e => e.t === "tub" && Array.isArray(e.pts) && e.pts.length >= 4),
    sims = els.filter(e => e.t === "sim"),
    // La tubería que llega a un medidor es de un alimentador, aunque no esté marcada
    medIds = new Set(sims.filter(s => PL_MED.has(s.k)).map(s => s.id)),
    patIds = new Set(sims.filter(s => s.k === "pat").map(s => s.id)),
    // También la que llega a una caja o canalización marcada como de alimentador (sin circuito)
    aliIds = new Set(sims.filter(s => s.ali === true && PL_PASO.has(s.k)).map(s => s.id)),
    esAli0 = t =>
      t.ali ||
      (!t.cir && [t.c0, t.c1].some(id => aliIds.has(id))) ||
      [t.c0, t.c1].some(id => medIds.has(id) || patIds.has(id)),
    /* Un alimentador sigue por las cajas de paso y los montantes: la tubería sin circuito que continúa uno a través
       de una caja o de una canalización vertical (y su par en otro piso) también es del alimentador, aunque no esté
       marcada (criterio de la plataforma) */
    ALI = (() => {
      const s = new Set(tubs0.filter(esAli0)),
        enNodo = new Map(),
        porId = id => enNodo.get(id) || [];
      tubs0.forEach(t => [t.c0, t.c1].forEach(id => id && enNodo.set(id, [...porId(id), t])));
      const cola = [...s];
      while (cola.length) {
        const t = cola.pop();
        [t.c0, t.c1].forEach(id => {
          const n = id && por.get(id);
          if (!n || !PL_PASO.has(n.k)) return;
          [id, ...plMontanteTodo(n, por)].forEach(j =>
            porId(j).forEach(u => {
              if (!s.has(u) && !u.cir) {
                s.add(u);
                cola.push(u);
              }
            })
          );
        });
      }
      return s;
    })(),
    esAli = t => ALI.has(t),
    // Ambientes de cocina o lavandería marcados como áreas: por su tipo de ambiente o, si no lo tiene, por su nombre
    cocinas = els.filter(
      e =>
        e.ar &&
        e.t === "lin" &&
        e.pts.length >= 6 &&
        (e.ar.amb ? e.ar.amb === "coc" || e.ar.amb === "lav" : PL_COCINA.test(e.ar.n || ""))
    ),
    enCocina = s => cocinas.some(a => plDentro(s.x, s.y, a.pts)),
    tubs = tubs0,
    tabs = sims.filter(e => e.k === "tab"),
    lums = new Map((dis.lums || []).map(x => [x.id, x])),
    avisos = [],
    aviso = (t, m, ids = [], k = "") => avisos.push({ t, m, ids, k }),
    plantas = PL.plantas || [],
    plantaDe = (x, y) => plantas.findIndex(p => x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1),
    tol = 0.01 / f;
  // Altura de montaje de un artefacto (m desde el NPT); null: sigue a la tubería
  const altura = (el, tc) => {
    if (Number.isFinite(el.h)) return el.h;
    const a = plArt(el.k)[1];
    if (a === null) return null;
    if (a === "T") return T;
    if (typeof a === "number") return a;
    if (a === "toma" && tc) return A.tomaC;
    return A[a] ?? 0;
  };
  /* Grafo de un grupo de tuberías: nodos «D:id» (artefactos y tableros) y «V:tubería:i» (vértices). Cada arista
     lleva [nodo, longitud total, parte horizontal, datos del paso] en metros; los datos (alturas de una vertical,
     niveles de una derivación, pisos de un montante) son para mostrar el recorrido (plCamino). tc: el circuito es de
     cocina (altura de tomas). */
  function grafo(lista, tc) {
    const G = new Map(),
      arista = (a, b, w, h, m) => {
        if (!G.has(a)) G.set(a, []);
        if (!G.has(b)) G.set(b, []);
        G.get(a).push([b, w, h, m]);
        G.get(b).push([a, w, h, m]);
      },
      nivel = new Map(),
      puntas = [];
    lista.forEach(t => {
      const L = plTramosL(t),
        n = t.pts.length / 2,
        s0 = t.c0 && por.get(t.c0),
        s1 = t.c1 && por.get(t.c1),
        h0 = s0 ? altura(s0, tc) : null,
        h1 = s1 ? altura(s1, tc) : null,
        lv = t.modo === "piso" ? 0 : t.modo === "pared" ? (h0 ?? h1 ?? T) : T;
      nivel.set(t.id, lv);
      for (let i = 0; i < n - 1; i++) arista(`V:${t.id}:${i}`, `V:${t.id}:${i + 1}`, L[i] * f, L[i] * f);
      [
        [s0, h0, 0],
        [s1, h1, n - 1]
      ].forEach(([s, h, i]) => {
        if (s) arista(`D:${s.id}`, `V:${t.id}:${i}`, h === null ? 0 : Math.abs(lv - h), 0, { lv, h });
        else puntas.push({ t, i, x: t.pts[2 * i], y: t.pts[2 * i + 1] });
      });
    });
    // Derivaciones: la punta suelta de una tubería sobre un vértice de otra
    puntas.forEach(q =>
      lista.forEach(o => {
        if (o === q.t) return;
        for (let j = 0; j < o.pts.length; j += 2)
          if (Math.abs(o.pts[j] - q.x) < tol && Math.abs(o.pts[j + 1] - q.y) < tol)
            arista(`V:${q.t.id}:${q.i}`, `V:${o.id}:${j / 2}`, Math.abs(nivel.get(q.t.id) - nivel.get(o.id)), 0, {
              n: { [q.t.id]: nivel.get(q.t.id), [o.id]: nivel.get(o.id) }
            });
      })
    );
    /* Montantes: la subida de un piso y la bajada del otro, unidas por la altura de entrepiso. Un montante puede pasar
       por varios pisos (subida → atravesando → … → bajada): entre los extremos que este grupo de tuberías usa, cada
       tramo de la cadena suma su altura de entrepiso por piso, también el que pasa por un piso sin tuberías propias */
    const piso = e => {
      const p = plantaDe(e.x, e.y);
      return p >= 0 ? plPisoPlanta(plantas[p], p) : null;
    };
    plCadenas(sims, por).forEach(ch => {
      const en = ch.map((e, i) => (G.has(`D:${e.id}`) ? i : -1)).filter(i => i >= 0);
      if (en.length < 2) return;
      for (let i = en[0]; i < en[en.length - 1]; i++) {
        const a = ch[i],
          b = ch[i + 1],
          pa = piso(a),
          pb = piso(b),
          k = Math.max(1, pa !== null && pb !== null ? Math.abs(pa - pb) : 1);
        arista(`D:${a.id}`, `D:${b.id}`, k * v.hEnt, 0, { pisos: k });
      }
    });
    return G;
  }
  // Tuberías y artefactos de cada circuito («tablero·circuito»)
  const tubC = new Map(),
    simC = new Map(),
    clave = (tb, cir) => `${tb}·${cir}`;
  const cirsDe = t => [...new Set([t.cir, ...(t.cx || [])].filter(Boolean))];
  tubs.forEach(t => {
    if (!t.cir || !t.tab || esAli(t)) return;
    cirsDe(t).forEach(cir => {
      const k = clave(t.tab, cir);
      if (!tubC.has(k)) tubC.set(k, []);
      tubC.get(k).push(t);
    });
  });
  sims.forEach(s => {
    if (!s.cir || !s.tab || s.k === "tab") return;
    const k = clave(s.tab, s.cir);
    if (!simC.has(k)) simC.set(k, []);
    simC.get(k).push(s);
  });
  // Nombres repetidos
  const vistos = {};
  tabs.forEach(tb => {
    const n = tb.nom || "TG";
    if (vistos[n])
      aviso("error", `Hay dos tableros con el nombre ${n}: cada tablero necesita un nombre propio`, [tb.id, vistos[n]]);
    else vistos[n] = tb.id;
  });
  const cargas = [];
  const R = tabs.map(tb => {
    const nom = tb.nom || "TG",
      circs = [];
    for (let i = 0; i < (tb.nc || 0); i++) {
      const cir = "C-" + (i + 1),
        k = clave(tb.id, cir),
        ss = simC.get(k) || [],
        tt = tubC.get(k) || [],
        cargo = ss.filter(s => plArt(s.k)[0]),
        cnt = { al: 0, to: 0, esp: 0 };
      cargo.forEach(s => cnt[plArt(s.k)[0]]++);
      // Tipo del circuito: el elegido en la ventana Tablero o, si no, el de sus salidas
      const ct = (tb.ct || [])[i],
        tomas = cargo.filter(s => plArt(s.k)[0] === "to"),
        // Tomacorrientes, todos dentro de la cocina o la lavandería: circuito de cocina
        auto =
          cnt.esp && !cnt.al && !cnt.to
            ? "esp"
            : cnt.al > cnt.to
              ? "al"
              : cnt.to
                ? tomas.every(enCocina)
                  ? "tc"
                  : "tg"
                : "",
        tipo = PL_TCIR[ct] ? ct : auto;
      if (tipo === "res") continue;
      if (!cargo.length) {
        if (tt.length || ss.length)
          aviso(
            "aviso",
            `${nom} ${cir}: no tiene salidas con carga conectadas (no se calcula)`,
            [...ss, ...tt].map(e => e.id)
          );
        continue;
      }
      if (!PL_TCIR[ct] && cnt.al && cnt.to)
        aviso(
          "aviso",
          `${nom} ${cir}: mezcla salidas de alumbrado y tomacorrientes; elija su tipo en la ventana del tablero`,
          [tb.id],
          "tipo"
        );
      // Recorridos desde el tablero
      const G = grafo(tt, tipo === "tc"),
        dj = plDijkstra(G, `D:${tb.id}`),
        { D, H } = dj,
        sal = [];
      let P = 0,
        tri = false,
        elec = false;
      cargo.forEach(s => {
        const cl = plArt(s.k)[0],
          d = D.get(`D:${s.id}`),
          lt = s.lt && lums.get(s.lt);
        let p = Number.isFinite(s.p) ? s.p : null,
          de = "propia";
        if (p === null && cl === "al" && lt && lt.w > 0) {
          p = lt.w;
          de = `tipo ${lt.id}`;
        }
        if (p === null && cl === "al") {
          p = v.al_p;
          de = "Parámetros";
        }
        if (p === null && cl === "to" && !PL_TRI.has(s.k)) {
          p = tipo === "tc" ? v.tc_p : v.tg_p;
          de = "Parámetros";
        }
        if (p === null) {
          p = 0;
          de = "falta";
          aviso("error", `${nom} ${cir}: una salida no tiene potencia`, [s.id], "pot");
        }
        P += p;
        const f3 = cl === "esp" ? (s.fs || (PL_ESP[s.k] || [])[1]) === 3 : PL_TRI.has(s.k) || s.fs === 3;
        if (f3) tri = true;
        if (s.elc) elec = true;
        sal.push({ id: s.id, k: s.k, cl, p, de, d: d ?? null, h: d != null ? H.get(`D:${s.id}`) : null, f3 });
        if (cl === "esp" && p > 0) {
          const e = PL_ESP[s.k] || ["otra", 1, "Carga especial"];
          cargas.push({
            nombre: s.cn || e[2],
            tipo: TIPOS[s.ctp] ? s.ctp : e[0],
            p,
            fases: f3 ? 3 : 1,
            elec: s.elc ? 1 : 0,
            tab: nom,
            tabId: tb.id,
            cir,
            id: s.id
          });
        }
      });
      const sin = sal.filter(o => o.d === null);
      if (sin.length)
        aviso(
          "error",
          `${nom} ${cir}: ${sin.length} salida${sin.length > 1 ? "s" : ""} sin recorrido de tubería desde el tablero`,
          sin.map(o => o.id),
          "ruta"
        );
      // Regla 070-3000: el alumbrado «según la carga», hasta el 80 % del ITM de referencia (3); lo demás, el máximo
      // de salidas (1)
      if (tipo === "al" && c.alSal === "carga") {
        const Ic = P / (SIST.mono220.V * c.fp);
        if (!tri && Ic > 0.8 * c.alItm + 1e-9)
          aviso(
            "info",
            `${nom} ${cir}: ${Ic.toFixed(1)} A de alumbrado, más del 80 % del ITM de referencia de ${c.alItm} A (Regla 070-3000(3), Parámetros)`,
            [tb.id]
          );
      } else if (cargo.length > c.maxSal && tipo !== "esp")
        aviso(
          "info",
          `${nom} ${cir}: ${cargo.length} salidas, más que el máximo de ${c.maxSal} por circuito elegido en Parámetros (criterio)`,
          [tb.id]
        );
      // Salida más alejada: la de mayor recorrido; sin recorrido, la distancia en línea quebrada (estimada)
      let lej = null;
      sal.forEach(o => {
        if (o.d !== null && (!lej || o.d > lej.d)) lej = o;
      });
      let L = lej ? lej.d : 0,
        Lh = lej ? lej.h : 0,
        est = false;
      if (sin.length) {
        sin.forEach(o => {
          const s = por.get(o.id),
            e = (Math.abs(s.x - tb.x) + Math.abs(s.y - tb.y)) * f;
          if (e > L) {
            L = e;
            Lh = e;
            lej = o;
            est = true;
          }
        });
      }
      // Agrupamiento: el mayor número de circuitos que van juntos en una de sus tuberías (Tabla 5C)
      const ng = tt.reduce((m, t) => Math.max(m, cirsDe(t).length), 1);
      if (ng > 20)
        aviso(
          "aviso",
          `${nom} ${cir}: va en una tubería con ${ng} circuitos; la Tabla 5C llega a 20 (se usa su factor)`,
          [tb.id]
        );
      // Metrado: todas las tuberías del circuito y sus tramos verticales
      let Lmet = 0;
      G.forEach(a => a.forEach(([, w]) => (Lmet += w / 2)));
      circs.push({
        cir,
        tipo,
        auto: !PL_TCIR[ct],
        desc: (tb.cd || [])[i] || "",
        sal,
        n: cargo.length,
        cnt,
        P,
        L: Math.max(L, 0.5),
        Lh,
        Lv: L - Lh,
        est,
        lej: lej ? lej.id : null,
        // Pasos del recorrido hasta la salida más alejada (ventana Verificar longitudes)
        ruta: lej && !est ? plCamino(dj, `D:${lej.id}`) : null,
        f3: tri,
        elec,
        ng,
        Lmet: Math.max(Lmet, L)
      });
    }
    return {
      id: tb.id,
      nom,
      circs,
      // Tablero trifásico (ventana Tablero) y tipo de departamento al que pertenece (edificio multifamiliar)
      ...(tb.fs ? { fs: tb.fs } : {}),
      ...(Number.isInteger(tb.dep) ? { dep: tb.dep } : {})
    };
  });
  /* Edificio multifamiliar (v.nTipos: número de tipos de departamento): un tablero con circuitos que no es el TG ni el
     TSG y no tiene tipo elegido no se calcularía. Con un solo tipo pasa a ese tipo (y se avisa, por si es de otro
     uso); con varios, la revisión pide elegirlo. */
  if (v && v.nTipos > 0) {
    const sinTipo = R.filter(t => t.circs.length && !Number.isInteger(t.dep) && t.nom !== "TG" && t.nom !== "TSG");
    if (v.nTipos === 1)
      sinTipo.forEach(t => {
        t.dep = 0;
        t.depAuto = true;
        aviso(
          "info",
          `${t.nom}: sin tipo de departamento elegido, se calcula como ${v.tipo0 || "el único tipo"}. Si es de otro uso, elíjalo con doble clic en el tablero`,
          [t.id],
          "dep"
        );
      });
    else
      sinTipo.forEach(t =>
        aviso(
          "aviso",
          `${t.nom}: elija su tipo de departamento (doble clic en el tablero); mientras no lo tenga, sus ${t.circs.reduce((s, q) => s + q.n, 0)} salidas no se calculan`,
          [t.id],
          "dep"
        )
      );
  }
  // Alimentadores: tuberías marcadas como alimentador, del medidor al TG y del TG a cada tablero
  const ali = tubs.filter(esAli),
    GA = grafo(ali, false),
    TG = tabs.find(t => (t.nom || "TG") === "TG"),
    rutas = {},
    // Desde el banco de medidores (o, si no hay banco, el medidor más cercano) hasta cada tablero: alimentadores de los
    // departamentos
    desdeMed = {},
    // Desde el banco de medidores hasta cada tablero (TSG con su medidor en el banco)
    rutasBM = {},
    bancos = sims.filter(s => s.k === "bmed"),
    // Medidores de la concesionaria (el del alimentador general); sin ellos, el banco hace de medidor
    conc = sims.filter(s => PL_MED.has(s.k) && s.k !== "bmed"),
    origen = new Set((bancos.length ? bancos : sims.filter(s => PL_MED.has(s.k))).map(s => s.id));
  if (ali.length && origen.size) {
    origen.forEach(id => {
      if (!GA.has(`D:${id}`)) return;
      GA.get(`D:${id}`).push(["S", 0, 0]);
      if (!GA.has("S")) GA.set("S", []);
      GA.get("S").push([`D:${id}`, 0, 0]);
    });
    if (GA.has("S")) {
      const dm = plDijkstra(GA, "S");
      tabs.forEach(tb => {
        const d = dm.D.get(`D:${tb.id}`);
        if (d != null) {
          desdeMed[tb.id] = plConIds({ L: d, Lh: dm.H.get(`D:${tb.id}`) }, dm, `D:${tb.id}`);
          if (bancos.length) rutasBM[tb.nom || "TG"] = desdeMed[tb.id];
        }
      });
    }
    // El nodo auxiliar no debe quedar en el grafo (no es un camino real)
    GA.delete("S");
    origen.forEach(
      id =>
        GA.has(`D:${id}`) &&
        GA.set(
          `D:${id}`,
          GA.get(`D:${id}`).filter(([v]) => v !== "S")
        )
    );
  }
  if (TG && ali.length) {
    const desde = plDijkstra(GA, `D:${TG.id}`),
      // El más cercano de una lista de artefactos, por el recorrido de los alimentadores
      cerca = l =>
        l.reduce((o, m) => {
          const d = desde.D.get(`D:${m.id}`);
          return d != null && (!o || d < o.L)
            ? plConIds({ L: d, Lh: desde.H.get(`D:${m.id}`), de: m.id }, desde, `D:${m.id}`)
            : o;
        }, null);
    /* Alimentador general: desde el medidor de la concesionaria; si el plano no lo tiene, desde el banco de medidores
       (como antes). El tramo TG → banco de medidores, aparte. */
    const rTG = cerca(conc) || cerca(bancos),
      rBM = conc.length ? cerca(bancos) : null;
    if (rTG) rutas.TG = rTG;
    if (rBM) rutas.BM = rBM;
    patIds.forEach(id => {
      const d = desde.D.get(`D:${id}`);
      if (d != null && (!rutas.PAT || d < rutas.PAT.L)) rutas.PAT = { L: d, Lh: desde.H.get(`D:${id}`), de: id };
    });
    tabs.forEach(tb => {
      if (tb === TG) return;
      const d = desde.D.get(`D:${tb.id}`);
      if (d != null)
        rutas[tb.nom || "TG"] = plConIds({ L: d, Lh: desde.H.get(`D:${tb.id}`), de: TG.id }, desde, `D:${tb.id}`);
    });
  }
  // Áreas: polilíneas cerradas con datos de área (ar), sumadas por piso y por tipo (m²)
  const areas = [],
    areaDep = {},
    pisos = {},
    sumar = (n, k, m2) => {
      const o = (pisos[n] = pisos[n] || { tech: 0, ext: 0, aulas: 0, sot: 0, libre: 0 });
      o[k] += m2;
    };
  els.forEach(e => {
    if (!e.ar || e.t !== "lin" || !Array.isArray(e.pts) || e.pts.length < 6) return;
    let cx = 0,
      cy = 0;
    for (let i = 0; i < e.pts.length; i += 2) {
      cx += e.pts[i];
      cy += e.pts[i + 1];
    }
    const k = e.pts.length / 2,
      ip = plantaDe(cx / k, cy / k),
      piso = plantas.length ? (ip >= 0 ? plPisoPlanta(plantas[ip], ip) : null) : 1,
      m2 = plAreaPol(e.pts) * f * f,
      tp = PL_TAREA[e.ar.tp] ? e.ar.tp : "tech",
      // El tipo de departamento del área solo cuenta en un edificio: en vivienda y otros usos el área es del piso
      dep = v && v.nTipos > 0 && Number.isInteger(e.ar.dep) ? e.ar.dep : null;
    areas.push({ id: e.id, n: e.ar.n || "", tp, piso, m2, ...(dep !== null ? { dep } : {}) });
    if (tp === "no") return;
    // Edificio: las áreas de un departamento (su tipo) van a ese tipo, no al piso
    if (dep !== null && (tp === "tech" || tp === "ext")) {
      const o = (areaDep[dep] = areaDep[dep] || { m2: 0, plantas: new Set() });
      o.m2 += m2;
      o.plantas.add(ip);
      (o.cen = o.cen || []).push([cx / k, cy / k, ip, e.id]);
      return;
    }
    if (piso === null)
      return aviso(
        "aviso",
        `El área ${e.ar.n || ""} está fuera de las plantas encuadradas (no se cuenta)`,
        [e.id],
        "area"
      );
    if (piso < 0) return;
    // El sótano: el área marcada como tal o la techada de una planta declarada sótano
    if (tp === "sot" || (piso === 0 && tp === "tech")) return sumar(0, "sot", m2);
    if (tp === "libre") return sumar(piso, "libre", m2);
    sumar(piso, tp, m2);
  });
  /* Edificio: el área de un tipo es la de UN departamento. Cada área va al tablero de su tipo más cercano en su planta;
     si las de un tipo quedan junto a dos o más de sus tableros, se marcó más de un departamento y el área se sumaría
     dos veces (el aviso lo da el cálculo del edificio, con el nombre del tipo) */
  Object.entries(areaDep).forEach(([dep, o]) => {
    const tbs = tabs.filter(t => t.dep === +dep),
      junto = new Map();
    (o.cen || []).forEach(([x, y, ip, id]) => {
      const c = tbs.filter(t => plantaDe(t.x, t.y) === ip);
      if (!c.length) return;
      const t = c.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a));
      (junto.get(t) || junto.set(t, []).get(t)).push(id);
    });
    delete o.cen;
    if (junto.size > 1) o.junto = [...junto].map(([t, ids]) => ({ nom: t.nom || "tablero", ids }));
  });
  // Edificio: áreas que no son de ningún departamento mientras algún tipo no tiene la suya (no se pide escrita si se marca)
  if (v && v.nTipos > 0) {
    const libres = areas.filter(a => !Number.isInteger(a.dep) && (a.tp === "tech" || a.tp === "ext"));
    if (libres.length && Object.keys(areaDep).length < v.nTipos)
      aviso(
        "info",
        `${libres.length === 1 ? "Un área marcada no es" : `${libres.length} áreas marcadas no son`} de ningún departamento: para que el área de un tipo salga del plano, elija su tipo en la ventana del área (doble clic)`,
        libres.map(a => a.id),
        "area"
      );
  }
  if (TG && medIds.size && !rutas.TG)
    aviso(
      "aviso",
      "El medidor no está unido al TG por una tubería: el alimentador se calcula con la longitud escrita",
      [...medIds],
      "ali"
    );
  return { tabs: R, cargas, rutas, rutasBM, desdeMed, avisos, areas, pisos, areaDep };
}
