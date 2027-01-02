// Přehled dvora: kolik se čeho vyrobí a spotřebuje za minutu, co brzdí, proud a kouř, plánovač, norma a ostatní dvory.
import { kdeKraj } from '../game/krajove';
import { vazne, zatimNe } from '../game/odjinud';
import { koho, ZB } from '../data/zbozi';
import { odjinudOkno } from './odjinud';
import { MIN_DEN, dvurZije, tokDne } from '../game/dvory';
import { mn } from '../core/rod';
import type { Ui } from './ui';
import type { Stavba } from '../data/vyroba';
import { S, has, it, dayN } from '../core/state';
import { STAVBY, KOUR_NAJEZD } from '../data/vyroba';
import { ITEMS, ORDER } from '../data/items';
import { ic, im, obr, prazdno, prekresli } from './kit';
import { T } from './rozhovor';
import { audio } from '../audio/audio';
import { thumbs } from '../world/yardview';
import { spocitej, vyrobky, brzdy, hlad, type Brzda } from '../game/planovac';
import { kusuN, plneni, premie, prikraslit, sanceVykazu, novaNorma, PRAPOR, zaDen, prapor } from '../game/norma';
import { KYBL, poradiHal, setri, skl, vKrabici } from '../game/yard';
import { misto } from '../data/mista';
import { SIGNALU, SIGNALY } from '../game/rizeni';
import { htmlCidla, klikRizeni, slovyR, type Rozklik } from './rizeni';
import { stavStroje } from './stroj';
import { maVyz } from '../game/vyzkum';
import { dilyCile, hlidany, kdoBere, nechNa, nechatNa, nechatZ, pustHlidany, vyzkumTed } from '../game/hlidat';
import { autoJm } from '../game/obchod';
import { adresaHaly, halaOkno, stavHalyCs, vyzkumOkno } from './tovarna';
import type { Mach } from '../core/state';
export const PRECSS = `
.prh{width:min(1240px,calc(100vw - 50px));height:min(700px,calc(100vh - 84px));display:flex;flex-direction:column;gap:10px}.prh>.te,.prh>.pl2{flex:1;min-height:0;grid-template-rows:minmax(0,1fr)}.prh>.te>*,.prh>.pl2>*{min-height:0;max-height:100%;overflow:auto;scrollbar-width:thin}.prh .hl{display:flex;gap:6px;align-items:center;margin-right:50px}.prh .hl h2{margin-right:14px}.prh .hl .tb{min-height:34px}.prh .hl u{flex:1}
.prh .te{display:grid;grid-template-columns:minmax(0,1fr) 400px;gap:12px;align-items:start}.prh .tm{border-radius:4px;background:radial-gradient(circle at 30% 10%,var(--p4),var(--p2) 85%);box-shadow:inset 0 0 0 1px var(--l2);color:var(--t1);padding:12px 14px}
.prh .odkaz{background:none;color:var(--zar2);text-align:left;padding:0;font:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer}.prh .sez{overflow:auto;padding:0}.prh .ra{display:grid;grid-template-columns:40px minmax(0,1.4fr) .8fr .9fr .8fr 100px 72px 72px;align-items:center;gap:4px 14px;padding:3px 12px;border-bottom:1px solid #ffffff10;font:16px 'PT Sans Narrow';cursor:pointer;min-height:42px}.prh .ra:hover{background:#ffffff0c}.prh .ra.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.prh .ra.hd{position:sticky;top:0;z-index:2;background:var(--p3);cursor:default;min-height:32px;font:14px 'PT Mono';color:var(--t2)}.prh .ra .im{width:38px;height:38px}.prh .ra b{font:16px 'Russo One';font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.prh .ra b small{display:block;font:14px 'PT Sans Narrow';color:var(--t2);overflow:hidden;text-overflow:ellipsis}.prh .ra b small.no{color:var(--zle)}.prh .ptc{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:7px;vertical-align:1px;background:#6b6450}.prh .ptc.ok{background:var(--dobre)}.prh .ptc.po{background:#e9ab33}.prh .ptc.no{background:#e8502f}.prh .ra .cn{font:16px 'PT Mono';text-align:right;white-space:nowrap}.prh .ra .cn.dim{color:var(--t3)}.prh .ra .cn.no{color:var(--zle)}.prh .ra .cn.ok{color:var(--dobre)}.prh .ra svg.spk{width:104px;height:26px;display:block}
.prh .st{height:30px;min-width:66px;border-radius:3px;background:var(--p4);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1);font:14px 'PT Mono';cursor:pointer}.prh .st:hover{filter:brightness(1.25)}.prh .st.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}
.prh .pn{display:flex;flex-direction:column;gap:12px}.prh h4{font:15px 'Russo One';font-weight:400;color:var(--t2);margin:0 0 6px;display:flex;align-items:center;gap:7px}.prh h4 svg{font-size:19px}.prh h4 .im{width:32px;height:32px;margin:-6px 0;flex:none}.prh .ra svg.spk{width:104px;height:32px}.prh .dol span{display:inline-flex;align-items:center;gap:6px}.prh h4 em{margin-left:auto;font:15px 'PT Mono';font-style:normal;color:var(--t1)}
.prh .gr{position:relative}.prh .gr svg{display:block;width:100%;height:118px;overflow:visible}.prh .gr .lb{position:absolute;right:0;font:13px 'PT Sans Narrow';font-weight:700;color:var(--t1);display:flex;align-items:center;gap:5px;transform:translateY(-50%);background:#1d1b14d0;padding:0 3px;border-radius:2px;pointer-events:none}.prh .gr .lb i{width:10px;height:3px;border-radius:2px}.prh .gr .tt{position:absolute;top:-4px;transform:translate(-50%,-100%);background:var(--p1);color:var(--t1);padding:4px 8px;border-radius:3px;font:14px 'PT Mono';white-space:nowrap;pointer-events:none;display:none;z-index:4}
.prh .br{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:2px 9px;align-items:center;padding:5px 0;border-bottom:1px solid #ffffff10;font:15px 'PT Sans Narrow'}.prh .br:last-child{border:0}.prh .br:is([data-jdi],[data-mk],[data-ha]){cursor:pointer}.prh .br:is([data-jdi],[data-mk],[data-ha]):hover{background:#ffffff0d}.prh .br>i{width:44px;height:44px;background:center/contain no-repeat}.prh .br b{font:15px 'Russo One';font-weight:400;display:block}.prh .br small{color:var(--zle);font:15px 'PT Sans Narrow'}.prh .br small u{text-decoration:none;border-bottom:1px dotted currentColor}.prh .br small u:hover{color:var(--t1)}.prh .br em{font:15px 'PT Mono';font-style:normal}
.prh .pl2{display:grid;grid-template-columns:330px minmax(0,1fr);gap:12px;align-items:start}.prh .vyb{display:flex;flex-wrap:wrap;gap:5px;overflow:auto;align-content:flex-start}.prh .kol{display:flex;align-items:center;gap:8px;margin-bottom:8px;font:18px 'Russo One'}.prh .kol .im{width:52px;height:52px}.prh .kol .ib{width:36px;height:36px}.prh .kol em{font:20px 'PT Mono';font-style:normal;min-width:64px;text-align:center}.prh .kol small{margin-left:auto;font:15px 'PT Mono';color:var(--t2);display:flex;gap:12px;align-items:center}.prh .kol small span{display:inline-flex;gap:5px;align-items:center}
.prh .rp{display:grid;grid-template-columns:40px minmax(0,1.1fr) 92px 48px minmax(0,1.4fr) 116px;gap:4px 10px;align-items:center;padding:4px 0;border-bottom:1px solid #ffffff10;font:16px 'PT Sans Narrow'}.prh .rp .im{width:36px;height:36px}.prh .rp>i{width:46px;height:42px;background:center/contain no-repeat}.prh .rp b{font:16px 'Russo One';font-weight:400}.prh .rp em{font:15px 'PT Mono';font-style:normal;text-align:right}.prh .rp .no{color:var(--zle)}.prh .rp .ok{color:var(--dobre)}
.prh .nor{display:grid;align-content:start;padding:6px 20px}.prh .nk{display:grid;grid-template-columns:92px minmax(0,1fr);gap:18px;align-items:center;padding:18px 0;border-bottom:1px solid #ffffff10}.prh .nk:last-child{border:0}.prh .nk .im{width:92px;height:92px}.prh .nk b{font:20px 'Russo One';font-weight:400;display:flex;align-items:baseline;gap:12px;margin-bottom:9px}.prh .nk b em{margin-left:auto;font:18px 'PT Mono';font-style:normal}.prh .nk small{font:16px 'PT Sans Narrow';display:block;margin-top:7px}.prh .nk .ok{color:var(--dobre)}.prh .nk .no{color:var(--zle)}.prh .nk .bar,.prh .vbar{height:16px;border-radius:8px;background:var(--p1);box-shadow:inset 0 0 0 1px var(--l2);position:relative}.prh .bar i,.prh .vbar i{display:block;height:100%;border-radius:8px;background:linear-gradient(90deg,#8a2f22,#d1492f)}.prh .bar.ok i{background:linear-gradient(90deg,#6d8a35,#a9c357)}.prh .bar u{position:absolute;top:-4px;bottom:-4px;width:3px;margin-left:-1px;border-radius:2px;background:var(--p3)}.prh .pn .sm{margin:0;color:var(--t2)}.prh .dol{display:flex;gap:16px;align-items:center;margin-top:12px;font:16px 'PT Mono'}.prh .dol .bt{margin-left:auto}.prh .pra{display:inline-flex;gap:3px;font-size:24px;color:var(--zle)}.prh .pra svg.nic{color:var(--t2)}
.prh .dvo{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}.prh .dvr h4{margin-bottom:8px}.prh .dvr .vc{display:flex;flex-wrap:wrap;gap:4px 12px;font:15px 'PT Mono'}.prh .dvr .vc span{display:inline-flex;align-items:center;gap:2px}.prh .dvr .im{width:30px;height:30px}.prh .pz{padding:26px;text-align:center;font:16px 'PT Mono';color:var(--t2)}
.prh .sgl{display:grid;align-content:start;gap:10px}.prh .sgr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.prh .sg{display:flex;align-items:center;gap:11px;text-align:left;padding:8px 11px;min-height:54px;border-radius:4px;background:var(--p3);box-shadow:inset 0 0 0 1px var(--l2);color:var(--t1);cursor:pointer}.prh .sg:hover{filter:brightness(1.2)}.prh .sg.on{background:var(--onb);box-shadow:var(--ons)}.prh .sg span{flex:1;min-width:0}.prh .sg b{font:16px 'Russo One';font-weight:400;display:block}.prh .sg small{font:15px 'PT Sans Narrow';color:var(--t2);display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.prh .sg em{font:15px 'PT Mono';font-style:normal;color:var(--zar2)}.prh .sge{padding:12px 14px;border-radius:4px;background:#0000002e}.prh .sge .rcs{max-width:none}.prh .sge .rcs .it{width:46px;height:46px}.prh h4 em.no{color:var(--zle)}
.prh .pdl{display:grid;grid-template-columns:78px minmax(0,1fr) 92px;gap:10px;align-items:center;padding:3px 0;font:16px 'PT Sans Narrow'}.prh .pdl em{font:15px 'PT Mono';font-style:normal;text-align:right}.prh .pdl .bar{height:11px;border-radius:6px;background:var(--p1);box-shadow:inset 0 0 0 1px var(--l2)}

.prh .hld h4{align-items:center}.prh .hld h4 .ib{margin:-6px -6px -6px auto;width:34px;height:34px;min-width:0;min-height:0}.prh .dlk{display:flex;flex-wrap:wrap;gap:6px}.prh .dl{display:inline-flex;align-items:center;gap:5px;padding:3px 9px 3px 4px;border:1px solid transparent;border-radius:9px;background:#0b0b0870;color:var(--zle);font:15px 'PT Mono'}.prh .dl.ok{color:var(--ok)}.prh .dl.on{border-color:var(--t2)}.prh .dl .im{width:30px;height:30px;flex:none}.prh .hld .mono{margin:8px 0 0}.prh .hld .bt{margin-top:8px}
@media(max-width:560px){.prh .sgr{grid-template-columns:repeat(2,minmax(0,1fr))}.prh .cid{flex-wrap:wrap}}@media(max-width:1000px){.prh .hl{flex-wrap:wrap}.prh{display:block;height:auto;max-height:calc(var(--vh)*100 - 50px);overflow:auto}.prh>.te,.prh>.pl2{margin-top:10px;grid-template-rows:none}.prh>.te>*,.prh>.pl2>*{max-height:none;overflow:visible}.prh .te,.prh .pl2{grid-template-columns:minmax(0,1fr)}.prh .ra{grid-template-columns:34px minmax(0,1.4fr) .8fr .8fr .8fr 64px 64px;gap:4px 8px}.prh .ra svg.spk,.prh .ra .sph{display:none}}@media(max-width:560px){.prh .ra.hd{display:none}.prh .ra{grid-template-columns:34px repeat(6,minmax(0,1fr));gap:2px 6px;padding:6px 8px}.prh .ra>:nth-child(1){grid-row:1/3}.prh .ra>b{grid-column:2/6;grid-row:1}.prh .ra>.cn{grid-row:2;text-align:left}.prh .ra>:nth-child(3){grid-column:2/4}.prh .ra>:nth-child(4){grid-column:4/6}.prh .ra>:nth-child(5){grid-column:6/8}.prh .ra>.cn:before{display:block;font:12px 'PT Mono';color:var(--t3)}.prh .ra>:nth-child(3):before{content:'vyrobí'}.prh .ra>:nth-child(4):before{content:'spotřebuje'}.prh .ra>:nth-child(5):before{content:'v zásobách'}.prh .ra>.st{grid-row:1;min-width:0}.prh .ra>:nth-child(7){grid-column:6}.prh .ra>:nth-child(8){grid-column:7}}
`;
const cz = (n: number) => (n >= 100 ? Math.round(n) : Math.round(n * 10) / 10).toString().replace('.', ',');
/** Barvy čar: vyrobeno a spotřebováno. Ověřené i pro barvoslepé. */
const B = { m: '#4a9ad0', u: '#d9822b' };
const STROPY = [undefined, 10, 25, 50, 100, 200, 0] as (number | undefined)[];
/** Proč stroj stojí, když mu nechybí žádná věc. */
const PROC: Record<string, string> = {
  proud: 'nemá dost proudu',
  rozbity: 'rozbité',
  porucha: 'porucha',
  vyber: 'není vybráno co',
  konec: 'chybí druhý konec'
};
let tab = 'vyroba',
  okno = 300,
  vyb = '',
  /** ukázat i to, co jen leží ve skladu */ zas = false,
  cil2 = '',
  kolik = 10,
  /** který signál se zrovna nastavuje */ sig0 = 0;
