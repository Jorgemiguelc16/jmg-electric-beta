/* COLOCAR INTERRUPTORES (diseño automático, fase B3a)
   En cada ambiente con luminarias de alumbrado normal (las de emergencia y señalización no cuentan), su interruptor
   junto a la puerta, y la letra de encendido que lo une con sus luminarias.
   Norma:
   · Escalera de una vivienda con cuatro o más peldaños, CNE-U 170-328(1): interruptores de tres vías en la base y en
     la cabecera. Se coloca uno de tres vías en la escalera de cada planta, con la misma letra; se unen por el
     montante. Si la escalera va a un sótano o azotea sin áreas terminadas, 170-328(2) permite uno solo (elija
     «Unipolar» en su fila).
   · Baño, CNE-U 170-326(3): el interruptor no debe quedar al alcance de una persona en la ducha o la tina. Si junto a
     la puerta, por dentro, queda más cerca que el alcance de la Revisión (criterio, 0.60 m), va por fuera de la puerta.
   Criterios del proyectista (rotulados en la ventana):
   · Uno unipolar por ambiente, junto a su puerta principal: la que da al pasadizo, la sala o el comedor, la escalera
     (en ese orden); si no, la más ancha. Las puertas son las del plano de arquitectura (el arco de la hoja).
   · Del lado de la manija (el extremo del vano opuesto a la bisagra), a 0.15 m del vano, por dentro y pegado al
     muro; a la altura de Parámetros › Alturas (interruptor).
   · Letras de encendido por planta (a, b, c…), sin repetir las que ya tiene la planta; si las luminarias del
     ambiente ya tienen una sola letra, se usa esa. Las luminarias del ambiente quedan con la letra de su interruptor.
   Ventana con una fila por ambiente, vista previa en el plano y Ctrl+Z para deshacer (pieza común:
   js/editor/ambientes/colocar-ventana.js). Los interruptores quedan sin circuito: se asignan con los circuitos. */
const IT = colocarVentana({
  id: "it",
  clave: "jmg-electric-colocar-interruptores",
  tam: { w: 1000, h: 560, minW: 680, minH: 300 },
  volverA: "amb",
  nombre: ["interruptor", "colocado", "interruptores"],
  propuesta: () => itPropuesta(),
  idDe: x => x.id,
  listo: x => x.si && !!x.P,
  cuantos: x => (x.si && x.P ? 1 : 0),
  quitar: x => x.ints,
  pos: x => [x.P],
  sims: x => [{ k: x.k, ...dsApoyar(x.k, [x.P.x, x.P.y], -x.P.nx, -x.P.ny) }],
  extra: x => ({ enc: x.letra }),
  // Las luminarias del ambiente se encienden con la letra de su interruptor
  alColocar: x => {
    const ids = new Set(x.lums);
    dsD().els.forEach(e => {
      if (ids.has(e.id)) e.enc = x.letra;
    });
  },
  filas: L => itFilas(L),
  cambio: (t, d) => {
    if (d.itK !== undefined) IT.sel[d.itK] = { ...(IT.sel[d.itK] || {}), k: t.value };
  }
});
// Criterios del proyectista (m): distancia del interruptor al vano de la puerta, hasta dónde se busca una puerta
// (bisagra a menos de esto del borde del ambiente: el espesor del muro)
// y de la jamba al extremo de la hoja cerrada
const IT_CRIT = { vano: 0.15, muro: 0.35, jamba: 0.25 };
// Símbolos que se pueden elegir en cada fila
const IT_SIMB = ["int", "int2", "int3"];
// Prioridad de la puerta principal según el ambiente al que da (menor, mejor; sin ambiente: el exterior)
const IT_HACIA = { pas: 0, sala: 1, com: 1, esc: 2 };
const itLuminaria = (e, lums) => {
  if (e.t !== "sim" || plArt(e.k)[0] !== "al" || LUM_EMER.has(e.k)) return false;
  const t = e.lt && lums.get(e.lt);
  return !(t && t.emer);
};
// Distancia de un punto a un segmento (unidades del dibujo) y el parámetro del punto más cercano
function itProy(px, py, L) {
  const t = Math.max(0, Math.min(1, ((px - L.ax) * L.dx + (py - L.ay) * L.dy) / (L.l * L.l))),
    x = L.ax + L.dx * t,
    y = L.ay + L.dy * t;
  return { d: Math.hypot(px - x, py - y), s: L.s0 + L.l * t, x, y };
}
// Punto del borde B más cercano a (px, py): { d, s }
function itCercano(B, px, py) {
  let m = null;
  B.lados.forEach(L => {
    const q = itProy(px, py, L);
    if (!m || q.d < m.d) m = q;
  });
  return m;
}
/* Puertas del plano: bisagra (x, y), ancho de la hoja r y los dos extremos del arco (a, b), en unidades del dibujo.
   Cuál es la hoja cerrada (l: la manija): la cerrada cruza el vano y su extremo llega a la otra jamba, donde termina
   un muro; la abierta queda dentro del ambiente, lejos de los extremos de los muros. Se cuentan los vértices de los
   muros (capas de muros, sin las puertas) a menos de IT_CRIT.jamba de cada extremo. Si empatan, con dentro(x, y) (el
   punto está en algún ambiente): se cuentan los puntos a uno y otro lado de cada hoja que caen en un ambiente, y la
   cerrada (en el muro, entre ambientes) tiene menos. Si también empatan, se decide en itPuertasDe con el borde. */
