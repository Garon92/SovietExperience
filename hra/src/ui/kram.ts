// Vlastní krám: regály s cenami, kniha tržeb a štít. A proužek dole, když za pultem stojí hráč sám.
import * as THREE from 'three';
import type { Mk, Ui } from './ui';
import type { Hra } from '../game/base';
import { S, clamp, dayN, has, hour, it, val, type St } from '../core/state';
import { doDni, mn } from '../core/rod';
import { audio } from '../audio/audio';
import { BARVY_K } from '../world/props-kram';
import { addProp, PROPS, type PropKind } from '../world/props';
import { GB } from '../render/geo';
import { fotak } from '../world/yardview';
import { ITEMS } from '../data/items';
import { JMENA_K, KAT_K, KRAMY, LIDE_K, OBORY } from '../data/kram';
import * as K from '../game/kram';
import { DRUHY_V, druhyV, jeDruh, poradiD, type DruhV } from '../data/druhy';
import { filtrHtml } from './vyber';
import * as P from '../game/pult';
import { cz } from '../game/obchod';
import { kdyVstane, platny } from '../game/domov';
import { lezi } from '../game/parta';
import { jinaSmena } from '../game/sousede';
import { nadZasobu } from '../game/dvory';
import { maDomov } from '../game/svet';
import { drz } from './drz';
import { el, ic, im, itm, por, prazdno, qn } from './kit';
import { T } from './rozhovor';

const G0 = (ui: Ui) => ui.G as unknown as Hra,
  rub = (v: number) => cz(v) + ' ₽';
type Tab = 'regaly' | 'kniha' | 'stit';
let tab: Tab = 'regaly',
  filtr: DruhV | '' = '';

// ——— obrázek krámu ———
const FOTO: Record<string, string> = {};
function foto(ui: Ui, l: number, txt: string): string {
  const kl = l + txt;
  if (FOTO[kl]) return FOTO[kl];
  if (Object.keys(FOTO).length > 24) for (const k in FOTO) delete FOTO[k];
  const F = fotak(ui.G.e, 760, 520),
    k = KRAMY[l - 1].k as PropKind,
    g = new GB(7);
  addProp(g, k, 4711, { on: true, txt });
  const m = g.build();
  FOTO[kl] = F.foto(new THREE.Mesh(m, F.mat), [2.15, 3.35, 6.1][l - 1], [1.35, 2, 4.2][l - 1]);
  m.dispose();
  F.konec();
  return FOTO[kl];
}
const PLNY = 'jidlo,leky,odev,cennost,nastroj,material,zbran,naboje,jidlo,odev,cennost,material,cennost,leky';

