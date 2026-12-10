/* CÁLCULO · BASE DEL DISEÑO EN EL PLANO (se carga justo antes de js/calculo/calculo-plano.js)
   Catálogos y piezas que usa planoCalc(): pisos de las plantas, tipos de ambiente (PL_AMB) y de área (PL_TAREA),
   artefactos del diseño para el cálculo (PL_ART, PL_PASO, PL_MED), montantes, origen de los datos (planoFuente) y
   los recorridos por las tuberías (plDijkstra, plCamino). Se separó de calculo-plano.js sin cambiar el código; los
   criterios están explicados en la cabecera de ese archivo. */
// Piso del cálculo de una planta encuadrada: el elegido o, si no, el de su nombre («Sótano» 0, «2do piso» 2…) o su orden
function plPisoPlanta(p, i) {
  if (Number.isInteger(p.piso)) return p.piso;
  const n = String(p.n || "");
  if (/s[oó]tano/i.test(n)) return 0;
  if (/azotea|techo/i.test(n)) return -1;
  const m = /(\d+)/.exec(n);
  return m ? +m[1] : i + 1;
}
// ¿El punto está dentro del polígono [x0, y0, x1, y1…]?
function plDentro(x, y, p) {
  let d = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if (p[i + 1] > y !== p[j + 1] > y && x < ((p[j] - p[i]) * (y - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) d = !d;
  return d;
}
// Ambientes de cocina y lavandería (por el nombre del área): sus tomacorrientes son del circuito de cocina
const PL_COCINA = /cocina|lavander|kitchen/i;
/* Tipos de ambiente de vivienda (el ambiente es un área del diseño con ar.amb). Para cada uno:
   n   nombre;
   re  palabras con que el arquitecto suele rotularlo en el plano (criterio de la plataforma, para reconocerlo; el
       proyectista confirma o cambia el tipo);
   lux iluminancia mantenida mínima del Anexo «Requisitos mínimos de iluminación» de la Norma EM.010 (2019), tabla
       1. Vivienda: «1.1» zona privada; «1.2» zonas comunes, que se adopta en pasadizos y escaleras como situación
       similar (columna 2 del Anexo);
   cne lo que exige el CNE-Utilización para ese ambiente (Reglas 150-700, 150-702, 150-704 y Sección 170).
   El orden es el de búsqueda: el primero que coincide gana («cocina-comedor» es cocina, «patio de servicio» es
   lavandería, «cuarto de limpieza» es depósito). */
const PL_AMB = {
  bano: {
    n: "Baño",
    re: /\bba[ñn]os?\b|\bs\.?\s?s\.?\s?h\.?\s?h\b|\bs\.?\s?h\b|\bservicios? higi[eé]nico|\btoilet|\bw\.?\s?c\b|\btocador/i,
    lux: 100,
    em: "1.1",
    cne: "150-702(13): un tomacorriente cerca del lavatorio; 150-702(14): a 1 m de la ducha o tina y nunca a menos de 500 mm; 150-700(13): con diferencial a menos de 3 m de la ducha o tina; 170-326: el interruptor fuera del alcance desde la ducha"
  },
  lav: {
    n: "Lavandería o cuarto de trabajo doméstico",
    re: /\blavander|\blavadero|\bplanchado|\bpatio de servicio|\btendal/i,
    lux: 500,
    em: "1.1",
    cne: "150-702(12): al menos un tomacorriente doble; 150-704(7): circuito derivado independiente; 150-702(15): el de la lavadora detrás de ella, a no más de 600 mm del piso"
  },
  coc: {
    n: "Cocina",
    re: /\bcocina|\bkitchen/i,
    lux: 300,
    em: "1.1",
    cne: "150-702(7): un tomacorriente por refrigerador, uno detrás de la cocina a gas (a no más de 130 mm del piso), en el mostrador ningún punto a más de 900 mm de un tomacorriente y uno doble en el comedor de la cocina; 150-702(9): no detrás del fregadero"
  },
  arm: {
    n: "Clóset o vestidor",
    re: /\bcl[oó]set|\bwalk.?in|\bwalking|\bvestidor|\bropero|\barmario/i,
    lux: 500,
    em: "1.1",
    cne: "150-702(16): sin tomacorrientes en el interior, salvo los que permite; 170-204: luminaria en el techo o en la pared sobre la puerta, no colgante"
  },
  dep: {
    n: "Depósito o almacén",
    re: /\bdep[oó]sito|\balmac[eé]n|\bdespensa|\balacena|\bcuarto de (?:limpieza|m[aá]quinas|bombas|basura)|\bmaestranza/i,
    lux: 500,
    em: "1.1",
    cne: "150-702(12): al menos un tomacorriente doble en cada cuarto de depósito"
  },
  esc: {
    n: "Escalera",
    re: /\bescaleras?\b/i,
    lux: 150,
    em: "1.2",
    cne: "170-328: iluminada; con cuatro o más peldaños, interruptores de tres vías en la cabecera y en la base"
  },
  gar: {
    n: "Garaje o cochera",
    re: /\bgaraje|\bgarage|\bcochera|\bestacionamiento|\bparqueo/i,
    lux: 50,
    em: "1.1",
    cne: "150-702(20): un tomacorriente doble por cada espacio para un carro; 150-704(10): circuito independiente si tiene puerta eléctrica"
  },
  terr: {
    n: "Terraza, balcón o porche",
    re: /\bterraza|\bbalc[oó]n|\bporche|\bazotea|\blogia\b/i,
    lux: 20,
    em: "1.1",
    cne: "150-702(4): al menos un tomacorriente doble; 150-708: a prueba de intemperie si está expuesto"
  },
  patio: {
    n: "Patio o jardín",
    re: /\bpatio|\bjard[ií]n(?:es)?\b|\b[aá]rea verde/i,
    lux: 20,
    em: "1.1",
    cne: "150-702(18): al menos un tomacorriente doble en el exterior de la vivienda; 150-708: a prueba de intemperie"
  },
  dorm: {
    n: "Dormitorio",
    re: /\bdormitorio|\bdorm\b|\bhabitaci[oó]n|\balcoba|\brec[aá]mara|\bcuarto\b/i,
    lux: 50,
    em: "1.1",
    cne: "150-702(3): ningún punto de la pared utilizable a más de 2 m de un tomacorriente"
  },
  est: {
    n: "Estudio o cuarto de trabajo",
    re: /\bestudio|\bescritorio|\bbiblioteca|\boficina|\btaller/i,
    lux: 500,
    em: "1.1",
    cne: "150-702(3): ningún punto de la pared utilizable a más de 2 m de un tomacorriente"
  },
  sala: {
    n: "Sala o sala de estar",
    re: /\bsala\b|\bestar\b|living|\bstar\b|recibo/i,
    lux: 100,
    em: "1.1",
    cne: "150-702(3): ningún punto de la pared utilizable a más de 2 m de un tomacorriente"
  },
  com: {
    n: "Comedor",
    re: /\bcomedor/i,
    lux: 100,
    em: "1.1",
    cne: "150-702(3): ningún punto de la pared utilizable a más de 2 m de un tomacorriente"
  },
  pas: {
    n: "Pasadizo o hall",
    re: /\bpasadizo|\bpasillo|\bcorredor|\bcirculaci[oó]n|\bhall\b|\bvest[ií]bulo|\brecibidor|\bdistribuidor/i,
    lux: 100,
    em: "1.2",
    cne: "150-702(11): ningún punto a más de 4.5 m de un tomacorriente doble; 150-700(12): en corredores de uso público, uno doble cada 10 m"
  },
  otro: { n: "Otro", re: null, lux: null, em: "", cne: "" }
};
/* Tipo de ambiente de un texto del plano, o "" si no es el nombre de un ambiente: el texto debe empezar con el nombre
   (después de un «Nº» o un número), para no tomar notas ni leyendas («TOMACORRIENTE - COCINA», «en baños»); si
   nombra varios ambientes («COMEDOR - COCINA»), gana el primero de PL_AMB */
function plAmbDe(s) {
  const t = String(s || "")
    .trim()
    .replace(/^(?:n[º°o]\.?\s*\d*|\d+)[\s.:-]*/i, "")
    .replace(/^medio\s+/i, "");
  let k0 = "",
    ini = false;
  for (const k of Object.keys(PL_AMB)) {
    const re = PL_AMB[k].re;
    if (!re) continue;
    const m = t.search(re);
    if (m < 0) continue;
    if (m === 0) ini = true;
    if (!k0) k0 = k;
  }
  return ini ? k0 : "";
}
// Área de un polígono (unidades del dibujo al cuadrado)
function plAreaPol(p) {
  let a = 0;
  for (let i = 0, n = p.length; i < n; i += 2) {
    const j = (i + 2) % n;
    a += p[i] * p[j + 1] - p[j] * p[i + 1];
  }
  return Math.abs(a) / 2;
}
// Tipos de área (para el cálculo): techada, sótano, libre no techada, de aulas o alta intensidad, contorno exterior
const PL_TAREA = {
  tech: "Techada (dimensiones interiores)",
  ext: "Contorno exterior del piso",
  sot: "Sótano",
  libre: "Libre no techada",
  aulas: "Aulas o alta intensidad",
  no: "No se cuenta"
};

// Tipos de circuito del tablero (ventana Tablero del editor)
const PL_TCIR = {
  al: "Alumbrado",
  tg: "Tomacorrientes",
  tc: "Tomacorrientes cocina / lavandería",
  esp: "Carga especial",
  res: "Reserva"
};
/* Artefactos del diseño para el cálculo: [clase, altura de montaje por defecto]. Clase: «al» salida de alumbrado,
   «to» tomacorriente, «esp» carga especial, «» sin carga (interruptores, cajas, comunicaciones). Altura: «T» en el
   techo, un número fijo (0 en el piso), una clave de las alturas de Parámetros (ctx().alt) o null (sigue a la
   tubería, como las canalizaciones verticales). Las alturas son las mismas de DS_CAT (js/editor/diseno-*.js); la prueba de la
   interfaz comprueba que coincidan. */
const PL_ART = {
  ...Object.fromEntries(
    ["luz", "luzEmp", "fluor", "fluorEmp", "fluorH", "fluorHE", "posLuz", "lamp", "lumG", "lum3", "lum5"]
      .concat(["proy", "proyIl", "proyDir"])
      .map(k => [k, ["al", "T"]])
  ),
  ...Object.fromEntries(["braq", "braqEmp", "posLuzP", "emer", "emerB"].map(k => [k, ["al", "braq"]])),
  ...Object.fromEntries(
    ["toma", "toma1", "toma3", "tomaPA", "tomaG", "tomaMult", "tomaTres", "tomaPE", "tomaObt", "tomaInt"]
      .concat(["tomaEnc", "tomaTr"])
      .map(k => [k, ["to", "toma"]])
  ),
  tomaPiso: ["to", 0],
  toma3Piso: ["to", 0],
  coc: ["esp", "fza"],
  aire: ["esp", "aire"],
  fza: ["esp", "fza"],
  terma: ["esp", "terma"],
  vent: ["esp", "T"],
  aux: ["", "T"],
  caja: ["", "T"],
  cajaCuad: ["", "T"],
  cajaCon: ["", "T"],
  terminal: ["", "T"],
  subida: ["", null],
  bajada: ["", null],
  atrav: ["", null],
  tab: ["", "tab"],
  tabD: ["", "tab"],
  centroDist: ["", "tab"],
  med: ["", "med"],
  med3: ["", "med"],
  bmed: ["", "med"],
  pat: ["", 0],
  timbre: ["", "braq"],
  // Tomacorriente de la luminaria de emergencia: sin carga propia (la de la luminaria), a su propia altura
  tomaEm: ["", "tomaEm"],
  ...Object.fromEntries(["telG", "telTP", "telTV", "telFX", "telM", "telFM", "telTX"].map(k => [k, ["", "toma"]]))
};
// Los demás (interruptores, pulsadores, interfono, relojes…) van a la altura de los interruptores
const plArt = k => PL_ART[k] || ["", "int"];
// Cargas especiales: tipo de carga para la máxima demanda (TIPOS), fases y descripción por defecto
const PL_ESP = {
  coc: ["cocina", 3, "Cocina eléctrica"],
  aire: ["aire", 1, "Aire acondicionado"],
  fza: ["otra", 1, "Carga de fuerza"],
  terma: ["calentador", 1, "Terma eléctrica"],
  vent: ["otra", 1, "Ventilador"]
};
// Tomacorrientes trifásicos
const PL_TRI = new Set(["toma3", "toma3Piso"]);
// Medidores de la concesionaria (monofásico, trifásico y banco de medidores): de ellos salen los alimentadores
const PL_MED = new Set(["med", "med3", "bmed"]);
// Por donde pasa un alimentador sin cambiar de tubería: cajas de paso y canalizaciones verticales
const PL_PASO = new Set(["caja", "cajaCuad", "cajaCon", "terminal", "subida", "bajada", "atrav"]);
// Enlaces de una canalización vertical con otros pisos: su par (mon) y, en una que atraviesa, el siguiente (mon2)
const plMontanteDe = e => [e.mon, e.mon2].filter(Boolean);
// Todas las canalizaciones verticales de la cadena de un montante (las de los otros pisos)
function plMontanteTodo(e, por) {
  const ya = new Set([e.id]),
    pila = [e];
  while (pila.length)
    plMontanteDe(pila.pop()).forEach(id => {
      const o = por.get(id);
      if (o && !ya.has(id)) {
        ya.add(id);
        pila.push(o);
      }
    });
  ya.delete(e.id);
  return [...ya];
}
/* Cadenas de montantes: cada una, la lista de sus canalizaciones verticales en orden (subida → atravesando → bajada),
   a partir de los enlaces mon y mon2 */
function plCadenas(sims, por) {
  const vistos = new Set(),
    out = [];
  sims.forEach(s => {
    if (vistos.has(s.id) || !plMontanteDe(s).length) return;
    // Un extremo: el elemento con un solo enlace válido; desde ahí, se recorre la cadena
    const enl = e => plMontanteDe(e).filter(id => por.has(id)),
      grupo = [];
    let ini = s;
    const ya = new Set([s.id]),
      pila = [s];
    while (pila.length) {
      const e = pila.pop();
      grupo.push(e);
      enl(e).forEach(id => !ya.has(id) && (ya.add(id), pila.push(por.get(id))));
    }
    ini = grupo.find(e => enl(e).length <= 1) || s;
    const ch = [ini],
      usado = new Set([ini.id]);
    for (let e = ini; ; ) {
      const sig = enl(e).find(id => !usado.has(id));
      if (!sig) break;
      e = por.get(sig);
      usado.add(e.id);
      ch.push(e);
    }
    grupo.forEach(e => vistos.add(e.id));
    if (ch.length > 1) out.push(ch);
  });
  return out;
}
// Descripción por defecto de cada tipo de circuito y su «tipo» en el resultado (el que leen el metrado y los avisos)
const PL_DESC = { al: "Alumbrado", tg: "Tomacorrientes", tc: "Tomacorrientes cocina / lavandería" };
const PL_TIPO = { al: "Alumbrado", tg: "Tomacorriente", tc: "Tomacorriente" };

/* Origen de los datos de un resultado calculado con el diseño (para la memoria y el expediente): frases que dicen
   qué se midió en el plano y con qué criterio. Sin el diseño, ninguna. */
function planoFuente(r) {
  const P = r && r.plano;
  if (!P) return [];
  const L = [],
    nc = r.circ.filter(q => q.plano).length,
    multi = r.mode === "multi",
    areas = multi ? r.T.some(t => t.areaPlano) : P.areas && P.areas.length;
  if (areas)
    L.push(
      multi || r.viv
        ? "Las áreas de vivienda se midieron sobre el plano de arquitectura por las dimensiones interiores de los ambientes techados (Regla 050-110)."
        : "Las áreas se midieron sobre el plano de arquitectura por el contorno exterior de cada piso (Regla 050-210)."
    );
  if (nc)
    L.push(
      `Los ${nc} circuitos derivados de ${P.tabs.join(", ")} son los del plano de distribución: sus salidas y su carga conectada se contaron en el plano; la potencia de cada salida es la indicada en el diseño o, si no la tiene, la de los parámetros de diseño (W por salida).`,
      "La longitud de cada circuito es el recorrido de sus tuberías desde el tablero hasta la salida más alejada, más los tramos verticales según las alturas de montaje (criterio de medición del proyectista); la caída de tensión se calcula con la carga conectada a esa distancia (Regla 050-102).",
      "El factor de corrección por agrupamiento de cada circuito (Tabla 5C) corresponde al mayor número de circuitos que van juntos en una tubería de su recorrido."
    );
  if (P.ali || (P.Ld && P.Ld.length) || r.alims.some((a, i) => i && a.plano))
    L.push(
      "Las longitudes de los alimentadores se midieron por el recorrido de sus tuberías en el plano, desde el medidor o el tablero de origen, incluidos los montantes y los tramos verticales."
    );
  if ((r.cs || []).some(x => x.plano) || (multi && r.T.some(t => t.plano && t.plano.ce.length)))
    L.push("Las cargas especiales son las dibujadas en el plano, con su potencia, su tipo y su número de fases.");
  if (P.campos && P.campos.pzCond)
    L.push("La longitud del conductor de puesta a tierra se midió en el plano, del tablero general al pozo de tierra.");
  return L;
}
// Longitud de cada tramo de una tubería (recta o arco, con la curvatura «b» como en js/editor/diseno-*.js), en unidades
function plTramosL(t) {
  const p = t.pts,
    b = t.b || [],
    out = [];
  for (let i = 0; i + 3 < p.length; i += 2) {
    const c = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]),
      k = b[i / 2] || 0;
    if (k && c) {
      const th = 4 * Math.atan(Math.abs(k));
      out.push((c / (2 * Math.sin(th / 2))) * th);
    } else out.push(c);
  }
  return out;
}
// Camino más corto desde un nodo: distancias totales y su parte horizontal, y el nodo anterior con su arista
function plDijkstra(G, ini) {
  const D = new Map([[ini, 0]]),
    H = new Map([[ini, 0]]),
    A = new Map(),
    hecho = new Set();
  // Montículo binario simple de [distancia, nodo]
  const M = [[0, ini]],
    sube = i => {
      while (i) {
        const p = (i - 1) >> 1;
        if (M[p][0] <= M[i][0]) break;
        [M[p], M[i]] = [M[i], M[p]];
        i = p;
      }
    },
    baja = i => {
      for (;;) {
        const a = 2 * i + 1,
          b = a + 1;
        let m = i;
        if (a < M.length && M[a][0] < M[m][0]) m = a;
        if (b < M.length && M[b][0] < M[m][0]) m = b;
        if (m === i) break;
        [M[m], M[i]] = [M[i], M[m]];
        i = m;
      }
    };
  while (M.length) {
    const [d, u] = M[0],
      ult = M.pop();
    if (M.length) {
      M[0] = ult;
      baja(0);
    }
    if (hecho.has(u)) continue;
    hecho.add(u);
    (G.get(u) || []).forEach(([v, w, h, m]) => {
      const nd = d + w;
      if (nd < (D.has(v) ? D.get(v) : Infinity) - 1e-12) {
        D.set(v, nd);
        H.set(v, H.get(u) + h);
        A.set(v, [u, w, h, m]);
        M.push([nd, v]);
        sube(M.length - 1);
      }
    });
  }
  return { D, H, A };
}

