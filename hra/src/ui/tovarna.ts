// Okna továrny: strom výzkumu a hala ve vchodě.
import { KRAJ } from '../data/kraje';
import { KRAJOVA } from '../data/krajove';
import { mistNaPatre, rukyHal, type NaPatre } from '../game/obyvatele';
import type { Ui } from './ui';
import { S, has, hour, it, add, mk, type Hala } from '../core/state';
import { stojiVTme } from '../game/vliv';
import { htmlKdy, klikRizeni, slovyR, type Rozklik } from './rizeni';
import { VYZKUM, UZEL, VETVE, STAVBY, HALA, VYKRESY, Uzel } from '../data/vyroba';
import {
  barvy,
  cesta,
  cil,
  davek,
  hotovoD,
  maVyz,
  otevreny,
  predrad,
  slepeBarvy,
  sNim,
  stupenN,
  vratFrontu,
  vyndej,
  zacni,
  zarad,
  cekaVec
} from '../game/vyzkum';
import { trva } from './cas';
import { STOJI_TMA } from './stroj';
import { setri, skl, vKrabici } from '../game/yard';
import { ic, im, por, obr, prekresli } from './kit';
import { coChybi, mas } from './zdroje';
import { mn } from '../core/rod';
import { T } from './rozhovor';
import { audio } from '../audio/audio';
import { thumbs } from '../world/yardview';
import * as tov from '../game/tovarna';
export const TOVCSS = `
.vz{width:min(1340px,calc(100vw - 50px));display:flex;flex-direction:column;gap:9px}.vz .hl{display:flex;gap:14px;align-items:center}.vz .hl small{font:15px 'PT Mono';color:var(--t2);margin:0 54px 0 auto}.vz .zas{display:flex;gap:4px;margin-left:10px}.vz .zas span{display:flex;align-items:center;gap:3px;font:15px 'PT Sans Narrow';font-weight:700;color:var(--t1);padding:0 9px 0 3px;height:30px;border-radius:3px;background:var(--p2);box-shadow:inset 0 0 0 1px var(--l2)}.vz .zas .im{width:28px;height:28px}.vz .zas .no{color:var(--t3)}.vz .zas .no .im{opacity:.5}
.vz .ted{display:flex;flex-wrap:wrap;align-items:center;gap:14px;padding:9px 14px;border-radius:4px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1);min-height:74px}.vz .ted>i{width:62px;height:56px;flex:none;background:center/contain no-repeat;display:flex;align-items:center;justify-content:center;font-size:40px;color:var(--t2)}.vz .ted>div:nth-child(2){flex:1;min-width:150px}.vz .ted b{font:19px 'Russo One';font-weight:400}.vz .ted p{margin:1px 0 5px;font:15px 'PT Sans Narrow';color:var(--t2)}.vz .vbar{height:10px;border-radius:5px;background:var(--p1);box-shadow:inset 0 0 0 1px var(--l2);overflow:hidden}.vz .vbar i{display:block;height:100%;background:linear-gradient(90deg,#9a7a28,#ffd062)}.vz .cis{display:flex;flex-direction:column;gap:3px;font:15px 'PT Mono';white-space:nowrap}.vz .cis .no{color:var(--zle)}.vz .ted .bar{display:flex;gap:7px;background:none;box-shadow:none}.vz .ted .c1{color:var(--t1);display:flex;align-items:center;font:16px 'Russo One'}.vz .ted .c1.no{color:var(--zle)}.vz .ted .c1 .im{width:36px;height:36px}.vz .ted .bt .im{width:28px;height:28px;margin:-6px 0}.vz .vfr{display:grid;justify-items:center;gap:3px;font:14px 'PT Sans Narrow';color:var(--t2);white-space:nowrap;cursor:help}.vz .vfr b{min-width:30px;height:30px;border-radius:15px;background:#6b4a1c;box-shadow:inset 0 0 0 1px #e0b64c;color:var(--t1);font:16px/30px 'Russo One';font-weight:400;text-align:center}
.vz .vs{position:relative;display:grid;grid-template-columns:96px repeat(8,1fr);gap:9px 15px;padding:12px;border-radius:4px;background:radial-gradient(circle at 60% 20%,var(--p4),var(--p2) 80%);box-shadow:inset 0 0 0 1px var(--l2);max-height:calc(100vh - 262px);overflow:auto}
.vz .vs svg.spj{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}.vz .rd{display:flex;align-items:center;gap:6px;font:15px 'Russo One';color:var(--t2)}.vz .rd svg{font-size:23px;flex:none}
.vz .uz{position:relative;z-index:1;height:74px;border-radius:4px;background:var(--p3);box-shadow:inset 0 0 0 1px var(--l2);color:var(--t1);cursor:pointer;padding:5px 6px 4px;overflow:hidden;min-width:0}.vz .uz b{display:block;font:13px 'Russo One';font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center}.vz .uz .dl{display:flex;align-items:center;gap:4px;height:48px;margin-top:1px}.vz .uz .dl>i{width:50px;height:50px;flex:none;background:center/contain no-repeat;display:flex;align-items:center;justify-content:center;color:var(--t2);font-size:31px}
.vz .uz .ce{display:flex;flex-direction:column;align-items:flex-start;gap:4px;font:16px 'PT Sans Narrow';font-weight:700;min-width:0}.vz .uz .ce u{text-decoration:none;line-height:1}.vz .uz .ce span{display:flex;gap:2px}.vz .uz .ce span i{width:9px;height:13px;border-radius:2px;box-shadow:inset 0 0 0 1px #ffffff59,0 1px 2px #0008}.vz .uz .ce svg{font-size:24px;color:var(--dobre)}.vz .uz em{position:absolute;right:4px;top:22px;min-width:20px;height:20px;border-radius:10px;background:#4d6b2a;font:13px/20px 'Russo One';font-style:normal;text-align:center}.vz .uz em.po{background:#8a5a1c}.vz .uz s{position:absolute;left:0;bottom:0;height:4px;background:#ffd062}
.vz .uz.za{opacity:.62;filter:saturate(.35)}.vz .uz.ma{background:linear-gradient(#48522e,var(--p4));box-shadow:inset 0 0 0 1px #8ea04f;cursor:default}.vz .uz.fr{box-shadow:inset 0 0 0 2px #a9773a}.vz .uz.ot{box-shadow:inset 0 0 0 1px var(--l1)}.vz .uz.jd{box-shadow:inset 0 0 0 2px #e0b64c,0 0 18px #e0a83c55;animation:vzp 1.9s ease-in-out infinite}.vz .uz:hover{filter:brightness(1.18)}
.vz .uz.cizi{background:#14130e;box-shadow:inset 0 0 0 1px var(--l2);color:var(--t3)}.vz .uz.cizi .im{width:46px;height:46px;flex:none;filter:brightness(0) drop-shadow(0 0 5px #c9a25c66) drop-shadow(0 0 1px #c9a25c88)}.vz .uz.cizi .ce{font:26px 'Russo One';font-weight:400;color:var(--t3);align-items:center;justify-content:center;flex:1}.vz .uz.cizi:hover{box-shadow:inset 0 0 0 1px var(--l1);color:var(--t1)}
.flw .vdl{padding-left:10px;border-left:1px solid var(--l2);color:var(--t2)}.prh .rp.vedl{color:var(--t2)}.prh .rp.vedl b{font-weight:400}
@keyframes vzp{50%{box-shadow:inset 0 0 0 2px #ffdc7d,0 0 26px #ffc34d88}}.vz .uz.ny{animation:vzn .9s ease-out}@keyframes vzn{0%{filter:brightness(3.4)}}
.ha{width:min(860px,calc(100vw - 50px));display:grid;grid-template-columns:190px 1fr;gap:14px}.ha .du{position:relative;border-radius:4px;background:var(--kar);display:flex;flex-direction:column-reverse;padding:12px 14px;min-height:330px;justify-content:flex-start;gap:4px}.ha .pa{height:40px;flex:none;border-radius:2px;background:var(--p4);box-shadow:inset 0 0 0 1px var(--l3);display:flex;align-items:center;gap:8px;padding:0 10px;color:var(--t3)}.ha .pa b{width:16px;font:13px 'Russo One';color:var(--t3)}.ha .pa small{white-space:nowrap}.ha .du.mal .pa{height:26px}.ha .pa.ob{color:#ffb35a}.ha .pa.ha1{background:#4f483b;color:#ffd37a}.ha .pa svg{font-size:18px}.ha .pa.nx{color:#e0b64c}.ha .pa.nx{outline:2px dashed #e0b64c;outline-offset:-2px}
.ha .hpr{display:flex;flex-direction:column;gap:10px;min-width:0}.ha .hpr>div{border-radius:3px;padding:10px 12px}.ha .vy{display:flex;flex-wrap:wrap;gap:5px}.ha .pp.ac3 .cst .c1{color:var(--dobre);text-shadow:none}.ha .pp.ac3 .cst .c1.no{color:var(--zle)}.ha .hpr>div:first-child{padding-right:44px}.ha .to{display:flex;align-items:center;gap:10px;font:17px 'Russo One'}.ha .to .c1{display:inline-flex;align-items:center}.ha .hpo{font:17px/1.35 'PT Sans Narrow';margin:0 0 8px}.ha .to small{font:15px 'PT Mono';margin-left:auto}.ha .mi{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.ha .mi .por{width:50px;height:50px;cursor:pointer;border-radius:50%}.ha .mi .por.on{box-shadow:0 0 0 3px #e0b64c}.ha .sta{font:16px 'PT Mono'}.ha .sta.no{color:var(--zle)}
@media(max-width:600px){.vz .hl{flex-wrap:wrap;padding-right:40px}.vz .hl small{margin:0}.vz .zas{flex-wrap:wrap;margin-left:0}}@media(max-width:1000px){.vz .vs{grid-template-columns:40px repeat(8,112px)}.vz .rd span{display:none}.vz .ted{flex-wrap:wrap}.ha{grid-template-columns:1fr}.ha .du{min-height:0;display:none}}
`;
/** Strom výzkumu: nahoře na čem ústavy dělají, dole všechno, co ještě jde objevit. Klik dá uzel do fronty i s tím, co mu chybí. */
const BARVA: Record<string, string> = {
  v_cerv: '#cf3a22',
  v_zel: '#2f9150',
  v_modr: '#2f6fd6',
  v_cern: '#15171a',
  v_zlat: '#e3a92c',
  v_hvez: '#7a5ad6'
};
export function vyzkumOkno(ui: Ui, kam = '') {
  const G = ui.G,
    pic = thumbs(G.e),
    e = ui.win('vyzkum', '<div class="vz"></div>').firstElementChild as HTMLElement,
    velke = (t: string) => t[0].toUpperCase() + t.slice(1),
    ikona = (u: Uzel) => (u.d[0] ? `<i style="background-image:url(${pic[u.d[0]]})"></i>` : `<i>${ic(u.ic)}</i>`),
    cena = (u: Uzel) =>
      `<u>${davek(u)}×</u><span>${barvy(u)
        .map(i => `<i style="background:${BARVA[i]}"></i>`)
        .join('')}</span>`;
  let nove = '',
    /** fronta, než z ní hráč něco vyndal */ zpet: { T?: string; F: string[]; cs: string; n: number } | null = null;
  /** Větev, ke které chybí věc z cizího kraje: vidět je jen obrys a odkud ho přivézt. */
  const neznamyUzel = (u: Uzel, r: number) => {
    const k = KRAJOVA[u.id.slice(2)],
      cs = KRAJ[k.kraj].cs;
    return `<div class="uz cizi" data-u="${u.id}" style="grid-row:${r};grid-column:${u.x + 2}" ${T(
      cs,
      'Něco odtud by doma hodně změnilo. Přivez to a uvidíš co.',
      [],
      velke(k.kde)
    )}><b>${cs}</b><div class="dl">${im(k.vec)}<span class="ce">?</span></div></div>`;
  };
  /** Co by odešlo s ním, dřív než na to hráč klikne. */
  const sebou = (id: string) => {
    const L = sNim(id).map(x => UZEL[x].cs);
    return L.length ? ` Odejde i ${L.slice(0, 4).join(', ')}${L.length > 4 ? ` a ${mn(L.length - 4, 'další', 'další', 'dalších')}` : ''}.` : '';
  };
  /** Karta nahoře: co se zkoumá, jak rychle a co k tomu chybí. */
  const nahore = () => {
    const u = cil(),
      Y = G.yard,
      ust = tov.ustavu(G),
      kresl = Y?.tally('kreslirna') || 0,
      vic = tov.najednou(G),
      vrat = zpet
        ? `<button class="bt" data-vrat="1" ${T('Vrátit frontu', `Vrátí ${zpet.n > 1 ? mn(zpet.n, 'výzkum', 'výzkumy', 'výzkumů') : zpet.cs}, kde ${zpet.n > 1 ? 'byly' : 'byl'}.`)}>${ic('undo')}Vrátit</button>`
        : '',
      dokresli =
        vic > 1
          ? `<button class="bt" data-kr="${vic}" ${T(
              tov.chybiCervene(G) > vic ? `Nakreslit ${vic} najednou` : 'Dokreslit chybějící',
              tov.chybiCervene(G) > vic ? `Chybí jich ${tov.chybiCervene(G)}. Tolik jich teď půjde.` : 'Přesně tolik, kolik k výzkumu chybí.',
              [
                ...tov.RUKA.z.map(([i, n]) => [it(i).cs, `${n * vic} (${mas(G, i)})`] as [string, string]),
                ['zabere', trva((tov.RUKA.min * vic) / 60)]
              ]
            )}>${im('v_cerv')}Nakreslit ${vic}</button>`
          : '',
      rucne = `<button class="bt" data-kr="1" ${G.can(tov.RUKA.z) ? '' : 'disabled'} ${T(
        'Nakreslit ručně',
        `Jeden červený výkres za ${tov.RUKA.min} minut.`,
        tov.RUKA.z.map(([i, n]) => [it(i).cs, `${n} (${mas(G, i)})`] as [string, string])
      )}>${im('v_cerv')}${dokresli ? 'Nakreslit 1' : 'Nakreslit ručně'}</button>${dokresli}`;
    if (!u)
      return `<div class="ted"><i>${ic('vyzkum')}</i><div><b>${ust ? 'Ústav čeká na úkol' : 'Výzkum běží v ústavu'}</b><p>${ust ? 'Klikni na uzel. Co mu chybí, zařadí se samo.' : `Výkresy dělá Kreslírna, ústav z nich udělá výzkum. ${kresl ? 'Kreslírnu už máš.' : 'Obě najdeš v záložce Věda.'}`}</p></div>${ust || kresl ? rucne : ''}</div>`;
    const n = davek(u),
      h = hotovoD(u),
      v = Y ? Y.zaMin(300).v : 0,
      R = Y ? Y.y.m.filter(m => m.k === 'ustav').map(m => Y.rt.get(m)) : [],
      pracuje = R.some(r => r && (r.us === 'jede' || r.uv)),
      ceka = R.some(r => r?.us === 'ceka'),
      // výkres, který už v ústavu leží, nechybí: jen se na něm ještě nezačalo
      chybi = ceka && barvy(u).find(i => !Y.y.m.some(m => m.k === 'ustav' && (m.in[i] || 0) >= 1)),
      lezi = !!chybi && !!skl(chybi),
      slepe = slepeBarvy(u).filter(([i]) => i === chybi || !skl(i)),
      F = S.vyzF || [];
    return `<div class="ted">${ikona(u)}<div><b>${u.cs}${u.nek ? ' ' + (stupenN(u.id) + 1) : ''}</b><p>${velke(u.h)}.</p><div class="vbar"><i style="width:${Math.min(100, (h / n) * 100)}%"></i></div></div><div class="cis"><span ${T('Hotovo', 'Dávka je po jednom výkresu od každé barvy.')}>${Math.floor(h)} z ${n}</span><span class="${pracuje ? '' : 'no'}" ${T('Tempo', 'Víc ústavů, moduly a rozhlas výzkum zrychlí. Minuty jsou skutečné, ne herní.', [['ústavů tady', String(ust)]])}>${
      !ust
        ? 'chybí Ústav'
        : !pracuje && !(ceka && !chybi)
          ? 'stojí' + (lezi ? ', výkresy leží v zásobách' : chybi ? ', chybí ' + it(chybi).cs.toLowerCase() : '')
          : v
            ? `${v.toFixed(1).replace('.', ',')} za min · ${zbyva((n - h) / v)}`
            : h
              ? 'pracuje na další dávce'
              : 'pracuje na první dávce'
    }</span></div><div class="bar">${barvy(u)
      .map(i => `<span class="c1 ${skl(i) ? '' : 'no'}" ${T(it(i).cs, odkud(i), [['v zásobách', String(skl(i))]])}>${im(i)}${skl(i)}</span>`)
      .join('')}</div>${barvy(u).includes('v_cerv') ? rucne : ''}${
      slepe.length && !F.includes(slepe[0][1])
        ? `<button class="bt" data-pred="${slepe[0][1]}" ${T(`Nejdřív ${UZEL[slepe[0][1]].cs}`, `${it(slepe[0][0]).cs} Kreslírna zatím neumí. Začne se tímhle a ${u.cs} počká hned za tím.`)}>${im(slepe[0][0])}Nejdřív ${UZEL[slepe[0][1]].cs}</button>`
        : ''
    }${lezi ? `<button class="bt" data-napl="1" ${T('Naplnit ústav', 'Odnese výkresy ze zásob do ústavu.')}>${im(chybi)}Naplnit</button>` : ''}${vrat}${F.length ? `<div class="vfr" ${T('Fronta', 'Zkoumá se samo, jedno po druhém: ' + F.map(x => UZEL[x].cs).join(', ') + '.', [], 'Klik na kartu s číslem ji vyndá.')}>ve frontě<b>${F.length}</b></div>` : ''}</div>`;
  };
  const kresli = () => {
    const L = VYZKUM.filter(u => !u.nek),
      n = L.filter(u => maVyz(u.id)).length,
      F = S.vyzF || [],
      c = cil(),
      sc = e.querySelector('.vs')?.scrollTop || 0;
    e.innerHTML = `<div class="hl"><h2>${ic('vyzkum').replace('class="i"', 'class="i" style="display:inline-block;vertical-align:-3px"')} VÝZKUM</h2><div class="zas">${VYKRESY.map(i => `<span class="${skl(i) ? '' : 'no'}" ${T(it(i).cs, odkud(i), [['v zásobách', String(skl(i))]])}>${im(i)}${skl(i)}</span>`).join('')}</div><small>${n} z ${L.length}</small></div>${nahore()}<div class="vs">${VETVE.map(
      ([v, cs, i], r) =>
        `<div class="rd" style="grid-row:${r + 1};grid-column:1">${ic(i)}<span>${cs}</span></div>` +
        VYZKUM.filter(u => u.v === v)
          .map(u => {
            if (cekaVec(u.id)) return neznamyUzel(u, r + 1);
            const ma = maVyz(u.id) && !u.nek,
              ot = otevreny(u),
              f = F.indexOf(u.id),
              st = ma ? 'ma' : c === u ? 'jd' : f >= 0 ? 'fr' : ot ? 'ot' : 'za',
              p = hotovoD(u) / davek(u);
            return `<div class="uz ${st} ${nove === u.id ? 'ny' : ''}" data-u="${u.id}" style="grid-row:${r + 1};grid-column:${u.x + 2}" ${T(
              u.cs,
              velke(u.h) + '.',
              ma
                ? []
                : [
                    ['dávek', String(davek(u))],
                    ...barvy(u).map(i => [it(i).cs, 'máš ' + skl(i)] as [string, string]),
                    ['na jednu dávku', u.t + ' s']
                  ],
              ma
                ? 'Hotovo.'
                : c === u
                  ? 'Právě se zkoumá. Klik: zrušit.' + sebou(u.id)
                  : f >= 0
                    ? `Ve frontě ${f + 1}. Klik: vyndat.${sebou(u.id)}`
                    : ot
                      ? c
                        ? 'Klik: do fronty. Shift: začít hned.'
                        : 'Klik: začít.'
                      : 'Nejdřív: ' +
                        u.po
                          .filter(p => !maVyz(p))
                          .map(p => UZEL[p].cs)
                          .join(', ') +
                        '. Klik zařadí i to.'
            )}><b>${u.cs}</b><div class="dl">${ikona(u)}<span class="ce">${ma ? ic('check') : cena(u)}</span></div>${u.nek && stupenN(u.id) ? `<em>${stupenN(u.id)}</em>` : f >= 0 ? `<em class="po">${f + 1}</em>` : ''}${!ma && p > 0 ? `<s style="width:${Math.min(100, p * 100)}%"></s>` : ''}</div>`;
          })
          .join('')
    ).join('')}<svg class="spj"></svg></div>`;
    (e.querySelector('.vs') as HTMLElement).scrollTop = sc;
    cary();
  };
  /** Spojnice mezi uzly podle toho, kde opravdu stojí. */
  const cary = () => {
    const vs = e.querySelector('.vs') as HTMLElement,
      sv = e.querySelector('svg.spj') as SVGElement,
      b0 = obr(vs),
      P = (id: string) => {
        const b = obr(vs.querySelector(`[data-u="${id}"]`)!);
        return {
          l: b.left - b0.left + vs.scrollLeft,
          r: b.right - b0.left + vs.scrollLeft,
          y: (b.top + b.bottom) / 2 - b0.top + vs.scrollTop,
          x: (b.left + b.right) / 2 - b0.left + vs.scrollLeft,
          t: b.top - b0.top + vs.scrollTop,
          d: b.bottom - b0.top + vs.scrollTop
        };
      };
    let o = '';
    for (const u of VYZKUM)
      for (const p of u.po) {
        const a = P(p),
          c = P(u.id),
          ok = maVyz(p),
          st = `fill="none" stroke="${ok ? '#b9c86a' : '#55594a'}" stroke-width="${ok ? 2.2 : 1.4}" ${ok ? '' : 'stroke-dasharray="5 5"'} opacity="${UZEL[p].v === u.v ? 0.95 : 0.4}"`;
        if (Math.abs(a.y - c.y) < 4) o += `<path d="M${a.r} ${a.y}L${c.l} ${c.y}" ${st}/>`;
        else if (c.l >= a.r - 2) {
          const m = (a.r + c.l) / 2;
          o += `<path d="M${a.r} ${a.y}C${m} ${a.y},${m} ${c.y},${c.l} ${c.y}" ${st}/>`;
        } else {
          const dolu = c.y > a.y,
            y0 = dolu ? a.d : a.t,
            y1 = dolu ? c.t : c.d,
            m = dolu ? y1 - 5 : y1 + 5;
          o += `<path d="M${a.x} ${y0}C${a.x} ${m},${c.x} ${y0},${c.x} ${y1}" ${st}/>`;
        }
      }
    // čáry smějí přetékat, samotný obrázek ale nesmí mřížku roztáhnout, jinak vyskočí posuvník
    sv.setAttribute('width', '1');
    sv.setAttribute('height', '1');
    sv.innerHTML = o;
  };
  kresli();
  if (kam) {
    const u = e.querySelector(`[data-u="${kam}"]`) as HTMLElement;
    u?.classList.add('ny');
    u?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  e.addEventListener('click', ev => {
    const t = ev.target as HTMLElement,
      kr = t.closest('[data-kr]') as HTMLButtonElement;
    if (kr) {
      if (kr.disabled) return;
      const n = +kr.dataset.kr!;
      if (tov.nakresli(G, n)) {
        // v ústavu se hodí hned
        for (const m of G.yard?.y.m || []) if (m.k === 'ustav') G.yard.naplnit(m);
        ui.toast(n > 1 ? `Hotovo ${mn(n, 'výkres', 'výkresy', 'výkresů')}` : 'Výkres hotový', 'rys', 1);
        ui.hud();
        G.checkGoals();
      }
      return kresli();
    }
    const pred = (t.closest('[data-pred]') as HTMLElement)?.dataset.pred,
      hotovo = () => {
        audio.sfx('click');
        if (G.yard) G.yard.znovu = true;
        G.save();
        kresli();
        ui.hud();
        G.checkGoals();
      };
    if (t.closest('[data-napl]')) {
      for (const m of G.yard?.y.m || []) if (m.k === 'ustav') G.yard.naplnit(m);
      return hotovo();
    }
    if (pred) {
      const cs = cil()?.cs;
      if (predrad(pred)) ui.toast(`Zkoumá se: ${cil()?.cs}${cs ? `. ${cs} počká` : ''}`, 'vyzkum', 1);
      zpet = null;
      return hotovo();
    }
    if (zpet && t.closest('[data-vrat]')) {
      vratFrontu(zpet);
      ui.toast('Fronta je, jak byla', 'undo', 1);
      zpet = null;
      return hotovo();
    }
    const id = (t.closest('[data-u]') as HTMLElement)?.dataset.u,
      u = id && UZEL[id];
    if (!u || (maVyz(id) && !u.nek)) return;
    if (cekaVec(id)) {
      ui.toast(`Do fronty to nejde. Odemkne se, až přivezeš věc, která je jen ${KRAJ[id.slice(2)].v}`, 'map', 0);
      return audio.sfx('click');
    }
    nove = id;
    if (cil() === u || S.vyzF?.includes(id)) {
      const byl = S.vyzF?.includes(id),
        pred = { T: S.vyzT, F: [...(S.vyzF || [])] },
        s = vyndej(id);
      zpet = { ...pred, cs: u.cs, n: s.length + 1 };
      ui.toast(
        `${byl ? 'Z fronty pryč' : 'Už se nezkoumá'}: ${u.cs}${s.length ? ` a ještě ${mn(s.length, 'další', 'další', 'dalších')}` : ''}`,
        'vyzkum',
        0
      );
      nove = '';
    } else if (ev.shiftKey && otevreny(u)) {
      zpet = null;
      zacni(id);
      ui.toast(`Zkoumá se: ${u.cs}`, 'vyzkum', 1);
    } else {
      zpet = null;
      const n = zarad(id);
      const f = (S.vyzF || []).indexOf(id) + 1;
      if (n)
        ui.toast(
          !f
            ? `Zkoumá se: ${u.cs}`
            : `Do fronty: ${u.cs}, ${f}. v pořadí${n > 1 ? `. S ním i ${mn(n - 1, 'výzkum', 'výzkumy', 'výzkumů')}, bez kterých to nejde` : ''}`,
          'vyzkum',
          1
        );
    }
    hotovo();
  });
}
/** Minuty do konce, stejné jako v „za min“ vedle: skutečné, když hráč stojí na dvoře. */
const zbyva = (m: number) => (m < 1 ? 'do minuty' : m < 90 ? `asi ${Math.round(m)} min` : `asi ${Math.round(m / 60)} h`);
/** Kdo který výkres kreslí. */
const odkud = (i: string) => {
  const r = STAVBY.kreslirna!.recs!.find(q => q.out === i);
  if (r?.v && !maVyz(r.v)) return `Kreslírna je začne umět, až vyzkoumáš: ${UZEL[r.v].cs}.`;
  return r
    ? 'Kreslírna: ' + r.in.map(([a, n]) => (n > 1 ? n + '× ' : '') + it(a).cs.toLowerCase()).join(', ') + '.'
    : 'Hvězdný výkres pošle jen družice.';
};
/** Hala: která patra vyrábějí, co, kdo je vede. */
/** Patro v obrázku domu: značka, slovo a co s ním bude. */
const PATRO: Record<NaPatre, [string, string, string]> = {
  hala: ['gears', 'hala', 'Tady se vyrábí. Můžeš tam vejít.'],
  moje: ['home', 'tvůj byt', 'Zůstane, jak je.'],
  lide: ['people', 'bydlí tu', 'Zůstanou, dokud pro ně není místo jinde.'],
  cizi: ['quest', 'obsazeno', 'Někdo tu na tebe čeká. Nejdřív to s ním vyřiď.'],
  '': ['', 'prázdné', 'Půjde přestavět.']
};
/** Kde hala stojí: dům a vchod. */
export const adresaHaly = (G: Ui['G'], k: string): string => {
  const [dum, vchod] = k.split('/').map(Number);
  return `Dům ${G.city.blds[dum]?.no}, vchod ${vchod + 1}`;
};
/** Co hala dělá nebo na co čeká, slovy. Stejně v jejím okně i v přehledu dvora. */
export function stavHalyCs(G: Ui['G'], k: string, h: Hala): [string, '' | 'no'] {
  const Y = G.yard,
    // stav platí pro právě vybraný výrobek, ne pro ten, na kterém dvůr naposledy stál
    stav = Y.halaRec(h) ? Y.stavHaly(k, h) : 'vyber';
  if (stav === 'vyber') return ['Vyber výrobek', 'no'];
  if (stav === 'vypnuto') return ['Čeká: ' + (h.kdy ? slovyR(h.kdy) : ''), ''];
  if (stav === 'plno') return ['Sklad je plný', 'no'];
  if (stav.startsWith('ceka')) return [setri(G.c, stav.slice(5)) || 'Chybí ' + it(stav.slice(5)).cs.toLowerCase(), 'no'];
  return !G.yspeed() && stojiVTme(G.c.id, hour()) ? [STOJI_TMA, 'no'] : ['Jede', ''];
}
export function halaOkno(ui: Ui, k: string) {
  const G = ui.G,
    adr = adresaHaly(G, k),
    e = ui.win('hala', '<div class="ha"></div>').firstElementChild as HTMLElement;
  let sig = '';
  const roz: Rozklik = {},
    blizke = (h: Hala) => {
      const R = G.yard.halaRec(h);
      return R ? [R.out, ...R.in.map(q => q[0])] : [];
    };
  const kresli = () => {
    if (!e.isConnected) return false;
    const h = G.c.haly?.[k],
      Y = G.yard,
      patra = tov.patraVchodu(G, k),
      dal = tov.dalsiPatro(G, k, patra),
      ubude = mistNaPatre(G as any, k, dal),
      c = tov.cenaPatra(h),
      R = h ? Y.halaRec(h) : undefined,
      n = Y.nets[Y.halaNet.get(k) ?? -1],
      /** sloup u vchodu stojí, ale proud do něj neteče, nebo ho je málo */ chybiKw =
        h && n ? Math.round(HALA.kw * h.n * (1 - Y.halaProud(k, h))) : 0,
      /** jak rychle jede celý dvůr: lidi, vyhláška, mráz; při zatemnění v noci nic */ dvur = G.yspeed(),
      tma = !dvur && stojiVTme(G.c.id, hour()),
      tempo = h ? Y.halaZaMin(k, h, dvur) : 0,
      st = h ? stavHalyCs(G, k, h) : ['prázdný', ''],
      ruce = rukyHal(G.c),
      ne = coChybi(i => G.count(i), c);
    const s = `<div class="du ${patra.length > 9 ? 'mal' : ''}">${patra
      .map((q, i) => {
        const na = i === dal,
          [ik, jm, cs] =
            na && q === 'lide'
              ? ['hala', 'na řadě', 'Lidé odtud mají kam jít: přestěhují se do volných bytů jinde.']
              : na
                ? ['hala', 'na řadě', 'Tohle patro se přestaví jako další.']
                : PATRO[q];
        return `<div class="pa ${q === 'hala' ? 'ha1' : q ? 'ob' : ''} ${na ? 'nx' : ''}" ${T(i ? i + '. patro' : 'Přízemí', cs)}><b>${i || 'P'}</b>${ik ? ic(ik) : ''}<small>${jm}</small></div>`;
      })
      .join(
        ''
      )}</div><div class="hpr"><div class="pp"><div class="to"><b>${adr}${h ? ` · hala, ${mn(h.n, 'patro', 'patra', 'pater')}` : ''}</b><small class="sta ${st[1]}">${st[0]}</small></div></div>${
      h
        ? `<div class="pp"><div class="vy">${tov
            .vyrobyHaly()
            .flatMap(q => Y.umim(STAVBY[q]!.recs || []).map((r, i) => ({ q, r, i })))
            .map(
              ({ q, r, i }) =>
                `<button class="it s ${h.k === q && h.rec === i ? 'sel' : ''}" data-r="${q}:${i}" ${T(it(r.out).cs, STAVBY[q]!.cs + '.', [...r.in.map(([a, m]) => [it(a).cs, `${m * vKrabici(a)}× (máš ${has(S.store, a)})`] as [string, string]), ['vyrobí', `${r.n * vKrabici(r.out)}× za ${String(r.t).replace('.', ',')} s`]])}>${im(r.out)}</button>`
            )
            .join('')}</div></div>${
            R
              ? `<div class="pp to">${R.in.map(([i, m]) => `<span class="c1 ${has(S.store, i) >= m * vKrabici(i) ? '' : 'no'}">${im(i)}${has(S.store, i)}</span>`).join('')}<b>→</b><span class="c1">${im(R.out)}${has(S.store, R.out)}</span><small ${T(
                  'Tempo',
                  'Patra krát ruce krát proud krát tempo dvora.',
                  [
                    ['pater', String(h.n)],
                    ['ruce', ruce < 1 ? `${Math.round(ruce * 100)} %, chce to víc lidí u strojů` : 'plná směna'],
                    ['proud', n && h ? Math.round(Y.halaProud(k, h) * 100) + ' %' : 'chybí sloup u vchodu'],
                    tma ? ['dvůr', 'stojí, je zatemnění', -1] : ['tempo dvora', '×' + dvur.toFixed(2).replace('.', ',')]
                  ]
                )}>${tempo.toFixed(tempo && tempo < 10 ? 1 : 0).replace('.', ',')} za min</small></div>`
              : ''
          }<div class="pp mi">${ic('people')}<span>${ruce < 1 ? `Směna není plná: ${Math.round(ruce * 100)} %. Přibudou s lidmi, kteří tu bydlí.` : 'Směna je plná.'}</span></div>${(kdy => (kdy ? `<div class="pp">${kdy}</div>` : ''))(htmlKdy(Y, h, roz, 'ri', blizke(h), { proud: true }))}`
        : `<div class="pp"><p class="hpo"><b>Nic nevyklízíš.</b> Dělníci zbourají příčky a věci z bytů odnesou do skladu. Tvůj byt zůstane a lidé o střechu nepřijdou.</p></div><div class="pp"><p class="hpo">Hala bere ze skladu a hotové tam vrací, bez pásů. Vyrobí:</p><div class="vy">${tov
            .vyrobyHaly()
            .flatMap(q =>
              Y.umim(STAVBY[q]!.recs || []).map(
                r =>
                  `<span class="it s" ${T(
                    it(r.out).cs,
                    STAVBY[q]!.cs + '.',
                    r.in.map(([a, m]) => [it(a).cs, m + '×'] as [string, string])
                  )}>${im(r.out)}</span>`
              )
            )
            .join('')}</div></div>`
    }<div class="pp ac3">${
      dal >= 0
        ? `<button class="bt g" data-p="1" ${ne ? 'disabled ' : ''}${T(
            h ? 'Další patro' : 'Přestavět na halu',
            ne || (h ? 'Vyrobí toho o to víc.' : 'Začne se nejvyšším prázdným patrem.'),
            ubude ? [['v domě ubude místo pro', mn(ubude, 'člověka', 'lidi', 'lidí')]] : []
          )}>${ic('hala')}${h ? 'Další patro' : 'Přestavět na halu'}</button><div class="cst">${ui.cost(c)}</div>`
        : `<small>${(h?.n || 0) >= HALA.max ? 'Víc pater hala nemá.' : patra.every(q => q === 'hala') ? 'Hala je v celém domě.' : 'Všude se bydlí. Oprav další vchod, lidé se tam přestěhují.'}</small>`
    }<button class="bt sm" data-dvur="1" ${T('Stavět na dvoře', 'Stroje a pásy se staví venku před domem.')}>${ic('pas')}Stavět venku</button></div>${h ? `<div class="mono sm">${n ? (chybiKw ? `Sloup je připojený, chybí ${chybiKw} kW` : `bere ${HALA.kw * h.n} kW`) : 'Postav sloup u vchodu, bez proudu jede na půl'}</div>` : ''}</div>`;
    if (s !== sig && !e.matches(':active')) {
      sig = s;
      prekresli(e, s);
    }
    return true;
  };
  kresli();
  const t = setInterval(() => kresli() || clearInterval(t), 500);
  e.addEventListener('click', ev => {
    const b = ev.target as HTMLElement,
      h = G.c.haly?.[k],
      q = (a: string) => (b.closest(`[data-${a}]`) as HTMLElement)?.dataset[a];
    if (q('dvur')) return void (ui.close(), ui.yard());
    if (q('p')) {
      const f = tov.dalsiPatro(G, k),
        n = tov.pridejPatro(G, k);
      if (n >= 0) ui.toast(`${f ? f + '. patro' : 'Přízemí'} je hala` + (n ? `, do skladu odnesli ${mn(n, 'věc', 'věci', 'věcí')}` : ''), 'hala', 2);
    } else if (h && q('ri')) klikRizeni(q('ri')!.slice(3), h, roz, blizke(h), { sig: G.yard.y.sig });
    else if (h && q('r')) {
      const [a, i] = q('r')!.split(':'),
        r0 = G.yard.halaRec(h);
      // klik na to, co se už dělá, rozdělanou dávku nezahodí
      if (h.k === a && h.rec === +i && r0) return;
      if (h.p > 0 && r0?.out) for (const [z, n] of r0.in) add(S.store, mk(z, n));
      h.k = a;
      h.rec = +i;
      h.co = undefined;
      h.p = 0;
      audio.sfx('click');
      // kdo v hale stojí, vidí hned jiné stroje
      if (G.floor?.o.hala && `${G.floor.b.id}/${G.floor.sec}` === k) G.rebuild();
    }
    G.save();
    kresli();
    ui.hud();
  });
}
