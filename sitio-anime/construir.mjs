// AnimeVerse — construye las páginas de artículo desde contenido/*.md y genera articulos.json.
// ARIA escribe los .md (con front-matter) y corre: node sitio-anime/construir.mjs
// Sin dependencias (solo Node). Markdown mínimo: #, ##, **negrita**, *itálica*, [texto](url), - listas, párrafos.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = dirname(fileURLToPath(import.meta.url));
const DIR = join(RAIZ, 'contenido');
const SAL = join(RAIZ, 'articulo');
const SITIO = 'https://raidenia3-oss.github.io/ASAGI';   // base para canonical/sitemap/OG

function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function inline(s){
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
    .replace(/\*(.+?)\*/g,'<em>$1</em>')
    .replace(/\[(.+?)\]\((https?:[^)]+)\)/g,'<a href="$2" rel="noopener">$1</a>');
}
function md2html(md){
  const out=[]; let lista=false;
  for(let linea of md.split(/\r?\n/)){
    const l=linea.trim();
    if(!l){ if(lista){out.push('</ul>');lista=false;} continue; }
    if(l.startsWith('## ')){ if(lista){out.push('</ul>');lista=false;} out.push('<h2>'+inline(l.slice(3))+'</h2>'); }
    else if(l.startsWith('# ')){ if(lista){out.push('</ul>');lista=false;} out.push('<h1>'+inline(l.slice(2))+'</h1>'); }
    else if(l.startsWith('- ')){ if(!lista){out.push('<ul>');lista=true;} out.push('<li>'+inline(l.slice(2))+'</li>'); }
    else { if(lista){out.push('</ul>');lista=false;} out.push('<p>'+inline(l)+'</p>'); }
  }
  if(lista) out.push('</ul>');
  return out.join('\n');
}
function frontmatter(txt){
  const m=txt.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const meta={}; let cuerpo=txt;
  if(m){ cuerpo=m[2]; for(const ln of m[1].split(/\r?\n/)){ const i=ln.indexOf(':'); if(i>0) meta[ln.slice(0,i).trim()]=ln.slice(i+1).trim(); } }
  return {meta,cuerpo};
}
function slug(s){ return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60); }

function pagina(meta, cuerpoHtml, sl){
  const url = SITIO + '/articulo/' + sl + '.html';
  const ld = JSON.stringify({ '@context':'https://schema.org','@type':'Article',
    headline: meta.titulo||'', description: meta.resumen||'', datePublished: meta.fecha||'',
    inLanguage:'es', mainEntityOfPage: url, image: SITIO+'/og.png',
    author:{'@type':'Organization',name:'AURA'}, publisher:{'@type':'Organization',name:'AnimeVerse'} });
  return `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(meta.titulo||'Artículo')} — AnimeVerse</title>
<meta name="description" content="${esc(meta.resumen||'')}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#0b0710">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<meta property="og:type" content="article">
<meta property="og:site_name" content="AnimeVerse">
<meta property="og:title" content="${esc(meta.titulo||'')}">
<meta property="og:description" content="${esc(meta.resumen||'')}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITIO}/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITIO}/og.png">
<script type="application/ld+json">${ld}</script>
<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../estilo.css">
<style>article{max-width:760px;margin:0 auto;padding:40px 0}article h1{font-family:var(--disp);font-weight:400;font-size:clamp(34px,6vw,60px);line-height:1;margin:.2em 0}article h2{font-family:var(--disp);font-weight:400;font-size:28px;margin:1.4em 0 .4em;color:var(--oro)}article p,article li{font-size:18px;color:#d9d2e2}article a{color:var(--carmin-b)}.meta{color:var(--humo);font-size:13px;letter-spacing:1px;text-transform:uppercase}</style>
</head><body>
<header class="nav"><div class="cont"><a class="marca" href="../"><b>Anime</b><i>Verse</i></a>
<nav><a href="../#rankings">Rankings</a><a href="../#noticias">Noticias</a><a href="../#kodama">Juego</a></nav>
<a class="cta" href="../#kodama">Jugar KODAMA</a></div></header>
<main class="cont"><article>
<div class="meta">${esc(meta.tag||'Anime')} · ${esc(meta.fecha||'')}</div>
<h1>${esc(meta.titulo||'')}</h1>
<p><a class="verreel" href="${sl}-reel.html">▶ Ver reel</a></p>
${cuerpoHtml}
<!-- SLOT AFILIADO: ARIA pone aquí enlaces con intención de compra (figuras, dónde ver, mangas). -->
<div class="afil">¿Te gustó? <b>Encuéntralo aquí</b> — (enlace de afiliado pendiente de activar)</div>
<div class="ad" data-slot="adsterra-articulo">espacio publicitario · Adsterra (pendiente)</div>
</article></main>
<script defer src="/_vercel/insights/script.js"></script>
<footer><div class="cont"><a class="marca" href="../"><b>Anime</b><i>Verse</i></a><span>Hecho por AURA</span></div></footer>
</body></html>`;
}

