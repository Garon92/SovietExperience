// Nastavení, přehled kláves a práce s uloženou hrou (soubor, schránka, návrat o den).
import { misto } from '../data/mista';
import { VERZE, DOMU } from '../core/verze';
import type { Ui } from './ui';
import {
  S,
  save,
  ted,
  wipe,
  zalohy,
  setRaw,
  setS,
  dayN,
  loadRaw,
  odloz,
  odlozene,
  zahodHru,
  uschovej,
  hodCs,
  predPrenosem,
  type Save
} from '../core/state';
import { cloud } from '../core/cloud';
import { audio } from '../audio/audio';
import { ic, el, dni, U } from './kit';
import { prenosOkno } from './prenos';
import { fotorezim, smiFotit } from './foto';
import { SPD } from '../game/units';
import { volby, pis } from '../core/volby';
export { volby, pis };

export const MENCSS = `
.men{width:min(820px,calc(100vw - 44px));max-height:calc(var(--vh)*100 - 46px);overflow:auto;overscroll-behavior:contain;display:grid;grid-template-columns:1fr 1fr;gap:12px}.men h2{grid-column:1/3}.men section{display:flex;flex-direction:column;gap:7px;padding:12px;border-radius:3px}.men section h3{font-size:16px;color:var(--t2);margin-bottom:2px}
.men .ra{display:flex;align-items:center;gap:10px;min-height:42px;padding:4px 10px;border-radius:3px;background:#0b0b0888;box-shadow:inset 0 0 0 1px var(--l2);font:15px 'Russo One';color:var(--t2)}.men .ra>svg{font-size:21px;color:var(--t2);flex:none}.men .ra>span{margin-left:auto;display:flex;gap:5px}.men .ra input[type=range]{margin-left:auto;width:150px;accent-color:#c9a45a}.men button.ra,.men a.ra{cursor:pointer;text-align:left;width:100%;text-decoration:none}.men button.ra:hover,.men a.ra:hover{filter:brightness(1.3)}.men h2 small{font:15px 'PT Mono';color:var(--t3);margin-left:12px;letter-spacing:0}.men .ra small{font:14px 'PT Mono';color:var(--t3);margin-left:auto}.men .tb{min-height:30px;padding:3px 9px}
.men footer{grid-column:1/3;font:14px 'PT Sans Narrow';color:var(--t3)}
.kla{width:min(1120px,calc(var(--vw)*100 - 60px));max-height:calc(var(--vh)*100 - 60px);overflow:auto;display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.kla h2{grid-column:1/-1}.kla section{padding:10px 13px;border-radius:3px}.kla p+h3{margin-top:12px}.kla kbd{height:24px;min-width:24px}.kla h3{font-size:17px;color:var(--t1);margin-bottom:8px;display:flex;gap:8px;align-items:center}.kla p{display:flex;align-items:center;gap:8px;font:16px 'PT Sans Narrow';font-weight:700;color:var(--t2);padding:2px 0;border-bottom:1px solid #ffffff10}.kla p span{margin-left:auto;text-align:right}
kbd{display:inline-grid;place-items:center;min-width:26px;height:26px;padding:0 7px;border-radius:4px;background:var(--kar);box-shadow:0 2px 0 var(--l3),0 3px 6px #0008;font:13px 'Russo One';color:var(--t1)}
.sou{width:min(560px,calc(100vw - 44px));display:flex;flex-direction:column;gap:9px}
.odl{display:flex;flex-direction:column;gap:6px;max-height:56vh;overflow:auto}.oh{display:flex;gap:6px;align-items:stretch}.oh>button:first-child{flex:1;display:grid;grid-template-columns:46px 1fr auto;gap:0 11px;align-items:center;text-align:left;padding:7px 11px;border-radius:3px;background:var(--p3);box-shadow:inset 0 0 0 1px var(--l2);color:var(--t1)}.oh>button:first-child:hover{background:var(--p4)}.oh i{grid-row:1/3;width:46px;height:46px;border-radius:3px;background:var(--p1) 50% 22%/155% auto no-repeat;display:grid;place-items:center;font-size:24px;color:var(--t3)}.oh b{font:400 17px 'Russo One'}.oh small{grid-column:2;font:14px 'PT Mono';color:#b3a67f}.oh em{grid-row:1/3;grid-column:3;font:normal 14px 'PT Mono';color:var(--t3)}.oh .ib{align-self:center}.oh .ib.on{color:var(--zle)}
@media(max-width:1000px){.kla{grid-template-columns:1fr 1fr}}@media(max-width:760px){.men,.kla{grid-template-columns:1fr}.men h2,.men footer{grid-column:1}.men .ra{flex-wrap:wrap;touch-action:pan-y}.men .ra>span{flex-wrap:wrap;justify-content:flex-end}}
`;
SPD.boj = volby.boj;
/** Rozhraní roste s obrazovkou: co je dobré na 1512×860, je na velkém monitoru stejně čitelné. */
export function meritko() {
  const mobil = innerWidth <= 760 || innerHeight <= 520,
    m = Math.min(innerWidth / 1520, innerHeight / 860);
  let u = mobil ? 1 : Math.min(2.6, Math.max(0.8, m));
  if (u > 0.95 && u < 1.07) u = 1;
  // a na malé obrazovce se okna posouvají, takže větší písmo nic neuřízne
  u = Math.round(u * volby.vel * 100) / 100;
  U.k = u;
  const s = document.documentElement.style;
  s.setProperty('--u', String(u));
  s.setProperty('--vw', innerWidth / u / 100 + 'px');
  s.setProperty('--vh', innerHeight / u / 100 + 'px');
  return u;
}

