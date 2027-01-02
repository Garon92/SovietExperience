// Zápisník: co mám rozdělané, co se stalo, katalog všech věcí a čísla za celou cestu.
import { pohAlbum } from './pohlednice';
import { denPrijezdu } from '../game/kudytam';
import { novych } from '../game/pohlednice';
import { rozsviceno } from '../game/obyvatele';
import { ohni } from '../core/rod';
import { ikonaZpravy } from '../game/noviny';
import { ukolCs, zamceno } from '../game/adresa';
import { hotovoZ, kdeCeka, poMrtvem, vUkolech as vSlibech } from '../game/ukoly';
import { kdeZije } from '../game/ulice';
import { pocetVidenych } from '../game/rezie';
import type { Ui } from './ui';
import { S, St, clamp, dayN, it, kPraci, zRuky } from '../core/state';
import { score } from './porovnej';
import { ITEMS, ORDER, QN, VZACNOST } from '../data/items';
import { MESTO } from '../data/cities';
import { KRAJE_SVAZU } from '../data/kraje';
import { PROBL } from '../data/problemy';
import { ST5 } from '../data/moc';
import { odkudJe } from '../data/odkud';
import { uziti } from '../data/uziti';
import { RECM, type Recept } from '../data/kraft';
import { obecM } from '../data/mista';
import { mojeZak, kdeZak, zakJm, poRuce, naZak, zamcZak, cekaZak, VERITEL } from '../game/obchod';
import { chybiStavbe, zijeProblem, postupPlanu, kolikSviti } from '../game/moc';
import { znaSlabinu } from '../game/combat';
import { hledany, kolik, nepujdeDoma, stavHledaneho } from '../game/dilna';
import { SMERY, smerCile } from '../data/smery';
import type { SmerId } from '../data/smery';
import { hodnost, jdiSmerem, jmenoSmeru, nazev, vyhoda } from '../game/smery';
import { kamByt, kamJob, kamSlib, kamNastenka, kamUkol, kVeci, strojUkolu } from './kam';
import type { Kam } from './kam';
import { poznej } from '../game/veci';
import { DRUHY_V, jeDruh, type DruhV } from '../data/druhy';
import { SLABINA } from '../data/boj';
import { FOES, STATIONS } from '../data/rules';
import { STAVBY } from '../data/vyroba';
import type { Stavba } from '../data/vyroba';
import { umiStavet } from '../game/yard';
import { NEPRATELE } from '../data/nepratele';
import { audio } from '../audio/audio';
import { ic, im, por, facts, dni, porFoe, stitekQ } from './kit';
import { T, PAMCS, PAMIC } from './rozhovor';
import { OSUD } from '../data/osudy';
import { kMestu, misto, odVlaku } from '../data/mista';
import { kdeBydli, prace, uHrace, veta } from '../game/lide';
import type { Clovek } from '../core/state';