// Deriva un plan de reel (gancho + 3 puntos + CTA) del título y resumen del artículo.
function planReel(meta){
  const tit = meta.titulo || 'Anime';
  const frases = String(meta.resumen||'').split(/[.;]\s+/).map(s=>s.trim()).filter(Boolean).slice(0,3);
  const puntos = frases.length ? frases : ['Por qué importa','El detalle clave','Dónde engancha'];
  const esc3 = s => String(s).replace(/[^\wáéíóúñ0-9 ,¿?¡!:-]/gi,'').slice(0,42);
  const escenas = [{k:'hook',l:cortar(tit)}];
  puntos.forEach((p,i)=> escenas.push({k:'punto',n:'0'+(i+1),l:cortar(esc3(p))}));
  escenas.push({k:'cta',l:['Más en','AnimeVerse'],sub:'link en bio · síguenos'});
  return escenas;
}
function cortar(s){ // parte un texto en líneas cortas para la pantalla vertical
  const w=String(s).split(/\s+/), out=[]; let ln='';
  for(const x of w){ if((ln+' '+x).trim().length>14){ out.push(ln.trim()); ln=x; } else ln+=' '+x; }
  if(ln.trim()) out.push(ln.trim()); return out.slice(0,4);
}
// Reel autogenerado por CÓDIGO (gratis, sin GPU) a partir del plan del artículo.
function reelHtml(meta){
  const plan = JSON.stringify(planReel(meta));
  return `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Reel — ${esc(meta.titulo||'AnimeVerse')}</title>
<style>*{margin:0;box-sizing:border-box}html,body{height:100%;background:#000;overflow:hidden;font-family:Inter,system-ui,sans-serif}
#e{position:fixed;inset:0;display:flex;align-items:center;justify-content:center}canvas{height:100vh;aspect-ratio:9/16;max-width:100vw;background:#0b0410}
#c{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:8px;z-index:5}
#c button{background:rgba(220,20,60,.14);border:1px solid rgba(220,20,60,.5);color:#DC143C;font:600 11px/1 ui-monospace,monospace;letter-spacing:.14em;padding:8px 13px;border-radius:999px;cursor:pointer}</style></head>
<body><div id="e"><canvas id="cv" width="540" height="960"></canvas></div>
<div id="c"><button id="f">PANTALLA COMPLETA</button><button id="r">↻</button></div>
<script>(function(){'use strict';var P=${plan};var DUR=P.map(function(s){return s.k==='hook'?2.6:s.k==='cta'?3:3.2});
var cv=document.getElementById('cv'),cx=cv.getContext('2d'),W=cv.width,H=cv.height,t0=performance.now(),ps=[];
for(var i=0;i<60;i++)ps.push({x:Math.random()*W,y:Math.random()*H,r:0.5+Math.random()*2.2,s:6+Math.random()*26,ph:Math.random()*6.28});
function ea(x){return 1-Math.pow(1-x,3)}function rgb(h,a){var n=parseInt(h.slice(1),16);return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')'}
function fondo(tt){var g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#15061a');g.addColorStop(.5,'#0b0410');g.addColorStop(1,'#080308');cx.fillStyle=g;cx.fillRect(0,0,W,H);
var rr=W*(.5+.06*Math.sin(tt*1.5)),rg=cx.createRadialGradient(W/2,H*.42,0,W/2,H*.42,rr);rg.addColorStop(0,rgb('#DC143C',.22));rg.addColorStop(1,rgb('#DC143C',0));cx.fillStyle=rg;cx.fillRect(0,0,W,H);
for(var k=0;k<ps.length;k++){var p=ps[k],y=(p.y-tt*p.s)%H;if(y<0)y+=H;var tw=.3+.7*Math.abs(Math.sin(tt*2+p.ph));cx.fillStyle=rgb(k%3?'#DC143C':'#FFD700',.5*tw);cx.beginPath();cx.arc(p.x,y,p.r,0,7);cx.fill();}}
function txt(L,pr,oro){cx.textAlign='center';var n=L.length,lh=W*.135,y0=H*.5-(n-1)*lh/2;for(var i=0;i<n;i++){var ap=Math.max(0,Math.min(1,pr*n-i)),e=ea(ap);cx.save();cx.globalAlpha=e;cx.translate(W/2,y0+i*lh+(1-e)*28);cx.font='800 '+Math.round(W*.11)+'px Inter,sans-serif';cx.fillStyle=oro?'#FFD700':'#F0F0F8';cx.shadowColor=rgb('#DC143C',.6);cx.shadowBlur=18;cx.fillText(String(L[i]).toUpperCase(),0,0);cx.restore();}}
function loop(){var now=(performance.now()-t0)/1000,T=DUR.reduce(function(a,b){return a+b},0),tt=now%T,acc=0,idx=0,lo=0;for(var i=0;i<DUR.length;i++){if(tt<acc+DUR[i]){idx=i;lo=(tt-acc)/DUR[i];break}acc+=DUR[i]}var s=P[idx];fondo(now);
cx.textAlign='center';cx.globalAlpha=.9;cx.font='700 '+Math.round(W*.045)+'px ui-monospace,monospace';cx.fillStyle='#FFD700';cx.fillText('✦ ANIMEVERSE ✦',W/2,H*.085);cx.globalAlpha=1;
if(s.k==='punto'){cx.font='900 '+Math.round(W*.5)+'px Inter,sans-serif';cx.fillStyle=rgb('#DC143C',.12);cx.fillText(s.n,W/2,H*.52);}
txt(s.l,Math.min(1,lo*1.4),s.k==='cta');
if(s.sub){cx.globalAlpha=Math.min(1,lo*2);cx.font='600 '+Math.round(W*.042)+'px Inter,sans-serif';cx.fillStyle=rgb('#F0F0F8',.8);cx.fillText(s.sub,W/2,H*.8);cx.globalAlpha=1;}
var bw=W*.9,bx=W*.05,seg=bw/DUR.length;for(var q=0;q<DUR.length;q++){cx.fillStyle=q<idx?'#DC143C':rgb('#F0F0F8',.15);cx.fillRect(bx+q*seg,H*.03,seg-6,5);if(q===idx){cx.fillStyle='#DC143C';cx.fillRect(bx+q*seg,H*.03,(seg-6)*lo,5);}}
requestAnimationFrame(loop);}loop();
document.getElementById('f').onclick=function(){(document.getElementById('e').requestFullscreen||function(){}).call(document.getElementById('e'))};
document.getElementById('r').onclick=function(){t0=performance.now()};})();</script></body></html>`;
}

