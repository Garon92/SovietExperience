// Vlak v okně: souprava, co se dá připojit, a pruh nahoře, když hráč ve vlaku je.
import type { Ui } from './ui';
import type { Hra } from '../game/base';
import type { JizdaV } from '../core/state';
import { S, stat } from '../core/state';
import { zapis } from '../game/denik';
import { audio } from '../audio/audio';
import { jeMale, misto, odVlaku } from '../data/mista';
import { VAG, VAGONY, type VagonD, vykupVagonu } from '../data/vagony';
import * as O from '../game/obchod';
import type { Auto } from '../game/obchod';
import { naVlaku, nejdeNastoupit, odpoj, prestavVlak, pripoj, vagTah, vlakJa, volnoVag } from '../game/souprava';
import { dojed, kdeJede, nastup, TEMPO } from '../game/jizda-vlaku';
import { SPD } from '../game/units';
import { trva } from './cas';
import { el, ic } from './kit';
import { T } from './rozhovor';
import { zvenku } from '../game/vlak-pohled';
import { ROZTEC } from '../world/vagony3d';
import { delkaLoko, fotoLoko, fotoVagonu, VYSKA } from './vagon3d';

const cz = (n: number) => O.cz(n);
export const VLAKCSS = `
#vjz{position:absolute;left:50%;top:calc(12px + var(--st));transform:translateX(-50%);z-index:9;display:flex;align-items:center;gap:12px;padding:8px 10px 8px 16px;border-radius:4px;font:16px 'PT Mono';color:var(--t1);white-space:nowrap;pointer-events:auto}
#vjz>.i{font-size:20px;color:var(--zar)}#vjz b{font:400 17px 'Russo One'}#vjz .pr{position:relative;width:170px;height:6px;border-radius:3px;background:#0009}#vjz .pr i{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:var(--zar)}#vjz .pr u{position:absolute;top:-6px;width:4px;height:18px;margin-left:-2px;border-radius:2px;background:var(--t1)}
#vjz .tp{display:flex;gap:3px}#vjz button{height:32px;min-width:36px;padding:0 10px;border:0;border-radius:3px;background:#14130ebb;box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);font:400 14px 'Russo One';display:inline-flex;gap:6px;align-items:center;cursor:pointer}#vjz button:hover{color:var(--t0)}#vjz button.on{background:var(--zar);color:#1a1408}#vjz button.g{background:var(--zar);color:#1a1408}
.boj #vjz,.kino #vjz,.scena #vjz,.vevl .nb[data-a=stavba]{display:none}
.vgn{width:min(1120px,calc(var(--vw)*94));display:grid;gap:12px}.vgn .plate{margin:0;display:flex;align-items:center;gap:14px;padding-right:46px}.vgn .plate b{font-size:20px}.vgn .plate span{margin-left:auto;font:16px 'PT Mono'}
.vgn .vgs{position:relative;padding:26px 14px 0;border-radius:4px;background:radial-gradient(90% 70% at 50% 100%,#3a3428 0,#1b1d1f 55%,#0c0f14);overflow:hidden}.vgn .vgs:after{content:'';position:absolute;left:0;right:0;bottom:0;height:15px;background:linear-gradient(#5a5348 0 2px,#0000 2px),repeating-linear-gradient(90deg,#3b2f23 0 9px,#0000 9px 24px),#191714}
.vgn .rad{position:relative;z-index:1;display:flex;flex-direction:row-reverse;justify-content:center;align-items:flex-end;margin-bottom:12px}.vgn .rad>*{flex:none;display:block;border:0;background:none;padding:0;margin:0}.vgn .rad img{display:block;width:100%;pointer-events:none}
.vgn .vz1{position:relative;cursor:pointer;color:var(--t1);transition:filter .15s}.vgn .vz1.pr0{cursor:default}.vgn .vz1:not(.pr0):hover{filter:brightness(1.3)}.vgn .vz1 em{position:absolute;left:50%;top:6%;transform:translateX(-50%);white-space:nowrap;padding:3px 8px;border-radius:3px;background:#14130eee;box-shadow:0 0 0 1px var(--zle);font:14px 'PT Mono';font-style:normal;color:var(--zle)}.vgn .vz1 em:empty{display:none}
.vgn .vz1.novy img{animation:vgnn .7s cubic-bezier(.2,.8,.3,1)}@keyframes vgnn{from{transform:translateX(-120px);opacity:0}}
.vgn .vol{align-self:stretch;margin:0 0 3px 2px;border:1px dashed #6d644f66!important;border-radius:3px;border-bottom:0!important;height:auto;opacity:.55}
.vgn .nab{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;max-height:calc(var(--vh)*52);overflow:auto;scrollbar-gutter:stable}.vgn .nb1{display:grid;grid-template-columns:172px 1fr;gap:4px 12px;align-items:center;padding:10px 12px;border:0;border-radius:4px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1);text-align:left;cursor:pointer}.vgn .nb1:hover:not(:disabled){box-shadow:inset 0 0 0 1px var(--zar)}.vgn .nb1:disabled{opacity:.55;cursor:default}
.vgn .nb1 img{width:172px;grid-row:1/4;align-self:end}.vgn .nb1 b{font:400 17px 'Russo One'}.vgn .nb1 p{margin:0;font:16px/1.2 'PT Sans Narrow';color:var(--t2)}.vgn .nb1 i{font:15px 'PT Mono';font-style:normal;color:var(--zar)}.vgn .nb1 i.z{color:var(--zle)}
.vgn .bts{display:flex;gap:9px;justify-content:flex-end}
@media(max-width:1000px){.vgn .nab{grid-template-columns:repeat(2,1fr)}}@media(max-width:700px){.vgn .nab{grid-template-columns:1fr}#vjz .pr{width:70px}}
`;
/** Kde se dá vagon koupit nebo prodat. Prázdné = tady. */
function nejdeTu(a: Auto): string {
  if (S.vlak?.j) return 'Vlak jede';
  if (a.kde !== odVlaku(S.city)) return 'Vlak stojí jinde';
  return jeMale(odVlaku(S.city)) ? 'Vagony mají jen ve městech' : '';
}
export function vagony(ui: Ui, a: Auto) {
  const G = ui.G as unknown as Hra,
    e = ui.win('vagony', '<div class="vgn"></div>').firstElementChild as HTMLElement;
  let ptam = -1,
    /** právě připojený vagon přijede */ novy = -1;
  const V = a.vag || [],
    mat = G.view.pm,
    /** celá souprava i s volnými místy se vejde vedle sebe, vozy jsou ve správném poměru */ sir = (m: number) =>
      ((m / Math.max(62, delkaLoko(a.t) + (V.length + (volnoVag(a) ? 1 : 0)) * ROZTEC)) * 100).toFixed(3) + '%';
  const proc = (v: VagonD): string => {
    const V = a.vag || [];
    if (v.id !== 'sluzba' && !V.includes('sluzba')) return 'nejdřív služební vůz';
    if (V.filter(x => x === v.id).length >= v.max) return v.max > 1 ? `víc než ${v.max} ne` : 'už ho máš';
    if (!volnoVag(a)) return 'víc jich neutáhne';
    return S.rub < v.cena ? 'málo rublů' : '';
  };
  const kresli = () => {
    const V = a.vag || [],
      tu = nejdeTu(a),
      nast = nejdeNastoupit(a);
    e.innerHTML = `<div class="plate"><b>${O.autoJm(a).toUpperCase()}</b><i>${V.length} z ${vagTah(a)} vagonů</i><span>${cz(Math.floor(S.rub))} ₽</span></div>
    <div class="vgs"><div class="rad"><div style="width:${sir(delkaLoko(a.t))}"><img src="${fotoLoko(a, mat)}" alt=""></div>${V.map((id, i) => {
      const v = VAG[id],
        drzi = i === 0 && V.length > 1;
      return `<button class="vz1 ${tu || drzi ? 'pr0' : ''} ${i === novy ? 'novy' : ''}" style="width:${sir(ROZTEC)}" data-od="${i}" ${T(v.cs, drzi ? 'Drží celou soupravu. Odpojí se až poslední.' : tu || 'Klikni a depo ho vykoupí. Co je uvnitř navíc, zmizí s ním.', [['dají', cz(vykupVagonu(id)) + ' ₽']])}><img src="${fotoVagonu(id, mat)}" alt=""><em>${ptam === i ? 'opravdu prodat?' : ''}</em></button>`;
    }).join(
      ''
    )}${`<div class="vol" style="width:${sir(ROZTEC - 0.6)}" ${T('Volné místo', 'Sem se dá připojit další vagon.')}></div>`.repeat(Math.min(1, volnoVag(a)))}</div></div>
    ${tu ? `<p style="text-align:center;font:18px 'PT Sans Narrow';color:var(--t2);margin:0">${tu}.</p>` : ''}
    <div class="nab">${VAGONY.map(v => {
      const ne = tu || proc(v);
      return `<button class="nb1" data-pr="${v.id}" ${ne ? 'disabled' : ''}><img src="${fotoVagonu(v.id, mat)}" alt="" style="aspect-ratio:${ROZTEC}/${VYSKA}"><b>${v.cs}</b><p>${v.t}</p><i class="${ne === 'málo rublů' ? 'z' : ''}">${ne && ne !== 'málo rublů' && !tu ? ne : cz(v.cena) + ' ₽'}</i></button>`;
    }).join('')}</div>
    ${naVlaku() ? '' : `<div class="bts"><button class="bt g" data-nast ${nast || a.kde !== S.city ? 'disabled' : ''} ${T('Nastoupit', nast || 'Ve vlaku se dá spát, vařit a pracovat. Město zůstane, jak je.')}>${ic('train')}Nastoupit</button></div>`}`;
  };
  kresli();
  e.addEventListener('click', ev => {
    const b = (ev.target as HTMLElement).closest('button') as HTMLButtonElement | null,
      q = b?.dataset;
    if (!b || !q) return;
    if (q.nast !== undefined) {
      ui.close();
      return void nastup(G, a);
    }
    if (nejdeTu(a)) return;
    if (q.pr) {
      const v = VAG[q.pr];
      if (proc(v)) return;
      S.rub -= v.cena;
      pripoj(a, v.id);
      novy = a.vag!.length - 1;
      stat('vagonu');
      zapis('train', `Nový vagon: ${v.cs}`);
      ptam = -1;
      audio.sfx('clank');
      audio.sfx('trade');
      ui.toast(v.cs + ' je připojený', 'train', 1);
    } else if (q.od) {
      const i = +q.od,
        V = a.vag || [];
      if (i === 0 && V.length > 1) return;
      if (ptam !== i) {
        ptam = i;
        audio.sfx('click', { vol: 0.5 });
        return kresli();
      }
      // náklad se do kratšího vlaku musí vejít
      const bez = { ...a, vag: V.filter((_, k) => k !== i) } as Auto;
      if (O.naplneno(a.nak) > O.kapacita(bez) + 0.01) return ui.toast('Náklad by se do zbytku nevešel', 'crate', -1);
      if (naVlaku() && V.length === 1) return ui.toast('Napřed vystup', 'train', -1);
      S.rub += vykupVagonu(V[i]);
      odpoj(a, i);
      ptam = -1;
      audio.sfx('trade');
    } else return;
    if (naVlaku()) prestavVlak(G as any);
    else (G as any).vozySem?.();
    ui.hud();
    G.save();
    kresli();
    novy = -1;
  });
}
let klic = '',
  P: HTMLElement | null = null;
