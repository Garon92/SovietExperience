// POZOR, PROZRAZUJE: co se děje u pultu, když za ním stojí hráč, a lidé, kteří ke krámu doopravdy chodí.
import { strana } from '../core/strana';
import type { Hra } from './base';
import { Unit, SPD } from './units';
import { S, add, clamp, dayN, hour, it, mk, mod, storm, val, zKrabic, type St, kapsa } from '../core/state';
import { hash, R } from '../core/rng';
import { ITEMS } from '../data/items';
import { MESTO } from '../data/cities';
import { ZB } from '../data/zbozi';
import { LIDE_K, RECI, VYSL_K, type DruhK } from '../data/kram';
import { audio } from '../audio/audio';
import { cvic } from './vyvoj';
import { veta } from './lide';
import { objednany, type Npc } from './people';
import { podobaParty, podobaVenku } from './podoba';
import { cz, naCenu, oKomSeMluvi, svaz, ix, zapisCeny } from './obchod';
import { zuri } from './vanice';
import { kJidlu } from './pouziti';
import * as K from './kram';
import { povest } from './rezie';
import { jeSnih } from './hrnec';
import type { Kram, Prani } from './kram';

// ——— kdo stojí před pultem ———
export interface Vysledek {
  t: string;
  /** +1 dobře, −1 špatně */ q: number;
  rub?: number;
  dostal?: St;
  dal?: St;
  /** co si vzal navíc k tomu prvnímu */ dal2?: St;
  /** zákazník ještě neodchází a mluví dál */ host?: Host;
}
export interface Volba {
  cs: string;
  ic: string;
  /** cena nebo šance vpravo */ v?: string;
  t?: string;
  /** kolik ₽ na to hráč musí mít */ kc?: number;
  /** co při tom opustí regál */ da?: [St, number][];
  /** jiná překážka, '' = žádná */ ne?: () => string;
  g?: 1;
  f: () => Vysledek;
}
/** Proč to teď nejde; '' = jde. Ptá se znovu při každém pohledu i při kliknutí: než na člověka přijde řada, regál i kapsa vypadají jinak. */
export const neV = (k: Kram, v: Volba): string =>
  v.ne?.() || (v.kc && S.rub < v.kc ? 'Na to nemáš peníze' : v.da?.some(([s, n]) => !K.naRegalu(k, s, n)) ? 'Už to na regálu není' : '');
export interface Host {
  id: string;
  n: Npc;
  d: DruhK;
  typ: string;
  rec: string;
  /** o jakou věc jde */ s?: St;
  ks?: number;
  /** co za to dává */ za?: St;
  /** bez čeho na regálu nemá ten člověk proč přijít */ reg?: [St, number];
  volby: Volba[];
}
/** Muzika u krámu ještě hraje. */
const hraje = (k: Kram) => (k.hud || 0) >= S.t,
  /** kolika lidem se dá na dluh */ DLUHU = 4,
  /** stálý zákazník už dnes něco dostal */ darDnes = (k: Kram) => (k.st?.den || 0) >= dayN();
/** Kdo má razítko nebo vzorek, má od kontroly na čas klid. Platí to i na toho, kdo už stojí ve frontě. */
const kontrolaSmi = (k: Kram) => dayN() >= (k.raz || 0),
  klid = (k: Kram, dni: number) => void (k.raz = Math.max(k.raz || 0, dayN() + dni));
/** Přišel na něj čas: má pořád pro co jít? Nabídky na věci, které mezitím došly, zmizí. */
export function plati(k: Kram, h: Host): boolean {
  if (h.reg && !K.naRegalu(k, ...h.reg)) return false;
  if (h.typ === 'kontrola' && !kontrolaSmi(k)) return false;
  // muzika už hraje, nebo s posledním prodaným kusem mezitím přišel někdo jiný
  if (h.typ === 'hudba' && hraje(k)) return false;
  if (h.typ === 'stiznost' && !K.kReklamaci(k)[h.s!.i]) return false;
  h.volby = h.volby.filter(v => !v.da?.some(([s, n]) => !K.naRegalu(k, s, n)));
  return h.volby.length > 0;
}
const jm = (s: St) => it(s).cs.toLowerCase(),
  rub = (v: number) => cz(v) + ' ₽',
  vyb = (L: string[]) => L[Math.floor(R() * L.length)],
  rekni = (k: string, n: Npc, o: Record<string, string> = {}) => {
    let t = vyb(RECI[k]);
    for (const x in o) t = t.replaceAll('{' + x + '}', o[x]);
    t = veta(t, !!n.f);
    return t[0].toUpperCase() + t.slice(1);
  },
  konec = (k: string, n: Npc) => veta(vyb(VYSL_K[k]), !!n.f);
let cislo = 0;
export function clovek(d: DruhK): Npc {
  const L = LIDE_K[d],
    sk = !L.vek ? undefined : L.vek[0] > 58 ? 3 : L.vek[1] < 27 ? 0 : R.int(1, 2);
  return objednany('zak' + dayN() + ':' + cislo++, hash('zak' + S.t + cislo), '', { vek: sk });
}
type Ctx = { G: Hra; k: Kram; p: Prani; n: Npc; id: string };
const host = (c: Ctx, typ: string, rec: string, volby: Volba[], o: Partial<Host> = {}): Host => ({
  id: c.id,
  n: c.n,
  d: c.p.d,
  typ,
  rec,
  volby,
  reg: o.s && o.ks ? [o.s, o.ks] : undefined,
  ...o
});
/** Kolik stojí tolik, kolik se toho nabízí najednou: náboje po krabičkách, všechno ostatní po kusu. */
const cenaDavky = (i: string) => ITEMS[i].val * zKrabic(i, 1);
/** Cizí věc z nabídky: něco rozumného, co má pro hráče cenu. Nic takového není = null, ať přijde někdo jiný. */
const cizi = (od: number, dop: number, cat?: string, cena: (i: string) => number = cenaDavky): St | null => {
  const K0 = Object.entries(ITEMS).filter(
      ([i, d]) =>
        d.val > 0 &&
        (cat ? d.cat === cat : d.cat !== 'material' || R.ch(0.25)) &&
        !d.jen &&
        !['uran', 'druzice', 'dil_rak', 'talony', 'esus', 'dopis', 'propustka', 'mapa'].includes(i) &&
        !i.startsWith('v_') &&
        !i.startsWith('m_') &&
        !i.includes('mina')
    ),
    L = K0.filter(([i]) => cena(i) >= od && cena(i) <= dop),
    // chce určitý druh a nic z něj není tak levné: nejlevnější, co se dá sehnat
    nej = cat && !L.length ? K0.filter(([i]) => cena(i) >= od).sort((a, b) => cena(a[0]) - cena(b[0]))[0] : undefined,
    v = L.length ? R.pick(L) : nej;
  return v ? mk(v[0], 1, 20) : null;
};
const sance = (p: number) => Math.round(p * 100) + ' %';
const nabojeZpet = (c: Ctx, nab: number) => nab && c.G.ui.toast(`Náboje ze zásobníku máš ve skladu: ${nab}×`, 'ammo', 1);
/** Co se tu podle cedule vede. Zboží mimo obor na regálu stát může, ale zákazník kvůli němu do krámu nepřijde. */
const vedeme = (c: Ctx, smi: (s: St) => boolean) => c.k.Z.filter(s => K.doOboru(c.k, s.i) && smi(s));
const poTuctech = (c: Ctx) => vedeme(c, s => s.n > 5),
  // pro boháče a na výměnu: jen to, co za řeč stojí
  drahe = (c: Ctx, od: number) => vedeme(c, s => K.obvykla(c.k, s) > od),
  sladkosti = (c: Ctx) => vedeme(c, s => it(s).cat === 'jidlo' && K.proDite(s));
