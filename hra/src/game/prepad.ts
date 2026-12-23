// POZOR, PROZRAZUJE: co se stane na cestě: přepadení a porucha složené podle kraje, nákladu a toho, čím se jede.
import type { Hra } from './base';
import { S, mod, clamp, val, stat, has, um, take } from '../core/state';
import { R } from '../core/rng';
import { misto } from '../data/mista';
import { AUT } from '../data/auta';
import { Cesta, zPoRuky, naOcich } from './doprava';
import { poRuce } from './obchod';
import { mytoV } from './vliv';
import type { Vol, Fx } from '../data/events';
/** Kdo v kraji číhá u cesty: nepřítel, kolik jich je a co říkají. */
const KDO: Record<string, [string, [number, number], string[]][]> = {
  stred: [
    ['maroder', [2, 4], ['Přes cestu leží strom. Čerstvě pokácený.', 'Zátaras z pneumatik. Hoří.']],
    ['metrar', [2, 3], ['Z kanálu vylezli tři a mávají.']]
  ],
  sever: [
    ['lovec', [2, 3], ['Ve sněhu stopy. Vedou k tobě.']],
    ['omrzlik', [2, 4], ['Stojí na silnici. Nehýbou se. Pak ano.']]
  ],
  povolzi: [
    ['maroder', [2, 4], ['Most hlídají. Prý je jejich.']],
    ['paserak', [2, 3], ['Člun bez světel přirazil ke břehu.']]
  ],
  ural: [
    ['ostraha', [2, 3], ['Závora. Nápis: DÁL SE STŘÍLÍ.']],
    ['maroder', [3, 4], ['U huti čekají chlapi s trubkami.']]
  ],
  zsibir: [
    ['vrtar', [2, 3], ['Cestu přehradil bagr. Motor běží.']],
    ['maroder', [2, 4], ['Na mostě přes bažinu hoří sudy.']]
  ],
  vsibir: [
    ['lovec', [2, 3], ['Z tajgy vyšel výstřel. Varovný.']],
    ['medved', [1, 1], ['Uprostřed cesty sedí medvěd.']]
  ],
  jakut: [
    ['omrzlik', [2, 3], ['V mlze někdo jde. Pomalu.']],
    ['vlk', [3, 5], ['Vlci běží vedle tebe už hodinu.']]
  ],
  dalny: [
    ['paserak', [2, 4], ['Dva džípy. Japonské. Blokují cestu.']],
    ['maroder', [2, 4], ['Z příkopu vylezli čtyři.']]
  ],
  jih: [
    ['kozak', [2, 4], ['Mýto. Vybírají ho na koních.']],
    ['gopnik', [3, 4], ['„Oheň máš?“ A už jsou čtyři.']]
  ],
  ukraj: [
    ['stalker', [2, 3], ['Masky, dozimetry, samopaly.']],
    ['maroder', [2, 4], ['Na silnici leží panenka. Past.']]
  ],
  pobalti: [
    ['partyzan', [2, 4], ['Les ztichl. Pak někdo zahvízdal.']],
    ['maroder', [2, 3], ['Na křižovatce chybí značky. Schválně.']]
  ],
  kavkaz: [
    ['horal', [2, 4], ['Klan zavřel průsmyk. Chce slovo.']],
    ['maroder', [2, 4], ['Kámen spadl před auto. Druhý za něj.']]
  ],
  kazach: [
    ['jezdec', [2, 4], ['Prach na obzoru. Jezdci.']],
    ['maroder', [2, 3], ['Karavana stojí. Lidé ne.']]
  ],
  asie: [
    ['basmac', [2, 4], ['Z dun vyjeli jezdci v šátcích.']],
    ['paserak', [2, 3], ['Velbloudi, bedny, pušky.']]
  ]
};
const F = (t: string, x: Partial<Fx> = {}): Fx => ({ t, ...x });
/** Přepadení. Škoda i mýto rostou s cenou nákladu. */
export function prepadeni(G: Hra, c: Cesta): { s: any; k: any } {
  const kr = misto(R.ch(0.5) ? c.kam : S.city)?.kraj || 'stred',
    [kdo, [a, b], vety] = R.pick(KDO[kr] || KDO.stred),
    zvire = kdo === 'vlk' || kdo === 'medved',
    lod = c.auto && AUT[c.auto.t].kudy !== 'silnice',
    n = clamp(R.int(a, b) + (S.parta.length > 1 ? 1 : 0), 1, 6),
    cena = naOcich(c.auto),
    myto = Math.max(15, Math.round((cena * R.f(0.05, 0.1) + 12) / 5) * 5),
    boj: [string, number] = [kdo, n],
    ub = (k: number) => () => {
      if (!c.auto) return;
      c.auto.st = clamp(c.auto.st - k * (c.auto.up.includes('pancir') ? 0.5 : 1), 3, 100);
      return `Auto ${Math.round(c.auto.st)} %`;
    },
    o: Vol[] = [];
  if (c.auto)
    o.push({
      cs: lod ? 'Plný výkon' : 'Projet je',
      ic: 'volant',
      p: Math.round(38 + S.dov.riz * 0.45),
      ok: F('Uskočili. Zrcátko ne.', { fce: ub(4), xp: 25 }),
      no: F('Náraz. Auto stojí a oni jdou.', { fce: ub(18), boj })
    } as Vol);
  else
    o.push({
      cs: 'Obejít je potichu',
      ic: 'quiet',
      p: 40,
      m: 'quiet',
      ok: F('Prošel jsi jim za zády.', { xp: 25, dov: ['tic', 1] as any }),
      no: F('Křuplo to. Už se dívají.', { boj })
    } as Vol);
  if (zvire)
    o.push({ cs: 'Hodit maso', ic: 'meat', p: 88, da: [['maso', 1]], ok: F('Mají dost. Ty taky.'), no: F('Chtějí víc než maso.', { boj }) } as Vol);
  else {
    if (mytoV() < 0)
      o.push({
        cs: 'Ukázat glejt',
        ic: 'razitko',
        p: 72,
        ok: F('Přečetli jméno a uhnuli z cesty.', { xp: 20 }),
        no: F('Číst neumí. Střílet ano.', { boj })
      } as Vol);
    else o.push({ cs: `Mýto ${myto} ₽`, ic: 'coin', p: 100, rub: myto, ok: F('Peníze spočítali. Závora jde nahoru.') } as Vol);
    o.push({
      cs: 'Domluvit se',
      ic: 'conv',
      p: 34,
      m: 'talk',
      ok: F('Znají tvého bratrance. Žádného nemáš.', { xp: 30, pov: { ['k:' + kr]: 2 } as any }),
      no: F('Řeči je nezajímají.', { boj })
    } as Vol);
  }
  o.push({ cs: 'Bojovat', ic: 'swords', p: 100, ok: F('Tak pojďte.', { boj }) } as Vol);
  stat('prepadeni');
  return { s: { id: 'prepad', kde: ['cesta'], ic: zvire ? 'wolf' : 'bandita', t: R.pick(vety), o }, k: {} };
}
/** Porucha: opravit díly, umem, nebo časem. */
export function porucha(G: Hra, c: Cesta): { s: any; k: any } {
  const a = c.auto!,
    n = clamp(Math.round(AUT[a.t].bedny / 9) + 1, 1, 6),
    vety: Record<string, string[]> = {
      ropa: ['Motor zakašlal a je ticho.', 'Něco pod kapotou zpívá. Falešně.', 'Kouř. Bílý. To je špatná barva.'],
      uhli: ['Lokomotiva syčí tam, kde nemá.', 'Tlak v kotli šel dolů. Rychle.'],
      maso: ['Spřežení se zamotalo a pere se.']
    },
    t = R.pick(vety[AUT[a.t].pali?.[0] || 'ropa'] || vety.ropa),
    ub = (k: number) => () => {
      a.st = clamp(a.st - k, 3, 100);
      return `Auto ${Math.round(a.st)} %`;
    },
    o: Vol[] = [
      {
        cs: `Vyměnit díl (${n}×)`,
        ic: 'wrench',
        p: 100,
        da: [['soucastky', n]],
        ok: F('Šroub navíc? Bude se hodit.', { h: 1, fce: () => void (a.st = clamp(a.st + 6, 0, 100)) })
      } as Vol,
      {
        cs: poRuce('naradi') ? 'Kufřík a kletba' : 'Drát a kletba',
        ic: 'wire',
        p: Math.min(96, Math.round(30 + S.dov.mec * 0.6 + (poRuce('naradi') ? 28 : 0))),
        ok: F('Drží to. Nikdo neví proč.', { h: 2, xp: 30, dov: ['mec', 1] as any }),
        no: F('Drát praskl. Kletba ne.', { h: 5, warm: -18, fce: ub(12) })
      } as Vol,
      {
        cs: 'Čekat na pomoc',
        ic: 'wait',
        p: 62,
        ok: F('Zastavil traktorista. Nechtěl nic.', { h: 7, warm: -10 }),
        no: F('Nejel nikdo. Celou noc.', { h: 14, warm: -30, food: -14 })
      } as Vol
    ];
  if (poRuce('vodka') || has(S.inv, 'vodka'))
    o.splice(2, 0, {
      cs: 'Vodka řidiči kamionu',
      ic: 'vodka',
      p: 90,
      da: [['vodka', 1]],
      ok: F('Za půl hodiny hotovo. Za láhev.', { h: 1 }),
      no: F('Vypil ji a odjel.', { h: 3 })
    } as Vol);
  void G;
  void mod;
  void um;
  stat('poruchy');
  return { s: { id: 'porucha', kde: ['cesta'], ic: 'oprava', t, o }, k: {} };
}
/** Led pod autem povolil. Kdo skočí včas, přijde jen o náklad. */
export function ledPraskl(G: Hra, c: Cesta): { s: any; k: any } {
  const a = c.auto!,
    pryc = (k: number) => () => {
      const L = a.nak.filter(s => val(s) > 0);
      let n = 0;
      for (const s of [...L]) {
        const m = Math.ceil(s.n * k);
        take(a.nak, s, m);
        n += m;
      }
      a.st = clamp(a.st - 22 * k - 8, 3, 100);
      return n ? `Pod ledem zůstalo ${n} kusů nákladu` : `Auto ${Math.round(a.st)} %`;
    },
    o: Vol[] = [
      {
        cs: 'Plyn až na podlahu',
        ic: 'volant',
        p: Math.round(34 + S.dov.riz * 0.5),
        ok: F('Břeh. Za tebou jen voda.', { xp: 35, dov: ['riz', 4] as any }),
        no: F('Kola protočila vodu.', { warm: -45, fce: pryc(0.6) })
      } as Vol,
      {
        cs: 'Vyházet náklad',
        ic: 'bag',
        p: 88,
        ok: F('Lehčí auto led unesl.', { fce: pryc(0.35) }),
        no: F('Málo a pozdě.', { warm: -30, fce: pryc(0.7) })
      } as Vol,
      {
        cs: 'Lano a naviják',
        ic: 'rope',
        p: 92,
        da: [['lano', 1]],
        ok: F('Dvě hodiny. Ale venku je celé.', { h: 2, warm: -15 }),
        no: F('Lano prasklo.', { warm: -40, fce: pryc(0.5) })
      } as Vol
    ];
  void G;
  stat('led');
  return { s: { id: 'led', kde: ['cesta'], ic: 'led', t: 'Led zazpíval. Pak se pod koly prohnul.', o }, k: {} };
}
