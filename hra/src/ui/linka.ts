// Okno na zastávce: co chybí, aby linka 13 zase jela, a u stojícího autobusu kam se dá dojet.
import type { Ui } from './ui';
import { it } from '../core/state';
import { audio } from '../audio/audio';
import { ic, im, trvaR } from './kit';
import { T } from './rozhovor';
import type { Hra } from '../game/base';
import type { Game } from '../game/game';
import type { P2 } from '../world/level';
import type { Prop } from '../world/estate';
import { rozpis } from '../game/koleje';
import { jeZastavka, predZast, trasaU } from '../world/linka';
import * as L from '../game/linka';
import { zmenaZastavek } from '../game/linka';
import { kSilnici, otocKSilnici } from '../game/mojeulice';
import { LAKA_LINKA } from '../data/ulice';
import { prace } from './zastavka';

/** Od kolika lidí se o lince vůbec mluví: dřív by nebylo koho vozit. */
const OD_LIDI = 8;
/** Značky: zastávka, kde se dá linka obnovit, a stojící autobus. */
export function znackyLinky(G: Game, D: (x: number, z: number) => number) {
  const o: { k: string; p: [number, number, number]; ic: string; c: string; l: string; f: (r?: boolean) => void }[] = [];
  if (G.floor || !G.city) return o;
  const ui = G.ui as unknown as Ui,
    b = L.uZastavky(G);
  if (b && D(b[0], b[2]) < 22)
    o.push({ k: 'bus', p: b, ic: 'bus', c: 'p l', l: 'Nastoupit', f: r => G.act(L.predDvermi(G), false, () => nastupOkno(ui, b), r) });
  if ((G.c.lidi || 0) < OD_LIDI && !G.c.linka) return o;
  G.city.props.forEach((p, i) => {
    if (!jeZastavka(p) || D(p.x, p.z) > 12 || (b && L.staviTu(G.c, p))) return;
    const [nx, nz] = predZast(p),
      M: P2[] = [];
    for (let a = -3; a <= 3; a++)
      for (const k of [1, 2]) {
        const q: P2 = [Math.floor(p.x + nx * k - nz * a), Math.floor(p.z + nz * k + nx * a)];
        if (G.lvl.free(...q)) M.push(q);
      }
    o.push({ k: 'lin' + i, p: [p.x, 3.5, p.z], ic: 'bus', c: 'p l', l: 'Linka 13', f: r => G.act(M, true, () => linkaOkno(ui, i), r) });
  });
  return o;
}
function nastupOkno(ui: Ui, kde: [number, number, number]) {
  const G = ui.G as unknown as Game,
    K = L.kamBusem(G),
    e = ui.popAt(
      kde,
      `<h3>${ic('bus')}Linka 13</h3><button class="bt g" data-b="kolo" ${T('Kolem města', 'Posadíš se k oknu a necháš se vozit.', [
        trvaR(30),
        ['odpočinek', '+6'],
        ['teplo', 'aspoň 70']
      ])}>${ic('bus')}Projet se kolem města</button>${K.map((k, i) => `<button class="bt" data-b="${i}" ${T(k.cs, 'Autobus tě tam doveze.', [trvaR(6)])}>${ic(k.ic)}${k.cs}</button>`).join('')}`,
      'linka'
    );
  e.querySelectorAll<HTMLElement>('[data-b]').forEach(b =>
    b.addEventListener('click', ev => {
      ev.stopPropagation();
      ui.close();
      // vůz mezitím mohl odjet
      if (!L.uZastavky(G)) return;
      audio.sfx('door', { vol: 0.5 });
      b.dataset.b === 'kolo' ? L.projedSe(G) : L.vystupU(G, K[+b.dataset.b!].p);
    })
  );
}
export function linkaOkno(ui: Ui, i: number) {
  const G = ui.G as unknown as Hra,
    p = G.city.props[i] as Prop;
  if (!p || p.off) return;
  const c = G.c,
    kde: [number, number, number] = [p.x, 3, p.z],
    tu = L.staviTu(c, p),
    R = trasaU(G.city, p),
    /** stojí zády k silnici: stačí ji otočit, stavět novou netřeba */ zady = R ? undefined : kSilnici(G, p),
    OTOC = `<button class="bt g" data-oto ${T('Otočit zastávku', 'Zůstane na místě, jen otevřenou stranou k silnici. Nic to nestojí.')}>${ic('tocit')}Otočit k silnici</button>`,
    otoc = (e: HTMLElement) =>
      e.querySelector('[data-oto]')?.addEventListener('click', ev => {
        ev.stopPropagation();
        ui.close();
        const n = otocKSilnici(G, p);
        if (n < 0) return ui.toast('Tady se otočit nedá', 'bus', -1);
        audio.sfx('build', { vol: 0.6 });
        G.save();
        linkaOkno(ui, n);
      });
  const /** co u zastávky překáží, se dá uklidit, ať už linka jezdí, nebo ne */ U = R?.pr.length ? G.uklidCena(R.pr) : null,
    UKLID = U
      ? `<button class="bt ${U.ne ? '' : 'g'}" data-u ${U.ne ? 'disabled' : ''} ${T(
          'Uvolnit silnici',
          U.ne || 'Co z vraků zbude i co v nich leží, jde do skladu.',
          [['v cestě', L.vCeste(G.city, R!)], trvaR(U.min), ['odpočinek', '−' + U.nrg]]
        )}>${ic('sekera')}Uvolnit silnici</button>`
      : '',
    uklid = (e: HTMLElement) =>
      e.querySelector('[data-u]')?.addEventListener('click', ev => {
        ev.stopPropagation();
        if ((ev.currentTarget as HTMLButtonElement).disabled) return;
        ui.close();
        void G.fade(() => {
          void G.uklid(R!.pr);
          zmenaZastavek(G);
        });
      });
  if (c.linka) {
    const ne = L.procNejede(G as unknown as Game),
      e = ui.popAt(
        kde,
        `<h3>${ic('bus')}Linka 13</h3><div class="pp zsp"><p>${ne || `Jezdí v šest ráno a v šest večer. Řídí ${c.linka.jm}.`}</p>${tu ? '' : `<p class="c">${ne ? 'Nestaví ani tady.' : 'Staví u jiné zastávky.'}</p>`}</div>${zady !== undefined ? OTOC : ''}${UKLID}${
          tu || zady !== undefined
            ? ''
            : `<button class="bt" data-tady ${R && !R.pr.length ? '' : 'disabled'} ${T('Stavět tady', !R ? 'K téhle zastávce se autobus nedostane.' : R.pr.length ? `V cestě stojí: ${L.vCeste(G.city, R)}.` : 'Linka bude od teď stavět u téhle zastávky.')}>Ať staví tady</button>`
        }`,
        'linka'
      );
    otoc(e);
    uklid(e);
    e.querySelector('[data-tady]')?.addEventListener('click', ev => {
      ev.stopPropagation();
      if ((ev.currentTarget as HTMLButtonElement).disabled) return;
      ui.close();
      L.prelozLinku(G, p);
      G.save();
    });
    return;
  }
  const ne = L.chybiLince(c, G.city, R),
    bus = L.vrakBusu(G.city) >= 0,
    lidi = c.lidi || 0,
    e = ui.popAt(
      kde,
      `<h3>${ic('bus')}Obnovit linku 13</h3><div class="pp zsp">${
        !R
          ? zady !== undefined
            ? '<p>Stojí zády k silnici. Autobus by ji minul.</p>'
            : '<p>K téhle zastávce se autobus nedostane. Zkus jinou, nebo postav novou u silnice, která vede z města.</p>'
          : `<div class="m">${rozpis(L.cenaLinky(G.city))
              .map(
                ([q, n, ma]) =>
                  `<span class="${ma < n ? 'z' : ''}" ${T(
                    it(q).cs,
                    bus ? 'Zbytek se vezme ze starého autobusu, co tu stojí.' : 'Ve městě nestojí žádný autobus, vůz se složí celý z dílů.',
                    [
                      ['potřeba', n],
                      ['po ruce', ma]
                    ]
                  )}>${im(q)}${ma}/${n}</span>`
              )
              .join('')}<span class="${lidi < L.LIDI_LINKY ? 'z' : ''}" ${T('Lidé ve městě', 'Někdo ho musí řídit a někdo jím jezdit.', [
              ['potřeba', L.LIDI_LINKY],
              ['bydlí tu', lidi]
            ])}>${ic('people')}${lidi}/${L.LIDI_LINKY}</span></div><p>Bude jezdit v šest ráno a v šest večer. Sousedů i zákazníků bude přibývat o ${Math.round(LAKA_LINKA * 100)} % rychleji.</p>`
      }</div>${zady !== undefined ? OTOC : ''}${UKLID}${
        R
          ? `<button class="bt ${ne || U ? '' : 'g'}" data-o ${ne ? 'disabled' : ''} ${T('Obnovit linku', ne ? ne + '.' : 'Složíš vůz a první jízda vyjede hned.', [trvaR(L.PRACE_LINKY)])}>${ne || 'Obnovit linku'}</button>`
          : ''
      }`,
      'linka'
    );
  otoc(e);
  uklid(e);
  e.querySelector('[data-o]')?.addEventListener('click', async ev => {
    ev.stopPropagation();
    if ((ev.currentTarget as HTMLButtonElement).disabled) return;
    ui.close();
    if (!(await prace(ui, 2800, 'Skládám autobus', 'svar', L.PRACE_LINKY))) return;
    if (G.mode !== 'volno') return;
    // za ty čtyři hodiny se mohlo něco změnit
    if (!L.obnovLinku(G, p)) return ui.toast(L.chybiLince(c, G.city, trasaU(G.city, p)) || 'Teď to nejde', 'bus', -1);
    audio.sfx('motor');
    ui.hud();
    G.save();
  });
}
