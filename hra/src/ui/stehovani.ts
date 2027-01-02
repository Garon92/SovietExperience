// Stěhování domova: vlak nebo kolona nakreslená tak, jak pojede, a v každém voze je vidět, co veze. Nic víc se nevybírá.
import type { Ui } from './ui';
import { S, it, sviti, clamp, dayN } from '../core/state';
import { mn } from '../core/rod';
import { misto, jeMale } from '../data/mista';
import { MESTO } from '../data/cities';
import { LOZ_CS } from '../data/vyroba';
import type { City } from '../core/state';
import { domov, maDomov } from '../game/svet';
import {
  Co,
  Kus,
  Okolo,
  StehPlan,
  NAKLADAK,
  VUZ,
  kamJde,
  novyByt,
  okoloDomu,
  planSteh,
  prijezdSteh,
  tadyNe,
  vzdycky,
  zrychli
} from '../game/stehovani';
import { bydletTady, stehujSe } from '../game/stehfilm';
import { poKolejich } from '../game/koleje';
import { kmM } from '../game/doprava';
import { audio } from '../audio/audio';
import { ic, im } from './kit';
import { stitky } from './omeste';
import { tipTady } from './obyvatele';
import { coChybi } from './zdroje';
import { autoJm, cz } from '../game/obchod';
import { T } from './rozhovor';

