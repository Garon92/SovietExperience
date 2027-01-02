// Okno zastávky na trati: co je tu rozbité, z čeho se to spraví a co to dá napořád.
import type { Ui } from './ui';
import { S, it, uber } from '../core/state';
import { audio } from '../audio/audio';
import { im, ic } from './kit';
import { castka } from './platba';
import { kdyBude } from './mapa';
import { T } from './rozhovor';
import { misto } from '../data/mista';
import { cenaZast, type Zast } from '../data/zastavky';
import { opraveno, rozpis } from '../game/koleje';
import * as Z from '../game/zastavky';
import type { Hra } from '../game/base';
import { nedojede, planCesty } from '../game/doprava';
import { prepniZavazadla, zavazadla } from './zavazadla';
import { SPOJ } from '../game/koleje';
import { pustExpres, uNastupiste } from '../game/nadrazi';
import { expresV } from '../game/expres';

/** Kam odsud jedou osobní vlaky: dva směry, první je ten, co zrovna stojí u nástupiště. */
export const smery = (G: Hra, z: Zast): string => {
  const st = uNastupiste()?.z,
    ex = expresV(z.id)[0];
  return `<div class="zsj">${[z.a, z.b]
    .sort((a, b) => +(b === st) - +(a === st))
    .map(m => {
      const c = planCesty(G, m, SPOJ()),
        odj = c.rych.find(q => q[0].startsWith('odjezd'))?.[0].replace('odjezd ', ''),
        // stejná otázka jako na mapě, a položí se dřív, než vlak vyjede
        ne = c.ne || nedojede(c);
      return `<button class="bt ${m === st ? 'g' : ''}" data-jet="${m}" ${ne ? 'disabled' : ''} ${T('Osobní vlak: ' + misto(m)!.cs, ne || '', [['kolik je to', Math.round(c.km) + ' km'], ...(c.jizdne ? [['jízdenka', castka(c.jizdne)] as [string, string]] : [])])}>${ic('train')}<b>${misto(m)!.cs}</b><span>${m === st ? 'stojí tady' : odj ? 'v ' + odj : ''}</span></button>`;
    })
    .join(
      ''
    )}${[...new Set([z.a, z.b].map(m => planCesty(G, m, SPOJ())).map(c => (c.ne ? '' : nedojede(c))))].map(t => (t ? `<p class="zle">${ic('skull')}${t}.</p>` : '')).join('')}${zavazadla()}${ex ? `<p>Expres ${misto(ex.kam)!.cs}: projede ${kdyBude(ex.za / 1440)}.</p>` : ''}</div>`;
};
const naSmery = (ui: Ui, e: HTMLElement) => {
  // co je v zavazadlovém voze, to jde nechat tady i ode dveří, stejně jako na mapě
  const zav = (b: HTMLElement | null) =>
    b?.addEventListener('click', ev => {
      ev.stopPropagation();
      prepniZavazadla();
      const n = document.createElement('div');
      n.innerHTML = zavazadla();
      const x = n.firstElementChild as HTMLElement;
      b.replaceWith(x);
      zav(x);
    });
  zav(e.querySelector('[data-zavaz]'));
  e.querySelectorAll<HTMLElement>('[data-jet]').forEach(b =>
    b.addEventListener('click', ev => {
      ev.stopPropagation();
      ui.vyjed(planCesty(ui.G as unknown as Hra, b.dataset.jet!, SPOJ()));
    })
  );
};
/** Dveře vlaku na malé stanici: jízdenka oběma směry. */
export function jizdenkyOkno(ui: Ui) {
  const G = ui.G as unknown as Hra,
    z = Z.tady();
  if (!z) return;
  naSmery(ui, ui.popAt([G.me.px, 2.6, G.me.pz], `<h3>${ic('train')}${z.cs}</h3>${smery(G, z)}`, 'zastavka'));
}

