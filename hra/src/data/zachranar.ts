// POZOR, PROZRAZUJE: kdo uvízl na silnici, čím se mu dá pomoct a co s ním bude dál.
import type { Fx, Vol } from './events';
import type { Kon, Sit } from './situace';
import { coDluzi, potkej, smiPomoct, vytahl } from '../game/zachranar';
import { S, cesta } from '../core/state';

const V = (cs: string, ic: string, p: number, ok: Fx, no?: Fx, x: Partial<Vol> = {}): Vol => ({ cs, ic, p, ok, no, ...x });
/** Každý pomůže tím, co umí. Auto zůstane tomu, komu patří. */
const PO_SVEM: Vol[] = [
  V(
    'Vytáhnout auto lanem',
    'lano',
    100,
    { t: 'Zabral[|a] jsi. Za chvíli jel{|a} v tvých kolejích.', h: 1, xp: 45, pov: { m: 6 }, dov: ['riz', 4], fce: vytahl },
    undefined,
    { umi: ['ridic', 'riz', 40], co: 'zapamatuje si tě' }
  ),
  V(
    'Uvařit pro dva',
    'pot',
    100,
    { t: 'Dojedl{|a} do dna. Potom už šlo i nastartovat.', h: 1, xp: 45, pov: { m: 6 }, nrg: 8, dov: ['var', 4], fce: vytahl },
    undefined,
    { umi: ['kuchar', 'var', 40], jid: 2, co: 'zapamatuje si tě' }
  ),
  V(
    'Ošetřit omrzlé ruce',
    'bandage',
    100,
    { t: 'Za hodinu prsty zase držely volant.', h: 1, xp: 45, pov: { m: 6 }, dov: ['lec', 4], fce: vytahl },
    undefined,
    { umi: ['doktorka', 'lec', 40], co: 'zapamatuje si tě' }
  ),
  V('Jet dál', 'end', 100, { t: 'To světlo bylo v zrcátku vidět ještě dlouho.' })
];
/** Má teď hráč čím pomoct? Kuchař bez zásob nikoho nenakrmí. */
const maCim = (k: Kon) =>
  S.cls === 'ridic' || S.cls === 'doktorka' || S.dov.riz >= 40 || S.dov.lec >= 40 || ((S.cls === 'kuchar' || S.dov.var >= 40) && k.jidla >= 2);
const spolecne = {
  kde: ['cesta'] as Sit['kde'],
  cim: ['silnice'],
  kdo: 'cizi' as const,
  // kdo se dal touhle cestou, ten na ně naráží častěji
  vaha: () => (cesta('zachranar') ? 9 : 3),
  znova: () => 8
};
export const ZACHRANA: Sit[] = [
  {
    ...spolecne,
    id: 'c_zavej',
    ic: 'truck',
    t: 'Ze závěje svítí jedno světlo. Za volantem někdo sedí.',
    o: PO_SVEM,
    kdy: (k: Kon) => k.auto && k.snih && maCim(k) && smiPomoct()
  },
  {
    ...spolecne,
    id: 'c_prikop',
    ic: 'truck',
    t: 'V příkopu svítí jedno světlo. Za volantem někdo sedí.',
    // v teple nikomu ruce neomrznou
    o: PO_SVEM.map(o => (o.ic === 'bandage' ? { ...o, cs: 'Ošetřit ránu na čele' } : o)),
    kdy: (k: Kon) => k.auto && !k.snih && maCim(k) && smiPomoct()
  },
  {
    id: 'c_troubi',
    kde: ['cesta'],
    cim: ['silnice'],
    ic: 'truck',
    t: 'Vůz, který znáš, táhne na laně cizí auto. Dvakrát zatroubil.',
    o: [
      V('Zatroubit taky', 'hand', 100, { t: 'Z okénka zamávala ruka.', nrg: 10, xp: 20, fce: potkej }),
      V('Zastavit a pomoct', 'lano', 100, { t: 'Ve třech to šlo samo.', h: 1, xp: 40, pov: { m: 4 }, fce: potkej })
    ],
    vaha: () => 6,
    znova: () => 2,
    kdy: (k: Kon) => k.auto && !!coDluzi(S).find(z => !z.vid && k.den >= z.d + 3)
  }
];
