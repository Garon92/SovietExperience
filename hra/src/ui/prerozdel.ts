// Přerozdělení bodů: pravá strana okna postavy. Vlevo se nic nehýbe, změny platí, až když je hráč potvrdí.
import { audio } from '../audio/audio';
import { S } from '../core/state';
import { SCH, dvojice, SPOLU } from '../data/postava';
import { ATTR, Attr, Mod, PERKS } from '../data/rules';
import { PREHLED, celkem, cisla, lepsi } from '../game/bonusy';
import {
  Plan,
  druha,
  jakJe,
  muzePredelat,
  nanecisto,
  predelej,
  prehod,
  pridejA,
  pridejZ,
  proc,
  stropA,
  volnoA,
  volnoQ,
  vzacnosti
} from '../game/prerozdel';
import { doRoku, zaDni } from '../game/rok';
import { stropVl } from '../game/vyvoj';
import { cesta } from '../core/state';
import { kolikParty } from '../game/parta';
import { kolikVyprav } from '../game/vyprava';
import { ic } from './kit';
import { mody } from './pas';
import { T } from './rozhovor';
const RAD = ['běžné', 'lepší', 'vzácné', 'výjimečné', 'jediné'];
/** Tlačítko vedle vlastností: jde na něj jednou za rok a jinak řekne, kdy to půjde zase. */
export const predelTl = (on: boolean) => {
  const jde = muzePredelat();
  return `<button class="bt ${on ? 'g' : ''}" data-x="pred" ${jde ? '' : 'disabled'} ${T(
    'Přerozdělit body',
    jde ? 'Jednou za rok si srovnáš vlastnosti, zvyky a schopnosti jinak. Letos ještě můžeš.' : 'Letos už máš hotovo.',
    jde ? [] : [['znovu na Nový rok', zaDni(doRoku())]]
  )}>${ic('swap')}Přerozdělit</button>`;
};
const VSE = PREHLED.flatMap(x => x[2]),
  LIDI: [string, () => number][] = [
    ['parťáků s tebou', kolikParty],
    ['výprav naráz', kolikVyprav]
  ];
