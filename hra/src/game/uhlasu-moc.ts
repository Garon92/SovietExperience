// POZOR, PROZRAZUJE: co se dá dělat na místě u hlasu, který vede k moci. Volby se skládají podle města, kde hráč zrovna je.
import type { Hra } from './base';
import { S, add, mk } from '../core/state';
import { hash } from '../core/rng';
import type { Vol } from '../data/events';
import type { Maly } from '../data/hlasy-male';
import { SLABINY } from '../data/hlasy-moc';
import { PROBL } from '../data/problemy';
import { SPRAVCI } from '../data/spravci';
import { MESTO } from '../data/cities';
import { misto } from '../data/mista';
import { ITEMS } from '../data/items';
import { jmenoDomu } from '../world/domy';
import { silou } from '../ui/moc';
import { jmenoPana, pamet } from './pani';
import { cenaTrafa, dokonciOpravu, pustilSe, reseni, vyreseno } from './moc';
import { VYNOS } from './vynosy';
import { cilPatro, kdeSidli } from './obsazeni';
import { cvic } from './vyvoj';
import { uzHotovo } from './hlasy';
import type { Velky } from './hlasy';
import { potizHlasu, slib } from './hlas-moc';
import { maVchod } from './adresa';
type V = Velky & { maly?: Maly };
const KDE = ['Jsou dole, pod zemí.', 'Jsou v přízemí, vzadu.', 'Jsou úplně nahoře.'];
const kolikJich = (n: number) => (n === 1 ? 'jeden soupeř' : n < 5 ? `${n} soupeři` : `${n} soupeřů`);
/** Budova, ve které jsou zavření: něco dává a někdo v ní velí. */
export function domZavrenych(G: Hra, v: V): string | null {
  const L = G.city.blds.filter(
    b =>
      VYNOS[b.kind as keyof typeof VYNOS] &&
      SPRAVCI[b.kind] &&
      b.stanic == null &&
      maVchod(G, b.id + '/0') &&
      !G.c.houses[b.id + '/0']?.mine &&
      G.c.sef !== b.id + '/0'
  );
  if (!L.length) return null;
  const b = L[hash(v.id) % L.length];
  return `${b.id}/0/${cilPatro(b, 0)}/0`;
}
const volba = (cs: string, ic: string, ok: Vol['ok'], x: Partial<Vol> = {}): Vol => ({ cs, ic, p: 100, ok, ...x });
/** Co se dá u takového hlasu dělat. */
export function volbyMoci(G: Hra, v: V): Vol[] {
  const pryc = volba('Zatím to nechat', 'zpet', { t: 'Zůstali stát pod lampou.' }, { hned: 1 });
  // co už je hotové, to se neslibuje a záloha se na to nebere: jen poděkují
  if (uzHotovo(v))
    return [
      volba('Zastavit se u nich', 'people', {
        t: v.maly!.moc === 'svetlo' ? '„Už svítíme. Vážně.“' : '„Už je pryč. Slyšíš to ticho?“',
        hl: 2,
        xp: 30
      })
    ];
  switch (v.maly!.moc) {
    case 'potiz': {
      const p = potizHlasu(v.id);
      if (!p || p.jak) return [volba('Podívat se po nich', 'eye', { t: 'Už si poradili.', hl: 2 })];
      const r = reseni(p),
        D = PROBL[p.id];
      return [
        volba(r.sila.cs, 'swords', { t: '', fce: () => void setTimeout(() => silou(G.ui as any, p), 160) }, { hned: 1, vp: kolikJich(r.sila.n) }),
        volba(
          r.obchod.cs,
          'scales',
          {
            t: D.obchod[2],
            fce: () => {
              cvic('obc', 60, 'problem');
              vyreseno(G, p, 'obchod');
            }
          },
          r.obchod.rub ? { rub: r.obchod.rub } : { da: r.obchod.zbo }
        ),
        {
          ...volba(
            r.tech.cs,
            'gears',
            {
              t: D.tech[4],
              pred: () => pustilSe(p, 90),
              h: 1.5,
              fce: () => {
                cvic(r.tech.dov, 80, 'problem');
                dokonciOpravu(G, p, true);
              }
            },
            { da: r.tech.zbo }
          ),
          p: r.tech.zaklad,
          no: {
            t: 'Nepovedlo se. Půlka materiálu je pryč.',
            pred: () => pustilSe(p, 90),
            h: 1.5,
            fce: () => {
              cvic(r.tech.dov, 40, 'problem');
              for (const [i, n] of r.tech.zbo) if (n > 1) add(S.inv, mk(i, Math.floor(n / 2)));
              return dokonciOpravu(G, p, false);
            }
          }
        },
        pryc
      ];
    }
    case 'svetlo': {
      const zal = 40 + (MESTO[v.u]?.pop || 1) * 45,
        dostal = () => {
          for (const [i, n] of cenaTrafa(v.u)) add(S.inv, mk(i, n));
          slib(G, v, 'svetlo', { cs: 'Rozsvítit: ' + misto(v.u)!.cs, ic: 'bulb' });
          return (
            'Do batohu: ' +
            cenaTrafa(v.u)
              .map(([i, n]) => `${ITEMS[i].cs.toLowerCase()} ${n}×`)
              .join(', ')
          );
        };
      return [
        volba('Slíbit jim světlo', 'bulb', { t: '„Budeme koukat z okna. Každý večer.“', hl: 1, xp: 30, fce: dostal }),
        volba('Říct si o zálohu', 'coin', {
          t: 'Skládali se po mincích.',
          hl: 1,
          rub: zal,
          pov: { m: -5 },
          fce: () => slib(G, v, 'svetlo', { cs: 'Rozsvítit: ' + misto(v.u)!.cs, ic: 'bulb' })
        }),
        pryc
      ];
    }
    case 'dum': {
      const key = domZavrenych(G, v),
        b = key ? G.city.blds[+key.split('/')[0]] : null;
      if (!key || !b) return [volba('Podívat se po nich', 'eye', { t: 'Už se dostali ven sami.', hl: 2 })];
      const co = { cs: 'Dostat je ven: ' + jmenoDomu(b), ic: 'door', key };
      return [
        volba('Slíbit, že je dostaneš ven', 'door', {
          t: `„${jmenoDomu(b)}. ${KDE[Math.sign(+key.split('/')[2]) + 1]}“`,
          hl: 1,
          xp: 30,
          fce: () => slib(G, v, 'dum', co)
        }),
        {
          ...volba('Vykoupit je', 'coin', {
            t: 'Přepočítali to a odešli zadem.',
            hl: 1,
            fce: () => {
              slib(G, v, 'dum', co);
              G.capture(b.id, 0);
            }
          }),
          p: 48,
          m: 'talk',
          rub: 90 + G.c.danger * 45,
          no: { t: 'Peníze vzali. Dveře zůstaly zavřené.', hl: 1, fce: () => slib(G, v, 'dum', co) }
        },
        pryc
      ];
    }
    default: {
      const k = MESTO[v.u].kraj;
      return [
        ...SLABINY.map(s =>
          volba(
            s.cs,
            s.ic,
            {
              t: s.t,
              hl: 1,
              xp: 40,
              fce: () => {
                pamet(k).slab = s.id;
                const c = G.c.sef;
                if (c && !G.c.tips.some(t => t.key.startsWith(c + '/'))) G.c.tips.push({ key: kdeSidli(G)!, ic: 'crown' });
                slib(G, v, 'pan', { cs: 'Zbavit kraj pána: ' + jmenoPana(k), ic: 'crown' });
                return s.da[0].toUpperCase() + s.da.slice(1);
              }
            },
            { vp: s.da }
          )
        ),
        pryc
      ];
    }
  }
}