/** Který kus výbavy zákazník dostane: nejobyčejnější z těch, které si hráč nenechává doma. */
const kusObj = (o: K.Objednavka, ma: boolean) => {
  const L = ma ? K.kusyNaObj(o) : [],
    s = L.at(-1);
  return s
    ? `Dostane ${L.length > 1 ? 'i ' : ''}${qn(s) ? qn(s) + ', ' : ''}${rub(val(s))}. Je to nejobyčejnější kus, který si nenecháváš doma.`
    : 'Dáš nejobyčejnější kus, který si nenecháváš doma.';
};
// ——— okno ———
export function kramOkno(ui: Ui, t0?: Tab) {
  const G = G0(ui);
  if (t0) tab = t0;
  filtr = '';
  /** Pořadí věcí k vystavení, jak je hráč viděl poprvé, a pro který filtr platí. */
  let rada: St[] = [],
    radaF: string | null = null;
  const w = ui.win('kram', '<div class="kxo"></div>'),
    e = w.querySelector('.kxo') as HTMLElement;
  /** Odkud se bere a kam se vrací zboží. */
  const doma = () => maDomov(G.c),
    zdroje = (): [St[], string][] => [...(doma() ? [[S.store, 'sklad'] as [St[], string]] : []), [S.inv, 'batoh']];
  const hlava = (k: K.Kram) => {
    const b = BARVY_K[k.b],
      v = K.navstevnost(k),
      nikdo = K.procNikdo(k),
      p = K.prodavaci(k)[0],
      hv = Math.round(k.pov / 20);
    return `<header class="kxh"><b class="kxn" style="--p:${b[1]};--c:${b[2]};--n:${b[3]}">${k.jm}</b>
      <span ${T('Pověst krámu', 'Poctivé ceny, plné regály a slušnost ji zvedají. Prázdné regály a loupežné ceny ji kazí.', [['teď', Math.round(k.pov) + ' ze 100']])}>${'<i class="on">★</i>'.repeat(hv)}${'<i>★</i>'.repeat(5 - hv)}</span>
      <span class="${nikdo ? 'z' : ''}" ${
        nikdo
          ? T('Nikdo nepřijde', nikdo, [['jinak by jich denně přišlo', Math.round(v.n)]])
          : T(
              'Kolik lidí za den přijde',
              '',
              v.z.map(([a, x]) => [a, '×' + x.toFixed(2).replace('.', ',')] as [string, string])
            )
      }>${ic('people')}${nikdo ? 'nikdo' : Math.round(v.n) + ' denně'}</span>
      <span ${T('Dnešní tržba', '', [['prodáno lidem', k.dn[1]], ['odešlo s prázdnou', k.dn[2]], ...(k.dn[3] ? [['ukradeno', k.dn[3]] as [string, number]] : [])])}>${ic('coin')}${rub(k.dn[0])}</span>
      <span class="${p ? '' : 'z'}" ${T(
        p ? 'U pultu' : 'U pultu nikdo není',
        p
          ? K.prodavaci(k)
              .map(q => q.name)
              .join(', ') + '. Prodávají, i když jsi pryč.'.replace('Prodávají', K.prodavaci(k).length > 1 ? 'Prodávají' : 'Prodává')
          : 'Na pultu stojí kasička. Přijde méně lidí a někdo občas nezaplatí. Prodavače vybereš v záložce Štít a lidé.'
      )}>${ic(p ? 'people' : 'eye')}${p ? p.name + (K.prodavaci(k).length > 1 ? ` +${K.prodavaci(k).length - 1}` : '') : 'kasička'}</span>
      <span class="gap"></span><button class="bt ${P.jdeObsluhovat() ? '' : 'g'}" data-x="pult" ${P.jdeObsluhovat() || G.floor || S.city !== k.m ? 'disabled' : ''} ${T('Stoupnout si za pult', P.jdeObsluhovat() || (G.floor || S.city !== k.m ? 'Musíš být venku, tam, kde krám stojí.' : 'Obsluhuješ {sám|sama}: smlouváš, vyměňuješ a lidí přijde víc.'.replace(/\{(.*?)\|(.*?)\}/, S.zena ? '$2' : '$1') + (k.zav ? ' Krám se otevře, dokud tam budeš stát.' : '')))}>${ic('hand')}Za pult</button></header>`;
  };
  const zalozky = () =>
    `<div class="tabs">${(
      [
        ['regaly', 'crate', 'Regály a ceny'],
        ['kniha', 'zapisnik', 'Kniha' + (K.kram()!.ob.length ? ` · ${K.kram()!.ob.length}` : '')],
        ['stit', 'most', 'Štít a lidé']
      ] as const
    )
      .map(([i, c, cs]) => `<button class="tb ${tab === i ? 'on' : ''}" data-t="${i}">${ic(c === 'most' ? 'hammer' : c)}${cs}</button>`)
      .join('')}</div>`;

  // ——— regály ———
  const radek = (k: K.Kram, s: St, i: number) => {
    const x = K.kratK(k, s),
      [sl, cl] = K.slovoCeny(x),
      d = k.d[s.i];
    return `<div class="kxr" data-r="${i}">${itm({ ...s, n: s.n }, 'r' + i)}<b>${it(s).cs}<small>${s.n} ks · obvykle ${rub(K.obvykla(k, s))}${K.nabitoV(s) ? ` · nabito ${K.nabitoV(s)}×, náboje ti zůstanou` : ''}</small>${
      K.vlastniC(k, s)
        ? `<button class="kxvl" data-cr="${i}" ${T('Vlastní cena', 'Změny celého regálu ji nechají být. Klik: použít cenu regálu.', [['regál', '×' + K.kratR(k, s).toFixed(2).replace('.', ',')]])}>vlastní cena ${ic('zpet')}</button>`
        : ''
    }</b>
      <span class="kxc"><button data-c="-:${i}" ${T('Zlevnit', 'O pět setin. Se Shiftem o čtvrtinu.')}>−</button><em class="${cl}" ${T(sl, x > 1.3 ? 'Tolik dají jen ti, kdo to opravdu potřebují nebo mají peněz dost.' : x < 0.97 ? 'Pověst roste a zboží rychle mizí.' : 'Tolik se za to dává běžně.', [['násobek', '×' + x.toFixed(2).replace('.', ',')]])}>${rub(K.cenaK(k, s))}<small>${sl}</small></em><button data-c="+:${i}" ${T('Zdražit', 'O pět setin. Se Shiftem o čtvrtinu.')}>+</button></span>
      ${it(s).slot ? '<span></span>' : `<button class="ib ${d ? 'on' : ''}" data-d="${i}" ${T('Doplňovat ze skladu', d ? `Každé ráno se doplní do ${d} ks. Co si necháváš doma, zůstane. Klik to zruší.` : `Každé ráno se samo doplní na dnešních ${s.n} ks. Co si necháváš doma, zůstane.`)}>${ic('swap')}</button>`}
      <button class="ib" data-z="${i}" ${T('Vrátit do skladu', 'Celou hromádku. Pravé tlačítko po kusech.')}>${ic('zpet')}</button></div>`;
  };
  /** Vyprodané zboží, které se ráno doplní: místo nezabírá, ale vypnout jde pořád. */
  const vyprodane = (k: K.Kram) => {
    const L = Object.keys(k.d).filter(i => k.d[i] && ITEMS[i] && !k.Z.some(s => s.i === i)),
      R = K.ranoDoplni(k);
    return L.length
      ? `<div class="kxg"><h4>${ic('swap')}Vyprodané</h4>${L.map(i => {
          const { n: ma, ne } = R[i] || K.doplniSe(k, i);
          return `<div class="kxr vy" data-vypr="${i}">${im(i)}<b>${ITEMS[i].cs}<small class="${ma ? '' : 'z'}">0/${k.d[i]} · ${ma ? (ma < k.d[i] ? `ráno přibude ${ma}` : 'doplní se ráno') : ne}</small></b><span></span>
          <button class="ib on" data-dv="${i}" ${T('Doplňovat ze skladu', `Každé ráno se doplní do ${k.d[i]} ks. Co si necháváš doma, zůstane. Klik to zruší.`)}>${ic('swap')}</button><span></span></div>`;
        }).join('')}</div>`
      : '';
  };
  const regaly = (k: K.Kram) => {
    const kat = DRUHY_V.filter(([c]) => k.Z.some(s => druhyV(s.i)[0] === c)),
      cast = kat
        .map(([c, cs, i]) => {
          const x = K.kratD(k, c);
          return `<div class="kxg"><h4>${ic(i)}${cs}<span class="kxc m"><button data-g="-:${c}" ${T('Zlevnit celý regál', '')}>−</button><em ${T('Ceny celého regálu', 'Kde máš cenu nastavenou zvlášť, tam zůstane.', (n => (n ? [['vlastní cena', n + '×']] : []) as [string, string][])(k.Z.filter(s => druhyV(s.i)[0] === c && K.vlastniC(k, s)).length))}>×${x.toFixed(2).replace('.', ',')}</em><button data-g="+:${c}" ${T('Zdražit celý regál', '')}>+</button></span></h4>${k.Z.map((s, i) => (druhyV(s.i)[0] === c ? radek(k, s, i) : '')).join('')}</div>`;
        })
        .join('');
    const L = zdroje().flatMap(([Z, kde]) => Z.filter(s => K.jdeProdat(s)).map(s => ({ s, kde }))),
      V = L.filter(q => jeDruh(q.s.i, filtr)).sort((a, b) => poradiD(a.s.i) - poradiD(b.s.i) || it(b.s).val - it(a.s).val);
    // co hráč vystavil, po tom zůstane prázdné místo: jinak by pod myš vklouzla jiná věc a další klik by vystavil ji
    if (radaF !== filtr) ((rada = []), (radaF = filtr));
    for (const { s } of V) {
      if (rada.includes(s)) continue;
      const d = rada.findIndex(x => x.i === s.i && !V.some(q => q.s === x));
      d < 0 ? rada.push(s) : (rada[d] = s);
    }
    return `<div class="kxt"><section class="pp kxl">${cast + vyprodane(k) || prazdno('crate', 'Regály jsou prázdné', 'Vpravo klikni na to, co chceš prodávat.')}</section>
      <section class="pp kxs"><h4>${ic('chest')}Vystavit na regál<span class="kxm" ${T('Volná místa', 'Každý druh zboží zabere jedno.', [['na jeden druh', KRAMY[k.l - 1].kus + ' ks']])}>${k.Z.length}/${K.DK(k).mist}</span></h4>
      ${filtrHtml(
        L.map(q => q.s.i),
        filtr,
        'data-f="'
      )}
      <div class="kxi">${
        (V.length ? rada : [])
          .map(x => {
            const q = V.find(q => q.s === x);
            return q
              ? itm(
                  q.s,
                  (q.kde === 'sklad' ? 's' : 'b') + (q.kde === 'sklad' ? S.store : S.inv).indexOf(q.s),
                  K.vystaviSe(k, q.kde === 'sklad' ? S.store : S.inv, q.s) > 0 ? '' : 'no',
                  doma() ? `<span class="kde">${ic(q.kde === 'sklad' ? 'sklad' : 'bag')}</span>` : ''
                )
              : `<div class="it pra">${im(x.i)}</div>`;
          })
          .join('') ||
        `<p>${L.length ? 'V téhle skupině už nic není.' : doma() ? 'Ve skladu ani v batohu není nic na prodej.' : 'V batohu není nic na prodej.'}</p>`
      }</div><p class="kxp">Klik vystaví všechno, pravé tlačítko po kusech.</p></section></div>`;
  };

  // ——— kniha ———
  const kniha = (k: K.Kram) => {
    const D = [...k.D.slice(-13), [Math.round(k.dn[0]), k.dn[1], k.dn[2]] as [number, number, number]],
      max = Math.max(20, ...D.map(d => d[0])),
      nej = Object.entries(k.pr)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8),
      ch = Object.entries(k.ch).sort((a, b) => b[1] - a[1]);
    return `<div class="kxk"><section class="pp"><h4>${ic('graf')}Tržby<span class="kxm">za ${mn(D.length, 'den', 'dny', 'dní')} ${rub(D.reduce((a, d) => a + d[0], 0))}</span></h4>
      <div class="kxb">${D.map(
        (d, i) =>
          `<span ${T(i === D.length - 1 ? 'Dnes' : mn(D.length - 1 - i, 'den', 'dny', 'dní') + ' zpátky', '', [
            ['tržba', rub(d[0])],
            ['nakoupilo', d[1]],
            ['odešlo s prázdnou', d[2]]
          ])}><i class="${i === D.length - 1 ? 'd' : ''}" style="height:${Math.max(2, (d[0] / max) * 100)}%"></i></span>`
      ).join('')}</div>
      <h4>${ic('star')}Nejvíc jde na odbyt</h4><div class="kxn2">${nej.map(([i, n]) => `<span ${T(ITEMS[i].cs, '')}>${im(i)}<b>${n}×</b></span>`).join('') || '<p>Zatím nic.</p>'}</div>
      ${ch.length ? `<h4>${ic('search')}Dnes marně hledali</h4><div class="kxn2">${ch.map(([c, n]) => `<span>${ic(KAT_K.find(q => q[0] === c)?.[2] || 'crate')}<b>${KAT_K.find(q => q[0] === c)?.[1]} ${n}×</b></span>`).join('')}</div>` : ''}</section>
      <section class="pp"><h4>${ic('papir')}Objednávky</h4>${
        k.ob
          .map((o, i) => {
            const ma = K.maNaObj(o);
            return `<div class="kxz">${por(o.por, true)}<b>${o.kdo}<small>${doDni(o.do - dayN())}</small></b><span ${T(ITEMS[o.i].cs, it(o).slot ? kusObj(o, ma) : 'Bere se z regálu, z batohu a ze skladu. Zamčené a co si necháváš doma jen z regálu.')}>${im(o.i)}${o.n}×</span><button class="bt sm ${ma ? 'g' : ''}" data-o="${i}" ${ma ? '' : 'disabled'} ${T('Předat', ma ? '' : K.proObj(o) ? 'Do objednávky ho nedáš: ' + K.proObj(o) + '.' : 'Ještě to nemáš.')}>+${rub(o.c)}</button></div>`;
          })
          .join('') || '<p class="kxp">Lidé se ptají na věci, které nemáš. Když stojíš za pultem, můžeš jim je slíbit.</p>'
      }<h4>${ic('banka')}Na dluh</h4>${k.dl.map(d => `<div class="kxz"><b>${d.kdo}<small>${doDni(d.den - dayN())}</small></b><span>${rub(d.c)}</span></div>`).join('') || '<p class="kxp">Nikdo ti nic nedluží.</p>'}</section></div>`;
  };

  // ——— štít, lidé, větší krám ———
  const stit = (k: K.Kram) => {
    const l = k.l < 3 ? ((k.l + 1) as 2 | 3) : null,
      d = l && KRAMY[l - 1],
      ne = l ? K.neKram(G, l) : '',
      lidi = (S.cities[k.m]?.crew || []).filter(q => !q.vyp);
    return `<div class="kxk"><section class="pp"><img class="kxo1" src="${foto(ui, k.l, K.txt(k))}" alt="">
      <div class="kxj kxob">${[
        ['', { cs: 'Smíšené zboží', ic: 'crate', t: 'Od všeho něco. Chodí nejvíc lidí a každý chce něco jiného.' }] as const,
        ...Object.entries(OBORY)
      ]
        .map(([id, o]) => {
          const mimo = id ? k.Z.filter(s => !OBORY[id].kat.includes(K.katK(id, s.i))).length : 0;
          return `<button class="${(k.obor || '') === id ? 'on' : ''}" data-obor="${id}" ${T(
            o.cs,
            id
              ? `${o.t} Kdo shání něco jiného, projde kolem a pověst krámu nezhorší.${mimo ? ` Mimo obor leží na regálech ${mn(mimo, 'věc', 'věci', 'věcí')}: na ty se tu nikdo ptát nebude.` : ''}`
              : o.t,
            id ? [['lidí proti smíšenému zboží', Math.round(K.navalOboru(k, OBORY[id]) * 100) + ' %']] : []
          )}>${ic(o.ic)}</button>`;
        })
        .join('')}<b>${K.oborK(k)?.cs || 'Smíšené zboží'}</b></div>
      <div class="kxj">${JMENA_K.map(([j, cs]) => `<button class="${k.jm === j ? 'on' : ''}" data-j="${j}" ${T(cs, '')}>${j}</button>`).join('')}</div>
      <div class="kxj">${BARVY_K.map((b, i) => `<button class="kxba ${k.b === i ? 'on' : ''}" data-b="${i}" style="--p:${b[1]};--n:${b[3]}" ${T(b[0] + ' štít', '')}></button>`).join('')}<span class="gap"></span><button class="bt sm" data-x="presun" ${S.city !== k.m ? 'disabled' : ''} ${T('Přesunout krám', S.city !== k.m ? 'Musíš být tam, kde krám stojí.' : 'Vezmeš ho do ruky a klikneš, kam ho chceš. Zboží v něm zůstane, R ho otočí, Esc ho vrátí.')}>${ic('hand')}Přesunout</button><button class="bt sm" data-x="zav" ${T(k.zav ? 'Otevřít' : 'Zavřít', k.zav ? '' : 'Světla zhasnou a nikdo nepřijde. Zboží zůstane. Když si stoupneš za pult, otevře se jen na tu chvíli.')}>${ic(k.zav ? 'door' : 'zamek')}${k.zav ? 'Otevřít krám' : 'Zavřít krám'}</button></div></section>
      <section class="pp"><h4>${ic('people')}Kdo stojí u pultu<small ${T('Místa u pultu', 'Ve stánku jedno, v krámu dvě, v univermagu tři. Každý další obslouží o pětinu lidí víc.')}>${K.prodavaci(k).length} z ${K.mistUPultu(k)}</small></h4><div class="kxq">${
        lidi
          .map(q => {
            const on = q.job === 'prodava',
              u = platny(q, 'prodava'),
              stune = lezi(q) && `leží ještě ${mn(Math.max(1, Math.ceil((kdyVstane(q) - S.t) / 60)), 'hodinu', 'hodiny', 'hodin')}`,
              ven = on ? undefined : K.vystrida(k),
              za = K.stunou(k)[0];
            return `<button class="${on ? 'on' : ''} ${stune ? 'st' : ''}" data-lid="${q.id}" ${stune && !on ? 'disabled' : ''} ${T(
              q.name,
              stune
                ? on
                  ? `Teď ${stune}, pak se k pultu vrátí. Zatím může zaskočit někdo jiný. Klik ${q.f ? 'jí' : 'mu'} místo vezme.`
                  : `Teď ${stune}. K pultu až potom.`
                : on
                  ? `${q.zas ? 'Zaskakuje za toho, kdo stůně. ' : ''}Klik ${q.f ? 'ji' : 'ho'} pošle zpátky k ${q.f ? 'její' : 'jeho'} práci.`
                  : ven
                    ? `U pultu vystřídá: ${ven.name}. ${ven.f ? 'Ta' : 'Ten'} se vrátí ke své práci.`
                    : za
                      ? `Zaskočí, než ${za.name} vstane. Pak se vrátí ke své práci.`
                      : 'Postavit k pultu. Nechá kvůli tomu dosavadní práce.',
              stune ? [] : [['prodavačský um', '×' + u.toFixed(1).replace('.', ',')]]
            )}>${por(q.por, true)}<b>${q.name}</b>${stune ? ic('bandage') : on ? ic('check') : ''}</button>`;
          })
          .join('') || '<p class="kxp">Zatím tu s tebou nikdo nežije. U pultu stojí kasička.</p>'
      }</div>${
        d
          ? `<h4>${ic('hammer')}Zvětšit na ${d.cs.toLowerCase()}</h4><div class="kxv"><img src="${foto(ui, l!, `${l === 3 && k.jm === 'ЗАРЯ' ? 'УНИВЕРМАГ' : k.jm}|${k.b}|${PLNY}|${k.obor || ''}`)}" alt=""><div><p>${d.t}</p><p class="kxp">${d.mist} míst na zboží, po ${d.kus} ks · až ${d.lidi} lidí denně</p>${ui.cost(d.cena)}${
              d.rub
                ? `<span class="${S.rub < d.rub ? 'kxne' : ''}" ${T('Rubly', '', [
                    ['stojí', rub(d.rub)],
                    ['máš', rub(Math.floor(S.rub))]
                  ])}>${ic('coin')}${rub(d.rub)}</span>`
                : ''
            }<button class="bt ${ne ? '' : 'g'}" data-x="vetsi" ${ne ? 'disabled' : ''} ${T('Zvětšit', ne || 'Zboží i ceny zůstanou.')}>${ne || 'Přestavět'}</button></div></div>`
          : ''
      }</section></div>`;
  };
  const novy = () => {
    const d = KRAMY[0],
      ne = K.neKram(G, 1);
    return `<div class="kx0"><img src="${foto(ui, 1, 'ЗАРЯ|0|' + PLNY)}" alt=""><h2>Vlastní krám</h2><p>Postavíš ho před domem. Určíš ceny a lidé si přijdou nakoupit. Čím víc oken svítí a čím lepší máš pověst, tím víc jich chodí.</p>${ui.cost(d.cena)}<button class="bt ${ne ? '' : 'g'}" data-x="postav" ${ne ? 'disabled' : ''}>${ne || 'Postavit stánek'}</button></div>`;
  };
  const draw = () => {
    const k = K.kram();
    if (!k) {
      e.innerHTML = novy();
      return;
    }
    const sc = [...e.querySelectorAll('.kxl,.kxi')].map(x => x.scrollTop);
    e.innerHTML = hlava(k) + zalozky() + (tab === 'regaly' ? regaly(k) : tab === 'kniha' ? kniha(k) : stit(k));
    e.querySelectorAll('.kxl,.kxi').forEach((x, i) => (x.scrollTop = sc[i] || 0));
  };
  const zboziZ = (t: HTMLElement): { L: St[]; s: St } | null => {
    const q = (t.closest('.kxi .it') as HTMLElement)?.dataset.k;
    if (!q) return null;
    const L = q[0] === 's' ? S.store : S.inv,
      s = L[+q.slice(1)];
    return s ? { L, s } : null;
  };
  const neVejde = (k: K.Kram, s: St) =>
    K.vejdeK(k, s) > 0
      ? ui.toast('Zbylo jen svěřené, to se neprodává', 'papir', -1)
      : ui.toast(K.mistaK(k) <= 0 || !it(s).stack ? 'Regály jsou plné' : `Víc než ${K.DK(k).kus} ks se na regál nevejde`, 'crate', -1);
  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const k = K.kram(),
      t = ev.target as HTMLElement,
      q = (s: string) => t.closest(s) as HTMLElement & { disabled?: boolean };
    let x = q('[data-x]');
    if (x && !x.disabled) {
      const a = x.dataset.x;
      if (a === 'postav' || a === 'vetsi') {
        const l = (a === 'postav' ? 1 : k!.l + 1) as 1 | 2 | 3,
          r = K.stavKram(G, l);
        if (r) return ui.toast(r, 'hammer', -1);
        audio.sfx('build');
        setTimeout(() => audio.sfx('light_on'), 500);
        ui.close();
        ukazKram(ui, l === 1 ? 'Stánek stojí' : KRAMY[l - 1].cs + ' je hotový');
        return;
      }
      if (a === 'pult') {
        ui.close();
        return void pultOkno(ui);
      }
      if (a === 'presun') return ui.ulice(true);
      if (a === 'zav') {
        if (k!.zav) delete k!.zav;
        else k!.zav = 1;
        audio.sfx(k!.zav ? 'locked' : 'door');
        K.prekresliKram(G);
        return draw();
      }
    }
    if (!k) return;
    if ((x = q('[data-t]'))) {
      tab = x.dataset.t as Tab;
      radaF = null;
      audio.sfx('paper', { vol: 0.4 });
      return draw();
    }
    if ((x = q('[data-c]')) || (x = q('[data-g]'))) {
      const [zn, co] = (x.dataset.c || x.dataset.g)!.split(':'),
        d = (zn === '+' ? 1 : -1) * (ev.shiftKey ? 0.25 : 0.05);
      if (x.dataset.c) K.cenaVeci(k, k.Z[+co], d);
      else K.cenaRegalu(k, co as DruhV, d);
      audio.sfx('click', { vol: 0.4 });
      return draw();
    }
    if ((x = q('[data-cr]'))) {
      K.sRegalem(k, k.Z[+x.dataset.cr!]);
      audio.sfx('click', { vol: 0.4 });
      return draw();
    }
    if ((x = q('[data-d]'))) {
      const s = k.Z[+x.dataset.d!];
      if (k.d[s.i]) delete k.d[s.i];
      else k.d[s.i] = s.n;
      audio.sfx('click', { vol: 0.5 });
      return draw();
    }
    if ((x = q('[data-dv]'))) {
      delete k.d[x.dataset.dv!];
      audio.sfx('click', { vol: 0.5 });
      return draw();
    }
    if ((x = q('[data-z]'))) {
      const s = k.Z[+x.dataset.z!];
      K.stahni(doma() ? S.store : S.inv, s, s.n);
      audio.sfx('click', { vol: 0.5 });
      return draw();
    }
    if ((x = q('[data-f]'))) {
      filtr = filtr === x.dataset.f ? '' : (x.dataset.f as DruhV);
      return draw();
    }
    if ((x = q('[data-o]')) && !x.disabled) {
      const o = k.ob[+x.dataset.o!];
      if (K.predejObj(G, o)) {
        audio.sfx('trade');
        ui.toast(`${o.kdo}: +${rub(o.c)}`, 'coin', 1);
        ui.hud();
        G.save();
      }
      return draw();
    }
    if ((x = q('[data-j]'))) {
      k.jm = x.dataset.j!;
      audio.sfx('paper', { vol: 0.5 });
      return draw();
    }
    if ((x = q('[data-obor]'))) {
      K.naObor(G, x.dataset.obor!);
      audio.sfx('light_on', { vol: 0.5 });
      return draw();
    }
    if ((x = q('[data-b]'))) {
      k.b = +x.dataset.b!;
      audio.sfx('light_on', { vol: 0.5 });
      return draw();
    }
    if ((x = q('[data-lid]'))) {
      const c = S.cities[k.m]!.crew.find(q => q.id === x.dataset.lid)!;
      K.kPultu(k, c);
      jinaSmena(ui.G);
      audio.sfx('click');
      return draw();
    }
    const z = zboziZ(t);
    if (z) {
      const n = K.vystav(z.L, z.s, ev.shiftKey ? 1 : z.s.n);
      if (!n) return void neVejde(k, z.s);
      audio.sfx('click', { vol: 0.5 });
      draw();
    }
  });
  drz(
    e,
    ev => {
      const k = K.kram(),
        t = ev.target as HTMLElement,
        z = zboziZ(t),
        r = z ? null : (t.closest('.kxr') as HTMLElement)?.dataset.r;
      if (!k || (!z && r == null)) return null;
      ui.tip?.hide();
      const s = z ? z.s : k.Z[+r!];
      return n => {
        const m = z ? K.vystav(z.L, s, n) : s.n > 0 && k.Z.includes(s) ? K.stahni(doma() ? S.store : S.inv, s, n) : 0;
        if (m) (audio.sfx('click', { vol: 0.4 }), draw());
        else if (z && s.n > 0) neVejde(k, s);
        return m;
      };
    },
    () => {}
  );
  ui.po = () => {
    K.prekresliKram(G);
    ui.hud();
    G.save();
  };
  draw();
}
/** Kamera se na chvíli podívá na nový krám. */
function ukazKram(ui: Ui, cs: string) {
  const G = G0(ui),
    k = K.kram()!;
  if (G.floor) return void ui.banner(cs, 'Stojí před domem');
  G.lock = true;
  G.scena = { x: k.p[0], z: k.p[1] + 1.5, ppm: G.basePpm() * [1.25, 1, 0.72][k.l - 1], y: [1, 1.4, 3][k.l - 1] };
  ui.banner(cs, 'Teď ho naplň zbožím');
  setTimeout(() => {
    G.scena = null;
    G.lock = false;
    G.save();
  }, 3600);
}