/** Čísla, která by se změnila: jméno, teď, potom a jestli je to k lepšímu. */
export function zmeny(p: Plan): [string, string, string, boolean][] {
  const co = () => [
      ...VSE.map((m: Mod) => cisla(m).map(u => [...celkem(m, u), lepsi(m, u)] as const)),
      ...LIDI.map(([n, f]) => [[n, String(f()), f()] as const])
    ],
    a = co(),
    b = nanecisto(p, co);
  // od každého bonusu jeden řádek: hlavní číslo, a když se nehne, první další, které ano
  return a.flatMap((L, k) => {
    const i = L.findIndex((x, i) => x[1] !== b[k][i][1]);
    return i < 0 ? [] : [[L[i][0], L[i][1], b[k][i][1], b[k][i][2] > L[i][2]] as [string, string, string, boolean]];
  });
}
export function predelOkno() {
  let p = jakJe();
  const pm = (k: string, id: string, n: number | string, minus: boolean, plus: boolean) =>
    `<span class="pmz"><button data-pm="${k}-|${id}" ${minus ? '' : 'disabled'} aria-label="ubrat">−</button><b>${n}</b><button data-pm="${k}+|${id}" ${plus ? '' : 'disabled'} aria-label="přidat">+</button></span>`;
  const html = () => {
    const va = volnoA(p),
      co = proc(p),
      Z = zmeny(p),
      kam = stropVl();
    return `<h2>Přerozdělit body</h2><div class="prdl">
      <h3>Vlastnosti<em class="${va ? 'jo' : ''}">${va ? `zbývá ${va}` : kam < 1e9 ? `každá nejvýš ${kam}` : ''}</em></h3>
      <div class="prv2">${(Object.keys(ATTR) as Attr[])
        .map(
          k =>
            `<div ${T(ATTR[k][0], ATTR[k][2] + '.', [['dosud', S.a[k]]])}>${ic(ATTR[k][1])}<span>${ATTR[k][0]}</span>${pm('a', k, p.a[k], p.a[k] > 1, va > 0 && p.a[k] < stropA(k))}</div>`
        )
        .join('')}</div>
      ${vzacnosti()
        .map(q => {
          const v = volnoQ(p, q);
          return `<h3>Zvyky: ${RAD[q]}<em class="${v ? 'jo' : ''}">${v ? `zbývá ${v}` : ''}</em></h3><div class="prv2">${PERKS.filter(x => x.q === q)
            .map(x => {
              const n = p.perks[x.id] || 0,
                max = x.max || 1;
              return `<div class="${n ? '' : 'ne'}" data-tip="${x.cs}|${x.t ? x.t(Math.max(1, n)) + '.' : ''}|${mody(x.m)}|${max > 1 ? `každá úroveň, nejvýš ${max}` : 'jen jednou'}">${ic(x.ic)}<span>${x.cs}</span>${pm('z', x.id, `${n}/${max}`, n > 0, v > 0 && n < max)}</div>`;
            })
            .join('')}</div>`;
        })
        .join('')}
      ${
        p.umi.length
          ? `<h3>Schopnosti<em>jedna z dvojice</em></h3><div class="prs2">${p.umi
              .map(id => {
                const s = SCH[id],
                  d = druha(id);
                return dvojice(s.d, s.at)
                  .map(
                    x =>
                      `<button class="${x.id === id ? 'on' : ''}" ${d ? '' : 'disabled'} data-pu="${x.id === id ? '' : id}" ${T(x.cs, x.t + (SPOLU[x.id] && cesta(SPOLU[x.id][0]) ? ' ' + SPOLU[x.id][1] : ''))}>${ic(x.ic)}<span>${x.cs}</span></button>`
                  )
                  .join('');
              })
              .join('')}</div>`
          : ''
      }
      ${Z.length ? `<h3>Co se změní</h3><div class="rdk">${Z.map(([n, a, b, l]) => `<div class="${l ? 'ok' : 'zl'}"><span>${n}</span><b>${a} → ${b}</b></div>`).join('')}</div>` : ''}
    </div><div class="prpt"><small>${co || 'Letos naposledy, další až na Nový rok.'}</small><button class="bt" data-pz="1">Vrátit</button><button class="bt g" data-pp="1" ${co ? 'disabled' : ''}>${ic('check')}Potvrdit</button></div>`;
  };
  /** Vrátí, co se stalo: překreslit, hotovo, nebo nic pro tohle okno. */
  const klik = (q: (s: string) => HTMLButtonElement | null): '' | 'kresli' | 'hotovo' => {
    let x = q('[data-pm]');
    if (x) {
      const [k, id] = x.dataset.pm!.split('|'),
        n = k[1] === '+' ? 1 : -1;
      if (k[0] === 'a' ? pridejA(p, id as Attr, n) : pridejZ(p, id, n)) audio.sfx('click', { vol: 0.5 });
      return 'kresli';
    }
    if ((x = q('[data-pu]'))) {
      if (x.dataset.pu && prehod(p, x.dataset.pu)) audio.sfx('paper', { vol: 0.5 });
      return 'kresli';
    }
    if (q('[data-pz]')) {
      p = jakJe();
      audio.sfx('paper', { vol: 0.5 });
      return 'kresli';
    }
    if ((x = q('[data-pp]')) && !x.disabled && predelej(p)) {
      audio.sfx('level_up');
      return 'hotovo';
    }
    return '';
  };
  return { html, klik };
}
export const PREDCSS = `
.vyv2 .prdo{height:0;min-height:100%;box-sizing:border-box}@media(max-width:900px){.vyv2 .prdo{height:auto;min-height:0}}
.prdl{display:grid;gap:6px;flex:1;align-content:start}.prdl h3{display:flex;justify-content:space-between;align-items:baseline;margin:8px 0 1px;font:400 16px 'Russo One';color:var(--t2)}.prdl h3:first-child{margin-top:0}.prdl h3 em{font:normal 14px 'PT Mono';color:var(--t3)}.prdl h3 em.jo{color:var(--zar2)}
.prv2{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px}.prv2>div{display:grid;grid-template-columns:22px 1fr auto;gap:8px;align-items:center;min-height:34px;font:15px/1.05 'PT Sans Narrow';color:var(--t1)}.prv2>div>svg{font-size:20px;color:var(--zar)}.prv2 .ne{color:var(--t3)}.prv2 .ne>svg{color:var(--t3)}
.pmz{display:flex;align-items:center;gap:3px}.pmz b{min-width:29px;text-align:center;font:400 15px 'Russo One';color:var(--t1)}.pmz button{width:27px;height:27px;border-radius:3px;background:#ffffff14;box-shadow:inset 0 0 0 1px var(--l1);font:400 17px/1 'Russo One';color:var(--t1)}.pmz button:hover:not(:disabled){background:#ffffff26}.pmz button:disabled{opacity:.28}
.prs2{display:grid;grid-template-columns:1fr 1fr;gap:4px 8px}.prs2 button{display:flex;gap:8px;align-items:center;min-height:36px;padding:4px 9px;border-radius:3px;text-align:left;font:15px/1.05 'PT Sans Narrow';color:var(--t3);box-shadow:inset 0 0 0 1px var(--l3)}.prs2 svg{font-size:20px}.prs2 .on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}
.prpt{position:sticky;bottom:-14px;display:flex;gap:8px;align-items:center;margin:0 -14px -14px;padding:10px 14px;background:#17140ef2;box-shadow:0 -1px 0 var(--l3)}.prpt small{flex:1;font:14px/1.2 'PT Mono';color:var(--t2)}.prpt .bt{min-height:36px}
`;
