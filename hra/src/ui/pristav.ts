// Stavět dům: vlevo, co se dá postavit, vpravo plán města a na něm místa, kam se to vejde. Klik na místo a může se kopat.
import type { Ui } from './ui';
import { dayN } from '../core/state';
import { mn } from '../core/rod';
import { audio } from '../audio/audio';
import {
  CTVRT,
  DruhS,
  DRUHS,
  JMENA,
  STAVENI,
  ctvrtNejde,
  dniStavby,
  lidiDruhu,
  lidiTady,
  patraTed,
  pozemky,
  rozestavene,
  stavetNejde,
  zacniStavbu,
  zalozCtvrt
} from '../game/pristav';
import { coDa } from '../game/vynosy';
import { ikonaDomu } from '../world/domy';
import type { Parcela } from '../world/pristavba';
import { cityPlan, Vyber } from './cityplan';
import { el, ic } from './kit';
import { coChybi } from './zdroje';
import { T } from './rozhovor';
const dniCs = (n: number) => mn(n, 'den', 'dny', 'dní');
/** Naposledy vybraný dům: kdo staví řadu paneláků, nechce ho hledat pokaždé znovu. */
let posledni = 'chalupa';
/** `ctvrt` = rovnou otevřít zakládání nové čtvrti. */
export function stavetDum(ui: Ui, ctvrt = false) {
  const G = ui.G,
    c = G.c;
  if (G.mode === 'boj' || G.mode === 'konec') return;
  ui.close();
  ui.cur = 'pristav';
  G.mode = 'okno';
  audio.sfx('paper');
  ui.wn.className = 'on dim';
  ui.wn.onclick = null;
  const e = el(
      `<div class="mp stp"><div class="hst"></div><div class="stl2 pl"><h2>${ic('jerab')}Postavit dům</h2><div class="stz"></div></div><button class="x bt sm" aria-label="zavřít">${ic('x')}</button></div>`
    ),
    hst = e.querySelector('.hst') as HTMLElement,
    zoz = e.querySelector('.stz') as HTMLElement;
  let d: DruhS | null = DRUHS[posledni],
    L: Parcela[] = [],
    sel = -1;
  const V: Vyber = {
    L: [],
    p: 1,
    sel: -1,
    klik: i => {
      audio.sfx('click');
      sel = V.sel = i;
      V.kresli?.();
      kresli();
    },
    tip: i => {
      const q = L[i],
        lidi = d ? lidiTady(c, d, q) : 0;
      return {
        ic: ic('kam'),
        h: 'Volné místo',
        p:
          [
            q.pryc ? `Kvůli stavbě odtud ${q.pryc === 1 ? 'zmizí jedna věc' : `zmizí ${mn(q.pryc, 'věc', 'věci', 'věcí')}`}.` : '',
            q.moje ? `Z tvojí ulice se do skladu ${rozebere(q.moje)}.` : ''
          ]
            .filter(Boolean)
            .join(' ') || 'Nic tu nepřekáží.',
        r: lidi ? [['vejde se', mn(lidi, 'člověk', 'lidé', 'lidí')]] : [],
        d: i === sel ? 'Tady to bude stát.' : 'Klik: postavit sem.'
      };
    }
  };
  /** kdy hráč naposled vybíral: druhá půlka dvojkliku nesmí začít stavět */
  let vybral = 0;
  const vyber = (id: string | null) => {
    vybral = performance.now();
    d = id ? DRUHS[id] : null;
    if (id) posledni = id;
    L = d ? pozemky(G, d) : [];
    sel = V.sel = L.length ? 0 : -1;
    V.L = L;
    V.p = d?.p || 1;
    V.kresli?.();
    kresli();
  };
  const radek = (s: DruhS) => {
    const on = d === s,
      [malo, lidi] = lidiDruhu(s),
      // u vybraného místa přesně, jinak kolik jich v takovém domě bývá
      pocet =
        on && sel >= 0
          ? mn(lidiTady(c, s, L[sel]), 'člověk', 'lidé', 'lidí')
          : malo < lidi
            ? `${malo}–${lidi} lidí`
            : mn(lidi, 'člověk', 'lidé', 'lidí'),
      ne = stavetNejde(G, s),
      hotovy = ne === 'ten už tu máš' ? 'stojí' : ne === 'už se staví' ? 'staví se' : '';
    return `<button class="stvb ${on ? 'on' : ''} ${ne ? 'ne' : ''}" data-d="${s.id}"><span class="sti">${ic(lidi ? 'home' : ikonaDomu({ kind: s.k } as any))}</span><b>${s.cs}</b><small>${
      hotovy || (lidi ? pocet : '')
    }</small><i>${ic('clock')}${dniStavby(c, s.dni)}</i></button>${
      on
        ? `<div class="std"><p>${s.t}${lidi ? '' : ` Dává ${coDa(s.k)}.`}</p>${ui.cost(s.cena)}<button class="bt big ${ne || sel < 0 ? '' : 'g'}" data-stavet="1" ${ne || sel < 0 ? 'disabled' : ''} ${T(
            'Začít stavět',
            `Za ${dniCs(dniStavby(c, s.dni))} bude stát. Čím víc lidí doma, tím to jde rychleji.`,
            [],
            sel < 0 ? 'nikde ve městě není dost místa' : ne === 'chybí materiál' ? coChybi(i => G.count(i), s.cena) : ne || undefined
          )}>${ic('hammer')}${sel < 0 ? 'Nemá kde stát' : 'Začít stavět'}</button></div>`
        : ''
    }`;
  };
  const kresli = () => {
    const R = rozestavene(c),
      cn = ctvrtNejde(G),
      zaklada = (c.ctvrte || []).find(q => !q.ok);
    // vybraný řádek zůstane pod myší, i když se nad ním sbalí ten předchozí
    const klic = `.stvb[data-d="${d?.id || ''}"]`,
      byl = zoz.querySelector<HTMLElement>(klic)?.getBoundingClientRect().top;
    zoz.innerHTML =
      R.map(p => {
        const s = STAVENI.find(s => s.k === p.k);
        return `<div class="str">${ic('jerab')}<b>${s?.cs || ''}</b><u><i style="width:${Math.round(((dayN() - p.od) / Math.max(1, p.do - p.od)) * 100)}%"></i></u><small ${T(
          'Staví se',
          '',
          [['stojí pater', `${patraTed(p)} z ${p.p}`]]
        )}>ještě ${dniCs(Math.max(1, p.do - dayN()))}</small></div>`;
      }).join('') +
      `<h4>Bydlení</h4>${STAVENI.filter(s => !s.jeden)
        .map(radek)
        .join('')}<h4>Pro všechny</h4>${STAVENI.filter(s => s.jeden)
        .map(radek)
        .join('')}` +
      (cn === null
        ? ''
        : `<h4>Dál za město</h4><button class="stvb ${d ? '' : 'on'} ${cn ? 'ne' : ''}" data-d=""><span class="sti">${ic('map')}</span><b>Nová čtvrť</b><small>${JMENA[(c.ctvrte || []).length % JMENA.length]}</small><i>${ic('clock')}${dniStavby(
            c,
            CTVRT.dni
          )}</i></button>${
            d
              ? ''
              : `<div class="std"><p>Město povyroste za poslední ulici. Nové ulice, lampy a spousta místa na domy.</p>${ui.cost(CTVRT.cena)}<button class="bt big ${cn ? '' : 'g'}" data-ctvrt="1" ${cn ? 'disabled' : ''} ${T(
                  'Založit čtvrť',
                  zaklada ? `Hotová bude za ${dniCs(Math.max(1, zaklada.do - dayN()))}.` : `Za ${dniCs(dniStavby(c, CTVRT.dni))} se do ní dá stavět.`,
                  [],
                  cn === 'chybí materiál' ? coChybi(i => G.count(i), CTVRT.cena) : cn || undefined
                )}>${ic('hammer')}Založit čtvrť</button></div>`
          }`);
    const je = zoz.querySelector<HTMLElement>(klic)?.getBoundingClientRect().top;
    if (byl != null && je != null) zoz.scrollTop += (je - byl) / (zoz.getBoundingClientRect().height / (zoz.offsetHeight || 1) || 1);
    zoz.querySelector('.std')?.scrollIntoView({ block: 'nearest' });
  };
  const zavri = () => {
    ui.close();
    // jáma je vidět hned: scéna se postaví znovu se staveništěm
    void prestav(ui);
  };
  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const t = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLButtonElement | null;
    if (t('.x')) {
      audio.sfx('close');
      return ui.close();
    }
    const v = t('[data-d]');
    if (v) {
      audio.sfx('click');
      return vyber(v.dataset.d || null);
    }
    const s = t('[data-stavet]'),
      n = t('[data-ctvrt]');
    if ((s || n) && performance.now() - vybral < 450) return;
    if (s && !s.disabled && d && L[sel]) {
      if (!zacniStavbu(G, d, L[sel])) return;
      const moje = L[sel].moje;
      ui.toast(
        `Kope se jáma. Za ${dniCs(dniStavby(c, d.dni))} tu bude stát ${d.cs.toLowerCase()}${moje ? `. Z ulice se do skladu ${rozebere(moje)}` : ''}`,
        'jerab',
        1
      );
      zavri();
    } else if (n && !n.disabled) {
      if (!zalozCtvrt(G)) return;
      audio.sfx('build');
      ui.toast('Za poslední ulicí se vyměřuje', 'map', 1);
      ui.hud();
      G.save();
      vyber(null);
    }
  });
  ui.wn.append(e);
  cityPlan(hst, G, ui.drawPlan(6), ui.tip, undefined, V);
  if (ctvrt && ctvrtNejde(G) !== null) vyber(null);
  else vyber(d && !stavetNejde(G, d).startsWith('ten') ? d.id : 'chalupa');
}
const rozebere = (n: number) => (n === 1 ? 'rozebere jedna věc' : `rozebere ${mn(n, 'věc', 'věci', 'věcí')}`);
/** Zatmí se, a až se rozsvítí, stojí na místě plot, maringotka a jeřáb. */
async function prestav(ui: Ui) {
  const G = ui.G;
  audio.sfx('build');
  G.lock = true;
  await G.dim(1, 420);
  if (G.floor) G.prekresli();
  else G.obnovVen();
  G.yard.setZone();
  G.save();
  await G.dim(0, 700);
  G.lock = false;
  ui.hud();
}
export const PRISCSS = `
.stp .stl2{position:absolute;left:12px;top:calc(12px + var(--st));bottom:calc(12px + var(--sb));width:352px;display:flex;flex-direction:column;gap:8px;padding:14px 12px 12px;border-radius:5px;z-index:2}
.stp h2{display:flex;gap:10px;align-items:center;font-size:20px;margin:0}.stz{overflow:auto;display:grid;gap:4px;align-content:start;padding-right:4px}
.stz h4{margin:8px 2px 2px;font:400 15px 'PT Sans Narrow';color:var(--t2)}
.stvb{display:grid;grid-template-columns:30px 1fr auto 46px;gap:9px;align-items:center;text-align:left;padding:8px 10px;border-radius:4px;background:var(--kar);color:var(--t1);box-shadow:inset 0 0 0 1px var(--l1)}
.stvb:hover{color:var(--t0);box-shadow:inset 0 0 0 1px var(--l3)}.stvb b{font:400 18px 'PT Sans Narrow'}.stvb small{font:15px 'PT Sans Narrow';color:var(--t2)}.stvb i{display:flex;gap:4px;align-items:center;justify-content:end;font:normal 15px 'PT Mono';color:var(--t2)}
.stvb .sti{display:grid;place-items:center;font-size:23px;color:var(--t2)}.stvb.ne b{color:var(--t2)}.stvb.on{box-shadow:inset 0 0 0 1.5px var(--zar);color:var(--t0)}.stvb.on .sti{color:var(--zar)}.stvb.on b{color:var(--t0)}
.std{display:grid;gap:8px;padding:6px 10px 12px;margin-bottom:4px}.std p{margin:0;font:16px/1.3 'PT Sans Narrow';color:var(--t1)}.std .bt.big{width:100%;justify-content:center;font-size:18px;padding:10px}
.str{display:grid;grid-template-columns:24px auto 1fr auto;gap:9px;align-items:center;padding:7px 10px;border-radius:4px;background:#0003;font:16px 'PT Sans Narrow';color:var(--t1)}.str>svg{font-size:20px;color:var(--zar)}.str b{font-weight:400}.str small{font:15px 'PT Sans Narrow';color:var(--t2)}
.str u{height:5px;border-radius:3px;background:#0006;overflow:hidden}.str u i{display:block;height:100%;background:var(--zar)}
.obp2{display:grid;grid-template-columns:44px 1fr auto;gap:14px;align-items:center;width:100%;text-align:left;padding:13px 16px;margin-bottom:9px;border-radius:5px}.obp2>svg{font-size:34px;color:var(--t2)}.obp2 b{display:block;font:400 20px 'PT Sans Narrow';color:var(--t0)}.obp2 small{font:16px 'PT Sans Narrow';color:var(--t2)}@media(max-width:480px){.obp2{grid-template-columns:34px minmax(0,1fr);gap:10px}.obp2>:nth-child(3){grid-column:2;justify-self:start}}
@media(max-width:760px){.stp .stl2{left:6px;right:6px;width:auto;top:auto;height:46vh}}
`;
