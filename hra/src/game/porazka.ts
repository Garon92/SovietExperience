// POZOR, PROZRAZUJE: prohra pokračuje: kdo tě porazil, rozhodne, kde se probudíš a o co přijdeš. Konec hry jen v tvrdém režimu.
import type { Hra } from './base';
import { S, St, add, it, take, mod, maxHp, clamp, stat, um, stranka, val, krajS, maEf, prizen, kapsa } from '../core/state';
import { maDomov } from './svet';
import { naVlaku } from './souprava';
import { R } from '../core/rng';
import { dejUc, zrusUc, ucin } from './ucinky';
import { zapis } from './denik';
import { cvic } from './vyvoj';
import { odveze } from './zachranar';
export interface Porazka {
  id: 'okraden' | 'zajeti' | 'zver' | 'dum' | 'dvur' | 'mraz' | 'hlad' | 'rany';
  /** velký nápis a jedna věta */ cs: string;
  t: string;
  ic: string;
  /** o co hráč přišel: krátké řádky */ L: [string, string][];
  /** volby, když nějaké jsou */ o: { id: string; cs: string; ic: string; t: string; p?: number; no?: string }[];
}
const VOJACI = ['vojak', 'strazny', 'velitel', 'snajpr', 'ostraha', 'zakon', 'kulometcik'];
const Z = (m: string, z: string) => (S.zena ? z : m);
/** Kolik peněz a věcí si kdo vezme. */
function vezmou(podil: number, zbrane: boolean): St[] {
  // co je jen jedno na světě, to hráči nikdo nenajde
  const L = [...S.inv].filter(s => !it(s).zvl && !s.jm).sort((a, b) => val(b) - val(a)),
    cil = L.reduce((a, s) => a + val(s), 0) * podil,
    o: St[] = [];
  let v = 0;
  // matrjoška je skrýš: jeden kus nejcennější drobnosti v ní nikdo nenajde a ji samotnou nikdo nechce
  const panenka = L.find(s => s.i === 'matrjoska'),
    skrys = panenka ? L.filter(s => it(s).kg < 0.4 && s.i !== 'matrjoska').sort((a, b) => val(b) / b.n - val(a) / a.n)[0] : null;
  for (const s of L) {
    if (v >= cil) break;
    const jde = s.n - (skrys && (s === skrys || s === panenka) ? 1 : 0);
    if (jde <= 0 || (!zbrane && it(s).slot)) continue;
    const n = jde > 1 ? Math.max(1, Math.ceil(jde * 0.7)) : 1;
    v += (val(s) / s.n) * n;
    const x = take(S.inv, s, n);
    if (x) add(o, x);
  }
  return o;
}
export function porazka(G: Hra): Porazka {
  const p = coBylo(G);
  // probuzení je jinde než poslední rána: ať je jasné, kde hráč je a kam se pro věci vrací
  if (!['dvur', 'zajeti'].includes(p.id))
    p.L.push(naVlaku() || maDomov(G.c) ? ['home', 'Nakonec jsi doma'] : ['boots', 'Nakonec jsi na kraji města']);
  return p;
}
function coBylo(G: Hra): Porazka {
  const z = G.zabil,
    L: [string, string][] = [],
    zver = !!z && ['pes', 'vlk', 'krysa', 'medved'].includes(z.k),
    F = G.floor,
    // skutečná příčina; když ji nikdo nezapsal, řekne ji ukazatel, který došel na nulu
    cim = z ? '' : G.cim || (S.warm <= 0 ? 'mraz' : S.food <= 0 || S.water <= 0 || S.nrg <= 0 ? 'hlad' : 'rany');
  stat('porazky');
  zapis('hp', Z('Prohrál', 'Prohrála') + ' jsem' + (z ? ': ' + z.cs : ''));
  // komu kdysi pomohl ze závěje, ten ho teď naloží: nic mu nechybí a nikomu nic nedluží
  const zn = G.rd && !F ? null : odveze();
  if (zn)
    return {
      id: cim === 'mraz' || cim === 'hlad' ? cim : 'rany',
      cs: Z('Probudil', 'Probudila') + ' ses na zadní sedačce',
      t: zn.za
        ? `${zn.jm} tě ${zn.f ? 'naložila' : 'naložil'}. Na lístku místo částky stojí: ${zn.za}, srovnáno.`
        : `${zn.jm} tě ${zn.f ? 'poznala' : 'poznal'}. Na lístku místo částky stojí: Srovnáno.`,
      ic: 'truck',
      L: [['bag', 'Nic ti nechybí']],
      o: []
    };
  if (!um('lecHoji') && (z || cim === 'mraz') && !S.tvar.jizva && R.ch(zver ? 0.6 : 0.4)) {
    S.tvar.jizva = 1;
    G.fotoZnovu();
    L.push(['knife', 'Jizva na tváři']);
  }
  if (!z) {
    const mraz = cim === 'mraz',
      krev = !!ucin('krvaci');
    const zachr = 20 + G.c.danger * 8;
    if (mraz) {
      if (!S.tvar.omrzlina && !um('lecHoji') && !stranka('otuzilec')) {
        S.tvar.omrzlina = 1;
        G.fotoZnovu();
        L.push(['cold', 'Omrzlina na tváři']);
      }
      dejUc('nachlaz', 1440);
    }
    G.dluh('Zachránce', zachr, 6);
    L.push(['note', 'Dluh ' + zachr + ' ₽ za záchranu']);
    if (cim === 'rany')
      return {
        id: 'rany',
        cs: krev ? Z('Ztratil jsi moc krve', 'Ztratila jsi moc krve') : 'Tělo to vzdalo',
        t: krev ? 'Někdo tě ovázal prostěradlem. A zapsal si to.' : 'Někdo u tebe seděl celou noc. A zapsal si to.',
        ic: krev ? 'krvaci' : 'hp',
        L,
        o: []
      };
    return {
      id: mraz ? 'mraz' : 'hlad',
      cs: mraz ? 'Málem ses ' + Z('nevrátil', 'nevrátila') : Z('Padl jsi vysílením', 'Padla jsi vysílením'),
      t: mraz ? 'Někdo tě odtáhl k ohni a nechal lístek s částkou.' : 'Někdo tě nakrmil lžičkou. A zapsal si to.',
      ic: mraz ? 'cold' : 'food',
      L,
      o: []
    };
  }
  // na vlastním dvoře si pro něj dojdou jeho lidé: nájezd si vezme, na co má, ale kapsy hráči nikdo neobrátí
  if (G.rd && !F)
    return {
      id: 'dvur',
      cs: 'Odtáhli tě domů',
      t: G.c.crew.some(q => !q.vyp)
        ? 'Vlastní lidé tě vzali pod paže. Dvůr dobojovali bez tebe.'
        : 'Soused z přízemí tě vzal za límec. A zamkl za vámi.',
      ic: 'home',
      L,
      o: []
    };
  if (zver) {
    const x = vezmou(0.35, false).concat();
    if (x.length) {
      G.drop(G.me.x, G.me.z, x, 'Roztrhaný batoh', true);
      L.push(['bag', 'Část věcí zůstala na místě']);
      G.tipSem('bag');
    }
    dejUc('krvaci', 240);
    if (R.ch(0.4) && !um('lecHoji')) {
      dejUc('zlom', 1440);
      L.push(['zlom', 'Zlomenina']);
    }
    return { id: 'zver', cs: 'Nechali tě ležet', t: 'Něco je vyplašilo dřív, než dojedli.', ic: 'dog', L, o: [] };
  }
  if (z.k === 'najemnik') {
    const b = S.eq.nohy;
    if (b) {
      delete S.eq.nohy;
      G.drop(G.me.x, G.me.z, [b], 'Tvoje boty', true);
      L.push(['boot', F && !naVlaku() ? 'Boty zůstaly v domě ' + F.b.no : 'Boty zůstaly ležet na místě']);
      G.tipSem('boot');
    }
    S.boots = true;
    if (F) G.house(F.b.id, F.sec).klid = 55;
    return F
      ? { id: 'dum', cs: 'Vynesli tě ven', t: 'Ležíš na schodech před domem. Televize zase hrají.', ic: 'tv', L, o: [] }
      : { id: 'dum', cs: 'Nechali tě ležet', t: 'V oknech nad tebou zase hrají televize.', ic: 'tv', L, o: [] };
  }
  if (VOJACI.includes(z.id) && S.rub + 1 > 0) {
    const uplatek = Math.round((30 + S.lvl * 9 + G.c.danger * 14) * (1 - clamp(mod('trade'), 0, 15) / 40)),
      utek = Math.round(clamp(22 + S.dov.tic * 0.4 + S.dov.zam * 0.5 + S.a.mrs * 3, 5, 92)),
      zbr = vezmou(0.2, false);
    if (zbr.length)
      L.push([
        'crate',
        'Zabavili: ' +
          zbr
            .slice(0, 3)
            .map(s => it(s).cs.toLowerCase())
            .join(', ')
      ]);
    return {
      id: 'zajeti',
      cs: 'Zavřeli tě',
      t: 'Sklep, lavice, žárovka. Venku štěká rádio.',
      ic: 'veznice',
      L,
      o: [
        {
          id: 'uplatek',
          cs: 'Zaplatit ' + uplatek + ' ₽',
          ic: 'coin',
          t: 'Dveře zůstanou omylem otevřené.',
          p: 100,
          no: S.rub >= uplatek ? '' : 'nemáš tolik'
        },
        { id: 'utek', cs: 'Utéct', ic: 'flee', t: 'Zámek je starý. Když to nevyjde, přidají ti den a pár ran.', p: utek },
        { id: 'prace', cs: 'Odpracovat si to', ic: 'hammer', t: 'Dva dny s lopatou. Něco se naučíš a pustí tě.', p: 100 }
      ]
    };
  }
  // gang: vezme peníze a věci, ale jdou najít
  // vorové drží slovo: peníze nechají. Věřící tě odnesou dřív, než ti stihnou obrátit kapsy
  const klid = prizen('verici') >= 4,
    rub = maEf('skrys') || prizen('vor') >= 3 || klid ? 0 : Math.floor(S.rub * 0.6),
    x = klid ? [] : vezmou(0.6, true);
  S.rub = Math.round((S.rub - rub) * 10) / 10;
  if (rub) L.push(['coin', rub + ' ₽ je pryč']);
  if (x.length) {
    const k = G.skrysGangu(x);
    L.push(['bag', x.length + '× z batohu' + (k ? ': ' + k : '')]);
  }
  if (klid) return { id: 'okraden', cs: 'Našli tě včas', t: 'Dvě babky, sáňky a deka. Nic nechybí.', ic: 'svicka', L, o: [] };
  return { id: 'okraden', cs: 'Okradli tě', t: 'Probouzíš se v ' + (F ? 'cizí předsíni' : 'závěji') + '. Kapsy naruby.', ic: 'mask', L, o: [] };
}
/** Co bude dál, až hráč panel zavře. */
export function dal(G: Hra, p: Porazka, id = ''): string {
  let zprava = '';
  if (id === 'uplatek') {
    const o = p.o.find(q => q.id === 'uplatek')!;
    kapsa(-Math.min(S.rub, +o.cs.replace(/\D/g, '')));
    cvic('obc', 40, 'cela');
    S.t += 180;
  } else if (id === 'utek') {
    const o = p.o.find(q => q.id === 'utek')!;
    cvic('zam', 60, 'cela');
    if (R() * 100 < (o.p || 0)) {
      zprava = 'Utekl' + (S.zena ? 'a' : '') + ' jsi';
      S.t += 240;
      G.povest('k:' + (krajS().id || 'sever'), 2);
    } else {
      const zlom = !um('lecHoji');
      zprava = 'Chytili tě. Den navíc' + (zlom ? ' a zlomenina' : '');
      S.t += 1440;
      if (zlom) dejUc('zlom', 900);
    }
  } else if (id === 'prace') {
    S.t += 2880;
    cvic('mec', 70, '');
    cvic('mec', 70, '');
    S.nrg = 30;
    zprava = 'Dva dny pryč';
  } else S.t += p.id === 'dum' ? 60 : p.id === 'dvur' ? 180 : p.id === 'zver' ? 300 : 480;
  S.hp = Math.max(1, Math.round(maxHp() * (p.id === 'zajeti' ? 0.7 : 0.42)));
  S.food = Math.max(p.id === 'hlad' ? 45 : 30, S.food);
  S.water = Math.max(p.id === 'hlad' ? 45 : 30, S.water);
  S.warm = Math.max(p.id === 'mraz' ? 55 : 45, S.warm);
  S.nrg = Math.max(35, S.nrg);
  S.rad = Math.min(S.rad, 40);
  zrusUc('krvaci');
  return zprava;
}