function itPuertas(dentro, f = 1) {
  if (typeof PL_MOD === "undefined" || !PL_MOD || !Array.isArray(PL_MOD.trazos)) return [];
  const P = [],
    mur = typeof dpCapasMuro === "function" ? dpCapasMuro() : null,
    // Vértices de los muros
    V = [];
  PL_MOD.trazos.forEach(t => {
    if (!Array.isArray(t.p) || t.ent === "ARC" || t.ent === "CIRCLE") return;
    if (DP_PUERTA.test(t.capa) || DP_PUERTA.test(t.bl || "")) return;
    if (mur ? !mur.has(t.capa) : DP_NO_MURO.test(t.capa)) return;
    for (let i = 0; i + 1 < t.p.length; i += 2) V.push(t.p[i], t.p[i + 1]);
  });
  const jamba = IT_CRIT.jamba / f,
    cerca = ([x, y]) => {
      let n = 0;
      for (let i = 0; i < V.length; i += 2) if (Math.abs(V[i] - x) < jamba && Math.abs(V[i + 1] - y) < jamba) n++;
      return n;
    };
  PL_MOD.trazos.forEach(t => {
    if (!dpEsBarrido(t)) return;
    const R = dpRadiosPuerta(t);
    if (!R) return;
    const r = Math.hypot(R[2] - R[0], R[3] - R[1]);
    if (r <= 0) return;
    const p = { x: R[0], y: R[1], r, a: [R[2], R[3]], b: [R[4], R[5]] },
      ja = cerca(p.a),
      jb = cerca(p.b);
    if (ja !== jb) p.l = ja > jb ? p.a : p.b;
    else if (dentro) {
      const e = 0.04 / f,
        cuenta = ([qx, qy]) => {
          const dx = (qx - p.x) / r,
            dy = (qy - p.y) / r;
          let n = 0;
          [0.25, 0.5, 0.75].forEach(t => {
            const x = p.x + (qx - p.x) * t,
              y = p.y + (qy - p.y) * t;
            if (dentro(x - dy * e, y + dx * e)) n++;
            if (dentro(x + dy * e, y - dx * e)) n++;
          });
          return n;
        },
        na = cuenta(p.a),
        nb = cuenta(p.b);
      if (na !== nb) p.l = na < nb ? p.a : p.b;
    }
    P.push(p);
  });
  return P;
}
// Puertas de un ambiente (borde B): la bisagra a menos del espesor del muro de su borde; la manija, la de itPuertas o,
// si allí no se pudo decidir, el extremo del arco más cercano al borde
function itPuertasDe(B, puertas, f) {
  const lim = IT_CRIT.muro / f;
  return puertas
    .map(p => {
      const h = itCercano(B, p.x, p.y);
      if (!h || h.d > lim) return null;
      const ca = itCercano(B, ...p.a),
        cb = itCercano(B, ...p.b),
        [l, o] = p.l ? (p.l === p.a ? [p.a, p.b] : [p.b, p.a]) : ca.d <= cb.d ? [p.a, p.b] : [p.b, p.a];
      return { ...p, lx: l[0], ly: l[1], ox: o[0], oy: o[1], sH: h.s };
    })
    .filter(Boolean);
}
/* Lugar del interruptor junto a la puerta q en el borde B: del lado de la manija, a IT_CRIT.vano del vano. Devuelve
   { x, y, nx, ny } (normal hacia adentro) */