export const ZAPCSS = `
.zapi{width:min(1080px,calc(100vw - 60px));height:min(700px,calc(100vh - 110px));display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto 1fr;gap:10px}.zapi .hl{display:flex;gap:8px;align-items:center;padding-right:34px}.zapi .hl h2{margin-right:10px;display:flex;gap:9px;align-items:center}.zapi .hl input{margin-left:auto;flex:0 1 200px;width:200px;min-width:80px;min-height:38px;padding:4px 12px;border-radius:4px;border:0;background:var(--p3);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1);font:15px 'PT Mono'}
.zapi .st.pp{overflow:auto;min-height:0;border-radius:4px;padding:6px 20px 18px;color:var(--t1);background-color:var(--p3)}.zapi .st h3{font:400 18px 'Russo One';color:var(--zar);margin:16px 0 6px;display:flex;gap:8px;align-items:center;border-bottom:1px solid var(--l2);padding-bottom:4px}.zapi .st h3 small{font:14px 'PT Mono';color:#b6a67f;margin-left:auto}
.zu{display:grid;grid-template-columns:34px 1fr 150px 84px 128px;gap:12px;align-items:center;padding:6px 8px;border-radius:3px;min-height:46px}.zu:nth-child(even){background:var(--kar2)}.zu>svg{font-size:26px;color:var(--zar)}.zu>.im{width:34px;height:34px}.zu b{font:400 16px/1.15 'Russo One';display:block}.zu small{font:15px/1.15 'PT Sans Narrow';color:var(--t2)}.zu .smr{display:inline-block;font:400 11px/16px 'Russo One';letter-spacing:.03em;color:var(--t1);background:#6b5a34;border-radius:2px;padding:0 6px;margin-right:7px;vertical-align:1px}.zu .chy{display:inline-flex;align-items:center;gap:3px;margin:-3px 0 -3px 6px;padding:0 7px 0 3px;border-radius:3px;font:15px/22px 'PT Sans Narrow';color:var(--t2);background:var(--kar2);box-shadow:inset 0 0 0 1px #7a653655}.zu .chy .im{width:20px;height:20px}.zu .chy:hover{background:#3a342566;color:var(--zle)}.zu .prb{height:9px;border-radius:5px;background:#0000002b;overflow:hidden}.zu .prb i{display:block;height:100%;background:linear-gradient(#8a5a1c,#6b4310)}.zu .prb.ho i{background:linear-gradient(#6f9a35,#4b6b26)}.zu .cs{font:15px 'PT Mono';text-align:right;color:var(--t2)}.zu .cs.z{color:var(--zle)}.zu .bt{min-height:34px;padding:3px 10px;font-size:13px}
.smky{display:grid;grid-template-columns:repeat(5,1fr);gap:9px;margin:10px 0 2px}.smk{position:relative;overflow:hidden;cursor:pointer;border:0;border-radius:4px;padding:15px 6px 11px;display:flex;flex-direction:column;align-items:center;gap:3px;color:var(--t2);background:radial-gradient(120% 78% at 50% 0,rgb(255 180 84/calc(var(--j)*.42 + .03)),transparent 72%),var(--p1);box-shadow:inset 0 0 0 1px var(--l2);transition:background .25s,box-shadow .25s}.smk>svg{font-size:42px;margin-bottom:5px;color:color-mix(in srgb,var(--zar) calc(24% + var(--j)*76%),#4d4431);filter:drop-shadow(0 0 calc(var(--j)*16px) #ffb45499)}.smk b{font:400 16px/1.1 'Russo One';color:var(--t1)}.smk small{font:14px/1.2 'PT Sans Narrow';color:var(--zar2);min-height:17px}.smk span{display:flex;gap:6px;margin-top:4px}.smk u{width:9px;height:9px;border-radius:50%;background:#1a1812;box-shadow:inset 0 0 0 1px var(--l3)}.smk u.h{background:var(--zar2);box-shadow:0 0 9px 1px #ffb454}.smk:hover{box-shadow:inset 0 0 0 1px var(--l3)}.smk.on{box-shadow:var(--ons)}.smk.on:before{content:'';position:absolute;left:18%;right:18%;top:0;height:2px;background:var(--zar2);box-shadow:0 0 16px 3px #ffb454}
.zk1{display:grid;grid-template-columns:86px 1fr;gap:4px 16px;padding:10px 0;border-bottom:1px solid #7a653644}.zk1 b{font:400 17px 'Russo One';color:var(--zar)}.zk1 p{margin:0 0 4px;font:17px/1.25 'PT Sans Narrow';display:flex;gap:8px;align-items:baseline}.zk1 p svg{flex:none;font-size:16px;color:#c1a86b;align-self:center}.zk1 p u{text-decoration:none;font:14px 'PT Mono';color:var(--t3);min-width:42px}.zk1 p.zv{color:var(--t2)}
.zapi .vc{display:grid;grid-template-columns:1fr 316px;gap:12px;min-height:0}.zapi .vm{overflow:auto;border-radius:4px;padding:10px;display:grid;grid-template-columns:repeat(auto-fill,62px);grid-auto-rows:62px;gap:7px;align-content:start;justify-content:space-between}.zapi .vm .it{width:62px;height:62px;cursor:pointer}.zapi .vm .it.nz .im{filter:brightness(0) opacity(.34)}.zapi .vm .it.on{box-shadow:inset 0 0 0 2px var(--zar),0 0 14px #ffb45455}.zapi .vd{overflow:auto;border-radius:4px;padding:14px 16px;background:#14130ee8;box-shadow:inset 0 0 0 1px var(--l2);color:var(--t1);display:flex;flex-direction:column;gap:10px}.zapi .vd .nz1{display:grid;grid-template-columns:82px 1fr;gap:12px;align-items:center}.zapi .vd .nz1 .it{width:82px;height:82px}.zapi .vd .nz1 b{font:400 20px/1.1 'Russo One';color:var(--t1);display:block}.zapi .vd small{font:15px 'PT Sans Narrow';color:#b3a67f}.zapi .vd h4{font:14px 'PT Mono';color:var(--t3);margin:4px 0 -4px;font-weight:400}.zapi .vd p{margin:0;font:16px/1.25 'PT Sans Narrow'}.zapi .vd .zd{display:grid;grid-template-columns:20px 78px 1fr;gap:7px;font:16px/1.2 'PT Sans Narrow';text-align:left;color:inherit;padding:2px 0;align-items:start}.zapi .vd .zd svg{font-size:16px;color:#c9a24a;margin-top:2px}.zapi .vd .zd i{font:14px/1.35 'PT Mono';color:var(--t3)}.zapi .vd button.zd{border-radius:3px}.zapi .vd button.zd:hover{background:var(--kar2)}
.zapi .kt{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:8px}.zapi .kt small{font-size:11px}.zapi .kt button{padding:5px 6px;border-radius:3px;font:400 12px 'Russo One';color:var(--t2);background:var(--p2);box-shadow:inset 0 0 0 1px var(--l2);display:flex;gap:4px;align-items:center}.zapi .kt button.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}
.zcs{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:6px 34px}.zcs h3{margin-top:12px!important}.zcs p{margin:0;display:flex;justify-content:space-between;font:17px/1.5 'PT Sans Narrow';border-bottom:1px dotted #7a653666}.zcs p b{font:400 16px 'Russo One'}
.zso{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px 14px}.zso>div{display:grid;grid-template-columns:74px 1fr;gap:10px;align-items:center;padding:6px;border-radius:4px;background:#ffffff1f}.zso .por{width:74px!important;height:74px!important}.zso b{font:400 16px/1.1 'Russo One';display:block}.zso small{display:block;font:15px/1.2 'PT Sans Narrow';color:var(--t2)}.zso span{display:flex;gap:3px;margin-top:3px}.zso span .im{width:24px;height:24px}.zli .os{display:flex;gap:5px;align-items:center;margin-top:3px;color:var(--t1)}.zli .os svg{width:15px;height:15px;flex:none;opacity:.75}.zli .zly{background:#a8351f1f}.zli .nez .por{filter:grayscale(1) contrast(.85) brightness(.85)}.zli .nez>.por{box-shadow:inset 0 0 0 1px #0006;position:relative;overflow:hidden}.zli .nez>.por:after{content:'';position:absolute;right:-16px;bottom:9px;width:60px;height:11px;background:#14110d;transform:rotate(-45deg)}
@media(max-width:1100px){.zapi .hl h2{display:none}}@media(max-width:1000px){.zapi .hl{flex-wrap:wrap}.zapi .hl input{flex:1 1 90px;max-width:220px}}
@media(max-width:820px){.zapi{width:calc(100vw - 36px);height:calc(100vh - 90px)}.zapi .vc{grid-template-columns:1fr;grid-template-rows:minmax(158px,1fr) auto}.zapi .vd{max-height:min(40vh,calc(100vh - 480px));min-height:96px}.zapi .kt{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.zapi .kt button{flex:none}.zu{grid-template-columns:28px minmax(0,1fr) auto auto;gap:8px}.zu .cs{display:none}.zapi .st.pp{padding:4px 10px 12px}.zk1{grid-template-columns:1fr}}
/* nízké okno: seznam vedle podrobností, ať z něj zbude aspoň řada a půl */
@media(max-height:560px){.zapi{height:calc(100vh - 70px);gap:6px}.zapi .hl{gap:5px}.zapi .hl .tb{min-height:32px;padding:3px 9px;font-size:13px}.zapi .hl input{min-height:32px}.zapi .kt{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-bottom:5px}.zapi .kt button{flex:none}}
@media(max-height:560px) and (min-width:600px){.zapi .vc{grid-template-columns:minmax(0,1fr) minmax(210px,36%);grid-template-rows:minmax(0,1fr)}.zapi .vd{max-height:none;min-height:0}}
@media(max-width:560px){.smky{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.smk{padding:9px 4px 8px}.smk>svg{font-size:30px;margin-bottom:2px}.smk b{font-size:14px}.zapi .hl{gap:5px;padding-right:30px}.zapi .hl .tb{min-height:34px;padding:3px 7px;font-size:12px}.zapi .hl input{flex:1 1 120px;max-width:none;min-height:34px}}
`;
type Tab = 'ukoly' | 'kronika' | 'lide' | 'veci' | 'souperi' | 'cisla';
const cz = (n: number) =>
    Math.round(n)
      .toLocaleString('cs-CZ')
      .replace(/\u00a0/g, ' '),
  bez = (t: string) =>
    t
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase(),
  den = (t: number) => Math.floor(t / 1440) + 1;
