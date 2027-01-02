// Pás soupravy: celý vlak z boku ve stejném měřítku, čumák hlavního stroje vpravo. Stejný je v soupravě, v nátěru i na nádraží.
import type * as THREE from 'three';
import { AUT } from '../data/auta';
import { VAG, type LokN } from '../data/vagony';
import { ROZTEC } from '../world/vagony3d';
import type { Auto } from '../game/obchod';
import { volnoVag } from '../game/souprava';
import { ic, vw } from './kit';
import { T } from './rozhovor';
import { delkaLoko, delkaStroje, fotoLoko, fotoStroj, fotoVagonu } from './vagon3d';

export const PASCSS = `
.vps{position:relative;padding:12px 0 0;display:flex;align-items:flex-end;border-radius:4px;background:linear-gradient(#0a0d13 0,#161c25 46%,#2a2a28 74%,#1b1814 100%);box-shadow:inset 0 0 0 1px var(--l2);overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scrollbar-width:thin;scrollbar-color:#8a764a transparent}
.vps.zl{mask:linear-gradient(90deg,#0002,#000 70px)}.vps.zp{mask:linear-gradient(270deg,#0002,#000 70px)}.vps.zl.zp{mask:linear-gradient(90deg,#0002,#000 70px calc(100% - 70px),#0002)}
.vps .rad{position:relative;z-index:1;display:flex;align-items:flex-end;margin:0 auto;padding:0 14px 12px;min-width:100%;flex:none;justify-content:center;box-sizing:border-box;background:linear-gradient(#6d6558 0 2px,#0000 2px) 0 100%/100% 15px no-repeat,repeating-linear-gradient(90deg,#3b2f23 0 9px,#191714 9px 24px) 0 100%/100% 13px no-repeat}.vps .rad>*{flex:none;display:block;border:0;background:none;padding:0;margin:0}.vps .rad img{display:block;width:100%;pointer-events:none}
.vps .vz1{position:relative;cursor:pointer;color:var(--t1);transition:filter .15s}.vps button.vz1:hover{filter:brightness(1.25)}.vps .vz1.je:after{content:'';position:absolute;left:3%;right:3%;bottom:-9px;height:4px;border-radius:2px;background:var(--zar)}.vps .vz1.je{filter:brightness(1.2)}.vps .vz1.tah{opacity:.35}.vps .vz1.cil{box-shadow:inset 3px 0 0 var(--zar),inset -3px 0 0 var(--zar)}
.vps .vz1.novy img{animation:vpsn .7s cubic-bezier(.2,.8,.3,1)}@keyframes vpsn{from{transform:translateX(-120px);opacity:0}}
.vps .vz1.zkus{cursor:default}.vps .vz1.zkus img{opacity:.62;filter:saturate(.6) brightness(1.25);animation:vpsz 1.6s ease-in-out infinite alternate}@keyframes vpsz{to{opacity:.9}}.vps .vz1.zkus:before{content:'';position:absolute;inset:8px 3px 0;border:2px dashed var(--zar);border-radius:3px;border-bottom:0}
.vps .vol{align-self:stretch;margin:14px 6px 3px 2px;border:1px dashed #6d644f88!important;border-radius:3px;border-bottom:0!important;height:auto;opacity:.6;display:grid!important;place-items:center;color:var(--t3);font-size:20px;cursor:pointer}.vps .vol:hover{opacity:1;color:var(--zar)}
`;
const PRAZDNY = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
/** Kus soupravy: vagon, lokomotiva navíc, hlavní stroj, nebo nic. */
export type Kus = { v: number } | { l: number } | 'hlavni' | null;
export const jeV = (k: Kus): k is { v: number } => !!k && typeof k === 'object' && 'v' in k;
export const jeL = (k: Kus): k is { l: number } => !!k && typeof k === 'object' && 'l' in k;
export const stejne = (a: Kus, b: Kus) => JSON.stringify(a) === JSON.stringify(b);
export interface PasO {
  /** co všechno je na vlaku vidět: výbava, nátěr, jméno a další stroje */ up: string[];
  je?: Kus;
  /** kousek volné koleje na konci: ještě něco utáhne */ volno?: boolean;
  /** co se zkouší připojit, dokud se to nezaplatí */ zkus?:
    { vag: string; /** výbava s jeho vlastním nátěrem */ up?: string[] } | { lok: string; st?: number } | null;
  /** vagony jdou chytit myší */ tahat?: boolean;
  /** právě připojený vagon přijede */ novy?: number;
  /** jen na koukání: bez klikání a popisků */ hluchy?: boolean;
  /** nejvýš kolik bodů na šířku je pro něj místa */ sirka?: number;
}
/** Co na dalších strojích není: patří jen hlavnímu. */
const JEN_PRVNI = /^(pluh\d?|c:.*|radio\d?|skrys\d?|korba\d?|[jkz]:.*)$/;
/** Kde vlak pokračuje za okraj, tam se ztrácí ve tmě: je poznat, že se dá posunout. */
function okraje(R: Element) {
  R.classList.toggle('zl', R.scrollLeft > 4);
  R.classList.toggle('zp', R.scrollLeft + R.clientWidth < R.scrollWidth - 4);
}
/**
 * Pás pro jedno okno. Obrázky se dokreslují po troškách od lokomotivy, ať dlouhý vlak okno nezdrží;
 * do té doby je na místě ten předchozí. Posunutí i obrázky přežijí překreslení okna.
 */