/** Kdo u rozbité věci stojí a nechce, aby ji někdo spravil. */
const drzi = (ui: Ui, x: number, z: number) => ui.G.street.some(u => u.side === 'zly' && u.st !== 'mrtvy' && Math.hypot(u.x - x, u.z - z) < 24);
export function zastavkaOkno(ui: Ui) {
  const G = ui.G as unknown as Hra,
    z = Z.tady(),
    p = G.city.oprava;
  if (!z || !p) return;
  const d = Z.DZ[z.typ],
    hot = Z.opravenaZ(z.id),
    ch = Z.chybiZ(z),
    zl = drzi(ui, p[0], p[2]),
    ceka = Z.JEDE.includes(z.typ) && !opraveno(z.a, z.b) ? `Úsek ${misto(z.a)!.cs} – ${misto(z.b)!.cs} ale ještě nejezdí.` : '',
    e = ui.popAt(
      [p[0], 2.4, p[2]],
      `<h3>${ic(d.ic)}${hot ? z.cs : `Opravit: ${d.co.toLowerCase()}`}</h3><div class="pp zsp">${
        hot
          ? `<p>${z.typ === 'z_vrak' ? 'Vagon je pryč, zbytek tu už zůstane ležet.' : Z.darZ(z)}</p>${ceka ? `<p class="c">${ceka}</p>` : ''}`
          : `<div class="m">${rozpis(cenaZast(z))
              .map(
                ([i, n, ma]) =>
                  `<span class="${ma < n ? 'z' : ''}" ${T(it(i).cs, i === 'ocel' ? 'Jedna kolejnice vydá za pět.' : '', [
                    ['potřeba', n],
                    ['po ruce', ma]
                  ])}>${im(i)}${ma}/${n}</span>`
              )
              .join('')}</div><p>${Z.darZ(z)}</p>${ceka ? `<p class="c">${ceka}</p>` : ''}`
      }</div>${
        hot
          ? Z.stavi(z.id) && opraveno(z.a, z.b)
            ? smery(G, z)
            : ''
          : `<button class="bt ${!ch.length && !zl ? 'g' : ''}" ${ch.length || zl ? 'disabled' : ''} ${T(
              'Opravit',
              zl
                ? 'Nejdřív vyžeň ty, co to tu drží.'
                : ch.length
                  ? 'Materiál se bere z batohu, z vlaku i z auta, co tu stojí.'
                  : 'Zabere dvě hodiny.',
              ch.map(([i, n]) => [it(i).cs.toLowerCase(), 'chybí ' + n] as [string, string])
            )}>${zl ? 'Někdo to tu drží' : 'Opravit'}</button>`
      }`,
      'zastavka'
    );
  if (hot) return naSmery(ui, e);
  e.querySelector('button.bt')?.addEventListener('click', async ev => {
    ev.stopPropagation();
    if ((ev.currentTarget as HTMLButtonElement).disabled) return;
    ui.close();
    if (!(await prace(ui, 2600, d.co === 'Tábor' ? 'Stavím' : 'Opravuju', 'svar', 120))) return;
    if (G.mode !== 'volno' || Z.chybiZ(z).length) return;
    const N = Z.opravZ(G, z);
    G.fade(() => {
      G.obnovVen();
      G.outLamps();
      audio.sfx('pojistky');
      audio.sfx(z.typ === 'z_most' || z.typ === 'z_vrak' ? 'koleje' : 'light_on');
      ui.banner(z.typ === 'z_vrak' ? 'Vagon je tvůj' : z.cs, z.typ === 'z_vrak' ? N[0] : Z.darZ(z));
      ui.hud();
      G.checkGoals();
      G.save();
      setTimeout(() => oslava(ui), 4200);
    });
  });
}
/** Chvíle práce: postava pracuje, nahoře běží ukazatel. Vrátí, jestli ji dodělala. */
export async function prace(ui: Ui, ms: number, cs: string, zvuk: string, min: number) {
  const G = ui.G as unknown as Hra;
  G.lock = true;
  G.me.play('search');
  audio.sfx(zvuk as Parameters<typeof audio.sfx>[0]);
  const cele = await ui.busy(ms, cs);
  G.lock = false;
  G.me.play('idle');
  if (cele === false || G.mode !== 'volno') return false;
  G.pass(min);
  return true;
}
/** Zátaras nebo závěj přímo na kolejích. */
export async function uvolnit(ui: Ui) {
  const G = ui.G as unknown as Hra,
    q = Z.zatarZ(S.city),
    p = G.city.zatar;
  if (!q || !p) return;
  if (drzi(ui, p[0], p[1])) return void ui.toast('Nejdřív vyžeň ty, co to tu drží', 'bandita', -1);
  if (!(await prace(ui, 2600, q.t === 'zavej' ? 'Odhazuju sníh' : 'Rozebírám', q.t === 'zavej' ? 'step_floor' : 'clank', q.t === 'zavej' ? 180 : 60)))
    return;
  const cekal = Z.stojiExpres() === misto(q.z)?.cs;
  if (G.mode !== 'volno' || !Z.uklidZatar(S.city)) return;
  if (cekal && !Z.stojiExpres()) pustExpres();
  if (q.t === 'zavej') uber('nrg', 12, 5);
  G.xp(Math.round(80 * (1 + S.lvl * 0.12)));
  G.fade(() => {
    G.obnovVen();
    audio.sfx('houkani', { vol: 0.5 });
    ui.banner('Trať je volná', q.k.split('|').map(m => misto(m)!.cs).join(' – ')); // prettier-ignore
    ui.hud();
    G.checkGoals();
    G.save();
  });
}
/** Přibyl kus Velké cesty: krátká zpráva; celá trať má svůj okamžik. */
export function oslava(ui: Ui) {
  const G = ui.G as unknown as Hra,
    o = G.mode === 'volno' ? Z.pokrok() : null;
  if (!o) return;
  audio.sfx(o.expres ? 'houkani' : 'level_up');
  if (o.expres) {
    setTimeout(() => audio.sfx('potlesk'), 900);
    setTimeout(() => audio.sfx('houkani', { vol: 0.7 }), 2600);
  }
  ui.banner(o.cs, o.t);
  ui.toast(o.expres ? `Vyjel první expres. Každý den přinese ${Z.VYDELEK_EXPRESU} ₽` : o.t, 'train', 2);
  G.xp(Math.round((o.expres ? 2500 : 500) * (1 + S.lvl * 0.15)));
  ui.hud();
  G.save();
}
/** Velká cesta se zase o kus prodloužila. Počká, až hráč nic jiného nedělá. */
export function hlidejCestu(ui: Ui) {
  // dvě hranice naráz: druhá počká, až zmizí nápis té první
  if (!ui.cur && !ui.G.lock && ui.G.mode === 'volno' && !ui.bn.innerHTML && Z.jeCoSlavit()) oslava(ui);
}
/** Značky nad tím, co se tu dá spravit nebo uklidit. */
export function znackyZast(ui: Ui, D: (x: number, z: number) => number, cely: (x: number, z: number, r: number) => [number, number][]) {
  const G = ui.G as unknown as Hra,
    z = Z.tady(),
    p = G.city.oprava,
    t = G.city.zatar,
    o: { k: string; p: [number, number, number]; ic: string; c: string; l: string; f: (r?: boolean) => void }[] = [];
  if (!z || G.floor) return o;
  if (p && D(p[0], p[2]) < 26)
    o.push({
      k: 'zast',
      p,
      ic: Z.opravenaZ(z.id) ? Z.DZ[z.typ].ic : 'oprava',
      c: Z.opravenaZ(z.id) ? 'e' : 'p l',
      l: Z.opravenaZ(z.id) ? z.cs : 'Opravit: ' + Z.DZ[z.typ].co.toLowerCase(),
      f: r => G.act(cely(p[0], p[2], 3), true, () => zastavkaOkno(ui), r)
    });
  const q = t && Z.zatarZ(z.id);
  if (t && q && D(t[0], t[1]) < 26)
    o.push({
      k: 'zatar',
      p: [t[0], 2.6, t[1]],
      ic: q.t === 'zavej' ? 'zavej' : 'zavora',
      c: 'x l',
      l: q.t === 'zavej' ? 'Odházet sníh' : 'Rozebrat zátaras',
      f: r => G.act(cely(t[0], t[1], 3), true, () => void uvolnit(ui), r)
    });
  return o;
}
export const ZASTCSS = `
.zsj{display:grid;gap:5px;min-width:280px}.zsj .bt{display:flex;align-items:center;gap:8px}.zsj .bt span{margin-left:auto;opacity:.75}.zsj p.zle{display:flex;gap:7px;align-items:center;color:var(--zle)}.zsj p{margin:2px 4px;font:16px/1.25 'PT Sans Narrow';color:var(--t2)}
.zsp{padding:11px 13px;margin-bottom:8px;min-width:280px;max-width:360px}.zsp p{margin:0;font:17px/1.25 'PT Sans Narrow';color:var(--t1)}.zsp p.c{color:var(--zar);margin-top:5px}.zsp .m{display:flex;flex-wrap:wrap;gap:8px 14px;margin-bottom:9px}.zsp .m span{display:flex;align-items:center;gap:6px;font:18px 'Russo One'}.zsp .m .z{color:var(--zle)}.zsp .m .im{width:38px;height:38px;display:block}
`;
