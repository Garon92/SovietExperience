// Tržiště: dvanáct druhů zboží se živou cenou, vlastní věci na prodej, zakázky, půjčky, dluhy a pult pod pultem.
import { misto, obecM } from '../data/mista';
import type { Ui } from './ui';
import { S, St, it, cityS, dayN, kg, maxKg, val, um, clamp, take } from '../core/state';
import { ic, im, itm, el, dni } from './kit';
import { trhZavren, nakupV } from '../game/vliv';
import { audio } from '../audio/audio';
import { ITEMS } from '../data/items';
import { MESTO } from '../data/cities';
import { AUT } from '../data/auta';
import * as O from '../game/obchod';
import { ZBOZI, ZB } from '../data/zbozi';
import { T } from './rozhovor';
import { kmI } from '../game/svaz';
import { kmM } from '../game/doprava';
import { dluznik } from '../game/dluznik';
const cz = O.cz;
export const TRHCSS = `
.trh{width:min(1180px,95vw);height:min(86vh,760px);display:grid;grid-template-rows:auto auto 1fr;gap:9px}.trh .plate{margin:0;display:flex;align-items:center;gap:14px}.trh .plate b{font-size:23px}.trh .plate span{margin-left:auto;font:400 19px 'Russo One'}
.trh .tl{display:grid;grid-template-columns:1fr 318px;gap:10px;min-height:0}.trh .lst{overflow:auto;padding:4px 10px 8px}.trh .bok{overflow:auto;display:flex;flex-direction:column;gap:9px}.trh .bok .dk{padding:10px 12px;border-radius:4px}.trh .bok h3{font-size:16px;color:#e9dba9;margin:0 0 7px;display:flex;gap:8px;align-items:center}.trh .bok h3 .i{color:#d9b45a;font-size:19px}
.tdr{display:grid;grid-template-columns:44px minmax(74px,1fr) 58px 104px 62px minmax(118px,1.15fr) 154px;align-items:center;gap:9px;min-height:47px;border-bottom:1px solid #5d4d2c55;padding:0 4px}.tdr.h{min-height:24px;font:14px 'PT Mono';color:#6b5227;position:sticky;top:0;background:#cdbb8a;z-index:1}.tdr>b{font:400 17px 'Russo One';color:#2a1c0a}.tdr>b small{display:block;font:13.5px 'PT Mono';color:#6b5227}.tdr .c{font:400 21px 'Russo One';color:#2a1c0a;text-align:right}.tdr .z{height:11px;background:#0003;box-shadow:inset 0 0 0 1px #5d4d2c88;position:relative}.tdr .z i{position:absolute;inset:0 auto 0 0;background:#7a5a2c}.tdr .z.lo i{background:#a3301c}.tdr .it{width:42px;height:42px}
.kam{display:flex;gap:6px;align-items:center;font:15px 'PT Mono';white-space:nowrap;overflow:hidden}.kam .i{font-size:17px;flex:none}.kam u{text-decoration:none;color:#6b5227;margin-left:auto}.tdr .kp{display:grid;grid-template-columns:1fr 1fr;gap:5px}.tdr .kp button{height:34px;border-radius:3px;font:400 14px 'Russo One';color:#f3e7c0;background:linear-gradient(#5e7434,#3e5222);box-shadow:inset 0 0 0 1px #2c3b16,0 1px 2px #0006;padding:0 4px;white-space:nowrap}.tdr .kp button.p{background:linear-gradient(#8a6a32,#61481c);box-shadow:inset 0 0 0 1px #46330f,0 1px 2px #0006}.tdr .kp button:hover{filter:brightness(1.14)}.tdr .kp button:disabled{filter:grayscale(1) brightness(.75);opacity:.5}
.krok{display:flex;gap:4px;align-items:center;flex-wrap:wrap}.krok button{height:34px;padding:0 11px;border-radius:3px;background:#14170fcc;box-shadow:inset 0 0 0 1px #4a5040;color:#cdbf95;font:400 14px 'Russo One'}.krok button.on{background:#6b5a24;color:#fff2c4;box-shadow:inset 0 0 0 1px #d9b45a}.krok button:hover{filter:brightness(1.2)}.krok .sp0{flex:1}
.zak{display:grid;grid-template-columns:46px 1fr auto;gap:3px 10px;align-items:center;padding:8px 10px;border-radius:3px;background:#e9dcb4a8;box-shadow:inset 0 0 0 1px #6b572f;margin:7px 0;color:#2a1c0a}.zak .it{width:46px;height:46px;grid-row:1/3}.zak b{font:400 16.5px 'Russo One'}.zak small{font:14.5px 'PT Mono';color:#5d4a24;grid-column:2}.zak .od{font:400 19px 'Russo One';color:#3f5a18}.zak .bt{min-height:36px;grid-column:3;grid-row:1/3;align-self:center}.zak.pult{background:#2a2620cc;color:#e6d9ae;box-shadow:inset 0 0 0 1px #6b572f}.zak.pult small{color:#b3a67f}
.trh .zp{display:flex;gap:8px;align-items:center;font:15px 'PT Mono';color:#d8caa0;padding:5px 0;border-top:1px solid #6b6a4e44}.trh .zp .i{font-size:18px;color:#d9b45a;flex:none}.trh .mal .zak{background:none;box-shadow:none;border-top:1px solid #6b6a4e44;border-radius:0;color:#e6d9ae;margin:0;padding:6px 0;grid-template-columns:38px 1fr}.trh .mal .zak .it{width:38px;height:38px}.trh .mal .zak small{color:#b3a67f}.trh .mal .zak b{font-size:14.5px}
.vyk{display:flex;flex-wrap:wrap;gap:6px;padding:10px 0}.vyk .it{width:64px;height:64px}
@media(max-width:900px){.trh .tl{grid-template-columns:1fr}.trh .bok{display:none}.tdr{grid-template-columns:38px 1fr 48px 130px}.tdr>:nth-child(4),.tdr>:nth-child(5),.tdr>:nth-child(6){display:none}}
`;
const spark = (p: number[], tr: number) => {
  if (p.length < 2) return '<i></i>';
  const a = Math.min(...p),
    k = Math.max(...p) - a || 1,
    P = p.map((v, i) => `${((i * 92) / (p.length - 1) + 3).toFixed(1)},${(27 - ((v - a) / k) * 21).toFixed(1)}`),
    q = P[P.length - 1].split(',');
  return `<svg width="100" height="32" style="display:block"><polyline points="${P.join(' ')}" fill="none" stroke="#5a3a1c" stroke-width="2" stroke-linejoin="round"/><circle cx="${q[0]}" cy="${q[1]}" r="3.6" fill="${tr > 0.04 ? '#a3301c' : tr < -0.04 ? '#4a6b26' : '#5a3a1c'}" stroke="#d9c99c" stroke-width="1.5"/></svg>`;
};
const TABY: [string, string, string][] = [
  ['zbozi', 'graf', 'Zboží'],
  ['vykup', 'bag', 'Výkup'],
  ['zakazky', 'papir', 'Zakázky'],
  ['pujcky', 'banka', 'Dluhy'],
  ['pult', 'spy', 'Pod pultem'],
  ['regal', 'crate', 'Ze skladu']
];
export type TrhTab = 'zbozi' | 'vykup' | 'zakazky' | 'pujcky' | 'pult' | 'regal';
export function trh(ui: Ui, tab0: TrhTab = 'zbozi') {
  if (trhZavren()) return ui.toast('Zákaz vycházení. Trh otevře ráno', 'locked', -1);
  const G = ui.G,
    w = ui.win('trh', '<div class="trh"></div>', {}),
    e = w.querySelector('.trh') as HTMLElement;
  let tab: TrhTab = tab0,
    kam: O.Kam = O.autaTu()[0]?.id || (S.city === G.c.id && Object.keys(cityS().stations).length ? 'sklad' : 'batoh'),
    krok = 1; // 0 = kus, 1 = bedna, 2 = deset beden, 3 = co se vejde
  audio.scene('trade');
  const mena = () => (O.smena() ? 'na účtu' : '₽'),
    castka = (v: number) => cz(v) + (O.smena() ? '' : ' ₽'),
    kolik = (ks: number, max: number) => clamp(krok === 0 ? 1 : krok === 1 ? ks : krok === 2 ? ks * 10 : max, 0, max),
    kde = (m: string) => (m === obecM(S.city) ? 'tady' : `${MESTO[m].cs}, ${cz(Math.round(kmI(O.ix(S.city), O.ix(m)) / 10) * 10)} km`),
    kamJm = (k: O.Kam) => (k === 'batoh' ? 'Batoh' : k === 'sklad' ? 'Sklad' : O.autoJm(S.auta!.find(a => a.id === k))),
    kamPl = (k: O.Kam) =>
      k === 'batoh'
        ? `${Math.round(kg())}/${maxKg()} kg`
        : k === 'sklad'
          ? ''
          : `${Math.round(O.naplneno(O.nakladK(k)))}/${Math.round(O.kapacita(S.auta!.find(a => a.id === k)))} beden`;
  const zbozi = () =>
    `<div class="tdr h"><span></span><span></span><span style="text-align:right">cena</span><span>30 dní</span><span>zásoba</span>${
      ZBOZI.some(z => O.kamS(z.id))
        ? '<span>kam, nebo odkud</span>'
        : `<span ${T('Ceny jinde', 'Dozvíš se je z rádia, od řidičů a z vlastních cest.', [])}>jinde? poví rádio</span>`
    }<span></span></div>` +
    ZBOZI.map((z, k) => {
      const c = O.znama(S.city, z.id)!.c,
        L = O.nakladK(kam),
        mam = L.filter(s => s.i === z.i).reduce((a, s) => a + s.n, 0),
        dni = O.svaz().zasobaDni(S.city, z.id),
        s = O.kamS(z.id),
        tr = O.trend(z.id),
        nk = kolik(z.ks, Math.min(O.vejde(kam, z.i), O.naSklade(z.i))),
        np = kolik(z.ks, mam),
        ck = nk ? O.cenaKoupe(z.i, nk) : 0,
        cp = np ? O.cenaProdeje({ i: z.i, n: np }, np) : 0;
      return `<div class="tdr" ${T(z.cs, 'Do bedny se vejde ' + z.ks + ' kusů.', [['vozí se odsud', z.kde], ['běžná cena', cz(ITEMS[z.i].val) + ' ₽', 0], ...(nakupV() > 1.01 ? [['tisk talónů', '+' + Math.round((nakupV() - 1) * 100) + ' %', -1]] : []), ...(nakupV(z.id) > nakupV() * 1.5 ? [['neúroda', '2×', -1]] : []), ['zásoba na', Math.round(dni) + ' dní', dni < 9 ? -1 : 0]] as any)}><div class="it">${im(z.i)}</div><b>${z.cs}${mam ? `<small>mám ${cz(mam)}</small>` : ''}</b><span class="c">${cz(c)}</span>${spark(O.krivka(S.city, z.id), tr)}<div class="z ${dni < 9 ? 'lo' : ''}"><i style="width:${clamp(dni * 2.2, 4, 100)}%"></i></div>${
        s
          ? `<div class="kam" style="color:${s.prodat ? '#3f5a18' : '#7a3418'};opacity:${s.stari > 14 ? 0.55 : 1}" ${T(
              MESTO[s.mesto].cs,
              s.prodat ? 'Tam za to dají víc.' : 'Tam je to levnější.',
              [
                ['cena tam', cz(s.c)],
                ['daleko', cz(kmM(S.city, s.mesto)) + ' km'],
                ['zpráva stará', s.stari + (s.stari === 1 ? ' den' : s.stari < 5 && s.stari ? ' dny' : ' dní')]
              ] as any
            )}>${ic(s.prodat ? 'truck' : 'cart')}${MESTO[s.mesto].cs}<u>${cz(s.c)}</u></div>`
          : '<span></span>'
      }<div class="kp"><button class="p" data-p="${k}" ${np ? '' : 'disabled'} ${T('Prodat ' + (np || '') + '×', 'Čím víc prodáš, tím míň dají.', [['dostaneš', castka(cp)]] as any)}>${np ? '+' + cz(cp) : 'Prodat'}</button><button data-k="${k}" ${nk && ck <= O.naUctu() + 0.5 ? '' : 'disabled'} ${T('Koupit ' + (nk || '') + '×', 'Čím víc koupíš, tím dráž.', [['zaplatíš', castka(ck)]] as any)}>${nk ? '−' + cz(ck) : 'Koupit'}</button></div></div>`;
    }).join('');
  let V: St[] = [];
  const vykup = () => {
    V = O.nakladK(kam)
      .filter(s => !ZBOZI.some(z => z.i === s.i))
      .sort((a, b) => O.cenaProdeje(b) - O.cenaProdeje(a));
    return `<div class="vyk">${V.map((s, i) => itm(s, 'v' + i)).join('') || '<p class="mono" style="color:#3a2a14">Nic, co by chtěli.</p>'}</div>`;
  };
  const zakH = (z: O.Zak, moje: boolean, i: number) => {
    const tu = z.kam === obecM(S.city),
      ma = O.poRuce(z.i),
      zb = z.do - dayN(),
      popis =
        z.typ === 'odvoz' || z.typ === 'tajny'
          ? `${kde(z.kam)} · ${zb < 0 ? 'pozdě' : 'do ' + zb + ' dní'}`
          : `${moje ? `${Math.min(ma, z.n)}/${z.n}` : 'sežeň sám' + (S.zena ? 'a' : '')} · do ${zb} dní${z.typ === 'staly' ? ` · ${(z.x || 0) + 1}. ze ${z.kolik}` : ''}`;
    return `<div class="zak" ${T(
      { dovoz: 'Shání se tu', odvoz: 'Převoz', staly: 'Stálý odběr', tajny: 'Tajný náklad' }[z.typ],
      {
        dovoz: 'Přivez to a dostaneš zaplaceno.',
        odvoz: 'Náklad dostaneš hned. Kdo ho nedoveze, platí.',
        staly: 'Vždycky po pěti dnech znovu, o kousek dráž.',
        tajny: 'Hlídky by to neměly vidět.'
      }[z.typ],
      [
        ['zadal', z.kdo],
        ['pokuta', cz(z.pok) + ' ₽', -1]
      ] as any
    )}><div class="it">${im(z.i)}<i class="n">${z.n}</i></div><b>${ITEMS[z.i].cs}${z.typ === 'tajny' ? ' ' + ic('secret') : ''}</b><small>${popis}</small>${
      moje
        ? tu
          ? O.cekaZak(z)
            ? `<span class="od" style="grid-column:3;grid-row:1/3">za ${dni(O.cekaZak(z))}</span>`
            : `<button class="bt g" data-hot="${i}" ${ma >= z.n ? '' : 'disabled'}>${ic('check')}${cz(z.cena)} ₽</button>`
          : `<span class="od" style="grid-column:3;grid-row:1/3">${cz(z.cena)}</span>`
        : `<button class="bt" data-vem="${i}">${cz(z.cena)} ₽</button>`
    }</div>`;
  };
  const zakazky = () => {
    const A = O.nabidky(),
      B = O.mojeZak();
    return `<h3 style="color:#2a1c0a;margin:10px 0 2px;font-size:18px">Nabídky</h3>${A.map((z, i) => zakH(z, false, i)).join('') || '<p class="mono">Zítra přijdou nové.</p>'}${B.length ? `<h3 style="color:#2a1c0a;margin:14px 0 2px;font-size:18px">Moje</h3>${B.map((z, i) => zakH(z, true, i)).join('')}` : ''}`;
  };
  const pujcky = () => {
    const P = O.PUJCKY(),
      dl = (S.dluhy || []).length > 1;
    return `<h3 style="color:#2a1c0a;margin:10px 0 6px;font-size:18px">Kooperativa půjčí</h3><div style="display:flex;gap:9px;flex-wrap:wrap">${P.map(v => `<button class="bt" data-puj="${v}" ${dl ? 'disabled' : ''} ${T('Půjčka', 'Vrátíš do čtrnácti dnů. Potom chodí vymahači.', [['vrátíš', cz(Math.round(v * (1 + O.urok() / 100))) + ' ₽', -1]] as any)}>${ic('coin')}${cz(v)} ₽</button>`).join('')}</div>
    <h3 style="color:#2a1c0a;margin:16px 0 2px;font-size:18px">Dlužíš</h3>${
      (S.dluhy || [])
        .map(
          (d, i) =>
            `<div class="zak" style="grid-template-columns:1fr auto"><b>${O.VERITEL[d.kdo] || d.kdo}</b><small style="grid-column:1">${d.do < dayN() ? '<span style="color:#a3301c">po splatnosti</span>' : 'do ' + (d.do - dayN()) + ' dní'}</small><button class="bt" style="grid-column:2" data-spl="${i}" ${S.rub >= d.kolik ? '' : 'disabled'}>Splatit ${cz(d.kolik)} ₽</button></div>`
        )
        .join('') || '<p class="mono" style="color:#3a2a14">Nikomu nic.</p>'
    }
    <h3 style="color:#2a1c0a;margin:16px 0 2px;font-size:18px">Dluží tobě</h3>${dluznik.html(cz)}`;
  };
  /** Řádky pultu a regálu: věc s vysvětlivkou, kdy přijdou nové a cena. */
  const radky = (P: O.Pult, d: string) =>
    P.L.map(
      (x, i) =>
        `<div class="zak pult">${x.up ? `<div class="it" ${T('Plán úpravy', 'Naučí tě novou úpravu do dílny.')}>${ic('plan').replace('class="i"', 'class="i" style="font-size:34px;color:#8fc3ff"')}</div>` : itm(x.s, '').replace(' data-k=""', '')}<b>${x.up ? 'Plán úpravy' : it(x.s).cs}</b><small>${x.s.jm ? 'jediná na světě' : x.up ? 'do dílny' : 'nové za ' + dni(P.den + 3 - dayN())}</small><button class="bt" data-${d}="${i}" ${S.rub >= x.c ? '' : 'disabled'}>${cz(x.c)} ₽</button></div>`
    ).join('') || '<p class="mono" style="color:#3a2a14">Vyprodáno.</p>';
  const regal = () => `<h3 style="color:#2a1c0a;margin:10px 0 2px;font-size:18px">Ze skladu pro známé</h3>${radky(O.regal(), 'reg')}`;
  const pult = () => {
    if (!O.znamPult())
      return `<div style="text-align:center;padding:60px 20px;color:#3a2a14">${ic('locked').replace('class="i"', 'class="i" style="font-size:64px"')}<p style="font:400 19px 'Russo One';margin:12px 0 4px">Tady tě nikdo nezná</p><p class="mono">Otevírá pověst u vorů, obchod 20, nebo dobrý tip.</p></div>`;
    const P = O.podPultem();
    return `<div style="margin-top:8px">${radky(P, 'pul')}</div>
    <h3 style="color:#2a1c0a;margin:14px 0 0;font-size:18px">Koupí bez ptaní</h3><div class="vyk">${(V = O.nakladK(kam).filter(s => O.PASOVANE.includes(s.i))).map((s, i) => itm(s, 'u' + i)).join('') || '<p class="mono" style="color:#3a2a14">Zlato, dolary, ikony a podobně.</p>'}</div>`;
  };
  const bok = () => {
    const Z = O.zpravy().slice(-6).reverse(),
      B = O.mojeZak();
    return `${tab !== 'zakazky' ? `<div class="dk mal"><h3>${ic('papir')}Moje zakázky</h3>${B.map((z, i) => zakH(z, true, i)).join('') || '<div class="zp">Žádné.</div>'}</div>` : ''}<div class="dk"><h3>${ic('radio')}Slyšel${S.zena ? 'a' : ''} jsi</h3>${
      Z.map(
        z =>
          `<div class="zp" ${T(MESTO[z.mesto].cs, '', [
            ['daleko', cz(kmM(S.city, z.mesto)) + ' km'],
            [ZB[z.zb].cs.toLowerCase() + ' tam', cz(O.znama(z.mesto, z.zb)?.c || 0)]
          ] as any)}>${ic(z.ic)}${z.t}</div>`
      ).join('') || '<div class="zp">Rádio by řeklo víc.</div>'
    }</div>${um('obcPevna') ? `<div class="dk"><h3>${ic('lock')}Pevná cena</h3>${S.pevna && S.pevna.do >= dayN() ? `<div class="zp">${ZB[S.pevna.zb].cs}: ještě ${S.pevna.do - dayN()} dní</div>` : `<div class="krok">${ZBOZI.map(z => `<button data-pev="${z.id}">${z.cs}</button>`).join('')}</div>`}</div>` : ''}`;
  };
  const draw = () => {
    const st = e.querySelector('.lst')?.scrollTop || 0;
    e.innerHTML = `<div class="plate"><b>TRŽIŠTĚ ${misto(S.city)!.cs.toUpperCase()}</b><span ${T(O.smena() ? 'Směna' : 'Peníze', O.smena() ? 'Peníze tu neplatí. Nejdřív něco prodej.' : 'Hotovost v kapse.')}>${cz(O.naUctu())} ${mena()}</span></div>
    <div class="krok"><div class="tabs" style="margin:0">${TABY.filter(t => t[0] !== 'regal' || O.maRegal())
      .map(t => `<button class="tb ${tab === t[0] ? 'on' : ''}" data-t="${t[0]}">${ic(t[1])}${t[2]}</button>`)
      .join('')}</div><i class="sp0"></i>${O.kamy()
      .map(
        k =>
          `<button data-kam="${k}" class="${k === kam ? 'on' : ''}" ${T(kamJm(k), 'Odsud prodáváš a sem nakládáš.')}>${ic(k === 'batoh' ? 'bag' : k === 'sklad' ? 'sklad' : AUT[S.auta!.find(a => a.id === k).t].ic)} ${kamJm(k)} <small class="mono" style="opacity:.75">${kamPl(k)}</small></button>`
      )
      .join('')}</div>
    <div class="tl"><div class="pp lst" style="border-radius:3px">${
      tab === 'zbozi'
        ? `<div class="krok" style="padding:7px 2px 3px"><span class="mono" style="color:#5d4a24">po</span>${['kuse', 'bedně', 'deseti bednách', 'co se vejde'].map((t, i) => `<button data-kr="${i}" class="${krok === i ? 'on' : ''}">${t}</button>`).join('')}</div>` +
          zbozi()
        : tab === 'vykup'
          ? vykup()
          : tab === 'zakazky'
            ? zakazky()
            : tab === 'pujcky'
              ? pujcky()
              : tab === 'regal'
                ? regal()
                : pult()
    }</div><div class="bok">${bok()}</div></div>`;
    const l = e.querySelector('.lst');
    if (l) l.scrollTop = st;
  };
  draw();
  w.addEventListener('click', ev => {
    const q = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLButtonElement | null;
    let x: HTMLButtonElement | null;
    ev.stopPropagation();
    if ((x = q('[data-t]'))) {
      tab = x.dataset.t as TrhTab;
      audio.sfx('paper', { vol: 0.5 });
      return draw();
    }
    if ((x = q('[data-kam]'))) {
      kam = x.dataset.kam!;
      audio.sfx('click');
      return draw();
    }
    if ((x = q('[data-kr]'))) {
      krok = +x.dataset.kr!;
      audio.sfx('click');
      return draw();
    }
    if ((x = q('[data-k]')) && !x.disabled && tab === 'zbozi') {
      const z = ZBOZI[+x.dataset.k!],
        n = O.koupit(G as any, z.i, kolik(z.ks, Math.min(O.vejde(kam, z.i), O.naSklade(z.i))), kam);
      audio.sfx(n ? 'trade' : 'locked', { vol: 0.6 });
      if (!n) ui.toast(O.smena() ? 'Nejdřív něco prodej' : 'Nemáš dost peněz', 'coin', -1);
      return draw();
    }
    if ((x = q('[data-p]')) && !x.disabled) {
      const z = ZBOZI[+x.dataset.p!],
        s = O.nakladK(kam).find(q => q.i === z.i);
      if (s) O.prodat(G as any, s, kolik(z.ks, s.n), kam);
      audio.sfx('trade', { vol: 0.6 });
      return draw();
    }
    if ((x = q('.it[data-k]'))) {
      const k = x.dataset.k!,
        s = V[+k.slice(1)];
      if (!s) return;
      const n = ev.shiftKey ? 1 : s.n;
      if (k[0] === 'v') {
        const c = O.prodat(G as any, s, n, kam);
        ui.toast('+' + castka(c), 'coin', 1);
      } else if (k[0] === 'u') {
        const c = O.cenaPult({ ...s, n }),
          L = O.nakladK(kam);
        if (!take(L, s, n)) return draw();
        S.rub += c;
        ui.toast(`+${cz(c)} ₽`, 'coin', 1);
      }
      audio.sfx('trade', { vol: 0.6 });
      ui.hud();
      return draw();
    }
    if ((x = q('[data-vem]'))) {
      const m = O.vezmiZak(G as any, O.nabidky()[+x.dataset.vem!], kam);
      if (m) ui.toast(m, 'crate', -1);
      audio.sfx(m ? 'locked' : 'razitko');
      return draw();
    }
    if ((x = q('[data-hot]')) && !x.disabled) {
      const z = O.mojeZak()[+x.dataset.hot!],
        c = z.cena;
      if (O.predejZak(G as any, z)) {
        audio.sfx('loot_rare');
        ui.toast(`Zakázka hotová, +${cz(c)} ₽`, 'check', 2);
      }
      return draw();
    }
    if ((x = q('[data-puj]')) && !x.disabled) {
      O.pujc(+x.dataset.puj!);
      audio.sfx('mince');
      ui.hud();
      return draw();
    }
    if ((x = q('[data-spl]')) && !x.disabled) {
      if (O.splat(S.dluhy![+x.dataset.spl!])) audio.sfx('mince');
      ui.hud();
      return draw();
    }
    if ((x = q('[data-smen]'))) {
      const m = dluznik.kup(+x.dataset.smen!);
      ui.toast(m || 'Dluh je tvůj. Dlužníka máš na mapě', 'papir', m ? -1 : 1);
      audio.sfx(m ? 'locked' : 'razitko');
      ui.hud();
      return draw();
    }
    if ((x = q('[data-pev]'))) {
      const zb = x.dataset.pev!;
      S.pevna = { zb, m: O.svaz().nas(S.city, zb), do: dayN() + 28 };
      audio.sfx('paper');
      return draw();
    }
    if ((x = q('[data-reg]')) && !x.disabled) {
      const o = O.regal().L[+x.dataset.reg!],
        r = o && O.koupRegal(G as any, o, kam);
      if (!r) return draw();
      if (r === 'misto') ui.toast('Nevejde se ti to', 'bag', -1);
      else audio.sfx('loot_rare');
      return draw();
    }
    if ((x = q('[data-pul]')) && !x.disabled) {
      const o = O.podPultem().L[+x.dataset.pul!],
        r = o && O.koupPult(G as any, o, kam);
      if (!r) return;
      if (r === 'misto') ui.toast('Nevejde se ti to', 'bag', -1);
      else if (r === 'podvod') ui.toast('V krabici je cihla', 'brick', -2);
      else audio.sfx('loot_rare');
      ui.hud();
      if (r === 'hlidka') {
        ui.close();
        ui.toast('Hlídka! Čekali za rohem', 'threat', -2);
        setTimeout(() => G.jump('vojak', 2), 500);
        return;
      }
      return draw();
    }
  });
}
void el;
void val;