// ——— za pultem ———
export async function pultOkno(ui: Ui) {
  const G = G0(ui),
    k = K.kram();
  if (!k || !P.stoupniSi(G)) return;
  const w = ui.win('pult', '<div class="kxu"></div>', { x: false, cls: 'kxw' });
  (ui as any).wn.className = 'on kxdole';
  const e = w.querySelector('.kxu') as HTMLElement,
    /** co hráč u pultu vydělal a kolik lidí obsloužil; nájem ani výplata mezitím sem nepatří */ zac = { r: 0, n: 0 };
  let h: P.Host | null = null,
    fronta: P.Host[] = [],
    ceka = false,
    pryc = false,
    raf = 0,
    t0 = performance.now();
  audio.scene('trade');
  const smycka = () => {
    if (pryc) return;
    const t = performance.now();
    P.frontaTick(Math.min(0.05, (t - t0) / 1000));
    t0 = t;
    raf = requestAnimationFrame(smycka);
  };
  smycka();
  const konec = () => {
    pryc = true;
    cancelAnimationFrame(raf);
    P.odejdi(G);
    G.music();
    const z = Math.round(zac.r);
    if (zac.n) ui.toast(`Směna za pultem: ${mn(zac.n, 'člověk', 'lidé', 'lidí')}, ${z >= 0 ? '+' : '−'}${Math.abs(z)} ₽`, 'coin', 1);
  };
  ui.po = konec;
  const cas = () => `${Math.floor(hour())}:${String(Math.floor((S.t % 60) / 1)).padStart(2, '0')}`,
    pruh = () =>
      `<div class="kxup"><span>${ic('clock')}${cas()}</span><span ${T('Vyděláno za tuhle směnu', '')}>${ic('coin')}${rub(zac.r)}</span><span ${T('Pověst krámu', '')}>${ic('star')}${Math.round(k.pov)}</span><span class="gap"></span><button class="bt sm" data-x="konec" ${T('Odejít od pultu', '', [], 'Esc')}>${ic('exit')}Skončit</button></div>`,
    vec = (s: St | undefined, n = 1, kl = '') =>
      s ? `<div class="kxuv ${kl}">${itm({ ...s, n }, 'u')}<small>${it(s).cs}${n > 1 ? ` ${n}×` : ''}</small></div>` : '';
  const kresli = (vysl?: P.Vysledek) => {
    if (pryc || !h) return;
    const L = LIDE_K[h.d],
      ne = h.volby.map(v => P.neV(k, v));
    e.innerHTML = `${pruh()}<div class="kxud"><div class="kxuo">${por(h.n.por)}<b>${h.n.known ? h.n.name : L.cs[h.n.f ? 1 : 0]}</b></div>
      <div class="kxus"><p class="${vysl ? (vysl.q > 0 ? 'd' : vysl.q < 0 ? 'z' : '') : ''}">${vysl ? vysl.t : h.rec}</p>${
        vysl
          ? `<div class="kxur">${vysl.dal ? vec(vysl.dal, vysl.dal.n, 'ven') : ''}${vysl.dal2 ? vec(vysl.dal2, vysl.dal2.n, 'ven') : ''}${vysl.dostal ? vec(vysl.dostal, vysl.dostal.n, 'dom') : ''}${vysl.rub ? `<strong class="${vysl.rub > 0 ? 'd' : 'z'}">${vysl.rub > 0 ? '+' : '−'}${rub(Math.abs(vysl.rub))}</strong>` : ''}</div>`
          : `<div class="kxur">${vec(h.s, h.ks || h.s?.n || 1)}${h.za ? `${h.s ? ic('swap') : ''}${vec(h.za, h.za.n, 'dom')}` : ''}</div>`
      }</div><div class="kxub">${
        vysl
          ? `<button class="bt g" data-x="dal">Další<kbd>mezerník</kbd></button>`
          : h.volby
              .map(
                (v, i) =>
                  `<button class="bt ${v.g ? 'g' : ''}" data-v="${i}" ${ne[i] ? 'disabled' : ''} ${ne[i] || v.t ? T(v.cs, ne[i] || v.t) : ''}><kbd>${i + 1}</kbd>${ic(v.ic)}<b>${v.cs}</b>${v.v ? `<span>${v.v}</span>` : ''}</button>`
              )
              .join('')
      }</div></div>`;
  };
  const prazdna = (t: string) => (e.innerHTML = `${pruh()}<div class="kxuc">${t}</div>`);
  /** Další zákazník: čas poskočí, fronta se posune. */
  const dal = async () => {
    if (ceka || pryc) return;
    ceka = true;
    h = null;
    prazdna('…');
    G.pass(P.doDalsiho(k));
    if (pryc || ui.cur !== 'pult') return;
    const ne = P.jdeObsluhovat();
    if (ne) {
      prazdna(ne === 'Regály jsou prázdné' ? 'Vyprodáno.' : ne + '.');
      ceka = false;
      setTimeout(() => !pryc && ui.cur === 'pult' && ui.close(), 1700);
      return;
    }
    // věc, pro kterou stál, mezitím mohl koupit někdo před ním: odejde a na řadu jde další
    while (fronta.length && !P.plati(k, fronta[0])) {
      fronta.shift();
      P.odesel(G);
    }
    while (fronta.length < P.doRady(G)) {
      const n = P.dalsi(G);
      fronta.push(n);
      P.doFronty(G, n, fronta.length - 1);
    }
    h = fronta.shift()!;
    await new Promise(r => setTimeout(r, 620));
    ceka = false;
    if (pryc) return;
    audio.sfx('door', { vol: 0.22 });
    P.prvni()?.play('talk' as any);
    kresli();
  };
  const volba = (i: number) => {
    const v = h?.volby[i];
    if (!v || ceka) return;
    // od vykreslení se mohlo něco změnit: tlačítka se srovnají se skutečností a nic se nestane
    if (P.neV(k, v)) return kresli();
    const mel = S.rub,
      r = v.f();
    zac.r += S.rub - mel;
    zac.n++;
    h!.volby = [];
    if (r.q < 0) audio.sfx('miss', { vol: 0.4 });
    else if (!r.rub) audio.sfx('click');
    kresli(r);
    ui.hud();
    if (k.dn[1] % 3 === 0) K.prekresliKram(G);
    P.odesel(G);
  };
  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const q = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLButtonElement;
    let x = q('[data-v]');
    if (x && !x.disabled) return volba(+x.dataset.v!);
    if ((x = q('[data-x]'))) return x.dataset.x === 'konec' ? (audio.sfx('close'), ui.close()) : void dal();
  });
  ui.klav = kl => {
    if (+kl >= 1 && +kl <= 4) return (volba(+kl - 1), true);
    if ((kl === ' ' || kl === 'enter' || kl === 'mezernik') && h && !h.volby.length) return (void dal(), true);
    return kl === ' ' || kl === 'enter';
  };
  await dal();
}