export function menuOkno(ui: Ui) {
  const G = ui.G,
    boj = G.mode === 'boj',
    hra = !!S && !!G.me;
  let sure = '',
    /** nová hra tu starou odloží stranou; kde prohlížeč úložiště nemá, tam ji smaže a řekne to */ odlozi = true;
  const e = ui.win('menu', '<div class="men"></div>').firstElementChild as HTMLElement,
    vyb = (d: string, L: [string, string | number][], v: string | number) =>
      `<span>${L.map(([t, k]) => `<button class="tb ${k === v ? 'on' : ''}" data-${d}="${k}">${t}</button>`).join('')}</span>`;
  const kresli = () => {
    e.innerHTML = `<h2>NASTAVENÍ<small>verze ${VERZE}</small></h2>
    <section class="dk"><h3>Zvuk a obraz</h3>
      <label class="ra">${ic('music')}Hudba<input type="range" min="0" max="1" step=".05" value="${ui.vol.m}" data-r="m"></label>
      <label class="ra">${ic('sound')}Zvuky<input type="range" min="0" max="1" step=".05" value="${ui.vol.s}" data-r="s"></label>
      <div class="ra" data-tip="Hlasy|Lidé při řeči mumlají, každý jinak.">${ic('talk')}Hlasy${vyb(
        'hl',
        [
          ['ano', 1],
          ['ne', 0]
        ],
        volby.hlasy
      )}</div>
      <label class="ra">${ic('bulb')}Jas<input type="range" min=".8" max="1.5" step=".02" value="${volby.jas}" data-r="jas"></label>
      <div class="ra" data-tip="Obraz|${G.e.res < 0.99 || (!G.e.userQ && G.e.q < 2) ? 'Grafika teď nestíhá, tak hra na chvíli kreslí hruběji. Až to půjde, vrátí to sama.' : 'Sám: hra kreslí naplno, a když grafika nestíhá, na chvíli ubere.'}">${ic('eye')}Obraz${vyb(
        'q',
        [
          [G.e.res < 0.99 || (!G.e.userQ && G.e.q < 2) ? 'šetří' : 'sám', -1],
          ['rychlý', 0],
          ['střední', 1],
          ['plný', 2]
        ],
        G.e.userQ ? G.e.q : -1
      )}</div>
      <div class="ra" data-tip="Záběry z očí|Ve vzácných chvílích se kamera snese až k tobě a chvíli se díváš vlastníma očima. Klik ji vrátí nahoru.">${ic('okno2')}Záběry z očí${vyb(
        'oc',
        [
          ['ano', 1],
          ['ne', 0]
        ],
        volby.oci
      )}</div>
      <label class="ra" data-tip="Myš z očí|Jak rychle se otáčí hlava, když chodíš z vlastních očí. Zapíná to Q.">${ic('eye')}Myš z očí<input type="range" min=".3" max="2.5" step=".1" value="${volby.mys}" data-r="mys"></label>
      <div class="ra">${ic('lupa')}Písmo${vyb(
        'u',
        [
          ['menší', 0.9],
          ['běžné', 1],
          ['větší', 1.12]
        ],
        volby.vel
      )}</div>
      ${document.fullscreenEnabled ? `<button class="ra" data-f="1">${ic('window')}${document.fullscreenElement ? 'Zpět do okna' : 'Na celou obrazovku'}</button>` : ''}
      ${hra && smiFotit(ui) ? `<button class="ra" data-fo="1">${ic('fotak')}Fotorežim<small>U</small></button>` : ''}
      <button class="ra" data-kl="1">${ic('klavesy')}Klávesy a myš<small>F1</small></button>
    </section>
    <section class="dk"><h3>Hra</h3>
      ${
        hra
          ? `<div class="ra" data-tip="Nebezpečí|Kolik soupeřů a jak tvrdých. Jde měnit kdykoliv.">${ic('wolf')}Nebezpečí${vyb(
              'd',
              [
                ['menší', 0],
                ['běžné', 1],
                ['větší', 2]
              ],
              S.dif ?? 1
            )}</div>`
          : ''
      }
      <div class="ra" data-tip="Tempo boje|Jak rychle se soupeři hýbou a jak dlouho trvají rány. Na výsledek to nemá vliv.">${ic('swords')}Tempo boje${vyb(
        'b',
        [
          ['běžné', 1],
          ['svižné', 1.7],
          ['rychlé', 2.8]
        ],
        volby.boj
      )}</div>
      <button class="ra" data-s="pren" data-tip="Přenést hru|Na telefon, na počítač nebo do souboru. Tam i zpátky.">${ic('mobil')}Přenést hru</button>
      ${hra ? `<button class="ra" data-s="den" ${boj ? 'disabled ' : ''}data-tip="Vrátit se o den|${boj ? 'V boji to nejde.' : 'Na začátek některého ze tří předchozích dnů.'}">${ic('zpet')}Vrátit se o den</button>` : ''}
      ${hra && !boj ? `<button class="ra" data-s="staf" style="${sure === 'staf' ? 'color:var(--zar2)' : ''}" data-tip="Předat štafetu|Ve stejném světě začneš s někým jiným. Tahle postava zůstane jako hlídač.">${ic('people')}${sure === 'staf' ? 'Opravdu začít s někým jiným?' : 'Předat štafetu'}</button>` : ''}
      ${boj ? '' : `<button class="ra" data-s="nova" style="${sure === 'nova' ? 'color:var(--zle)' : ''}">${ic(sure === 'nova' && !odlozi ? 'skull' : 'boots')}${sure === 'nova' ? (odlozi ? 'Tuhle hru odložit a začít novou?' : 'Opravdu smazat a začít znovu?') : 'Nová hra'}</button><button class="ra" data-s="hry" data-tip="Odložené hry|Když začneš novou, stará se schová sem.">${ic('book')}Odložené hry</button>`}
      <a class="ra" href="${DOMU}" data-tip="garon.cz|Hra se při odchodu sama uloží.">${ic('exit')}Zpět na garon.cz</a>
    </section>
    <footer>Hra se ukládá sama${cloud.on ? ', i pro druhé zařízení' : ''}. Ikony: Lorc, Delapouite a další, game-icons.net (CC BY 3.0). Písma: Russo One a PT (OFL). Mapa: Natural Earth.</footer>`;
  };
  kresli();
  e.addEventListener('input', ev => {
    const t = ev.target as HTMLInputElement,
      k = t.dataset.r;
    if (k === 'm') audio.setMusic((ui.vol.m = +t.value));
    else if (k === 's') audio.setSfx((ui.vol.s = +t.value));
    else if (k === 'mys') volby.mys = +t.value;
    else if (k === 'jas') G.e.jas = volby.jas = +t.value;
    pis();
    try {
      localStorage.setItem('se.vol', JSON.stringify(ui.vol));
    } catch {}
  });
  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const q = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLElement;
    let x: HTMLElement;
    if ((x = q('[data-q]'))) {
      const v = +x.dataset.q!;
      volby.q = v < 0 ? undefined : (v as 0 | 1 | 2);
      G.e.userQ = v >= 0;
      G.e.res = 1;
      G.e.setQ(volby.q ?? (G.e.mobile ? 1 : 2));
      pis();
      return kresli();
    }
    if ((x = q('[data-hl]'))) {
      volby.hlasy = +x.dataset.hl!;
      pis();
      return kresli();
    }
    if ((x = q('[data-oc]'))) {
      volby.oci = +x.dataset.oc!;
      audio.sfx('click');
      pis();
      return kresli();
    }
    if ((x = q('[data-b]'))) {
      SPD.boj = volby.boj = +x.dataset.b!;
      audio.sfx('click');
      pis();
      return kresli();
    }
    if ((x = q('[data-u]'))) {
      volby.vel = +x.dataset.u!;
      pis();
      meritko();
      return kresli();
    }
    if ((x = q('[data-d]'))) {
      S.dif = +x.dataset.d!;
      audio.sfx('click');
      save();
      return kresli();
    }
    if (q('[data-kl]')) return ui.odskoc('Nastavení', () => klavesyOkno(ui));
    if (q('[data-fo]')) return fotorezim(ui);
    if (q('[data-f]'))
      return void (
        document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' })
      ).then(kresli, () => ui.toast('Prohlížeč to nedovolil', 'x', -1));
    if ((x = q('[data-s]'))) {
      const a = x.dataset.s!;
      audio.sfx('click');
      if (a === 'pren') return ui.odskoc('Nastavení', () => prenosOkno(ui, s => nasad(ui, s)), kresli);
      if (a === 'den') return void oDen(ui);
      if (a === 'hry') return ui.odskoc('Nastavení', () => jineHry(ui), kresli);
      if (sure !== a) {
        sure = a;
        if (a === 'nova' && hra) {
          save();
          void odloz(S).then(ok => {
            odlozi = ok;
            if (e.isConnected) kresli();
          });
        }
        return kresli();
      }
      if (a === 'staf') {
        ui.close();
        return ui.stafeta();
      }
      void (async () => {
        if (hra) {
          G.save();
          // slíbilo se odložení: když na něj mezitím není místo, nic se nesmaže a zeptá se znovu
          if (odlozi && !(await odloz(S))) {
            odlozi = false;
            sure = '';
            if (e.isConnected) kresli();
            return ui.toast(NEKAM, 'save', -1);
          }
        }
        ui.close();
        wipe();
        ui.onNew();
      })();
    }
  });
}
/** Seznam odložených her: jméno, úroveň, den, kde stojí a kdy se hrála. Smazání chce druhé klepnutí. */
export async function vyberOdlozenou(e: HTMLElement, hotovo: Prevzeti, krome?: number) {
  let L = await odlozene(krome),
    pryc = -1;
  const kresli = () => {
    e.innerHTML = `<div class="sou"><h2>ODLOŽENÉ HRY</h2>${
      L.length
        ? `<div class="odl">${L.map((s, i) => {
            const d = Math.floor((Date.now() - (s.last || 0)) / 864e5);
            return `<div class="oh"><button data-i="${i}"><i style="${s.foto ? `background-image:url(${s.foto})` : ''}">${s.foto ? '' : ic('person')}</i><b>${s.name || 'Bez jména'}</b><small>úroveň ${s.lvl} · den ${dayN(s.t)} · ${misto(s.city)?.cs || ''}</small><em>${d < 1 ? 'dnes' : d < 2 ? 'včera' : 'před ' + dni(d)}</em></button><button class="ib ${pryc === i ? 'on' : ''}" data-x="${i}" data-tip="${pryc === i ? 'Opravdu smazat?|Smazaná hra už nejde vrátit.' : 'Smazat hru'}">${ic(pryc === i ? 'skull' : 'x')}</button></div>`;
          }).join('')}</div>`
        : `<span class="mono" style="color:#b3a67f">Zatím žádná. Když začneš novou hru, ta stará se schová sem.</span>`
    }</div>`;
  };
  kresli();
  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const q = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLElement | null;
    let x = q('[data-x]');
    if (x) {
      const i = +x.dataset.x!;
      audio.sfx('click');
      if (pryc !== i) {
        pryc = i;
        return kresli();
      }
      void zahodHru(L[i].seed);
      L = L.filter((_, j) => j !== i);
      pryc = -1;
      return kresli();
    }
    if ((x = q('[data-i]'))) hotovo(L[+x.dataset.i!]);
  });
}
const jineHry = (ui: Ui) => vyberOdlozenou(ui.win('soubor', ''), s => nasad(ui, s), S?.seed);
/** Převezme hru. false = zdejší hru není kam schovat, takže zůstala, jak je. */
export type Prevzeti = (s: Save) => void | Promise<boolean>;
export const NEKAM = 'Rozehranou hru není kam odložit. Dej ji napřed do souboru: nastavení, Přenést hru';
/** Vybraná hra se stane tou rozehranou. Ta, co se hrála doteď, se napřed schová: jiný svět mezi odložené, stejný mezi návraty. */
export const prevezmi = async (s: Save): Promise<boolean> => {
  if (!(await uschovej(loadRaw(), s))) return false;
  s.last = ted();
  setRaw(s);
  setS(s);
  return true;
};
const nasad = async (ui: Ui, s: Save): Promise<boolean> => {
  // zapíše se i to, co se stalo od posledního uložení
  if (S && ui.G.me) ui.G.save();
  if (!(await prevezmi(s))) return (ui.toast(NEKAM, 'save', -1), false);
  ui.close();
  ui.odZnova();
  return true;
};
async function oDen(ui: Ui) {
  const pred = await predPrenosem(),
    L = await zalohy(),
    e = ui.win(
      'soubor',
      `<div class="sou"><h2>VRÁTIT SE O DEN</h2>${L.length ? L.map((s, i) => `<button class="bt" data-i="${i}">${ic('zpet')}Den ${dayN(s.t)}, ${hodCs(s.t)}<small>úroveň ${s.lvl}</small><span style="margin-left:auto;font:14px 'PT Mono';color:#b3a67f">před ${dni(dayN() - dayN(s.t))}</span></button>`).join('') : pred ? '' : '<div class="mono" style="font-size:16px;color:#b3a67f">Zatím není kam. Hra si pamatuje ráno tří předchozích dnů.</div>'}${pred ? `<button class="bt" data-i="pred">${ic('mobil')}Den ${dayN(pred.t)}, ${hodCs(pred.t)}<small>úroveň ${pred.lvl}</small><span style="margin-left:auto;font:14px 'PT Mono';color:#b3a67f">co tu bylo předtím</span></button>` : ''}</div>`
    );
  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const x = (ev.target as HTMLElement).closest('[data-i]') as HTMLElement;
    if (x) void nasad(ui, x.dataset.i === 'pred' ? pred! : L[+x.dataset.i!]);
  });
}
const K = (k: string, t: string) =>
  `<p>${k
    .split(' ')
    .map(x => `<kbd>${x}</kbd>`)
    .join('')}<span>${t}</span></p>`;
