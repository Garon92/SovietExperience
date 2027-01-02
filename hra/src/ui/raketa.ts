// Okno rampy: co raketě chybí, kterou družici poslat a tlačítko Start.
import type { Ui } from './ui';
import { S } from '../core/state';
import { ITEMS } from '../data/items';
import { MESTO } from '../data/cities';
import { DRUZICE, MAX_DRUZ, START, MAPY, rampaTxt } from '../data/raketa';
import type { DruzId, Druz } from '../data/raketa';
import { odkudKratce } from '../data/odkud';
import { radkyVyroby } from './vyrabi';
import * as K from '../game/raketa';
import { wait } from '../game/units';
import { bezSverenych } from '../game/obchod';
import { ic, im } from './kit';
import { T } from './rozhovor';
import { audio } from '../audio/audio';
import * as THREE from 'three';
import { GB } from '../render/geo';
import { addProp } from '../world/props';
import { fotak } from '../world/yardview';
import { druzGeo } from '../world/orbita';
import { filmStartu } from '../world/film';
export const RAKCSS = `
.rkw{width:min(1120px,calc(100vw - 40px))}.rkt{display:grid;grid-template-columns:300px minmax(0,1fr);gap:16px}
.rkt .rfo{position:relative;border-radius:4px;overflow:hidden;background:radial-gradient(circle at 50% 78%,#5b4a2a,var(--p3) 58%,var(--p1));box-shadow:inset 0 0 0 1px var(--l2);min-height:468px;display:flex;align-items:flex-end;justify-content:center}.rkt .rfo img{width:100%;height:100%;object-fit:contain;object-position:50% 100%}.rkt .rfo .n{position:absolute;left:14px;top:11px;font:400 20px 'Russo One';color:var(--t1);text-shadow:0 2px 8px #000}.rkt .rfo .n small{display:block;font:15px 'PT Mono';color:var(--t2)}
.rkt .pr2{position:relative;display:flex;flex-direction:column;gap:12px;min-width:0}.rkt .rsn{position:absolute;right:56px;top:0}.rkt h2{font-size:27px;color:var(--t1);margin-right:52px}
.rkt .nk{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}.rkt .nk>div{display:grid;grid-template-columns:58px 1fr;gap:2px 11px;align-items:center;padding:8px 11px;border-radius:4px;background:#0000002e;box-shadow:inset 0 0 0 1px #ffffff14}.rkt .nk .im{width:58px;height:58px;grid-row:1/4}.rkt .nk b{font:400 17px 'Russo One';color:var(--t1);line-height:1.1}.rkt .nk span{font:17px 'PT Mono';color:var(--zle)}.rkt .nk .ok span{color:var(--dobre)}.rkt .nk .li{height:7px;border-radius:2px;background:var(--p0);box-shadow:inset 0 0 0 1px var(--l2);overflow:hidden}.rkt .nk .li i{display:block;height:100%;background:#e0a83c}.rkt .nk .ok .li i{background:#a9c85a}
.rkt .dz{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:9px}.rkt .dz button{display:flex;flex-direction:column;align-items:center;gap:5px;padding:9px 6px 11px;border-radius:4px;background:var(--p3);box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);text-align:center;cursor:pointer}.rkt .dz button:hover{filter:brightness(1.18)}.rkt .dz button.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}
.rkt .dz img{width:100%;height:158px;object-fit:contain}.rkt .dz b{font:400 16px 'Russo One';color:var(--t1)}.rkt .dz small{font:16px 'PT Sans Narrow';font-weight:700;color:var(--dobre);white-space:nowrap}.rkt .dz .pi{display:flex;gap:4px}.rkt .dz .pi i{width:12px;height:6px;border-radius:2px;background:var(--p0);box-shadow:inset 0 0 0 1px var(--l3)}.rkt .dz .pi i.on{background:#e0b64c;box-shadow:none}
.rkt .po{display:flex;align-items:center;gap:12px;padding:9px 14px;border-radius:4px;background:#00000026;font:19px 'PT Sans Narrow';font-weight:700;color:var(--t2)}.rkt .po svg{font-size:26px;color:var(--zar)}.rkt .po b{color:var(--zar2)}.rkt .do{display:grid;grid-template-columns:auto 1fr;gap:11px;margin-top:auto}.rkt .do .bt{min-height:64px;font-size:23px;display:flex;align-items:center;justify-content:center;gap:12px}.rkt .do .bt svg{font-size:30px}.rkt .do .jde{animation:mcp 1.6s ease-in-out infinite}
@media(max-width:900px){.rkt{grid-template-columns:1fr}.rkt .rfo{min-height:260px}.rkt .nk,.rkt .dz{grid-template-columns:repeat(2,1fr)}}
`;
const FO: Record<string, string> = {};
/** Rampa s tolika díly rakety, kolik jich je přivezených. */
function fotoRampy(ui: Ui, n: number) {
  if (FO['r' + n]) return FO['r' + n];
  const A = fotak(ui.G.e, 480, 960),
    g = new GB(4);
  addProp(g, 'rampa' as any, 7, { on: true, txt: rampaTxt(n) });
  const b = g.build();
  FO['r' + n] = A.foto(new THREE.Mesh(b, A.mat), 17.5, 11.6);
  b.dispose();
  A.konec();
  return FO['r' + n];
}
/** Fotky družic se udělají jednou. */
function fotky(ui: Ui) {
  if (FO.spoj) return FO;
  const e = ui.G.e;
  const B = fotak(e, 360, 260);
  for (const d of DRUZICE) {
    const b = druzGeo(d.id),
      m = new THREE.Mesh(b, B.mat);
    m.rotation.set(0.25, 0.7, -0.12);
    FO[d.id] = B.foto(m, 1.5, 0.05);
    b.dispose();
  }
  B.konec();
  return FO;
}
export const bonus = (d: Druz, n: number) => `${d.k[1] > 0 ? '+' : '−'}${Math.abs(d.k[1] * n)}${d.k[2] === '%' ? ' %' : d.k[2]} ${d.k[0]}`;
export function raketaOkno(ui: Ui) {
  const G = ui.G,
    x = K.rampaS();
  if (!x) return ui.toast('Rampa ještě nestojí', 'raketa', -1);
  const e = ui.win('raketa', '<div class="rkt"></div>', { cls: 'rkw' }).firstElementChild as HTMLElement,
    F = fotky(ui);
  // napoprvé nabídne družici, které je nejmíň
  let vyb: DruzId = [...DRUZICE].sort((a, b) => K.druhu(a.id) - K.druhu(b.id))[0].id;
  const kresli = () => {
    const q = K.rak(),
      tu = K.uRampy(),
      ma = K.nalozeno(),
      venku = !G.floor,
      lze = tu && START.some(([i, n]) => K.chybi(i, n) > 0 && bezSverenych(i) > 0),
      d = DRUZICE.find(z => z.id === vyb)!;
    e.innerHTML = `<div class="rfo"><div class="n">Kosmodrom<small>${MESTO[x.m].cs}</small></div><img alt="" src="${fotoRampy(ui, K.dilu())}"></div>
    <div class="pr2"><h2>${q.n ? `Start ${q.n + 1}` : 'První start'}</h2>${S.sni ? `<button class="tb rsn" data-foto>${ic('foto')}Snímek z družice</button>` : ''}
    <div class="nk">${START.map(([i, n]) => {
      const m = q.dano[i] || 0;
      return `<div class="${m >= n ? 'ok' : ''}" ${T(ITEMS[i].cs, ITEMS[i].hint || '', [
        ['na rampě', `${m} z ${n}`, m >= n ? 1 : -1],
        ['po ruce', bezSverenych(i)],
        ...radkyVyroby(i),
        ...((odkudKratce(i, true) ? [['kde vzít', odkudKratce(i, true)]] : []) as [string, string][])
      ])}>${im(i)}<b>${ITEMS[i].cs}</b><span>${m}/${n}</span><div class="li"><i style="width:${Math.min(100, (m / n) * 100)}%"></i></div></div>`;
    }).join('')}</div>
    <div class="dz">${DRUZICE.map(z => {
      const n = K.druhu(z.id);
      return `<button class="${z.id === vyb ? 'on' : ''}" data-d="${z.id}" ${T(
        z.cs,
        z.t,
        [
          ['krouží jich', `${n} z ${MAX_DRUZ}`],
          ...(n ? [['teď dávají', bonus(z, n), 1] as [string, string, number]] : []),
          n < MAX_DRUZ ? ['další přidá', bonus(z, 1), 1] : ['další přidá', 'už jen mapy']
        ],
        `Každý start pošle dolů ${MAPY} hvězdných map.`
      )}><img alt="" src="${F[z.id]}"><b>${z.cs}</b><small>${n < MAX_DRUZ ? bonus(z, 1) : 'víc to nejde'}</small><span class="pi">${Array.from(
        { length: MAX_DRUZ },
        (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`
      ).join('')}</span></button>`;
    }).join('')}</div>
    <div class="po">${ic(d.ic)}<span>${d.t}</span><span style="margin-left:auto">a <b>${MAPY}</b> hvězdných map</span></div>
    <div class="do"><button class="bt" data-n ${lze ? '' : 'disabled'} ${T('Navézt', tu ? 'Vezme, co je ve skladu, v batohu a v autech.' : `Rampa je ve městě ${MESTO[x.m].cs}.`)}>${ic('crate')}Navézt</button><button class="bt g ${ma && tu && venku ? 'jde' : ''}" data-s ${ma && tu && venku ? '' : 'disabled'} ${T(
      'Start',
      !ma ? 'Rampa ještě nemá všechno.' : venku ? `Nahoru letí ${d.cs.toLowerCase()} družice.` : 'Vyjdi ven, ať to vidíš.',
      [
        ...((K.druhu(d.id) < MAX_DRUZ ? [[d.k[0], bonus(d, 1).split(' ' + d.k[0])[0], 1]] : []) as [string, string, number][]),
        ['hvězdné mapy', '+' + MAPY, 1]
      ]
    )}>${ic('raketa')}Start</button></div></div>`;
  };
  kresli();
  e.addEventListener('click', ev => {
    const q = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLButtonElement | null;
    ev.stopPropagation();
    let b = q('[data-d]');
    if (b) {
      vyb = b.dataset.d as DruzId;
      audio.sfx('click', { vol: 0.6 });
      return kresli();
    }
    if (q('[data-foto]')) return ui.snimek();
    if ((b = q('[data-n]'))) {
      if (!b.disabled && K.navezRaketu(G)) ui.hud();
      return kresli();
    }
    if ((b = q('[data-s]'))) {
      if (b.disabled) return;
      ui.close();
      void start(ui, vyb);
    }
  });
}
async function start(ui: Ui, id: DruzId) {
  const G = ui.G,
    d = DRUZICE.find(z => z.id === id)!,
    pred = K.druhu(id),
    mel = !!S.sni;
  // nová úroveň za start počká, až film skončí
  document.body.classList.add('kino');
  const v = K.odpal(G, id);
  if (!v) return document.body.classList.remove('kino');
  const zisk = [`<b>+${MAPY}</b> hvězdných map`];
  if (v.stupen > pred) zisk.unshift(`<b>${bonus(d, 1).split(' ' + d.k[0])[0]}</b> ${d.k[0]}`);
  await filmStartu(G, id, v.n, zisk);
  document.body.classList.remove('kino');
  ui.hud();
  ui.banner(v.n === 1 ? 'Svaz je zase ve vesmíru' : `${d.cs} družice krouží`, zisk.join(' · ').replace(/<\/?b>/g, ''));
  audio.sfx('potlesk', { vol: 0.6 });
  // družice pošle, co vidí: poprvé se snímek ukáže sám, jen počká, až hráč dočte, co se otevřelo dřív
  if (mel || !S.sni) return;
  await wait(2600);
  for (let i = 0; i < 240 && (G.mode !== 'volno' || ui.cur || G.lock); i++) await wait(500);
  if (G.mode === 'volno' && !ui.cur && !G.lock) ui.snimek('prvni');
}