// ——— značka nad krámem ———
export function znackyKram(ui: Ui, o: Mk[], D: (x: number, z: number) => number): Mk[] {
  const G = G0(ui),
    zavr = K.zavrenyKram(G.c),
    k = zavr || K.uKramu(G.c);
  if (!k || G.floor || P.zaPultem) return o;
  const d = D(k.p[0], k.p[1]);
  if (d > 24) return o;
  const [x, z] = K.predPult(k),
    kam: [number, number][] = [[Math.floor(x), Math.floor(z + 0.5)]];
  o.push({
    k: 'kram',
    p: [k.p[0], PROPS[KRAMY[k.l - 1].k as PropKind].h * 0.62 + 0.4, k.p[1] + PROPS[KRAMY[k.l - 1].k as PropKind].d / 2],
    ic: 'kram',
    c: zavr || k.Z.length ? 'p' : 'p l',
    l: zavr ? 'Zavřený krám' : k.Z.length ? 'Tvůj krám' : 'Naplnit regály',
    f: (r?: boolean) =>
      G.act(kam, true, () => (zavr ? ui.toast('Prodává se jen u domova. Až tu zase budeš bydlet, otevře se sám', 'kram') : kramOkno(ui)), r)
  } as Mk);
  return o;
}
export const KRAMCSS = `
.kxo{width:min(1120px,calc(100vw - 36px));height:min(calc(var(--vh)*82),720px);display:grid;grid-template-rows:auto auto 1fr;gap:9px}
.kxh{display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding-right:46px;font:16px 'PT Mono';color:var(--t2)}.kxh>span{display:flex;gap:5px;align-items:center;cursor:help}.kxh>span .i{font-size:19px;color:var(--zar)}.kxh .gap{flex:1}.kxh i{font-style:normal;color:#5d5540;font-size:17px}.kxh i.on{color:#ffc45a}.kxh .z{color:var(--zle)}
.kxn{padding:7px 18px 5px;border-radius:3px;background:var(--p);color:var(--c);font:400 25px/1.1 'Russo One';letter-spacing:2px;box-shadow:inset 0 0 0 2px #0006,0 0 22px color-mix(in srgb,var(--n) 34%,transparent);text-shadow:0 0 10px color-mix(in srgb,var(--n) 60%,transparent)}
.kxt{display:grid;grid-template-columns:1fr 396px;gap:10px;min-height:0}.kxt>section{min-height:0;border-radius:4px;padding:10px 12px}.kxl{overflow:auto;scrollbar-gutter:stable}.kxs{display:grid;grid-template-rows:auto auto 1fr auto;gap:7px}
.kxo h4{margin:0 0 4px;font:400 16px 'Russo One';color:var(--t1);display:flex;gap:7px;align-items:center}.kxo h4 .i{font-size:20px}.kxm{margin-left:auto;font:15px 'PT Mono';opacity:.8}
.kxg{margin-bottom:12px}.kxg h4{position:sticky;top:-10px;background:#1a1811f5;padding:6px 6px 5px;z-index:2;border-bottom:1px solid var(--l2)}
.kxr{display:grid;min-height:58px;box-sizing:border-box;grid-template-columns:46px minmax(90px,1fr) 208px 38px 38px;gap:9px;align-items:center;padding:4px;border-bottom:1px solid #7a653640}.kxr .it{width:44px;height:44px}.kxr b{font:400 16px 'PT Sans Narrow';color:var(--t1);line-height:1.1}.kxr.vy .im{width:44px;height:44px;opacity:.55}.kxr small.z{color:var(--cer)}.kxr b small{display:block;font:13px 'PT Mono';color:var(--t2)}.kxvl{display:inline-flex;align-items:center;gap:4px;margin-top:2px;padding:1px 6px;border-radius:3px;background:#3a3120;color:var(--zar);font:13px 'PT Mono';cursor:pointer}.kxvl:hover{background:#4d4129}.kxr .ib{width:36px;height:36px;font-size:19px}.kxr .ib.on{box-shadow:0 0 0 2px var(--zar)}
.kxc{display:grid;grid-template-columns:38px 1fr 38px;gap:4px;align-items:center;margin-left:auto;width:100%}.kxc button{height:38px;border-radius:3px;background:#1d1a12e8;color:#f0dfb4;font:400 23px/1 'Russo One';cursor:pointer}.kxc button:hover{background:#3a3120}.kxc em{font:400 18px/1.05 'Russo One';text-align:center;color:var(--t1);font-style:normal;cursor:help}.kxc em small{display:block;font:12px 'PT Mono';opacity:.85}.kxc em.d{color:var(--dobre)}.kxc em.v{color:var(--zar)}.kxc em.z{color:var(--zle)}.kxc.m{width:150px}.kxc.m button{height:28px;font-size:18px}.kxc.m em{font-size:15px}

.kxi{overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(66px,1fr));gap:6px;align-content:start;scrollbar-gutter:stable}.kxi .it{cursor:pointer;width:100%}.kxi .it.no{opacity:.4}.kxi .kde{position:absolute;left:2px;top:2px;width:19px;height:19px;padding:2px;border-radius:3px;background:#0d0b08cc;color:var(--t2);pointer-events:none}.kxi .kde svg{display:block;width:100%;height:100%}.kxi p,.kxp{font:15px 'PT Sans Narrow';color:var(--t2);margin:2px 0}.kxi p{grid-column:1/-1}
.kxk{display:grid;grid-template-columns:1.1fr 1fr;gap:10px;min-height:0}.kxk>section{overflow:auto;border-radius:4px;padding:12px 14px}
.kxb{height:170px;display:flex;gap:5px;align-items:end;border-bottom:1px solid var(--l2);margin:6px 0 16px}.kxb span{flex:1;height:100%;display:flex;align-items:end;cursor:help}.kxb i{width:100%;background:#8a5a24;border-radius:3px 3px 0 0;min-height:2px}.kxb i.d{background:#c9822a}.kxb span:hover i{filter:brightness(1.25)}
.kxn2{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px}.kxn2 span{display:flex;gap:4px;align-items:center;padding:4px 9px 4px 5px;border-radius:3px;background:#ffffff0c;font:15px 'PT Mono';color:var(--t1)}.kxn2 .im{width:30px;height:30px}.kxn2 .i{font-size:21px}
.kxz{display:grid;grid-template-columns:44px 1fr auto auto;gap:10px;align-items:center;padding:6px 2px;border-bottom:1px solid #7a653640;color:var(--t1)}.kxz .por{width:42px;height:42px}.kxz b{font:400 16px 'PT Sans Narrow'}.kxz b:first-child{grid-column:1/3}.kxz small{display:block;font:13px 'PT Mono';color:var(--t2)}.kxz span{display:flex;align-items:center;gap:3px;font:16px 'PT Mono'}.kxz .im{width:32px;height:32px}
.kxo1{display:block;width:100%;max-height:310px;object-fit:contain;background:radial-gradient(ellipse at 50% 70%,#46402f 0,#1b1a14 72%);border-radius:4px;margin-bottom:10px}
.kxj{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:9px;align-items:center}.kxj button:not(.bt){padding:6px 11px;border-radius:3px;background:#1d1a12e0;color:#e6d5a8;font:400 15px 'Russo One';letter-spacing:1px;cursor:pointer}.kxj button.on:not(.bt){background:var(--zar);color:#241a0a}.kxj .kxba{width:44px;height:32px;background:var(--p)!important;box-shadow:inset 0 0 0 2px #0005,inset 0 -5px 0 var(--n)}.kxj .kxba.on{outline:2px solid var(--t1);outline-offset:2px}.kxj .gap{flex:1}
.kxq{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px}.kxq button{display:flex;gap:7px;align-items:center;padding:4px 11px 4px 4px;border-radius:24px;background:#1d1a12d8;color:#e6d5a8;font:15px 'PT Sans Narrow';cursor:pointer}.kxq button.on{box-shadow:0 0 0 2px var(--zar)}.kxq button.st .por{filter:grayscale(.7) brightness(.7)}.kxq button.st{color:#a99c80}.kxq button:disabled{cursor:default}.kxq .por{width:38px;height:38px}
.kxv{display:grid;grid-template-columns:210px 1fr;gap:12px}.kxv img{width:100%;background:radial-gradient(ellipse at 50% 70%,#46402f 0,#1b1a14 72%);border-radius:4px}.kxv p{margin:0 0 5px;color:var(--t1);font:16px 'PT Sans Narrow'}.kxv .bt{margin-top:9px}.kxv .cst{margin:6px 0}.kxv>div>span{display:flex;gap:5px;font:16px 'PT Mono';color:var(--t2)}.kxv .kxne{color:var(--zle)}
.kx0{grid-row:1/-1;display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;align-content:center;gap:10px;text-align:center}.kx0 img{max-width:100%;height:min(300px,40vh);object-fit:contain}.kx0 h2{margin:0;font:400 27px 'Russo One';color:var(--t1)}.kx0 p{margin:0;max-width:520px;color:var(--t2);font:17px/1.35 'PT Sans Narrow'}
#wn.kxdole{place-items:end center}.w.kxw{padding:10px 12px;max-width:min(1040px,97vw)}
.kxu{width:min(1000px,calc(100vw - 36px));min-height:196px;display:grid;grid-template-rows:auto 1fr;gap:8px}.kxup{display:flex;gap:18px;align-items:center;font:16px 'PT Mono';color:var(--t2)}.kxup span{display:flex;gap:5px;align-items:center;white-space:nowrap}.kxup .i{font-size:18px;color:var(--zar)}.kxup .gap{flex:1}.kxup .bt .i{color:inherit}
.kxud{display:grid;grid-template-columns:118px 1fr 312px;gap:16px;align-items:center}.kxuo{text-align:center}.kxuo .por{width:112px;height:136px;margin:auto}.kxuo b{display:block;margin-top:4px;font:400 15px 'Russo One';color:var(--t1)}
.kxus p{margin:0 0 10px;font:italic 21px/1.25 'PT Serif',serif;color:var(--t1)}.kxus p.d{color:#cfe0a0}.kxus p.z{color:#e39a7c}.kxur{display:flex;gap:12px;align-items:center;min-height:66px}.kxur>.i{font-size:26px;color:var(--t3)}.kxur strong{font:400 27px 'Russo One';white-space:nowrap}.kxur .d{color:var(--dobre)}.kxur strong.z{color:var(--zle)}
.kxuv{display:flex;gap:9px;align-items:center;color:var(--t2);font:16px 'PT Sans Narrow'}.kxuv .it{width:58px;height:58px}.kxuv.dom .it{box-shadow:0 0 0 2px var(--dobre)}.kxuv.ven .it{opacity:.75}
.kxub{display:grid;gap:6px}.kxub .bt{justify-content:flex-start;width:100%;min-height:42px;gap:8px}.kxub .bt b{font-weight:400;flex:1;text-align:left}.kxub .bt span{font:15px 'PT Mono';opacity:.9}.kxub kbd{font:13px 'PT Mono';opacity:.7}.kxuc{display:grid;place-items:center;font:italic 21px 'PT Serif',serif;color:var(--t2)}
@media(max-width:900px),(max-height:520px){.kxt{grid-template-columns:minmax(0,1fr) 210px}.kxs{grid-template-columns:minmax(0,1fr)}.kxs .vfi{flex-wrap:wrap}.kxr{grid-template-columns:40px 1fr 150px 34px 34px}.kxk{grid-template-columns:1fr 1fr}.kxud{grid-template-columns:76px 1fr 230px;gap:9px}.kxuo .por{width:72px;height:86px}.kxu{min-height:150px}.kxus p{font-size:17px;margin-bottom:5px}.kxub .bt{min-height:34px;padding:2px 8px}.kxub .bt span{font-size:13px}.kxub kbd{display:none}.kxv{grid-template-columns:1fr}.kxh{gap:9px;font-size:14px}.kxs .kxp{display:none}.kxs h4{font-size:14px}.kxf{flex-wrap:nowrap;overflow-x:auto}.kxf button{flex:none;width:32px;height:28px;font-size:16px}.kxi{grid-template-columns:repeat(auto-fill,minmax(52px,1fr))}.kxuo b{font-size:12px;overflow:hidden;text-overflow:ellipsis}.kxn{font-size:18px;padding:4px 10px}}
@media(max-width:620px),(max-height:520px){.kxo{height:auto;max-height:none}.kxt>section,.kxk>section{overflow:visible;align-content:start}.kxt>.kxl{overflow:auto}.kxl,.kxi{max-height:calc(var(--vh)*66)}}@media(max-width:620px){.kxt,.kxk{grid-template-columns:minmax(0,1fr)}.kxg .kxr b{grid-column:2/-1}.kxg .kxr>:first-child{grid-row:1/3}.kxg .kxr .kxc{grid-column:2/4}.kxr{grid-template-columns:40px minmax(0,1fr) 116px 30px 30px;gap:5px}.kxr .it{width:38px;height:38px}.kxr .ib{width:30px;height:30px}.kxc{grid-template-columns:30px 1fr 30px;gap:2px}.kxud{grid-template-columns:70px 1fr}.kxub{grid-column:1/-1}.kxur{flex-wrap:wrap;gap:6px 9px}.kxuv{gap:6px}.kxuv .it{width:46px;height:46px}}
`;