/** Prodá věc z regálu za danou cenu. */
const prodej = (c: Ctx, s: St, ks: number, cena: number, t = konec('diky', c.n), kTomu = false): Vysledek => {
  const nab = K.nabitoV(s);
  if (!K.prodano(c.k, s, ks, cena, kTomu)) return { t: 'Tak nic. Vždyť už to tu není.', q: 0 };
  cvic('obc', 24 + Math.min(40, cena / 6), 'pult' + (c.k.dn[1] % 9));
  c.G.xp(2 + Math.min(30, Math.round(cena / 14)));
  audio.sfx('trade');
  nabojeZpet(c, nab);
  return { t, q: 1, rub: cena, dal: { ...s, n: ks } };
};
const odejde = (c: Ctx, p = -0.4, t = konec('odesel', c.n)): Vysledek => {
  K.povest(c.k, p);
  c.k.dn[2]++;
  return { t, q: -1 };
};
const NIC = (c: Ctx, cs = 'Odmítnout', p = -0.2): Volba => ({ cs, ic: 'x', f: () => odejde(c, p) });

// ——— co se může stát ———
interface Pribeh {
  v: number;
  /** jde to teď? */ kdy?: (c: Ctx) => boolean;
  f: (c: Ctx) => Host | null;
}
const naRegalu = (c: Ctx) => c.k.Z.filter(s => s.n > 0);
/** Nejlevnější, čím se hladový z regálu opravdu nají. Drobek nestačí, když je tam i něco pořádného. */
const obed = (c: Ctx): St | undefined => {
  const L = naRegalu(c).filter(s => kJidlu(s)),
    M = L.filter(s => it(s).food! >= 12);
  return (M.length ? M : L).sort((a, b) => K.obvykla(c.k, a) - K.obvykla(c.k, b))[0];
};
const PRIBEHY: Record<string, Pribeh> = {
  // prostý nákup: buď platí, co je na cenovce, nebo smlouvá
  kup: {
    v: 46,
    kdy: c => naRegalu(c).length > 0,
    f: c => {
      const v = K.vyber(c.k, { ...c.p, och: c.p.och * 1.6, pen: c.p.pen * 1.6 }, R);
      if (typeof v === 'string') return PRIBEHY.nemas.f(c);
      const s = v.s,
        ob = K.obvykla(c.k, s) * v.n,
        cena = K.cenaK(c.k, s) * v.n,
        strop = ob * c.p.och;
      if (strop >= cena && R.ch(0.62)) {
        // chce to za tvou cenu; k tomu se dá něco přihodit
        const dalsi = c.k.Z.filter(q => q !== s && K.katK(c.k.obor, q.i) === K.katK(c.k.obor, s.i) && K.cenaK(c.k, q) < c.p.pen * 0.8),
          q = dalsi.length ? R.pick(dalsi) : null,
          p = K.sanceK(c.k, 0.42);
        return host(
          c,
          'kup',
          rekni('kup', c.n, { co: jm(s) }),
          [
            { cs: 'Prodat', ic: 'coin', v: rub(cena), g: 1, da: [[s, v.n]], f: () => prodej(c, s, v.n, cena) },
            ...(q
              ? [
                  {
                    cs: `Nabídnout i ${jm(q)}`,
                    ic: 'plus',
                    v: sance(p),
                    da: [
                      [s, v.n],
                      [q, 1]
                    ] as [St, number][],
                    t: `Když to vyjde, prodáš obojí za ${rub(cena + K.cenaK(c.k, q))}. Když ne, koupí aspoň to první.`,
                    f: (): Vysledek => {
                      const c1 = K.cenaK(c.k, q);
                      if (!R.ch(p)) return prodej(c, s, v.n, cena, 'To už ne. Jen tohle.');
                      const a = prodej(c, s, v.n, cena);
                      const b = prodej(c, q, 1, c1, '', true);
                      return { ...a, t: 'No dobře, tak obojí.', rub: cena + c1, dal2: b.dal };
                    }
                  }
                ]
              : []),
            {
              cs: 'Dát slevu',
              ic: 'heart',
              da: [[s, v.n]],
              v: rub(naCenu(cena * 0.85)),
              t:
                K.slevaPov(c.k, s, v.n, naCenu(cena * 0.85)) > 0
                  ? 'Pověst krámu stoupne a příště přijdou i se sousedkou.'
                  : 'I tak je to draho. Pověst krámu klesne, jen o něco míň.',
              f: () => (K.povest(c.k, K.SLEVA), prodej(c, s, v.n, naCenu(cena * 0.85)))
            }
          ],
          { s, ks: v.n }
        );
      }
      const da = naCenu(Math.max(ob * 0.45, Math.min(strop, cena * R.f(0.62, 0.86)))),
        pul = naCenu((da + cena) / 2),
        x = cena / Math.max(0.1, strop),
        p = K.sanceK(c.k, clamp(1.02 - x * 0.52, 0.08, 0.7)),
        p2 = K.sanceK(c.k, clamp(1.18 - x * 0.42, 0.25, 0.85));
      return host(
        c,
        'smlouva',
        rekni('smlouva', c.n, { co: jm(s), da: rub(da) }),
        [
          { cs: 'Dobře, ber', ic: 'coin', v: rub(da), g: 1, da: [[s, v.n]], f: () => prodej(c, s, v.n, da) },
          {
            cs: 'Půl na půl',
            ic: 'scales',
            da: [[s, v.n]],
            v: `${rub(pul)} · ${sance(p2)}`,
            f: () => (R.ch(p2) ? prodej(c, s, v.n, pul, konec('pul', c.n)) : odejde(c))
          },
          {
            cs: 'Trvat na ceně',
            ic: 'fist',
            da: [[s, v.n]],
            v: `${rub(cena)} · ${sance(p)}`,
            f: () => (R.ch(p) ? prodej(c, s, v.n, cena, konec('neda', c.n)) : odejde(c, -0.7))
          }
        ],
        { s, ks: v.n }
      );
    }
  },
  nemas: {
    v: 5,
    f: c => {
      // za tím, co tu není: buď objednávka, nebo aspoň něco podobného
      const s = cizi(8, 40 + S.lvl * 14, c.p.cat);
      if (!s || c.k.Z.some(q => q.i === s.i)) return null;
      const n = zKrabic(s.i, it(s).slot || cenaDavky(s.i) > 25 ? 1 : R.int(2, 6)),
        da = naCenu(K.obvykla(c.k, s) * n * R.f(1.5, 2.1)),
        dni = R.int(2, 5);
      return host(
        c,
        'sehnal',
        rekni('sehnal', c.n, { co: (n > 1 ? n + '× ' : '') + jm(s), da: rub(da), do: dni === 1 ? 'zítřka' : dni + ' dnů' }),
        [
          {
            cs: 'Slíbit',
            ic: 'papir',
            v: `${rub(da)} · do ${dni} dnů`,
            g: 1,
            ne: () => (c.k.ob.length > 3 ? 'Víc objednávek už nestihneš' : ''),
            t: `Zapíše se do objednávek krámu. Věc může přijít ze skladu, z batohu i z regálu. Když to do ${dni} dnů nestihneš, pověst krámu klesne o ${K.NESPLNENO}.`,
            f: () => {
              c.k.ob.push({ i: s.i, n, c: da, do: dayN() + dni, kdo: c.n.name, por: c.n.por });
              return { t: 'Přijdu se zeptat.', q: 1 };
            }
          },
          NIC(c, 'To nemám', -0.1)
        ],
        // bere jakýkoliv kus toho druhu, obrázek tedy nesmí slibovat vzácný
        { s: it(s).slot ? { i: s.i, n } : { ...s, n } }
      );
    }
  },
  dite: {
    v: 7,
    kdy: c => sladkosti(c).length > 0,
    f: c => {
      c.n = clovek((c.p.d = 'dite'));
      const L = sladkosti(c),
        s = L.find(s => s.i === 'cokolada') || R.pick(L),
        cena = K.cenaK(c.k, s),
        da = naCenu(Math.max(0.3, cena * R.f(0.1, 0.35))),
        hr = mk(R.pick(['mic', 'odznak', 'kniha', 'kazeta', 'zapalky', 'soucastky', 'guma']), 1);
      return host(
        c,
        'dite',
        rekni('dite', c.n, { co: jm(s), da: rub(da) }),
        [
          { cs: 'Dát jí to', ic: 'gift', g: 1, da: [[s, 1]], f: () => (K.povest(c.k, 2.2), prodej(c, s, 1, 0, 'Děkuju! Povím to všem!')) },
          {
            cs: 'Vyměnit',
            ic: 'swap',
            v: jm(hr),
            da: [[s, 1]],
            f: () => (add(S.store, hr), { ...prodej(c, s, 1, 0, 'Tak jo. Ale je to moje nejlepší.'), dostal: hr })
          },
          { cs: 'Za plnou cenu', ic: 'coin', v: rub(cena), f: () => odejde(c, -1.2, 'Tak nic…') }
        ].map(v => (v.cs === 'Dát jí to' && !c.n.f ? { ...v, cs: 'Dát mu to' } : v)) as Volba[],
        { s, ks: 1 }
      );
    }
  },
  dluh: {
    v: 6,
    kdy: c => naRegalu(c).length > 0 && c.k.dl.length < DLUHU,
    f: c => {
      const v = K.vyber(c.k, { ...c.p, pen: c.p.pen * 1.5, och: 9 }, R);
      if (typeof v === 'string') return null;
      const cena = K.cenaK(c.k, v.s) * v.n,
        p = clamp(0.55 + c.k.pov / 260 + mod('trade') / 100, 0.4, 0.95);
      return host(
        c,
        'dluh',
        rekni('dluh', c.n),
        [
          {
            cs: 'Zapsat na dluh',
            ic: 'zapisnik',
            g: 1,
            v: rub(naCenu(cena * 1.15)),
            da: [[v.s, v.n]],
            t: 'Zaplatí za pár dní i s malým úrokem. Většina lidí slovo drží.',
            ne: () => (c.k.dl.length < DLUHU ? '' : `Na dluh už berou ${DLUHU} lidé. Počkej, až zaplatí`),
            f: () => {
              K.prodano(c.k, v.s, v.n, 0);
              K.povest(c.k, 0.8);
              c.k.dl.push({ c: naCenu(cena * 1.15), den: dayN() + R.int(2, 5), kdo: c.n.name, ok: R.ch(p) });
              return { t: 'Nezapomenu ti to.', q: 1, dal: { ...v.s, n: v.n } };
            }
          },
          {
            cs: 'Jen za hotové',
            ic: 'coin',
            da: [[v.s, v.n]],
            f: () => (R.ch(0.3) ? prodej(c, v.s, v.n, cena, 'Dobře. V podšívce ještě něco bylo. Tady.') : odejde(c, -0.6))
          }
        ],
        { s: v.s, ks: v.n }
      );
    }
  },
  nabizi: {
    v: 9,
    f: c => {
      const s = cizi(14, 60 + S.lvl * 22);
      if (!s) return null;
      const ob = val(s),
        chce = naCenu(ob * R.f(0.35, 0.62)),
        min = naCenu(chce * R.f(0.6, 0.85)),
        p = K.sanceK(c.k, 0.5),
        kup = (cena: number, t = 'Dobře. Ať ti slouží.'): Vysledek => {
          kapsa(-cena);
          add(S.store, s);
          audio.sfx('trade');
          cvic('obc', 30, 'vykup');
          return { t, q: 1, rub: -cena, dostal: s };
        };
      return host(
        c,
        'nabizi',
        rekni('nabizi', c.n, { co: jm(s), da: rub(chce) }),
        [
          { cs: 'Koupit', ic: 'coin', v: rub(chce), g: 1, kc: chce, f: () => kup(chce) },
          {
            cs: 'Usmlouvat',
            ic: 'scales',
            v: `${rub(min)} · ${sance(p)}`,
            kc: min,
            f: () => (R.ch(p) ? kup(min, 'Zlodějino. Ale ber.') : { t: 'To radši zahodím.', q: -1 })
          },
          { cs: 'Nechci', ic: 'x', f: () => ({ t: konec('odesel', c.n), q: 0 }) }
        ],
        { za: s }
      );
    }
  },
  vymena: {
    v: 7,
    kdy: c => naRegalu(c).length > 1,
    f: c => {
      const L = drahe(c, 5);
      if (!L.length) return null;
      const s = R.pick(L),
        o = K.obvykla(c.k, s),
        // obě věci se cení tady a teď, stejně jako na regálu
        za = cizi(o * 0.7, o * 1.7 + 4, undefined, i => K.obvykla(c.k, { i, n: 1 }) * zKrabic(i, 1));
      if (!za) return null;
      return host(
        c,
        'vymena',
        rekni('vymena', c.n, { co: jm(s), za: jm(za) }),
        [
          {
            cs: 'Vyměnit',
            ic: 'swap',
            g: 1,
            v: `${rub(naCenu(o))} za ${rub(naCenu(K.obvykla(c.k, za) * za.n))}`,
            da: [[s, 1]],
            t: 'Obvyklé ceny obou věcí tady ve městě.',
            f: () => {
              K.prodano(c.k, s, 1, 0);
              K.povest(c.k, 0.6);
              add(S.store, za);
              audio.sfx('trade');
              return { t: 'Oba spokojení. To se dneska nevidí.', q: 1, dostal: za, dal: { ...s, n: 1 } };
            }
          },
          NIC(c, 'Jen za peníze', -0.15)
        ],
        { s, ks: 1, za }
      );
    }
  },
  bohac: {
    v: 4,
    kdy: c => c.k.pov > 45 && drahe(c, 24).length > 0,
    f: c => {
      c.n = clovek((c.p.d = R.ch(0.5) ? 'sberatel' : 'cestovatel'));
      const s = drahe(c, 24).reduce((a, b) => (K.obvykla(c.k, b) > K.obvykla(c.k, a) ? b : a)),
        da = naCenu(Math.max(K.cenaK(c.k, s) * R.f(1, 1.25), K.obvykla(c.k, s) * R.f(1.35, 1.9))),
        vic = naCenu(da * 1.3),
        p = K.sanceK(c.k, 0.38);
      return host(
        c,
        'bohac',
        rekni('bohac', c.n, { co: jm(s), da: rub(da) }),
        [
          { cs: 'Prodat', ic: 'coin', v: rub(da), g: 1, da: [[s, 1]], f: () => prodej(c, s, 1, da) },
          {
            cs: 'Přisadit si',
            ic: 'dice',
            da: [[s, 1]],
            v: `${rub(vic)} · ${sance(p)}`,
            t: 'Pozná-li, že taháš peníze, odejde s prázdnou.',
            f: () => (R.ch(p) ? prodej(c, s, 1, vic, 'Umíš to. Budiž.') : odejde(c, -1))
          },
          NIC(c, 'Není na prodej', 0)
        ],
        { s, ks: 1 }
      );
    }
  },
  velke: {
    v: 4,
    kdy: c => poTuctech(c).length > 0,
    f: c => {
      const s = R.pick(poTuctech(c)),
        n = Math.min(s.n, 40),
        da = naCenu(K.cenaK(c.k, s) * n * R.f(0.74, 0.88)),
        cela = naCenu(K.cenaK(c.k, s) * n),
        p = K.sanceK(c.k, 0.34);
      return host(
        c,
        'velke',
        rekni(kJidlu(s, true) ? 'velkeJ' : it(s).cat === 'material' ? 'velkeM' : 'velke', c.n, { co: `${n}× ${jm(s)}`, da: rub(da) }),
        [
          {
            cs: n === s.n ? 'Prodat všechno' : `Prodat ${n} ks`,
            ic: 'crate',
            v: rub(da),
            g: 1,
            da: [[s, n]],
            f: () => prodej(c, s, n, da, 'Barák ti děkuje.')
          },
          {
            cs: 'Bez slevy',
            ic: 'fist',
            da: [[s, n]],
            v: `${rub(cela)} · ${sance(p)}`,
            f: () => (R.ch(p) ? prodej(c, s, n, cela, konec('neda', c.n)) : odejde(c, -1))
          },
          NIC(c, 'Nechat i pro ostatní', 0.3)
        ],
        { s, ks: n }
      );
    }
  },
  stiznost: {
    v: 4,
    kdy: c => Object.keys(K.kReklamaci(c.k)).length > 0,
    f: c => {
      const i = R.pick(Object.keys(K.kReklamaci(c.k))),
        hotovo = () => K.reklamovano(c.k, i),
        s = { i, n: 1 } as St,
        cena = naCenu(K.vratka(c.k, i)),
        p = K.sanceK(c.k, 0.4),
        opr = clamp(0.35 + S.dov.mec / 130, 0.2, 0.95);
      return host(
        c,
        'stiznost',
        rekni('stiznost', c.n),
        [
          {
            cs: 'Vrátit peníze',
            ic: 'coin',
            t: 'Tolik za to tehdy zaplatil zákazník.',
            v: '−' + rub(cena),
            g: 1,
            kc: cena,
            f: () => (hotovo(), kapsa(-cena), K.povest(c.k, 2.4), { t: 'Čestný krám. To se rozkřikne.', q: 1, rub: -cena })
          },
          {
            cs: 'Spravit na místě',
            ic: 'wrench',
            v: sance(opr),
            t: 'Rozhoduje, jak rozumíš řemeslu.',
            f: () => (
              hotovo(),
              R.ch(opr)
                ? (K.povest(c.k, 2), cvic('mec', 40, 'pult'), { t: 'Funguje! Líp než předtím.', q: 1 })
                : odejde(c, -1.4, 'Teď je to úplně po smrti.')
            )
          },
          {
            cs: 'Zboží se nevrací',
            ic: 'fist',
            v: sance(p),
            f: () => (
              hotovo(),
              R.ch(p)
                ? { t: 'No jo. Nic jsem neřekl.'.replace('neřekl', c.n.f ? 'neřekla' : 'neřekl'), q: 0 }
                : odejde(c, -2.6, 'Tohle si každý poslechne!')
            )
          }
        ],
        { s }
      );
    }
  },
  kontrola: {
    v: 3,
    // razítko od dítěte neplatí: to má svoje, z brambory
    kdy: c => c.p.d !== 'dite' && naRegalu(c).length > 2 && dayN() > 4 && kontrolaSmi(c.k),
    f: c => {
      const s = c.k.Z.reduce((a, b) => (K.obvykla(c.k, b) > K.obvykla(c.k, a) ? b : a)),
        pokuta = naCenu(10 + S.lvl * 4 + c.k.l * 12),
        p = K.sanceK(c.k, 0.45);
      return host(
        c,
        'kontrola',
        rekni('kontrola', c.n),
        [
          {
            cs: 'Dát vzorek',
            ic: 'gift',
            v: '1× ' + jm(s),
            t: (s.n > 1 ? `Na regálu jich zbude ${s.n - 1}.` : 'Byl na regálu poslední.') + (K.nabitoV(s) ? ' Náboje ze zásobníku ti zůstanou.' : ''),
            da: [[s, 1]],
            f: () => (
              nabojeZpet(c, K.nabitoV(s) * +K.vydej(c.k, s, 1)),
              klid(c.k, 10),
              { t: 'Zboží je v naprostém pořádku. Deset dní máš klid.', q: 0, dal: { ...s, n: 1 } }
            )
          },
          {
            cs: 'Zaplatit',
            ic: 'coin',
            v: rub(pokuta),
            kc: pokuta,
            f: () => (kapsa(-pokuta), klid(c.k, 30), { t: 'Razítko. Měsíc máš klid.', q: 0, rub: -pokuta })
          },
          {
            cs: 'Chtít vidět průkaz',
            ic: 'badge',
            v: sance(p),
            g: 1,
            f: () => {
              if (R.ch(p))
                return (
                  K.povest(c.k, 1.6),
                  klid(c.k, 10),
                  c.G.xp(24),
                  { t: '…Nechal jsem ho doma.'.replace('Nechal', c.n.f ? 'Nechala' : 'Nechal'), q: 1 }
                );
              const x = Math.max(0, Math.min(S.rub, pokuta * 1.6));
              kapsa(-x);
              klid(c.k, 30);
              return { t: 'Tady je. A tady je pokuta.', q: -1, rub: -x };
            }
          }
        ],
        { s, ks: 1, reg: [s, 1] }
      );
    }
  },
  // děti si na inspekci jenom hrají
  razitko: {
    v: 9,
    kdy: c => c.p.d === 'dite',
    f: c => {
      const s = obed(c);
      return host(c, 'razitko', rekni('razitko', c.n), [
        ...(s
          ? [
              {
                cs: 'Dát svačinu',
                ic: 'food',
                v: '1× ' + jm(s),
                da: [[s, 1]] as [St, number][],
                g: 1 as const,
                f: () => (K.prodano(c.k, s, 1, 0), K.povest(c.k, 1.8), { t: 'Orazítkováno. I pult, i ty.', q: 1, dal: { ...s, n: 1 } })
              }
            ]
          : []),
        { cs: 'Zasalutovat', ic: 'badge', f: () => (K.povest(c.k, 0.6), { t: 'V pořádku. Zítra přijdu zas.', q: 1 }) }
      ]);
    }
  },
  hudba: {
    v: 4,
    kdy: c => !hraje(c.k) && !!obed(c),
    f: c => {
      const s = obed(c)!;
      return host(
        c,
        'hudba',
        rekni('hudba', c.n),
        [
          {
            cs: 'Ať hraje',
            ic: 'music',
            v: jm(s),
            g: 1,
            da: [[s, 1]],
            t: 'Do zítřka přijde o čtvrtinu lidí víc.',
            f: () => {
              K.prodano(c.k, s, 1, 0);
              c.k.hud = S.t + 1440;
              audio.sfx('harmonika', { vol: 0.5 });
              return { t: 'Tohle je pro všechny, co už tu nejsou.', q: 1, dal: { ...s, n: 1 } };
            }
          },
          NIC(c, 'Dneska ne', -0.1)
        ],
        { s, ks: 1 }
      );
    }
  },
  drb: {
    v: 6,
    f: c => {
      const m = R.pick(oKomSeMluvi(3, S.city, true)),
        L = Object.keys(ZB).map(z => ({ z, x: svaz().nas(m, z) })),
        h = L.reduce((a, b) => (b.x > a.x ? b : a)),
        l = L.reduce((a, b) => (b.x < a.x ? b : a)),
        draze = R.ch(0.6),
        q = draze ? h : l,
        km = m === S.city ? '' : ` ${MESTO[m]?.cs || ''}`,
        piti = () => c.k.Z.find(s => s.i === 'caj') || c.k.Z.find(s => s.i === 'vodka');
      void ix;
      return host(
        c,
        'drb',
        rekni('drb', c.n, {
          drb: `${km.trim()}: ${ITEMS[ZB[q.z].i].cs.toLowerCase()} ${draze ? 'stojí' : 'prodávají za'} ${Math.round(q.x * 100)} % běžné ceny.`
        }),
        [
          { cs: 'Zapsat si to', ic: 'zapisnik', g: 1, t: 'Ceny toho města teď znáš.', f: () => (zapisCeny(m), { t: 'Ale ode mě to nemáš.', q: 1 }) },
          ...(piti()
            ? [
                {
                  cs: 'Nalít na zahřátí',
                  ic: 'tea',
                  ne: () => (piti() ? '' : 'Čaj ani vodka už na regálu nejsou'),
                  f: (): Vysledek => {
                    K.prodano(c.k, piti()!, 1, 0);
                    K.povest(c.k, 1.8);
                    const dalsi = oKomSeMluvi(3, S.city, true)
                      .filter(x => x !== m)
                      .slice(0, 2);
                    for (const x of [m, ...dalsi]) zapisCeny(x);
                    return { t: `Tak to ti povím ještě o městech ${dalsi.map(x => MESTO[x]?.cs).join(' a ')}.`, q: 1 };
                  }
                }
              ]
            : [])
        ]
      );
    }
  },
  zlodej: {
    v: 5,
    kdy: c => naRegalu(c).length > 0,
    f: c => {
      const s = R.pick(naRegalu(c)),
        p = clamp(0.3 + S.a.mrs * 0.06 + S.dov.tic / 260, 0.2, 0.92),
        ob = obed(c),
        slovo = K.sanceK(c.k, 0.46);
      const volby: Volba[] = [
        {
          cs: 'Chytit za ruku',
          ic: 'hand',
          v: sance(p),
          g: 1,
          t: 'Rozhoduje mrštnost.',
          f: () =>
            R.ch(p)
              ? (K.povest(c.k, 1), c.G.xp(14), { t: 'Au! Nic jsem nevzal. …Tady to je.'.replace('nevzal', c.n.f ? 'nevzala' : 'nevzal'), q: 1 })
              : (K.uber(c.k, s, 1), c.k.dn[3]++, { t: 'Pryč. Zbyly jen stopy ve sněhu.', q: -1, dal: { ...s, n: 1 } })
        },
        {
          // za práci se dává najíst: když není co, dá se jen poprosit
          cs: ob ? 'Nabídnout práci' : 'Vrať to a jdi',
          ic: ob ? 'people' : 'talk',
          v: sance(slovo),
          t: ob
            ? `Zamete a dostane 1× ${jm(ob)}. Čistý chodník přivede do večera o ${Math.round((K.UKLIZENO - 1) * 100)} % lidí víc.`
            : 'Možná to vrátí. Možná uteče.',
          f: () =>
            R.ch(slovo)
              ? ob
                ? (K.prodano(c.k, ob, 1, 0),
                  K.povest(c.k, 2.6),
                  (c.k.uk = Math.max(c.k.uk || 0, S.t + 420)),
                  { t: 'Vážně? …Dobře. Kde je koště?', q: 1, dal: { ...ob, n: 1 } })
                : (K.povest(c.k, 1.4), { t: '…Tady. Nikomu to neříkej.', q: 1 })
              : (K.uber(c.k, s, 1), c.k.dn[3]++, { t: ob ? 'Práci? …Tak to radši běžím.' : 'To zrovna. A je pryč.', q: -1, dal: { ...s, n: 1 } })
        },
        {
          cs: 'Dělat, že nic',
          ic: 'eye',
          f: () => (
            K.uber(c.k, s, 1),
            K.povest(c.k, 0.4),
            { t: 'Asi to potřeboval víc než ty.'.replace('potřeboval', c.n.f ? 'potřebovala' : 'potřeboval'), q: 0, dal: { ...s, n: 1 } }
          )
        }
      ];
      return host(c, 'zlodej', rekni('zlodej', c.n), volby, { reg: [s, 1] });
    }
  },
  chudak: {
    v: 4,
    kdy: c => !!obed(c),
    f: c => {
      const s = obed(c)!;
      return host(
        c,
        'chudak',
        rekni('chudak', c.n),
        [
          {
            cs: 'Dát najíst',
            ic: 'food',
            v: jm(s),
            da: [[s, 1]],
            g: 1,
            f: () => (
              K.prodano(c.k, s, 1, 0),
              K.povest(c.k, 2.4),
              povest('m', 1),
              { t: 'Bůh ti to oplať. Jestli tu ještě je.', q: 1, dal: { ...s, n: 1 } }
            )
          },
          {
            cs: jeSnih() ? 'Za odklizení sněhu' : 'Za zametení chodníku',
            ic: 'lopata',
            v: jm(s),
            da: [[s, 1]],
            t: `Čistý chodník přivede do večera o ${Math.round((K.UKLIZENO - 1) * 100)} % lidí víc.`,
            f: () => (
              K.prodano(c.k, s, 1, 0),
              K.povest(c.k, 1.4),
              (c.k.uk = Math.max(c.k.uk || 0, S.t + 420)),
              { t: 'Rád. Aspoň se zahřeju.'.replace('Rád', c.n.f ? 'Ráda' : 'Rád'), q: 1, dal: { ...s, n: 1 } }
            )
          },
          NIC(c, 'Poslat pryč', -1.2)
        ],
        { s, ks: 1 }
      );
    }
  },
  staly: {
    v: 5,
    kdy: c => c.k.pov > 58 && c.k.Z.length > 0 && !darDnes(c.k),
    f: c => {
      const v = K.vyber(c.k, { ...c.p, och: 9, pen: c.p.pen * 2 }, R);
      if (typeof v === 'string') return null;
      const cena = K.cenaK(c.k, v.s) * v.n,
        dar = mk(R.pick(['med', 'kompot', 'houby', 'rukavice', 'sala', 'svicka', 'kniha', 'deska', 'salo', 'bylinky']), 1, 30);
      return host(
        c,
        'staly',
        rekni('staly', c.n, { co: jm(v.s) }),
        [
          { cs: 'Prodat', ic: 'coin', v: rub(cena), da: [[v.s, v.n]], f: () => prodej(c, v.s, v.n, cena) },
          {
            cs: 'Dneska zadarmo',
            ic: 'heart',
            g: 1,
            da: [[v.s, v.n]],
            t: 'Stálý zákazník se umí odvděčit.',
            ne: () => (darDnes(c.k) ? 'Dárek stačí jednou za den' : ''),
            f: () => {
              (c.k.st ||= {}).den = dayN();
              add(S.store, dar);
              return { ...prodej(c, v.s, v.n, 0, 'Tak si vezmi aspoň tohle. Je to domácí.'), dostal: dar };
            }
          }
        ],
        { s: v.s, ks: v.n }
      );
    }
  }
};
let posl = '';
/** Další člověk ve frontě a co chce. Dvakrát po sobě totéž se nestane, prostý nákup je výjimka. */
export function dalsi(G: Hra): Host {
  const k = K.kram()!;
  for (let i = 0; i < 40; i++) {
    const p = K.prani(k, R),
      c: Ctx = { G, k, p, n: clovek(p.d), id: 'h' + cislo },
      W = Object.fromEntries(Object.entries(PRIBEHY).map(([t, q]) => [t, t === posl && t !== 'kup' ? 0 : q.kdy && !q.kdy(c) ? 0 : q.v])),
      t = R.w(W),
      h = PRIBEHY[t].f(c);
    if (!h) continue;
    posl = t;
    return h;
  }
  const p = K.prani(k, R),
    c: Ctx = { G, k, p, n: clovek(p.d), id: 'h' + cislo };
  return PRIBEHY.nabizi.f(c)!;
}
export { PRIBEHY };

