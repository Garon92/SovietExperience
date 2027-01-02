// Autoplac: moje auta, vraky, co je na prodej a co jde postavit. Oprava, vylepšení, náklad, odtah.
// Co jezdí po kolejích, je na nádraží; odsud se ukáže jen drezína, na kterou hráč klikl.
import { mn } from '../core/rod';
import { maDomov } from '../game/svet';
import type { Ui } from './ui';
import { S, it, um, clamp } from '../core/state';
import { ic, im, autoIm, dni, klavPole, poKliku, trvaR } from './kit';
import { mojeIm } from './vagon3d';
import { audio } from '../audio/audio';
import { hrajVuz, maMotor } from '../audio/vozy';
import { AUT, VYL, VylD, poKoleji, vylT, NEJEDE, NEKAZI_SE } from '../data/auta';
import * as O from '../game/obchod';
import * as D from '../game/doprava';
import * as TR from '../game/trasy';
import { dilaTu, KOSTRA_MIN, zalozDilo } from '../game/krajove';
import type { Dilo } from '../data/krajove';
import { T } from './rozhovor';
import { castka, opravdu, sDluhem, vyplatou, zapl } from './platba';
import { misto, kMestu } from '../data/mista';
import { soused } from '../game/dalsikraj';
import { kudyTam } from '../game/kudytam';
import { DOV } from '../data/postava';
import { rychlU, teploU } from '../data/tuning';
import { hlidatBt, staciV, veciHtml, zdrojeHtml } from './zdroje';
import { hlidej } from '../game/hlidat';
const cz = (v: number) => O.cz(v);
export const GARCSS = `
.gar{width:min(1200px,calc(100vw - 36px));height:min(86vh,760px);display:grid;grid-template-rows:auto 1fr;gap:9px}.gar .plate{margin:0;display:flex;align-items:center;gap:14px;padding-right:46px}.gar .plate b{font-size:23px}.gar .plate span{margin-left:auto;font:400 19px 'Russo One'}
.gar .tl{display:grid;grid-template-columns:minmax(0,1fr) 392px;gap:10px;min-height:0}.gar .lst{overflow:auto;padding:6px 12px 12px}.gar .lst h4{font:400 17px 'Russo One';color:var(--t2);margin:10px 0 7px;display:flex;gap:8px;align-items:center}.gar .lst h4 i{font:14px 'PT Mono';color:var(--t2);font-style:normal}
.gar .mr{display:grid;grid-template-columns:repeat(auto-fill,minmax(212px,1fr));gap:9px}
.akr{position:relative;border-radius:4px;overflow:hidden;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3),0 2px 5px #0007;text-align:left;color:var(--t1);padding:0;display:block;width:100%}.akr:hover{filter:brightness(1.13)}.akr.on{box-shadow:inset 0 0 0 2.5px #e2c26a,0 2px 7px #000a}
.akr .aft{height:112px;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 70%,#6a5d3d,var(--p3) 72%);color:var(--t1);font-size:66px}.akr .aim{height:112px;aspect-ratio:1.6}.akr b{display:block;font:400 16px 'Russo One';padding:6px 10px 0}.akr .rd{display:flex;justify-content:space-between;gap:4px 5px;padding:3px 9px 8px;font:13.5px 'PT Mono';letter-spacing:-.6px;color:var(--t2);white-space:nowrap}.akr .rd span{display:inline-flex;gap:4px;align-items:center}.akr .rd svg{font-size:16px;color:var(--zar)}
.akr .ce{position:absolute;right:7px;top:7px;background:var(--p3);color:var(--t1);font:400 15px 'Russo One';padding:3px 8px;border-radius:3px;box-shadow:0 1px 3px #000a}.akr .ce.m{background:#a3301c;color:var(--t0)}.akr .sv{position:absolute;left:0;bottom:0;height:4px;background:#7f9a34}
.gar .bok{overflow:auto;border-radius:4px;padding:12px 14px}.gar .bok .aim{width:100%;height:auto;aspect-ratio:1.6;max-height:196px}.gar .bok .aft{height:170px;display:flex;align-items:center;justify-content:center;border-radius:4px;background:radial-gradient(ellipse at 50% 72%,#7b6b46,var(--p3) 74%);font-size:98px;color:var(--t1);overflow:hidden}
.gar .bok h3{font-size:22px;margin:9px 0 1px}.gar .bok p{font:16px 'PT Sans Narrow';color:var(--t2);margin:0 0 8px}.gar .fk{display:grid;grid-template-columns:auto auto;gap:3px 12px;margin-bottom:9px}.gar .fk b{padding-left:7px}.gar .fk div{white-space:nowrap;letter-spacing:-.3px;display:flex;gap:6px;align-items:center;font:15.5px 'PT Mono';color:var(--t2);border-bottom:1px solid #7a653655;padding:4px 0;cursor:help}.gar .fk svg{color:var(--zar);font-size:19px;flex:none}.gar .fk b{margin-left:auto;font:inherit;color:var(--t1)}.gar .fk .z b{color:var(--zle)}
.gar .slt{display:flex;gap:6px;margin:4px 0 9px;align-items:center}.gar .slt:empty{display:none}.gar .slt .pr,.gar .slt .m{width:46px;height:46px;border-radius:3px;font-size:24px;display:flex;align-items:center;justify-content:center;flex:none}.gar .slt .m{color:var(--zar);background:var(--p4);box-shadow:inset 0 0 0 1px #b48f38}.gar .slt .pr{color:var(--t3);background:#14130e88;border:1px dashed var(--l3)}.gar .slt .pr:hover{color:var(--zar)}.gar .slt .bt{flex:1;min-height:46px;padding:4px 10px}
.gar .upr{display:grid;grid-template-rows:auto minmax(150px,1fr) auto;gap:9px;min-height:0;padding:9px}.gar .uph{display:flex;align-items:center;gap:10px;min-height:40px;font:400 19px 'Russo One';color:var(--t1)}.gar .uph .tb{min-height:40px;padding:5px 14px}.gar .uph span{margin-left:auto;font:16.5px 'PT Sans Narrow';color:var(--t2)}.gar .uph span b{color:var(--zar);font:400 17px 'Russo One'}
.gar .upr .nah{position:relative;border-radius:4px;overflow:hidden;min-height:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(60% 90% at 50% 76%,#6a5d3d 0,#2a2820 56%,#12110d 100%);box-shadow:inset 0 0 0 1px var(--l2)}.gar .upr .nah .aim{position:absolute;inset:0;width:100%;height:100%;aspect-ratio:auto;object-fit:contain}.gar .upr .nah em{position:absolute;left:12px;bottom:11px;padding:5px 11px;border-radius:3px;background:#14130ed9;color:var(--t1);font:400 17px 'Russo One';display:flex;gap:8px;align-items:center}.gar .upr .nah em .i{color:var(--zar)}.gar .upr .nah u{position:absolute;right:12px;bottom:13px;text-decoration:none;padding:4px 10px;border-radius:3px;background:#14130ed9;color:var(--zar);font:16px 'PT Sans Narrow'}
.gar .uk{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;max-height:44vh;overflow:auto;scrollbar-width:thin;scrollbar-color:#8a764a transparent}.gar .uk .stk{border-radius:4px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3);padding:9px 10px;color:var(--t1);display:flex;flex-direction:column;gap:5px;cursor:pointer}.gar .uk .stk:hover{filter:brightness(1.09)}.gar .uk .stk.on{box-shadow:inset 0 0 0 2px var(--zar)}.gar .uk .stk.ma{box-shadow:inset 3px 0 0 var(--dobre),inset 0 0 0 1px var(--l3)}.gar .uk .stk.ma.on{box-shadow:inset 3px 0 0 var(--dobre),inset 0 0 0 2px var(--zar)}
.gar .uk h4{margin:0;padding:0;font:400 15px/1.1 'Russo One';display:flex;gap:7px;align-items:center;color:var(--t1)}.gar .uk h4 .i{color:var(--zar);font-size:20px;flex:none}.gar .uk p{margin:0;font:16px/1.1 'PT Sans Narrow';color:var(--t2)}.gar .uk .zdr{margin-top:auto;gap:4px 5px}.gar .uk .bt{width:100%;min-height:36px;padding:3px 8px;font-size:14px}.gar .uk .hot{margin-top:auto;min-height:36px;color:var(--dobre);font:400 15px 'Russo One';display:flex;gap:6px;align-items:center}
.gar .fk.j{grid-template-columns:1fr}.gar .fk s{text-decoration:none;color:var(--t3)}.gar .fk .d b{color:var(--dobre)}.gar .bts .bt{white-space:nowrap}.gar.upra .bok>.aft{display:none}
.gar .dl{display:flex;flex-wrap:wrap;gap:6px 9px;margin:2px 0 10px}.gar .dl span{display:inline-flex;gap:5px;align-items:center;font:15.5px 'PT Mono';color:var(--t2);cursor:help}.gar .dl .im{width:32px;height:32px}.gar .dl .vic{min-height:32px;padding:3px 11px;border-radius:3px;font:15.5px 'PT Mono';color:var(--zar);background:var(--p4);box-shadow:inset 0 0 0 1px var(--l3);cursor:pointer}.gar .dl .vic:hover{filter:brightness(1.2)}.gar .dl .z{color:var(--zle)}.gar .bts{display:flex;gap:8px;flex-wrap:wrap}.gar .bts .bt{flex:1 1 40%}.gar .jma{display:flex;align-items:center;gap:9px}.gar .jma button{font-size:18px;color:var(--t3);display:flex}.gar .jma button:hover{color:var(--t1)}.gar .jma input{width:100%;font:400 20px 'Russo One';color:var(--t1);background:var(--p0);border:0;border-radius:3px;padding:4px 9px;box-shadow:inset 0 0 0 1px var(--l3);user-select:text}
.gar .stv{font:400 14px 'Russo One';color:var(--t3);margin:4px 0 2px}.gar .jin{display:flex;gap:8px;flex-wrap:wrap}.gar .jin span{display:inline-flex;gap:7px;align-items:center;background:var(--kar2);box-shadow:inset 0 0 0 1px #7a653688;border-radius:3px;padding:5px 9px;font:15px 'PT Mono';color:var(--t2);cursor:help}
.gar.sam:not(.upra){width:min(1000px,calc(100vw - 36px));height:min(78vh,620px)}.gar.sam .vel{border-radius:4px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 66%,var(--p2),var(--p3) 74%);box-shadow:inset 0 0 60px #000a}.gar.sam .vel .aim{width:100%;height:auto;aspect-ratio:1.6}.gar.sam .bok>.aft{display:none}
@media(max-width:900px){.gar,.gar.sam:not(.upra){width:calc(100vw - 42px)}.gar .tl{grid-template-columns:1fr;overflow:auto}.gar .upr{grid-template-rows:auto 190px auto}.gar .upr .nah u{bottom:auto;top:10px}.gar.upra .tl{display:block}.gar.upra .bok{overflow:visible;margin-top:9px}.gar .fk{grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 10px}.gar .fk div{font:16.5px 'PT Sans Narrow';letter-spacing:0;gap:5px}.gar .uk{grid-template-columns:repeat(2,minmax(0,1fr));max-height:none}}
`;
/** Čí to je, v nadpisu okna. Drezína ani saně nejsou auto. */
const MOJE: Record<string, string> = {
  drezina: 'MOJE DREZÍNA',
  motorova: 'MOJE DREZÍNA',
  kolo: 'MOJE KOLO',
  sane: 'MOJE SANĚ',
  sobi: 'MOJE SANĚ',
  lod: 'MOJE LOĎ',
  an2: 'MOJE LETADLO'
};
type Co = { d: 'moje' | 'vrak'; a: O.Auto } | { d: 'prodej'; n: D.NabA } | { d: 'stavba'; s: Dilo } | { d: 'postav'; t: string };
/** Co stojí vrak na laně, řečeno dřív, než ho hráč přiváže. */
const VLEKEM: [string, string, number][] = [
  ['palivo', `+${Math.round((D.VLEK.pal - 1) * 100)} %`, -1],
  ['rychlost', `−${Math.round((1 - D.VLEK.v) * 100)} %`, -1]
];
export function garaz(ui: Ui, kdo?: string, /** který vůz ukázat, když se hráč do okna vrací */ znovu?: string) {
  const G = ui.G,
    w = ui.win('gar', '<div class="gar"></div>', {}),
    e = w.querySelector('.gar') as HTMLElement;
  // přímo u auta: jen ono samo, kupovat a prodávat se chodí na autoplac
  const stavba = /^st(av)?:/.test(kdo || ''),
    sam = !!kdo && !stavba,
    /** na autoplac patří jen to, co nejezdí po kolejích */ sem = (x: { t: string }) => !poKoleji(x.t);
  if (!kdo) audio.scene('trade');
  /** Kostry, které tu čekají na dodělání: kdo jednu začal, ten se k ní musí umět vrátit. */
  const rozdelane = () => D.vrakyTu().filter(a => sem(a) && a.dil);
  let vyb: string | null = znovu || (stavba && rozdelane().find(a => 'st:' + a.t === kdo)?.id) || kdo || null,
    /** otevřené úpravy: vlevo je místo seznamu aut velký obrázek a všechno, co jde přidělat */ vyl = false,
    /** která úprava je zrovna na obrázku */ zk = '',
    /** zrovna se přepisuje jméno auta */ jmeno = false;
  const najdi = (): Co | null => {
    const s = dilaTu().find(d => 'st:' + d.t === vyb);
    if (s) return { d: 'stavba', s };
    const a = ((S.auta || []) as O.Auto[]).find(x => x.id === vyb);
    if (a) return { d: a.vrak ? 'vrak' : 'moje', a };
    if (vyb?.startsWith('stav:')) return { d: 'postav', t: vyb.slice(5) };
    const n = D.nabidkaAut().find(x => x.id === vyb);
    return n ? { d: 'prodej', n } : null;
  };
  // vlastní auto i s tím, co má za sebou zapřažené
  const uveze = (t: string, up: string[], id: string) => O.kapacita({ ...S.auta?.find(a => a.id === id && a.t === t), t, up } as any),
    /** `id` = vlastní auto: s vrakem na laně je pomalejší, v seznamu i na kartě */
    kmDen = (t: string, up: string[], id = '') => Math.round(AUT[t].km * rychlU(up) * (D.naLane({ id } as O.Auto, S.city) ? D.VLEK.v : 1)),
    rada = (t: string, up: string[], st: number, id: string) =>
      `<div class="rd"><span>${ic('crate')}${O.beden(uveze(t, up, id))}</span><span>${ic('map')}${kmDen(t, up, id)} km</span><span>${ic('wrench')}${Math.round(st)} %</span></div>`;
  const karta = (id: string, t: string, st: number, up: string[], vrak: boolean, cena: string, m = false, jm = AUT[t].cs, obr = autoIm(t, vrak)) =>
    `<button class="akr ${vyb === id ? 'on' : ''}" data-id="${id}"><div class="aft">${obr}</div>${cena ? `<span class="ce ${m ? 'm' : ''}">${cena}</span>` : ''}<b>${jm}</b>${rada(t, up, st, id)}<i class="sv" style="width:${clamp(st, 2, 100)}%;background:${st > 60 ? '#7f9a34' : st > 30 ? '#c69a34' : '#b8442c'}"></i></button>`;
  /** Co se opravou změní: o kolik dřív se s ním dojede tam, kam má hráč zrovna namířeno. */
  const prinese = (t: string, up: string[]): [string, string, string, string, string?][] => {
    const s = soused(),
      m = s?.tady ? undefined : s?.m,
      M = m && misto(kMestu(m));
    if (!m || !M) return [];
    const p = D.planCesty(G, m, { id: '~', t, kde: S.city, st: 100, up, nak: [] } as O.Auto),
      ted = kudyTam(m).den;
    if (p.ne || p.den > ted - 0.5) return [];
    return [
      [
        'map',
        M.cs,
        `${Math.round(ted)} → ${dni(Math.max(1, Math.round(p.den)))}`,
        'Jak dlouho tam jedeš s tím, co máš teď, a jak dlouho s ním, až bude jezdit.'
      ]
    ];
  };
  /** Jak to jede ve sněhu a v bahně tomuhle hráči; na kolejích bahno nevadí. */
  const snehem = (t: string, up: string[]) => {
    const V = D.veSnehu(t, up);
    return `Ve sněhu ${Math.round(V.snih * 100)} %${AUT[t].kudy === 'koleje' ? '' : `, v bahně ${Math.round(V.bahno * 100)} %`}`;
  };
  /** Co přidá pluh: kdo má dovednost, tomu na silnici nepřidá nic. */
  const pluhem = (a: O.Auto) => {
    const A = D.veSnehu(a.t, []),
      B = D.veSnehu(a.t, ['pluh']),
      r = (k: 'snih' | 'bahno', cs: string) => (B[k] > A[k] ? `${cs} ${Math.round(A[k] * 100)} → ${Math.round(B[k] * 100)} %` : '');
    return (
      [r('snih', 've sněhu'), r('bahno', 'v bahně')].filter(Boolean).join(', ') ||
      (um('rizSnih') ? 'nic nepřidá, sníh ani bahno ti už nevadí' : 'nic nepřidá')
    );
  };
  /** Letadlo se vyplatí na dálku: jak dlouho by odsud letělo napříč zemí. */
  const napric = (t: string, up: string[]): [string, string, string, string, string?][] => {
    const [m, cs] = kMestu(S.city) === 'moskva' ? ['vladivostok', 'do Vladivostoku'] : ['moskva', 'do Moskvy'];
    if (AUT[t].kudy !== 'vzduch') return [];
    const h = D.planCesty(G, m, { id: '~', t, kde: S.city, st: 100, up, nak: [] } as O.Auto).den * 24;
    return [['clock', cs, h < 48 ? Math.round(h) + ' h' : dni(Math.round(h / 24)), 'Letem odsud, bez zastávky a s plnou nádrží.']];
  };
  const fakta = (
    t: string,
    st: number,
    up: string[],
    extra: [string, string, string, string, string?][] = [],
    /** co by na autě bylo navíc */ nove?: string[],
    /** vrak, který to auto zrovna táhne */ vlek?: O.Auto
  ) => {
    const A = AUT[t],
      cisla = (up: string[]): [string, string, string, string, string?][] => [
        [
          'crate',
          'uveze',
          O.beden(uveze(t, up, vyb)),
          (O.lehkeLetadlo({ t }) ? O.lehkeLetadlo({ t }) + '. Naučíš se ho v Řízení. ' : '') + 'Bedna je patnáct uhlí, deset ryb nebo pět lékárniček.'
        ],
        [
          'map',
          'za den',
          kmDen(t, up, vlek?.vlek) + ' km',
          A.kudy === 'voda'
            ? 'Sníh ani bahno ji nezdrží. V zimě ale může zamrznout přístav, mapa to u cíle řekne.'
            : A.kudy === 'vzduch'
              ? 'Vzduchem, sníh ani bahno nevadí.'
              : snehem(t, up) + ' rychlosti.' + (um('rizSnih') && A.kudy === 'silnice' ? ' Sníh ani bahno ti nevadí.' : '')
        ],
        D.spotreba(t, up, [], vlek ? D.VLEK.pal : 1),
        ['cold', 'teplo', `+${A.teplo + teploU(up)}°`, 'O kolik stupňů míň mrzneš na cestě.'],
        ['people', 'míst', String(A.mist), 'Kolik lidí se vejde, i s tebou.'],
        [
          'wrench',
          'stav',
          Math.round(st) + ' %',
          NEKAZI_SE.has(t)
            ? `Cestou se nerozbije. Pod ${NEJEDE} % stavu už nevyjede.`
            : 'Čím horší stav, tím spíš cestou stane, hlavně na dlouhé trase. Přesnou šanci ukáže mapa u cíle.',
          st < 35 && !NEKAZI_SE.has(t) ? 'z' : ''
        ],
        ...extra
      ],
      F = cisla(up),
      N = nove && cisla(nove);
    return `<div class="fk ${vyl ? 'j' : ''}">${F.map((f, i) => {
      const jine = N && N[i][2] !== f[2];
      return `<div class="${jine ? 'd' : f[4] || ''}" ${T(f[1], f[3])}>${ic(f[0])}<span>${f[1]}</span><b>${jine ? `<s>${f[2]} →</s> ${N[i][2]}` : f[2]}</b></div>`;
    }).join('')}</div>`;
  };
  const bok = () => {
    const c = najdi();
    if (!c) return `<p style="text-align:center;padding:60px 10px">Vyber auto.</p>`;
    if (c.d === 'stavba') {
      const s = c.s,
        A = AUT[s.t],
        dil = D.cenaVraku({ t: s.t, kde: S.city, dil: s.dil } as O.Auto),
        L = [...s.kos, ...dil];
      return `<div class="aft">${autoIm(s.t, true)}</div><h3>${s.cs}</h3><p>${s.p}</p>${fakta(s.t, D.stavPoVraku(s), s.up || [], napric(s.t, s.up || []))}<h4 class="stv">Kostra</h4>${zdrojeHtml(s.kos)}<h4 class="stv">Potom ještě</h4>${zdrojeHtml(dil)}
      <div class="bts"><button class="bt" data-zaloz ${staciV(s.kos) ? '' : 'disabled'} ${T(
        'Založit kostru',
        staciV(s.kos) ? `Bude stát venku a dodělá se jako vrak: ${A.cs.toLowerCase()} od prvního šroubu.` : 'Na kostru ještě něco chybí.',
        [['celkem druhů', L.length], trvaR(KOSTRA_MIN)]
      )}>${ic('hammer')}${rozdelane().some(a => a.t === s.t) ? 'Začít další' : 'Založit kostru'}</button></div>`;
    }
    if (c.d === 'prodej') {
      const n = c.n,
        A = AUT[n.t],
        pl = zapl(n.cena),
        vi = n.vada && D.vidiVadu();
      return `<div class="aft">${autoIm(n.t, false)}</div><h3>${A.cs}</h3><p>${A.t}</p>${fakta(n.t, vi ? n.st - n.vada! : n.st, n.up)}${
        n.up.length
          ? `<div class="slt">${n.up
              .filter(u => VYL[u])
              .map(u => `<span class="m" ${T(VYL[u].cs, VYL[u].t)}>${ic(VYL[u].ic)}</span>`)
              .join('')}</div>`
          : ''
      }${vi ? `<p style="color:var(--zle)">${ic('x')} Prodavač lže. Je to o ${n.vada} % horší.</p>` : ''}
      <div class="bts"><button class="bt" data-koup ${pl.jde ? '' : 'disabled '}${T('Koupit', pl.t || 'Auto bude hned tvoje.', [
        ...pl.r,
        ['máš', O.hotove(O.naUctu()), pl.jde ? 1 : -1]
      ])}>${ic('coin')}Koupit ${castka(n.cena)}</button></div>`;
    }
    if (c.d === 'postav') {
      const A = AUT[c.t],
        L = D.cenaStavby(A),
        ok = staciV(L);
      return `<div class="aft">${autoIm(c.t, false)}</div><h3>${A.cs}</h3><p>${A.t}</p>${fakta(c.t, D.stavPoStavbe(), [])}${zdrojeHtml(L)}
      <div class="bts"><button class="bt" data-stav ${ok ? '' : 'disabled'} ${T('Postavit', ok ? 'Bude hned tvoje.' : 'Chybí díly. Které, je vidět nahoře.', [trvaR(D.hodinStavby(A) * 60)])}>${ic('hammer')}Postavit</button></div>`;
    }
    const a = c.a,
      A = AUT[a.t];
    if (c.d === 'vrak') {
      const L = D.cenaVraku(a),
        tahne = O.autaTu().find(x => x.id === a.vlek),
        muze = D.utahnou(),
        // jedno auto utáhne jeden vrak: co by se kvůli tomuhle odvázalo
        misto1 = muze[0] && D.naLane(muze[0], a.kde);
      // kdo ho jednou viděl, najde ho i na mapě
      a.vi = 1;
      return `<div class="aft">${autoIm(a.t, true)}</div><h3>${A.cs}, ${a.dil ? 'kostra' : 'vrak'}</h3><p>${A.t}</p>${fakta(a.t, a.st, a.up, prinese(a.t, a.up))}${zdrojeHtml(L)}${staciV(L) || maDomov(G.c) ? '' : `<p>Najdeš ho na mapě: klikni na ${misto(S.city)!.cs} a uvidíš, co vzít.</p>`}
      <div class="bts"><button class="bt" data-vrak ${staciV(L) ? '' : 'disabled'} ${T(a.dil ? 'Dodělat' : 'Opravit vrak', staciV(L) ? (a.dil ? 'Z nových dílů bude jako nový.' : 'Lepší mechanik ho spraví líp.') : 'Chybí díly. Které, je vidět nahoře.', [['bude mít', D.stavPoVraku(a) + ' %'], trvaR(D.VRAK_MIN)])}>${ic(a.dil ? 'hammer' : 'wrench')}${a.dil ? 'Dodělat' : 'Opravit'}</button>${hlidatBt(a, staciV(L))}${
        A.kudy !== 'silnice'
          ? ''
          : `<button class="bt" data-vlek ${tahne || (um('rizVlek') && muze.length) ? '' : 'disabled'} ${T(
              tahne ? 'Odvázat' : 'Vzít na lano',
              tahne
                ? `Teď visí za autem ${O.autoJm(tahne)}. Odvázaný zůstane stát tady.`
                : muze[0]
                  ? `Pojede za autem ${O.autoJm(muze[0])}, až odjedeš. Ve městě, kde bydlíš, ho spravíš za míň dílů.${misto1 ? ` Odváže se kvůli tomu ${O.autoJm(misto1)}, zůstane stát tady.` : ''}`
                  : 'Vrak odtáhneš do jiného města.',
              tahne || !muze[0] ? [] : VLEKEM,
              tahne
                ? undefined
                : !um('rizVlek')
                  ? `Naučíš se to u ${DOV.riz.cs} 25: schopnost Na laně.`
                  : muze.length
                    ? undefined
                    : 'Nemáš tu auto, které by jelo a utáhlo ho.'
            )}>${ic('rope')}${tahne ? 'Odvázat' : 'Na lano'}</button>`
      }</div>`;
    }
    const vlek = D.naLane(a, a.kde),
      lze = D.cenaOprav(a),
      n = lze || D.cenaOpravy(a),
      // svěřené součástky do opravy nepůjdou, tak se s nimi ani nepočítá
      m = O.bezSverenych('soucastky'),
      vse = D.vylVse(a),
      mist = Math.min(D.MIST_VYL, vse.length),
      sl = vyl ? [] : a.up.map(u => `<span class="m" ${T(vylT(VYL[u], a.t).cs, vylT(VYL[u], a.t).t)}>${ic(VYL[u].ic)}</span>`),
      nove = vyl && zk && !a.up.includes(zk) ? [...a.up, zk] : undefined;
    // kolik úprav se vejde, je vidět rovnou: plná a prázdná místa vedle sebe
    if (!vyl && vse.length)
      sl.push(
        ...Array.from(
          { length: Math.max(0, mist - a.up.length) },
          () => `<button class="pr" data-vyl ${T('Volné místo', 'Sem se dá něco přidělat.')}>${ic('plus')}</button>`
        ),
        `<button class="bt" data-vyl>${ic('wrench')}Úpravy</button>`
      );
    return `<div class="aft">${mojeIm(a, G.view.pm)}</div><h3 class="jma">${
      jmeno
        ? `<input maxlength="16" value="${O.autoJm(a).replace(/"/g, '')}">`
        : `${O.autoJm(a)}<button data-jm ${T('Pojmenovat', 'Jméno uvidíš na mapě, na trhu i u tras.')}>${ic('note')}</button>`
    }</h3><p>${a.jm ? A.cs + '. ' : ''}${A.t}${a.bp ? ' Bez papírů.' : ''}</p>${fakta(
      a.t,
      a.st,
      a.up,
      [
        ['bag', 'náklad', a.nak.length ? O.beden(O.naplneno(a.nak)) : 'prázdné', 'Naložíš tady, doma v batohu, nebo na tržišti.'],
        ...(A.pali?.[0] === 'kanystr'
          ? [
              ['fuel', 'nádrž', Math.round((a.nad || 0) * 100) + ' %', 'Kolik zbylo z posledního kanystru. Dolívá se sama, když vyjedeš.'] as [
                string,
                string,
                string,
                string
              ]
            ]
          : []),
        ...(vlek
          ? [
              [
                'rope',
                'na laně',
                O.autoJm(vlek),
                'S vrakem na laně spálí o 30 % víc a jede o čtvrtinu pomaleji. Odvážeš ho, když si ten vrak tady vybereš.'
              ] as [string, string, string, string]
            ]
          : [])
      ],
      nove,
      vlek
    )}
    <div class="slt">${sl.join('')}</div>${
      a.nak.length
        ? `<div class="dl">${a.nak
            .slice(0, a.nak.length > 12 ? 11 : 12)
            .map(s => `<span ${T(it(s.i).cs, 'Naloženo.')}>${im(s.i)}${s.n}</span>`)
            .join('')}${
            a.nak.length > 12
              ? `<button class="vic" data-nak ${T(
                  'Celý náklad',
                  a.nak
                    .slice(11)
                    .map(s => `${it(s.i).cs} ${s.n}×`)
                    .join(', ')
                )}>+${mn(a.nak.length - 11, 'další', 'další', 'dalších')}</button>`
              : ''
          }</div>`
        : ''
    }
    <div class="bts"><button class="bt" data-nak ${T('Náklad', 'Co má jet s tebou a co zůstane tady.')}>${ic('crate')}Nakládat</button><button class="bt" data-vyklad ${a.nak.length && maDomov(G.c) ? '' : 'disabled'} ${T('Vše do skladu', maDomov(G.c) ? 'Celý náklad, i palivo a jídlo.' : 'Tady sklad nemáš. Vyložíš doma, nebo to prodej na trhu.')}>${ic('sklad')}Vše do skladu</button><button class="bt" data-opr ${!lze || !m ? 'disabled' : ''} ${T('Oprava', a.st > 97 ? 'Jede jako nové.' : lze ? 'Čím lepší mechanik, tím líp se povede.' : 'Líp to zatím neumíš. Chce to lepší mechaniku.', [...(lze ? [['součástek', `${Math.min(m, n)}/${n}`] as [string, string]] : []), ...(!lze || !m ? [] : [['bude mít', Math.round(D.poOprave(a, m)) + ' %'] as [string, string], trvaR(D.dobaOpravy(a, m))])])}>${ic('wrench')}Opravit</button>${sam || stavba ? '' : `<button class="bt" data-pro ${a.nak.length ? 'disabled' : ''} ${T('Prodat', a.nak.length ? 'Nejdřív vylož náklad.' : (a.bp ? 'Nemá papíry, vykoupí ho jen na šrot. ' : '') + vyplatou())}>${ic('coin')}${O.smena() ? 'Na účet tady' : 'Prodat'} ${castka(D.vykupAuta(a)).replace(' ', '\u00a0')}</button>`}</div>`;
  };
  /** Úpravy auta: stejně jako u vlaku velký obrázek a pod ním všechno i s tím, z čeho to je a co chybí. */
  const upravy = (a: O.Auto) => {
    const L = D.vylVse(a).map(v => vylT(v, a.t)),
      plno = a.up.length >= D.MIST_VYL,
      z = L.find(v => v.id === zk) || L[0],
      ma = a.up.includes(z.id);
    return `<div class="upr pp"><div class="uph"><button class="tb" data-vyl>◀ ${sam ? 'Zpátky' : 'Auta'}</button>${O.autoJm(a)}<span>${
      plno ? 'víc se nevejde' : `přidělané <b>${a.up.length}</b> ${L.length < 2 ? 'z' : 'ze'} ${Math.min(D.MIST_VYL, L.length)}`
    }</span></div>
    <div class="nah">${mojeIm(!ma ? { ...a, up: [...a.up, z.id] } : a, G.view.pm)}<em>${ic(z.ic)}${z.cs}</em>${!ma ? '<u>takhle bude vypadat</u>' : ''}</div>
    <div class="uk">${L.map(v => {
      const je = a.up.includes(v.id),
        jde = !plno && staciV(v.c);
      return `<div class="stk ${je ? 'ma' : ''} ${v.id === z.id ? 'on' : ''}" data-zk="${v.id}"><h4>${ic(v.ic)}${v.cs}</h4><p>${v.id === 'pluh' ? pluhem(a) : v.t}</p>${
        je
          ? `<span class="hot">${ic('check')}Namontováno</span>`
          : `${veciHtml(v.c)}<button class="bt ${jde ? 'g' : ''}" data-up="${v.id}" ${jde ? '' : 'disabled'} ${T(
              'Přidělat',
              plno ? 'Víc než tři úpravy se nevejdou.' : jde ? '' : 'Co chybí, je na kartě červeně.',
              plno ? [] : [trvaR(D.VYL_MIN)]
            )}>${ic('plus')}Přidělat</button>`
      }</div>`;
    }).join('')}</div></div>`;
  };
  const kresli = () => {
    // seznamy se překreslením nesmějí hnout
    const sc = [...e.querySelectorAll('.lst,.bok,.uk')].map(x => [x.className.split(' ')[0], x.scrollTop] as const);
    kresliVse();
    for (const [k, t] of sc) {
      const x = e.querySelector('.' + k);
      if (x) x.scrollTop = t;
    }
  };
  /** Co dělá auto na trase: totéž, co říkají Moje trasy. */
  const naTrase = (a: O.Auto) => {
    const t = TR.trasy().find(t => t.auto === a.id);
    if (!t) return 'Jezdí na trase.';
    const [z, d] = t.smer > 0 ? [t.a, t.b] : [t.b, t.a];
    return `${misto(z)!.cs} → ${misto(d)!.cs}: ${TR.odstavka(t) || TR.coDela(t)}.`;
  };
  const kresliVse = () => {
    G.vozySem();
    const M = O.autaTu().filter(sem),
      R = rozdelane(),
      V = D.vrakyTu().filter(a => sem(a) && !a.dil),
      N = D.nabidkaAut().filter(sem),
      jinde = ((S.auta || []) as O.Auto[]).filter(a => !a.vrak && sem(a) && (a.kde !== S.city || a.trasa)),
      B = dilaTu().filter(sem),
      B1 = D.stavitelna().filter(d => sem({ t: d.id })),
      // co je rozdělané, má svoji kartu nahoře; plán pod ní začíná nový kus
      rozd = R.length
        ? `<h4>Rozestavěné</h4><div class="mr">${R.map(a => karta(a.id, a.t, a.st, a.up, true, staciV(D.cenaVraku(a)) ? 'máš na to' : 'kostra')).join('')}</div>`
        : '',
      dalsi = (t: string, jinak: string) => (R.some(a => a.t === t) ? 'začít další' : jinak);
    const co = najdi(),
      // úpravy patří jen k vlastnímu autu, které jede
      upr = vyl && co?.d === 'moje' && D.vylVse(co.a).length ? upravy(co.a) : '';
    if (!upr) vyl = false;
    e.classList.toggle('upra', !!upr);
    if (sam) {
      const c = najdi();
      if (!c || c.d === 'prodej' || c.d === 'stavba' || c.d === 'postav') return void (ui.zpet ? ui.zpet() : ui.close());
      e.classList.add('sam');
      e.innerHTML = `<div class="plate"><b>${c.d === 'vrak' ? (c.a.dil ? 'KOSTRA' : 'VRAK') : MOJE[c.a.t] || 'MOJE AUTO'}</b></div><div class="tl">${upr || `<div class="vel">${c.d === 'vrak' ? autoIm(c.a.t, true) : mojeIm(c.a, G.view.pm)}</div>`}<div class="bok dk">${bok()}</div></div>`;
      return;
    }
    if (upr) {
      e.innerHTML = `<div class="plate"><b>${stavba ? 'POSTAVIT' : 'AUTOPLAC ' + misto(S.city)!.cs.toUpperCase()}</b></div><div class="tl">${upr}<div class="bok dk">${bok()}</div></div>`;
      return;
    }
    // stavět jde kdekoliv, nakupovat jen na autoplacu
    if (stavba) {
      e.innerHTML = `<div class="plate"><b>POSTAVIT</b><span>z tvého materiálu</span></div>
    <div class="tl"><div class="lst pp">${rozd}${rozd ? '<h4>Postavit</h4>' : ''}<div class="mr">${B1.map(d =>
      karta('stav:' + d.id, d.id, D.stavPoStavbe(), [], false, staciV(D.cenaStavby(d)) ? 'máš na to' : '')
    ).join('')}${B.map(d => karta('st:' + d.t, d.t, D.stavPoVraku(d), [], true, dalsi(d.t, staciV(d.kos) ? 'máš na to' : 'kostra'))).join(
      ''
    )}</div>${M.length ? `<h4>Už máš</h4><div class="mr">${M.map(a => karta(a.id, a.t, a.st, a.up, false, '', false, O.autoJm(a), mojeIm(a, G.view.pm))).join('')}</div>` : ''}</div>
    <div class="bok dk">${bok()}</div></div>`;
      return;
    }
    if (!vyb || !najdi()) vyb = M[0]?.id || R[0]?.id || V[0]?.id || N[0]?.id || null;
    e.innerHTML = `<div class="plate"><b>AUTOPLAC ${misto(S.city)!.cs.toUpperCase()}</b><span ${O.smena() ? T('Věc za věc', 'Dokud město nesvítí, rubly tu neberou. Co prodáš, za to si něco vybereš.') : ''}>${O.penizeTu()}</span></div>
    <div class="tl"><div class="lst pp">${M.length ? `<h4>Moje</h4><div class="mr">${M.map(a => karta(a.id, a.t, a.st, a.up, false, a.nak.length ? 'naloženo' : '', false, O.autoJm(a), mojeIm(a, G.view.pm))).join('')}</div>` : ''}
    ${rozd}${V.length ? `<h4>Vraky<i>spravíš, je tvoje</i></h4><div class="mr">${V.map(a => karta(a.id, a.t, a.st, a.up, true, O.autaTu().some(x => x.id === a.vlek) ? 'na laně' : 'vrak', true)).join('')}</div>` : ''}
    ${
      B.length + B1.length
        ? `<h4>Postavit<i>z tvého materiálu</i></h4><div class="mr">${B1.map(d => karta('stav:' + d.id, d.id, D.stavPoStavbe(), [], false, staciV(D.cenaStavby(d)) ? 'máš na to' : '')).join('')}${B.map(d => karta('st:' + d.t, d.t, D.stavPoVraku(d), [], true, dalsi(d.t, staciV(d.kos) ? 'kostra' : ''), false, d.cs)).join('')}</div>`
        : ''
    }
    <h4>Na prodej<i>za ${dni(D.dalsiAuta())} jiné</i></h4>${N.length ? `<div class="mr">${N.map(n => karta(n.id, n.t, n.st, n.up, false, cz(n.cena) + ' ₽')).join('')}</div>` : '<p style="color:var(--t2)">Dneska nikdo neprodává.</p>'}
    ${
      jinde.length
        ? `<h4>Jinde</h4><div class="jin">${jinde
            .map(
              a =>
                `<span ${T(O.autoJm(a), a.trasa ? naTrase(a) : 'Čeká, až si pro něj přijdeš.', [
                  ['stav', Math.round(a.st) + ' %'],
                  ...(a.trasa ? [] : [['náklad', a.nak.length ? O.beden(O.naplneno(a.nak)) : 'prázdné'] as [string, string]])
                ])}>${ic(AUT[a.t].ic)}${misto(a.kde)?.cs || '?'}${a.trasa ? ', trasa' : ''}</span>`
            )
            .join('')}</div>`
        : ''
    }</div>
    <div class="bok dk">${bok()}</div></div>`;
  };
  kresli();
  const hotovo = (r: string, ok: string, i: string, zv: any = 'build') => {
    if (r !== 'ok') return ui.toast(r, i, -1);
    audio.sfx(zv);
    ui.toast(ok, i, 1);
    ui.hud();
    G.save();
    kresli();
  };
  e.addEventListener('click', ev => {
    const b = (ev.target as HTMLElement).closest('button') as HTMLElement;
    if (!b) {
      const k = (ev.target as HTMLElement).closest<HTMLElement>('[data-zk]')?.dataset.zk;
      if (!k || k === zk) return;
      zk = k;
      audio.sfx('click', { vol: 0.5 });
      return kresli();
    }
    const q = b.dataset,
      c = najdi();
    if (q.id) {
      vyb = q.id;
      vyl = jmeno = false;
      audio.sfx('click', { vol: 0.5 });
      return kresli();
    }
    if (!c) return;
    if (q.koup !== undefined && c.d === 'prodej') {
      const r = sDluhem(ui, () => D.kupAuto(c.n));
      if (r === 'vada') {
        audio.sfx('steam');
        ui.toast('Za rohem to začalo klepat', 'x', -1);
      } else if (r !== 'ok') return ui.toast(r, 'coin', -1);
      audio.sfx('trade');
      vyb = S.auta![S.auta!.length - 1].id;
      const kup = S.auta![S.auta!.length - 1].t;
      if (maMotor(kup)) audio.sfx('klakson', { vol: 0.6 });
      else hrajVuz('jed', kup, true, 0.8);
      ui.hud();
      G.save();
      return kresli();
    }
    if (c.d === 'postav') {
      if (q.stav === undefined) return;
      const r = D.postavVozidlo(G, c.t);
      if (r === 'ok') vyb = S.auta![S.auta!.length - 1].id;
      return hotovo(r, `${AUT[c.t].cs}: hotovo`, AUT[c.t].ic, 'svar');
    }
    if (q.zaloz !== undefined && c.d === 'stavba') {
      const r = zalozDilo(G, c.s);
      if (r === 'ok') vyb = S.auta![S.auta!.length - 1].id;
      return hotovo(r, `${c.s.cs}: kostra stojí venku`, 'hammer');
    }
    if (c.d === 'prodej' || c.d === 'stavba') return;
    if (q.vrak !== undefined) {
      const ok = c.a.dil ? `${O.autoJm(c.a)}: hotovo` : `${O.autoJm(c.a)} zase jede`;
      return hotovo(D.opravVrak(G, c.a), ok, AUT[c.a.t].ic, 'motor');
    }
    if (q.hlidat !== undefined) {
      hlidej(c.a);
      audio.sfx('click');
      G.save();
      return kresli();
    }
    if (q.vlek !== undefined) {
      if (O.autaTu().some(x => x.id === c.a.vlek)) delete c.a.vlek;
      else {
        const t = D.utahnou()[0];
        if (!t) return;
        // jedno auto utáhne jeden vrak
        for (const x of S.auta as O.Auto[]) if (x.vlek === t.id) delete x.vlek;
        c.a.vlek = t.id;
      }
      audio.sfx('clank');
      return kresli();
    }
    if (q.jm !== undefined) {
      jmeno = true;
      kresli();
      const i = e.querySelector('.jma input') as HTMLInputElement;
      i.focus();
      i.select();
      const uloz = () => {
        if (!jmeno) return;
        jmeno = false;
        const v = i.value.replace(/[<>&"]/g, '').trim();
        // kdo nic nezměnil, tomu se nic nepřejmenuje
        if (i.value !== i.defaultValue) {
          if (v && v !== AUT[c.a.t].cs) c.a.jm = v;
          else delete c.a.jm;
          G.save();
        }
        poKliku(() => e.isConnected && kresli());
      };
      i.addEventListener('blur', uloz);
      i.addEventListener('keydown', ev => klavPole(ev, i, uloz));
      return;
    }
    if (q.nak !== undefined) {
      ui.naklad(c.a.id);
      return ui.zpatky(sam || stavba ? 'Zpátky' : 'Autoplac', () => garaz(ui, sam ? c.a.id : kdo, c.a.id));
    }
    if (q.vyklad !== undefined) {
      for (const s of [...c.a.nak]) O.presunVec(c.a.id, 'sklad', s, s.n);
      return hotovo('ok', 'Vyloženo do skladu', 'crate', 'loot');
    }
    if (q.opr !== undefined) return hotovo(D.opravAuto(G, c.a), 'Opraveno', 'wrench', 'svar');
    if (q.vyl !== undefined) {
      vyl = !vyl;
      // na obrázku je nejdřív to, na co hráč má
      if (vyl && c.d === 'moje') zk = (D.vylPro(c.a).find(v => staciV(v.c)) || D.vylPro(c.a)[0] || D.vylVse(c.a)[0])?.id || '';
      audio.sfx('click', { vol: 0.5 });
      return kresli();
    }
    if (q.up) {
      const v = VYL[q.up] as VylD;
      zk = q.up;
      return hotovo(D.vylepsiAuto(G, c.a, v), vylT(v, c.a.t).cs, v.ic);
    }
    if (q.pro !== undefined) {
      // prodává se jen na autoplacu, ne nad plány na dvoře
      if (sam || stavba) return;
      if (!q.jo) {
        q.jo = '1';
        b.innerHTML = opravdu();
        return;
      }
      if (D.prodejAuto(c.a)) hotovo('ok', O.smena() ? 'Prodáno. Máš to na účtu tady' : 'Prodáno', 'coin', 'trade');
    }
  });
}