export function pasVlaku(e: HTMLElement, a: () => Auto, mat: THREE.Material) {
  let fronta: (() => string)[] = [],
    stare: string[] = [],
    rada = '',
    kolo = 0,
    /** kam je pás odsunutý; −1 = ukaž čelo */ sl = -1;
  const li = (f: () => string) => (fronta.push(f), `<img data-li="${fronta.length - 1}" src="${stare[fronta.length - 1] || PRAZDNY}" alt="">`);
  /** Kolik bodů má metr: na počítači se vlak vejde celý, i když má šestnáct vagonů, na telefonu se dlouhý posouvá. */
  const meritko = (o: PasO) => {
    const q = a(),
      z = o.zkus,
      m =
        delkaLoko(q.t, o.up) +
        (q.vag?.length || 0) * ROZTEC +
        (q.lok || []).reduce((s, l) => s + delkaStroje(l.t), 0) +
        (z ? ('vag' in z ? ROZTEC : delkaStroje(z.lok)) : o.volno ? ROZTEC * 0.7 : 0);
    return Math.max(vw() < 700 ? 7.5 : 4.4, Math.min(17, ((o.sirka ?? Math.min(1200, vw() * 0.93)) - 34) / m));
  };
  const html = (o: PasO): string => {
    const q = a(),
      V = q.vag || [],
      L = (q.lok || []).map((l, i) => ({ l, i })),
      px = meritko(o),
      w = (d: number) => (d * px).toFixed(1) + 'px',
      je = (k: Kus) => (!o.hluchy && stejne(k, o.je ?? null) ? 'je' : ''),
      naVoze = o.up.filter(u => !JEN_PRVNI.test(u)),
      tl = (cls: string, d: string, sirka: number, tip: string, f: () => string) =>
        o.hluchy
          ? `<div class="vz1 ${cls}" style="width:${w(sirka)};cursor:inherit">${li(f)}</div>`
          : `<button class="vz1 ${cls}" ${d} style="width:${w(sirka)}" ${tip}>${li(f)}</button>`,
      stroj = ({ l, i }: { l: LokN; i: number }) =>
        tl(je({ l: i }), `data-sl="${i}"`, delkaStroje(l.t), T(l.jm || AUT[l.t].cs, l.zad ? 'Tlačí zezadu.' : 'Táhne s hlavním strojem.'), () =>
          fotoStroj(l.t, Math.max(60, l.st), naVoze, mat, !!l.zad)
        ),
      zk = o.zkus,
      zkus = (d: number, f: () => string) => `<div class="vz1 zkus" style="width:${w(d)}">${li(f)}</div>`;
    // stejné pořadí jako předtím: do dokreslení zůstane vidět to, co tam bylo
    const nova = JSON.stringify([q.vag, q.lok, zk]);
    stare = nova === rada ? [...e.querySelectorAll<HTMLImageElement>('.vps [data-li]')].map(i => i.src) : [];
    const R = e.querySelector('.vps');
    if (R && nova === rada) sl = R.scrollLeft;
    rada = nova;
    fronta = [];
    const K = [
      // odzadu dopředu: postrky, volná kolej, vagony, přípřež a hlavní stroj
      ...L.filter(x => x.l.zad).reverse().map(stroj), // prettier-ignore
      zk && 'vag' in zk
        ? zkus(ROZTEC, () => fotoVagonu(zk.vag, mat, zk.up || o.up, V.length))
        : !zk && o.volno && !o.hluchy
          ? `<button class="vol" data-volno style="width:${w(ROZTEC * 0.7)}" ${T('Volné místo', `Utáhne ještě ${volnoVag(q)}. Vyber dole, co se připojí.`)}>${ic('plus')}</button>`
          : '',
      ...V.map((id, i) =>
        o.hluchy
          ? tl('', '', ROZTEC, '', () => fotoVagonu(id, mat, o.up, i))
          : `<button class="vz1 ${je({ v: i })} ${i === o.novy ? 'novy' : ''}" draggable="${!!o.tahat}" data-od="${i}" style="width:${w(ROZTEC)}" ${T(VAG[id].cs)}>${li(() => fotoVagonu(id, mat, o.up, i))}</button>`
      ).reverse(),
      zk && 'lok' in zk ? zkus(delkaStroje(zk.lok), () => fotoStroj(zk.lok, zk.st ?? 90, naVoze, mat)) : '',
      ...L.filter(x => !x.l.zad).reverse().map(stroj), // prettier-ignore
      tl(je('hlavni'), 'data-hl', delkaLoko(q.t, o.up), T(AUT[q.t].cs, 'Hlavní stroj.'), () =>
        fotoLoko({ ...q, st: Math.max(60, q.st), up: o.up }, mat)
      )
    ];
    return `<div class="vps" style="height:${(5.2 * px + 28).toFixed(0)}px"><div class="rad">${K.join('')}</div></div>`;
  };
  return {
    html,
    /** Po vložení do okna: vrátí posunutí a začne kreslit od lokomotivy dozadu. */
    kresli() {
      const R = e.querySelector('.vps');
      if (R) {
        R.scrollLeft = sl < 0 ? 1e6 : sl;
        R.addEventListener('scroll', () => okraje(R), { passive: true });
        okraje(R);
      }
      const k = ++kolo,
        I = [...e.querySelectorAll<HTMLImageElement>('.vps [data-li]')].reverse(),
        F = fronta,
        dal = (cas = 0) => {
          // napoprvé okno ještě nemusí být na stránce
          if (k !== kolo || (cas && !e.isConnected)) return;
          const t = performance.now();
          while (I.length && performance.now() - t < 24) {
            const i = I.shift()!,
              s = F[+i.dataset.li!]();
            if (i.src !== s) i.src = s;
          }
          if (I.length) requestAnimationFrame(dal);
        };
      dal();
    },
    /** Vybraný kus ať je celý vidět. */
    ukaz: (co = '.vz1.je') => e.querySelector('.vps ' + co)?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }),
    /** Zase od čela. */
    naCelo: () => void (sl = -1)
  };
}