// ——— postavy u krámu ———
interface Fig {
  u: Unit;
  co: 'jde' | 'stoji' | 'pryc' | 'fronta' | 'prodavac';
  t: number;
  v?: K.Navsteva;
  /** prodavač: co má právě na sobě */ obl?: string;
}
let FIG: Fig[] = [],
  KDO = '',
  /** kde krám stál naposled */ KDE = '',
  zprava = 0;
export let zaPultem = false;
export function rozpustKram() {
  for (const f of FIG) f.u.dispose();
  FIG = [];
  KDO = '';
}
export const postava = (G: Hra, id: string, n: Npc | { por: string }, p: [number, number], y = 0): Unit => {
  const u = new Unit(id, podobaVenku(n.por, hash(id + n.por), G.c.kraj), Math.floor(p[0]), Math.floor(p[1]), y, 'npc');
  u.spd = 1.5;
  G.e.scene.add(u.a.root);
  return u;
};
/** Postaví figuru přesně na místo, i mezi dlaždice, a otočí ji. */
export const naMisto = (u: Unit, p: [number, number], ry: number, y?: number) => {
  u.px = p[0];
  u.pz = p[1];
  if (y != null) u.y = y;
  u.ry = u.tr = ry;
  u.place();
};
const zdalky = (G: Hra, k: Kram): [number, number][] | null => {
  const [x, z] = K.predPult(k),
    L = G.city.lvl;
  for (let t = 0; t < 26; t++) {
    const a = R.f(0, Math.PI * 2),
      d = R.f(10, 17),
      q: [number, number] = [Math.round(x + Math.cos(a) * d), Math.round(z + Math.sin(a) * d)];
    if (!L.free(...q)) continue;
    const p = L.path(q, [Math.floor(x), Math.floor(z + 0.4)], { near: true, max: 9000 });
    if (p && p.length > 4 && p.length < 40) return [q, ...p];
  }
  return null;
};
/** Přišel zákazník a hráč je dost blízko, aby ho viděl. */
function prijde(G: Hra, k: Kram, v: K.Navsteva) {
  if (SPD.sim || FIG.filter(f => f.co !== 'prodavac').length > 3) return;
  const c = zdalky(G, k);
  if (!c) return;
  const n = clovek(v.p.d),
    u = postava(G, 'kr:' + cislo, n, [c[0][0], c[0][1]]);
  if (v.p.d === 'dite') u.a.setLook({ tall: 0.68, vek: 'dite' } as any);
  FIG.push({ u, co: 'jde', t: 0, v });
  u.goto(c.slice(1));
}
export function kramTick(G: Hra, dt: number) {
  // kdo si uložil hru za pultem, stojí po načtení zase venku: krám, který měl zavřený, je znovu na petlici
  if (S.kram?.ja && !zaPultem) (delete S.kram.ja, (S.kram.zav = 1));
  const k = K.uKramu(G.c);
  K.jsemU(!!k && !G.floor && !G.rd && !!G.me && Math.hypot(k.p[0] - G.me.px, k.p[1] - G.me.pz) < 14);
  if (!k || G.floor || G.rd || G.mode === 'boj' || !G.me) {
    if (FIG.length) rozpustKram();
    if (S.kram && !zaPultem) K.behKramu();
    return;
  }
  const d = Math.hypot(k.p[0] - G.me.px, k.p[1] - G.me.pz),
    blizko = d < 40;
  if (!zaPultem) {
    K.behKramu(blizko ? v => prijde(G, k, v) : undefined);
    if ((zprava -= dt) < 0 && !G.ui.cur) {
      zprava = 2.5;
      K.prekresliKram(G);
      if ((k.hud || 0) > S.t && blizko && K.otevreno(k) && R.ch(0.25))
        audio.sfx(R.ch(0.6) ? 'harmonika' : 'kytara', {
          vol: clamp(0.4 - d * 0.012, 0, 0.32),
          pan: clamp(strana(k.p[0] - G.me.px, k.p[1] - G.me.pz) / 18, -0.8, 0.8)
        });
    }
  } else k.t = Math.max(k.t, S.t);
  // prodavači stojí za pultem, dokud je otevřeno, a stěhují se s ním: jinam, jinak natočeni i do většího krámu
  const P = blizko && K.otevreno(k) && !zaPultem && K.stojiKram(G) ? K.prodavaci(k) : [],
    kde = K.stojiKram(G) ? k.p.join() + '/' + k.l : '',
    kl = P.map(q => q.id + q.por).join() + (P.length ? '|' + kde : '');
  if (kl !== KDO) {
    for (const f of FIG.filter(f => f.co === 'prodavac')) (f.u.dispose(), FIG.splice(FIG.indexOf(f), 1));
    KDO = kl;
    P.forEach((q, i) => {
      const u = postava(G, 'prod:' + q.id, q, K.zaPult(k, i));
      u.a.setLook(podobaParty(q));
      naMisto(u, K.zaPult(k, i), K.uhelKramu(k), K.vyskaPult(k));
      FIG.push({ u, co: 'prodavac', t: 0 });
    });
  }
  // kdo dostal za pultem jiné vybavení, má ho na sobě hned a na svém místě
  for (const f of FIG) {
    const q = f.co === 'prodavac' && P.find(q => 'prod:' + q.id === f.u.id);
    if (!q) continue;
    const l = podobaParty(q),
      s = JSON.stringify(l);
    if (s === f.obl) continue;
    if (f.obl) f.u.a.setLook(l);
    f.obl = s;
  }
  if (KDE !== kde) {
    // kdo šel nakoupit, jde za krámem; když se k němu nedostane, nechá to být
    if (KDE)
      for (const f of FIG.filter(f => f.co === 'jde' || f.co === 'stoji')) {
        const [x, z] = K.predPult(k),
          c = kde && G.city.lvl.path([f.u.x, f.u.z], [Math.floor(x), Math.floor(z + 0.4)], { near: true, max: 9000 });
        if (c) ((f.co = 'jde'), f.u.goto(c));
        else (f.u.dispose(), FIG.splice(FIG.indexOf(f), 1));
      }
    KDE = kde;
  }
  for (const f of [...FIG]) {
    const u = f.u;
    if (f.co === 'prodavac') {
      u.a.update(dt);
      continue;
    }
    u.vis = Math.hypot(u.px - G.me.px, u.pz - G.me.pz) < 46;
    if (f.co !== 'fronta' || u.path.length) u.tick(dt);
    else u.a.update(dt);
    if (u.path.length) continue;
    if (f.co === 'jde') {
      f.co = 'stoji';
      f.t = R.f(1.6, 3.2);
      u.tr = K.uhelKramu(k) + Math.PI;
    } else if (f.co === 'stoji' && (f.t -= dt) < 0) {
      const v = f.v!,
        h: [number, number, number] = [u.px, 2.1, u.pz];
      if (v.jak === 'kup') {
        G.ui.float(h, `+${cz(v.c)} ₽`, '#ffd27a');
        if (d < 22) audio.sfx('trade', { vol: clamp(0.4 - d * 0.015, 0.05, 0.3) });
      } else G.ui.float(h, v.jak === 'nemas' ? 'Nemají to' : v.jak === 'drahe' ? 'Moc drahé' : v.jak === 'kradl' ? '…' : 'Na to nemám', '#c9b48a');
      f.co = 'pryc';
      const c = zdalky(G, k);
      if (c) u.goto([...c].reverse().slice(0));
      else (u.dispose(), FIG.splice(FIG.indexOf(f), 1));
    } else if (f.co === 'pryc') {
      u.dispose();
      FIG.splice(FIG.indexOf(f), 1);
    }
  }
}
// ——— hráč za pultem ———
let ZPET: { x: number; z: number; ry: number } | null = null;
export function stoupniSi(G: Hra): boolean {
  const k = K.uKramu(G.c);
  if (!k || G.floor || zaPultem) return false;
  rozpustKram();
  zaPultem = true;
  K.obsluhuje(true);
  // za zavřeným pultem se neprodává: otevře se, dokud u něj hráč stojí
  if (k.zav) {
    delete k.zav;
    k.ja = 1;
    K.prekresliKram(G);
  }
  G.lock = true;
  G.me.path = [];
  ZPET = { x: G.me.x, z: G.me.z, ry: G.me.ry };
  naMisto(G.me, K.zaPult(k), K.uhelKramu(k), K.vyskaPult(k));
  G.me.play('idle');
  const p = K.predPult(k),
    maly = innerHeight < 520,
    // krám zády k hráči by zakryl právě ty, které obsluhuje: záběr se k pultu natočí
    [dx, dz] = [Math.sin(K.uhelKramu(k)), Math.cos(K.uhelKramu(k))],
    uhel = dx < -0.5 ? -Math.PI / 2 : dz < -0.5 ? Math.PI / 2 : 0,
    ppm = G.basePpm() * [1.55, 1.3, 0.98][k.l - 1] * (maly ? 0.72 : 1),
    // na nízkém displeji zabere půlku lišta: první zákazník stojí těsně nad ní a pult s krámem za ním
    dolu = Math.max(0, innerHeight / 2 - Math.max(95, innerHeight - 245)) / ppm / 0.545 / Math.SQRT2,
    [sx, sz, ox, oz] = maly ? [p[0], p[1], dolu, dolu] : [(p[0] + k.p[0]) / 2, (p[1] + k.p[1]) / 2, 0.5, 1.1];
  G.scena = {
    x: sx + ox * Math.cos(uhel) + oz * Math.sin(uhel),
    z: sz - ox * Math.sin(uhel) + oz * Math.cos(uhel),
    uhel,
    vidno: p,
    ppm,
    y: k.l === 3 ? 1.6 : 0.9
  };
  return true;
}
/** Přivede k pultu další postavu a zbytek fronty se posune. */
export function doFronty(G: Hra, h: Host, i: number) {
  const k = K.uKramu(G.c)!,
    R = misto(G),
    // přichází z konce řady; když už za posledním místem není kudy, objeví se rovnou na něm
    p = R[Math.min(i + 1, R.length - 1)],
    u = postava(G, 'kr:' + h.id, h.n, p);
  if (h.d === 'dite') u.a.setLook({ tall: 0.68, vek: 'dite' } as any);
  naMisto(u, p, K.uhelKramu(k) + Math.PI, 0);
  FIG.push({ u, co: 'fronta', t: 0 });
  posun(G);
}
const cil = new Map<Unit, [number, number]>();
/** Místa ve frontě tak, jak to před krámem právě vypadá: mohl tam přibýt stroj. Aspoň jedno je vždycky. */
function misto(G: Hra): [number, number][] {
  const k = K.uKramu(G.c)!,
    R = K.rada(G.city, k);
  return R.length ? R : [K.predPult(k)];
}
/** Kolik lidí se do fronty vejde. Ostatní přijdou, až někdo odejde. */
export const doRady = (G: Hra) => Math.min(3, misto(G).length);
export function posun(G: Hra) {
  const R = misto(G),
    dv = K.uhelKramu(K.uKramu(G.c)!) + Math.PI;
  FIG.filter(f => f.co === 'fronta').forEach((f, i) => {
    const p = R[Math.min(i, R.length - 1)],
      pred = R[i - 1];
    cil.set(f.u, p);
    // v zatočené řadě se kouká na záda toho před sebou, u pultu na prodavače
    f.u.ry = f.u.tr = pred && p !== pred ? Math.atan2(pred[0] - p[0], pred[1] - p[1]) : dv;
    f.u.place();
  });
}
/** Fronta se dosouvá plynule, protože stojí mimo dlaždice. */
export function frontaTick(dt: number) {
  for (const [u, c] of cil) {
    if (!FIG.some(f => f.u === u)) {
      cil.delete(u);
      continue;
    }
    const dx = c[0] - u.px,
      dz = c[1] - u.pz,
      d = Math.hypot(dx, dz);
    if (d < 0.03) {
      if (u.moving) ((u.moving = false), u.play('idle'));
      continue;
    }
    if (!u.moving) ((u.moving = true), u.play('walk'));
    const s = Math.min(d, 1.7 * dt);
    u.px += (dx / d) * s;
    u.pz += (dz / d) * s;
    u.place();
  }
}
export function odesel(G: Hra) {
  const k = K.uKramu(G.c)!,
    f = FIG.find(f => f.co === 'fronta');
  if (!f) return;
  cil.delete(f.u);
  f.u.moving = false;
  f.co = 'pryc';
  f.u.x = Math.floor(f.u.px);
  f.u.z = Math.floor(f.u.pz);
  const c = zdalky(G, k);
  if (c) f.u.goto([...c].reverse());
  posun(G);
}
export const prvni = (): Unit | undefined => FIG.find(f => f.co === 'fronta')?.u;
export function odejdi(G: Hra) {
  if (!zaPultem) return;
  zaPultem = false;
  K.obsluhuje(false);
  cil.clear();
  rozpustKram();
  G.scena = null;
  G.lock = false;
  const k = K.uKramu(G.c);
  if (k) k.t = S.t;
  if (k?.ja) (delete k.ja, (k.zav = 1));
  if (ZPET) {
    G.me.at(ZPET.x, ZPET.z, G.city.lvl.y || 0);
    G.me.ry = G.me.tr = ZPET.ry;
  }
  ZPET = null;
  K.prekresliKram(G);
  G.save();
}
export const jdeObsluhovat = (): string => {
  const k = K.kram();
  if (!k) return 'Nejdřív krám postav';
  if (!k.Z.length) return 'Regály jsou prázdné';
  if (zuri(S.cities[k.m]?.kraj)) return 'Ve vánici nikdo nepřijde';
  if (!K.prodejni(k)) return `Lidé chodí od ${K.OD} do ${K.DO}`;
  if (storm() > 0.75) return 'V téhle bouři se za pultem nevydrží. Krám prodává dál i bez tebe';
  return '';
};
/** Kolik minut uteče, než přijde další: podle toho, jak je krám navštěvovaný. */
export function doDalsiho(k: Kram) {
  // v prázdném krámě se nečeká déle než čtyřicet minut; co přitáhne lidi navíc, za co hráč zaplatil, to platí i tam
  const navic = ((k.hud || 0) > S.t ? 1.25 : 1) * ((k.uk || 0) > S.t ? K.UKLIZENO : 1),
    n = K.navstevnost(k, S.t, true).n / navic;
  return Math.max(5, clamp(((K.DO - K.OD) * 60) / Math.max(3, n * 1.7), 6, 40) / navic) * R.f(0.7, 1.3);
}