/** Čára přes posledních patnáct minut. */
const cara = (L: number[], w: number, h: number, max: number) =>
  L.map((v, i) => `${i ? 'L' : 'M'}${((i / Math.max(1, L.length - 1)) * w).toFixed(1)} ${(h - (v / (max || 1)) * h).toFixed(1)}`).join('');
/** Vyhladí deset vteřin na klouzavou minutu, jinak by čára skákala. */
const hladka = (L: number[]) =>
  L.map((_, i) => {
    const a = Math.max(0, i - 5),
      s = L.slice(a, i + 1);
    return s.reduce((x, y) => x + y, 0) / s.length;
  });
export function prehledOkno(ui: Ui, t = '') {
  const G = ui.G,
    pic = thumbs(G.e),
    e = ui.win('prehled', '<div class="prh"></div>').firstElementChild as HTMLElement;
  if (t) tab = t;
  let sig = '',
    brz: Brzda[] = [];
  const roz: Rozklik = {},
    /** co už v okně jednou bylo, to v něm zůstane: řádek nesmí zmizet pod myší */ bylo = new Set<string>(),
    /** co přibylo přepínačem zásob: zmizí zase s ním */ byloZ = new Set<string>();
  const Y = () => G.yard,
    lide = () => G.yspeed();
  const TAB: [string, string, string][] = [
    ['vyroba', 'Výroba', 'graf'],
    ['plan', 'Plánovač', 'kalk'],
    ['norma', 'Norma', 'prapor'],
    ['rizeni', 'Řízení', 'cidlo'],
    ['dvory', 'Moje dvory', 'dvory']
  ];
  const rada = (co: 'm' | 'u', i: string) => hladka(Y().kyb.map(k => ((k[co][i] || 0) * 60 * vKrabici(i)) / Math.max(1, k.t)));
  /** Dvě čáry s popisky na konci a s křížem pod myší. */
  const graf = (id: string, A: number[], C: number[], na: string, nc: string, j = '') => {
    const w = 370,
      h = 100,
      max = Math.max(1, ...A, ...C) * 1.12,
      y = (v: number) => 6 + (h - (v / max) * h),
      a = A[A.length - 1] || 0,
      c = C[C.length - 1] || 0;
    let ya = y(a),
      yc = y(c);
    if (Math.abs(ya - yc) < 17) [ya, yc] = a >= c ? [Math.min(ya, yc) - 8, Math.min(ya, yc) + 9] : [Math.min(ya, yc) + 9, Math.min(ya, yc) - 8];
    return `<div class="gr" data-g="${id}" data-j="${j}"><svg viewBox="0 -6 ${w} 118" preserveAspectRatio="none">${[0, 0.5, 1].map(q => `<path d="M0 ${h * q}H${w}" stroke="#ffffff14" vector-effect="non-scaling-stroke"/>`).join('')}<path d="${cara(A, w, h, max)}" fill="none" stroke="${B.m}" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><path d="${cara(C, w, h, max)}" fill="none" stroke="${B.u}" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><path class="kr" d="" stroke="#efe6c4" stroke-opacity=".6" vector-effect="non-scaling-stroke"/></svg><span class="lb" style="top:${ya}px"><i style="background:${B.m}"></i>${na} ${cz(a)}${j}</span><span class="lb" style="top:${yc}px"><i style="background:${B.u}"></i>${nc} ${cz(c)}${j}</span><div class="tt"></div></div>`;
  };
  const data: Record<string, [number[], number[], string, string]> = {};
  /** Co stojí a proč; klik najede na ten stroj. */
  const brzdi = (BR: Brzda[]) => {
    const PL = BR.filter(b => b.proc === 'plno' && b.out && Y().plny(b.out)).map(b => b.out);
    return BR.length
      ? `<div class="tm"><h4>${ic('uzka')}Co brzdí</h4>${BR.map((b, i) => {
          const proc = (d: string) => {
              const c = d.startsWith('ceka:') ? d.slice(5) : '',
                v = d.startsWith('vedl:') ? d.slice(5) : '';
              return c
                ? setri(G.c, c).toLowerCase() || 'čeká na ' + it(c).cs.toLowerCase()
                : v
                  ? it(v).cs.toLowerCase() + ' nemá kam téct'
                  : d === 'plno'
                    ? b.out && Y().plny(b.out)
                      ? `sklad je plný, ${has(S.store, b.out)} z ${Y().vejde(b.out)}`
                      : 'nemá kam dávat'
                    : PROC[d] || 'stojí';
            },
            vic = b.duv.length > 1;
          return `<div class="br" data-jdi="${i}.0" ${T('Ukázat', 'Klik najede na ten, co stojí nejvíc.')}><i style="background-image:url(${pic[b.k]})"></i><span><b>${b.n > 1 ? b.n + '× ' : ''}${STAVBY[b.k as Stavba]!.cs}${b.out ? ' · ' + it(b.out).cs : ''}</b><small>${b.duv
            .map((d, j) => (vic ? `<u data-jdi="${i}.${j}">${d.n}× ${proc(d.proc)}</u>` : (d.n < b.n ? `${d.n}× ` : '') + proc(d.proc)))
            .join(', ')}</small></span><em ${T('Vytížení', 'Jak velkou část času stroje pracují.')}>${Math.round(b.use * 100)} %</em></div>`;
        }).join(
          ''
        )}${PL.some(i => !Y().svujStrop(i)) ? '<div class="mono sm" style="margin:8px 0 0">Postav další sklad, přidá 60 kusů od všeho. Nebo zásoby prodej.</div>' : PL.length ? '<div class="mono sm" style="margin:8px 0 0">Brzdí to strop, který máš nastavený ve skladu. Zvedni ho, nebo zásoby prodej.</div>' : ''}</div>`
      : '';
  };
  /** Dovezené a nasbírané věci i ty z jiných krajů: nic je tu nedělá, ale nechat si jich jde taky. */
  const naSklade = () => {
    for (const s of S.store) if (ITEMS[s.i] && !it(s).slot && !bylo.has(s.i)) byloZ.add(s.i);
    return byloZ;
  };
  const vyroba = () => {
    const y = Y(),
      Q = y.zaMin(okno),
      I = new Set<string>(
        [
          ...bylo,
          ...Object.keys(Q.m),
          ...Object.keys(Q.u),
          ...Object.keys(G.c.lim || {}),
          ...Object.keys(G.c.min || {}),
          ...(zas ? naSklade() : []),
          // co chybí vraku, na který se šetří, to je vidět i dřív, než to někdo začne vyrábět
          ...(hlidany() ? dilyCile(hlidany()!).map(d => d.i) : [])
        ].filter(i => ITEMS[i])
      ),
      // pořadí je pořád stejné, ať se věc hledá na jednom místě
      L = ORDER.filter(i => I.has(i) && (byloZ.has(i) || bylo.add(i))),
      // hned po načtení není z čeho počítat: pár vteřin by ukázalo nesmysl
      malo = Q.t < 20,
      /** Kdo věc dělá a jak se mu daří: jede, jede s přestávkami, stojí. */
      kdo = (i: string): ['ok' | 'po' | 'no' | '', string] => {
        const M = y.y.m.filter(m => y.rec(m)?.out === i || y.rec(m)?.b?.[0] === i);
        if (!M.length) return ['', Q.u[i] ? 'nevyrábíš' : ''];
        const hur = M.map(m => ({ m, r: y.rt.get(m)! })).sort((a, b) => a.r.use - b.r.use)[0],
          jede = M.filter(m => y.rt.get(m)!.us === 'jede' || y.rt.get(m)!.uv).length,
          t = stavStroje(ui, hur.m)[0].replace(/^Jede na \d+ %: /, '');
        if (hur.r.us === 'jede') return ['ok', 'jede'];
        return [
          jede ? 'po' : 'no',
          (M.length > 1 && jede ? `${jede} z ${M.length} jede, ` : jede ? 'jede s přestávkami, ' : '') + t.replace(/^./, z => z.toLowerCase())
        ];
      };
    if (!L.length) {
      const BR = (brz = brzdy(y).slice(0, 5));
      return BR.length
        ? `<div class="tm pz">Dvůr zatím nic nevyrobil. Tady vázne:</div>${brzdi(BR)}`
        : prazdno('factory', 'Dvůr zatím nic nevyrábí', 'Postav rypadlo na hromadu a za něj pec.');
    }
    if (!L.includes(vyb)) vyb = L[0];
    const m = rada('m', vyb),
      u = rada('u', vyb),
      kw = y.kyb.map(k => k.kw),
      kn = y.kyb.map(k => k.kn),
      kour = y.kour(),
      BR = (brz = brzdy(y).slice(0, 5)),
      chce = hlad(y, vyb, lide()) * vKrabici(vyb);
    data.v = [m, u, 'vyrobeno', 'spotřeba'];
    data.p = [kw, kn, 'vyrobeno', 'potřeba'];
    return `<div class="te"><div class="tm sez"><div class="ra hd"><span></span><span>věc</span><span class="cn" ${T('Vyrobí za minutu', 'Průměr za dobu, kterou vybereš nahoře. Minuta je skutečná, ne herní.')}>vyrobí</span><span class="cn" ${T('Spotřebuje za minutu', 'Co si vzaly stroje.')}>spotřebuje</span><span class="cn">v zásobách</span><span class="sph">15 minut</span><span ${T('Vejde se', 'Víc než tolik sklad nepustí dovnitř a pás za ním stojí. Každý další sklad přidá 60 kusů od všeho. Když jsi na cestách, správce uschová ještě 60 a zbytek levně prodá. Velké hromady jdou skoro za nic.', [], 'Klik na číslo: menší strop, ať sklad nebere všechno.')}>vejde se</span><span ${T('Nechat si', 'Tolik zůstane doma na stavění. Pod tuhle hranici si nevezmou stroje ani kulomety, jen vodní dělo při hašení a nájezdu. Na trhu to neprodáš a řidiči to neodvezou. Na cestu se z ní bere, jen když jinak nedojedeš. Když je toho míň, doplní se první.', [], 'Klik na číslo: změnit.')}>nechat si</span></div>${L.map(
      i => {
        const a = (Q.m[i] || 0) * vKrabici(i),
          b = (Q.u[i] || 0) * vKrabici(i),
          R = rada('m', i),
          mx = Math.max(0.1, ...R, ...rada('u', i)),
          l = G.c.lim?.[i],
          mi = (G.c.min?.[i] || 0) * vKrabici(i),
          [jak, proc] = kdo(i);
        return `<div class="ra ${vyb === i ? 'on' : ''}" data-v="${i}">${im(i)}<b><i class="ptc ${jak}"></i>${it(i).cs}<small class="${jak === 'ok' || !jak ? '' : 'no'}">${proc}</small></b><span class="cn ${a ? 'ok' : 'dim'}">${malo ? '…' : cz(a)}</span><span class="cn ${b > a * 1.05 && a ? 'no' : b ? '' : 'dim'}">${malo ? '…' : cz(b)}</span><span class="cn">${has(S.store, i)}</span><svg class="spk" viewBox="0 0 104 26" preserveAspectRatio="none"><path d="${cara(R, 104, 24, mx)}" fill="none" stroke="${B.m}" stroke-width="1.8"/><path d="${cara(rada('u', i), 104, 24, mx)}" fill="none" stroke="${B.u}" stroke-width="1.8"/></svg><button class="st ${l != null ? 'on' : ''}" data-l="${i}" ${T((l == null ? 'Vejde se ' : 'Tvůj strop ') + y.vejde(i), l == null ? 'Na cestách správce uschová ještě 60 a zbytek levně prodá.' : 'Víc se nevyrobí a správce nic neprodá.', [], 'Klik: změnit strop.')}>${y.vejde(i)}</button><button class="st ${mi ? 'on' : ''}" data-n="${i}" ${T(mi ? 'Doma zůstane ' + mi : 'Prodat jde všechno', mi ? 'Neprodáš to a řidiči to neodvezou.' : 'Nastav, kolik má doma zůstat.', [], 'Klik: víc. Pravé: míň.')}>${mi || '–'}</button></div>`;
      }
    ).join(
      ''
    )}</div><div class="pn">${vrak()}<div class="tm"><h4>${im(vyb)}${it(vyb).cs}<em>za minutu</em></h4>${graf('v', m, u, 'vyrobí', 'spotřebuje')}${chce > 0.5 ? `<div class="mono sm" style="margin:8px 0 0;color:var(--zle)">Stroje by jich spolykaly ještě o ${cz(chce)} víc.</div>` : ''}</div><div class="tm"><h4>${ic('bolt')}Proud<em>kW</em></h4>${graf('p', kw, kn, 'dává', 'chce')}</div>${brzdi(
      BR
    )}<div class="tm" ${T('Kouř', 'Pece, kotle a rafinerie jsou vidět na kilometry. Filtry kouř půlí, modul úspory taky ubere.')}><h4>${ic('komin')}Kouř<em>${Math.round(kour)}</em></h4><div class="mono sm" style="margin:0">${kour < KOUR_NAJEZD * 0.5 ? 'Nikdo si tě nevšimne.' : `Přitáhne ${kour >= KOUR_NAJEZD * 1.5 ? 'asi ' + Math.round(kour / KOUR_NAJEZD) + ' nájezdníky' : 'jednoho nájezdníka'} navíc.`}</div></div></div></div>`;
  };
  /** Co dvůr sám neudělá: krajová věc jen ve svém kraji, dovozové zboží s radou, odkud ho brát, ostatní se dá nasbírat. */
  const odj = (i: string) => {
    const z = it(i).jen ? undefined : vazne(i);
    return z
      ? `<button class="odkaz" data-odj="${z.id}" ${T('Odkud to brát', (zatimNe(z.i) ? 'Tady to zatím neumíš.' : 'Na dvoře to tady nevyrobíš.') + ' Ukáže, kde toho mají dost a jak to nechat vozit.')}>odkud brát ${koho(z)}?</button>`
      : `<span>${it(i).jen ? kdeKraj(i) : 'dovézt, nebo nasbírat'}</span>`;
  };
  /** Vrak, na který dvůr šetří: kolik dílů už je, kdo je bere a jak si je nechat. */
  const vrak = () => {
    const a = hlidany();
    if (!a) return '';
    const D = dilyCile(a),
      hot = D.every(d => d.ma >= d.n),
      V = vyzkumTed(),
      d = D.find(d => d.i === vyb && d.ma < d.n),
      bere = d ? kdoBere(Y(), d.i) : [],
      ted = d ? (G.c.min?.[d.i] || 0) * vKrabici(d.i) : 0,
      nech = d ? nechatNa(d.i, d.n) * vKrabici(d.i) : 0;
    return `<div class="tm hld"><h4>${ic('wrench')}${autoJm(a)}<button class="ib" data-pust ${T('Přestat hlídat', 'Co sis kvůli tomu nechával doma, to se vrátí, jak bylo.')}>${ic('x')}</button></h4><div class="dlk">${D.map(
      d =>
        `<button class="dl ${d.ma >= d.n ? 'ok' : ''} ${d.i === vyb ? 'on' : ''}" data-v="${d.i}" ${T(
          it(d.i).cs,
          d.ma >= d.n ? 'Tohle už máš.' : 'Klik ukáže, kdo to vyrábí a kdo ti to bere.',
          [
            ['máš', String(d.ma)],
            ['potřeba', String(d.n)]
          ]
        )}>${im(d.i)}${d.ma}/${d.n}</button>`
    ).join(
      ''
    )}</div>${hot ? `<div class="mono sm">Máš všechno. ${a.kde === S.city ? 'Čeká na tebe na autoplacu.' : `Odvez to: ${misto(a.kde)?.cs || ''}.`}</div>` : ''}${
      d
        ? `<div class="mono sm">${bere.length ? `Bere ti je: ${bere.map(([k, n]) => STAVBY[k as Stavba]!.cs.toLowerCase() + (n > 1 ? ` ${n}×` : '')).join(', ')}` : 'Na dvoře je nikdo nebere'}${V && bere.length ? `. Zkoumá se ${V.cs}, ${V.ma}/${V.n}` : ''}</div>${ted < nech ? `<button class="bt" data-rez="${d.i}" ${T('Nechat si', `Pod ${nech} kusů si je stroje nevezmou. Až bude opravený, vrátí se to, jak to bylo.`, [['teď', String(ted)]])}>${ic('zamek')}Nechat si ${nech}</button>` : `<div class="mono sm">Necháváš si jich ${ted}.</div>`}`
        : ''
    }</div>`;
  };
  const planovac = () => {
    const y = Y(),
      rad = (i: string) =>
        i.startsWith('v_')
          ? 0
          : i.startsWith('m_') || i === 'dil_rak' || i === 'druzice'
            ? 1
            : it(i).cat === 'material'
              ? 2
              : it(i).cat === 'jidlo'
                ? 4
                : 3,
      V = vyrobky(y).sort((a, b) => rad(a) - rad(b) || ORDER.indexOf(a) - ORDER.indexOf(b));
    if (!V.length) return prazdno('kalk', 'Tady se zatím nic vyrobit nedá', 'Postav na dvoře první stroj.');
    if (!V.includes(cil2)) cil2 = V.includes('v_cerv') ? 'v_cerv' : V[0];
    const P = spocitej(y, cil2, kolik / vKrabici(cil2), lide());
    return `<div class="pl2"><div class="tm vyb">${V.map(i => `<button class="it s ${i === cil2 ? 'sel' : ''}" data-c="${i}" ${T(it(i).cs)}>${im(i)}</button>`).join('')}</div><div class="tm"><div class="kol">${im(cil2)}${it(cil2).cs}<button class="ib" data-k="-">−</button><em>${kolik}</em><button class="ib" data-k="+">+</button>za minutu<small><span ${T(
      'Proud v průměru',
      P.lazen ? `Lázeň elektrolýzy se rozjede, jen když na ni zbude aspoň ${P.lazen} kW najednou.` : 'Kolik všechno dohromady vezme.',
      P.lazen
        ? [
            ['průměr', Math.round(P.kw) + ' kW'],
            ['k rozjetí lázně', P.lazen + ' kW', -1]
          ]
        : []
    )}>${ic('bolt')}${Math.round(P.kw)} kW${P.lazen && P.lazen > P.kw ? `, rozjezd ${P.lazen}` : ''}</span><span ${T('Kouř', 'O kolik víc budete vidět.')}>${ic('komin')}${Math.round(P.kour)}</span></small></div>${P.L.map(
      q => {
        // i zlomek stroje je jeden stroj
        const nn = Math.max(q.s > 0 ? 1 : 0, Math.ceil(q.s - 0.02));
        return `<div class="rp">${im(q.i)}<b>${it(q.i).cs}</b><em>${cz(q.n * vKrabici(q.i))}/min</em>${
          q.k
            ? `<i style="background-image:url(${pic[q.k]})"></i><span class="${q.zam || q.ceka ? 'no' : ''}">${STAVBY[q.k]!.cs}${q.zam ? ' (výzkum)' : ''}${q.ceka ? ', ' + q.ceka : q.k === 'pole' && y.env.zavlaha ? ', zalévá přehrada' : ''}</span><em class="${q.mam >= nn && !q.ceka ? 'ok' : 'no'}" ${T(
                'Strojů',
                q.ceka ? `Teď ${q.ceka} a nic jiného to tu neumí.` : q.mam >= nn ? 'Máš jich dost.' : `Chybí ${nn - q.mam}.`,
                [
                  ['potřeba', q.s > 0 && q.s < 0.05 ? 'míň než 0,1' : cz(q.s)],
                  ['stojí', String(q.mam)]
                ]
              )}>${q.mam} z ${nn}</em>`
            : `<span></span>${
                q.vedle
                  ? `<span ${T(STAVBY[q.vedle.k]!.cs, `Vzniká vedle: ${it(q.vedle.out).cs.toLowerCase()}. Obojí musí mít kam téct.`)}>${STAVBY[q.vedle.k]!.cs}, vedle: ${it(q.vedle.out).cs.toLowerCase()}</span>`
                  : odj(q.i)
              }<em>${has(S.store, q.i)} doma</em>`
        }</div>`;
      }
    ).join(
      ''
    )}${P.vedl.map(([i, n]) => `<div class="rp vedl" ${T(it(i).cs, 'Vzniká u toho navíc. Dej to dál do jiného stroje, do skladu hned vedle, nebo to spal v pochodni.')}>${im(i)}<b>${it(i).cs}</b><em>+${cz(n)}/min</em><span></span><span>musí mít kam téct</span><em>${skl(i)} doma</em></div>`).join('')}${P.sadba
      .map(
        ([i, n, k, s]) =>
          `<div class="rp vedl" ${T(it(i).cs, 'Sází se jednou, při založení. Pak už roste pořád dokola a při zrušení se vrátí.')}>${im(i)}<b>${it(i).cs}</b><em>${n}×</em><i style="background-image:url(${pic[k]})"></i><span>jednou, na založení: ${s}× ${STAVBY[k]!.cs.toLowerCase()}</span><em>${has(S.store, i)} doma</em></div>`
      )
      .join('')}</div></div>`;
  };
  const norma = () => {
    const y = Y().y,
      n = y.norma,
      s = y.serie || 0,
      P = `<span class="pra" ${T(
        'Rudý prapor',
        `Každá splněná norma v řadě přidá dvoru ${Math.round(PRAPOR.k * 100)} %, nejvýš ${Math.round(PRAPOR.k * PRAPOR.max * 100)} %. Nesplněná řadu přetrhne.`,
        [
          ['v řadě', String(s)],
          ['dvůr jede rychleji o', `${Math.round(PRAPOR.k * Math.min(PRAPOR.max, s) * 100)} %`, s ? 1 : 0]
        ]
      )}>${Array.from({ length: PRAPOR.max }, (_, i) => ic('prapor').replace('class="i"', `class="i ${i < s ? '' : 'nic'}"`)).join('')}</span>`;
    if (!n)
      return prazdno(
        'norma',
        'Dvůr zatím normu nemá',
        'Dostane ji, jakmile vyrábí aspoň tři různé věci. Za splněnou je prémie a rudý prapor.',
        `<div class="dol">${P}</div>`
      );
    const zb = n.do - dayN(),
      hot = plneni(G, n),
      ka = sanceVykazu(G, n),
      D = zaDen(G),
      // jak daleko má plán být teď, aby se stihl
      den = S.t / 1440 + 1,
      cas = Math.min(1, Math.max(0, (den - n.od) / (n.do - n.od))),
      zbyva = Math.max(0, n.do - den),
      // splněná se vyplatí celá, není proč nic přikrašlovat
      jde = zb <= 2 && hot >= 0.35 && hot < 1;
    return `<div class="te"><div class="tm nor">${n.c
      .map(c => {
        const k = kusuN(G, c),
          p = Math.min(1, k / c[1]),
          // odhad bere, že dvůr nezastaví
          v = Math.round(((k + ((D[c[0]] || 0) / 0.6) * zbyva) / c[1]) * 100);
        return `<div class="nk">${im(c[0])}<div><b>${it(c[0]).cs}<em>${Math.min(k, 99999)} z ${c[1]}</em></b><div class="bar ${p >= 1 ? 'ok' : ''}"><i style="width:${p * 100}%"></i>${p < 1 ? `<u style="left:${cas * 100}%" ${T('Dnes', 'Tady by měl plán být, aby se stihl.')}></u>` : ''}</div><small class="${p >= 1 || v >= 100 ? 'ok' : 'no'}">${p >= 1 ? 'splněno' : D[c[0]] ? `tímhle tempem bude ${Math.min(v, 999)} %` : 'dvůr to teď nevyrábí'}</small></div></div>`;
      })
      .join(
        ''
      )}</div><div class="pn"><div class="tm"><h4>${ic('uzka')}${zb <= 1 ? 'Poslední den' : `Ještě ${zb} ${zb < 5 ? 'dny' : 'dní'}`}</h4><div class="mono sm">Počítá se všechno, co dvůr vyrobí. Co se nevejde do skladu, odveze stát.</div></div><div class="tm"><h4>${ic('coin')}Prémie<em>${premie(G, n)} ₽</em></h4><div class="mono sm">Vyplatí se, jakmile jsou hotové všechny tři.</div></div><div class="tm"><h4>${ic('prapor')}Rudý prapor<em>${P}</em></h4><div class="mono sm">Každá norma v řadě zrychlí dvůr o ${Math.round(PRAPOR.k * 100)} %. Teď ${s ? '+' + Math.round((prapor(G) - 1) * 100) + ' %' : 'nic'}.</div></div><div class="tm"><h4>${ic('razitko')}Přikrášlit výkaz<em>${ka} %</em></h4><div class="mono sm">${zb > 2 ? 'Jde to až poslední dva dny.' : hot < 0.35 ? 'Tohle by neprošlo ani opilému účetnímu.' : 'Projde to, nebo přijde kontrola a pokuta.'}</div><button class="bt" style="width:100%;margin-top:9px" data-vyk="1" ${jde ? '' : `disabled ${T('Vykázat 105 %', zb > 2 ? 'Jde to až poslední dva dny.' : 'Je hotové málo, neprošlo by to.')}`}>Vykázat 105 %</button></div></div></div>`;
  };
  /** Velín: signály, kdo má přednost a co běží na povel. */
  const rizeni = () => {
    const y = Y(),
      L = y.y.sig || [],
      velin = y.y.m.filter(m => m.k === 'velin' && m.hp > 0),
      kdo = (s: number) => [...y.y.m, ...Object.values(G.c.haly || {})].filter(m => m.kdy?.p.some(c => c.k === 's' && (c.s || 0) === s)).length,
      M = y.y.m.filter(m => m.kdy?.p.length),
      // haly v domech poslouchají stejné signály jako stroje na dvoře
      H = poradiHal(G.c).filter(([, h]) => h.kdy?.p.length),
      q = L[sig0];
    const signaly = !maVyz('velin')
      ? `<div class="tm pz">Velín rozsvěcí signály, na které čekají stroje. Jednou žárovkou pak řídíš celou linku.<br><br><button class="bt" data-uz="velin">${ic('zamek')}Velín: výzkum</button></div>`
      : `<div class="tm sgl"><h4>${ic('velin')}Signály<em class="${y.velin ? '' : 'no'}">${!velin.length ? 'postav velín' : y.velin ? 'velín svítí' : 'velín je bez proudu'}</em></h4><div class="sgr">${SIGNALY.slice(
          0,
          SIGNALU
        )
          .map((s, i) => {
            const c = L[i],
              n = kdo(i);
            return `<button class="sg ${sig0 === i ? 'on' : ''}" data-sg="${i}"><i class="zr ${y.velin && c?.on ? 'on' : ''}" style="--c:${s.c}"></i><span><b>${s.cs[0].toUpperCase() + s.cs.slice(1)}</b><small>${c?.p.length ? slovyR(c) : 'nic neřídí'}</small></span>${n ? `<em ${T('Čeká na něj', '', [['strojů', String(n)]])}>${n}</em>` : ''}</button>`;
          })
          .join(
            ''
          )}</div><div class="sge"><div class="mono sm" style="margin:0 0 7px">Rozsvítí se, když</div>${htmlCidla(y, q, roz, 'ri', [], { bezS: sig0 })}${
          q?.p.length
            ? `<div class="cid"><button class="cb ${q.h ? 'on' : ''}" data-hl="1" ${T('Dát vědět', 'Když se rozsvítí, ozve se hláška, ať jsi kdekoliv na dvoře.')}>${ic('tlampac')} dát vědět</button><span class="ck" ${T('Připojit stroj', 'Otevři stroj, klikni na „Jede pořád“ a vyber žárovku.')}>${ic('bulb')} ${kdo(sig0) ? mn(kdo(sig0), 'stroj čeká', 'stroje čekají', 'strojů čeká') : 'zatím nikdo nečeká'}</span></div>`
            : ''
        }</div></div>`;
    const T3 = ['první', 'běžně', 'co zbude'],
      kw = [0, 1, 2].map(t => y.nets.reduce((a, n) => a + n.n[t], 0)),
      dost = [0, 1, 2].map(t => y.nets.reduce((a, n) => a + n.n[t] * n.s[t], 0));
    return `<div class="te">${signaly}<div class="pn">${
      maVyz('prednost')
        ? `<div class="tm"><h4>${ic('bolt')}Kdo dostane proud<em>kW</em></h4>${T3.map((cs, t) => `<div class="pdl"><span>${cs}</span><div class="bar ${dost[t] >= kw[t] * 0.98 ? 'ok' : ''}"><i style="width:${kw[t] ? (dost[t] / kw[t]) * 100 : 0}%"></i></div><em>${Math.round(dost[t])}/${Math.round(kw[t])}</em></div>`).join('')}<div class="cid" style="margin:8px 0 0"><button class="cb ${y.y.obr === 0 ? '' : 'on'}" data-ob="1" ${T('Obrana napřed', 'Jakmile někdo přijde na dvůr, dostanou proud nejdřív děla, reflektory a siréna. Ostatní až po nich.')}>${ic('shield')} při nájezdu napřed obrana</button></div></div>`
        : ''
    }<div class="tm"><h4>${ic('cidlo')}Na povel<em>${M.length + H.length}</em></h4>${H.map(([k, h]) => {
      const [t, zle] = stavHalyCs(G, k, h),
        R = y.halaRec(h);
      return `<div class="br" data-ha="${k}" ${T('Otevřít halu', 'Klik otevře její okno.')}><i style="background-image:url(${pic[h.k]})"></i><span><b>${adresaHaly(G, k)}${R ? ' · ' + it(R.out).cs : ''}</b><small style="color:var(--t2)">${slovyR(h.kdy!)}</small></span><em class="${zle ? 'no' : 'ok'}">${t.startsWith('Čeká') ? 'čeká' : t === 'Jede' ? 'jede' : t}</em></div>`;
    }).join('')}${
      M.length || H.length
        ? M.slice(0, 40)
            .map(m => {
              const [t, ok] = stavStroje(ui, m);
              return `<div class="br" data-mk="${m.id}" ${T('Ukázat', 'Klik najede na stroj.')}><i style="background-image:url(${pic[m.k]})"></i><span><b>${STAVBY[m.k as Stavba]!.cs}${y.rec(m)?.out ? ' · ' + it(y.rec(m)!.out).cs : ''}</b><small style="color:var(--t2)">${slovyR(m.kdy!)}</small></span><em class="${ok}">${y.rt.get(m)?.vyp ? 'stojí' : ok === 'ok' ? 'jede' : t}</em></div>`;
            })
            .join('')
        : `<div class="mono sm" style="margin:0">${maVyz('cidla') ? 'Zatím jede všechno pořád. Otevři stroj a klikni na „Jede pořád“.' : 'Stroje zatím jedou pořád. Změní to výzkum Čidla.'}</div>`
    }</div></div></div>`;
  };
  /** Kde jinde ještě dvůr stojí. */
  const jinde = () => Object.entries(S.cities).filter(([id, c]) => id !== S.city && !!c.tok && dvurZije(c));
  const dvory = () => {
    const karta = (i: string, cs: string, stroju: number, dole: string, V: [string, number, number][]) =>
      `<div class="tm dvr"><h4>${ic(i)}${cs}<em>${mn(stroju, 'stroj', 'stroje', 'strojů')}</em></h4><div class="vc">${
        V.slice(0, 8)
          .map(
            ([i, n, k]) =>
              `<span ${T(it(i).cs, n > 0 ? 'Za den přibude.' : 'Za den ubude.', [['ve skladu', String(k)]])} class="${n < 0 ? 'no' : ''}">${im(i)}${n > 0 ? '+' : '−'}${cz(Math.abs(n))}</span>`
          )
          .join('') || 'Do skladu teď nic nepřibývá.'
      }</div><div class="mono sm">${dole}</div></div>`;
    const Q = Y().zaMin(900),
      tady = Object.keys(Q.s)
        .filter(i => ITEMS[i] && Math.abs(Q.s[i]) > 0.02)
        .sort((a, b) => Q.s[b] - Q.s[a])
        .map(i => [i, Q.s[i] * 24 * vKrabici(i), has(S.store, i)] as [string, number, number]);
    return `<div class="dvo">${karta('home', misto(S.city)?.cs || '', Y().y.m.length, 'tady jsi', tady)}${jinde()
      .map(([id, c]) =>
        karta(
          'dvory',
          misto(id)?.cs || id,
          c.yard!.m.length,
          c.tokV ? `výzkum ${cz(c.tokV * MIN_DEN)} dávek za den` : 'jede i bez tebe',
          Object.entries(tokDne(c))
            .filter(([, n]) => Math.abs(n) > 0.05)
            .sort((a, b) => b[1] - a[1])
            .map(([i, n]) => [i, n * MIN_DEN * vKrabici(i), has(c.sklad || [], i)] as [string, number, number])
        )
      )
      .join('')}</div>`;
  };
  const kresli = () => {
    if (!e.isConnected) return false;
    const h = `<div class="hl"><h2>PŘEHLED</h2>${TAB.filter(x => x[0] !== 'dvory' || jinde().length)
      .map(([k, cs, i]) => `<button class="tb ${tab === k ? 'on' : ''}" data-t="${k}">${ic(i)}<span>${cs}</span></button>`)
      .join('')}<u></u>${
      tab === 'vyroba'
        ? `<button class="tb ${zas ? 'on' : ''}" data-zas="1" ${T('I zásoby', 'Ukáže i věci, které jen leží ve skladu. U každé nastavíš, kolik si jí necháš, a řidiči ji neodvezou.')}>${ic('crate')}<span>I zásoby</span></button>` +
          [
            [60, 'minuta'],
            [300, '5 minut'],
            [900, '15 minut']
          ]
            .map(([s, cs]) => `<button class="tb ${okno === s ? 'on' : ''}" data-o="${s}">${cs}</button>`)
            .join('')
        : ''
    }</div>${!Y() ? prazdno('home', 'Tady dvůr nemáš', 'Dvůr máš jen tam, kde bydlíš.') : tab === 'plan' ? planovac() : tab === 'norma' ? norma() : tab === 'dvory' ? dvory() : tab === 'rizeni' ? rizeni() : vyroba()}`;
    if (h !== sig) {
      sig = h;
      prekresli(e, h);
    }
    return true;
  };
  if (Y() && !Y().y.norma) novaNorma(G);
  kresli();
  const iv = setInterval(() => {
    // dokud je okno otevřené, dvůr stojí; překreslit stačí po kliknutí
    if (!e.isConnected) clearInterval(iv);
  }, 800);
  e.addEventListener('mousemove', ev => {
    const g = (ev.target as HTMLElement).closest('.gr') as HTMLElement;
    e.querySelectorAll('.gr').forEach(x => x !== g && ((x.querySelector('.tt') as HTMLElement).style.display = 'none'));
    if (!g) return;
    const D = data[g.dataset.g!],
      b = obr(g),
      p = Math.max(0, Math.min(1, (ev.clientX - b.left) / b.width)),
      i = Math.round(p * (D[0].length - 1)),
      tt = g.querySelector('.tt') as HTMLElement,
      x = D[0].length > 1 ? i / (D[0].length - 1) : 0,
      pred = (D[0].length - 1 - i) * KYBL;
    (g.querySelector('.kr') as SVGElement).setAttribute('d', `M${x * 370} 0V100`);
    tt.style.display = 'block';
    tt.style.left = Math.max(18, Math.min(82, x * 100)) + '%';
    tt.textContent = `${pred ? 'před ' + (pred >= 60 ? Math.round(pred / 60) + ' min' : pred + ' s') : 'teď'}: ${D[2]} ${cz(D[0][i])}, ${D[3]} ${cz(D[1][i])}`;
  });
  /** Posune, kolik má z věci zůstat doma. */
  const nechat = (i: string, o: 1 | -1) => {
    const M = (G.c.min ||= {}),
      ted = M[i] || 0,
      R = nechatZ(i),
      // nejbližší další hodnota tím směrem, ať je teď nastavené cokoliv; z konce řady na začátek
      n = (o > 0 ? R.find(n => n > ted) : R.findLast(n => n < ted)) ?? (o > 0 ? R[0] : R[R.length - 1]);
    if (n) M[i] = n;
    else delete M[i];
    G.save();
  };
  e.addEventListener('contextmenu', ev => {
    ev.preventDefault();
    const i = ((ev.target as HTMLElement).closest('[data-n]') as HTMLElement)?.dataset.n;
    if (!i) return;
    nechat(i, -1);
    audio.sfx('click', { vol: 0.5 });
    kresli();
  });
  e.addEventListener('click', ev => {
    const b = ev.target as HTMLElement,
      q = (a: string) => (b.closest(`[data-${a}]`) as HTMLElement)?.dataset[a];
    if (q('odj')) {
      const z = ZB[q('odj')!];
      return ui.odskoc('Přehled dvora', () => odjinudOkno(ui, z), kresli);
    }
    if (q('t')) tab = q('t')!;
    else if (q('zas')) ((zas = !zas), byloZ.clear());
    else if (q('o')) okno = +q('o')!;
    else if (q('l')) {
      const i = q('l')!,
        L = (G.c.lim ||= {}),
        // strop nad to, co se vejde, by nic neomezil
        M = STROPY.filter(n => n == null || n < Y().cap()),
        n = M[(M.indexOf(L[i]) + 1) % M.length];
      if (n == null) delete L[i];
      else L[i] = n;
      G.save();
    } else if (q('n')) nechat(q('n')!, 1);
    else if (q('jdi')) {
      const [a, d] = q('jdi')!.split('.').map(Number),
        k = brz[a]?.duv[d]?.kde;
      ui.close();
      if (k) ui.st.ukaz(k);
      return;
    } else if (q('ri')) {
      const L = (Y().y.sig ||= []),
        // dva klíče navíc patří signálu, čidla zůstávají stejná jako u stroje
        s = L[sig0] || { p: [] },
        o = { kdy: s as Mach['kdy'] };
      for (let i = 0; i < sig0; i++) L[i] ||= { p: [] };
      const zmena = klikRizeni(q('ri')!.slice(3), o, roz, [], { sig: L, bezS: sig0 });
      L[sig0] = o.kdy ? s : { p: [] };
      if (zmena) G.save();
    } else if (q('sg')) {
      sig0 = +q('sg')!;
      roz.vec = undefined;
    } else if (q('hl')) {
      const s = Y().y.sig![sig0];
      s.h = s.h ? undefined : 1;
      G.save();
    } else if (q('ob')) {
      Y().y.obr = Y().y.obr === 0 ? undefined : 0;
      G.save();
    } else if (q('uz')) {
      const u = q('uz')!;
      return ui.odskoc('Přehled dvora', () => vyzkumOkno(ui, u), kresli);
    } else if (q('ha')) {
      const k = q('ha')!;
      return ui.odskoc('Přehled dvora', () => halaOkno(ui, k), kresli);
    } else if (q('mk')) {
      const m = Y().y.m.find(m => m.id === +q('mk')!);
      ui.close();
      if (m) ui.st.ukaz({ x: m.x, z: m.z, m });
      return;
    } else if (q('pust') !== undefined) {
      pustHlidany();
      G.save();
    } else if (q('rez')) {
      const d = dilyCile(hlidany()!).find(d => d.i === q('rez'));
      if (d) nechNa(G.c, d.i, d.n);
      G.save();
    } else if (q('v')) vyb = q('v')!;
    else if (q('c')) cil2 = q('c')!;
    else if (q('k')) {
      const K = [1, 2, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240],
        i = Math.max(
          0,
          K.findIndex(x => x >= kolik)
        );
      kolik = K[Math.max(0, Math.min(K.length - 1, i + (q('k') === '+' ? 1 : -1)))];
    } else if (q('vyk')) {
      if ((b.closest('button') as HTMLButtonElement).disabled) return;
      ui.close();
      prikraslit(G);
      return;
    } else return;
    audio.sfx('click', { vol: 0.5 });
    kresli();
  });
}