function itJunto(B, q, f) {
  const sL = itCercano(B, q.lx, q.ly).s;
  let d = sL - q.sH;
  if (d > B.P / 2) d -= B.P;
  if (d < -B.P / 2) d += B.P;
  return B.en(sL + Math.sign(d || 1) * (IT_CRIT.vano / f));
}
// Siguiente letra de encendido libre: a…z, luego a1…z1, a2…
function itLetra(usadas) {
  for (let n = 0; n < 50; n++)
    for (let c = 97; c <= 122; c++) {
      const l = String.fromCharCode(c) + (n ? n : "");
      if (!usadas.has(l)) {
        usadas.add(l);
        return l;
      }
    }
  return "";
}
function itPropuesta() {
  const D = dsD();
  if (!D) return [];
  const f = EPL.f || 1,
    modo = $("itModo").value,
    pl = EPL.plantas || [],
    lums = new Map((D.lums || []).filter(t => t && t.id).map(t => [t.id, t])),
    plantaDe = (x, y) => pl.findIndex(p => x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1),
    areas = D.els
      .filter(e => e.ar && e.t === "lin" && Array.isArray(e.pts) && e.pts.length >= 6 && e.ar.tp !== "ext")
      .map(e => ({ e, a: plAreaPol(e.pts) }))
      .filter(o => o.a > 0),
    // El área más pequeña que contiene un punto
    areaDe = (x, y) => {
      let m = null;
      areas.forEach(o => {
        if ((!m || o.a < m.a) && plDentro(x, y, o.e.pts)) m = o;
      });
      return m;
    },
    puertas = itPuertas((x, y) => areas.some(o => plDentro(x, y, o.e.pts)), f),
    luz = new Map(areas.map(o => [o.e, []])),
    ints = new Map(areas.map(o => [o.e, []]));
  D.els.forEach(s => {
    if (s.t !== "sim") return;
    const o = itLuminaria(s, lums) ? luz : dsEsInt(s) ? ints : null;
    if (!o) return;
    const a = areaDe(s.x, s.y);
    if (a) o.get(a.e).push(s);
  });
  const duchas = typeof dpDuchas === "function" ? dpDuchas() : [],
    alcance = (typeof dsCrit === "function" ? dsCrit().duc : 0.6) || 0.6,
    // Letras que ya tiene cada planta (las de los ambientes que se reemplazan quedan libres)
    usadas = new Map();
  const filas = areas
    .filter(o => luz.get(o.e).length)
    .map(({ e }) => {
      let cx = 0,
        cy = 0;
      for (let i = 0; i < e.pts.length; i += 2) {
        cx += e.pts[i];
        cy += e.pts[i + 1];
      }
      return { e, ip: plantaDe(cx / (e.pts.length / 2), cy / (e.pts.length / 2)) };
    })
    .filter(o => IT.pl < 0 || o.ip === IT.pl)
    .sort(
      (a, b) =>
        a.ip - b.ip || dpOrdAmb(a.e.ar.amb) - dpOrdAmb(b.e.ar.amb) || (a.e.ar.n || "").localeCompare(b.e.ar.n || "")
    )
    .map(({ e, ip }) => {
      const S = IT.sel[e.id] || {},
        amb = e.ar.amb || "",
        t = PL_AMB[amb],
        L = luz.get(e),
        I = ints.get(e),
        bloq = modo === "sin" && I.length > 0,
        B = ctBorde(e.pts),
        // Puerta principal: la que da al pasadizo, la sala o el comedor, la escalera; si no, la más ancha
        ps = itPuertasDe(B, puertas, f).map(q => {
          const mx = (q.x + q.lx) / 2,
            my = (q.y + q.ly) / 2,
            c = itCercano(B, mx, my),
            p = B.en(c.s),
            otra = areaDe(p.x - p.nx * (0.4 / f), p.y - p.ny * (0.4 / f)),
            hacia = otra && otra.e !== e ? otra.e : null;
          return { ...q, hacia, pri: hacia ? (IT_HACIA[hacia.ar.amb] ?? 3) : 2.5 };
        }),
        q = ps.sort((a, b) => a.pri - b.pri || b.r - a.r)[0] || null;
      let P = q ? itJunto(B, q, f) : null,
        fuera = false;
      // Baño: fuera del alcance de la ducha o la tina (170-326(3)); si no, por fuera de la puerta
      if (P && amb === "bano" && q.hacia) {
        const du = duchas.filter(u => plDentro((u.caja[0] + u.caja[2]) / 2, (u.caja[1] + u.caja[3]) / 2, e.pts));
        if (du.length && Math.min(...du.map(u => dpDistCaja(P.x, P.y, u.caja))) * f < alcance) {
          const B2 = ctBorde(q.hacia.pts),
            q2 = itPuertasDe(B2, [q], f)[0];
          if (q2) {
            P = itJunto(B2, q2, f);
            fuera = true;
          }
        }
      }
      const k = IT_SIMB.includes(S.k) ? S.k : amb === "esc" ? "int3" : "int",
        letras = [...new Set(L.map(s => s.enc).filter(Boolean))];
      return {
        e,
        id: e.id,
        ip,
        nom: e.ar.n || (t ? t.n : "") || "Ambiente",
        tipo: t ? t.n : "",
        amb,
        lums: L.map(s => s.id),
        nLum: L.length,
        ints: bloq ? [] : I.map(s => s.id),
        tiene: I.length,
        q,
        P,
        fuera,
        k,
        letra0: letras.length === 1 ? letras[0] : "",
        bloq,
        si: !bloq && !!P && S.si !== false
      };
    });
  // Letras por planta: se reservan las que quedan en el plano (las de los interruptores que no se reemplazan y las de
  // las luminarias de otros ambientes); la escalera usa una sola letra en todas las plantas
  const deP = ip => usadas.get(ip) || usadas.set(ip, new Set()).get(ip),
    quitados = new Set(filas.filter(x => x.si).flatMap(x => x.ints)),
    propias = new Set(filas.filter(x => x.si).flatMap(x => x.lums));
  D.els.forEach(s => {
    if (!s.enc || quitados.has(s.id) || propias.has(s.id) || !dsConEnc(s)) return;
    const U = deP(plantaDe(s.x, s.y));
    dsLetras(s).forEach(l => U.add(l.trim()));
  });
  // Primero las letras que ya tenían las luminarias (si están libres en su planta), luego las nuevas
  let letraEsc = "";
  const todas = () => new Set([...usadas.values()].flatMap(u => [...u]));
  filas.forEach(x => {
    const U = deP(x.ip);
    if (!x.si || !x.letra0 || U.has(x.letra0)) return;
    if (x.amb === "esc" && x.k === "int3") {
      if (letraEsc || todas().has(x.letra0)) return;
      letraEsc = x.letra0;
    }
    x.letra = x.letra0;
    U.add(x.letra0);
  });
  filas.forEach(x => {
    if (!x.si || x.letra) return;
    const U = deP(x.ip);
    if (x.amb === "esc" && x.k === "int3") {
      // La escalera usa una sola letra en todas las plantas
      if (!letraEsc) letraEsc = itLetra(todas());
      x.letra = letraEsc;
      U.add(letraEsc);
    } else x.letra = itLetra(U);
  });
  return filas;
}
// Nota de una fila: por qué no se coloca o qué revisar
function itNota(x) {
  if (x.bloq) return `ya tiene ${x.tiene}`;
  if (!x.q) return "sin puerta en el plano: colóquelo a mano";
  const t = [];
  if (!x.bloq && x.tiene) t.push(`reemplaza ${x.tiene}`);
  if (x.amb === "esc")
    t.push(x.k === "int3" ? "tres vías, 170-328(1): únalo con el de la otra planta" : "uno solo, 170-328(2)");
  if (x.fuera) t.push("por fuera de la puerta: lejos de la ducha, 170-326(3)");
  return t.join(" · ");
}
// Filas de la ventana: una por ambiente con luminarias
function itFilas(L) {
  const fila = x => {
    const op = IT_SIMB.map(
        k => `<option value="${k}"${k === x.k ? " selected" : ""}>${esc(DS_CAT[k].n)}</option>`
      ).join(""),
      hacia = !x.q
        ? "—"
        : x.q.hacia
          ? esc(x.q.hacia.ar.n || (PL_AMB[x.q.hacia.ar.amb] || {}).n || "otro ambiente")
          : "exterior";
    return `<div class="it-fila${x.bloq || !x.P ? " lc-bloq" : ""}"><input type="checkbox" data-it-si="${x.id}"${x.si ? " checked" : ""}${x.bloq || !x.P ? " disabled" : ""} aria-label="Colocar en ${esc(x.nom)}"><span class="il-nom"><b>${esc(x.nom)}</b><small>${esc(x.tipo || "sin tipo")}</small></span><span class="am-n">${x.nLum}</span><span title="Puerta junto a la que va el interruptor (criterio: la que da al pasadizo, la sala o la escalera)">${hacia}</span><select data-it-k="${x.id}" aria-label="Interruptor para ${esc(x.nom)}"${x.bloq ? " disabled" : ""}>${op}</select><span class="am-n"><b>${x.si && x.letra ? esc(x.letra) : "—"}</b></span><span class="lc-nota">${esc(itNota(x))}</span></div>`;
  };
  $("itLista").innerHTML = L.length
    ? `<div class="it-fila il-cab"><span></span><span>Ambiente</span><span class="am-n" title="Luminarias de alumbrado normal del ambiente">Luminarias</span><span>Puerta hacia</span><span>Interruptor</span><span class="am-n" title="Letra de encendido: une el interruptor con sus luminarias">Letra</span><span></span></div>` +
      L.map(fila).join("")
    : '<p class="rev-ok">No hay ambientes con luminarias. Coloque primero las luminarias (Colocar luminarias).</p>';
}
const itAbrir = () => IT.abrir();
const itSobre = (g, d) => IT.sobre(g, d);
