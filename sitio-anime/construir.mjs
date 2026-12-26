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
${cuerpoHtml}
<!-- SLOT AFILIADO: ARIA pone aquí enlaces con intención de compra (figuras, dónde ver, mangas). -->
<div class="afil">¿Te gustó? <b>Encuéntralo aquí</b> — (enlace de afiliado pendiente de activar)</div>
<div class="ad" data-slot="adsterra-articulo">espacio publicitario · Adsterra (pendiente)</div>
</article></main>
<script defer src="/_vercel/insights/script.js"></script>
<footer><div class="cont"><a class="marca" href="../"><b>Anime</b><i>Verse</i></a><span>Hecho por AURA</span></div></footer>
</body></html>`;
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
    articulos.push({ titulo:meta.titulo||sl, resumen:meta.resumen||'', tag:meta.tag||'Anime',
      fecha:meta.fecha||'', url:'articulo/'+sl+'.html' });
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