/* Recorrido desde el origen de un plDijkstra hasta un nodo, para la ventana Verificar longitudes
   (js/ventanas/longitudes.js). Los tramos seguidos de una misma tubería van juntos. Cada paso:
   { k: "h", t, L }            tubería t (horizontal en el plano)
   { k: "v", id, t, de, a, L, sale } vertical en el artefacto id, de la altura de/a la otra (m desde el NPT), entre él
                               y la tubería t (sale: del artefacto a la tubería); de o a null: el artefacto sigue a la
                               tubería (sin vertical)
   { k: "d", t, o, de, a, L }  derivación de la tubería t a la o (de/a: sus niveles)
   { k: "m", id, o, L, pisos } montante del artefacto id al o, en la otra planta */
function plCamino(dj, fin) {
  const pasos = [],
    tub = n => n.split(":")[1];
  for (let v = fin, i = 0; dj.A.has(v) && i < 1e5; i++) {
    const [u, w, , m] = dj.A.get(v);
    pasos.push([u, v, w, m || {}]);
    v = u;
  }
  const out = [];
  pasos.reverse().forEach(([u, v, w, m]) => {
    const U = u[0],
      V = v[0];
    if (U === "V" && V === "V" && tub(u) === tub(v)) {
      const ult = out[out.length - 1];
      if (ult && ult.k === "h" && ult.t === tub(u)) ult.L += w;
      else out.push({ k: "h", t: tub(u), L: w });
    } else if (U === "V" && V === "V")
      out.push({ k: "d", t: tub(u), o: tub(v), de: m.n[tub(u)], a: m.n[tub(v)], L: w });
    else if (U === "D" && V === "D") out.push({ k: "m", id: u.slice(2), o: v.slice(2), L: w, pisos: m.pisos });
    else if (U === "D" || V === "D") {
      const d = U === "D";
      out.push({
        k: "v",
        id: (d ? u : v).slice(2),
        t: tub(d ? v : u),
        de: d ? m.h : m.lv,
        a: d ? m.lv : m.h,
        L: w,
        sale: d
      });
    }
  });
  return out;
}
/* Tuberías y artefactos por los que pasa el camino de un plDijkstra hasta un nodo (ids, sin repetir): qué cajas de
   paso, montantes y tuberías recorre un alimentador */
function plIdsCamino(dj, fin) {
  const s = new Set();
  for (let v = fin, i = 0; i < 1e5; i++) {
    const [k, id] = v.split(":");
    if ((k === "D" || k === "V") && id) s.add(id);
    if (!dj.A.has(v)) break;
    v = dj.A.get(v)[0];
  }
  return [...s];
}
// Un recorrido con sus ids, sin enumerar (no cambia el resultado ni su JSON)
const plConIds = (o, dj, fin) => Object.defineProperty(o, "ids", { value: plIdsCamino(dj, fin) });
/* Resultado del cálculo con el diseño que usó y los elementos de su plano (sin enumerar: no cambia el resultado, su
   JSON ni sus copias). Lo lee la ventana Verificar longitudes. */
function plConDiseno(r, PLD, PL) {
  if (PLD) Object.defineProperty(r, "pld", { value: { ...PLD, els: (PL && PL.dis && PL.dis.els) || [] } });
  return r;
}
