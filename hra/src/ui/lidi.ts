// Domov, záložka Lidé: kdo u mě žije, co umí, co dělá, co má na sobě a co by chtěl.
import { manzel, odejde, vsichni } from '../game/vztahy';
import { vedle } from '../game/veci';
import { spoluhraci } from '../game/karty';
import { karty } from './karty';
import { vztahyTab } from './vztahy';
import { zpetOkno } from '../game/tahy';
import { kdoDrzi } from '../game/pani';
import { maDomov, domov } from '../game/svet';
import { ukolCs } from '../game/adresa';
import { mn } from '../core/rod';
import type { Ui } from './ui';
import { S, St, Crew, it, take, add, volne, zaplat, zRuky, proNedam, clamp, jeZam, stat } from '../core/state';
import { ic, im, itm, por, score, prazdno } from './kit';
import { audio } from '../audio/audio';
import { vejde } from '../game/obchod';
import { DOVCS, DOV, Dov } from '../data/postava';
import { RYS, PRN } from '../data/lide';
import { JOBS } from '../data/rules';
import { rysJm, prace, praniJak, pamatuj, veta, vylec } from '../game/lide';
import { platny, smir, PRACED, jobsCs, zakazniku } from '../game/domov';
import { vem, kolikParty, naUroven, lezi, stavZdravi, osetreni, osetri } from '../game/parta';
import { slib, ukolOd, hotovyUkol } from '../game/ukoly';
import { VYPRAVY, TypV, vypravy, kolikVyprav, nebezpeci, slibena, srovnejVypravy, vysli } from '../game/vyprava';
import { dni } from './kit';
import { dayN } from '../core/state';
import { T } from './rozhovor';
import { kamByt } from './kam';
import { prepinacRozkazu } from './boj';
import { nastavRozkaz, type Rozkaz } from '../game/rozkazy';
import type { Slot } from '../data/items';
export const LIDCSS = `
.vzp{display:flex;gap:6px;margin-bottom:8px}
.ld{display:grid;grid-template-columns:300px 1fr;gap:12px;height:min(66vh,580px)}.ld .ls{display:flex;flex-direction:column;gap:8px;min-height:0}.ld .lsx{flex:0 1 auto;min-height:0;overflow:auto;scrollbar-width:thin;display:flex;flex-direction:column;gap:5px;padding-right:3px}.ld .lsx>*{flex:none}.ld .lr{display:grid;grid-template-columns:54px 1fr auto;gap:9px;align-items:center;padding:6px 9px 6px 6px;border-radius:4px;background:#14130ecc;box-shadow:inset 0 0 0 1px var(--l2);text-align:left;color:var(--t1)}.ld .lr:hover{background:var(--p3)}.ld .lr.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.ld .lr .por{width:54px;height:54px;border-radius:50%}.ld .lr b{font:400 15px 'Russo One';display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ld .lr small{font:14px 'PT Sans Narrow';color:#b3a67f;display:flex;gap:5px;align-items:center}.ld .lr .vr{height:4px;border-radius:2px;background:#0008;margin-top:4px}.ld .lr .vr i{display:block;height:100%;border-radius:2px;background:#8fae4a}.ld .lr .st{display:flex;flex-direction:column;gap:2px;font-size:17px;color:var(--zar)}
.ld .dt{overflow:auto;padding:14px 16px;border-radius:4px;display:grid;grid-template-columns:172px 1fr;gap:12px 18px;align-content:start}.ld .dt .fo3 .por{width:172px;height:212px;box-shadow:0 0 0 6px var(--l1),0 5px 14px #0008}.ld .dt h3{font-size:22px;color:var(--t1);display:flex;gap:10px;align-items:baseline}.ld .dt h3 small{font:15px 'PT Mono';color:var(--t2)}.ld .dvd{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px;margin-top:8px}.ld .dvd div{display:grid;grid-template-columns:20px 108px 1fr 26px;gap:6px;align-items:center;font:15px 'PT Sans Narrow';color:var(--t2)}.ld .dvd svg{font-size:18px;color:var(--t2)}.ld .dvd u{height:7px;background:#0002;box-shadow:inset 0 0 0 1px #7a653666;display:block;text-decoration:none}.ld .dvd u i{display:block;height:100%;background:#7a5a24}.ld .dvd b{font:400 14px 'Russo One';text-align:right}
.ld .dela{grid-column:1/-1;display:flex;gap:10px;align-items:center;padding:8px 12px;border-radius:4px;background:var(--kar2);color:var(--t2);font:16px 'PT Sans Narrow'}.ld .dela svg{font-size:24px}.ld .dela b{font:400 15px 'Russo One';color:var(--t1)}
.ld .vyb{grid-column:1/-1;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.ld .vyb .sl{width:62px;height:62px;cursor:pointer}.ld .vyb .sl.on{box-shadow:0 0 0 2px var(--zar),0 0 14px #ffb45455}.ld .vyb .gr{padding:6px;background:#0001;box-shadow:inset 0 0 0 1px #7a653655;flex:1;min-height:62px}.ld .cn{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap}
.prn{grid-column:1/-1;display:flex;align-items:center;gap:12px;padding:7px 10px 7px 12px;border-radius:4px;background:#4a35120f;box-shadow:inset 0 0 0 1px #7a653648;color:var(--t2)}
.prn>svg{font-size:26px;color:var(--zle);flex:none}
.prn p{margin:0;flex:1;min-width:0}
.prn p b{display:block;font:400 15px 'Russo One'}
.prn p span{font:14px 'PT Mono';color:var(--t2)}
.prn em{font:400 14px 'Russo One';color:var(--dobre);display:flex;gap:4px;align-items:center;cursor:help}.ld .cn .bt{min-height:40px}.ld .chp{display:inline-flex;gap:4px;align-items:center;font:15px 'PT Sans Narrow';padding:3px 9px;border-radius:10px;background:var(--p2);color:var(--t1)}.ld .chp.no{background:#0002;color:var(--t2)}.ld .chp svg{font-size:16px}.ld .rch{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.ld .zv{display:flex;gap:8px;align-items:center;padding:7px 9px;font:15px 'PT Sans Narrow';color:var(--t2)}.ld .zv svg{font-size:24px;color:#c9a24a}
.ld .vpr{flex:none;padding:9px 10px;border-radius:4px;background:#1d1b14cc;box-shadow:inset 0 0 0 1px var(--l2);display:grid;gap:6px}.ld .vpr h4{margin:0;font:400 15px 'Russo One';color:var(--t1);display:flex;gap:7px;align-items:center}.ld .vpt{display:grid;grid-template-columns:1fr 1fr;gap:5px}.ld .vpt button{display:grid;grid-template-columns:22px 1fr;gap:1px 6px;align-items:center;text-align:left;padding:6px 8px;border-radius:3px;background:var(--p4);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1)}.ld .vpt button:hover{background:#493f2a}.ld .vpt .i{font-size:20px;grid-row:1/3}.ld .vpt b{font:400 14px 'Russo One'}.ld .vpt small{font:14px 'PT Sans Narrow';color:#b3a67f}.ld .vpt small.zle{color:var(--zle)}.ld .vpt button:disabled{opacity:.5}.ld .vpr h4 small{margin-left:auto;font:14px 'PT Sans Narrow';color:#b3a67f}.ld .vpr.zam{opacity:.75}.ld .vpl{display:flex;flex-wrap:wrap;gap:6px}.ld .vpl button{padding:0;border-radius:50%;opacity:.55;box-shadow:0 0 0 2px #0008}.ld .vpl button .por,.ld .vpv .por{width:42px;height:42px;border-radius:50%}.ld .vpl button:hover{opacity:.85}.ld .vpl button.on{opacity:1;box-shadow:0 0 0 3px #c9a24a}.ld .vpl button:disabled{opacity:.25;filter:grayscale(1)}.ld .vpv{display:flex;align-items:center;gap:5px;font:15px 'PT Sans Narrow';color:var(--t1)}.ld .vpv>svg{font-size:22px;color:#c9a24a}.ld .vpv .por{width:34px;height:34px}.ld .vpv span{margin-left:auto;color:#b3a67f}
.ld .vyb .sl .up{display:none}
@media(max-width:760px){.ld{grid-template-columns:1fr;height:auto}.ld .lsx{flex-direction:row}.ld .lr{min-width:200px}.ld .dt{grid-template-columns:1fr}}
`;
const n1 = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
/** Co z něj v té práci bude, jedním krátkým číslem. */
export const vynos = (G: any, q: Crew, j: string): string => {
  const k = platny(q, j);
  if (!k) return q.vyp === 'pan' ? 'není doma' : q.vyp ? 'je na cestě' : 'stůně';
  return (
    {
      hleda: `asi ${n1(1.15 * (1 + k))} věcí denně`,
      hlida: `obrana +${Math.round(11 * k)}`,
      pestuje: G.c.stations.truhlik ? `+${Math.max(1, Math.round(G.c.stations.truhlik * k))} jídla denně` : 'chybí zahrádka',
      leci: `+${Math.round(14 * k)} zdraví ráno`,
      opravuje: `spraví ${mn(Math.ceil(2 * k), 'věc', 'věci', 'věcí')} denně`,
      vyrabi: `stroje +${Math.round(10 * k)} %`,
      vari: `jídla ubude o ${Math.min(50, Math.round(22 * k))} % míň`,
      prodava: S.kram?.m === G.c.id ? `v krámu, um ×${n1(k)}` : `asi ${Math.round(6.5 * k * zakazniku(G))} ₽ denně`
    } as Record<string, string>
  )[j];
};
const SLOTY: [Slot, string, string][] = [
  ['zbran', 'Zbraň', 'sword' as string],
  ['hlava', 'Hlava', 'head'],
  ['telo', 'Kabát', 'body'],
  ['vesta', 'Vesta', 'armor']
];
/** Jak dlouho ještě poleží. */
const lezeni = (q: Crew) => {
  const h = Math.max(1, Math.ceil(((q.zran || 0) - S.t) / 60));
  return h < 36 ? mn(h, 'hodinu', 'hodiny', 'hodin') : dni(Math.round(h / 24));
};
/** Parta má dvě stránky: lidi po jednom a nástěnku, kdo s kým. */
let nast = false;
export function lideTab(ui: Ui, host0: HTMLElement, kdo = '') {
  const sam = vsichni().length < 2,
    hrat = spoluhraci(ui.G as any).length
      ? `<button class="bt sm" data-karty style="margin-left:auto" ${T('Zahrát karty', 'Durak s partou. Sblíží vás to.')}>${ic('karty')}Karty</button>`
      : '';
  if (sam && !hrat) return lidePoJednom(ui, host0, kdo);
  if (sam) nast = false;
  const kresli = (id = kdo) => {
    host0.innerHTML = `<div class="vzp">${(sam
      ? []
      : [
          ['', 'people', 'Lidé'],
          ['1', 'love', 'Kdo s kým']
        ]
    )
      .map(([k, i, cs]) => `<button class="bt sm ${!!k === nast ? 'g' : ''}" data-nast="${k}">${ic(i)}${cs}</button>`)
      .join('')}${hrat}</div><div class="ldh"></div>`;
    const h = host0.querySelector('.ldh') as HTMLElement;
    if (nast) vztahyTab(ui, h, id => ((nast = false), kresli(id)));
    else lidePoJednom(ui, h, id);
    host0.querySelector('.vzp')!.addEventListener('click', ev => {
      if ((ev.target as HTMLElement).closest('[data-karty]')) return (ev.stopPropagation(), karty(ui));
      const b = (ev.target as HTMLElement).closest('[data-nast]') as HTMLElement | null;
      if (!b) return;
      ev.stopPropagation();
      nast = !!b.dataset.nast;
      audio.sfx('paper', { vol: 0.4 });
      kresli();
    });
  };
  kresli();
}
function lidePoJednom(ui: Ui, host: HTMLElement, kdo = '') {
  const G = ui.G,
    c = G.c;
  let i = Math.max(
      0,
      // hlídač před domem má před jménem h
      [...S.parta, ...c.crew].findIndex(q => q.id === kdo || 'h' + q.id === kdo)
    ),
    slot: Slot | '' = '',
    pryc = false;
  /** kdo půjde na výpravu */ const jdou = new Set<string>();
  /** Je sklad na dosah? Doma, na dvoře a u skladu venku. V cizím bytě přes půl města ne. */
  const usklad = () => G.isHome() || G.naDvore() || vedle(G).includes('sklad'),
    /** Kam jdou sundané věci: kdo jde s hráčem, odkládá tam, kde zrovna jsou; kdo je doma, do skladu. */
    /** Kam jdou jeho věci: do skladu města, kde bydlí. Kdo je s hráčem, tomu do batohu, pokud sklad není po ruce. */
    kam = (q: Crew): St[] => {
      const m = !S.parta.includes(q) && Object.values(S.cities).find(x => x.crew?.includes(q));
      if (m && m.id !== S.city) return (m.sklad ||= []);
      return (S.parta.includes(q) ? usklad() : maDomov(c)) ? S.store : S.inv;
    },
    zas = () => (usklad() ? [S.inv, S.store] : [S.inv]);
  const krestni = (y: Crew) => y.name.split(' ')[0];
  /** Proč na něj hráč zrovna nedosáhne: je v zajetí, na výpravě, nebo doma a hráč ne. */
  const daleko = (y: Crew): string =>
    y.vyp === 'pan'
      ? `${krestni(y)} je v zajetí`
      : y.vyp
        ? `${krestni(y)} je na výpravě`
        : !S.parta.includes(y) && !(G.isHome() || G.naDvore())
          ? `${krestni(y)} je doma`
          : '';
  const L = () => [...S.parta, ...c.crew],
    draw = () => {
      const A = L();
      i = clamp(i, 0, Math.max(0, A.length - 1));
      const q = A[i],
        zv = (S.zver || [])
          .map(
            z =>
              `<div class="zv" ${T(z === 'pes' ? 'Pes' : 'Kočka', z === 'pes' ? 'Štěká, než někdo přijde. Sní trochu masa.' : 'Chytá krysy a zlepšuje náladu.')}>${ic(z === 'pes' ? 'dog' : 'cat')}${z === 'pes' ? 'Pes hlídá dveře' : 'Kočka spí na kamnech'}</div>`
          )
          .join('');
      if (!q) {
        host.innerHTML = `<div class="sam0">${prazdno('people', 'Zatím jsi ' + (S.zena ? 'sama' : 'sám'), 'Lidi potkáš u sudů a v bytech. Kdo ti věří, přidá se.')}${zv}</div>`;
        return;
      }
      const cl = S.lide[q.id],
        s1 = (q.ver ?? 50) | 0,
        ven = S.parta.includes(q),
        bydli = maDomov(c),
        zdr = stavZdravi(G, q),
        man = manzel(q),
        // ošetřit jde jen toho, kdo je na dosah
        pec = q.vyp || (!ven && !(G.isHome() || G.naDvore())) ? null : osetreni(G, q),
        // na vlastním dvoře se na ně dá zavolat, přes celé město ne
        doma = G.isHome() || G.naDvore(),
        neh = A.filter(x => x !== q && smir(q, x)),
        // seznam zůstane tam, kam ho hráč posunul
        kde = host.querySelector('.lsx')?.scrollTop || 0;
      host.innerHTML = `<div class="ld"><div class="ls"><div class="lsx">${A.map((x, j) => {
        const v = x.ver ?? 50,
          st = [lezi(x) ? 'bandage' : '', v < 20 ? 'exit' : '', x.prani ? 'heart' : ''].filter(Boolean);
        return `<button class="lr ${j === i ? 'on' : ''}" data-l="${j}">${por(x.por, true)}<span><b>${x.name}</b><small>${ic(x.vyp === 'pan' ? 'zamek' : x.vyp ? 'kompas' : S.parta.includes(x) ? 'walk' : JOBS[x.job]?.[1] || 'hand')}${x.vyp === 'pan' ? 'odvedli ' + (x.f ? 'ji' : 'ho') : x.vyp ? 'na výpravě' : lezi(x) ? 'stůně' : S.parta.includes(x) ? 'jde s tebou' : jobsCs(x.job)} · ${x.lvl}. úr.</small><div class="vr"><i style="width:${v}%;background:${v < 25 ? '#c0502e' : v < 50 ? '#c9a24a' : '#8fae4a'}"></i></div></span><span class="st">${st.map(k => ic(k)).join('')}</span></button>`;
      }).join(
        ''
      )}${zv}</div>${S.parta.length ? `<div class="vpr"><h4>${ic('swords')}V boji</h4>${prepinacRozkazu(true)}</div>` : ''}${vypr()}</div><div class="dt pp"><div class="fo3">${por(q.por)}</div><div><h3>${q.name}<small>${cl ? prace(cl) + ', ' : ''}${q.vek ? q.vek + ' let' : ''}</small></h3><div class="rch">${(
        q.rysy || []
      )
        .map(r =>
          q.zn?.includes(r)
            ? `<span class="chp" ${T(rysJm(r, q.f), RYS[r].t)}>${ic(RYS[r].ic)}${rysJm(r, q.f)}</span>`
            : `<span class="chp no" ${T('Neznámá povaha', 'Časem vyjde najevo.')}>${ic('dice')}?</span>`
        )
        .join(
          ''
        )}</div><div class="rch"><span class="chp" ${T('Věrnost ' + s1, 'Pod 20 začne balit. Nad 80 tě nikdy nezradí.', [['jídlo a teplo', 'zvedá'], ['splněné přání', '+25'], ['výbava', '+6'], ...neh.map(x => ['nesnese: ' + x.name.split(' ')[0], '−1 denně'] as [string, string])])}>${ic('heart2')}věrnost ${s1}</span><span class="chp" ${T('Nálada', 'Mění, jak dobře pracuje.')}>${ic(q.mood < 0 ? 'vztek' : 'heart')}${q.mood < -1 ? 'chce pryč' : q.mood < 0 ? 'nespokojen' + (q.f ? 'á' : 'ý') : q.mood > 1.5 ? 'jako doma' : 'v pohodě'}</span><span class="chp" ${T(q.lvl + '. úroveň', 'Roste prací a bojem.', [['do další', Math.max(0, Math.round(naUroven(q.lvl) - (q.xp || 0)))]])}>${ic('star')}${q.lvl}. úroveň</span>${lezi(q) ? `<span class="chp" style="background:#8c2f1c" ${T('Stůně', 'Nepracuje a nebojuje. Obvaz a ošetřovna to zkrátí.')}>${ic('bandage')}stůně ještě ${lezeni(q)}</span>` : `<span class="chp" ${zdr[0] < zdr[1] * 0.5 ? 'style="background:#8c2f1c"' : ''} ${T('Zdraví', 'Hojí se samo, nejvíc spánkem. Ošetřovna to zrychlí, obvaz pomůže hned.')}>${ic('plus')}${zdr[0]} / ${zdr[1]}</span>`}</div><div class="dvd">${(
        Object.entries(q.dov || {}) as [Dov, number][]
      )
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(
          ([d, v]) =>
            `<div ${T(
              DOVCS[d],
              'Hodí se na: ' +
                (Object.keys(PRACED)
                  .filter(k => PRACED[k] === d)
                  .map(k => JOBS[k][0].toLowerCase())
                  .join(', ') || 'výpravy') +
                '.'
            )}>${ic(DOV[d].ic)}<span>${DOVCS[d]}</span><u><i style="width:${v}%"></i></u><b>${Math.round(v)}</b></div>`
        )
        .join('')}</div></div>${
        ven
          ? ''
          : `<div class="dela" ${T('Doma', 'Doma si práci najde. Dělá to, co umí nejlíp.', [[DOVCS[PRACED[q.job]] || 'umí', Math.round(q.dov?.[PRACED[q.job]] || 0)]])}>${ic(JOBS[q.job]?.[1] || 'hand')}<b>Doma ${JOBS[q.job]?.[0].toLowerCase() || 'pomáhá'}</b><span>${JOBS[q.job]?.[2] || ''}</span></div>`
      }<div class="vyb">${SLOTY.map(([sl, n, k]) => {
        const s = q.eq?.[sl];
        return `<div class="sl ${slot === sl ? 'on' : ''}" data-s="${sl}" ${s ? '' : T(n, 'Klikni a vyber, co má nosit.' + (sl === 'zbran' ? ' Náboje si shání sám.'.replace('sám', q.f ? 'sama' : 'sám') : ''))}>${s ? itm(s, 'e' + sl) : `<span class="g">${ic(k === 'sword' ? 'swords' : k)}</span>`}</div>`;
      }).join('')}${
        slot || q.vyp || !(ven ? usklad() : doma)
          ? ''
          : `<button class="bt" data-vyzb="jeden" ${T('Vybavit', `Dá ${q.f ? 'jí' : 'mu'} ze skladu to nejlepší. Zamčené věci nechá být.`)}>${ic('armor')}Vybavit</button>${A.length > 1 ? `<button class="bt" data-vyzb="vse" ${T('Vybavit všechny', 'Nejdřív ty, co jdou s tebou.')}>${ic('people')}Všechny</button>` : ''}`
      }${
        slot
          ? `<div class="gr">${
              vhodne(slot)
                .map((s, j) => itm(s, 'v' + j, 's'))
                .join('') || '<span class="mono" style="color:var(--t2)">Nic takového nemáš.</span>'
            }</div>`
          : ''
      }</div>${q.vyp === 'pan' ? '' : prani(q)}<div class="cn">${q.vyp === 'pan' && !kdoDrzi(q.id) ? `<span class="mono" style="color:var(--t2);display:inline-flex;align-items:center;gap:6px;align-self:center;white-space:nowrap">${ic('door')}Na cestě domů</span>` : q.vyp === 'pan' ? `<button class="bt g" data-c="zpet" ${T('Dostat zpátky', 'Zaplatit, dojít si, nebo počkat.')}>${ic('door')}Dostat zpátky</button>` : ''}<button class="bt ${ven ? '' : 'g'}" data-c="ven" ${(ven ? !domov() : !doma || S.parta.length >= kolikParty() || lezi(q) || !!q.vyp) ? 'disabled' : ''} ${T(ven ? 'Nechat doma' : 'Vzít s sebou', ven ? (domov() ? (c.id === domov() ? 'Zůstane doma a pomůže tam, kde je třeba.' : 'Vrátí se domů po svých.') : 'Zatím nemáš domov, nemá kde zůstat.') : q.vyp ? 'Teď je na výpravě.' : !doma ? 'Musíš se pro něj zastavit doma.'.replace('něj', q.f ? 'ni' : 'něj') : lezi(q) ? 'Nejdřív se musí vyležet.' : S.parta.length >= kolikParty() ? 'Víc lidí s tebou nepůjde. Přidá to Velení.' : 'Bojuje po tvém boku.', [['venku', `${S.parta.length} z ${kolikParty()}`]])}>${ic(ven ? 'home' : 'walk')}${ven ? 'Nechat doma' : 'Vzít s sebou'}</button>${pec ? `<button class="bt ${pec.s ? 'g' : ''}" data-c="osetri" ${pec.s ? '' : 'disabled'} ${T('Ošetřit', lezi(q) ? 'Vstane z postele dřív.' : 'Přidá mu zdraví hned.'.replace('mu', q.f ? 'jí' : 'mu'), pec.s ? [['ubude', it(pec.s).cs.toLowerCase()], lezi(q) ? ['poleží o', `${pec.hod} h míň`, 1] : ['zdraví', '+' + pec.hp, 1]] : [], pec.s ? undefined : 'Chybí obvaz, zelenka, penicilin nebo lékárnička.')}>${ic('bandage')}Ošetřit</button>` : ''}${
        q.vyp === 'pan'
          ? ''
          : `<button class="bt r" data-c="pryc" style="margin-left:auto" ${q.vyp || man?.vyp ? 'disabled' : ''} ${T(
              'Poslat pryč',
              man ? `Odejde navždy a s ${q.f ? 'ní' : 'ním'} i ${krestni(man)}. Jsou svoji.` : 'Odejde navždy. Co má od tebe na sobě, to ti nechá.',
              [],
              q.vyp || man?.vyp
                ? `${krestni(q.vyp ? q : man!)} ${(q.vyp || man!.vyp) === 'pan' ? 'je v zajetí' : 'je na výpravě'}. Nejdřív se musí vrátit.`
                : undefined
            )}>${ic('exit')}${pryc ? (man ? 'Opravdu oba?' : 'Opravdu?') : 'Poslat pryč'}</button>`
      }</div></div></div>`;
      host.querySelector('.lsx')!.scrollTop = kde;
    },
    /** Kdo je venku a koho poslat dál. */
    vypr = (): string => {
      const V = vypravy(),
        max = kolikVyprav(),
        D = c.crew.filter(x => !x.vyp);
      // kdo mezitím odešel s hráčem, onemocněl nebo je pryč, ten vybraný není
      for (const id of [...jdou]) if (!D.some(x => x.id === id && !lezi(x) && !slibena(id))) jdou.delete(id);
      const P = D.filter(x => jdou.has(x.id));
      if (!max)
        return c.crew.length
          ? `<div class="vpr zam" ${T('Výprava', 'Parta vyrazí bez tebe: pro materiál, jídlo, rubly, nebo hledat nová místa.', [], 'Naučíš se to u Velení 50.')}><h4>${ic('locked')}Výprava<small>Velení 50</small></h4></div>`
          : '';
      return `<div class="vpr"><h4>${ic('kompas')}Výprava${V.length < max && D.length ? `<small>${P.length ? mn(P.length, 'jde', 'jdou', 'jde') : 'kdo půjde?'}</small>` : ''}</h4>${V.map(
        v => {
          const Q = v.kdo.map(id => S.cities[v.m]?.crew.find(x => x.id === id)).filter(Boolean) as Crew[];
          return `<div class="vpv" ${T(VYPRAVY[v.typ].cs, Q.map(x => x.name).join(', '), [['vrátí se', v.do - dayN() <= 1 ? 'zítra ráno' : `za ${dni(v.do - dayN())}`]])}>${ic(VYPRAVY[v.typ].ic)}${Q.map(x => por(x.por, true)).join('')}<span>${v.do - dayN() <= 1 ? 'zítra ráno' : `za ${dni(v.do - dayN())}`}</span></div>`;
        }
      ).join('')}${
        V.length < max && D.length
          ? `<div class="vpl">${D.map(x => {
              const sl = slibena(x.id),
                st = lezi(x) || sl;
              return `<button data-vj="${x.id}" class="${jdou.has(x.id) ? 'on' : ''}" ${st ? 'disabled' : ''} ${T(
                x.name,
                sl
                  ? `Čeká, až ${x.f ? 'ji' : 'ho'} odvezeš, jak máš slíbeno.`
                  : st
                    ? 'Stůně, nikam nemůže.'
                    : jdou.has(x.id)
                      ? 'Půjde. Kliknutím zůstane doma.'
                      : 'Kliknutím půjde taky.',
                (Object.entries(x.dov || {}) as [Dov, number][])
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 3)
                  .map(([d, v]) => [DOVCS[d], Math.round(v)])
              )}>${por(x.por, true)}</button>`;
            }).join('')}</div><div class="vpt">${(Object.keys(VYPRAVY) as TypV[])
              .map(t => {
                const Y = VYPRAVY[t],
                  n = P.length ? nebezpeci(c, t, P) : 0;
                return `<button data-vt="${t}" ${P.length ? '' : 'disabled'} ${T(
                  Y.cs,
                  Y.t,
                  [
                    ['přinesou', Y.co],
                    ['trvá', dni(Y.dni)],
                    ['rozhoduje', DOVCS[Y.dov].toLowerCase()],
                    ...(P.length
                      ? ([
                          ['nebezpečí', n + ' %', n > 25 ? -1 : 0],
                          ['jídlo s sebou', P.length * Y.dni + '×']
                        ] as [string, string, number?][])
                      : [])
                  ],
                  P.length ? 'Víc lidí a lepší výbava nebezpečí srazí.' : 'Nejdřív nahoře vyber, kdo půjde.'
                )}>${ic(Y.ic)}<b>${Y.cs}</b><small class="${n > 25 ? 'zle' : ''}">${P.length ? `riziko ${n} %` : Y.co}</small></button>`;
              })
              .join('')}</div>`
          : ''
      }</div>`;
    },
    vhodne = (sl: Slot) =>
      zas()
        .flat()
        .filter(s => it(s).slot === sl)
        // zamčené až na konec, ať nezakryjí to, co se dát dá
        .sort((a, b) => +jeZam(a) - +jeZam(b) || it(b).val - it(a).val)
        .slice(0, 12),
    /** Sundanou věc odloží tam, kam patří; do plného vlaku se už nevejde, tak zůstane hráči v batohu. */
    odloz = (L: St[], s: St) => {
      const plno = L === S.store && vejde('sklad', s.i) < 1;
      add(plno ? S.inv : L, s);
      if (plno) ui.toast(`Vlak je plný, ${it(s).cs} je v batohu`, 'bag');
    },
    /** Oblékne člověku věc z hromádky; co měl, jde do skladu. */
    oblec = (q: Crew, sl: Slot, s: St, z: St[]): boolean => {
      const y = take(z, s, 1);
      if (!y) return false;
      const o = (q.eq ||= {})[sl];
      if (o) odloz(kam(q), o);
      else if (!(q.obl ||= []).includes(sl)) {
        // první kousek na každé místo potěší, převlékání už ne
        q.obl.push(sl);
        q.ver = clamp((q.ver ?? 50) + 6, 0, 100);
      }
      q.eq[sl] = y;
      return true;
    },
    /** To nejlepší ze skladu na každé místo. Zamčené a pojmenované věci nechá být. */
    vyzbroj = (q: Crew): number => {
      let n = 0;
      if (!usklad()) return 0;
      for (const [sl] of SLOTY) {
        const s = S.store.filter(s => it(s).slot === sl && !jeZam(s) && !s.jm).sort((a, b) => score(b) - score(a))[0],
          o = q.eq?.[sl];
        if (s && (!o || score(s) > score(o) + 0.4) && oblec(q, sl, s, S.store)) n++;
      }
      return n;
    },
    prani = (q: Crew): string => {
      const k = S.lide[q.id];
      if (!k || !k.prani || k.prani === 'prace') return '';
      const u = ukolOd(k.id),
        p = k.prani,
        // co chce, stojí na kartě celé, ne až ve vysvětlivce tlačítka
        radek = (cs: string, tl: string) =>
          `<div class="prn">${ic(PRN[p].ic)}<p><b>${veta(PRN[p].cs, k.f)}</b><span>${cs}</span></p><em ${T('Věrnost', 'O tolik víc ti bude věřit, až to splníš.')}>${ic('heart')}+25</em>${tl}</div>`;
      if (u && !u.hot) {
        const n = u.mesto === S.city ? kamByt(ui, u.key) : null;
        return radek(
          `Slíbeno: ${ukolCs(u)}${u.kde ? ' · ' + u.kde : ''}`,
          `<button class="bt" data-c="kam" ${n ? T(n.cs, n.t) : T('Zápisník', 'Všechny sliby a kam vedou.')}>${ic(n ? n.ic : 'note')}${n ? n.cs : 'Zápisník'}</button>`
        );
      }
      if (u?.hot) return radek(ukolCs(u), `<button class="bt g" data-c="hotovo">${ic('check')}Je to hotové</button>`);
      const vec = p === 'vec' || p === 'lek' ? k.pn! : p === 'spolecnost' ? 'caj' : '',
        dluh = p === 'dluh',
        // hrob se kope venku: bez náčiní to nejde
        kop = p !== 'hrob' || ['krumpac', 'lopatka'].some(i => [...S.inv, ...S.store, ...Object.values(S.eq)].some(x => x?.i === i)),
        mam = vec ? zRuky(zas(), vec) : 0,
        drzi = vec ? proNedam(zas(), vec) : '',
        // dluh se zaplatí a hrob vykope i bez něj, čaj ani slib ne
        pryc = p === 'dluh' || p === 'hrob' ? '' : daleko(q),
        ma = vec ? mam > 0 : dluh ? S.rub >= +k.pn! : kop,
        jm = dluh ? `Zaplatit ${k.pn} ₽` : p === 'hrob' ? 'Vykopat hrob' : 'Slíbit';
      const chce = p === 'spolecnost' ? 'Posadit se spolu u čaje. ' : `Chce: ${it(vec || 'caj').cs.toLowerCase()}. `;
      if (pryc)
        return radek(
          vec ? chce : praniJak(k),
          `<button class="bt" disabled ${T(vec ? 'Dát' : jm, '', [], pryc + (q.vyp ? '. Počká to, až se vrátí.' : '. Vyřídíš to tam.'))}>${ic(q.vyp ? 'kompas' : 'home')}${q.vyp ? 'Až se vrátí' : 'Až doma'}</button>`
        );
      if (vec && !ma)
        return radek(
          chce +
            (drzi
              ? drzi[0].toUpperCase() + drzi.slice(1) + '.'
              : usklad()
                ? 'Nemáš to u sebe ani ve skladu.'
                : volne(S.store, vec)
                  ? 'U sebe to nemáš, leží doma ve skladu.'
                  : 'Nemáš to u sebe.'),
          `<button class="bt" data-c="sehnat" data-v="${vec}" ${T('Kde sehnat', `${it(vec).cs}: kde se dá najít, koupit nebo vyrobit.`)}>${ic('search')}Kde sehnat</button>`
        );
      if (vec)
        return radek(
          `${chce}Máš to.`,
          `<button class="bt g" data-c="prani" ${T('Dát', 'Ubude ti jeden kus.', [['zbude', mam - 1]])}><span class="it s" style="width:30px;height:30px;margin:-4px 0">${im(vec)}</span>Dát: ${it(vec).cs}</button>`
        );
      return radek(
        dluh ? `Dluží ${k.pn} ₽. ${praniJak(k)}` : praniJak(k),
        `<button class="bt" data-c="prani" ${ma ? '' : 'disabled'} ${T(
          jm,
          dluh ? 'Zaplatíš to hned ze svého.' : p === 'hrob' ? 'Zabere to hodinu a půl a unaví.' : 'Zapíše se to do zápisníku a na mapě uvidíš kam.',
          [],
          ma ? undefined : dluh ? `Nemáš ${k.pn} ₽.` : 'Chybí lopatka nebo krumpáč.'
        )}>${ic(dluh ? 'coin' : p === 'hrob' ? 'hrob' : 'heart')}${jm}</button>`
      );
    };
  host.onclick = ev => {
    const t = ev.target as HTMLElement,
      f = (s: string) => t.closest(s) as HTMLElement | null;
    let x = f('[data-l]');
    ev.stopPropagation();
    const q = L()[i];
    if (x) {
      i = +x.dataset.l!;
      slot = '';
      pryc = false;
      audio.sfx('paper', { vol: 0.35 });
      return draw();
    }
    if (!q) return;
    if ((x = f('[data-a^="rz:"]'))) {
      nastavRozkaz(x.dataset.a!.slice(3) as Rozkaz);
      audio.sfx('click');
      return draw();
    }
    if ((x = f('[data-vj]'))) {
      const id = x.dataset.vj!;
      if (jdou.has(id)) jdou.delete(id);
      else if (jdou.size < 3) jdou.add(id);
      else ui.toast('Nejvýš tři', 'people', -1);
      audio.sfx('click');
      return draw();
    }
    if ((x = f('[data-vt]'))) {
      const z = vysli(
        G as any,
        x.dataset.vt as TypV,
        c.crew.filter(y => jdou.has(y.id) && !y.vyp)
      );
      if (z) return ui.toast(z, 'x', -1);
      jdou.clear();
      G.oblecParty?.();
      audio.sfx('door');
      ui.toast('Vyrazili', 'kompas', 1);
      return draw();
    }
    if (f('.gr .it[data-k]') || f('[data-s]') || f('[data-vyzb="jeden"]')) {
      const z = daleko(q);
      if (z) {
        slot = '';
        ui.toast(z + (q.vyp === 'pan' ? '' : q.vyp ? ', výbavu má s sebou' : '. Výbavu změníš tam'), 'people', -1);
        return draw();
      }
    }
    if ((x = f('.gr .it[data-k]')) && slot) {
      const s = vhodne(slot)[+x.dataset.k!.slice(1)],
        z = zas().find(z => z.includes(s));
      if (s && jeZam(s)) return ui.toast('Je to zamčené. Odemkneš v batohu', 'zamek', -1);
      if (s && z && oblec(q, slot, s, z)) {
        audio.sfx('loot');
        G.oblecParty?.();
      }
      slot = '';
      return draw();
    }
    if ((x = f('[data-vyzb]'))) {
      const n = (x.dataset.vyzb === 'vse' ? L().filter(y => !daleko(y)) : [q]).reduce((a, y) => a + vyzbroj(y), 0);
      ui.toast(n ? `Vyměněno kusů: ${n}` : 'Nic lepšího ve skladu není', 'armor', n ? 1 : 0);
      if (n) {
        audio.sfx('loot');
        G.oblecParty?.();
        G.save();
      }
      slot = '';
      return draw();
    }
    if ((x = f('[data-s]'))) {
      const sl = x.dataset.s as Slot;
      if (slot === sl && q.eq?.[sl]) {
        odloz(kam(q), q.eq[sl]!);
        delete q.eq[sl];
        slot = '';
        G.oblecParty?.();
      } else slot = slot === sl ? '' : sl;
      audio.sfx('click');
      return draw();
    }
    if ((x = f('[data-c="zpet"]'))) {
      const k = kdoDrzi(q.id);
      ui.close();
      return void (k && zpetOkno(G as any, k, q.id));
    }
    if ((x = f('[data-c]'))) {
      if ((x as HTMLButtonElement).disabled) return;
      const a = x.dataset.c;
      if (a === 'osetri') {
        const z = osetri(G, q);
        if (z) ui.toast(`${q.name.split(' ')[0]}: ${z}`, 'bandage', 1);
      } else if (a === 'ven') {
        if (vem(q)) {
          audio.sfx('door', { vol: 0.5 });
          G.oblecParty?.();
          i = L().indexOf(q);
        }
      } else if (a === 'pryc') {
        if (q.vyp || manzel(q)?.vyp) return;
        if (!pryc) {
          pryc = true;
          return draw();
        }
        pryc = false;
        // manželé jdou spolu; co na sobě mají od hráče, to mu nechají
        const kde = new Map([q, manzel(q)].filter(Boolean).map(y => [y!, kam(y!)]));
        for (const y of odejde(q, 0)) {
          if (S.lide[y.id]) pamatuj(S.lide[y.id], 'nechal');
          for (const s of Object.values(y.eq || {})) if (s) odloz(kde.get(y)!, s as St);
        }
        srovnejVypravy();
        G.oblecParty?.();
      } else if (a === 'kam') {
        const u = ukolOd(q.id),
          n = u && u.mesto === S.city ? kamByt(ui, u.key) : null;
        return n ? n.f() : ui.zapisnik('ukoly');
      } else if (a === 'sehnat') {
        return ui.zapisnik('veci', x.dataset.v);
      } else if (a === 'prani' || a === 'hotovo') {
        const k = S.lide[q.id],
          u = ukolOd(k.id);
        // odevzdaný úkol si vzpomínku zapíše sám
        const zapsal = a === 'hotovo' && !!u;
        if (zapsal) hotovyUkol(u!);
        else if (['vec', 'lek'].includes(k.prani!)) {
          // bez předané věci žádná věrnost
          if (daleko(q) || !zRuky(zas(), k.pn!) || !zaplat(zas(), [[k.pn!, 1]])) return draw();
          if (k.prani === 'lek') vylec(k);
          k.prani = k.pn = undefined;
        } else if (k.prani === 'spolecnost') {
          if (daleko(q) || !zRuky(zas(), 'caj') || !zaplat(zas(), [['caj', 1]])) return draw();
          G.pass(30);
          k.prani = undefined;
        } else if (k.prani === 'dluh') {
          if (S.rub < +k.pn!) return draw();
          S.rub -= +k.pn!;
          k.prani = k.pn = undefined;
        } else if (k.prani === 'hrob') {
          // krumpáč se půjčí ze skladu
          if (!['krumpac', 'lopatka'].some(i => [...S.inv, ...S.store, ...Object.values(S.eq)].some(s => s?.i === i))) {
            ui.toast('Chybí lopatka nebo krumpáč', 'hrob', -1);
            return;
          }
          G.pass(90);
          S.nrg = clamp(S.nrg - 14, 0, 100);
          k.prani = undefined;
        } else {
          if (!daleko(q)) slib(G, k);
          return draw();
        }
        q.prani = q.pn = undefined;
        q.ver = clamp((q.ver ?? 50) + 25, 0, 100);
        q.mood = Math.min(3, q.mood + 1.2);
        // splněná prosba je splněná prosba, ať se vyřídí v rozhovoru, nebo tady
        if (!zapsal) (pamatuj(k, 'splnil'), stat('prosby'));
        audio.sfx('level_up', { vol: 0.5 });
        ui.toast(q.name.split(' ')[0] + ': věrnost +25', 'heart', 1);
      }
      G.save();
      ui.hud();
      draw();
    }
  };
  draw();
}
