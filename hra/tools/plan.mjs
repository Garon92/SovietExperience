// Z PLAN.md a hra/NAVRH.md udělá jednu stránku s obrázky:  node tools/plan.mjs  → .tmp/plan/index.html
// Umí jen to, co plán používá: nadpisy, odstavce, tabulky, seznamy, obrázky, odkazy a dvě značky v komentáři (sloupce, porovnej).
import fs from 'node:fs';
import path from 'node:path';
const HRA = new URL('../', import.meta.url).pathname,
  KOREN = path.join(HRA, '..'),
  CIL = path.join(HRA, '.tmp/plan');
fs.mkdirSync(CIL + '/plan', { recursive: true });
fs.mkdirSync(CIL + '/pismo', { recursive: true });
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
  slug = s =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
const rozmer = f => {
  const b = fs.readFileSync(f);
  for (let i = 2; i < b.length;) {
    const m = b[i + 1],
      n = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + n;
  }
  return [1500, 938];
};
let poradi = 0;
const obr = (alt, src) => {
  const f = path.join(KOREN, src),
    [w, h] = rozmer(f);
  fs.copyFileSync(f, path.join(CIL, src));
  return `<img src="${src}" alt="${esc(alt)}" width="${w}" height="${h}"${poradi++ ? ' decoding="async"' : ''}>`;
};
const radek = s =>
  esc(s)
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, a, u) => obr(a, u))
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, u) =>
      u.endsWith('NAVRH.md')
        ? `<a href="#podrobne">${t.includes('/') ? 'na konci téhle stránky' : t}</a>`
        : u.endsWith('PLAN.md')
          ? t
          : `<a href="${u}">${t}</a>`
    )
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[\s(])\*([^*]+)\*/g, '$1<em>$2</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
/** Rozseká text na bloky. */
function bloky(md) {
  const L = md.split('\n'),
    B = [];
  for (let i = 0; i < L.length;) {
    const l = L[i];
    if (!l.trim()) {
      i++;
      continue;
    }
    let m;
    if ((m = l.match(/^(#{1,3}) (.*)/))) {
      B.push({ t: 'h' + m[1].length, s: m[2] });
      i++;
    } else if ((m = l.match(/^<!-- (\w+) -->/))) {
      B.push({ t: 'znacka', s: m[1] });
      i++;
    } else if ((m = l.match(/^!\[([^\]]*)\]\(([^)]+)\)$/))) {
      B.push({ t: 'obr', alt: m[1], src: m[2] });
      i++;
    } else if (l.startsWith('|')) {
      const R = [];
      while (i < L.length && L[i].startsWith('|'))
        R.push(
          L[i++]
            .split(/(?<!\\)\|/)
            .slice(1, -1)
            .map(c => c.trim())
        );
      B.push({ t: 'tab', H: R[0], R: R.slice(2) });
    } else if (/^(- |\d+\. )/.test(l)) {
      const o = /^\d/.test(l),
        R = [];
      while (i < L.length && /^(- |\d+\. )/.test(L[i])) R.push(L[i++].replace(/^(- |\d+\. )/, ''));
      B.push({ t: 'sez', o, R });
    } else {
      const R = [];
      while (i < L.length && L[i].trim() && !/^(#|\||- |\d+\. |!\[|<!--)/.test(L[i])) R.push(L[i++]);
      B.push({ t: 'odst', s: R.join(' ') });
    }
  }
  return B;
}
const tab = b =>
  `<table class="${b.H.length > 2 ? 'stack ' : ''}"><thead${b.H.every(h => !h) ? ' hidden' : ''}><tr>${b.H.map(h => `<th>${radek(h)}</th>`).join('')}</tr></thead><tbody>${b.R.map(r => `<tr>${r.map(c => `<td>${radek(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const sloupce = b => {
  const m = Math.max(...b.R.map(r => +r[1]));
  return `<figure class="slp"><figcaption>${radek(b.H[1])} podle toho, kolik jich máš</figcaption>${b.R.map(([a, v]) => `<div><span>${a}</span><i style="width:calc((100% - 140px) * ${(+v / m).toFixed(3)})"></i><b>${v}</b></div>`).join('')}</figure>`;
};
const porovnej = b => {
  const [a, c] = b.R[0].map(x => x.match(/!\[([^\]]*)\]\(([^)]+)\)/));
  return `<div class="por" style="--x:50%">${obr(c[1], c[2])}<div class="pred">${obr(a[1], a[2])}</div><span class="l">${esc(b.H[0])}</span><span class="r">${esc(b.H[1])}</span><input id="porovnani" type="range" min="0" max="100" value="50" aria-label="Porovnat starou a novou grafiku"></div>`;
};
function telo(B) {
  let h = '';
  for (let i = 0; i < B.length; i++) {
    const b = B[i],
      n = B[i + 1];
    if (b.t === 'znacka') {
      h += b.s === 'sloupce' ? sloupce(n) : porovnej(n);
      i++;
      continue;
    }
    if (b.t === 'obr') {
      const cap = n?.t === 'odst' && /^\*[^*].*\*$/.test(n.s) ? n : null;
      h += `<figure class="ob"><button type="button" aria-label="Zvětšit obrázek">${obr(b.alt, b.src)}</button>${cap ? `<figcaption>${radek(cap.s.slice(1, -1))}</figcaption>` : ''}</figure>`;
      if (cap) i++;
      continue;
    }
    if (b.t === 'odst' && n?.t === 'tab' && !/^\*\*/.test(b.s)) {
      h += `<div class="duo"><p>${radek(b.s)}</p>${tab(n)}</div>`;
      i++;
      continue;
    }
    h +=
      b.t === 'odst'
        ? `<p>${radek(b.s)}</p>`
        : b.t === 'tab'
          ? tab(b)
          : b.t === 'sez'
            ? `<${b.o ? 'ol' : 'ul'}>${b.R.map(r => `<li>${radek(r)}</li>`).join('')}</${b.o ? 'ol' : 'ul'}>`
            : b.t === 'h3'
              ? `<h3>${radek(b.s)}</h3>`
              : '';
  }
  return h;
}
const casti = (B, t) => {
  const S = [];
  for (const b of B)
    if (b.t === t) S.push({ s: b.s, B: [] });
    else if (S.length) S.at(-1).B.push(b);
  return S;
};
const P = bloky(fs.readFileSync(path.join(KOREN, 'PLAN.md'), 'utf8')),
  uvod = P.slice(
    1,
    P.findIndex(b => b.t === 'h2')
  ),
  S = casti(P, 'h2'),
  N = casti(bloky(fs.readFileSync(path.join(HRA, 'NAVRH.md'), 'utf8')), 'h2');
const PAPIR = ['Co v ní je', 'Aby to nebylo pořád dokola', 'Vyvážení'],
  MENU = {
    Postava: 'Postava',
    'Lidé a náhoda': 'Lidé',
    'Věci a kraftění': 'Věci',
    Ekonomika: 'Ekonomika',
    'Svaz: čtrnáct krajů': 'Kraje',
    'Továrna, obrana a boj': 'Továrna a boj',
    'Moc a pětiletky': 'Moc',
    'Grafika a hudba': 'Grafika',
    Vyvážení: 'Vyvážení',
    Zveřejnění: 'Zveřejnění',
    'Co nevím': 'Co nevím'
  };
const FS = HRA + 'node_modules/@fontsource/',
  pis = [
    ['Russo One', 'russo-one', 400],
    ['PT Mono', 'pt-mono', 400]
  ]
    .flatMap(([n, d, w]) =>
      ['latin', 'latin-ext'].map(k => {
        const f = `${d}-${k}-${w}-normal.woff2`;
        fs.copyFileSync(FS + d + '/files/' + f, CIL + '/pismo/' + f);
        return `@font-face{font-family:"${n}";src:url(pismo/${f}) format("woff2");font-display:swap;unicode-range:${k === 'latin' ? 'U+0000-00FF,U+2013-2026,U+2212' : 'U+0100-02BA,U+1E00-1EFF'}}`;
      })
    )
    .join('\n');
const css = `:root{color-scheme:dark;--noc:#0e1110;--kov:#1a1f1b;--pap:#cdbb8e;--ink:#ece3c8;--tl:#b5ab8c;--jan:#ffcf7a;--cer:#8c2a1a}
*{box-sizing:border-box;min-width:0}html{scroll-padding-top:64px;scroll-behavior:smooth}
body{margin:0;background:var(--noc);color:var(--ink);font:17px/1.6 "PT Sans","PT Sans Narrow",system-ui,sans-serif;overflow-x:clip}
a{color:var(--jan);text-underline-offset:3px}b{font-weight:700}code{font:.92em "PT Mono",monospace;overflow-wrap:anywhere}
h1,h2,h3{font-family:"Russo One","Arial Black",sans-serif;font-weight:400;line-height:1.08;text-wrap:balance}
h1{font-size:clamp(29px,3.05vw,46px);margin:0 0 14px;color:#f6e9bf}h2{font-size:clamp(26px,3vw,40px);margin:0 0 22px;color:#f1e2b0}h3{font-size:21px;margin:28px 0 10px;color:#f1e2b0}
.pas{padding:clamp(34px,5vw,72px) max(4vw,16px)}.pas>div{max-width:1240px;margin:auto}.pas:nth-of-type(even){background:var(--kov)}
p,li{max-width:68ch}p{margin:0 0 16px}.ob+p{font-size:20px;line-height:1.5;margin-bottom:26px}
.hero{position:relative;background:#020304}.hero img{display:block;width:100%;height:auto;max-height:94vh;object-fit:contain;object-position:left top;-webkit-mask-image:linear-gradient(90deg,#000 78%,#0000 100%);mask-image:linear-gradient(90deg,#000 78%,#0000 100%)}.hero div{position:absolute;right:max(4vw,16px);bottom:clamp(14px,2.6vw,60px);width:min(640px,47vw);background:#020304c4;box-shadow:0 0 34px 34px #020304c4}.hero p{font-size:18px;margin:0 0 10px}.hero p+p{font-size:16px;color:var(--tl);margin:0}
nav{position:sticky;top:0;z-index:5;background:#0a0c0b;border-block:1px solid #ffffff1c;display:flex;gap:4px;overflow-x:auto;padding:0 max(4vw,16px);scrollbar-width:none}nav a{flex:none;padding:14px 11px;font:15px "Russo One",sans-serif;color:var(--tl);text-decoration:none}nav a:hover,nav a:focus-visible{color:var(--jan)}
figure{margin:0 0 24px}.ob button{display:block;width:100%;padding:0;border:0;background:none;cursor:zoom-in;border-radius:6px}.ob img,.por img{display:block;width:100%;height:auto;border-radius:6px;box-shadow:0 0 0 1px #ffffff1f,0 18px 44px #0009}figcaption{margin-top:12px;color:var(--tl)}
:focus-visible{outline:3px solid var(--jan);outline-offset:3px}
table{width:100%;border-collapse:collapse;margin:0 0 24px;font-size:17px;line-height:1.4}th{font:15px "PT Mono",monospace;text-align:left;color:var(--tl);padding:0 16px 10px 0;border-bottom:2px solid #ffffff3a;vertical-align:bottom}td{padding:12px 16px 12px 0;border-bottom:1px solid #ffffff1f;vertical-align:top}td:first-child{color:#fff4d2}td:last-child,th:last-child{padding-right:0}
.duo{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,8fr);gap:clamp(20px,4vw,56px);align-items:start}
.papir{background:var(--pap)!important;color:#2a1c0a}.papir h2{color:#33150c}.papir th{color:#5d4720;border-color:#2a1c0a99}.papir td{border-color:#2a1c0a40}.papir td:first-child{color:#2a1c0a}.papir figcaption{color:#4a3516}.papir a{color:var(--cer)}
ol{margin:0;padding:0;list-style:none;counter-reset:c;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:14px 40px}ol li{counter-increment:c;font:21px/1.3 "Russo One",sans-serif;padding:16px 0 0 54px;position:relative;border-top:2px solid #2a1c0a66}ol li:before{content:counter(c);position:absolute;left:0;top:10px;font-size:34px;color:var(--cer)}
ul{margin:0 0 20px;padding-left:20px}li{margin-bottom:10px}ul li::marker{color:var(--jan)}
.slp{max-width:820px;margin-bottom:26px}.slp figcaption{margin:0 0 12px;color:var(--ink)}.slp div{display:flex;align-items:center;gap:12px;height:34px}.slp span{width:62px;flex:none;color:var(--tl);text-align:right}.slp span:after{content:" aut"}.slp div:nth-of-type(1) span:after{content:" auto"}.slp i{flex:none;height:20px;background:#d9a441;border-radius:0 4px 4px 0}.slp b{font:17px "Russo One",sans-serif}
.por{position:relative;margin-bottom:24px;overflow:hidden;border-radius:6px}.pred{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--x)) 0 0)}.por:after{content:"";position:absolute;top:0;bottom:0;left:var(--x);width:3px;margin-left:-1.5px;background:var(--jan)}.por span{position:absolute;top:14px;font:17px "Russo One",sans-serif;background:#000a;padding:6px 12px;border-radius:4px}.por .l{left:14px}.por .r{right:14px}.por input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize;touch-action:pan-y}.por:focus-within{outline:3px solid var(--jan)}
details{border-top:1px solid #ffffff26}summary{padding:15px 0;font:19px "Russo One",sans-serif;color:#f1e2b0;cursor:pointer}details[open]{padding-bottom:18px}details table{font-size:16px}details .duo{display:block}
dialog{width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#000000f0;overflow:auto;cursor:zoom-out}dialog img{display:block;margin:auto;max-width:none;width:max(100vw,1100px);height:auto}
@media(max-width:900px){.hero div{position:static;box-shadow:none;background:none;width:auto;padding:22px max(4vw,16px) 30px}.hero img{-webkit-mask-image:none;mask-image:none}.duo{display:block}}
@media(max-width:600px){body{font-size:16px}table{font-size:15px}.stack thead{display:none}.stack tr{display:grid;padding-block:10px;border-bottom:1px solid #ffffff26}.papir .stack tr{border-color:#2a1c0a40}.stack td{display:flow-root;border:0;padding:3px 0 3px 8em}.stack td::before{content:attr(data-l);float:left;width:7.5em;margin-left:-8em;opacity:.75}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}`;
const sekce = S.map(
  c => `<section class="pas${PAPIR.includes(c.s) ? ' papir' : ''}" id="${slug(c.s)}"><div><h2>${radek(c.s)}</h2>${telo(c.B)}</div></section>`
).join('\n');
const html = `<!DOCTYPE html>
<html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Plán SovietExperience</title>
<meta name="claude:search" content="Plán počítačové hry SovietExperience: temné RPG s přežitím, továrnou a obchodem na mapě Sovětského svazu. Stránka ukazuje hotovou verzi 1.0: snímky ze hry, tabulky, porovnání staré a nové grafiky, výsledky vyvážení a na konci podrobná pravidla. Tmavý herní vzhled. Herní návrh, game design document.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=PT+Sans:ital,wght@0,400;0,700;1,400&display=swap"><style>${pis}
${css}</style></head><body>
<header class="hero">${obr(uvod[0].alt, uvod[0].src)}<div><h1>${radek(P[0].s)}</h1>${uvod
  .slice(1)
  .map(b => `<p>${radek(b.s)}</p>`)
  .join('')}</div></header>
<nav aria-label="Části plánu">${S.filter(c => MENU[c.s])
  .map(c => `<a href="#${slug(c.s)}">${MENU[c.s]}</a>`)
  .join('')}</nav>
${sekce}
<section class="pas" id="podrobne"><div><h2>Podrobná pravidla a čísla</h2><p>Jak hra funguje uvnitř. Příhody, tajná místa a pojmenované věci tu schválně nejsou.</p>${N.map(c => `<details><summary>${radek(c.s)}</summary>${telo(c.B)}</details>`).join('')}</div></section>
<dialog id="lupa" aria-label="Zvětšený obrázek"><img alt=""></dialog>
<script>{for(const c of document.querySelectorAll('.stack td')){c.dataset.l=c.closest('table').rows[0].cells[c.cellIndex].textContent}
const p=document.querySelector('.por'),r=p.querySelector('input');r.oninput=()=>p.style.setProperty('--x',r.value+'%');
const d=document.getElementById('lupa'),im=d.querySelector('img');document.addEventListener('click',e=>{const b=e.target.closest('.ob button');if(b){const q=b.querySelector('img');im.src=q.src;im.alt=q.alt;d.showModal()}else if(e.target.closest('#lupa'))d.close()})}</script></body></html>`;
fs.writeFileSync(CIL + '/index.html', html);
const vel = d =>
  fs.readdirSync(d, { withFileTypes: true }).reduce((a, f) => a + (f.isDirectory() ? vel(d + '/' + f.name) : fs.statSync(d + '/' + f.name).size), 0);
console.log(
  'stránka',
  (html.length / 1024).toFixed(0) + ' kB',
  'celkem',
  (vel(CIL) / 1e6).toFixed(2) + ' MB',
  S.length + ' částí',
  N.length + ' kapitol pravidel'
);
