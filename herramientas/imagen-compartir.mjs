/* Imagen que se ve al compartir el enlace de la plataforma (og.png, 1200 × 630). La arma
   herramientas/manual-capturas.mjs («npm run manual-capturas -- og») sobre la propia plataforma, con su logo, sus
   letras, el plano de la vivienda de ejemplo (window.OG_SVG), su diagrama unifilar (window.OG_UNI) y su resultado
   (window.OG_R). El texto se evalúa en la página. */
export const imagenCompartir = `(() => {
  const { md, a0, dv } = window.OG_R,
    normas = [
      ["CNE-U", "Código Nacional de", "Electricidad – Utilización"],
      ["EM.010", "RNE · Instalaciones", "eléctricas interiores"],
      ["DGE", "Símbolos gráficos", "en electricidad"],
      ["DGE", "Conexiones eléctricas", "en baja tensión"],
      ["OE.5", "Norma Técnica", "de Metrados"]
    ],
    dato = (t, v, c = "") => '<div class="' + c + '"><small>' + t + '</small><b>' + v + '</b></div>',
    d = document.createElement("div");
  document.querySelectorAll(".welcome, #acceso, .toast, #toast").forEach(x => (x.hidden = true));
  d.id = "ogImg";
  d.innerHTML = \`<style>
    #ogImg{position:fixed;inset:0;z-index:999999;width:1200px;height:630px;background:#0b0e12;font-family:"IBM Plex Sans",Arial,sans-serif;color:#fff;overflow:hidden}
    #ogImg *{box-sizing:border-box}
    #ogImg>div{position:absolute}
    #ogImg .fo{inset:0;background:linear-gradient(90deg,rgba(11,14,18,.7) 0,rgba(11,14,18,.85) 42%,rgba(11,14,18,.35) 100%),linear-gradient(0deg,#0b0e12 12%,transparent 60%),url(img/torres-noche.jpg) -190px -60px/1400px auto}
    #ogImg .br{left:560px;top:20px;width:720px;height:520px;background:radial-gradient(closest-side,rgba(255,200,0,.22),transparent)}
    #ogImg .iz{left:48px;top:58px;width:430px;height:470px;display:flex;flex-direction:column}
    #ogImg .iz svg{height:84px;width:172px;display:block}
    #ogImg h1{font:600 43px/1.13 "IBM Plex Serif",Georgia,serif;margin:36px 0 0;color:#fff;border:0;padding:0;letter-spacing:-.005em}
    #ogImg h1 em{font-style:normal;color:#ffc800}
    #ogImg .ra{width:76px;height:4px;background:#ffc800;margin:24px 0 20px}
    #ogImg p{font-size:20px;line-height:1.42;color:#d5d9de;margin:0}
    #ogImg .ho{left:706px;top:20px;width:466px;height:424px;background:#fff;border-radius:5px;padding:10px;box-shadow:0 18px 44px rgba(0,0,0,.6);transform:rotate(1.6deg)}
    #ogImg .ho svg{width:100%;height:100%;display:block}
    #ogImg .ve{left:506px;top:44px;width:540px;height:440px;border-radius:9px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.75),0 0 0 1px #3b424b;display:flex;flex-direction:column;background:#fff}
    #ogImg .ti{height:34px;flex:none;background:#14181d;display:flex;align-items:center;gap:10px;padding:0 14px;font-size:14px;color:#e9ebed}
    #ogImg .ti svg{height:16px;width:33px}
    #ogImg .ti i{margin-left:auto;display:flex;gap:8px}
    #ogImg .ti i::before,#ogImg .ti i::after,#ogImg .ti i u{content:"";width:10px;height:10px;border-radius:50%;background:#454c55}
    #ogImg .ti i::after{background:#ffc800}
    #ogImg .ci{height:30px;flex:none;background:#1d2228;border-bottom:3px solid #ffc800;display:flex;gap:4px;padding:0 10px;font-size:13px;color:#aeb4bb}
    #ogImg .ci span{line-height:27px;padding:0 11px}
    #ogImg .ci .on{background:#ffc800;color:#111;font-weight:600;border-radius:4px 4px 0 0}
    #ogImg .pl{flex:1;min-height:0;padding:10px 12px 0;background:#fff;display:flex;justify-content:center}
    #ogImg .pl svg{flex:none;display:block}
    #ogImg .rs{left:640px;top:456px;width:530px;height:70px;background:#14181d;border:1px solid #3b424b;border-left:5px solid #ffc800;border-radius:8px;box-shadow:0 14px 34px rgba(0,0,0,.7);display:flex;align-items:center;justify-content:space-between;padding:0 22px}
    #ogImg .rs small{display:block;font-size:13px;color:#b5bbc2;line-height:17px;margin-bottom:3px;white-space:nowrap}
    #ogImg .rs b{color:#fff;display:block;font:600 21px/26px "IBM Plex Sans",Arial,sans-serif;white-space:nowrap}
    #ogImg .rs .ok b{color:#59d98a}
    #ogImg .no{left:0;right:0;bottom:0;height:88px;background:#ffc800;color:#111;display:grid;grid-template-columns:repeat(5,auto);justify-content:space-between;align-items:center;padding:0 34px 0 48px}
    #ogImg .no div{display:flex;align-items:center;gap:10px}
    #ogImg .no b{flex:none;font:600 15px/30px "IBM Plex Mono",monospace;background:#111;color:#ffc800;border-radius:4px;padding:0 9px}
    #ogImg .no span{font-size:13.5px;line-height:1.28;font-weight:500;white-space:nowrap}
  </style>
  <div class="fo"></div><div class="br"></div>
  <div class="iz"><svg viewBox="140 265 1640 795"><use href="#jmg-logo"></use></svg>
    <h1>Diseño y cálculo de <em>instalaciones eléctricas</em> interiores</h1><div class="ra"></div>
    <p>Dibuje sobre el plano y obtenga el cálculo, las láminas, el metrado y la memoria.</p></div>
  <div class="ho">\${window.OG_UNI}</div>
  <div class="ve"><div class="ti"><svg viewBox="140 265 1640 795"><use href="#jmg-logo"></use></svg>Editor de diseño<i><u></u></i></div>
    <div class="ci"><span>Inicio</span><span>Insertar</span><span class="on">Dibujo</span><span>Medir</span><span>Vista</span><span>Láminas</span><span>Revisión</span></div>
    <div class="pl">\${window.OG_SVG}</div></div>
  <div class="rs">\${dato("Máxima demanda", fmt(md / 1000, 2) + " kW")}\${dato("Alimentador", a0.s.n + "-1×" + a0.S + " mm²")}\${dato("Caída de tensión", fmt(dv, 2) + " %")}\${dato("Estado", "✓ Conforme", "ok")}</div>
  <div class="no">\${normas.map(([a, b, c]) => "<div><b>" + a + "</b><span>" + b + "<br>" + c + "</span></div>").join("")}</div>\`;
  document.body.appendChild(d);
  // Del plano: solo la zona dibujada, sin el marco ni la columna del rótulo
  const s = d.querySelector(".pl svg"),
    vb = s.viewBox.baseVal,
    zona = [vb.width * 0.175, vb.height * 0.262, vb.width * 0.42, vb.height * 0.465];
  s.setAttribute("viewBox", zona.join(" "));
  d.querySelectorAll(".pl svg, .ho svg").forEach(x => {
    x.removeAttribute("width");
    x.removeAttribute("height");
    x.removeAttribute("style");
  });
  s.style.cssText = "height:342px;width:" + (342 * zona[2]) / zona[3] + "px";
  d.querySelector(".ho svg").setAttribute("preserveAspectRatio", "xMaxYMin slice");
  // Trazos más gruesos y grises más oscuros, para que se lean en la miniatura
  s.querySelectorAll("[stroke-width]").forEach(x => x.setAttribute("stroke-width", x.getAttribute("stroke-width") * 2.8));
  s.querySelectorAll("[stroke='#8a939d']").forEach(x => x.setAttribute("stroke", "#59636e"));
  s.querySelectorAll("[fill='#8a939d']").forEach(x => x.setAttribute("fill", "#3c454e"));
  return 1;
})()`;
