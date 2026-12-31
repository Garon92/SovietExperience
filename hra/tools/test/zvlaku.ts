// Lidé z uvízlého vlaku: vagon u domu se vejde v každém kraji, spí v něm, kdo má, a s prvním opraveným vchodem se z něj stěhuje.
import { konec, nova, over } from './svet';
import { S } from '../../src/core/state';
import { KRAJ } from '../../src/data/kraje';
import { HLASKY, ZACATKY, rodZ } from '../../src/data/zacatky';
import { lideVeVagonu, poVlaku, prijelVlak, vagonZije, veVagonu, zVagonu, kVagonu } from '../../src/game/vagon';
import { klicOkoli, oblecDomov } from '../../src/game/okoli';
import { mista, oken, prepocti } from '../../src/game/obyvatele';
import { PROPS, propBox } from '../../src/world/props';
import { mista as mistaMesta } from '../../src/game/misto';

for (const kr of ZACATKY.find(z => z.id === 'vlak')!.kr)
  for (const sem of [3, 777, 4242]) {
    const { G } = nova(KRAJ[kr].start, sem),
      c = G.c,
      kde = `${kr}/${sem}`,
      doma = c.base.b + '/' + c.base.sec,
      o0 = oken(c);
    prijelVlak(c, { lide: true, kluk: true, slib: false });
    over(c.lidi === 6 && veVagonu(c) === 6 && mista(c) === 6, `${kde}: šest lidí má kde spát`);
    over(oken(c) === o0, `${kde}: vagon nepočítá do rozsvícených oken domu`);
    // hráč už u nich byl a je den: svítí všechna okna
    c.vagon!.vid = 1;
    S.t = Math.floor(S.t / 1440) * 1440 + 720;
    const pred = klicOkoli(c);
    oblecDomov(c, G.city);
    const p = G.city.props.find(q => q.okl === 'vagon')!,
      e = G.city.entries.find(q => q.b === c.base.b && q.sec === c.base.sec)!;
    over(p, `${kde}: vagon u domu stojí`);
    if (!p) continue;
    over(Math.hypot(p.x - e.out[0], p.z - e.out[1]) < 45, `${kde}: vagon je na dohled od dveří`);
    over(!p.box && p.sta && p.on && p.txt === 'byd6', `${kde}: vagon svítí, nejde vybrat ani uklidit`);
    over(
      kVagonu(G.city, p).some(q => (q[0] === e.out[0] && q[1] === e.out[1]) || G.city.lvl.path(e.out, q, { max: 60000 })?.length),
      `${kde}: k vagonu se dá dojít`
    );
    over(
      mistaMesta(G).some(q => q.id === 'vagon' && /6 lidí/.test(q.t || '')),
      `${kde}: vagon je v plánu města`
    );
    // vedle něj nesmí nic stát v něm
    const b = propBox(p);
    const vNem = G.city.props.filter(q => {
      if (q === p || q.off || q.mal || !PROPS[q.k].solid) return false;
      const a = propBox(q);
      return a.x < b.x + b.w && a.x + a.w > b.x && a.z < b.z + b.h && a.z + a.h > b.z;
    });
    over(!vNem.length, `${kde}: vagon stojí v ${vNem.map(q => q.k + (q.okl ? '/' + q.okl : ''))}`);
    // bez opraveného vchodu se nikdo nestěhuje
    over(!zVagonu(c) && veVagonu(c) === 6 && !poVlaku(c, doma).lucerna, `${kde}: bez vchodu zůstanou`);
    const h = (c.houses[doma] ||= {} as any);
    h.el = h.top = 1;
    prepocti(G);
    const vejde = mista({ ...c, vagon: undefined }),
      slo = zVagonu(c, doma);
    over(slo === Math.min(6, vejde) && veVagonu(c) === 6 - slo, `${kde}: stěhuje se jich, kolik se vejde`);
    over(c.lidi === 6 && oken(c) > o0, `${kde}: světla se přestěhovala do domu`);
    over(klicOkoli(c) !== pred && vagonZije(c), `${kde}: ten den tu vagon ještě stojí a už je to na něm vidět`);
    const po = poVlaku(c, doma);
    over(po.lucerna && po.krida && !poVlaku(c, doma + '0').krida, `${kde}: na chodbě je po nich památka`);
    S.t += 1440;
    over(vagonZije(c) === !!c.vagon!.n, `${kde}: v prázdném vagonu druhý den nikdo nežije`);
  }

// čtyři podoby příjezdu: kdo dojel, o tom hráč ví
for (const lide of [true, false])
  for (const kluk of [true, false]) {
    const { G } = nova('vorkuta', 5),
      t = prijelVlak(G.c, { lide, kluk, slib: true }) || '',
      n = (lide ? 5 : 0) + (kluk ? 1 : 0),
      kde = `lidé ${lide}, kluk ${kluk}`;
    over((G.c.lidi || 0) === n && veVagonu(G.c) === n, `${kde}: počet`);
    over(!!t === !!n && /Míša|lucern/.test(t) === kluk && /pět/.test(t) === lide, `${kde}: zpráva „${t}“`);
    if (!n) continue;
    over(!/[{|}]|undefined/.test(lideVeVagonu(G.c)), `${kde}: věta v plánu`);
    // kdo z vagonu odejde jinam, nenastěhoval se
    G.c.lidi = n - 1;
    over(!zVagonu(G.c) && veVagonu(G.c) === n - 1 && !G.c.vagon!.dum, `${kde}: odchod není stěhování`);
  }
over(HLASKY.uci_kluk && rodZ(HLASKY.uci_kluk, true), 'po návratu kluka ví učitelka, že je zpátky');
konec();
