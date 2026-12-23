// Nastavení, přehled kláves a práce s uloženou hrou (soubor, schránka, návrat o den).
import type { Ui } from './ui';
import { S, save, wipe, zalohy, naText, zTextu, setRaw, setS, dayN, type Save } from '../core/state';
import { cloud } from '../core/cloud';
import { audio } from '../audio/audio';
import { ic, el, dni, U } from './kit';

export const MENCSS = `
.men{width:min(820px,calc(100vw - 44px));display:grid;grid-template-columns:1fr 1fr;gap:12px}.men h2{grid-column:1/3}.men section{display:flex;flex-direction:column;gap:7px;padding:12px;border-radius:3px}.men section h3{font-size:16px;color:#d9c98e;margin-bottom:2px}
.men .ra{display:flex;align-items:center;gap:10px;min-height:42px;padding:4px 10px;border-radius:3px;background:#0b0d0a88;box-shadow:inset 0 0 0 1px #3d423a;font:15px 'Russo One';color:#dccfa5}.men .ra>svg{font-size:21px;color:#c9b77e;flex:none}.men .ra>span{margin-left:auto;display:flex;gap:5px}.men .ra input[type=range]{margin-left:auto;width:150px;accent-color:#c9a45a}.men button.ra{cursor:pointer;text-align:left;width:100%}.men button.ra:hover{filter:brightness(1.3)}.men .ra small{font:14px 'PT Mono';color:#a0936c;margin-left:auto}.men .tb{min-height:30px;padding:3px 9px}
.men footer{grid-column:1/3;font:14px 'PT Sans Narrow';color:#8f866a}
.kla{width:min(900px,calc(100vw - 44px));display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.kla h2{grid-column:1/4}.kla section{padding:12px 14px;border-radius:3px}.kla h3{font-size:17px;color:#e9dba9;margin-bottom:8px;display:flex;gap:8px;align-items:center}.kla p{display:flex;align-items:center;gap:8px;font:16px 'PT Sans Narrow';font-weight:700;color:#cbbf95;padding:3px 0;border-bottom:1px solid #ffffff10}.kla p span{margin-left:auto;text-align:right}
kbd{display:inline-grid;place-items:center;min-width:26px;height:26px;padding:0 7px;border-radius:4px;background:linear-gradient(#efe3bb,#c3b17c);box-shadow:0 2px 0 #6b572f,0 3px 6px #0008;font:13px 'Russo One';color:#2a1c0a}
.sou{width:min(560px,calc(100vw - 44px));display:flex;flex-direction:column;gap:9px}.sou textarea{height:120px;border:0;border-radius:3px;background:#0d0f0b;box-shadow:inset 0 0 0 1px #4d5444;color:#cbbf95;font:13px 'PT Mono';padding:9px;resize:none;user-select:text}
@media(max-width:760px){.men,.kla{grid-template-columns:1fr}.men h2,.men footer,.kla h2{grid-column:1}}
`;
/** Vlastní volby hráče, které nepatří do uložené hry. */
export interface Volby {
  jas: number;
  vel: number;
  /** mumlání lidí při řeči */ hlasy: number;
}
export const volby: Volby = { jas: 1, vel: 1, hlasy: 1, ...JSON.parse(cti('se.volby') || '{}') };
function cti(k: string) {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
/** Rozhraní roste s obrazovkou: co je dobré na 1512×860, je na velkém monitoru stejně čitelné. */
export function meritko() {
  const mobil = innerWidth <= 760 || innerHeight <= 520,
    m = Math.min(innerWidth / 1520, innerHeight / 860);
  let u = mobil ? 1 : Math.min(2.6, Math.max(0.8, m));
  if (u > 0.95 && u < 1.07) u = 1;
  // větší písmo nesmí vytlačit okna z obrazovky
  u = Math.round(u * (mobil ? 1 : volby.vel) * 100) / 100;
  U.k = u;
  const s = document.documentElement.style;
  s.setProperty('--u', String(u));
  s.setProperty('--vw', innerWidth / u / 100 + 'px');
  s.setProperty('--vh', innerHeight / u / 100 + 'px');
  return u;
}
const pis = () => {
  try {
    localStorage.setItem('se.volby', JSON.stringify(volby));
  } catch {}
};

export function menuOkno(ui: Ui) {
  const G = ui.G,
    boj = G.mode === 'boj',
    hra = !!S && !!G.me;
  let sure = '';
  const e = ui.win('menu', '<div class="men"></div>').firstElementChild as HTMLElement,
    vyb = (d: string, L: [string, string | number][], v: string | number) =>
      `<span>${L.map(([t, k]) => `<button class="tb ${k === v ? 'on' : ''}" data-${d}="${k}">${t}</button>`).join('')}</span>`;
  const kresli = () => {
    e.innerHTML = `<h2>Nastavení</h2>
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
      <div class="ra" data-tip="Obraz|Když hra nestíhá, sama ubere na jemnosti. Tady jí můžeš pomoct.">${ic('eye')}Obraz${vyb(
        'q',
        [
          ['rychlý', 0],
          ['střední', 1],
          ['plný', 2]
        ],
        G.e.q
      )}</div>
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
      <button class="ra" data-s="ven">${ic('disketa')}Uložit do souboru</button>
      <button class="ra" data-s="dov">${ic('nahrat')}Nahrát ze souboru</button>
      ${hra ? `<button class="ra" data-s="den" ${boj ? 'disabled' : ''}>${ic('zpet')}Vrátit se o den</button>` : ''}
      ${hra && !boj ? `<button class="ra" data-s="staf" style="${sure === 'staf' ? 'color:#ffcf5e' : ''}" data-tip="Předat štafetu|Ve stejném světě začneš s někým jiným. Tahle postava zůstane jako hlídač.">${ic('people')}${sure === 'staf' ? 'Opravdu začít s někým jiným?' : 'Předat štafetu'}</button>` : ''}
      ${boj ? '' : `<button class="ra" data-s="nova" style="${sure === 'nova' ? 'color:#ff9a7a' : ''}">${ic('skull')}${sure === 'nova' ? 'Opravdu smazat a začít znovu?' : 'Nová hra'}</button>`}
    </section>
    <footer>Hra se ukládá sama${cloud.on ? ', i pro druhé zařízení' : ''}. Ikony: Lorc, Delapouite a další, game-icons.net (CC BY 3.0). Písma: Russo One a PT (OFL). Mapa: Natural Earth.</footer>`;
  };
  kresli();
  e.addEventListener('input', ev => {
    const t = ev.target as HTMLInputElement,
      k = t.dataset.r;
    if (k === 'm') audio.setMusic((ui.vol.m = +t.value));
    else if (k === 's') audio.setSfx((ui.vol.s = +t.value));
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
      G.e.setQ(+x.dataset.q! as any);
      (G.e as any).userQ = true;
      return kresli();
    }
    if ((x = q('[data-hl]'))) {
      volby.hlasy = +x.dataset.hl!;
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
    if (q('[data-kl]')) return klavesyOkno(ui);
    if (q('[data-f]'))
      return void (
        document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' })
      ).then(kresli, () => ui.toast('Prohlížeč to nedovolil', 'x', -1));
    if ((x = q('[data-s]'))) {
      const a = x.dataset.s!;
      audio.sfx('click');
      if (a === 'ven') return ven(ui);
      if (a === 'dov') return dovnitr(ui);
      if (a === 'den') return void oDen(ui);
      if (sure !== a) {
        sure = a;
        return kresli();
      }
      ui.close();
      if (a === 'staf') return ui.stafeta();
      wipe();
      ui.onNew();
    }
  });
}
/** Uloží soubor do počítače a řekne, jestli to vyšlo. Na claude.ai to smí jen okolní stránka (`okoli`), jinde stačí obyčejný odkaz. */
async function stahni(okoli: Promise<any> | null, jm: string, t: string): Promise<'ano' | 'nechtel' | 'nejde'> {
  if (okoli) {
    const d = await okoli;
    if (!d) return 'nejde';
    try {
      await d.save({ filename: jm, data: t });
      return 'ano';
    } catch (e: any) {
      return e?.code === 'declined' ? 'nechtel' : 'nejde';
    }
  }
  const u = URL.createObjectURL(new Blob([t], { type: 'application/json' })),
    l = el(`<a download="${jm}" href="${u}"></a>`) as HTMLAnchorElement;
  document.body.append(l);
  l.click();
  l.remove();
  setTimeout(() => URL.revokeObjectURL(u), 5000);
  return 'ano';
}
/** Uložená hra jako soubor; kde ho prohlížeč nepustí, zbude schránka. */
function ven(ui: Ui) {
  const t = naText(),
    jm = `SovietExperience-den-${dayN()}.json`,
    C = (globalThis as any).claude,
    okoli = C?.use ? Promise.race([C.use('downloads').catch(() => null), new Promise(r => setTimeout(() => r(null), 9000))]) : null,
    e = ui.win(
      'soubor',
      `<div class="sou"><h2>Uložit do souboru</h2><textarea readonly></textarea><div style="display:flex;gap:8px"><button class="bt g" data-a="s">${ic('disketa')}Stáhnout</button><button class="bt" data-a="k">${ic('papir')}Zkopírovat</button></div></div>`
    );
  const ta = e.querySelector('textarea')!;
  ta.value = t;
  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const a = ((ev.target as HTMLElement).closest('[data-a]') as HTMLElement)?.dataset.a;
    if (a === 's') {
      void stahni(okoli, jm, t).then(v => {
        if (v === 'ano') ui.toast('Uloženo jako ' + jm, 'disketa', 1);
        else if (v === 'nejde') ui.toast('Tady to nejde. Zkopíruj ji', 'papir', -1);
      });
    } else if (a === 'k') {
      ta.select();
      const ok = () => ui.toast('Zkopírováno. Vlož to třeba do poznámek', 'papir', 1);
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, () => document.execCommand('copy') && ok());
      else if (document.execCommand('copy')) ok();
    }
  });
}
const dovnitr = (ui: Ui) => vyberHru(ui.win('soubor', ''), s => nasad(ui, s));
/** Výběr uložené hry ze souboru nebo ze schránky. Je v nastavení i na titulu, kde ho otevře ten, kdo přichází odjinud. */
export function vyberHru(e: HTMLElement, hotovo: (s: Save) => void) {
  e.innerHTML = `<div class="sou"><h2>Nahrát ze souboru</h2><input type="file" accept=".json,application/json,text/plain" style="display:none"><button class="bt" data-a="f">${ic('nahrat')}Vybrat soubor</button><textarea placeholder="nebo sem vlož zkopírovanou hru"></textarea><button class="bt g" data-a="o" disabled>${ic('check')}Hrát tuhle hru</button><div class="mono" style="font-size:15px;min-height:20px;color:#b3a67f"></div></div>`;
  const f = e.querySelector('input')!,
    ta = e.querySelector('textarea')!,
    ok = e.querySelector('[data-a="o"]') as HTMLButtonElement,
    zp = e.querySelector('.mono') as HTMLElement;
  let s: Save | null = null;
  const zkus = (t: string) => {
    s = t.trim() ? zTextu(t) : null;
    ok.disabled = !s;
    zp.textContent = s ? `${s.name || 'Bez jména'}, úroveň ${s.lvl}, den ${dayN(s.t)}` : t.trim() ? 'Tohle není uložená hra.' : '';
  };
  ta.addEventListener('input', () => zkus(ta.value));
  ta.addEventListener('keydown', ev => ev.stopPropagation());
  f.addEventListener('change', async () => {
    if (f.files?.[0]) zkus(await f.files[0].text());
  });
  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const a = ((ev.target as HTMLElement).closest('[data-a]') as HTMLElement)?.dataset.a;
    if (a === 'f') f.click();
    else if (a === 'o' && s) hotovo(s);
  });
}
/** Nahraná hra se stane tou rozehranou. */
export const prevezmi = (s: Save) => {
  s.last = Date.now();
  setRaw(s);
  setS(s);
};
const nasad = (ui: Ui, s: Save) => {
  prevezmi(s);
  ui.close();
  ui.odZnova();
};
async function oDen(ui: Ui) {
  const L = (await zalohy()).filter(s => dayN(s.t) < dayN()),
    e = ui.win(
      'soubor',
      `<div class="sou"><h2>Vrátit se o den</h2>${L.length ? L.map((s, i) => `<button class="bt" data-i="${i}">${ic('zpet')}Den ${dayN(s.t)}, úroveň ${s.lvl}<span style="margin-left:auto;font:14px 'PT Mono';color:#b3a67f">před ${dni(dayN() - dayN(s.t))}</span></button>`).join('') : '<div class="mono" style="font-size:16px;color:#b3a67f">Zatím není kam. Hra si pamatuje tři dny zpátky.</div>'}</div>`
    );
  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const x = (ev.target as HTMLElement).closest('[data-i]') as HTMLElement;
    if (x) nasad(ui, L[+x.dataset.i!]);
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
    `<div class="kla"><h2>Klávesy a myš</h2>
    <section class="dk"><h3>${ic('boots')}Pohyb</h3>${K('W A S D', 'chůze')}${K('Shift', 'běh')}${K('klik', 'dojít, vzít, promluvit')}${K('pravé', 'doběhnout')}${K('tažení', 'posunout obraz')}${K('kolečko', 'přiblížit')}${K('mezera', 'nejbližší věc')}${K('F', 'baterka')}${K('X', 'boty dolů, tichý krok')}</section>
    <section class="dk"><h3>${ic('bag')}Okna</h3>${K('I', 'batoh')}${K('K', 'postava')}${K('H', 'domov')}${K('B', 'stavět')}${K('M', 'mapa')}${K('L', 'moc')}${K('N', 'čas, spánek')}${K('O', 'na tržiště')}${K('P', 'rádio a kazety')}${K('1 2', 'zbraň v ruce')}${K('Esc', 'zavřít, nastavení')}</section>
    <section class="dk"><h3>${ic('swords')}Boj</h3>${K('klik', 'udeřit, přejít')}${K('pravé', 'vybrat cíl, kam mířit')}${K('Q', 'kam mířit')}${K('Tab', 'další soupeř')}${K('Enter', 'udeřit')}${K('3 – 9', 'schopnosti')}${K('R', 'nabít')}${K('mezera', 'konec tahu')}${K('U', 'utéct')}<h3 style="margin-top:12px">${ic('stavba')}Stavění</h3>${K('1 – 9', 'co stavět')}${K('Tab', 'další záložka')}${K('R', 'otočit')}${K('Q', 'kapátko: postavit totéž')}${K('X', 'zbourat, s Shiftem plochu')}${K('U', 'vylepšit plochu')}</section>
    <section class="dk"><h3>${ic('sablona')}Továrna</h3>${K('Ctrl Z', 'krok zpět')}${K('Ctrl Y', 'krok vpřed')}${K('Ctrl C', 'kopírovat kus dvora')}${K('Ctrl X', 'přestěhovat ho')}${K('Ctrl V', 'postavit znovu')}${K('Shift pravé', 'zkopírovat nastavení')}${K('Shift klik', 'vložit nastavení')}${K('Alt', 'cedulky nad stroji')}${K('P', 'přehled a plánovač')}${K('V', 'výzkum')}</section></div>`
  );
}
