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
import { dojed, kdeJede, nastup, pristi, TEMPO, zabrzdi } from '../game/jizda-vlaku';
import { DZ, jeZast, opravenaZ, zatarZ, zastM } from '../game/zastavky';
import { stojiJak } from '../game/stojan';
import { SPD } from '../game/units';
import { trva } from './cas';
import { el, ic } from './kit';
import { T } from './rozhovor';
import { zvenku } from '../game/vlak-pohled';
import { ROZTEC } from '../world/vagony3d';
import { delkaLoko, fotoLoko, fotoVagonu, VYSKA } from './vagon3d';
import { htmlNater, htmlVybava, jeSlot, tunSt, TUNCSS } from './tuning';
import { SLOT, STUP, stupen, upV, type Vzhl } from '../data/tuning';
import { dalsiSt, hotovoSt, jeStroj, namontuj, natri } from '../game/tuning';
import { zahoukej } from '../game/stojan';
import { zrusObraz } from '../game/vlak-obraz';

const cz = (n: number) => O.cz(n);
export const VLAKCSS = `${TUNCSS}
.vgn .tabs{margin:0}.vgn .tb{min-height:38px;padding:6px 16px;font:400 15px 'Russo One'}.vgn .tb u{text-decoration:none;font:14px 'PT Mono';opacity:.75}
#vjz{position:absolute;left:50%;top:calc(12px + var(--st));transform:translateX(-50%);z-index:9;display:flex;align-items:center;gap:12px;padding:8px 10px 8px 16px;border-radius:4px;font:16px 'PT Mono';color:var(--t1);white-space:nowrap;pointer-events:auto}
#vjz>.i{font-size:20px;color:var(--zar)}#vjz b{font:400 17px 'Russo One'}#vjz .pr{position:relative;width:170px;height:6px;border-radius:3px;background:#0009}#vjz .pr i{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:var(--zar)}#vjz .pr u{position:absolute;top:-6px;width:4px;height:18px;margin-left:-2px;border-radius:2px;background:var(--t1)}
#vjz .n{color:var(--zar)}#vjz .z{color:var(--zle)}#vjz .tp{display:flex;gap:3px}#vjz button{height:32px;min-width:36px;padding:0 10px;border:0;border-radius:3px;background:#14130ebb;box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);font:400 14px 'Russo One';display:inline-flex;gap:6px;align-items:center;cursor:pointer}#vjz button:hover{color:var(--t0)}#vjz button.on{background:var(--zar);color:#1a1408}#vjz button.g{background:var(--zar);color:#1a1408}
.boj #vjz,.kino #vjz,.scena #vjz,.vevl .nb[data-a=stavba]{display:none}
.vgn{width:min(1120px,calc(var(--vw)*94));display:grid;gap:12px}.vgn .plate{margin:0;display:flex;align-items:center;gap:14px;padding-right:46px}.vgn .plate b{font-size:20px}.vgn .plate span{margin-left:auto;font:16px 'PT Mono'}
.vgn .vgs{position:relative;padding:26px 14px 0;border-radius:4px;background:radial-gradient(90% 70% at 50% 100%,#3a3428 0,#1b1d1f 55%,#0c0f14);overflow:hidden}.vgn .vgs:after{content:'';position:absolute;left:0;right:0;bottom:0;height:15px;background:linear-gradient(#5a5348 0 2px,#0000 2px),repeating-linear-gradient(90deg,#3b2f23 0 9px,#0000 9px 24px),#191714}
.vgn .rad{position:relative;z-index:1;display:flex;flex-direction:row-reverse;justify-content:center;align-items:flex-end;margin-bottom:12px}.vgn .rad>*{flex:none;display:block;border:0;background:none;padding:0;margin:0}.vgn .rad img{display:block;width:100%;pointer-events:none}
.vgn .vz1{position:relative;cursor:pointer;color:var(--t1);transition:filter .15s}.vgn .vz1.pr0{cursor:default}.vgn .vz1:not(.pr0):hover{filter:brightness(1.3)}.vgn .vz1 em{position:absolute;left:50%;top:6%;transform:translateX(-50%);white-space:nowrap;padding:3px 8px;border-radius:3px;background:#14130eee;box-shadow:0 0 0 1px var(--zle);font:14px 'PT Mono';font-style:normal;color:var(--zle)}.vgn .vz1 em:empty{display:none}
.vgn .vz1.novy img{animation:vgnn .7s cubic-bezier(.2,.8,.3,1)}@keyframes vgnn{from{transform:translateX(-120px);opacity:0}}
.vgn .vol{align-self:stretch;margin:0 0 3px 2px;border:1px dashed #6d644f66!important;border-radius:3px;border-bottom:0!important;height:auto;opacity:.55}
.vgn .nab{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;max-height:calc(var(--vh)*52);overflow:auto;scrollbar-gutter:stable}.vgn .nb1{display:grid;grid-template-columns:172px 1fr;gap:4px 12px;align-items:center;padding:10px 12px;border:0;border-radius:4px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1);text-align:left;cursor:pointer}.vgn .nb1:hover:not(:disabled){box-shadow:inset 0 0 0 1px var(--zar)}.vgn .nb1:disabled{opacity:.55;cursor:default}
.vgn .nb1 img{width:172px;grid-row:1/4;align-self:end}.vgn .nb1 b{font:400 17px 'Russo One'}.vgn .nb1 p{margin:0;font:16px/1.2 'PT Sans Narrow';color:var(--t2)}.vgn .nb1 i{font:15px 'PT Mono';font-style:normal;color:var(--zar)}.vgn .nb1 i.z{color:var(--zle)}
.vgn .nb1.zd{box-shadow:inset 3px 0 0 var(--dobre),inset 0 0 0 1px var(--l3)}.vgn .nb1.zd i{color:var(--dobre)}
.vgn .bts{display:flex;gap:9px;justify-content:flex-end}
@media(max-width:1000px){.vgn .nab{grid-template-columns:repeat(2,1fr)}}@media(max-width:700px){.vgn .nab{grid-template-columns:1fr}}
@media(max-width:1000px){#vjz{top:calc(70px + var(--st));gap:6px;padding:5px 6px 5px 10px;font-size:14px}#vjz b{font-size:15px}#vjz .pr{width:60px}#vjz button{padding:0 8px;font-size:13px}}@media(max-width:600px){#vjz{left:8px;right:8px;top:auto;bottom:calc(152px + var(--sb));transform:none;flex-wrap:wrap;justify-content:center;white-space:normal}}
`;
/** Kde se dá vagon koupit nebo prodat. Prázdné = tady. */
function nejdeTu(a: Auto): string {
  if (S.vlak?.j) return 'Vlak jede';
  if (a.kde !== odVlaku(S.city)) return 'Vlak stojí jinde';
  return jeMale(odVlaku(S.city)) ? 'Vagony mají jen ve městech' : '';
}
type Zal = 'vagony' | 'vybava' | 'nater';
/** @param kam která záložka se otevře; jméno místa na vlaku otevře výbavu přímo na něm */
export function vagony(ui: Ui, a: Auto, kam: Zal | string = 'vagony') {
  const G = ui.G as unknown as Hra,
    e = ui.win('vagony', '<div class="vgn"></div>').firstElementChild as HTMLElement;
  let zal: Zal = jeSlot(kam) ? 'vybava' : jeStroj(a.t) ? (kam as Zal) : 'vagony';
  const Q = tunSt(a, jeSlot(kam) ? kam : 'stroj');
  let ptam = -1,
    /** právě připojený vagon přijede */ novy = -1;
  const V = a.vag || [],
    mat = G.view.pm,
    /** celá souprava i s volnými místy se vejde vedle sebe, vozy jsou ve správném poměru */ sir = (m: number) =>
      ((m / Math.max(62, delkaLoko(a.t, a.up) + (V.length + (volnoVag(a) ? 1 : 0)) * ROZTEC)) * 100).toFixed(3) + '%';
  const proc = (v: VagonD): string => {
    const V = a.vag || [];
    if (v.id !== 'sluzba' && !V.includes('sluzba')) return 'nejdřív služební vůz';
    if (V.filter(x => x === v.id).length >= v.max) return v.max > 1 ? `víc než ${v.max} ne` : 'už ho máš';
    if (!volnoVag(a)) return 'víc jich neutáhne';
    return !zTrati(v.id) && S.rub < v.cena ? 'málo rublů' : '';
  };
  /** vagon, který hráč zachránil na trati a čeká jen na připojení */
  const zTrati = (id: string) => !!S.vagNaz?.includes(id),
    /** kde se dá připojit: v depu, nebo přímo na trati */ kdePr = (id: string) =>
      zTrati(id) && jeZast(odVlaku(S.city)) && a.kde === odVlaku(S.city) && !S.vlak?.j ? '' : nejdeTu(a);
  const kresli = () => {
    const V = a.vag || [],
      tu = nejdeTu(a),
      nast = nejdeNastoupit(a);
    const hot = hotovoSt(a),
      hlava = `<div class="plate"><b>${O.autoJm(a).toUpperCase()}</b><span>${cz(Math.floor(S.rub))} ₽</span></div>${
        jeStroj(a.t)
          ? `<div class="tabs">${(
              [
                ['vagony', 'vlak', 'Vagony', `${V.length}/${vagTah(a)}`],
                ['vybava', 'wrench', 'Výbava', hot.join('/')],
                ['nater', 'barva', 'Nátěr', '']
              ] as const
            )
              .map(([k, i, cs, n]) => `<button class="tb ${zal === k ? 'on' : ''}" data-zal="${k}">${ic(i)}${cs}${n ? `<u>${n}</u>` : ''}</button>`)
              .join('')}</div>`
          : ''
      }`;
    if (zal !== 'vagony') {
      e.innerHTML = hlava + (zal === 'vybava' ? htmlVybava(a, Q, mat) : htmlNater(a, Q, mat));
      Q.nove = false;
      return;
    }
    e.innerHTML = `${hlava}
    <div class="vgs"><div class="rad"><div style="width:${sir(delkaLoko(a.t, a.up))}"><img src="${fotoLoko({ ...a, up: upV(a) }, mat)}" alt=""></div>${V.map(
      (id, i) => {
        const v = VAG[id],
          drzi = i === 0 && V.length > 1;
        return `<button class="vz1 ${tu || drzi ? 'pr0' : ''} ${i === novy ? 'novy' : ''}" style="width:${sir(ROZTEC)}" data-od="${i}" ${T(v.cs, drzi ? 'Drží celou soupravu. Odpojí se až poslední.' : tu || 'Klikni a depo ho vykoupí. Co je uvnitř navíc, zmizí s ním.', [['dají', cz(vykupVagonu(id)) + ' ₽']])}><img src="${fotoVagonu(id, mat, a.up, i)}" alt=""><em>${ptam === i ? 'opravdu prodat?' : ''}</em></button>`;
      }
    ).join(
      ''
    )}${`<div class="vol" style="width:${sir(ROZTEC - 0.6)}" ${T('Volné místo', 'Sem se dá připojit další vagon.')}></div>`.repeat(Math.min(1, volnoVag(a)))}</div></div>
    ${tu && !S.vagNaz?.length ? `<p style="text-align:center;font:18px 'PT Sans Narrow';color:var(--t2);margin:0">${tu}.</p>` : ''}
    <div class="nab">${VAGONY.map(v => {
      const zd = zTrati(v.id),
        nz = !kdePr(v.id) && proc(v),
        /** druhý stejný vůz se nehodí: depo ho vykoupí */ vyk = zd && !tu && !!nz && nz !== 'nejdřív služební vůz' && nz !== 'víc jich neutáhne',
        ne = vyk ? '' : kdePr(v.id) || nz;
      return `<button class="nb1 ${zd ? 'zd' : ''}" data-pr="${v.id}" ${ne ? 'disabled' : ''}><img src="${fotoVagonu(v.id, mat, a.up)}" alt="" style="aspect-ratio:${ROZTEC}/${VYSKA}"><b>${v.cs}</b><p>${v.t}</p><i class="${ne === 'málo rublů' ? 'z' : ''}">${ne && ne !== 'málo rublů' && (!tu || zd) ? ne.toLowerCase() : vyk ? `z trati, prodat za ${cz(vykupVagonu(v.id))} ₽` : zd ? 'z trati, zdarma' : cz(v.cena) + ' ₽'}</i></button>`;
    }).join('')}</div>
    ${naVlaku() ? '' : `<div class="bts"><button class="bt g" data-nast ${nast || a.kde !== S.city ? 'disabled' : ''} ${T('Nastoupit', nast || 'Ve vlaku se dá spát, vařit a pracovat. Město zůstane, jak je.')}>${ic('train')}Nastoupit</button></div>`}`;
  };
  /** Po každé změně na vlaku: město i pohled z okna ho ukážou nový. */
  const zmena = () => {
    if (naVlaku()) zrusObraz();
    else (G as any).vozySem?.();
    ui.hud();
    G.save();
    kresli();
  };
  /** Kliknutí ve výbavě a v nátěru; pravda = bylo to tam. */
  const tuning = (q: DOMStringMap): boolean => {
    if (q.zal) {
      zal = q.zal as Zal;
      audio.sfx('click', { vol: 0.5 });
      kresli();
    } else if (q.ms) {
      Object.assign(Q, tunSt(a, q.ms), { vz: Q.vz, posl: Q.posl });
      audio.sfx('click', { vol: 0.5 });
      kresli();
    } else if (q.mon !== undefined) {
      const d = dalsiSt(a, Q.slot)!,
        r = namontuj(G, a, Q.slot);
      if (r !== 'ok') return (ui.toast(r, 'wrench', -1), true);
      audio.sfx('svar');
      audio.sfx('clank');
      if (Q.slot === 'pistala') setTimeout(() => audio.sfx(('pistala' + STUP[d.id].n) as 'pistala1', { vol: 0.6 }), 700);
      else if (STUP[d.id].n > 1) setTimeout(() => audio.sfx('objev', { vol: 0.5 }), 500);
      ui.toast(d.cs, SLOT[Q.slot].ic, 1);
      Object.assign(Q, { nove: true, n: stupen(a.up, Q.slot) });
      zmena();
    } else if (q.vz) {
      const [k, id] = q.vz.split(':') as [Vzhl, string];
      Q.vz[k] = id;
      Q.posl = k;
      audio.sfx('click', { vol: 0.5 });
      kresli();
    } else if (q.zpet !== undefined) {
      Q.vz = {};
      kresli();
    } else if (q.natri !== undefined) {
      for (const [k, id] of Object.entries(Q.vz) as [Vzhl, string][]) {
        const r = natri(a, k, id);
        if (r !== 'ok') return (ui.toast(r, 'barva', -1), true);
      }
      Q.vz = {};
      Q.nove = true;
      Q.posl = 'b';
      audio.sfx('trade');
      ui.toast('Vlak má nový kabát', 'barva', 1);
      zmena();
    } else return false;
    return true;
  };
  kresli();
  e.addEventListener('change', ev => {
    const i = ev.target as HTMLInputElement;
    if (i.tagName !== 'INPUT') return;
    a.jm = i.value.replace(/[<>&"]/g, '').trim() || undefined;
    Q.posl = 'b';
    zmena();
  });
  e.addEventListener('click', ev => {
    const b = (ev.target as HTMLElement).closest('button') as HTMLButtonElement | null,
      q = b?.dataset,
      nh = (ev.target as HTMLElement).closest<HTMLElement>('[data-nh]')?.dataset.nh;
    if (!b && nh) {
      Q.n = +nh;
      if (Q.slot === 'pistala') audio.sfx(('pistala' + nh) as 'pistala1', { vol: 0.35 });
      else audio.sfx('click', { vol: 0.5 });
      return kresli();
    }
    if (!b || !q) return;
    if (tuning(q)) return;
    if (q.nast !== undefined) {
      ui.close();
      return void nastup(G, a);
    }
    if (nejdeTu(a) && !(q.pr && !kdePr(q.pr))) return;
    if (q.pr) {
      const v = VAG[q.pr];
      const pz = proc(v);
      if (pz) {
        if (!zTrati(v.id) || nejdeTu(a) || pz === 'nejdřív služební vůz' || pz === 'víc jich neutáhne') return;
        S.vagNaz!.splice(S.vagNaz!.indexOf(v.id), 1);
        S.rub += vykupVagonu(v.id);
        audio.sfx('trade');
        ui.hud();
        G.save();
        return kresli();
      }
      if (zTrati(v.id)) S.vagNaz!.splice(S.vagNaz!.indexOf(v.id), 1);
      else S.rub -= v.cena;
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
/** Co je na trati jako další a tlačítko, které u toho zastaví. */
function zastBtn(j: JizdaV, d: { id: string; k: number } | null | undefined): string {
  if (!d) return '';
  const z = zastM(d.id)!,
    D = DZ[z.typ],
    q = zatarZ(z.id),
    za = Math.max(5, Math.round(((d.k - kdeJede(j)) * ((j.puv?.t1 ?? j.t1) - j.t0)) / 5) * 5) / 60;
  return `<button data-co="stuj" class="${j.puv ? 'on' : ''}" ${T(
    z.cs,
    j.puv
      ? 'Vlak tu zastaví. Ještě to můžeš zrušit a jet dál.'
      : opravenaZ(z.id)
        ? 'Opravená zastávka. Je tu bezpečno.'
        : q
          ? 'Trať je tu přehrazená.'
          : D.t,
    [['bude za', trva(za)]]
  )}>${ic(D.ic)}${j.puv ? 'Zastaví' : 'Zastavit'}: ${D.cs}</button>`;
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
    /** zastávka, u které se dá zabrzdit, nebo už se k ní brzdí */ dalsi = j && k < 1 ? pristi(j) : null,
    st = j ? null : stojiJak(),
    kl = j
      ? [j.kam, Math.round(k * 340), Math.ceil(min / (min > 90 ? 30 : 5)), S.vlak!.tempo ?? 1, dalsi?.id, !!j.puv].join()
      : 'stoji' + S.city + (st ? Math.floor(st.h * 2) + st.t : '') + (a.dal?.kam || '');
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
      else if (q.co === 'stuj') zabrzdi(G);
      else if (q.co === 'mapa') ui.map('zeme', a.dal?.kam);
      else if (q.co === 'vagony') ui.cmd('base');
      else if (q.co === 'houkni') zahoukej(G);
      else if (q.co === 'ven') G.act(G.floor!.exit![0], false, () => G.exit());
      klic = '';
    });
  }
  P.innerHTML = j
    ? `${ic('train')}<b>${misto(j.kam)!.cs}</b><span class="pr"><i style="width:${(k * 100).toFixed(1)}%"></i><u style="left:${(k * 100).toFixed(1)}%"></u></span><span>${k >= 1 ? 'vjíždí' : 'za ' + trva(Math.max(5, Math.ceil(min / (min > 90 ? 30 : 5)) * (min > 90 ? 30 : 5)) / 60)}</span>
      <span class="tp">${TEMPO.map((_, i) => `<button data-t="${i}" class="${(S.vlak!.tempo ?? 1) === i ? 'on' : ''}" ${T(['Pomalu', 'Normálně', 'Rychle'][i], 'Jak rychle ve vlaku utíká čas.')}>${'▶'.repeat(i + 1)}</button>`).join('')}</span><button data-co="zvenku" ${T('Podívat se zvenku', 'Tvůj vlak v krajině. Zpátky dovnitř kliknutím.', [], 'V')}>${ic('eye')}Zvenku</button>${zastBtn(j, dalsi)}<button data-co="dojed" ${T('Počkat', 'Přečká cestu až do cíle. Když se něco stane, vlak zastaví.')}>${ic('clock')}Dojet</button><button data-co="houkni" ${T('Zahoukat', stupen(a.up, 'pistala') ? 'Kdo jde po kolejích, ten se zdrží.' : 'Jen tak pro radost. Lepší houkačka jde koupit mezi výbavou.')}>${ic('sirena')}</button>`
    : `${ic('train')}<b>${misto(odVlaku(S.city))!.cs}</b>${
        st
          ? `<span class="${st.zle ? 'z' : st.h > 3 ? 'n' : ''}" ${T('Vlak stojí na trati', 'Svítí a kouří, je vidět zdaleka. Čím déle stojí, tím spíš k němu někdo přijde. U opravené zastávky je klid.', [['stojí', trva(Math.max(0.5, Math.round(st.h * 2) / 2))]])}>${st.t}</span>`
          : ''
      }<button data-co="mapa" class="g" ${T('Vyrazit', a.dal ? 'Původní cíl je na mapě vybraný, změnit ho můžeš.' : 'Vyber na mapě, kam vlak pojede.', [], 'M')}>${ic('map')}${a.dal ? 'Dál: ' + misto(a.dal.kam)!.cs : 'Vyrazit'}</button><button data-co="vagony" ${T('Vlak', 'Vagony, vylepšení a nátěr.', [], 'H')}>${ic('vlak')}Vlak</button><button data-co="houkni" ${T('Zahoukat', stupen(a.up, 'pistala') ? 'Kdo jde po kolejích, ten se zdrží.' : 'Jen tak pro radost. Lepší houkačka jde koupit mezi výbavou.')}>${ic('sirena')}</button><button data-co="ven" ${T('Vystoupit', 'Ven do města.')}>${ic('exit')}Vystoupit</button>`;
}