/** Pruh nahoře: kam vlak jede a jak rychle utíká čas, nebo co se dá dělat, když stojí. */
export function lista(G: Hra, j: JizdaV | null) {
  if (SPD.sim) return;
  const a = vlakJa(),
    ui = G.ui as unknown as Ui;
  if (!a) {
    if (P) {
      P.remove();
      P = null;
      klic = '';
    }
    return;
  }
  const k = j ? kdeJede(j) : 0,
    min = j ? Math.max(0, j.t1 - S.t) : 0,
    kl = j ? [j.kam, Math.round(k * 340), Math.ceil(min / (min > 90 ? 30 : 5)), S.vlak!.tempo ?? 1].join() : 'stoji' + S.city;
  if (kl === klic && P?.isConnected) return;
  klic = kl;
  if (!P?.isConnected) {
    P = el('<div id="vjz" class="pl"></div>');
    document.getElementById('hud')?.after(P);
    P.addEventListener('click', ev => {
      const q = (ev.target as HTMLElement).closest('button')?.dataset;
      if (!q) return;
      ev.stopPropagation();
      audio.sfx('click', { vol: 0.5 });
      if (q.t) S.vlak!.tempo = +q.t;
      else if (q.co === 'dojed') dojed(G);
      else if (q.co === 'zvenku') zvenku(G as any);
      else if (q.co === 'mapa') ui.cmd('map');
      else if (q.co === 'vagony') ui.cmd('base');
      else if (q.co === 'ven') G.act(G.floor!.exit![0], false, () => G.exit());
      klic = '';
    });
  }
  P.innerHTML = j
    ? `${ic('train')}<b>${misto(j.kam)!.cs}</b><span class="pr"><i style="width:${(k * 100).toFixed(1)}%"></i><u style="left:${(k * 100).toFixed(1)}%"></u></span><span>${k >= 1 ? 'vjíždí' : 'za ' + trva(Math.max(5, Math.ceil(min / (min > 90 ? 30 : 5)) * (min > 90 ? 30 : 5)) / 60)}</span>
      <span class="tp">${TEMPO.map((_, i) => `<button data-t="${i}" class="${(S.vlak!.tempo ?? 1) === i ? 'on' : ''}" ${T(['Pomalu', 'Normálně', 'Rychle'][i], 'Jak rychle ve vlaku utíká čas.')}>${'▶'.repeat(i + 1)}</button>`).join('')}</span><button data-co="zvenku" ${T('Podívat se zvenku', 'Tvůj vlak v krajině. Zpátky dovnitř kliknutím.', [], 'V')}>${ic('eye')}Zvenku</button><button data-co="dojed" ${T('Počkat', 'Přečká cestu až do cíle. Když se něco stane, vlak zastaví.')}>${ic('clock')}Dojet</button>`
    : `${ic('train')}<b>${misto(odVlaku(S.city))!.cs}</b><button data-co="mapa" class="g" ${T('Vyrazit', 'Vyber na mapě, kam vlak pojede.', [], 'M')}>${ic('map')}Vyrazit</button><button data-co="vagony" ${T('Vagony', 'Připojit nový nebo prodat starý.', [], 'H')}>${ic('vlak')}Vagony</button><button data-co="ven" ${T('Vystoupit', 'Ven do města.')}>${ic('exit')}Vystoupit</button>`;
}
