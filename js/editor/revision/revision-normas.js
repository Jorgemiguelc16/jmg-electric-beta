/* EDITOR DE DISEÑO · REVISIÓN DE SEGURIDAD POR AMBIENTE
   Duchas y tinas del plano y reglas del CNE-Utilización por ambiente (baño, lavandería, circuitos y escalera). */
/* ---------- Verificación normativa del diseño: reglas de seguridad del CNE-Utilización por ambiente ----------
   Se revisan con los ambientes marcados (tipo de ambiente, ar.amb) y las duchas o tinas del plano:
   - 150-702(14): tomacorriente del baño a 1 m de la ducha o tina «en la medida de lo posible» y nunca a menos de 500 mm;
   - 150-700(13): tomacorrientes de baños y lavanderías a menos de 3 m de la ducha o tina, con diferencial;
   - 170-326(3): interruptores fuera del alcance de una persona en la ducha o tina (la distancia es criterio);
   - 150-704(7): circuito independiente para los tomacorrientes de la lavandería;
   - 150-704(12): circuitos independientes para el aire acondicionado;
   - 150-702(2): electrodoméstico de más de 15 A en un circuito independiente;
   - 170-328: escaleras de vivienda iluminadas y, con cuatro o más peldaños, con interruptores de tres vías en la
     cabecera y en la base.
   Las distancias se miden en planta, del centro del símbolo al borde de la ducha o tina. */
// Duchas y tinas por el nombre de su bloque o de su capa
const DP_DUCHA = /duch|shower|\btinas?\b|ba[ñn]era|bathtub|jacuzzi|acqua.?jet|hidromasaj/i;
// Interruptores de tres vías (o su equivalente: conmutadores)
const DP_3V = new Set(["int3", "int3PA", "conm", "int2v", "conmInt", "int4"]);
/* Duchas y tinas del plano: las que marcó el proyectista (EPL.duchas: objetos de la arquitectura) y las que se
   reconocen por su bloque o su capa, salvo las que el proyectista quitó (EPL.noduchas). Cada una con su objeto (e),
   su rectángulo [x0, y0, x1, y1], m (marcada a mano) y por (el bloque o la capa por el que se reconoció) */
function dpDuchas() {
  if (!PL_MOD || !EPL) return [];
  const marc = new Set(EPL.duchas || []),
    no = new Set(EPL.noduchas || []),
    g = new Map();
  PL_MOD.trazos.forEach(t => {
    if (PL_BORR.has(t.e)) return;
    const m = marc.has(t.e),
      por = m
        ? ""
        : DP_DUCHA.test(t.bl || "")
          ? `su bloque «${t.bl}»`
          : DP_DUCHA.test(t.capa)
            ? `su capa «${t.capa}»`
            : null;
    if (!m && (por === null || no.has(t.e))) return;
    const [a, b, c, d] = dpCaja(t),
      o = g.get(t.e);
    if (!o) g.set(t.e, { e: t.e, m, por, caja: [a, b, c, d] });
    else o.caja = [Math.min(o.caja[0], a), Math.min(o.caja[1], b), Math.max(o.caja[2], c), Math.max(o.caja[3], d)];
  });
  return [...g.values()];
}
/* Los rectángulos de las duchas y tinas se ven en el plano solo con la ventana Revisión abierta o con «Ver duchas y
   tinas» (clic derecho en un lugar vacío); al marcar una se encienden, para ver lo marcado */
let DP_VER_DUCHAS = false;
const dpVerDuchas = () => DP_VER_DUCHAS || !$("revDlg").hidden;
// La ducha o tina (la más pequeña) cuyo rectángulo contiene el punto, o null
const dpDuchaEn = (x, y) =>
  dpDuchas()
    .filter(u => dpDistCaja(x, y, u.caja) === 0)
    .sort(
      (p, q) => (p.caja[2] - p.caja[0]) * (p.caja[3] - p.caja[1]) - (q.caja[2] - q.caja[0]) * (q.caja[3] - q.caja[1])
    )[0] || null;
/* Marca (si = true) o quita objetos de la arquitectura como ducha o tina. Quitar una que se reconoce por el nombre de
   su bloque o su capa la deja en EPL.noduchas, para que no vuelva a reconocerse; marcarla la saca de esa lista */