export const STEHCSS = `
.stehu{width:min(980px,calc(100vw - 36px));display:grid;grid-template-columns:minmax(0,1fr);gap:10px}.stehu .plate{margin:0}.stehu .kam{display:flex;gap:6px;flex-wrap:wrap}.stehu .kam button{display:flex;gap:7px;align-items:center;min-height:34px;padding:3px 13px 3px 10px;border-radius:17px;background:var(--p3);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1);font:400 15px 'Russo One'}.stehu .kam button svg{font-size:16px;color:var(--t3)}.stehu .kam button.on{background:var(--onb);box-shadow:var(--ons);color:var(--t0)}.stehu .kam button.on svg{color:var(--zar2)}.stehu .kam button:hover{filter:brightness(1.18)}
.stehu .vlk{position:relative;border-radius:4px;padding:16px 14px 0;height:178px;overflow:hidden;background:linear-gradient(#0c0f14 0,#171a1f 58%,#24221d 58%,#14120e);box-shadow:inset 0 0 0 1px var(--l1),inset 0 0 50px #000}.stehu .vlk svg.v{position:absolute;inset:0;width:100%;height:100%}.stehu .vlk .vic{position:absolute;right:12px;top:11px;display:flex;align-items:center;gap:8px;font:400 17px 'Russo One';color:var(--t0)}.stehu .vlk .vic button{width:34px;height:34px;border-radius:4px;background:var(--p3);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t0);font:400 20px 'Russo One'}.stehu .vlk .vic button:hover:not(:disabled){background:var(--onb);box-shadow:var(--ons)}.stehu .vlk .vic button:disabled{opacity:.35}.stehu .vlk .kp{position:absolute;left:14px;top:13px;font:15px 'PT Mono';color:var(--t2)}.stehu .vlk .kp b{font:400 20px 'Russo One';color:var(--t0)}.stehu .vlk .kp.m b{color:var(--zle)}
.stehu .dl{display:grid;grid-template-columns:minmax(0,1fr) 290px;gap:10px}.stehu .rd{display:grid;gap:5px}.stehu .rd button{display:grid;grid-template-columns:14px 34px 1fr auto 46px;gap:0 10px;align-items:center;text-align:left;min-height:46px;padding:4px 12px;border-radius:4px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1)}.stehu .rd button:hover:not(:disabled){filter:brightness(1.14)}.stehu .rd i{width:12px;height:26px;border-radius:2px}.stehu .rd svg{font-size:23px;color:var(--t2)}.stehu .rd b{font:400 16px 'Russo One'}.stehu .rd small{font:15px 'PT Mono';color:var(--t2);text-align:right}.stehu .rd small.z{color:var(--zle)}.stehu .rd u{justify-self:end;width:38px;height:20px;border-radius:10px;background:#0006;box-shadow:inset 0 0 0 1px var(--l3);position:relative;text-decoration:none}.stehu .rd u:after{content:'';position:absolute;left:3px;top:3px;width:14px;height:14px;border-radius:50%;background:var(--t3);transition:left .14s}.stehu .rd button.on u{background:#5a3c10;box-shadow:inset 0 0 0 1px var(--zar)}.stehu .rd button.on u:after{left:21px;background:var(--zar2)}.stehu .rd button.tvrd u{visibility:hidden}.stehu .rd button:not(.on):not(.tvrd){opacity:.62}
.stehu .bk{border-radius:4px;padding:12px 14px;display:flex;flex-direction:column;gap:9px}.stehu .bk .r{display:flex;align-items:center;gap:9px;font:15px 'PT Mono';color:var(--t1)}.stehu .bk .r svg{font-size:20px;color:var(--t2);flex:none}.stehu .bk .r .im{width:34px;height:34px;margin:-5px 0 -5px -7px}.stehu .bk .r.z{color:var(--zle)}.stehu .bk .bt{margin-top:auto;min-height:52px;font-size:19px}.stehu .bk p{margin:0;font:16px/1.3 'PT Sans Narrow';color:var(--t2)}
    .stehu .prt{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font:400 16px 'Russo One';color:var(--t0)}.stehu .prt .omst{margin:0}.stehu .zmn{display:flex;flex-wrap:wrap;gap:6px}.stehu .zmn>span{display:inline-flex;align-items:center;gap:7px;min-height:32px;padding:3px 12px 3px 9px;border-radius:3px;background:var(--p2);box-shadow:inset 0 0 0 1px var(--l1);font:15px 'PT Mono';color:var(--t1);cursor:help}.stehu .zmn svg{font-size:17px;color:var(--t3);flex:none}.stehu .zmn em{font-style:normal;color:var(--t2)}.stehu .zmn i{font-style:normal;color:var(--t3)}.stehu .zmn b{font-weight:400;color:var(--t0)}.stehu .zmn b.l{color:var(--dobre)}.stehu .zmn b.h{color:var(--zle)}.stehu .dve{display:flex;gap:8px}.stehu .dve .bt{flex:1}
@media(max-width:820px){.stehu{max-height:88vh;overflow:auto}.stehu .dl{grid-template-columns:1fr}}@media(max-width:620px){.stehu .vlk .vic{top:auto;bottom:10px}}
`;
/** Barva nákladu: tlumená, ať svítí jen to, co jde zmáčknout. */
const BARVA: Record<Kus['id'], string> = {
  jmena: '#d8c79c',
  vybava: '#8b7650',
  lide: '#a98f63',
  stroje: '#667b7c',
  auta: '#5b6650',
  sklad: '#7d5a3a'
};
/** Vlak zboku: lokomotiva a vagony, ve kterých náklad opravdu ubývá odshora. */
function vlak(P: StehPlan): string {
  const N = Math.max(1, P.vlak ? P.vozu : P.vozu + (P.svoje ? 1 : 0)),
    W = 980,
    lok = P.vlak ? 118 : 0,
    w = Math.min(96, (W - 60 - lok) / N - 7),
    h = Math.min(56, w * 0.72 + 8),
    y0 = 138,
    kap = (i: number) => (P.vlak ? VUZ : !i && P.svoje ? P.svoje : NAKLADAK);
  // náklad se skládá do vozů za sebou, jak jde po řádcích
  const fronta = P.K.filter(k => k.jede > 0).map(k => ({ id: k.id, n: k.jede }));
  let o = '';
  for (let i = 0; i < N; i++) {
    const x = 26 + lok + i * (w + 7);
    let volno = kap(i),
      y = y0 - 9;
    const c0 = volno;
    o += `<rect x="${x.toFixed(1)}" y="${y0 - 9 - h}" width="${w.toFixed(1)}" height="${h}" rx="3" fill="#0d0d0b" stroke="#6a5c3f" stroke-width="1.6"/>`;
    while (volno > 0.01 && fronta.length) {
      const f = fronta[0],
        n = Math.min(volno, f.n),
        dy = (n / c0) * (h - 4);
      y -= dy;
      o += `<rect x="${(x + 2).toFixed(1)}" y="${(y - 2).toFixed(1)}" width="${(w - 4).toFixed(1)}" height="${dy.toFixed(1)}" fill="${BARVA[f.id]}"/>`;
      volno -= n;
      if ((f.n -= n) < 0.01) fronta.shift();
    }
    if (P.vlak) {
      // střecha a prkna vagonu, dvě nápravy
      o += `<path d="M${(x - 2).toFixed(1)} ${y0 - 9 - h}q${(w / 2 + 2).toFixed(1)} -11 ${(w + 4).toFixed(1)} 0z" fill="#3a352b" stroke="#6a5c3f" stroke-width="1.2"/>`;
      for (const q of [0.18, 0.82])
        o += `<circle cx="${(x + w * q).toFixed(1)}" cy="${y0 - 4}" r="6.5" fill="#1b1a17" stroke="#7a6a48" stroke-width="2"/>`;
    } else {
      // náklaďák: kabina vlevo před korbou
      o += `<path d="M${(x - 1).toFixed(1)} ${y0 - 9}v-26q0 -5 5 -5h${Math.min(16, w * 0.24).toFixed(1)}v31z" fill="#3d4a44" stroke="#7a6a48" stroke-width="1.4"/>`;
      for (const q of [0.12, 0.62, 0.86])
        o += `<circle cx="${(x + w * q).toFixed(1)}" cy="${y0 - 4}" r="6.5" fill="#151412" stroke="#7a6a48" stroke-width="2"/>`;
    }
  }
  if (P.vlak)
    o += `<g transform="translate(20 ${y0 - 72})"><path d="M8 58V34h52V14h40v44z" fill="#22261f" stroke="#7a6a48" stroke-width="2"/><path d="M8 34q-6 12 0 24M18 34V16h12v18M44 34v-9h9v9" fill="#22261f" stroke="#7a6a48" stroke-width="2"/><path d="M66 21h26v15H66z" fill="#ffc069"/><path d="M56 9h48v5H56z" fill="#3a352b"/><circle cx="5" cy="40" r="4.5" fill="#ffe2ad"/>${[20, 42, 64, 86].map(x => `<circle cx="${x}" cy="62" r="${x > 70 ? 7 : 9}" fill="#1b1a17" stroke="#8a7850" stroke-width="2.4"/>`).join('')}<path d="M20 65h44" stroke="#a08a5c" stroke-width="2.4"/></g><path d="M0 ${y0 + 4}h${W}" stroke="#6d6147" stroke-width="3"/><path d="M0 ${y0 + 10}h${W}" stroke="#3a3224" stroke-width="6" stroke-dasharray="9 13"/>`;
  else o += `<path d="M0 ${y0 + 4}h${W}" stroke="#3a3428" stroke-width="3"/>`;
  return `<svg class="v" viewBox="0 0 ${W} 178" preserveAspectRatio="xMinYMid meet">${o}</svg>`;
}
/** Místa, kam to dává smysl: kde se svítí, kam vedou koleje a kde je víc domů, ta první. */
const DOPORUCIT = 14;
const nabidka = () => {
  const d = domov();
  return kamJde()
    .map(id => ({
      id,
      s:
        (sviti(id) ? 3 : 0) +
        (poKolejich(d, id) ? 3 : 0) +
        (jeMale(id) ? 0 : 1 + (MESTO[misto(id)!.id]?.n || 4) / 8) -
        kmM(d, id) / 1500 +
        (S.moc.osady[id] ? 1 : 0) +
        // kde by se dvůr rozjel rychleji
        Math.min(3, zrychli(id) * 0.3)
    }))
    .sort((a, b) => b.s - a.s)
    .map(q => q.id);
};
/** Co se stěhováním změní kolem domova: dvůr, ložiska a domy, „teď → tam“. */
function zmeny(G: any, P: StehPlan, d: string): string {
  const tam = novyByt(G, P),
    ma = S.cities[d]?.base;
  if (!tam || !ma) return '';
  const a = okoloDomu(G, d, ma),
    b = okoloDomu(G, P.kam, tam),
    jm = (o: Okolo) => o.haldy.map(([k]) => LOZ_CS[k].toLowerCase()).join(', ') || 'nic',
    nove = b.haldy.filter(([k]) => !a.haldy.some(q => q[0] === k)).length,
    chybi = a.haldy.filter(([k]) => !b.haldy.some(q => q[0] === k)).length,
    // o pár polí nejde: rozdíl je vidět, až když je znát
    tr = (x: number, y: number, prah = 0) => (y > x * (1 + prah) ? 'l' : y < x * (1 - prah) ? 'h' : ''),
    bunka = (i: string, cs: string, x: string, y: string, k: string, tip: string) =>
      `<span ${tip}>${ic(i)}<em>${cs}</em>${x}<i>→</i><b class="${k}">${y}</b></span>`,
    M = [misto(d)!.cs, misto(P.kam)!.cs];
  return `<div class="zmn">${bunka(
    'hammer',
    'na stavění',
    cz(a.pole),
    cz(b.pole) + ' polí',
    tr(a.pole, b.pole, 0.03),
    T(
      'Místo na stavění',
      P.byt ? 'Kolem bytu, ve kterém stojíš. I s tím, co se dá uklidit.' : 'Kolem bytu, do kterého se nastěhuješ. I s tím, co se dá uklidit.',
      [
        [M[0], cz(a.pole) + ' polí'],
        [M[1], cz(b.pole) + ' polí', Math.sign(b.pole - a.pole)]
      ],
      'Každý převzatý vchod dvůr zvětší.'
    )
  )}${bunka(
    'pick',
    'kope se',
    jm(a),
    jm(b),
    nove > chybi ? 'l' : chybi > nove ? 'h' : '',
    T('Ložiska u domova', 'Kam dosáhne rypadlo hned první den.', [
      [M[0], a.haldy.map(([k, n]) => LOZ_CS[k].toLowerCase() + (n > 1 ? ` ${n}×` : '')).join(', ') || 'nic'],
      [M[1], b.haldy.map(([k, n]) => LOZ_CS[k].toLowerCase() + (n > 1 ? ` ${n}×` : '')).join(', ') || 'nic']
    ])
  )}${bunka(
    'home',
    'domů',
    String(a.domu),
    String(b.domu),
    tr(a.domu, b.domu),
    T('Domy k bydlení', 'Tolik domů se dá postupně převzít, opravit a zalidnit.', [
      [M[0], a.domu],
      [M[1], b.domu, Math.sign(b.domu - a.domu)]
    ])
  )}</div>`;
}
export function stehovaniOkno(ui: Ui, kam?: string, /** byt, ve kterém hráč stojí a kde chce bydlet */ byt?: City['base']) {
  const G = ui.G as any,
    d = domov();
  if (!d) return void ui.toast('Nejdřív musíš někde bydlet', 'home', -1);
  const L = nabidka();
  let cil = kam && kam !== d ? kam : S.city !== d ? S.city : L[0],
    bez: Co[] = [],
    vozu: number | undefined,
    vsechna = false;
  // vybrané místo je vidět vždycky, i když do doporučených nepatří
  if (cil && L.indexOf(cil) >= DOPORUCIT) L.splice(L.indexOf(cil), 1);
  if (cil && !L.includes(cil)) L.unshift(cil);
  const plan = () => planSteh(G, cil!, { vozu, bez, byt: cil === S.city ? byt : undefined });
  const e = ui.win('stehovani', '<div class="stehu"></div>', {}).firstElementChild as HTMLElement;
  /** Proč nejde bydlet tady hned a bez věcí; null = o tomhle místě teď řeč není. */
  const hnedNe = (): string | null => {
      if (cil !== S.city || S.city === d) return null;
      const ne = tadyNe(G);
      // prázdný byt, ve kterém hráč stojí, se rovnou zabydlí
      if (!ne || !byt || maDomov(G.c)) return ne;
      return G.can(G.flatCost()) ? '' : coChybi(i => G.count(i), G.flatCost());
    },
    hned = () => {
      const ne = hnedNe();
      return ne == null
        ? ''
        : `<button class="bt ${ne || !P0?.ne ? '' : 'g'}" data-hned ${ne ? 'disabled' : ''} ${tipTady(ne)}>${ic('home')}Bydlet tady hned, nic nevozit</button>`;
    };
  /** plán, který je zrovna vidět */ let P0: StehPlan | null = null;
  const kresli = () => {
    const P = (P0 = cil ? plan() : null),
      // jediné místo navíc se ukáže rovnou, tlačítko by zabralo stejně
      dal = vsechna || L.length <= DOPORUCIT + 1 ? 0 : L.length - DOPORUCIT,
      jm = (id: string) => misto(id)!.cs,
      v = vzdycky();
    e.innerHTML = `<div class="plate">${ic('home')}<b>STĚHOVÁNÍ DOMOVA</b><span>${jm(d)}${cil ? ' – ' + jm(cil) : ''}</span></div>${
      L.length
        ? `<div class="kam">${(dal ? L.slice(0, DOPORUCIT) : L).map(id => `<button class="${id === cil ? 'on' : ''}" data-kam="${id}" ${T(jm(id), poKolejich(d, id) ? 'Vede tam opravená trať, pojede se vlakem.' : 'Koleje tam nevedou, pojede kolona.', [['daleko', kmM(d, id) + ' km']])}>${ic(poKolejich(d, id) ? 'train' : 'truck')}${jm(id)}</button>`).join('')}${dal ? `<button data-dal ${T('Další místa', 'Všude tam už jsi byl' + (S.zena ? 'a' : '') + ' a dá se tam bydlet. Nahoře jsou ta, kam to dává největší smysl.')}>Další místa (${dal})</button>` : ''}</div>`
        : '<div class="pad dk">Domov jde přestěhovat tam, kde už jsi byl' + (S.zena ? 'a' : '') + ' a kde stojí nějaký dům.</div>'
    }${cil ? `<div class="prt"><b>${jm(cil)}</b>${stitky(cil)}</div>` : ''}${P ? zmeny(G, P, d) + telo(P, v) : ''}`;
  };
  const telo = (P: StehPlan, v: string) => {
    const den = Math.floor(prijezdSteh(P) / 1440) + 1,
      noci = den - dayN();
    const veze = P.K.reduce((a, k) => a + k.jede, 0),
      vuz: [string, string, string] = P.vlak ? ['vagon', 'vagony', 'vagonů'] : ['půjčený náklaďák', 'půjčené náklaďáky', 'půjčených náklaďáků'],
      radky = P.K.filter(k => k.je > 0)
        .map(k => {
          const vz = k.id === 'jmena',
            on = vz || !bez.includes(k.id as Co),
            cast = on && (k.id === 'lide' ? k.ks < k.je : k.jede < k.chce - 0.01),
            t = k.id === 'sklad' ? `${Math.round(k.jede)}${cast ? ' z ' + Math.round(k.chce) : ''} beden` : cast ? `${k.ks} z ${k.je}` : String(k.je);
          return `<button class="${on ? 'on' : ''} ${vz ? 'tvrd' : ''}" ${vz ? '' : `data-r="${k.id}"`} ${T(k.cs, k.tip, [['místa', Math.ceil(k.chce) + ' beden']])}><i style="background:${BARVA[k.id]}"></i>${ic(k.ic)}<b>${k.cs}</b><small class="${cast && !k.ks ? 'z' : ''}">${on ? (cast && !k.ks ? 'nevejde se' : t) : 'zůstane'}</small><u></u></button>`;
        })
        .join('');
    return `<div class="vlk">${vlak(P)}<div class="kp ${veze > P.kap + 0.5 ? 'm' : ''}"><b>${Math.round(veze)}</b> / ${Math.round(P.kap)} beden</div><div class="vic"><button data-v="-1" ${P.vozu <= (P.vlak || !P.svoje ? 1 : 0) ? 'disabled' : ''}>−</button>${mn(P.vozu, ...vuz)}<button data-v="1" ${P.vozu >= P.max ? 'disabled' : ''}>+</button></div></div>
    <div class="dl"><div class="rd">${radky}</div><div class="bk dk">
      <div class="r" ${T('Cesta', 'Na nové místo se přijíždí vždycky až za svítání. Za každou noc se tvoji lidé nají z toho, co se veze.', [['příjezd', den + '. den ráno']])}>${ic(P.vlak ? 'train' : 'truck')}${Math.round(P.km)} km, ${noci < 2 ? 'přes noc' : mn(noci, 'noc', 'noci', 'nocí')}</div>
      ${P.jedou.length || P.vlak ? `<div class="r" ${T(P.vlak ? 'Táhne' : 'Jede', P.vlak ? (P.auto ? 'Topí i z toho, co už má naložené.' : 'Půjčí ji železničáři, uhlí dáš ty.') : 'Tvoje vozy. Palivo berou i z toho, co už mají na korbě.')}>${ic(P.vlak ? 'train' : 'truck')}${P.vlak ? 'táhne' : 'jede'}: ${P.auto ? autoJm(P.auto) : P.jedou.map(a => autoJm(a)).join(', ') || 'půjčená lokomotiva'}</div>` : ''}
      ${!P.pal[1] ? `<div class="r" ${T('Bez paliva', P.voda >= P.km ? 'Celou cestu se vezete na přívozu, motory stojí.' : 'Nic z toho, co jede, motor nemá.')}>${ic('check')}bez paliva</div>` : `<div class="r ${P.pal[2] < P.pal[1] ? 'z' : ''}" ${T(it(P.pal[0]).cs, P.pal[0] === 'uhli' ? 'Když dojde uhlí, topí se dřevem, tři polena za jedno uhlí. Méně vagonů, méně uhlí.' : 'Místo benzínu poslouží i nafta. Méně vozů, méně paliva.')}>${im(P.pal[0])}${Math.min(P.pal[2], 9999)} / ${P.pal[1]}</div>`}
      ${P.stoji.length ? `<div class="r z" ${T('Nejede', 'Oprav ho, nebo pro něj přijeď později. Co má na korbě, na něm zůstane.')}>${ic('truck')}zůstane tu: ${P.stoji.join(', ')}</div>` : ''}
      ${P.veze.length ? `<div class="r" ${T('Veze se', 'Kolona jede po silnici na benzín. Psi a co potřebuje sníh se jen vezou a samy nic neuvezou.')}>${ic('truck')}na korbě: ${P.veze.join(', ')}</div>` : ''}
      <p>${P.zDaleka ? 'Vracet se nemusíš: doma naloží a přijedou za tebou. ' : ''}Domy zůstanou stát. ${misto(d)!.cs} bude osada a povede ji správce.${v ? ` S tebou ${P.zDaleka ? 'zůstane' : 'jede vždycky'} i ${v}.` : ''}</p>
      <button class="bt ${P.ne ? '' : 'g'}" data-jed ${P.ne ? 'disabled' : ''} ${T(
        P.zDaleka ? 'Poslat pro ně' : 'Vyrazit',
        P.ne ||
          (P.zDaleka
            ? 'Doma naloží, co je vybrané, a přijedou sem. Než dorazí, čekáš na ně tady. Zpátky se dá stěhovat stejně.'
            : 'Lidé naloží, co je vybrané, a ráno se probudíš v novém domově. Zpátky se dá stěhovat stejně.')
      )}>${P.ne || (P.zDaleka ? 'Poslat pro ně' : 'Vyrazit')}</button>${hned()}${
        S.city !== d && P.ne
          ? `<div class="dve"><button class="bt" data-cesta="${d}">${ic('home')}Cesta domů</button>${cil !== S.city ? `<button class="bt" data-cesta="${cil}">${ic('map')}Cesta tam</button>` : ''}</div>`
          : ''
      }</div></div>`;
  };
  kresli();
  audio.sfx('click', { vol: 0.4 });
  e.addEventListener('click', ev => {
    const t = (ev.target as Element).closest('button') as HTMLButtonElement | null;
    if (!t || t.disabled) return;
    const x = t.dataset;
    if (x.dal != null) vsechna = true;
    else if (x.kam) {
      cil = x.kam;
      vozu = undefined;
    } else if (x.r) {
      const id = x.r as Co;
      bez = bez.includes(id) ? bez.filter(q => q !== id) : [...bez, id];
      vozu = undefined;
    } else if (x.v) {
      const P = plan();
      vozu = clamp(P.vozu + +x.v, 0, P.max);
    } else if (x.hned != null) return hnedNe() === '' ? void bydletTady(G, byt?.flat) : kresli();
    else if (x.cesta) return void ui.map('zeme', x.cesta);
    else if (x.jed != null) {
      const P = plan();
      if (P.ne) return kresli();
      return void stehujSe(G, P);
    } else return;
    audio.sfx('click', { vol: 0.5 });
    kresli();
  });
}
