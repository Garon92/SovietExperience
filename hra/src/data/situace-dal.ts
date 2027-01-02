// POZOR, PROZRAZUJE: příhody, které přibývají s časem, s ročním obdobím a s tím, co hráč ve městě udělal
import type { Fx, Vol } from './events';
import type { Kde, Kon, Sit } from './situace';
const V = (cs: string, ic: string, p: number, ok: Fx, no?: Fx, x: Partial<Vol> = {}): Vol => ({ cs, ic, p, ok, no, ...x });
const pryc = (t: string, cs = 'Jít dál') => V(cs, 'end', 100, { t });
const S = (id: string, kde: Kde | Kde[], ic: string, t: string, o: Vol[], x: Partial<Sit> = {}): Sit => ({
  id,
  kde: Array.isArray(kde) ? kde : [kde],
  ic,
  t,
  o,
  ...x
});
const den = (k: Kon) => !k.noc,
  dobra = (k: Kon) => k.c.dobro?.length || 0,
  JARO = 1,
  LETO = 2,
  PODZIM = 3;
export const DAL: Sit[] = [
  // ——— ulice ———
  S(
    'u_okno',
    'ulice',
    'window',
    'Někdo ti mává z okna. Dřív tam byla tma.',
    [
      V('Zamávat taky', 'hand', 100, { t: 'Okno se zavřelo. Záclona ještě mávala.', pov: { m: 5 }, bez: 'svedomi' }),
      V('Jít nahoru', 'cup', 100, { t: 'Čaj, dvě židle a třetí nová.', food: 14, warm: 20, h: 1, pov: { m: 7 }, xp: 15 }),
      pryc('Mávalo ještě na rohu.')
    ],
    { nap: -1, kdy: k => dobra(k) > 1 }
  ),
  S(
    'u_hrnec',
    'ulice',
    'pot',
    'Muž ti vrací hrnec. Prý je tvůj.',
    [
      V('Vzít si ho', 'hand', 100, { t: 'Není. Ale vaří dobře.', give: 'misa' }),
      V('Podívat se na dno', 'eye', 55, { t: 'Na dně ležely drobné.', rub: 18 }, { t: 'Na dně ležel boršč. Loňský.', nrg: -4 }),
      V('Nechat mu ho', 'heart', 100, { t: '„Tak zase za rok.“', pov: { m: 5 } })
    ],
    { kdy: k => den(k) && k.den > 14 }
  ),
  S(
    'u_ruka',
    'ulice',
    'hand',
    'Z tajícího sněhu trčí ruka. Drží rukavici.',
    [
      V('Zatáhnout', 'hand', 100, { t: 'Ruka byla sádrová. Rukavice pravá.', give: 'rukavice' }),
      V('Zavolat lidi', 'people', 100, { t: 'Vykopali jste sochu plavce. Kouká na jih.', h: 2, nrg: -10, pov: { m: 9 }, xp: 15 }),
      pryc('Druhý den mávala už celá paže.')
    ],
    { kdy: k => k.rok === JARO && k.snih }
  ),
  S(
    'u_asfalt',
    'ulice',
    'sleep',
    'Na rozpáleném asfaltu spí chlap. Uprostřed křižovatky.',
    [
      V('Odtáhnout ho do stínu', 'hand', 100, { t: 'Poděkoval a šel zpátky.', nrg: -6, pov: { m: 4 } }),
      V('Lehnout si vedle', 'sleep', 100, { t: 'Poprvé po letech nikdo nespěchá.', nrg: 16, h: 1, nal: 1 }),
      V('Probrat mu kapsy', 'search', 100, { t: '„Cigarety jsou vlevo,“ řekl ze spaní.', give: 'cigarety', uc: ['svedomi', 1] })
    ],
    { nap: -1, kdy: k => den(k) && k.rok === LETO && k.T > 12 }
  ),
  S(
    'u_listi',
    'ulice',
    'wood',
    'Lidé sbírají listí do pytlů. Vážně a potichu.',
    [
      V('Pomoct jim', 'hand', 100, { t: 'Bude se tím topit. Voní to jako první den ve škole.', h: 2, nrg: -10, pov: { m: 9 } }),
      V('Zeptat se proč', 'talk', 100, { t: '„Aby bylo co dělat.“', xp: 8 }),
      pryc('Pytlů stálo do večera jako na zastávce.')
    ],
    { kdy: k => den(k) && k.rok === PODZIM && !k.snih }
  ),
  S(
    'u_zpev',
    'ulice',
    'music',
    'Za rohem se zpívá. Ve tmě a vícehlasně.',
    [
      V(
        'Přidat se',
        'music',
        58,
        { t: 'Drželi tě kolem ramen až do konce.', uc: ['hudba', 1], pov: { m: 6 } },
        { t: 'Utichli. Čekali, až zase odejdeš.' },
        { m: 'talk' }
      ),
      V('Stát a poslouchat', 'eye', 100, { t: 'Melodii znáš. Slova ne.', uc: ['hudba', 1], h: 1 }),
      V('Posvítit tam', 'torch', 100, { t: 'Nikdo. Jen krabice na parapetu, ještě teplá.', loot: 'krabice', n: 1 })
    ],
    { nap: 1, kdy: k => k.noc && k.den > 18 }
  ),
  S(
    'u_jmena',
    'ulice',
    'note',
    'Někdo přepsal cedule ulic. Všechny nesou tvoje jméno.',
    [
      V('Strhnout je', 'hammer', 100, { t: 'Plech se hodí vždycky.', give: 'ocel', pov: { m: 5 } }),
      V('Najít malíře', 'search', 54, { t: 'Kluk s kýblem. Chtěl jen práci.', crew: true }, { t: 'Barva ještě tekla. Nikde nikdo.', xp: 8 }),
      V('Nechat to', 'end', 100, { t: 'Pošťák se konečně přestal ptát.', pov: { m: 2 } })
    ],
    { kdy: k => den(k) && k.den > 30, pro: 'lide' }
  ),
  S(
    'u_fronta2',
    'ulice',
    'people',
    'Zase ta fronta. Teď už vědí, na co stojí.',
    [
      V('Stoupnout si', 'wait', 100, { t: 'Na lístky do další fronty.', h: 2, give: 'talony' }),
      V('Zeptat se', 'talk', 100, { t: '„Na tebe.“ Chtěli poděkovat. Všichni najednou.', pov: { m: 8 }, xp: 12 }),
      pryc('Fronta šla kousek s tebou.')
    ],
    { kdy: k => den(k) && k.den > 40 }
  ),
  S(
    'u_dvojnik',
    'ulice',
    'person',
    'Naproti jde člověk ve tvém kabátě. I záplata sedí.',
    [
      V(
        'Zastavit ho',
        'talk',
        52,
        { t: '„Ten mám od tebe. Z minulé zimy.“', xp: 22 },
        { t: 'Rozběhl se. Kabát nechal viset na plotě.', loot: 'pradlo', n: 1 },
        { m: 'talk' }
      ),
      V('Otočit se', 'run', 100, { t: 'Taky se otočil.', uc: ['tma', 1] }),
      V('Pozdravit', 'hand', 100, { t: 'Pozdravil dřív. Tvým hlasem.', xp: 15 })
    ],
    { jednou: 1, nap: 1, kdy: k => k.mraz && k.den > 55 }
  ),
  S(
    'u_orchestr',
    'ulice',
    'music',
    'Pět lidí hraje na nástroje bez strun.',
    [
      V('Dát jim drát', 'wire', 100, { t: 'Ve čtvrtek prý koncert. Doopravdy.', pov: { m: 12 }, uc: ['hudba', 1] }, undefined, { da: [['drat', 2]] }),
      V('Dirigovat', 'music', 100, { t: 'Nejdřív to bylo falešně. I beze strun. A pak najednou ne.', pov: { m: 8 }, nrg: 12, xp: 25 }, undefined, {
        umi: ['hudebnik', 'rec', 30]
      }),
      V('Poslouchat', 'eye', 100, { t: 'Druhá věta byla nejhezčí.', h: 1, xp: 10 }),
      V('Hodit minci', 'coin', 100, { t: 'Klobouk neměl dno.', pov: { m: 3 } }, undefined, { rub: 4 })
    ],
    { nap: -1, kdy: k => den(k) && k.den > 34 && k.T > -12 }
  ),
  S(
    'u_vaha',
    'ulice',
    'scales',
    'Na rohu stojí váha. VÁŽÍME SVĚDOMÍ, 2 RUBLE.',
    [
      V(
        'Stoupnout si',
        'scales',
        60,
        { t: 'Ručička se ani nehnula.', bez: 'svedomi', xp: 10 },
        { t: 'Ručička vyletěla z krabice.', uc: ['svedomi', 1] },
        { rub: 2 }
      ),
      V('Zvážit batoh', 'bag', 100, { t: 'Přesně tolik, kolik cítíš v zádech.', xp: 6 }),
      pryc('„Všichni nejdřív odejdou,“ řekl vážný. „Pak se vrátí.“')
    ],
    { kdy: k => den(k) && k.den > 22 }
  ),
  S(
    'u_motor',
    'ulice',
    'auto',
    'Auto stojí s motorem v chodu. Uvnitř nikdo.',
    [
      V('Ohřát se v něm', 'fire', 100, { t: 'Sedadlo hřálo už předtím.', warm: 35, h: 1 }),
      V('Zhasnout ho', 'heart', 100, { t: 'Klíček zůstal na střeše. Večer si pro něj přišli.', pov: { m: 6 } }),
      V('Slít nádrž', 'fuel', 100, { t: 'Cukl a ztichl.', give: 'kanystr', uc: ['svedomi', 2], pov: { m: -6 } })
    ],
    { kdy: k => k.mraz && k.den > 10 }
  ),
  S(
    'u_holubi',
    'ulice',
    'window',
    'Holubi se vrátili. Sedí na drátech jako noty.',
    [
      V('Nasypat jim', 'food', 100, { t: 'Druhý den jich byla celá symfonie.', nal: 1, pov: { m: 4 } }, undefined, { jid: 1 }),
      V('Zahrát, co sedí', 'music', 100, { t: 'Byla to pomalá písnička.', uc: ['hudba', 1], xp: 20 }, undefined, { ma: ['harmonika', 'kytara'] }),
      V('Sledovat, kam letí', 'eye', 100, { t: 'K rozbitému oknu. Někdo je tam krmí.', tip: true })
    ],
    { nap: -1, kdy: k => den(k) && !k.mraz && k.den > 12 }
  ),
  S(
    'u_plot2',
    'ulice',
    'wall',
    'Přes noc vyrostl plot. Přes celou ulici.',
    [
      V(
        'Přelézt ho',
        'run',
        64,
        { t: 'Na druhé straně je taky ulice.', xp: 14 },
        { t: 'Kus kalhot zůstal nahoře jako vlajka.', hp: -8 },
        { m: 'dodge' }
      ),
      V('Rozebrat ho', 'hammer', 100, { t: 'Nikdo se nepřihlásil. Ani o prkna.', nrg: -14, give: 'prkna', pov: { m: 4 } }),
      V('Zaklepat', 'door', 100, { t: '„Obsazeno,“ řekl plot.', xp: 8 })
    ],
    { kdy: k => k.den > 48 }
  ),
  S(
    'u_koleje',
    'ulice',
    'train',
    'Lidé stojí a dívají se směrem k trati. Nic nejede.',
    [
      V('Počkat s nimi', 'wait', 100, { t: 'Jelo. Půl minuty, a mluvili o tom celý den.', h: 2, nal: 1, pov: { m: 6 } }),
      V('Říct, kdy to jede', 'clock', 100, { t: 'Opsali si to jako básničku.', pov: { m: 5 }, xp: 10 }),
      pryc('Zahoukalo to, až když tam nikdo nestál.')
    ],
    { nap: -1, kdy: k => den(k) && !!k.vlak }
  ),
  S(
    'u_kronika',
    'ulice',
    'book',
    'Stará paní píše kroniku města. Na tebe má tři stránky.',
    [
      V('Přečíst si je', 'book', 100, { t: 'Nejlepší byla ta místa, kde si vymýšlela.', xp: 40 }),
      V('Dát jí papír', 'papir', 100, { t: 'Bude pokračování.', pov: { m: 15 }, xp: 25 }, undefined, { da: [['papir', 2]] }),
      V(
        'Diktovat opravy',
        'talk',
        56,
        { t: 'Škrtla jedno slovo. To hlavní.', xp: 30 },
        { t: 'Zavřela sešit. „Kdo to tu píše?“', pov: { m: -2 } },
        { m: 'talk' }
      )
    ],
    { jednou: 1, nap: -1, kdy: k => den(k) && k.den > 85 }
  ),
  // ——— město ráno ———
  S(
    'm_lavicka',
    'mesto',
    'home',
    'Před domem přibyla lavička. Nikdo ji prý nestavěl.',
    [
      V('Sednout si', 'cup', 100, { t: 'Do večera se na ní vystřídala celá ulice.', h: 1, nrg: 10, pov: { m: 4 } }),
      V('Přibít volné prkno', 'hammer', 100, { t: 'Od té doby je na ní pořád obsazeno.', pov: { m: 8 } }, undefined, {
        da: [['hrebiky', 2]],
        dar: 1
      }),
      V('Rozebrat ji', 'sekera', 100, { t: 'Ráno tam stála jiná.', skl: [['prkna', 4]], pov: { m: -9 } })
    ],
    { nap: -1, kdy: k => dobra(k) > 0 }
  ),
  S(
    'm_hra',
    'mesto',
    'people',
    'Děti si hrají na tebe. Jedno musí být ten zlý.',
    [
      V('Dívat se z okna', 'window', 100, { t: 'Zlý vyhrál. Všichni to chtěli být.', xp: 12 }),
      V(
        'Hrát s nimi',
        'run',
        66,
        { t: 'Padnout jsi musel[|a] dvakrát. Hrdinsky.', nal: 2, nrg: -8, pov: { m: 7 } },
        { t: 'Koleno už není, co bývalo.', hp: -6, nal: 1 },
        { m: 'dodge' }
      ),
      V('Zahnat je', 'x', 100, { t: 'Hrají to za rohem. S lepším koncem.', pov: { m: -4 } })
    ],
    { nap: -1, kdy: k => k.okna > 3 }
  ),
  S(
    'm_jimka',
    'mesto',
    'water',
    'Voda v ulici páchne železem.',
    [
      V('Vyčistit jímku', 'lopata', 100, { t: 'Na dně ležel zvon.', nrg: -22, h: 3, pov: { m: 15 }, skl: [['ocel', 6]] }),
      V('Rozdat filtry', 'filtr', 100, { t: 'Čaj má zase barvu čaje.', pov: { m: 13 }, mesto: { strach: -5 } }, undefined, { da: [['filtr', 2]] }),
      V('Ať ji převařují', 'pot', 100, { t: 'Celá ulice páchne teplým železem.', pov: { m: 1 } })
    ],
    { kdy: k => !k.mraz && k.den > 10 }
  ),
  S(
    'm_chodnik',
    'mesto',
    'plant',
    'Sousedé chtějí rozkopat chodník. Na brambory.',
    [
      V('Povolit to', 'check', 100, { t: 'V srpnu se přes něj neklopýtá. Kope se.', mesto: { jidlo: 8 }, pov: { m: 8 } }),
      V('Kopat s nimi', 'lopata', 100, { t: 'Pod dlažbou byla další dlažba. A pod ní hlína.', h: 3, nrg: -18, pov: { m: 13 }, mesto: { jidlo: 10 } }),
      V('Zakázat to', 'x', 100, { t: 'Kopali v noci.', mesto: { jidlo: 4 }, pov: { m: -4 } })
    ],
    { kdy: k => k.rok === JARO && !k.mraz }
  ),
  S(
    'm_snih',
    'mesto',
    'snow',
    'Napadl první sníh. Všichni stojí venku a mlčí.',
    [
      V('Stát s nimi', 'people', 100, { t: 'Pak se někdo zasmál. Pak všichni.', nal: 1, warm: -10, pov: { m: 7 } }),
      V('Rozdat lopaty', 'lopata', 100, { t: 'V poledne byla cesta. Večer zase ne.', h: 2, nrg: -12, pov: { m: 8 } }),
      V('Zatopit všem', 'fire', 100, { t: 'Komíny psaly do nebe skoro rovně.', pov: { m: 14 }, mesto: { teplo: 8 } }, undefined, {
        da: [['drevo', 5]],
        dar: 1
      })
    ],
    { nap: -1, kdy: k => k.rok === PODZIM && k.snih }
  ),
  S(
    'm_kybl',
    'mesto',
    'fist',
    'Dva vchody spolu nemluví. Kvůli jednomu kýblu.',
    [
      V(
        'Rozsoudit je',
        'scales',
        58,
        { t: 'Kýbl má teď rozvrh. A podpisy.', pov: { m: 11 }, xp: 15 },
        { t: 'Teď spolu nemluví tři vchody.', mesto: { strach: 4 } },
        { m: 'veleni' }
      ),
      V('Koupit druhý kýbl', 'coin', 100, { t: 'Hádají se, který je ten první.', pov: { m: 8 } }, undefined, { rub: 14 }),
      V('Vzít jim ho', 'hand', 100, { t: 'Spojilo je to. Proti tobě.', pov: { m: -6 }, mesto: { strach: -5 } })
    ],
    { kdy: k => k.okna > 5 && k.den > 25 }
  ),
  S(
    'm_zed',
    'mesto',
    'note',
    'Někdo na zeď vyryl seznam jmen. Tvoje je první.',
    [
      V('Připsat ostatní', 'people', 100, { t: 'I ty, co už tu nejsou. Zeď skoro nestačila.', h: 2, pov: { m: 18 }, nal: 1, xp: 30 }),
      V('Vyškrábat se', 'hammer', 100, { t: 'Ráno tam bylo znovu. Hlouběji.', pov: { m: 10 }, xp: 30 }),
      V('Nechat to', 'end', 100, { t: 'Děti se podle ní učí číst.', pov: { m: 6 } })
    ],
    { jednou: 1, nap: -1, kdy: k => k.den > 60 && dobra(k) > 3 }
  ),
  S(
    'm_sklepy',
    'mesto',
    'water',
    'Taje. Sklepy se plní vodou.',
    [
      V('Nosit kýble', 'hand', 100, { t: 'Zachránili jste uhlí i koťata.', nrg: -24, h: 4, pov: { m: 15 }, xp: 20 }),
      V('Pustit čerpadlo', 'fuel', 100, { t: 'Do rána sucho. Do večera taky.', pov: { m: 16 } }, undefined, { da: [['kanystr', 1]], dar: 1 }),
      V('Zavřít dveře', 'door', 100, { t: 'Brambory umí plavat. Mouka ne.', mesto: { jidlo: -8 }, pov: { m: -4 } })
    ],
    { nap: 1, kdy: k => k.rok === JARO }
  ),
  S(
    'm_divadlo',
    'mesto',
    'svicka',
    'V prádelně se hraje divadlo. Při svíčkách.',
    [
      V('Jít se podívat', 'eye', 100, { t: 'Třetí jednání bylo o tobě. Nebo o kohoutovi.', h: 2, nal: 1, uc: ['hudba', 1] }, undefined, { rub: 3 }),
      V('Hrát strom', 'wood', 100, { t: 'Nejlepší strom sezony. Psali to na zeď.', h: 3, pov: { m: 10 }, xp: 18 }),
      V('Půjčit žárovku', 'bulb', 100, { t: 'Hlavní role konečně vrhla stín.', pov: { m: 11 } }, undefined, { da: [['zarovka', 1]], dar: 1 })
    ],
    { nap: -1, kdy: k => k.okna > 4 && k.den > 35 }
  ),
  S(
    'm_pytel',
    'mesto',
    'note',
    'Vlakem přišel pytel dopisů. Roznášet nemá kdo.',
    [
      V('Roznést je', 'run', 100, { t: 'Tři lidé plakali. Jeden radostí.', h: 4, nrg: -16, pov: { m: 18 }, xp: 35 }),
      V('Číst jména z okna', 'talk', 100, { t: 'Přišli i ti, kdo nečekali nic.', h: 1, pov: { m: 9 } }),
      V('Prohrabat pytel', 'search', 100, { t: 'Čokoláda pro někoho jménem Míša.', give: 'cokolada', uc: ['svedomi', 2] })
    ],
    { kdy: k => !!k.vlak && k.den > 15 }
  ),
  S(
    'm_ticho',
    'mesto',
    'sleep',
    'Dnes nikdo nevyšel z domu. Vůbec nikdo.',
    [
      V(
        'Obejít dveře',
        'door',
        62,
        { t: 'Spali. Poprvé pořádně.', h: 1, nal: 1, pov: { m: 7 } },
        { t: 'Otevřeli až navečer. Taky se báli toho ticha.', h: 3, pov: { m: 4 } }
      ),
      V('Pustit do ulice hudbu', 'music', 100, { t: 'V poledne už se tančilo.', pov: { m: 12 }, uc: ['hudba', 1] }, undefined, {
        ma: ['radio', 'magnetofon', 'harmonika', 'kytara']
      }),
      V('Lehnout si taky', 'sleep', 100, { t: 'Nic nešlo líp než ten den.', h: 3, nrg: 25 })
    ],
    { nap: 1, kdy: k => k.den > 45 && k.okna > 3 }
  ),
  S(
    'm_capi',
    'mesto',
    'komin',
    'Na komíně hnízdí čápi. Topit se nesmí, říkají všichni.',
    [
      V('Netopit', 'heart', 100, { t: 'Vylíhla se tři mláďata. A dvě svatby.', warm: -15, pov: { m: 12 }, nal: 1 }),
      V('Postavit jim kolo', 'hammer', 100, { t: 'Přestěhovali se. Trochu pohrdavě.', pov: { m: 14 }, xp: 15 }, undefined, {
        da: [['prkna', 3]],
        dar: 1
      }),
      V('Zatopit', 'fire', 100, { t: 'Odletěli. Dobrá nálada s nimi.', warm: 15, pov: { m: -9 } })
    ],
    { nap: -1, kdy: k => (k.rok === JARO || k.rok === LETO) && !k.mraz && k.kamna }
  ),
  S(
    'm_tlak',
    'mesto',
    'water',
    'Lidí přibylo. Voda teče už jen do třetího patra.',
    [
      V('Natáhnout trubky', 'wrench', 100, { t: 'Ve čtvrtém patře se umyli. Je to vidět.', pov: { m: 16 }, dov: ['mec', 4] }, undefined, {
        da: [['ocel', 4]],
        dar: 1
      }),
      V('Nosit ji nahoru', 'hand', 100, { t: 'Schody teď zná každý po hmatu.', h: 2, nrg: -14, pov: { m: 7 } }),
      V('Ať chodí níž', 'end', 100, { t: 'V přízemí se vede kniha návštěv.', pov: { m: -5 }, mesto: { strach: 3 } })
    ],
    { kdy: k => k.okna > 7 && k.den > 40 }
  ),
  S(
    'm_stodni',
    'mesto',
    'svicka',
    'Sto dní. Někdo upekl koláč s jednou svíčkou.',
    [
      V('Sfouknout ji', 'gift', 100, { t: 'Přání bylo stejné jako loni. Zatím platí.', food: 30, nal: 2, pov: { m: 8 } }),
      V('Nechat ji dohořet', 'svicka', 100, { t: 'Hořela déle, než měla.', nal: 2, xp: 45 }),
      V('Dát ji dětem', 'people', 100, { t: 'Popraly se o ni. Krásně.', nal: 1, pov: { m: 15 } })
    ],
    { jednou: 1, w: 4, nap: -1, kdy: k => k.den > 99 && k.lidi.length > 0 }
  ),
  // ——— dvůr ———
  S(
    'y_vrana',
    'dvur',
    'gears',
    'Na dvoře hnízdí vrána. Krade matky, vrací knoflíky.',
    [
      V('Nechat ji', 'heart', 100, { t: 'Knoflíků už je na celý kabát.', nal: 1 }),
      V('Vybrat hnízdo', 'hand', 100, { t: 'Matky, klíč a zlatý zub.', skl: [['soucastky', 5]], hp: -4 }),
      V('Nabídnout výměnu', 'nail', 100, { t: 'Za tři hřebíky přinesla ložisko.', skl: [['soucastky', 3]], xp: 15 }, undefined, {
        da: [['hrebiky', 3]]
      })
    ],
    { nap: -1, kdy: k => k.stroju > 2 && k.den > 12 }
  ),
  S(
    'y_strecha',
    'dvur',
    'snow',
    'Přístřešek se prohýbá pod sněhem.',
    [
      V('Odházet ho', 'lopata', 100, { t: 'Pod sněhem ležela loňská lopata.', nrg: -20, h: 2, xp: 14 }),
      V('Podepřít ho', 'hammer', 100, { t: 'Drží. Křivě, ale s přesvědčením.', dov: ['mec', 3], xp: 10 }, undefined, { da: [['prkna', 3]] }),
      V('Nechat to na něm', 'wait', 50, { t: 'Vydržel. Ze vzdoru.', xp: 12 }, { t: 'Sedl si na to nejdražší.', rozbij: 2 })
    ],
    { nap: 1, kdy: k => k.snih && k.stroju > 3 }
  ),
  S(
    'y_vedro',
    'dvur',
    'sun',
    'Stroje se přehřívají. Dalo by se na nich smažit.',
    [
      V('Smažit na nich', 'pot', 100, { t: 'Chutnalo to po oleji. Přidávali si všichni.', food: 35, nal: 1 }, undefined, { jid: 2 }),
      V('Polévat je', 'water', 100, { t: 'Pára byla vidět až z nádraží.', nrg: -12, xp: 12 }),
      V('Vypnout je do večera', 'end', 100, { t: 'Bylo slyšet cvrčky. Prvně.', stuj: 7, nrg: 8 })
    ],
    { kdy: k => k.rok === LETO && k.T > 15 && k.stroju > 3 }
  ),
  S(
    'y_rekord',
    'dvur',
    'check',
    'Stroje jedou desátý den bez chyby. Nikdo se jich nechce dotknout.',
    [
      V('Nedotýkat se', 'eye', 100, { t: 'Jedenáctý den taky.', nal: 1 }),
      V(
        'Promazat je',
        'wrench',
        72,
        { t: 'Dvanáctý taky.', dov: ['mec', 5], xp: 15 },
        { t: 'Neměl[|a] jsi sahat na ten prostřední.', rozbij: 1 },
        { m: 'oprava' }
      ),
      V('Napsat to na tabuli', 'note', 100, { t: 'DNÍ BEZ NEHODY: 10. Pak spadla tabule.', nal: 2, hp: -3 })
    ],
    { nap: -1, kdy: k => k.stroju > 7 && k.den > 25 }
  ),
  S(
    'y_hluk',
    'dvur',
    'talk',
    'Soused si stěžuje na hluk. Bydlí na druhém konci města.',
    [
      V('Ztišit dvůr na noc', 'moon', 100, { t: 'Nemohl usnout. Chybělo mu to.', stuj: 8, pov: { m: 9 } }),
      V('Nalít mu', 'vodka', 100, { t: 'Domů šel do rytmu.', pov: { m: 8 } }, undefined, { da: [['vodka', 1]] }),
      V('Pustit ho ke stroji', 'gears', 100, { t: 'Odcházel hluchý a šťastný.', pov: { m: 5 }, xp: 12 })
    ],
    { kdy: k => k.stroju > 6 && k.den > 30 }
  ),
  S(
    'y_vagon',
    'dvur',
    'train',
    'Na trati za plotem stojí cizí vagon. V noci ho někdo odpojil.',
    [
      V('Podívat se dovnitř', 'eye', 62, { t: 'Bedny. Adresáti žádní.', loot: 'naklad', n: 2 }, { t: 'Sláma a stopy po kopytech.', xp: 8 }),
      V('Rozřezat ho', 'hammer', 100, { t: 'Do večera z něj zbyl obdélník ve slámě.', h: 4, nrg: -18, skl: [['ocel', 9]], pov: { 'f:odbory': -4 } }),
      V('Nahlásit ho', 'telefon', 100, { t: 'Přijeli si pro něj a zametli.', pov: { 'f:odbory': 7 }, rub: 15 })
    ],
    { kdy: k => !!k.vlak && k.stroju > 4 }
  ),
  S(
    'y_vyprava',
    'dvur',
    'people',
    'Přišla školní výprava. Dvacet dětí a jedna učitelka.',
    [
      V('Provést je', 'eye', 100, { t: 'Nejvíc se jim líbila hromada písku.', h: 2, pov: { m: 13 }, nal: 1 }),
      V('Dát každému matku', 'gift', 100, { t: 'Do týdne se tu hlásilo dvacet konstruktérů.', pov: { m: 16 }, xp: 20 }, undefined, {
        da: [['soucastky', 4]]
      }),
      V('Zavřít vrata', 'lock', 100, { t: 'Koukali škvírou až do oběda.', pov: { m: -5 } })
    ],
    { nap: -1, kdy: k => k.stroju > 7 && k.den > 20 }
  ),
  S(
    'y_uhli',
    'dvur',
    'uhli',
    'Na hromadě uhlí někdo spí.',
    [
      V('Nechat ho spát', 'sleep', 100, { t: 'Ráno byl pryč. Uhlí bylo srovnané.', pov: { m: 5 } }),
      V('Vzbudit ho', 'talk', 100, { t: '„Ještě pět minut.“ Zůstal do jara.', crew: true }),
      V('Přikrýt ho', 'heart', 100, { t: 'Deku vrátil vypranou. A zašitou.', pov: { m: 9 }, bez: 'svedomi' })
    ],
    { pro: 'lide', kdy: k => k.mraz && k.stroju > 2 && k.ma('uhli', 6) }
  ),
  S(
    'y_jiskry',
    'dvur',
    'komin',
    'Z komína vyletěly jiskry a napsaly písmeno.',
    [
      V('Zapsat si ho', 'note', 100, { t: 'Bylo to Ж. Stroje mají vlastní názor.', xp: 18 }),
      V('Čekat na další', 'wait', 55, { t: 'Přišlo jich pět. CHLÉB, četla celá ulice.', h: 2, nal: 2 }, { t: 'Nepřišlo nic. Jen tma.', h: 2 }),
      V('Vymést komín', 'komin', 100, { t: 'Vypadla z něj cizí čepice.', nrg: -12, dov: ['mec', 4] })
    ],
    { kdy: k => k.stroju > 9 && k.den > 50 }
  ),
  S(
    'y_bedna',
    'dvur',
    'chest',
    'Při počítání zásob vyšlo o bednu víc.',
    [
      V('Otevřít ji', 'hand', 100, { t: 'Nikdo ji neposlal. Všichni pomáhali otvírat.', loot: 'bedna', n: 3 }),
      V('Zapsat ji', 'list', 100, { t: 'Druhý den chyběla. Účetnictví sedí.', xp: 25 }),
      V(
        'Hledat, čí je',
        'search',
        58,
        { t: 'Byla pro tebe. Složili se na ni.', loot: 'kompoty', n: 3, nal: 1 },
        { t: 'Přihlásilo se jich sedm.', pov: { m: 4 } }
      )
    ],
    { jednou: 1, nap: -1, kdy: k => k.stroju > 5 && k.den > 70 }
  ),
  // ——— výtah ———
  S('v_hudba', 'vytah', 'music', 'Ve výtahu hraje hudba. Výtah stojí.', [
    V('Doposlouchat to', 'music', 100, { t: 'Dohrála přesně u dveří.', uc: ['hudba', 1], h: 1 }),
    V(
      'Najít, odkud hraje',
      'search',
      60,
      { t: 'Reproduktor z rozhlasu. Šroubky drží jen silou vůle.', give: 'soucastky' },
      { t: 'Stěna je teplá a hraje celá.', xp: 8 }
    ),
    pryc('Na schodech jsi [šel|šla] pořád do rytmu.', 'Jít po schodech')
  ]),
  S('v_kytka', 'vytah', 'plant', 'Ve výtahu stojí květináč. Čerstvě zalitý.', [
    V('Svézt ho nahoru', 'up', 100, { t: 'V posledním patře na něj čekala židle a světlo.', pov: { m: 7 }, xp: 10 }),
    V('Vzít si ho', 'hand', 100, { t: 'Do večera uvadl. Asi z lítosti.', uc: ['svedomi', 1] }),
    V('Jen přivonět', 'heart', 100, { t: 'Hlína. Mokrá, živá hlína.', nrg: 5 })
  ]),
  // výtah tam jen zastaví a vrátí se: hráč zůstane v patře, kam si řekl
  S(
    'v_ctvrte',
    'vytah',
    'threat',
    'Na stěně výtahu je tužkou: DO ČTVRTÉHO NE.',
    [
      V(
        'Zajet se tam podívat',
        'up',
        55,
        { t: 'Koberec, lampa, prostřeno. Vzít, co je blízko, a dveře se zavřely.', loot: 'lednice', n: 2 },
        { t: 'Výtah cukl. Pak ještě jednou, víc. A jel zpátky.', hp: -10, nrg: -6 }
      ),
      V('Smazat to', 'hand', 100, { t: 'Pod tím bylo: OPRAVDU NE.', xp: 10 }),
      pryc('Ve čtvrtém patře se svítí. Jen pro tebe.', 'Vystoupit')
    ],
    { kdy: k => k.pater > 4 && k.patro !== 4 }
  ),
  // ——— parta ———
  S(
    'p_mapa',
    'parta',
    'map',
    '{jm} si na zeď kreslí mapu. Jsou na ní i tvoje boty.',
    [
      V('Doplnit cesty', 'note', 100, { t: 'Zeď došla dřív než cesty.', ver: 7, xp: 15 }),
      V('Zeptat se na prázdno', 'talk', 100, { t: '„Tam jsme ještě nebyli.“ Teď už víš kam.', ver: 5, mapa: 1 }),
      V('Nechat {ho|ji} kreslit', 'end', 100, { t: 'Ráno na ní přibyl dům. Tenhle.', ver: 3 })
    ],
    { kdo: 'parta', nap: -1, kdy: k => k.den > 18 }
  ),
  S(
    'p_ticho',
    'parta',
    'talk',
    '{jm} neřekl{|a} tři dny ani slovo.',
    [
      V('Mlčet taky', 'wait', 62, { t: '„Díky,“ ozvalo se večer.', h: 1, ver: 12 }, { t: 'Čtvrtý den taky ne.', ver: -2 }),
      V('Postavit před {něj|ni} čaj', 'cup', 100, { t: 'Hrnek se vrátil prázdný. To stačí.', ver: 9 }, undefined, { da: [['caj', 1]], dar: 1 }),
      V('Nařídit hovor', 'fist', 100, { t: '„Ano.“ To bylo všechno.', ver: -7 })
    ],
    { kdo: 'parta', kdy: k => k.den > 32 }
  ),
  S(
    'p_kabat',
    'parta',
    'cold',
    '{jm} dal{|a} svůj kabát cizímu dítěti.',
    [
      V('Pochválit {ho|ji}', 'heart', 100, { t: 'Drkotání zubů znělo spokojeně.', ver: 8, pov: { m: 5 } }),
      V('Sehnat jiný', 'latka', 100, { t: 'Nový má podšívku ze záclony. Sluší.', ver: 13 }, undefined, { da: [['latka', 4]], dar: 1 }),
      V('Vynadat {mu|jí}', 'fist', 100, { t: '„Bylo menší než ten kabát.“', ver: -8 })
    ],
    { kdo: 'parta', kdy: k => k.mraz && k.den > 14 }
  ),
  S(
    'p_nadrazi',
    'parta',
    'train',
    '{jm} chodí každý večer na nádraží. Na nikoho nečeká.',
    [
      V('Jít s {ním|ní}', 'run', 100, { t: '„Jen se dívám, že se sem dá pořád přijet.“', h: 2, ver: 12 }),
      V('Koupit {mu|jí} lístek', 'coin', 100, { t: 'Nosí ho v kapse. Nikam nejede.', ver: 14 }, undefined, { rub: 12 }),
      V('Zakázat to', 'x', 100, { t: 'Chodí tam oknem.', ver: -8 })
    ],
    { kdo: 'parta', nap: -1, kdy: k => !!k.vlak && k.den > 20 }
  ),
  S(
    'p_bors',
    'parta',
    'pot',
    '{jm} a {jm2} se hádají, čí máma uměla lepší boršč.',
    [
      V('Ať vaří oba', 'pot', 100, { t: 'Vyhrála třetí máma. Tvoje.', food: 40, nal: 2, ver: 6 }, undefined, { jid: 3 }),
      V('Rozhodnout to', 'scales', 50, { t: 'Oba tvrdí, že vyhráli.', ver: 6 }, { t: 'Oba tvrdí, že nemáš chuť.', ver: -5 }, { m: 'talk' }),
      V('Zakázat mámy', 'x', 100, { t: 'Večer bylo ticho a smutno.', nal: -1 })
    ],
    { kdo: 'dva', nap: -1, kdy: k => k.jidla > 8 && k.den > 10 }
  ),
  S(
    'p_strihani',
    'parta',
    'person',
    '{jm} tě chce ostříhat. Zrcadlo prý není potřeba.',
    [
      V(
        'Sednout si',
        'hand',
        64,
        { t: '„Teď vypadáš jako na průkazu.“', uc: ['cisty', 1], ver: 6 },
        { t: 'Vítr našel nový vchod.', warm: -10, ver: 3 }
      ),
      V('Ostříhat {ho|ji}', 'hand', 100, { t: 'Zrcadlo by teď potřeba bylo.', ver: 5, xp: 10 }),
      V('Odmítnout', 'x', 100, { t: 'Ostříhán byl aspoň koberec.', ver: -3 })
    ],
    { kdo: 'parta', nap: -1, kdy: k => k.den > 28 }
  ),
  S(
    'p_potkani',
    'parta',
    'heart',
    '{jm} si pamatuje den, kdy jste se potkali. Ty ne.',
    [
      V('Přiznat to', 'talk', 100, { t: '„Nevadí. Bylo pod mrakem.“', ver: 9 }),
      V('Hádat', 'eye', 42, { t: 'Trefa. I s počasím.', ver: 16 }, { t: '„To byl někdo jiný.“', ver: -5 }),
      V(
        'Zalhat',
        'mask',
        56,
        { t: '„Věděl{|a} jsem to.“', ver: 7, uc: ['svedomi', 1] },
        { t: '{Poznal|Poznala} to hned.', ver: -11 },
        { m: 'talk', lez: 1 }
      )
    ],
    { kdo: 'parta', nap: -1, kdy: k => k.den > 58 }
  ),
  S(
    'p_schody',
    'parta',
    'sleep',
    '{jm} sedí na schodech a nechce vstát.',
    [
      V('Sednout si vedle', 'people', 100, { t: 'Nikdo nic neřekl. Pomohlo to.', h: 1, ver: 12 }),
      V('Dát {mu|jí} volno', 'heart', 100, { t: 'Večer byl{|a} zpátky. S plnou čepicí hub.', ver: 9, food: 12 }),
      V('Zvednout {ho|ji}', 'fist', 100, { t: 'Vstal{|a}. Jen tělo.', ver: -7 })
    ],
    { kdo: 'parta', kdy: k => k.den > 45 && !k.mraz }
  ),
  // ——— noc doma ———
  S(
    'h_morse',
    'noc',
    'torch',
    'V okně naproti bliká baterka. Tečka, čárka.',
    [
      V('Odpovědět', 'torch', 58, { t: 'D-Ě-K-U-J-U, blikalo to. Pak zhaslo.', nal: 1, xp: 20 }, { t: 'Na to už neblikl nikdo.', xp: 6 }),
      V('Zapsat si to', 'note', 100, { t: 'Vyšel z toho recept na bramboračku.', xp: 15 }),
      V('Zatáhnout závěs', 'dark', 100, { t: 'Blikalo to i na závěsu.', nrg: -5 })
    ],
    { kdy: k => dobra(k) > 1 }
  ),
  S(
    'h_dech',
    'noc',
    'door',
    'Někdo dýchá za dveřmi. Klidně a dlouho.',
    [
      V('Otevřít', 'door', 60, { t: 'Pes z přízemí. Lehl si na práh a zůstal do rána.', calm: 6, nal: 1 }, { t: 'Nebyl to pes.', boj: ['lupic', 1] }),
      V('Zastavit dveře skříní', 'lock', 100, { t: 'Ráno ležela na prahu rukavice.', give: 'rukavice', nrg: -10 }),
      V('Dýchat taky', 'wait', 100, { t: 'Po hodině to odešlo. V tvém rytmu.', uc: ['tma', 1], xp: 15 })
    ],
    { nap: 1, kdy: k => k.den > 38 }
  ),
  S(
    'h_telefon',
    'noc',
    'telefon',
    'Na chodbě zvoní telefon. Drát končí ve zdi.',
    [
      V('Zvednout ho', 'telefon', 56, { t: '„Halo? Promiňte, omyl.“ A plakala úlevou.', xp: 25 }, { t: 'Ticho. A pak tvoje jméno.', uc: ['tma', 1] }),
      V('Nechat ho zvonit', 'sleep', 100, { t: 'Přestal v pět ráno.', nrg: -14 }),
      V('Rozebrat ho', 'wrench', 100, { t: 'Zvonek, cívka a cizí prstýnek z drátu.', give: 'soucastky' })
    ],
    { nap: 1, kdy: k => k.den > 24 }
  ),
  S(
    'h_bourka',
    'noc',
    'bolt',
    'Bouřka. Dům se třese a sousedé stojí na chodbě.',
    [
      V('Jít za nimi', 'people', 100, { t: 'Někdo přinesl karty. Ráno bylo po bouřce i po drobných.', rub: -6, nal: 2, pov: { m: 9 } }),
      V('Počítat vteřiny', 'clock', 100, { t: 'Blížila se. Pak už ne.', xp: 10 }),
      V('Zavřít všechna okna', 'window', 100, { t: 'I ta, která nemají sklo.', nrg: -8, calm: 5, pov: { m: 5 } })
    ],
    { nap: 1, kdy: k => k.rok === LETO && k.vchodu > 0 }
  ),
  S(
    'h_kapani',
    'noc',
    'water',
    'Taje. Celou noc něco kape a praská.',
    [
      V('Poslouchat to', 'eye', 100, { t: 'Zní to, jako když někdo odemyká.', nal: 1 }),
      V('Podložit hrnce', 'pot', 100, { t: 'Každý hraje jiný tón. Ráno je z toho polévka.', food: 12, nrg: -6 }),
      V('Zatlouct škvíry', 'hammer', 100, { t: 'Kape to jinam. K sousedům.', nrg: -10, calm: -3 }, undefined, { da: [['hrebiky', 3]] })
    ],
    { nap: -1, kdy: k => k.rok === JARO }
  )
];
