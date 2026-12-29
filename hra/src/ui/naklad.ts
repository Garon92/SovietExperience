// Náklad vlaku nebo auta: vlevo sklad, batoh a co tu ještě stojí, vpravo vozidlo. Klik přesune celou hromádku, pravé tlačítko po kusech.
// Nahoře je vidět, na kolik kilometrů a dní stačí palivo, jídlo a koleje, a jedním tlačítkem se doplní.
import type { Ui } from './ui';
import { S, it, jeZam, val, type St } from '../core/state';
import { mn } from '../core/rod';
import { audio } from '../audio/audio';
import { AUT } from '../data/auta';
import { DRUHY_V, jeDruh, poradiD, type DruhV } from '../data/druhy';
import { SYROVE } from '../data/items';
import { davkaZ, dopln, jeTu, kVylozeniN, nakK, skladTu, syroveV, variVlak, vedleN, vydrzi, vyloz, type Zasoba } from '../game/naklad';
import * as O from '../game/obchod';
import type { Auto, Kam } from '../game/obchod';
import { drz } from './drz';
import { castka } from './platba';
import { dni, ic, im, itm, zamek } from './kit';
import { T } from './rozhovor';

export const NKLCSS = `
.nkl{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:10px;min-height:0;height:100%}.nkl .nkzb{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:9px}
.nkl .zs{display:grid;grid-template-columns:52px 1fr auto;gap:0 12px;align-items:center;padding:8px 10px 8px 8px;border-radius:4px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3)}.nkl .zs .im{width:52px;height:52px;grid-row:1/3}.nkl .zs>.i{font-size:34px;color:var(--t2);grid-row:1/3;justify-self:center}.nkl .zs b{font:400 21px/1.05 'Russo One';color:var(--t1);align-self:end}.nkl .zs b.z{color:var(--zle)}.nkl .zs small{font:15px 'PT Sans Narrow';color:var(--t2);grid-column:2;align-self:start}.nkl .zs .bt{grid-column:3;grid-row:1/3;min-height:38px;padding:4px 12px}
.nkl .nkp{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:10px;min-height:0}.nkl .nks{display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;gap:8px;min-height:0;min-width:0;padding:10px 12px;border-radius:4px;background:linear-gradient(#0c0c09,#14130e);box-shadow:inset 0 0 0 1px var(--l2)}
.nkl .nkh{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-height:38px}.nkl .nkh h3{margin:0;font-size:19px;display:flex;gap:8px;align-items:center;color:var(--t1)}.nkl .nkh h3 .i{color:var(--zar)}.nkl .nkh .tb{min-height:36px}.nkl .nkh .bt{min-height:36px;padding:4px 13px}.nkl .nkh>u{flex:1}.nkl .dru{display:flex;gap:3px}.nkl .dru button{width:32px;height:32px;border-radius:3px;display:grid;place-items:center;font-size:18px;color:var(--t3)}.nkl .dru button:hover{color:var(--t1)}.nkl .dru button.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.nkl .dru button:disabled{opacity:.25}
.nkl .nkmr{overflow:auto;scrollbar-gutter:stable;display:grid;grid-template-columns:repeat(auto-fill,66px);gap:6px;align-content:start;padding:3px;scrollbar-width:thin;scrollbar-color:#8a764a transparent}.nkl .nkmr .it{width:66px;height:66px;cursor:pointer}.nkl .nkmr p{grid-column:1/-1;margin:14px 4px;font:16px 'PT Sans Narrow';color:var(--t3)}
.nkl .nkv{position:relative;height:23px;border-radius:3px;background:var(--p0);box-shadow:inset 0 0 0 1px var(--l2);overflow:hidden}.nkl .nkv i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#c08f3c,#7d5a22)}.nkl .nkv i.p{background:linear-gradient(#e08a4a,#a3301c)}.nkl .nkv span{position:absolute;inset:0;text-align:center;font:14px/23px 'Russo One';color:var(--t0);text-shadow:0 1px 2px #000}
.nkl .nkv.c{margin-top:5px}.nkl .nkv.c i{background:linear-gradient(#6f93a8,#35566a)}.nkl .nkd{display:flex;align-items:center;gap:12px;font:16px 'PT Sans Narrow';color:var(--t3);min-height:36px}.nkl .nkd u{flex:1;text-decoration:none}
.nkw{width:min(1160px,calc(var(--vw)*94));height:min(calc(var(--vh)*86),740px);display:grid;grid-template-rows:auto minmax(0,1fr);gap:10px}.nkw .plate{margin:0}
@media(max-width:860px),(max-height:520px){.nkl{height:auto;grid-template-rows:none}.nkl .nkp{grid-template-columns:1fr}.nkl .nkmr{max-height:42vh}.nkw{height:auto;max-height:calc(var(--vh)*90);overflow:auto}}
`;
const km = (n: number) => (n === Infinity ? '–' : `${O.cz(Math.floor(n / 10) * 10)} km`);
/** Kolik beden má nejvýš a kolik je plno, i s palivem, které za jízdy ještě drží místo. */
const plno = (a: Auto): [number, number] => [O.zabira(a) + (a.nak === S.store ? O.nespaleno() : 0), O.kapacita(a)];

