/* MANUAL · Portada, índice y armado del documento (se carga al final). */
/* ---------- portada e índice ---------- */
const portada=`<section class="portada"><div class="top"><img src="${typeof LOGO_JPG==="string"?LOGO_JPG:"../logo.png"}" alt=""><div><b>JMG Projects &amp; Energy</b><span>JMG - ELECTRIC · versión ${VERSION}</span></div></div>
<div class="mid"><p class="eye">Documentación</p><h1>Manual de usuario y referencia técnica</h1><p class="sub">Diseño y cálculo de instalaciones eléctricas interiores en viviendas, edificios multifamiliares, oficinas, comercios, escuelas, hospitales y hoteles</p></div>
<dl><dt>Aplicación</dt><dd>JMG - ELECTRIC ${VERSION} · jorgemiguelc16.github.io/jmg-electric</dd><dt>Normativa</dt><dd>CNE-Utilización · RNE EM.010 · Normas DGE de símbolos y de conexiones · Norma Técnica de Metrados</dd><dt>Autor</dt><dd>Jorge Miguel Condori Huayllani</dd><dt>Fecha</dt><dd>${fecha}</dd></dl>
<div class="foot"><span>Parte I · Guía para empezar</span><span>Parte II · Manual de usuario</span><span>Parte III · Referencia técnica</span></div></section>`;
const indice=`<section class="cap toc"><h1>Índice</h1><ol>${TOC.map(([n,t,c,id])=>`<li class="${c}"><a href="#${id}"><span>${n}</span>${t}</a></li>`).join("")}</ol></section>`;
// Referencias a capítulos: {{título}} → su número
const capNum=t=>(TOC.find(x=>x[1]===t)||["?"])[0];
document.getElementById("doc").innerHTML=portada+indice+B.replace(/\{\{(.+?)\}\}/g,(m,t)=>capNum(t));
document.title="JMG-ELECTRIC - Manual de usuario y referencia técnica "+VERSION;