const KAT: [DruhV | '', string, string][] = [['', 'Vše', 'bag'], ...DRUHY_V];
const KAM: Record<string, string> = { hlava: 'hlava', telo: 'tělo', ruce: 'ruce', nohy: 'nohy' };
let kat: DruhV | '' = '';
/** Co hráč čte v cenách: vybavení bytu a stroje, které už umí postavit. */
const vCenach = () =>
  new Set([
    ...STATIONS.flatMap(s => s.cost.flat().map(q => q[0])),
    ...Object.keys(STAVBY)
      .filter(k => umiStavet(k as Stavba))
      .flatMap(k => STAVBY[k as Stavba]!.cost.map(q => q[0]))
  ]);
/** Suroviny, které jmenují rozdělané úkoly: hledaný recept, nejbližší cíle a stavby na mapě. */
const vUkolech = (G: Ui['G']) => {
  const r = hledany();
  return new Set(
    [...(r ? stavHledaneho(G, r).C : []), ...G.goals().flatMap(x => G.chybiNa(x.id)), ...(S.moc?.st || []).flatMap(chybiStavbe)].map(q => q[0])
  );
};
export function zapisnikOkno(ui: Ui, tab: Tab = 'ukoly', vec = '') {
  const G = ui.G;
  // co už platí, to je v seznamu rovnou splněné
  vSlibech.stav(G);
  const ho = ui.win('zapisnik', '<div class="zapi"></div>').firstElementChild as HTMLElement;
  poznej();
  let hled = '',
    sel = vec;
  if (vec) kat = '';
  audio.sfx('paper', { vol: 0.6 });
  /** Co chybí k tomu, aby si to hráč doma opravdu vyrobil. */
  const nepujde = (r: Recept) => {
    const t = nepujdeDoma(G, r);
    return t && !/^(chybí|není|stojí|venku)/.test(t) ? 'chybí ' + t : t;
  };
  const znam = new Set(S.znam || []),
    ceny = vCenach(),
    zminene = vUkolech(G),
    /** Jméno má i to, co hráč ještě neměl v ruce, ale už to čte v cenách a v úkolech. */
    jmenem = (i: string) => znam.has(i) || i === vec || ceny.has(i) || zminene.has(i),
    CESTY: Kam[] = [];
  /** Jeden řádek: ikona, co, jak daleko, do kdy, a kam kliknout. */
  const radek = (o: {
    ic: string;
    b: string;
    t?: string;
    ma?: number;
    /** co ten pruh počítá */ maCs?: string;
    n?: number;
    do?: number;
    kam?: string;
    bt?: [string, string, string];
    /** tlačítko, které tam hráče dovede */ jdi?: Kam | null;
    hot?: boolean;
  }) => {
    if (o.jdi && !o.bt) {
      CESTY.push(o.jdi);
      o.bt = [`data-jdi="${CESTY.length - 1}" ${T(o.jdi.cs, o.jdi.t)}`, o.jdi.ic, o.jdi.cs];
    }
    const p = o.n && o.n > 1 ? clamp((o.ma || 0) / o.n, 0, 1) : -1,
      zb = o.do == null ? null : o.do - dayN();
    return `<div class="zu ${zb == null && !o.bt && (!o.kam || o.kam === S.city) ? 'k' : ''}">${o.ic}<div><b>${o.b}</b>${o.t ? `<small>${o.t}</small>` : ''}</div>${
      p >= 0
        ? `<div ${T(o.b, '', [[o.maCs || 'hotovo', `${cz(Math.min(o.ma!, o.n!))} z ${cz(o.n!)}`]])}><div class="prb ${p >= 1 ? 'ho' : ''}"><i style="width:${p * 100}%"></i></div><small>${o.maCs === 'naloženo' ? 'naloženo ' : ''}${cz(Math.min(o.ma!, o.n!))} / ${cz(o.n!)}</small></div>`
        : `<div>${o.hot ? `<small style="color:var(--dobre)">${ic('check')}</small>` : ''}</div>`
    }<div class="cs ${zb != null && zb <= 2 ? 'z' : ''}">${zb == null ? '' : zb < 0 ? 'pozdě' : zb === 0 ? 'dnes' : dni(zb)}</div>${
      o.bt
        ? `<button class="bt" ${o.bt[0]}>${ic(o.bt[1])}${o.bt[2]}</button>`
        : o.kam && o.kam !== S.city
          ? `<button class="bt" data-mapa="${o.kam}">${ic('map')}Mapa</button>`
          : '<span></span>'
    }</div>`;
  };
  /** Co ještě chybí: najetí řekne, kde to sehnat, klik otevře věc v katalogu. */
  const chybi = (C: [string, number][]) =>
    C.length
      ? 'chybí ' +
        C.map(([i, n]) => {
          const Z = odkudJe(i)
            .slice(0, 4)
            .map(z => [z.jak, z.cs] as [string, string]);
          return `<button class="chy" data-chy="${i}" ${T(ITEMS[i].cs, '', Z, 'Klik: všechno o téhle věci.')}>${im(i)}${ITEMS[i].cs.toLowerCase()}${n > 1 ? ' ' + n : ''}</button>`;
        }).join('')
      : '';
  /** Kým se hráč stává. Karta svítí tím víc, čím dál v tom směru je; klik řekne, za čím teď jde. */
  const karty = () => {
    const jdu = S.smery?.jdu,
      cs = new Map(G.vsechnyUkoly().map(g => [g.id, g.cs]));
    return `<div class="smky">${SMERY.map(s => {
      const n = hodnost(s.id),
        // hodnost přidá kterýkoli z pěti úkolů: hotové jsou napřed, svítí jen to, co hráč doopravdy má
        ukol = [...s.hod].sort((a, b) => +!!S.goals[b[2]] - +!!S.goals[a[2]]).map(h => h[2]),
        hod = s.hod.map((_, i) => {
          const ma = i < n;
          return [
            `${nazev(s.id, i + 1)}`,
            `${ma ? '✓ ' : ''}${cs.get(ukol[i]) || (s.id === 'mosk' ? 'v Moskvě' : 'časem')} · ${vyhoda(s.id, i + 1)}`,
            ma ? 1 : 0
          ] as [string, string, number];
        });
      return `<button class="smk ${s.id === jdu ? 'on' : ''}" data-smer="${s.id}" style="--j:${n / 5}" ${T(jmenoSmeru(s.id), s.t, hod, s.id === jdu ? 'Klik: úkoly zase ze všech směrů.' : 'Klik: tudy teď jdu, tyhle úkoly napřed.')}>${ic(
        s.ic
      )}<b>${jmenoSmeru(s.id)}</b><small>${n ? nazev(s.id) : '&nbsp;'}</small><span>${s.hod.map((_, i) => `<u class="${i < n ? 'h' : ''}"></u>`).join('')}</span></button>`;
    }).join('')}</div>`;
  };
  const ukoly = () => {
    CESTY.length = 0;
    const B: [string, string, string, string][] = [],
      g = G.goals(),
      r = hledany(),
      kde = (m: string) => (m === S.city ? 'tady' : MESTO[m]?.cs || '');
    if (r) {
      const { C, ne } = stavHledaneho(G, r);
      B.push([
        'note',
        'Sháním',
        '',
        radek({
          ic: im(r.out),
          b: ITEMS[r.out].cs,
          t: chybi(C) || (ne ? 'suroviny máš, ' + ne : 'máš všechno'),
          hot: !C.length && !ne,
          bt: ['data-rec="' + r.id + '"', 'hammer', 'Recept']
        })
      ]);
    }
    B.push([
      'quest',
      'Kam dál',
      `${Object.keys(S.goals).length} splněno`,
      g
        .slice(0, S.smery?.jdu ? 6 : 5)
        .map(x => {
          return radek({
            ic: ic(x.ic),
            b: x.cs,
            t:
              `<i class="smr">${smerCile[x.id] ? jmenoSmeru(smerCile[x.id]) : ''}</i>` +
              (chybi(G.chybiNa(x.id)) || x.t || strojUkolu(ui, x.id)?.cs || x.h || ''),
            jdi: kamUkol(ui, x.id),
            ma: x.have(),
            n: x.n
          });
        })
        .join('')
    ]);
    const vse = Object.values(S.cities).flatMap(c => (c.board || []).filter(j => j.on).map(j => ({ c, j }))),
      J = vse.filter(({ j }) => j.i !== 'dopis'),
      dopisy = vse.filter(({ j }) => j.i === 'dopis');
    if (dopisy.length)
      B.push([
        'dopis',
        'Dopisy k doručení',
        String(dopisy.length),
        dopisy
          .map(({ c, j }) =>
            radek({
              ic: ic('dopis'),
              b: j.kdo || G.jobName(j),
              t: [c.id !== S.city ? kde(c.id) : '', j.kde].filter(Boolean).join(' · '),
              kam: c.id,
              jdi: c.id === S.city ? kamByt(ui, j.key) : null
            })
          )
          .join('')
      ]);
    if (J.length)
      B.push([
        'note',
        'Z nástěnky',
        '',
        J.map(({ c, j }) => {
          // co se shání jinam, to si hráč veze v batohu; ze zdejšího skladu se tam nic nedá
          const ma = c.id === S.city || j.k !== 'sezen' ? G.jobHave(j) : Math.min(zRuky([S.inv], j.i), kPraci(S.inv, j.i));
          return radek({
            ic: j.k === 'sezen' ? im(j.i) : ic(j.k === 'byt' ? 'search' : 'swords'),
            b: G.jobName(j),
            t:
              ma >= j.n
                ? 'hotovo, odevzdej u nástěnky' + (c.id !== S.city ? ': ' + kde(c.id) : '')
                : [
                    c.id !== S.city ? kde(c.id) : zamceno(j) ? 'zamčené ' + zamceno(j) : '',
                    j.k === 'zabij' && c.id === S.city ? 'nejspíš ' + kdeZije(G as any, j.i) : j.kde
                  ]
                    .filter(Boolean)
                    .join(' · '),
            ma,
            n: j.n,
            kam: c.id,
            jdi: c.id !== S.city ? null : ma >= j.n ? kamNastenka(ui) : kamJob(ui, j),
            hot: ma >= j.n
          });
        }).join('')
      ]);
    if (S.ukoly?.length)
      B.push([
        'hand',
        'Slíbil' + (S.zena ? 'a' : '') + ' jsi',
        '',
        S.ukoly
          .map(u => {
            // koho má hráč odvézt, u toho je napřed důležité, kde čeká
            const v = u.k === 'domu' && !u.hot ? S.vezu?.find(v => v.id === u.kdo) : undefined,
              ceka = v ? kdeCeka(v) : '',
              tu = kMestu(odVlaku(S.city));
            return radek({
              ic: ic(u.ic),
              b: ukolCs(u),
              t: u.hot
                ? u.kdo && uHrace(u.kdo)
                  ? ['hotovo, díky čekají na kartě Lidé', kdeBydli(u.kdo)].filter(Boolean).join(' · ')
                  : [
                      'hotovo',
                      u.kdo && S.lide[u.kdo] ? S.lide[u.kdo].name + ' ti chce poděkovat' : 'přijde poděkovat',
                      u.mesto !== S.city ? kde(u.mesto) : '',
                      u.dum?.[1]
                    ]
                      .filter(Boolean)
                      .join(' · ')
                : [
                    poMrtvem(u) ? 'na památku' : '',
                    (u.pro || u.jm) && u.kdo && S.lide[u.kdo] ? (u.jm ? 'hledá: ' : 'od: ') + S.lide[u.kdo].name : '',
                    v
                      ? v.jede || S.parta.some(q => q.id === v.id)
                        ? 'jede s tebou'
                        : ceka && ceka !== tu
                          ? 'čeká: ' + (misto(ceka)?.cs || '?')
                          : 'čeká tady, nastoupí při odjezdu'
                      : u.k === 'pomsta'
                        ? 'kdekoli'
                        : u.mesto !== S.city || !u.kde
                          ? kde(u.mesto)
                          : '',
                    u.kde
                  ]
                    .filter(Boolean)
                    .join(' · '),
              ma: hotovoZ(u),
              n: u.n,
              do: u.do,
              kam: u.hot ? (u.kdo && uHrace(u.kdo) ? undefined : u.mesto) : u.k === 'pomsta' ? undefined : ceka && ceka !== tu ? ceka : u.mesto,
              jdi: u.hot
                ? u.kdo && uHrace(u.kdo)
                  ? { ic: 'people', cs: 'Lidé', t: 'Otevře kartu, na které slib uzavřeš.', f: () => void ui.base('lide', u.kdo) }
                  : u.mesto === S.city && u.dum
                    ? kamByt(ui, u.dum[0])
                    : null
                : u.mesto === S.city
                  ? kamSlib(ui, u)
                  : null,
              hot: !!u.hot
            });
          })
          .join('')
      ]);
    if (mojeZak().length)
      B.push([
        'papir',
        'Zakázky',
        `${mojeZak().length} ze 6`,
        mojeZak()
          .map(z => {
            // u převozu platí, co je naložené: co zůstalo ve skladu, to s hráčem nepojede
            const K = z.kam !== obecM(S.city) && (z.typ === 'odvoz' || z.typ === 'tajny') ? kdeZak(z) : null,
              lezi = K?.filter(q => !q.nalozeno).map(q => `${cz(q.n)} ${q.jm}`) || [],
              prij = K ? denPrijezdu(z.kam) : 0;
            return radek({
              ic: im(z.i),
              b: zakJm(z),
              t: `${lezi.length ? `<span style="color:var(--zle)">nenaloženo: ${lezi.join(' · ')}</span> · ` : ''}${prij > z.do ? `<span style="color:var(--zle)">dorazíš ${prij}. den, pozdě</span> · ` : ''}${cz(z.cena)} ₽ · propadnutí ${cz(z.pok)} ₽${cekaZak(z) ? ' · další za ' + dni(cekaZak(z)) : ''}${zamcZak(z.i) ? ` · zamčené ${cz(zamcZak(z.i))}` : ''}`,
              ma: K ? K.reduce((a, q) => a + (q.nalozeno ? q.n : 0), 0) : naZak(z.i, z),
              maCs: K ? 'naloženo' : 'hotovo',
              n: z.n,
              do: z.do,
              kam: z.kam
            });
          })
          .join('')
      ]);
    if (S.dluhy?.length)
      B.push([
        'coin',
        'Dluhy',
        '',
        S.dluhy
          .map(d =>
            radek({
              ic: ic('coin'),
              b: `${VERITEL[d.kdo] || d.kdo}: ${cz(d.kolik)} ₽`,
              t: d.do < dayN() ? 'po splatnosti roste a někdo si přijde' : 'splatíš na každém tržišti',
              do: d.do
            })
          )
          .join('')
      ]);
    if (S.moc) {
      const p5 = postupPlanu(),
        P = zijeProblem(),
        St5 = S.moc.st.filter(s => !s.hotovo);
      if (p5 || P.length || St5.length)
        B.push([
          'bulb',
          'Svaz',
          '',
          (p5
            ? radek({
                ic: ic(p5.P.ic),
                b: 'Pětiletka: ' + p5.P.cs,
                t: p5.P.cil.replace('{n}', String(p5.n)),
                ma: p5.ma,
                n: p5.n,
                bt: ['data-moc="1"', 'bulb', 'Moc']
              })
            : '') +
            P.map(p => radek({ ic: ic(PROBL[p.id].ic), b: PROBL[p.id].cs, t: kde(p.m), do: p.do, bt: ['data-moc="1"', 'bulb', 'Moc'] })).join('') +
            St5.map(s => {
              const f = ST5[s.id].f[s.f],
                ch = chybiStavbe(s);
              return radek({
                ic: ic(ST5[s.id].ic),
                b: ST5[s.id].cs + (f ? ': ' + f[0].toLowerCase() : ''),
                t: kde(s.m) + (s.kam ? ' → ' + misto(s.kam)!.cs : '') + (ch.length ? ' · ' + chybi(ch) : ' · staví se'),
                ma: s.f,
                n: ST5[s.id].f.length,
                do: s.do,
                kam: s.m
              });
            }).join('')
        ]);
    }
    return `<div class="st pp">${karty()}${B.map(([i, h, s, t]) => `<h3>${ic(i)}${h}${s ? `<small>${s}</small>` : ''}</h3>${t}`).join('')}</div>`;
  };
  const kronika = () => {
    const D: Record<number, string[]> = {};
    for (const [t, i, x] of S.denik || [])
      (D[den(t)] ||= []).push(
        `<p><u>${String(Math.floor((t % 1440) / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}</u>${ic(i)}<span>${x}</span></p>`
      );
    for (const [d, , L] of S.zpravy || [])
      (D[d] ||= []).unshift(...L.map(l => `<p class="zv"><u></u>${ic(ikonaZpravy(l)[0])}<span>${ohni(l)}</span></p>`));
    const K = Object.keys(D)
      .map(Number)
      .sort((a, b) => b - a);
    return `<div class="st pp">${K.map(d => `<div class="zk1"><b>Den ${d}</b><div>${D[d].join('')}</div></div>`).join('') || '<p class="mono" style="padding:40px 0;text-align:center;color:var(--t2)">Zatím nic, co by stálo za zápis.</p>'}</div>`;
  };
  const vypis = () => ORDER.filter(i => jeDruh(i, kat) && (!hled || (jmenem(i) && bez(ITEMS[i].cs).includes(bez(hled)))));
  const veci = () => {
    const L = vypis();
    if (!L.includes(sel)) sel = L.find(i => znam.has(i)) || L[0] || '';
    return `<div style="display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto 1fr;min-height:0"><div class="kt">${KAT.map(
      ([k, n, i]) => {
        const A = ORDER.filter(x => jeDruh(x, k));
        return `<button data-kat="${k}" class="${k === kat ? 'on' : ''}">${ic(i)}${n} <small class="mono">${A.filter(x => znam.has(x)).length}/${A.length}</small></button>`;
      }
    ).join('')}</div><div class="vc"><div class="vm pp">${L.map(
      i =>
        `<div class="it q${ramecek(i)} ${znam.has(i) ? '' : 'nz'} ${i === sel ? 'on' : ''}" data-v="${i}" ${T(jmenem(i) ? ITEMS[i].cs : 'Neznámá věc')}>${im(i)}</div>`
    ).join('')}</div><div class="vd">${sel ? detail(sel) : ''}</div></div></div>`;
  };
  /** Nejlepší kus toho druhu, který hráč má: na sobě, u sebe nebo doma. */
  const tvuj = (i: string): St | undefined =>
    [...(Object.values(S.eq) as (St | undefined)[]), ...S.inv, ...S.store].filter((s): s is St => s?.i === i).sort((a, b) => score(b) - score(a))[0];
  /** Barva rámečku: u výbavy jakost toho, co hráč má, u ostatního jak vzácné to je. */
  const ramecek = (i: string) => (ITEMS[i].slot ? tvuj(i)?.q || 0 : Math.min(3, ITEMS[i].q));
  const udaje = (s: St) =>
    `<p style="color:var(--t2)">${facts(s)
      .filter(f => f !== it(s).hint)
      .join(' · ')}</p>`;
  const detail = (i: string) => {
    const d = ITEMS[i],
      z = jmenem(i),
      U = uziti(i),
      ma = kolik(G, i),
      mam = d.slot ? tvuj(i) : undefined,
      n = kVeci(ui, i);
    return `<div class="nz1"><div class="it q${ramecek(i)} ${z ? '' : 'nz'}">${z ? im(i) : im(i).replace('class="im', 'style="filter:brightness(0) invert(.35)" class="im')}</div><div><b>${z ? d.cs : 'Neznámá věc'}</b><small>${znam.has(i) ? `${d.q ? VZACNOST[d.q] + ' · ' : ''}${Math.round(d.val)} ₽${ma ? ' · máš ' + cz(ma) : ''}` : 'tu ještě nemáš v zápisníku'}</small></div></div>${
      z
        ? `${d.hint ? `<p>${d.hint.charAt(0).toUpperCase() + d.hint.slice(1)}.</p>` : ''}${mam ? `<h4>tvůj kus</h4><div class="jakr">${stitekQ(mam)}</div>${udaje(mam)}` : ''}${d.slot ? '<h4>nový dobrý kus</h4>' : ''}${udaje({ i, n: 1, ...(d.slot ? { q: 1 } : {}) })}${U.length ? `<h4>k čemu je</h4><p>${U.slice(0, 7).join(' · ')}</p>` : ''}`
        : ''
    }<h4>kde ji vzít</h4><div>${n ? `<button class="zd" data-nej="1" ${T('Nejblíž odsud', n.t, [], n.ic === 'map' ? 'Klik: ukáže na mapě.' : 'Klik: dojdeš tam.')}>${ic(n.ic)}<i>nejblíž</i><span>${n.k}</span></button>` : ''}${odkudJe(
      i
    )
      .filter(q => z || !q.r)
      .slice(0, 7)
      .map(q =>
        q.r
          ? `<button class="zd" data-rec="${q.r.id}" ${T('Recept', 'Klik: otevře dílnu.')}>${ic(q.ic)}<i>${q.jak}</i><span>${nepujde(q.r)}</span></button>`
          : `<div class="zd">${ic(q.ic)}<i>${q.jak}</i><span>${q.cs}</span></div>`
      )
      .join('')}</div>`;
  };
  /** kolik známých je zrovna vypsaných */
  let kolikL = 60;
  /** Koho hráč poznal, kde teď je a co se mu mezitím stalo. Kdo je u hráče, ten má svoje okno jinde. */
  const lide = () => {
    const doma = new Set([...S.parta, ...Object.values(S.cities).flatMap(m => m.crew || [])].map(q => q.id)),
      den = (c: Clovek) => Math.max(c.os?.[1] || 0, Math.floor((c.pam.at(-1)?.[1] || 0) / 1440) + 1),
      L = Object.values(S.lide)
        .filter(c => c.pam.length && !doma.has(c.id))
        .sort((a, b) => (a.mrtvy || 0) - (b.mrtvy || 0) || den(b) - den(a) || Math.abs(b.vz) - Math.abs(a.vz)),
      zivi = L.filter(c => !c.mrtvy).length,
      // hledá se ve všech, i v těch, na které se jinak nedojde
      H = hled ? L.filter(c => [c.name, MESTO[c.mesto]?.cs, MESTO[c.kde || '']?.cs].some(t => t && bez(t).includes(bez(hled)))) : L;
    return `<div class="st pp"><h3>${ic('people')}Koho znám<small>${zivi}</small></h3><div class="zso zli">${
      H.slice(0, kolikL)
        .map(c => {
          const o = c.os && (c.os[2] || c.mrtvy || OSUD[c.os[0]]?.zp || c.os[0] === 'dopis') ? OSUD[c.os[0]] : null,
            p = c.pam.at(-1)!;
          return `<div class="${c.mrtvy ? 'nez' : c.vz <= -20 ? 'zly' : ''}" ${T(c.name, c.mrtvy ? '' : `${c.vek} let · ${prace(c)}`, [['vztah', (c.vz > 0 ? '+' : c.vz < 0 ? '−' : '') + Math.abs(Math.round(c.vz))]])}>${por(c.por, true)}<div><b>${c.name}</b><small>${c.os && !c.os[2] && c.os[0] === 'hlad' ? 'neví se kde' : c.mesto ? misto(c.mesto)?.cs || '' : c.mrtvy ? '' : veta('odvedli {ho|ji} vojáci', c.f)}</small><small class="os">${
            o ? ic(o.ic) + veta(o.cs, c.f).replace('{jm2}', c.os![3]) : ic(PAMIC[p[0]] || 'note') + veta(PAMCS[p[0]] || '', c.f)
          }</small></div></div>`;
        })
        .join('') ||
      `<p class="mono" style="padding:30px 0;color:var(--t2);grid-column:1/-1">${hled ? 'Nikoho takového neznáš.' : S.parta.length ? 'Zatím nikdo další. Tvoje parta je v okně Domov.' : 'Zatím nikdo. Promluv s někým.'}</p>`
    }</div>${H.length > kolikL ? `<button class="bt" data-dal style="margin:12px auto 0;display:flex">${ic('people')}Ukázat starší<small style="margin-left:8px">${kolikL} z ${H.length}</small></button>` : ''}</div>`;
  };
  /** Koho už hráč porazil, kolikrát, a kam ho to bolí; na to se přijde po osmém, kdo zná těla, ten hned. */
  const souperi = () => {
    const F = { ...FOES, ...NEPRATELE },
      L = Object.values(F)
        .filter(f => S.stats['z:' + f.id])
        .sort((a, b) => S.stats['z:' + b.id] - S.stats['z:' + a.id]);
    return `<div class="st pp"><h3>${ic('swords')}Poražení<small>${L.length} z ${Object.keys(F).length}</small></h3><div class="zso">${
      L.map(f => {
        const n = S.stats['z:' + f.id],
          sl = SLABINA[f.id] || f.slab,
          l = (f.loot || []).slice(0, 4).filter(x => znam.has(x[0]));
        return `<div>${por(porFoe(f), true)}<div><b>${f.cs}</b><small>${n}×${f.hp && !f.id.startsWith('sef_') ? ` · zdraví ${f.hp}` : ''}</small><small>${!sl ? 'bez slabiny' : f.id.startsWith('sef_') && !znaSlabinu(f.id) ? 'už tu nevládne' : znaSlabinu(f.id) ? 'slabina: ' + (KAM[sl] || sl) : `slabinu poznáš ${n === 7 ? 'po dalším' : `po ${8 - n} dalších`}`}</small>${l.length ? `<span>${l.map(x => `<i ${T(ITEMS[x[0]].cs)}>${im(x[0])}</i>`).join('')}</span>` : ''}</div></div>`;
      }).join('') || '<p class="mono" style="padding:30px 0;color:var(--t2);grid-column:1/-1">Zatím nikdo.</p>'
    }</div></div>`;
  };
  const cisla = () => {
    const s = (k: string) => S.stats[k] || 0,
      R = (h: string, i: string, L: [string, number | string][]) =>
        `<div><h3>${ic(i)}${h}</h3>${L.map(([a, b]) => `<p><span>${a}</span><b>${typeof b === 'number' ? cz(b) : b}</b></p>`).join('')}</div>`,
      mest = Object.keys(S.cities).filter(m => MESTO[m]).length,
      kraju = KRAJE_SVAZU.filter(k => Object.keys(S.cities).some(m => MESTO[m]?.kraj === k.id)).length;
    return `<div class="st pp"><div class="zcs">${R('Cesta', 'map', [
      ['dní', dayN()],
      ['kilometrů', s('km')],
      ['měst', mest],
      ['krajů', `${kraju} z ${KRAJE_SVAZU.length}`],
      ['kroků', s('kroky')],
      ['prohledaných skříní', s('prohledano')],
      ['podzemí v pořádku', s('podzemi2')]
    ])}${R('Světlo', 'bulb', [
      ['rozsvícených oken', Object.values(S.cities).reduce((a, c) => a + rozsviceno(c), 0)],
      ['měst, která svítí', kolikSviti()],
      ['celých krajů', s('celychKraju')],
      ['velkých staveb', s('stavby')],
      ['pětiletek', s('petiletek')],
      ['startů rakety', s('starty')]
    ])}${R('Boj', 'swords', [
      ['poražených', Object.entries(S.stats).reduce((a, [k, v]) => a + (k.startsWith('z:') ? v : 0), 0)],
      ['odražených nájezdů', s('odrazeno')],
      ['dobytých vchodů', s('domy')],
      ['zajatců', s('zajatcu')],
      ['smrtí', s('smrti')],
      ['proher', s('porazky')]
    ])}${R('Továrna', 'gears', [
      ['strojů', s('stroje')],
      ['výzkumů', s('vyzkumu')],
      ['vylepšení', s('vylepseno')],
      ['hal', s('hal')],
      ['splněných norem', s('norem')],
      ['vyrobeno ručně', s('vyrobeno')]
    ])}${R('Obchod', 'coin', [
      ['prodáno za ₽', Math.round(s('prodano'))],
      ['nakoupeno za ₽', Math.round(s('koupeno'))],
      ['zakázek', s('zakazky')],
      ['stálé trasy vydělaly ₽', s('trasyRub')],
      ['rozjetých tras', s('tras')],
      ['aut', (S.auta || []).length]
    ])}${R('Lidé', 'people', [
      ['rozhovorů', s('mluvil')],
      ['splněných proseb', s('prosby')],
      ['darů', s('dary')],
      ['příhod', Math.max(s('prihody'), pocetVidenych())],
      ['z toho různých', pocetVidenych()],
      ['úkolů z nástěnky', s('ukoly')],
      ['uvařených jídel', s('uvareno')]
    ])}</div></div>`;
  };
  const kresli = () => {
    const t =
        tab === 'ukoly'
          ? ukoly()
          : tab === 'kronika'
            ? kronika()
            : tab === 'lide'
              ? lide()
              : tab === 'veci'
                ? veci()
                : tab === 'souperi'
                  ? souperi()
                  : cisla(),
      h = ho.querySelector('.hl') as HTMLElement | null;
    // hlavička zůstává, jinak by se při psaní ztratil kurzor
    if (h?.dataset.z === tab) return void (ho.children[1].outerHTML = t);
    ho.innerHTML = `<div class="hl" data-z="${tab}"><h2>${ic('zapisnik')} ZÁPISNÍK</h2>${(
      [
        ['ukoly', 'quest', 'Úkoly'],
        ['kronika', 'book', 'Kronika'],
        ['lide', 'people', 'Lidé'],
        ['veci', 'crate', 'Věci'],
        ['souperi', 'swords', 'Soupeři'],
        ['cisla', 'graf', 'Čísla'],
        ['album', 'foto', 'Pohlednice']
      ] as [Tab | 'album', string, string][]
    )
      .map(
        ([k, i, n]) =>
          `<button class="tb ${k === tab ? 'on' : ''}" data-t="${k}">${ic(i)}${n}${k === 'album' && novych() ? `<i class="pvno">${novych()}</i>` : ''}</button>`
      )
      .join(
        ''
      )}${tab === 'veci' || tab === 'lide' ? `<input placeholder="${tab === 'lide' ? 'jméno nebo město' : 'hledat'}" value="${hled.replace(/"/g, '')}" maxlength="18">` : ''}</div>${t}`;
  };
  ho.addEventListener('click', ev => {
    ev.stopPropagation();
    const q = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLElement | null;
    let x = q('[data-t]');
    if (x) {
      if (x.dataset.t === 'album') {
        audio.sfx('paper', { vol: 0.4 });
        return pohAlbum(ui);
      }
      if (tab !== x.dataset.t) ((hled = ''), (kolikL = 60));
      tab = x.dataset.t as Tab;
      audio.sfx('paper', { vol: 0.4 });
      return kresli();
    }
    if (q('[data-dal]')) {
      const y = ho.children[1].scrollTop;
      kolikL += 60;
      audio.sfx('paper', { vol: 0.4 });
      kresli();
      ho.children[1].scrollTop = y;
      return;
    }
    if ((x = q('[data-chy]'))) {
      tab = 'veci';
      kat = '';
      hled = '';
      sel = x.dataset.chy!;
      audio.sfx('paper', { vol: 0.4 });
      kresli();
      return ho.querySelector('.vm .on')?.scrollIntoView({ block: 'center' });
    }
    if ((x = q('[data-smer]'))) {
      jdiSmerem(x.dataset.smer as SmerId);
      audio.sfx('light_on', { vol: 0.5, rate: S.smery?.jdu ? 1 : 0.75 });
      ui.hud();
      return kresli();
    }
    if ((x = q('[data-mapa]'))) return ui.map('zeme', x.dataset.mapa!);
    if ((x = q('[data-jdi]'))) {
      audio.sfx('click');
      const c = CESTY[+x.dataset.jdi!];
      return c && ui.odskoc('Zápisník', c.f, kresli);
    }
    if (q('[data-moc]')) return ui.cmd('moc');
    if (q('[data-nej]')) {
      const c = kVeci(ui, sel);
      return c && ui.odskoc('Zápisník', () => void c.f(), kresli);
    }
    if ((x = q('[data-rec]')) && RECM[x.dataset.rec!]) {
      const r = x.dataset.rec!;
      return ui.odskoc('Zápisník', () => ui.dilna('vyrob', undefined, undefined, r), kresli);
    }
    if ((x = q('[data-kat]'))) {
      kat = kat === x.dataset.kat ? '' : (x.dataset.kat as DruhV);
      sel = '';
      audio.sfx('click');
      return kresli();
    }
    if ((x = q('[data-v]'))) {
      const y = ho.querySelector('.vm')?.scrollTop || 0;
      sel = x.dataset.v!;
      audio.sfx('click', { vol: 0.4 });
      kresli();
      ho.querySelector('.vm')!.scrollTop = y;
    }
  });
  ho.addEventListener('input', ev => {
    hled = (ev.target as HTMLInputElement).value.trim();
    sel = '';
    kolikL = 60;
    kresli();
  });
  // psaní do hledání nesmí ovládat hru
  ho.addEventListener('keydown', ev => {
    if ((ev.target as HTMLElement).tagName === 'INPUT' && ev.key !== 'Escape') ev.stopPropagation();
  });
  kresli();
}