function dpMarcarDucha(objs, si) {
  const s = new Set(EPL.duchas || []),
    no = new Set(EPL.noduchas || []),
    ids = new Set(objs),
    auto = new Set(
      PL_MOD.trazos.filter(t => ids.has(t.e) && (DP_DUCHA.test(t.bl || "") || DP_DUCHA.test(t.capa))).map(t => t.e)
    );
  ids.forEach(e => {
    if (si) {
      s.add(e);
      no.delete(e);
    } else {
      s.delete(e);
      if (auto.has(e)) no.add(e);
    }
  });
  if (s.size) EPL.duchas = [...s].sort((a, b) => a - b);
  else delete EPL.duchas;
  if (no.size) EPL.noduchas = [...no].sort((a, b) => a - b);
  else delete EPL.noduchas;
  if (si) DP_VER_DUCHAS = true;
}
// Nombre del ambiente (el más pequeño) que contiene el punto, o ""
function dpAmbienteDe(x, y) {
  const D = dsD();
  if (!D) return "";
  const a = D.els
    .filter(e => e.t === "lin" && e.ar && e.ar.amb && e.pts.length >= 6 && plDentro(x, y, e.pts))
    .sort((p, q) => plAreaPol(p.pts) - plAreaPol(q.pts))[0];
  return a ? a.ar.n || (ambTipo(a.ar.amb) || { n: "Ambiente" }).n : "";
}
// Distancia de un punto al rectángulo (0 si está dentro), en unidades del dibujo
const dpDistCaja = (x, y, [a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d));
// Corriente de una carga especial (A): monofásica a 220 V; trifásica a la tensión del sistema
function dpCorriente(el) {
  const p = dsPotEl(el) || 0,
    fp = parseFloat(PROY.fp) || 0.9,
    f3 = (el.fs || (PL_ESP[el.k] || [])[1]) === 3,
    s = SIST[MODE === "multi" ? PROY.sistG : PROY.sist] || SIST.mono220;
  return f3 ? p / (SQ3 * (s.tri ? s.V : 380) * fp) : p / (220 * fp);
}
function dpVerifNorma(add) {
  const D = dsD();
  if (!D) return;
  const f = EPL.f || 1,
    C = dsCrit(),
    sims = D.els.filter(e => e.t === "sim" && dsVis(e)),
    amb = D.els.filter(e => e.t === "lin" && e.ar && e.ar.amb && e.pts.length >= 6),
    // Ambiente de un punto: el más pequeño que lo contiene
    ambDe = (x, y) =>
      amb.filter(a => plDentro(x, y, a.pts)).sort((a, b) => plAreaPol(a.pts) - plAreaPol(b.pts))[0] || null,
    nom = a => a.ar.n || (ambTipo(a.ar.amb) || { n: "Ambiente" }).n,
    m = v => fmt(v, 2),
    clase = e => dsClase(e),
    esToma = e => clase(e) === "to",
    esInt = e => DS_CAT[e.k] && DS_CAT[e.k].g === "Interruptores";
  if (!amb.length) {
    if (sims.length)
      add(
        "info",
        "Sin ambientes: no se verifican las reglas del CNE por ambiente",
        ["-"],
        "Marque los ambientes (Inicio › Ambientes › Detectar ambientes) para verificar baños, lavandería, escaleras y circuitos independientes (CNE-U 150-700, 150-702, 150-704 y 170-328)."
      );
    return;
  }
  // Iluminancia del proyecto por debajo del mínimo de la EM.010 (ventana «Niveles de iluminación»)
  const bajos = amb.filter(a => (ambTipo(a.ar.amb) || {}).est === "bajo");
  if (bajos.length)
    add(
      "aviso",
      `${bajos.length} ambiente${bajos.length > 1 ? "s" : ""} con iluminancia por debajo del mínimo de la EM.010`,
      bajos.map(a => a.id),
      bajos
        .slice(0, 6)
        .map(a => {
          const t = ambTipo(a.ar.amb);
          return `${nom(a)}: ${t.lux} lx, mínimo ${t.luxN} lx (EM.010, Anexo ${t.em})`;
        })
        .join("; ") + ". Cámbielo en «Niveles de iluminación» o justifíquelo en la memoria."
    );
  /* Cálculo de iluminación (método de los lúmenes, EM.010 Art. 6): ambientes cuyas luminarias dibujadas no dan la
     iluminancia que pide su tipo (aviso) y ambientes que la piden sin luminarias dibujadas (información) */
  const IL = lumCalc({ f: EPL.f, plantas: EPL.plantas, dis: D }, ctx(estado()), lumPar(PROY)),
    ilBajo = IL ? IL.areas.filter(a => a.estado === "bajo") : [],
    ilSin = IL ? IL.areas.filter(a => a.estado === "sinLum") : [],
    ilNom = a => a.nom || a.tipo || "Ambiente";
  if (ilBajo.length)
    add(
      "aviso",
      `${ilBajo.length} ambiente${ilBajo.length > 1 ? "s" : ""} con menos iluminancia que la pedida (cálculo de iluminación)`,
      ilBajo.flatMap(a => [a.id, ...a.ids]),
      ilBajo
        .slice(0, 6)
        .map(
          a =>
            `${ilNom(a)}: ${fmt(a.EmR, 0)} lx de ${fmt(a.Em, 0)} lx con ${a.n} luminaria${a.n > 1 ? "s" : ""}${a.N ? `; hacen falta ${a.N}` : ""}`
        )
        .join("; ") +
        ". Agregue luminarias o use otras de más flujo (Ambientes e iluminación › Cálculo de iluminación; EM.010, Art. 6)."
    );
  if (ilSin.length)
    add(
      "info",
      `${ilSin.length} ambiente${ilSin.length > 1 ? "s" : ""} sin luminarias dibujadas`,
      ilSin.map(a => a.id),
      ilSin
        .slice(0, 6)
        .map(
          a => `${ilNom(a)}: pide ${fmt(a.Em, 0)} lx${a.N ? `, hacen falta ${a.N} luminaria${a.N > 1 ? "s" : ""}` : ""}`
        )
        .join("; ") + ". El número sale del cálculo de iluminación (Ambientes e iluminación)."
    );
  const lugar = new Map(sims.map(e => [e.id, ambDe(e.x, e.y)])),
    duchas = dpDuchas(),
    // Duchas o tinas de un ambiente: las que tienen su centro adentro
    duchasDe = a => duchas.filter(u => plDentro((u.caja[0] + u.caja[2]) / 2, (u.caja[1] + u.caja[3]) / 2, a.pts)),
    banos = amb.filter(a => a.ar.amb === "bano");
  // Baños sin ducha o tina reconocida: las distancias no se pueden medir
  const sinDucha = banos.filter(a => !duchasDe(a).length);
  if (sinDucha.length)
    add(
      "info",
      `${sinDucha.length} baño${sinDucha.length > 1 ? "s" : ""} sin ducha o tina reconocida en el plano`,
      sinDucha.map(a => a.id),
      "Elija las líneas de la ducha o tina en la arquitectura y, con clic derecho, «Es una ducha o tina»: así se miden las distancias de los tomacorrientes e interruptores (CNE-U 150-702(14) y 170-326)."
    );
  // Circuito del cálculo (con el diseño) de una salida: para saber si tiene diferencial
  const circ =
      typeof LAST !== "undefined" && LAST && Array.isArray(LAST.circ)
        ? LAST.circ.filter(q => q.src && q.src.t === "plano")
        : [],
    circDe = e => circ.find(q => q.src.tab === e.tab && q.src.cir === e.cir) || null;
  sims.forEach(e => {
    const a = lugar.get(e.id);
    if (!a || (a.ar.amb !== "bano" && a.ar.amb !== "lav")) return;
    const du = duchasDe(a),
      d = du.length ? Math.min(...du.map(u => dpDistCaja(e.x, e.y, u.caja))) * f : null;
    if (esToma(e)) {
      if (a.ar.amb === "bano" && d !== null) {
        if (d < 0.5)
          add(
            "seg",
            `${nom(a)}: tomacorriente a ${m(d)} m de la ducha o tina`,
            [e.id],
            "CNE-U 150-702(14): nunca a menos de 500 mm de la tina o del compartimiento de ducha (medido en horizontal, sin atravesar paredes)."
          );
        else if (d < 1)
          add(
            "aviso",
            `${nom(a)}: tomacorriente a ${m(d)} m de la ducha o tina`,
            [e.id],
            "CNE-U 150-702(14): en la medida de lo posible, a por lo menos 1 m de la tina o de la ducha."
          );
      }
      // Diferencial: en el baño (sin ducha reconocida se supone cerca) y en la lavandería a menos de 3 m de una ducha
      const cerca = d !== null ? d < 3 : a.ar.amb === "bano",
        q = cerca && e.cir ? circDe(e) : null;
      if (q && !q.idName)
        add(
          "seg",
          `${nom(a)}: tomacorriente del ${e.cir} sin interruptor diferencial`,
          [e.id],
          "CNE-U 150-700(13): los tomacorrientes de baños y lavanderías a menos de 3 m de la tina o ducha deben estar protegidos por un interruptor diferencial para la protección de personas."
        );
    } else if (esInt(e) && d !== null && d < C.duc)
      add(
        "seg",
        `${nom(a)}: interruptor a ${m(d)} m de la ducha o tina`,
        [e.id],
        `CNE-U 170-326(3): los interruptores no deben estar al alcance de una persona en la ducha o la tina. Alcance: ${m(C.duc)} m (criterio de la plataforma, editable arriba).`
      );
  });
  // Circuitos: salidas de cada circuito (tablero y circuito)
  const grupos = new Map();
  sims.forEach(e => {
    if (!e.cir || !clase(e)) return;
    const k = (e.tab || "") + "|" + e.cir;
    (grupos.get(k) || grupos.set(k, []).get(k)).push(e);
  });
  const nomCir = l => {
    const tb = D.els.find(x => x.id === l[0].tab);
    return `${l[0].cir}${tb && tb.nom ? " de " + tb.nom : ""}`;
  };
  grupos.forEach(l => {
    // Lavandería: sus tomacorrientes en un circuito que no alimenta nada más
    const enLav = l.filter(e => esToma(e) && lugar.get(e.id) && lugar.get(e.id).ar.amb === "lav");
    if (enLav.length) {
      const otras = l.filter(e => !enLav.includes(e));
      if (otras.length)
        add(
          "seg",
          `${nomCir(l)}: los tomacorrientes de la lavandería comparten el circuito con ${otras.length} salida${otras.length > 1 ? "s" : ""} más`,
          [...enLav, ...otras].map(e => e.id),
          "CNE-U 150-704(7): debe preverse un circuito derivado independiente para los tomacorrientes de la lavandería."
        );
    }
    // Aire acondicionado: circuitos que no alimentan otros electrodomésticos
    const aire = l.filter(e => e.k === "aire" || (clase(e) === "esp" && (e.ctp || (PL_ESP[e.k] || [])[0]) === "aire"));
    if (aire.length && aire.length < l.length)
      add(
        "seg",
        `${nomCir(l)}: el aire acondicionado comparte el circuito con otras salidas`,
        l.map(e => e.id),
        "CNE-U 150-704(12): uno o más circuitos derivados independientes para el aire acondicionado, que no alimenten a otro tipo de electrodomésticos."
      );
    // Electrodomésticos de más de 15 A: circuito independiente
    l.filter(e => clase(e) === "esp" && !aire.includes(e)).forEach(e => {
      const I = dpCorriente(e);
      if (I > 15 && l.length > 1)
        add(
          "seg",
          `${nomCir(l)}: ${e.cn || DS_CAT[e.k].n} de ${m(I)} A comparte el circuito`,
          l.map(x => x.id),
          "CNE-U 150-702(2): todo electrodoméstico de más de 15 A es una instalación fija, con su medio de desconexión y protección, alimentado desde un circuito derivado independiente."
        );
    });
  });
  // Escaleras: iluminadas y con interruptores de tres vías (los de la otra planta cuentan por su letra de encendido)
  amb
    .filter(a => a.ar.amb === "esc")
    .forEach(a => {
      const luces = sims.filter(e => clase(e) === "al" && lugar.get(e.id) === a);
      if (!luces.length)
        return add(
          "seg",
          `${nom(a)}: sin alumbrado`,
          [a.id],
          "CNE-U 170-328(1): todas las escaleras de una unidad de vivienda deben ser iluminadas."
        );
      const letras = new Set(luces.map(e => e.enc).filter(Boolean)),
        tres = sims.filter(e => DP_3V.has(e.k) && dsLetras(e).some(l => letras.has(l)));
      if (tres.length < 2)
        add(
          "seg",
          `${nom(a)}: su alumbrado no tiene interruptores de tres vías arriba y abajo`,
          [a.id, ...luces.map(e => e.id), ...tres.map(e => e.id)],
          "CNE-U 170-328(1): con cuatro o más peldaños, el alumbrado se controla con interruptores de tres vías (o su equivalente) en la cabecera y en la base; ponga a los dos la letra de encendido de estas luminarias. 170-328(2): las que van a un sótano o azotea sin áreas terminadas pueden tener un solo interruptor al inicio."
        );
    });
}
/* Duchas y tinas: un rectángulo celeste (las marcadas a mano, con línea continua; las reconocidas por su nombre, con
   línea de trazos) con el rótulo «Ducha o tina» cuando cabe. No se imprime ni se exporta: es solo una ayuda en pantalla */
function dpDibDuchas(g, d) {
  if (!PL_MOD || !EPL || !dpVerDuchas()) return;
  g.save();
  g.strokeStyle = "#0288d1";
  g.fillStyle = "rgba(2, 136, 209, 0.08)";
  g.lineWidth = 1.5 * d;
  g.font = `600 ${9.5 * d}px "IBM Plex Sans", Arial, sans-serif`;
  dpDuchas().forEach(u => {
    const [x0, y0] = plAPant(u.caja[0], u.caja[3]),
      [x1, y1] = plAPant(u.caja[2], u.caja[1]);
    g.setLineDash(u.m ? [] : [4 * d, 3 * d]);
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    if (x1 - x0 > 70 * d) {
      g.fillStyle = "#0288d1";
      g.fillText("Ducha o tina", x0 + 3 * d, y0 - 3 * d);
      g.fillStyle = "rgba(2, 136, 209, 0.08)";
    }
  });
  g.restore();
}
