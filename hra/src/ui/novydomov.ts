// Nový domov: co by se kolem něj změnilo, s čím se tu začíná a co zůstane tam, kde se bydlelo dosud. Jedno tlačítko, nic se nevybírá.
import type { Ui } from './ui';
import { S } from '../core/state';
import { mn } from '../core/rod';
import { misto } from '../data/mista';
import { LOZ_CS } from '../data/vyroba';
import type { City } from '../core/state';
import { domov, maDomov } from '../game/svet';
import { volnoJmen } from '../game/obyvatele';
import { Okolo, maMesto, novyByt, okoloDomu, prijelo, tadyNe, zustane } from '../game/stehovani';
import { bydletTady } from '../game/novydomov';
import { audio } from '../audio/audio';
import { ic } from './kit';
import { stitky } from './omeste';
import { coChybi } from './zdroje';
import { autoJm, beden, bezSverenych, cz } from '../game/obchod';
import { T } from './rozhovor';

export const NDCSS = `
.ndm{width:min(760px,calc(100vw - 36px));display:grid;grid-template-columns:minmax(0,1fr);gap:10px}.ndm .plate{margin:0}
.ndm .prt{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font:400 16px 'Russo One';color:var(--t0)}.ndm .prt .omst{margin:0}.ndm .zmn{display:flex;flex-wrap:wrap;gap:6px}.ndm .zmn>span{display:inline-flex;align-items:center;gap:7px;min-height:32px;padding:3px 12px 3px 9px;border-radius:3px;background:var(--p2);box-shadow:inset 0 0 0 1px var(--l1);font:15px 'PT Mono';color:var(--t1);cursor:help}.ndm .zmn svg{font-size:17px;color:var(--t3);flex:none}.ndm .zmn em{font-style:normal;color:var(--t2)}.ndm .zmn i{font-style:normal;color:var(--t3)}.ndm .zmn b{font-weight:400;color:var(--t0)}.ndm .zmn b.l{color:var(--dobre)}.ndm .zmn b.h{color:var(--zle)}.ndm .dve{display:flex;gap:8px}.ndm .dve .bt{flex:1}
.ndm .dv2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ndm .dv2 h4{margin:0 0 6px;font:400 17px 'Russo One';color:var(--t0)}.ndm .dv2>div{border-radius:4px;padding:12px 14px}
.ndm .rr{display:flex;align-items:center;gap:9px;min-height:30px;font:17px 'PT Sans Narrow';color:var(--t1)}.ndm .rr .i{font-size:20px;color:var(--t2);flex:none}.ndm .rr span{flex:none}.ndm .rr b{margin-left:auto;font:15px 'PT Mono';color:var(--t0);text-align:right}
.ndm p{margin:0;font:16px/1.35 'PT Sans Narrow';color:var(--t2)}.ndm .dol{display:flex;gap:12px;align-items:center}.ndm .dol p{flex:1}.ndm .dol .bt{flex:none}
@media(max-width:620px){.ndm{max-height:88vh;overflow:auto}.ndm .plate{padding-right:44px}.ndm .dv2{grid-template-columns:1fr}.ndm .dol{flex-wrap:wrap}.ndm .dol p{flex:1 1 100%}.ndm .dol .bt{flex:1}}
`;
/** Co se změní kolem domova: dvůr, ložiska a domy, „teď → tam“. */
function zmeny(G: any, id: string, d: string, byt?: City['base']): string {
  const tam = novyByt(G, id, byt),
    ma = S.cities[d]?.base;
  if (!tam || !ma) return '';
  const a = okoloDomu(G, d, ma),
    b = okoloDomu(G, id, tam),
    jm = (o: Okolo) => o.haldy.map(([k]) => LOZ_CS[k].toLowerCase()).join(', ') || 'nic',
    nove = b.haldy.filter(([k]) => !a.haldy.some(q => q[0] === k)).length,
    chybi = a.haldy.filter(([k]) => !b.haldy.some(q => q[0] === k)).length,
    // o pár polí nejde: rozdíl je vidět, až když je znát
    tr = (x: number, y: number, prah = 0) => (y > x * (1 + prah) ? 'l' : y < x * (1 - prah) ? 'h' : ''),
    bunka = (i: string, cs: string, x: string, y: string, k: string, tip: string) =>
      `<span ${tip}>${ic(i)}<em>${cs}</em>${x}<i>→</i><b class="${k}">${y}</b></span>`,
    M = [misto(d)!.cs, misto(id)!.cs];
  return `<div class="zmn">${bunka(
    'hammer',
    'na stavění',
    cz(a.pole),
    cz(b.pole) + ' polí',
    tr(a.pole, b.pole, 0.03),
    T(
      'Místo na stavění',
      byt ? 'Kolem bytu, ve kterém stojíš. I s tím, co se dá uklidit.' : 'Kolem bytu s nejlepším dvorem. I s tím, co se dá uklidit.',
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
/** Jména, a když je jich moc, tak kolik dalších. */
const jmena = (L: string[]) => L.slice(0, 3).join(', ') + (L.length > 3 ? ` +${L.length - 3}` : '');
export function novyDomovOkno(ui: Ui, kam = S.city, /** byt, ve kterém hráč stojí a kde chce bydlet */ byt?: City['base']) {
  const G = ui.G as any,
    d = domov();
  if (!d) return void ui.toast('Nejdřív musíš někde bydlet', 'home', -1);
  if (kam === d) return void ui.toast('Tady už bydlíš', 'home');
  const tu = kam === S.city,
    jm = misto(kam)!.cs,
    stary = misto(d)!.cs,
    e = ui.win('novydomov', '<div class="ndm"></div>', {}).firstElementChild as HTMLElement,
    radek = (i: string, cs: string, kolik: string, tip = '') => `<div class="rr" ${tip}>${ic(i)}<span>${cs}</span><b>${kolik}</b></div>`,
    /** Kdo v městě čeká: po návratu k bývalému domovu je to zase jeho parta. */
    cekaji = (q: ReturnType<typeof maMesto>) =>
      q.kdo.length ? radek('people', 'Parta tady', jmena(q.kdo), T('Parta tady', 'Zase budou doma a každý z nich bere jedno místo v partě.')) : '',
    /** Co ve městě už je. */
    ceka = (q: ReturnType<typeof maMesto>) =>
      (q.lidi ? radek('home', 'Obyvatelé', String(q.lidi)) : '') +
      (q.stroju ? radek('gears', 'Dvůr', mn(q.stroju, 'stroj', 'stroje', 'strojů')) : '') +
      (q.beden != null ? radek('crate', 'Už tu leží', beden(q.beden)) : '');
  const kresli = () => {
    const z = zustane(),
      p = prijelo(),
      tam = maMesto(kam),
      // kolik lidí se jménem se k hráči ještě vejde, až tu bude doma
      volno = volnoJmen(kam),
      naloz = p.vozy.some(q => q.beden != null),
      // prázdný byt, ve kterém hráč stojí, se rovnou zabydlí a zaplatí
      plati = tu && !!byt && !maDomov(G.c),
      ne = !tu ? '' : plati ? (G.mamNaByt() ? '' : coChybi(bezSverenych, G.flatCost())) : tadyNe(G);
    e.innerHTML = `<div class="plate">${ic('home')}<b>NOVÝ DOMOV</b><span>${stary} → ${jm}</span></div><div class="prt"><b>${jm}</b>${stitky(kam)}</div>${zmeny(G, kam, d, byt)}
    <div class="dv2"><div class="dk"><h4>${tu ? 'S čím tu začneš' : 'S čím tam začneš'}</h4>${
      tu
        ? radek('people', 'Přijeli', jmena(['ty', ...p.kdo])) +
          cekaji(tam) +
          radek(
            'plus',
            'Přibereš ještě',
            volno ? mn(volno, 'člověka', 'lidi', 'lidí') : 'nikoho',
            T('Parta', 'Tolik lidí se jménem se k tobě doma a na cesty ještě vejde.')
          ) +
          ceka(tam) +
          p.vozy
            .map(({ a, beden: n }) =>
              radek('truck', autoJm(a), n != null ? beden(n) : 'prázdné', T(autoJm(a), 'Náklad zůstane naložený, dokud ho nevyložíš.'))
            )
            .join('') +
          (tam.beden == null && !naloz && !tam.stroju ? '<p>Máš jen batoh. Začátek bude těžký.</p>' : '')
        : cekaji(tam) + ceka(tam) + '<p>S tím, co si přivezeš. Naložíš vlak nebo auto, vezmeš partu a na místě se rozhodneš.</p>'
    }</div><div class="dk"><h4>Zůstane: ${stary}</h4>${
      (z.kdo.length
        ? radek('people', 'Parta doma', jmena(z.kdo), T('Parta doma', 'Zůstanou tam a místo ti neberou. Až tam přijedeš, můžeš si pro ně dojít.'))
        : '') +
      (z.lidi ? radek('home', 'Obyvatelé', String(z.lidi)) : '') +
      (z.stroju
        ? radek(
            'gears',
            'Dvůr',
            mn(z.stroju, 'stroj', 'stroje', 'strojů'),
            T('Dvůr', 'Poběží dál. Kus dvora si tam můžeš uložit jako šablonu a tady ho postavit znovu.')
          )
        : '') +
      (z.beden != null ? radek('crate', 'Sklad', beden(z.beden)) : '') +
      (z.kram ? radek('kram', 'Krám', 'zavřený', T('Krám', 'Zboží z regálů bude tam ve skladu. Tady si postavíš nový.')) : '')
    }</div></div>
    <div class="dol"><p>${stary} bude osada a povede ji správce. Kdykoliv se můžeš vrátit a bydlet zase tam.</p>${plati ? ui.cost(G.flatCost(), bezSverenych) : ''}${
      tu
        ? `<button class="bt ${ne ? '' : 'g'}" data-tady ${ne ? 'disabled ' + T('Zatím to nejde', ne) : ''}>${ic('home')}Bydlet tady</button>`
        : `<button class="bt g" data-cesta>${ic('map')}Cesta tam</button>`
    }</div>${ne && !plati ? `<p>${ne}.</p>` : ''}`;
  };
  kresli();
  audio.sfx('click', { vol: 0.4 });
  e.addEventListener('click', ev => {
    const t = (ev.target as Element).closest('button') as HTMLButtonElement | null;
    if (!t || t.disabled) return;
    if (t.dataset.cesta != null) return void ui.map('zeme', kam);
    if (t.dataset.tady != null) void bydletTady(G, byt?.flat);
  });
}