/** Ukazatel cisteren: benzín a voda jdou napřed do nich. */
function cist(a: Auto): string {
  const c = O.vCisterne(a);
  // za jízdy v nich drží místo i to, co na cestu ještě neshořelo
  if (a.nak === S.store) c.je += O.stranouVCisterne();
  return c.max
    ? `<div class="nkv c" ${T('Cisterna', 'Benzín, nafta a voda se lijí napřed sem a mezi bednami místo neberou.')}><i style="width:${((c.je / c.max) * 100).toFixed(1)}%"></i><span>cisterna ${O.beden(c.je).replace(/ .*/, '')} z ${c.max}</span></div>`
    : '';
}
/** Náklad jednoho vozidla do okna: kreslí se kamkoliv, `kresli` překreslí celé okno kolem. */
export function nakladVozu(ui: Ui, a: Auto, kresli: () => void) {
  const G = ui.G;
  let vlevo: Kam | '' = '',
    druh: DruhV | '' = '';
  const L: Record<'L' | 'V', St[]> = { L: [], V: [] },
    kolej = AUT[a.t].kudy === 'koleje',
    hotovo = () => {
      ui.hud();
      G.save();
      kresli();
    },
    mista = () => (jeTu(a) ? vedleN(a) : []),
    jmK = (k: Kam) => (k === 'mesto' ? 'Sklad' : O.kamJm(k)),
    icK = (k: Kam) => (k === 'batoh' ? 'bag' : k === 'sklad' || k === 'mesto' ? 'sklad' : AUT[(S.auta as Auto[]).find(x => x.id === k)!.t].ic),
    razeni = (x: St, y: St) => poradiD(x.i) - poradiD(y.i) || it(x).val - it(y).val || (y.q || 0) - (x.q || 0) || y.n - x.n;
  const zasoba = (z: Zasoba): string => {
    const D = davkaZ(a, z),
      m = vydrzi(a, z),
      nic = !jeTu(a) || D.every(q => !q[2]) || (z === 'trat' && D.some(q => !q[2] && !(q[0] === 'ocel' && D.some(x => x[0] === 'kolej')))),
      syr =
        z === 'jidlo' && kolej && !variVlak(a) && (syroveV(a) || mista().some(k => O.nakladK(k).some(s => SYROVE.has(s.i))))
          ? ' Syrové se samo nesní, k tomu musí být ve voze uhlí nebo dřevo do kamen.'
          : '',
      malo = m < (z === 'jidlo' ? 1 : 100),
      [ob, cis, pod, kol, tip] =
        z === 'pal'
          ? [
              im(D[0][0]),
              km(m),
              `${it(D[0][0]).cs.toLowerCase()}, na kolik to ujede`,
              '500 km',
              `Naloží palivo na dalších pět set kilometrů${D[1] ? `. Co chybí, doplní ${it(D[1][0]).cs.toLowerCase()}` : '.'}`
            ]
          : z === 'jidlo'
            ? [
                ic('food'),
                m < 0.05 ? 'nic' : dni(Math.floor(m)).replace(/^0 dní$/, 'necelý den'),
                S.parta.length ? `jídlo pro tebe a ${mn(S.parta.length, 'parťáka', 'parťáky', 'parťáků')}` : 'jídlo pro tebe',
                '3 dny',
                'Naloží jídlo na další tři dny, nejdřív to levné.' + syr
              ]
            : [ic('kolej'), km(m), 'tolik rozbité trati spravíš', '100 km', 'Naloží, co na dalších sto kilometrů trati ještě chybí.'];
    return `<div class="zs">${ob}<b class="${malo && z !== 'trat' ? 'z' : ''}">${cis}</b><small>${pod}</small><button class="bt" data-nd="${z}" ${nic ? 'disabled' : ''} ${T(
      '+ ' + kol,
      nic ? 'Není z čeho: ve skladu ani v ostatních vozech nic takového není.' + (z === 'jidlo' ? syr : '') : tip,
      D.filter(q => q[0]).map(([i, n, je]) => [it(i).cs.toLowerCase(), `${n} z ${je}`, je < n ? -1 : 0] as [string, string, number])
    )}>+ ${kol}</button></div>`;
  };
  const kus = (p: 'L' | 'V', k: Kam, hl: string, dole: string): string => {
    L[p] = O.nakladK(k)
      .filter(s => p === 'V' || jeDruh(s.i, druh))
      .sort(razeni);
    return `<div class="nks" data-np="${p}"><div class="nkh">${hl}</div><div class="nkmr">${
      L[p].map((s, i) => itm(s, p + ':' + i, '', zamek(s))).join('') ||
      `<p>${p === 'L' && druh ? 'Nic takového tu není.' : p === 'V' ? 'Prázdno. Klikni vlevo na to, co má jet s tebou.' : 'Prázdno.'}</p>`
    }</div>${dole}</div>`;
  };
  const html = (): string => {
    const M = mista();
    if (!vlevo || !M.includes(vlevo)) vlevo = M[0] || '';
    const [n, m] = plno(a),
      sk = skladTu(a),
      kv = kVylozeniN(a),
      jede = !!S.vlak?.j,
      cena = Math.round(a.nak.reduce((x, s) => x + val(s), 0)),
      dru = `<span class="dru">${DRUHY_V.map(([d, cs, i]) => `<button data-nc="${d}" class="${druh === d ? 'on' : ''}" ${vlevo && O.nakladK(vlevo).some(s => jeDruh(s.i, d)) ? '' : 'disabled'} ${T(cs, druh === d ? 'Klik: zase všechno.' : 'Ukáže jen tohle.')}>${ic(i)}</button>`).join('')}</span>`,
      kg = O.nakladK(vlevo || 'batoh').length;
    return `<div class="nkl"><div class="nkzb">${AUT[a.t].pali ? zasoba('pal') : ''}${zasoba('jidlo')}${kolej ? zasoba('trat') : ''}</div>
    <div class="nkp">${
      vlevo
        ? kus(
            'L',
            vlevo,
            `${M.map(k => `<button class="tb ${k === vlevo ? 'on' : ''}" data-nm="${k}">${ic(icK(k))}${jmK(k)}</button>`).join('')}<u></u>${dru}`,
            `<div class="nkv"><span>${mn(kg, 'druh', 'druhy', 'druhů')}</span></div>`
          )
        : `<div class="nks"><div class="nkh"></div><div class="nkmr"><p>Vozidlo stojí jinde. Nakládat jde, jen když jsi u něj.</p></div><i></i></div>`
    }${kus(
      'V',
      nakK(a),
      `<h3>${ic(AUT[a.t].ic)}${O.autoJm(a)}</h3><u></u>${
        sk
          ? `<button class="bt" data-nv ${kv && !jede ? '' : 'disabled'} ${T('Vyložit do skladu', jede ? 'Vlak jede.' : kv ? 'Palivo, jídlo a zamčené věci zůstanou naložené.' : 'Kromě paliva a jídla tu nic není.', kv ? [['vyloží se', kv + '×']] : [])}>${ic('sklad')}Vyložit</button>`
          : ''
      }`,
      `<div class="nkv" ${T(
        'Náklad',
        `Bedna je patnáct uhlí, deset ryb nebo pět lékárniček.${kolej ? ' Služební a nákladní vagony místa přidají.' : ''}`,
        [
          ['naloženo', O.beden(n)],
          ['uveze', O.beden(m)],
          ['hodnota', castka(cena)]
        ]
      )}><i class="${n > m + 0.01 ? 'p' : ''}" style="width:${Math.min(100, (n / Math.max(1, m)) * 100).toFixed(1)}%"></i><span>${O.beden(n)} z ${O.beden(m).replace(/ .*/, '')}</span></div>${cist(a)}`
    )}</div>
    <div class="nkd"><u>Klik přesune celou hromádku, pravé tlačítko po kusech.</u><button class="tb ${S.vylV ? 'on' : ''}" data-na ${T('Doma vykládat samo', 'Kdykoliv s ním přijedeš domů, všechno kromě paliva, jídla a zamčených věcí jde samo do skladu.', [['teď', S.vylV ? 'zapnuté' : 'vypnuté']])}>${ic('home')}Doma vykládat samo</button></div></div>`;
  };
  /** Přesune z jedné strany na druhou nejvýš n kusů. */
  const dej = (p: 'L' | 'V', s: St, n: number, ticho = false): number => {
    if (!vlevo || !jeTu(a)) return 0;
    const z = p === 'L' ? vlevo : nakK(a),
      kam = p === 'L' ? nakK(a) : vlevo;
    if (z === 'batoh' && jeZam(s)) return (ticho || ui.toast('Je to zamčené', 'zamek', -1), 0);
    if ((z === 'mesto' || kam === 'mesto') && S.vlak?.j) return 0;
    const m = O.presunVec(z, kam, s, n);
    if (!m && !ticho) {
      audio.sfx('locked', { vol: 0.5 });
      ui.toast(
        kam === 'batoh' ? 'Batoh je plný, víc neuneseš' : `${AUT[a.t].kudy === 'koleje' ? 'Do vlaku' : 'Do vozu'} se víc nevejde`,
        'crate',
        -1
      );
    }
    return m;
  };
  const naKusu = (ev: Event): ['L' | 'V', St] | null => {
    const e = (ev.target as HTMLElement).closest<HTMLElement>('.nkmr .it');
    if (!e) return null;
    const [p, i] = e.dataset.k!.split(':') as ['L' | 'V', string],
      s = L[p][+i];
    return s ? [p, s] : null;
  };
  return {
    html,
    /** Kliknutí v nákladu; pravda = bylo to tady. */
    klik(ev: Event): boolean {
      const b = (ev.target as HTMLElement).closest('button') as HTMLButtonElement | null,
        q = b?.dataset,
        k = naKusu(ev);
      if (k) {
        const n = k[1].n,
          m = dej(k[0], k[1], n);
        if (m) audio.sfx('loot', { vol: 0.5 });
        if (m && m < n) ui.toast(`Vešlo se jen ${m}×`, 'crate', -1);
        hotovo();
        return true;
      }
      if (!b || !q || b.disabled) return false;
      if (q.nm) vlevo = q.nm;
      else if (q.nc !== undefined) druh = druh === q.nc ? '' : (q.nc as DruhV);
      else if (q.nd) {
        const m = dopln(a, q.nd as Zasoba);
        audio.sfx(m ? 'loot' : 'locked', { vol: 0.6 });
        if (!m) ui.toast('Víc se nevejde', 'crate', -1);
        else hotovo();
        return true;
      } else if (q.nv !== undefined) {
        const m = vyloz(a);
        audio.sfx('loot');
        ui.toast(`Vyloženo do skladu ${m}×`, 'sklad', 1);
        hotovo();
        return true;
      } else if (q.na !== undefined) {
        if (S.vylV) delete S.vylV;
        else S.vylV = 1;
        G.save();
      } else return false;
      audio.sfx('click', { vol: 0.5 });
      kresli();
      return true;
    },
    /** Držené pravé tlačítko: po kusech, dokud ho hráč nepustí. */
    drz(e: HTMLElement) {
      drz(
        e,
        ev => {
          const k = naKusu(ev);
          return k && ((n: number) => (k[1].n > 0 && L[k[0]].includes(k[1]) ? dej(k[0], k[1], n) : 0));
        },
        m => {
          if (m) audio.sfx('loot', { vol: 0.4 });
          hotovo();
        }
      );
    }
  };
}
/** Samostatné okno pro auto, saně nebo drezínu. */
export function nakladOkno(ui: Ui, a: Auto) {
  const e = ui.win('naklad', '<div class="nkw"></div>').firstElementChild as HTMLElement,
    N = nakladVozu(ui, a, () => kresli());
  const kresli = () => {
    if (!e.isConnected && e.innerHTML) return;
    const sc = [...e.querySelectorAll('.nkmr')].map(x => x.scrollTop);
    e.innerHTML = `<div class="plate">${ic(AUT[a.t].ic)}<b>${O.autoJm(a).toUpperCase()}</b></div>${N.html()}`;
    [...e.querySelectorAll('.nkmr')].forEach((x, i) => (x.scrollTop = sc[i] || 0));
  };
  kresli();
  N.drz(e);
  e.addEventListener('click', ev => void N.klik(ev));
}
