/* MANUAL · Ayudas para escribir los capítulos: títulos numerados, tablas, figuras y pasos. */
/* ---------- utilidades ---------- */
const f=(x,d=2)=>Number.isFinite(x)?x.toLocaleString("es-PE",{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:false}):"—";
const mi=s=>`<i>${s}</i>`, sb=(v,s)=>`<i>${v}</i><sub>${s}</sub>`, fr=(a,b)=>`<span class="mf"><span>${a}</span><span>${b}</span></span>`, sq=x=>`√<span class="ms">${x}</span>`, mx=x=>`<span class="mx">${x}</span>`;
const tbl=(head,rows,cls="")=>`<table class="${cls}"><thead><tr>${head.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const kv=rows=>`<table class="kv"><tbody>${rows.map(([k,v])=>`<tr><th>${k}</th><td>${v}</td></tr>`).join("")}</tbody></table>`;
// Las figuras y los pasos se numeran solos, en el orden del documento
let nFig=0, nPaso=0;
const fig=(img,txt)=>`<figure class="fig"><img src="img/${img}.${/^g-/.test(img)?"jpg":"png"}" alt=""><figcaption>Figura ${++nFig}. ${txt}</figcaption></figure>`;
/* Un paso de la guía. o: txt (antes de los pasos), haga (lista), vera, txt2, no (si no sale), fig y fig2 [imagen, texto] */
const paso=(t,o)=>`<div class="paso">`+sub(`Paso ${++nPaso}. ${t}`)+(o.txt||"")+(o.haga?`<ol class="haga">${o.haga.map(x=>`<li>${x}</li>`).join("")}</ol>`:"")+
  (o.vera?`<p class="vera"><b>Verá:</b> ${o.vera}</p>`:"")+(o.txt2||"")+(o.no?`<p class="sino"><b>Ojo:</b> ${o.no}</p>`:"")+[o.fig,o.fig2].filter(Boolean).map(x=>fig(...x)).join("")+`</div>`;
// Número del capítulo con ese título; se resuelve al armar el documento (7-portada.js)
const refCap=t=>`capítulo {{${t}}}`;
const TOC=[]; let n1=0,n2=0;
// Cada título lleva un id para que el índice enlace a él (el PDF conserva los enlaces)
const tid=n=>"m-s"+n.replace(/\./g,"-");
const parte=(rom,t,d)=>{ TOC.push(["",`Parte ${rom} · ${t}`,"p",`m-p${rom}`]); return `<section class="parte" id="m-p${rom}"><p>Parte ${rom}</p><h1>${t}</h1><div>${d}</div></section>`; };
const cap=(t,cls="cap")=>{ n1++; n2=0; TOC.push([`${n1}`,t,"l0",tid(`${n1}`)]); return `<section class="${cls}"><h1 id="${tid(`${n1}`)}"><span class="n">${n1}.</span>${t}</h1>`; };
const sub=t=>{ n2++; TOC.push([`${n1}.${n2}`,t,"l1",tid(`${n1}.${n2}`)]); return `<h2 id="${tid(`${n1}.${n2}`)}"><span class="n">${n1}.${n2}</span>${t}</h2>`; };
const fin="</section>";
const fecha=new Date().toLocaleDateString("es-PE",{day:"2-digit",month:"long",year:"numeric"});
let B="";
