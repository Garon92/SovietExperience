// Denní přehled: peníze i věci se sečtou, nic v něm není dvakrát, nic se neztratí a každá zpráva sedí pod svým nadpisem.
import '../../src/game/mesto';
import { PROBL } from '../../src/data/problemy';
import { IC } from '../../src/ui/icons.gen';
import { penize, prehled, skupina, srovnej, ikonaZpravy } from '../../src/game/noviny';
let zle = 0,
  ok = 0;
const je = (t: string, a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b) ? ok++ : (zle++, console.log(`CHYBA ${t}\n  je   ${JSON.stringify(a)}\n  má   ${JSON.stringify(b)}`));

// přebytky: co se prodalo, se za víc dní sečte po druzích, nejdražší napřed, a peníze zůstanou jeden řádek
{
  const L = ['Prodané přebytky: 340× Ocel, 120× Uhlí, +120 ₽', 'Prodané přebytky: 500× Uhlí, 10× Ocel, +80 ₽', 'Prodané přebytky: +15 ₽'],
    p = prehled(L).penize;
  je('přebytky jsou jeden řádek', [p.length, p[0]?.cs, p[0]?.c], [1, 'Prodané přebytky', 215]);
  je('přebytky po druzích', [...(p[0]?.v || [])].sort(), [
    ['ocel', 350],
    ['uhli', 620]
  ]);
  je('dvojí srovnání nic nezmění', srovnej(srovnej(L)), srovnej(L));
}

// dva dny naráz, jak je hráč dostal 27. 12. 2026
const potiz = Object.values(PROBL)[0],
  DVA = [
    'Kočka přinesla krysu',
    'Nájem a služby: +25 ₽',
    'Krám: 1 zákazník, +42 ₽',
    'Daně z měst: 25 ₽',
    `Jakutsk: ${potiz.cs.toLowerCase()}`,
    '+8 Brambory, +3 Látka, +1 Drát',
    'Naděžda je zase na nohou',
    'Nájem a služby: +23 ₽',
    'Krám: 0 zákazníků, +0 ₽',
    'Daně z měst: 24 ₽',
    'Kočka přinesla krysu',
    'Doma vyrobili: +2 látka, +1 ocel',
    'Rádio: velká vánice za 44 h. Potrvá 35 hodin',
    'Rádio: velká vánice za 20 h. Potrvá 35 hodin'
  ],
  P = prehled(DVA);
je('peníze', P.penize.map(p => [p.cs, p.c, p.z ?? -1]).sort(), [
  ['Daně z měst', 49, -1],
  ['Krám', 42, 1],
  ['Nájem a služby', 48, -1]
]);
je('součet', P.suma, 139);
je('věci', P.prib.map(x => x.join(' ')).sort(), ['brambory 8', 'drat 1', 'latka 5', 'ocel 1']);
je('lidé', P.sk.lide, ['Kočka přinesla krysu', 'Naděžda je zase na nohou']);
je('pozor', P.sk.pozor, [`Jakutsk: ${potiz.cs.toLowerCase()}`, 'Rádio: velká vánice za 20 h. Potrvá 35 hodin']);
je('srovnané zůstane srovnané', srovnej(srovnej(DVA)), srovnej(DVA));

// tisíce, výdaje a jména
for (const [l, cs, c] of [
  ['Trasy: −1\u2009250 ₽', 'Trasy', -1250],
  ['Zakázka propadla. Pokuta 1\u2009200 ₽', 'Pokuta za zakázku', -1200],
  ['Ajta: tržba +17 ₽', 'Tržba, Ajta', 17],
  ['Ajta a Lev: z práce 90 ₽', 'Práce, Ajta a Lev', 90],
  ['Po rádiu přišlo 300 ₽', 'Po rádiu', 300],
  ['Žiguli je v opravně. Stálo to 45 ₽', 'Opravna, Žiguli', -45],
  ['Lev: dluh v krámě zaplacen, +31 ₽', 'Dluh vrátil: Lev', 31]
] as [string, string, number][]) {
  const p = penize(l);
  je(l, [p?.cs, p?.c], [cs, c]);
  // i po srovnání zůstane stejná částka pod stejným jménem
  const q = penize(srovnej([l, l])[0]);
  je(l + ' dvakrát', [q?.cs, q?.c], [cs, 2 * c]);
}
// peníze uvnitř delší věty nejsou příjem z ničeho
je('osady', penize('Osady za týden: +40 ₽, +3 Dřevo'), null);

// kam co patří
for (const [l, s] of [
  ['Banda: v noci přišli 4. Neprošel nikdo.', 'noc'],
  ['Odnesli 3× prkna, 2× chléb.', 'noc'],
  ['Zbylo po nich: Obvaz', 'noc'],
  ['Lev odešel v noci', 'noc'],
  ['Generátor stojí. Došel benzín', 'pozor'],
  ['Sklad je plný: ocel. Další se nevejde', 'pozor'],
  ['Lidé doma mají hlad. Vydrží ještě 2 dny', 'pozor'],
  ['Chybí jídlo: 3×', 'pozor'],
  ['Ajta přišla domlácená', 'lide'],
  ['Doma přibylo lidí: 3', 'lide'],
  ['Vasilij Vasiljev si otevřel stánek, Jakutsk', 'lide'],
  ['Nižnij Tagil: zase světlo', 'nove'],
  ['Západní Sibiř svítí celý. Něco navíc', 'nove'],
  ['V noci lidé opravili 3 stroje', 'lide'],
  ['Jakutsk: trať je opravená do města Aldan. Dál je Ural', 'nove'],
  ['Na mapě: Mirnyj', 'nove'],
  ['Trať Soči – Suchumi někdo přehradil: Tábor, 36. km', 'pozor'],
  ['Trať Soči – Suchumi zase jede', 'nove'],
  ['Parta z pouště se usadila: dům 30, 1. patro, byt 4. Sousedé za klid zaplatí', 'nove'],
  ['Zajatec si odpracoval svobodu', 'lide'],
  ['Lidé si ze skladu vzali první teplé kabáty', 'lide'],
  ['Nová norma na čtyři dny', 'nove']
] as [string, string][])
  je(l, skupina(l), s);
for (const p of Object.values(PROBL)) je('trápení ' + p.id, skupina(`Tomsk: ${p.cs.toLowerCase()}`), 'pozor');
je('sečtení lidé', srovnej(['Doma přibylo lidí: 2', 'Doma přibylo lidí: 3']), ['Doma přibylo lidí: 5']);
je('opravené stroje', srovnej(['V noci lidé opravili 1 stroj', 'V noci lidé opravili 4 stroje']), ['V noci lidé opravili 5 strojů']);
// vyprávění o noci zůstane nahoře, slovo od slova
je('noc', prehled(['Někdo chodil po dvoře.', 'Krám: 2 zákazníci, +9 ₽'], 1).sk.noc, ['Někdo chodil po dvoře.']);
for (const l of [...DVA, 'cokoliv']) if (!(IC as any)[ikonaZpravy(l)[0]]) (zle++, console.log('CHYBA ikona ' + l));
console.log(`noviny: ${ok} v pořádku, ${zle} chyb`);
if (zle) process.exit(1);