function construir(){
  if(!existsSync(DIR)){ console.log('No hay carpeta contenido/'); return; }
  mkdirSync(SAL,{recursive:true});
  const articulos=[];
  for(const f of readdirSync(DIR)){
    if(!f.endsWith('.md')) continue;
    const {meta,cuerpo}=frontmatter(readFileSync(join(DIR,f),'utf8'));
    const sl=meta.slug||slug(meta.titulo||f.replace(/\.md$/,''));
    writeFileSync(join(SAL,sl+'.html'), pagina(meta, md2html(cuerpo), sl));
    writeFileSync(join(SAL,sl+'-reel.html'), reelHtml(meta));   // reel vertical autogenerado por código
    articulos.push({ titulo:meta.titulo||sl, resumen:meta.resumen||'', tag:meta.tag||'Anime',
      fecha:meta.fecha||'', url:'articulo/'+sl+'.html', reel:'articulo/'+sl+'-reel.html' });
  }
  articulos.sort((a,b)=> (b.fecha||'').localeCompare(a.fecha||''));
  writeFileSync(join(RAIZ,'articulos.json'), JSON.stringify({articulos},null,2));

  // robots.txt + sitemap.xml (para que Google indexe → tráfico)
  const hoy = new Date().toISOString().slice(0,10);
  const urls = [{loc: SITIO + '/', fecha: hoy}].concat(
    articulos.map(a => ({ loc: SITIO + '/' + a.url, fecha: a.fecha || hoy })));
  const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + urls.map(u => '  <url><loc>'+u.loc+'</loc><lastmod>'+u.fecha+'</lastmod></url>').join('\n')
    + '\n</urlset>\n';
  writeFileSync(join(RAIZ,'sitemap.xml'), sitemap);
  writeFileSync(join(RAIZ,'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + SITIO + '/sitemap.xml\n');
  console.log('AnimeVerse: '+articulos.length+' artículo(s) + sitemap ('+urls.length+' urls) + robots.');
}
construir();