export function klavesyOkno(ui: Ui) {
  ui.win(
    'klavesy',
    `<div class="kla"><h2>KLÁVESY A MYŠ</h2>
    <section class="dk"><h3>${ic('boots')}Pohyb</h3>${K('W A S D', 'chůze, i do dveří')}${K('Shift', 'běh: rychlý, ale unaví a je slyšet')}${K('C', 'plížit se')}${K('G', 'hodit kamínek k myši')}${K('Q', 'dívat se vlastníma očima')}${K('E', 'dívat se shora')}${K('klik', 'dojít, vzít, promluvit')}${K('pravé', 'doběhnout')}${K('tažení', 'posunout obraz')}${K('kolečko', 'přiblížit')}${K('mezera', 'nejbližší věc')}${K('F', 'baterka')}${K('X', 'boty dolů, tichý krok')}<h3>${ic('crate')}Věci</h3>${K('pravé', 'použít, obléct')}${K('Shift klik', 'přendat všechny')}${K('Shift pravé', 'přendat jeden kus')}</section>
    <section class="dk"><h3>${ic('bag')}Okna</h3>${K('I', 'batoh')}${K('K', 'postava')}${K('H', 'domov')}${K('B', 'stavět')}${K('M', 'mapa')}${K('L', 'moc')}${K('U', 'fotorežim')}${K('N', 'čas, spánek')}${K('J', 'zápisník')}${K('O', 'na tržiště')}${K('Z', 'zařídit byt, venku ulici')}${K('P', 'rádio')}${K('V', 'pohlednice, na místě vyfotit')}${K('1 2', 'zbraň v ruce')}${K('F1', 'tenhle seznam')}${K('Esc', 'zavřít, nastavení')}<h3>${ic('quest')}Lístky v rohu</h3>${K('klik', 'všechny úkoly')}${K('pravé', 'rovnou na to')}<h3>${ic('radio')}Rádio a mapa</h3>${K('← →', 'ladit')}${K('↑ ↓', 'další hlas')}${K('Enter', 'cesta k němu')}${K('mezera', 'kde jsem, kde bydlím')}</section>
    <section class="dk"><h3>${ic('swords')}Boj</h3>${K('klik', 'udeřit, přejít')}${K('pravé', 'vybrat cíl, kam mířit')}${K('Q', 'kam mířit')}${K('Tab', 'další soupeř')}${K('Enter', 'udeřit')}${K('3 – 9', 'schopnosti')}${K('R', 'nabít')}${K('mezera', 'konec tahu')}${K('U', 'utéct')}${K('T', 'rozkaz parťákům')}${K('B', 'bojovat samo')}<h3>${ic('gears')}Stroje</h3>${K('Shift pravé', 'zkopírovat nastavení')}${K('Shift klik', 'vložit nastavení')}${K('Alt', 'cedulky nad stroji')}</section>
    <section class="dk"><h3>${ic('stavba')}Stavění</h3>${K('1 – 9', 'co stavět')}${K('Tab', 'další záložka')}${K('R', 'otočit')}${K('Q', 'kapátko: postavit totéž')}${K('X', 'zbourat, s Shiftem plochu')}${K('U', 'vylepšit plochu')}${K('mezera', 'pauza')}${K('Ctrl Z Y', 'krok zpět, vpřed')}${K('Ctrl C', 'kopírovat kus dvora')}${K('Ctrl X', 'přestěhovat ho')}${K('Ctrl V', 'postavit znovu')}${K('P', 'přehled a plánovač')}${K('V', 'výzkum')}${K('B', 'hotovo')}</section></div>`
  );
}
