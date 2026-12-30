// Vlak jako domov: koupit vagony, nastoupit, jet, uložit a načíst za jízdy, vyspat se, uvařit, ubránit se a vystoupit.
// Po každé přestavbě musí krajina i koleje za okny dál ubíhat, z kteréhokoliv vagonu se dá rovnou vystoupit a parta jde řídit na dálku.
// node tools/build.mjs --robot && node tools/test/vlak.mjs [cesta|doma|noc|trat|lide|nadrazi]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  JEN = process.argv.slice(2).filter(a => /^[a-z]+$/.test(a));

/** Běží ve stránce. */
function vStrance(co) {
  const G = se.G,
    chyby = [],
    ok = (p, t) => p || chyby.push(t),
    cekej = ms => new Promise(r => setTimeout(r, ms)),
    az = async (f, ms, t) => {
      const od = performance.now();
      while (performance.now() - od < ms) {
        if (['level', 'news'].includes(G.ui.cur)) G.ui.close();
        const v = f();
        if (v) return v;
        await cekej(25);
      }
      throw new Error(t + ' · ' + stav());
    },
    stav = () =>
      JSON.stringify({
        m: se.S.city,
        t: Math.round(se.S.t),
        mod: G.mode,
        okno: G.ui.cur || '',
        zamek: G.lock,
        j: se.S.vlak?.j || 0,
        v: se.T.vlakVen()?.v
      }),
    klik = s => {
      const b = document.querySelector(s);
      if (!b || b.disabled) throw new Error(`${s} ${b ? 'nejde: ' + b.dataset.tip : 'chybí'} · ${stav()}`);
      b.click();
    },
    vlak = () => se.S.auta.find(a => a.id === 'vt'),
    // vagon se napřed ukáže v soupravě na zkoušku a teprve druhým tlačítkem se koupí
    kup = v => {
      if (!document.querySelector('.vgn [data-nab=vag].on')) klik('.vgn [data-nab=vag]');
      klik(`.vgn [data-zk="vag:${v}"]`);
      klik('.vgn [data-pripoj]');
    },
    /** Namontuje první díl, na který se dá dosáhnout. */
    namontuj = () => {
      for (let i = 0; i < document.querySelectorAll('.vgn [data-ms]').length; i++) {
        document.querySelectorAll('.vgn [data-ms]')[i].click();
        const b = document.querySelector('.vgn [data-mon]:not([disabled])');
        if (b) return (b.click(), true);
      }
      return false;
    },
    /** Ubíhají za okny koleje? Kus krajiny pod vlakem musí být ve scéně a za chvíli jinde. */
    ubiha = async kdy => {
      const kde = () => {
          const V = se.T.vlakVen(),
            x = V && V.root.parent === G.e.scene ? [...V.L.entries()].sort((a, b) => a[0] - b[0]) : [];
          return x.map(([k, d]) => [k, (d.g || d.root || d).position.x]);
        },
        a = kde(),
        s = se.T.vlakVen()?.s;
      await cekej(500);
      const b = new Map(kde()),
        posun = a.filter(([k]) => b.has(k)).map(([k, x]) => Math.abs(b.get(k) - x));
      ok(
        a.length > 3 && posun.length && Math.min(...posun) > 0.5,
        `${kdy}: koleje za okny stojí (${a.length} kusů, posun ${posun.map(q => q.toFixed(1)).slice(0, 4)}, ujeto ${(se.T.vlakVen()?.s - s).toFixed(1)})`
      );
    },
    volno = () => G.mode === 'volno' && !G.lock && !G.ui.cur,
    /** Pustí jízdu až na konec. Když někdo z party cestou něco chce, vybere poslední možnost a jede dál. */
    dojed = async kam => {
      klik('#vjz [data-co=dojed]');
      await az(
        () => {
          if (volno() && !se.S.vlak.j) return true;
          if (G.ui.cur === 'event')
            (document.querySelector('.op [data-e]') || [...document.querySelectorAll('.op [data-v]:not([data-off])')].pop())?.click();
          // po přerušené jízdě se doveze zbytek; za okny se mezitím dál jede
          else if (volno()) document.querySelector('#vjz [data-co=dojed]')?.click();
          return false;
        },
        45000,
        'nedojel ' + kam
      );
    },
    nastup = async () => {
      se.T.vagony(G.ui, vlak());
      klik('.vgn [data-nast]');
      await az(() => volno() && se.T.vlakVen(), 8000, 'nenastoupil');
    },
    vyraz = async () => {
      const L = se.T.kolejeZ();
      G.ui.cmd('map');
      await az(() => document.querySelector('.wm, [data-uvn], #wn'), 4000, 'mapa');
      for (const k of L) {
        G.ui.wmPick(k);
        const b = document.querySelector('[data-jed]');
        if (b && !b.disabled) {
          b.click();
          await az(() => se.S.vlak?.j, 5000, 'nevyjel');
          return k;
        }
      }
      throw new Error('nikam to nejde');
    };
  return (async () => {
    window.bezOken = 1;
    const S = se.S;
    S.goals.uvod = 1;
    delete S.uvod;
    S.rub = 60000;
    S.lvl = 30;
    S.pts = 0;
    S.hp = 999;
    S.stats.prihody = 5;
    (S.auta ||= []).push({ id: 'vt', t: 'vlak', kde: S.city, st: 90, nak: [{i:'uhli',n:60},{i:'ropa',n:60},{i:'tusonka',n:30},{i:'voda',n:20}], up: [] }); // prettier-ignore
    for (let i = 0; i < 2; i++) S.parta.push(G.novyCrew(null));
    const doma = S.city,
      sklad = S.store,
      kusu = () => vlak().nak.reduce((a, s) => a + (s.n || 1), 0);
    se.T.vagony(G.ui, vlak());
    klik('.vgn [data-zk="vag:sluzba"]');
    ok(!vlak().vag?.length && S.rub === 60000, 'náhled vagonu se rovnou koupil');
    klik('.vgn [data-nic]');
    ok(!document.querySelector('.vgn [data-pripoj]') && S.rub === 60000, 'zavřený náhled zůstal');
    for (const v of ['sluzba', 'spaci', 'jidelni']) kup(v);
    ok(vlak().vag.join() === 'sluzba,spaci,jidelni' && S.rub === 60000 - 1100 - 3200 - 3800, 'cena vagonů nesedí: ' + S.rub);
    G.ui.close();
    await nastup();
    ok(S.city === doma + '~vlak' && S.store === vlak().nak, 'uvnitř není sklad vlaku');
    ok(S.cities[doma].sklad === sklad, 'domácí sklad se ztratil');
    ok(!Object.keys(S.cities).includes(S.city), 'vlak se ukládá dvakrát');
    if (co === 'cesta') {
      const cil = await vyraz();
      await az(() => se.T.vlakVen().v > 5, 9000, 'nerozjel se');
      S.vlak.j.ud = [];
      const t = S.t;
      await cekej(1500);
      ok(S.t > t, 'za jízdy neběží čas');
      G.exit();
      ok(!G.lock && S.city.endsWith('~vlak'), 'za jízdy se dalo vystoupit');
      // uložit a načíst
      G.save();
      const j = JSON.stringify(S.vlak.j),
        n = kusu();
      se.T.znovu();
      await az(() => volno() && se.T.vlakVen(), 9000, 'po načtení není ve vlaku');
      ok(JSON.stringify(se.S.vlak.j) === j, 'po načtení jede jinam');
      ok(se.S.store === vlak().nak && Math.abs(kusu() - n) <= 1, 'po načtení nesedí náklad');
      await az(() => se.T.vlakVen().v > 5, 9000, 'po načtení nejede');
      await dojed('do cíle');
      ok(se.S.city === cil + '~vlak' && vlak().kde === cil, 'dojel jinam');
      await az(() => document.querySelector('#vjz [data-co=ven]'), 3000, 'lišta u nástupiště');
      klik('#vjz [data-co=ven]');
      await az(() => se.S.city === cil && !G.lock && G.mode !== 'boj', 12000, 'nevystoupil');
      // pruh nahoře zmizí s dalším snímkem
      await az(() => !document.querySelector('#vjz'), 1500, 'po vystoupení zůstal pruh vlaku');
      ok(!se.S.vlak && !se.T.vlakVen(), 'po vystoupení zůstal kus vlaku');
      ok(G.vozy.L.get('vt'), 'vlak nestojí ve stanici');
      // a zpátky dovnitř
      await az(volno, 5000, 'okno v cíli');
      await nastup();
      ok(se.S.city === cil + '~vlak', 'podruhé nenastoupil');
    }
    if (co === 'doma') {
      const F = () => G.floor,
        vagonu = () => vlak().vag.length;
      G.ui.cmd('base');
      ok(document.querySelector('.vgn'), 'klávesa H neukáže vagony');
      kup('nakladni');
      kup('radio');
      ok(vagonu() === 5, 'vagon se ve vlaku nepřipojil');
      // pátý vagon má podlahu, po které se dá jít
      ok(F().lvl.in(10 + 14 * 4 + 5, 11), 'přikoupený vagon ve vlaku nestojí');
      const veci = F().puts.length;
      klik('[data-od="1"]');
      klik('[data-ven]');
      ok(vagonu() === 5, 'odpojil bez ptaní');
      klik('[data-ven]');
      ok(vagonu() === 4 && !vlak().vag.includes('spaci'), 'vagon se neodpojil');
      ok(F().puts.length < veci, 'věci z prodaného vagonu zůstaly');
      const mimo = F().puts.filter(p => !F().lvl.in(Math.floor(p.x), Math.floor(p.z)));
      ok(!mimo.length, 'věci mimo vlak: ' + mimo.map(p => p.k));
      kup('spaci');
      // přesun, přípřež a nátěr celého vlaku
      const rada = vlak().vag.join();
      klik('[data-od="1"]');
      klik('[data-po="1"]');
      ok(vlak().vag.join() !== rada && vagonu() === 5, 'vagon se neposunul');
      klik('[data-nab=lok]');
      klik('[data-zk="lok:motorova"]');
      ok(!vlak().lok?.length, 'náhled lokomotivy se rovnou koupil');
      klik('[data-pripoj]');
      ok(vlak().lok?.length === 1, 'lokomotiva se nepřipojila, zbylo ' + S.rub);
      klik('[data-zal=nater]');
      klik('[data-nat=tajga]');
      klik('[data-natri]');
      ok(vlak().up.includes('n:tajga'), 'vlak se nenatřel: ' + (document.querySelector('.tun .dol')?.textContent || 'okno není') + ' ' + S.rub);
      G.ui.close();
      ok(G.isHome(), 've vlaku není doma');
      // spánek
      S.nrg = 10;
      S.t = Math.floor(S.t / 1440) * 1440 + 22 * 60;
      const t = S.t;
      G.sleep(8);
      await az(() => volno() && S.t > t + 400, 30000, 'neprobudil se');
      ok(S.nrg > 80, 'nevyspal se: ' + S.nrg);
      // vaření z nákladu a zařizování
      const V = G.ui.scan ? F().puts.map(p => p.k) : [];
      ok(
        ['kamna', 'samovar', 'palanda'].some(k => V.includes(k)),
        'vlak je prázdný'
      );
      for (const k of ['craft', 'crew', 'map', 'inv', 'power', 'time', 'journal', 'char']) {
        G.ui.cmd(k);
        await cekej(350);
        G.ui.close();
      }
      await az(volno, 5000, 'okna se nezavřela');
      G.exit();
      await az(() => S.city === doma && !G.lock, 9000, 'nevystoupil');
      ok(S.store === sklad, 'doma není původní sklad');
    }
    if (co === 'okoli') {
      // co se uvnitř koupí, to se hned přestaví, a krajina kolem musí ubíhat dál
      const F = () => G.floor;
      for (const [i, n] of [['soucastky', 20], ['ocel', 30], ['srot', 30]]) vlak().nak.push({ i, n }); // prettier-ignore
      G.ui.cmd('base');
      kup('nakladni');
      klik('[data-nab=lok]');
      klik('[data-zk="lok:motorova"]');
      klik('[data-pripoj]');
      klik('[data-zal=vybava]');
      const pred = vlak().up.length;
      namontuj();
      ok(vlak().up.length > pred, 'díl se nenamontoval');
      klik('[data-zal=nater]');
      klik('[data-nat=tajga]');
      klik('[data-natri]');
      G.ui.close();
      await az(volno, 5000, 'okno vlaku');
      const cil = await vyraz();
      S.vlak.j.ud = [];
      await az(() => se.T.vlakVen()?.v > 5, 12000, 'nerozjel se');
      await ubiha('po přestavbě ve stanici');
      // do kteréhokoliv vagonu se dá skočit rovnou z lišty
      for (const i of [3, 0]) {
        klik(`#vjz [data-v="${i}"]`);
        await az(() => !G.lock && Math.floor((G.me.x - 10) / 14) === i, 3000, `do vagonu ${i} se nedá skočit`);
        await ubiha('ve vagonu ' + i);
      }
      // výměna, která se dá udělat za jízdy, nesmí okolí zastavit
      G.ui.cmd('base');
      klik('[data-zal=vybava]');
      namontuj();
      G.ui.close();
      await az(() => se.T.vlakVen()?.v > 5, 9000, 'po výměně za jízdy se nerozjel');
      await ubiha('po výměně za jízdy');
      // uložené místo v přechodu mezi vozy, kde teď stojí stěna: hráč se probudí vedle, ne ve zdi
      G.save();
      S.kde = { ...S.kde, x: 10 + 12, z: 10 };
      const kde = JSON.parse(JSON.stringify(S.kde));
      se.T.znovu(kde);
      await az(() => volno() && se.T.vlakVen(), 9000, 'po načtení není ve vlaku');
      ok(F().lvl.free(G.me.x, G.me.z), 'po načtení stojí ve zdi');
      await az(() => se.T.vlakVen()?.v > 5, 9000, 'po načtení nejede');
      await ubiha('po načtení');
      await dojed('do cíle');
      // z posledního vagonu se vystoupí hned, bez chůze celým vlakem
      klik('#vjz [data-v="3"]');
      await az(() => volno() && G.me.x > 50, 3000, 'poslední vagon');
      klik('#vjz [data-co=ven]');
      await az(() => se.S.city === cil && !G.lock, 6000, 'z posledního vagonu se nedá rovnou vystoupit');
    }
    if (co === 'lide') {
      // kdo jede se mnou, kdo je doma a jak se to dá změnit na dálku
      const doma2 = () => S.cities[doma].crew;
      S.parta.length = 1;
      for (let i = 0; i < 2; i++) doma2().push(G.novyCrew(null));
      // lišta se kreslí s dalším snímkem
      await az(() => document.querySelector('#vjz [data-co=posadka]'), 8000, 've vlaku chybí lišta s posádkou');
      klik('#vjz [data-co=posadka]');
      ok(document.querySelectorAll('.vgn .psk[data-id], .vgn [data-domu]').length === 1, 'v posádce není vidět, kdo jede');
      const kdo = S.parta[0].id,
        n = S.parta.length,
        d = doma2().length;
      klik(`[data-domu="${kdo}"]`);
      ok(S.parta.length === n, 'poslal domů bez ptaní');
      klik(`[data-domu="${kdo}"]`);
      ok(S.parta.length === n - 1 && doma2().some(q => q.id === kdo), `na dálku domů: v partě ${S.parta.length}, doma ${doma2().length} z ${d + 1}`);
      klik(`[data-vzit="${kdo}"]`);
      ok(S.parta.some(q => q.id === kdo) && !doma2().some(q => q.id === kdo), 'z domova si ho nevzal');
      klik(`[data-mluv="${kdo}"]`);
      ok(!document.querySelector('.vgn') && G.ui.cur, 'okno rozhovoru se neotevřelo');
      klik('#wn .zpt');
      ok(document.querySelector('.vgn [data-domu]'), 'z rozhovoru se nevrátil do posádky');
      G.ui.close();
      await az(volno, 4000, 'okna se nezavřela');
      // za jízdy a daleko od domova se dá poslat domů taky, přibrat z domova ne
      await vyraz();
      S.vlak.j.ud = [];
      await az(() => se.T.vlakVen()?.v > 5, 12000, 'nerozjel se');
      klik('#vjz [data-co=posadka]');
      klik(`[data-domu="${kdo}"]`);
      klik(`[data-domu="${kdo}"]`);
      ok(!S.parta.some(q => q.id === kdo) && doma2().some(q => q.id === kdo), 'za jízdy ho domů neposlal');
      ok(document.querySelector(`[data-vzit="${kdo}"]`)?.disabled !== false, 'za jízdy se dá přibrat někdo z domova');
      G.ui.close();
      await ubiha('po změně party');
    }
    if (co === 'nadrazi') {
      // jedno místo na všechno kolem kolejí; nic neodjede, dokud se na mapě nepotvrdí cíl
      G.exit();
      await az(() => S.city === doma && !G.lock, 9000, 'nevystoupil');
      const t = S.t,
        kde = () => [S.city, vlak().kde, S.vlak?.j ? 'jede' : 'stojí', S.t - t > 3 ? 'čas běží' : ''].join(),
        klid = kde();
      G.ui.nadrazi();
      ok(document.querySelector('.nadr'), 'okno nádraží');
      for (const s of ['[data-moje]', '[data-stroj=drezina]', '[data-stroj=parni]', '[data-odj]', '[data-smer]', '[data-moje=vt]']) {
        const b = document.querySelector('.nadr ' + s);
        b?.click();
        ok(document.querySelector('.nadr') && kde() === klid, `klik na ${s} něco rozjel: ${kde()}`);
      }
      for (const o of ['vagony', 'naklad', 'vybava', 'nater']) {
        klik(`.nadr [data-okno=${o}]`);
        ok(document.querySelector('.vgn') && kde() === klid, `${o} z nádraží: ${kde()}`);
        klik('#wn .zpt');
        ok(document.querySelector('.nadr'), `z okna ${o} se nevrátil na nádraží`);
      }
      klik('.nadr [data-jet]');
      await az(() => G.ui.cur === 'map' && !document.querySelector('.nadr'), 4000, 'mapa z nádraží');
      ok(kde() === klid, 'Vyrazit rovnou odjelo: ' + kde());
      G.ui.close();
      // polámaný stroj jede krokem a rozbitá lokomotiva navíc se jen veze: nádraží ani mapa kvůli tomu nic nezakážou
      for (const [hl, pr] of [
        [3, 90],
        [90, 3]
      ]) {
        const a = vlak(),
          [st, lok] = [a.st, a.lok];
        ((a.st = hl), (a.lok = [{ t: 'parni', st: pr }]));
        G.ui.nadrazi();
        klik('.nadr [data-jet]');
        await az(() => G.ui.cur === 'map' && !document.querySelector('.nadr'), 4000, `mapa se stroji ${hl} a ${pr} %`);
        ok(
          se.T.kolejeZ().some(k => (G.ui.wmPick(k), document.querySelector('[data-jed]:not([disabled])'))),
          `se stroji ${hl} a ${pr} % mapa nikam nepustí`
        );
        G.ui.close();
        ((a.st = st), (a.lok = lok));
      }
      // druhý stroj se koupí na zkoušku a zůstane stát u nádraží
      const rub = S.rub;
      G.ui.nadrazi(false, 'drezina');
      const b = document.querySelector('.nadr [data-koup]:not([disabled])');
      if (b) {
        b.click();
        const n = S.auta.at(-1);
        ok(
          n.t === 'drezina' && !n.vrak && n.kde === doma && S.rub < rub && kde() === klid,
          `koupená drezína nestojí u nádraží: ${JSON.stringify([n, S.rub - rub, kde(), klid])}`
        );
      }
      G.ui.close();
    }
    if (co === 'noc') {
      S.t = Math.floor(S.t / 1440) * 1440 + 21 * 60;
      await vyraz();
      S.vlak.j.ud = [[0.02, 'prepad']];
      await az(() => G.ui.cur === 'event', 20000, 'nikdo nepřišel');
      ok(se.T.vlakVen().v < 0.3, 'při přepadení vlak jede');
      const b = [...document.querySelectorAll('.op [data-v]:not([data-off])')];
      // bojovat; když to neumí, tak první možnost
      (b.find(q => /[Bb]ojovat|[Bb]ránit|[Zz]braň|[Uu]bránit/.test(q.textContent)) || b[0]).click();
      await az(() => document.querySelector('.op [data-e]')?.click() || G.F, 9000, 'boj nezačal');
      const kdy = performance.now();
      while (performance.now() - kdy < 40000 && !(volno() && !G.F)) {
        document.querySelector('.op [data-e]')?.click();
        if (G.F) for (const u of G.units) if (u.side === 'zly') u.hp = Math.min(u.hp, 1);
        if (G.F && !G.F.sam) document.querySelector('[data-a=sam]')?.click();
        await cekej(120);
      }
      ok(volno(), 'boj neskončil · ' + stav());
      ok(S.vlak && G.floor, 'po boji není ve vlaku');
      await az(() => se.T.vlakVen().v > 3, 9000, 'po boji se nerozjel');
      // smrt ve vlaku: probudí se zase v něm
      S.vlak.j.ud = [];
      G.me.st = 'mrtvy';
      S.hp = 50;
      G.revive();
      await cekej(600);
      ok(S.vlak && G.floor && S.city.endsWith('~vlak'), 'po smrti není ve vlaku');
      await az(() => se.T.vlakVen().v > 3, 9000, 'po smrti se nerozjel');
    }
    if (co === 'trat') {
      // zastávka na trati: zabrzdit u ní, vystoupit, opravit ji, jet dál a dostat zaplaceno
      const Z = se.T.zast,
        K = se.cesta.koleje,
        foto = n => window.foto?.(n);
      let kam = '';
      for (const m of K.sousedi(doma)) {
        const k = K.klicTrati(doma, m);
        if (Z.naUseku(doma, m).length && !S.trate?.includes(k)) (S.trate ||= []).push(k);
        if (!kam && Z.naUseku(doma, m).length) kam = m;
      }
      ok(kam, 'z domova nevede úsek se zastávkou');
      G.ui.map('zeme', kam);
      await az(() => document.querySelector('[data-jed]:not([disabled])'), 6000, 'nedá se vyrazit do ' + kam);
      await foto('karta');
      klik('[data-jed]');
      await az(() => S.vlak?.j, 6000, 'nevyjel');
      S.vlak.j.ud = [];
      await az(() => document.querySelector('#vjz [data-co=stuj]') && se.T.vlakVen().v > 5, 9000, 'v liště není Zastavit');
      const cil0 = S.vlak.j.kam,
        t1 = S.vlak.j.t1;
      klik('#vjz [data-co=stuj]');
      ok(S.vlak.j.puv && Z.jeZast(S.vlak.j.kam), 'nezačal brzdit');
      await cekej(300);
      klik('#vjz [data-co=stuj]');
      ok(!S.vlak.j.puv && S.vlak.j.kam === cil0 && S.vlak.j.t1 === t1, 'zrušené zastavení nevrátilo cestu');
      await cekej(300);
      klik('#vjz [data-co=stuj]');
      const z = S.vlak.j.kam;
      await foto('brzdi');
      await dojed('k zastávce');
      ok(S.city === z + '~vlak' && vlak().kde === z, 'zastavil jinde');
      ok(vlak().dal?.kam === cil0, 'zapomněl, kam jel');
      ok(S.vst?.id === z, 'stojící vlak nikoho neláká');
      await cekej(1500);
      await foto('stoji');
      G.exit();
      await az(() => S.city === z && !G.lock && G.mode !== 'boj', 12000, 'nevystoupil na trati');
      ok(G.vozy.L.get('vt'), 'vlak na trati nestojí');
      await cekej(900);
      await foto('venku');
      const o = G.city.oprava;
      ok(o, 'není co opravit');
      G.street.forEach(u => u.side === 'zly' && (u.st = 'mrtvy'));
      // tady se zkouší oprava trati: kdo by se v noci připletl, ten do toho nemluví
      G.fight = async () => {};
      const c = Z.zastM(z);
      for (const [i, n] of Z.chybiZ(c)) vlak().nak.push({ i, n });
      G.naUlici([Math.round(o[0]), Math.round(o[2]) - 3], 0);
      await cekej(500);
      se.T.zastavkaOkno(G.ui);
      await cekej(300);
      await foto('okno');
      const pred = G.city.props.length;
      klik('.pop button.bt, [data-pop] button.bt, .zsp + button');
      await az(() => S.zast?.[z] && !G.lock, 15000, 'neopravil');
      await cekej(2500);
      await foto('opravena');
      ok(G.city.zt?.startsWith?.('1'), 'místo se po opravě nepřestavělo');
      void pred;
      await az(volno, 15000, 'po opravě okno');
      await nastup();
      ok(Z.opravenaZ(z), 'oprava se neuložila');
      await az(() => document.querySelector('#vjz [data-co=mapa]'), 3000, 'lišta po nastoupení');
      klik('#vjz [data-co=mapa]');
      await az(
        () => document.querySelector('[data-jed]:not([disabled])'),
        6000,
        'nedá se jet dál: ' +
          [...document.querySelectorAll('.cesp .neb, .cesp [data-jed], .cesp h3')].map(e => e.textContent + '/' + (e.dataset.tip || '')).join(' · ')
      );
      await foto('mapa');
      klik('[data-jed]');
      await az(() => S.vlak?.j, 6000, 'nejel dál');
      S.vlak.j.ud = [];
      ok(S.vlak.j.kam === cil0, 'dál jede jinam');
      ok(!S.vst, 'vlak už jede a pořád na něj někdo čeká');
      await az(() => se.T.vlakVen().v > 5, 9000, 'nerozjel se dál');
      await dojed('dál');
      ok(S.city === cil0 + '~vlak', 'dojel jinam než měl');
    }
    return JSON.stringify({ chyby, stav: stav() });
  })();
}
const CASTI = ['cesta', 'doma', 'noc', 'trat', 'okoli', 'lide', 'nadrazi'];
const jeden = async co => {
  const p = await open(`file://${path.join(K, '.tmp/robot.html')}?auto=hornik&seed=777&kraj=sever&q=0`, { w: 1200, h: 720 });
  try {
    await p.until('!!(window.se&&se.G&&se.G.me&&!se.G.lock)', 40000);
    let bezi = true;
    // FOTO=1: ukládá obrázky klíčových chvil do .tmp/trat-*.png
    if (process.env.FOTO) {
      await p.eval('window.foto=n=>new Promise(r=>{window.__f=n;window.__r=r});1');
      (async () => {
        while (bezi) {
          const n = await p.eval('window.__f||""').catch(() => '');
          if (n) {
            await p.shot(path.join(K, `.tmp/trat-${n}.png`), { scale: 0.6 }).catch(() => 0);
            await p.eval('window.__f="";window.__r();1').catch(() => 0);
          } else await new Promise(r => setTimeout(r, 120));
        }
      })();
    }
    const { chyby, stav } = JSON.parse(await p.eval(`await (${vStrance})('${co}')`));
    chyby.push(...p.logs.filter(l => /rror/.test(l)).slice(0, 4));
    console.log(chyby.length ? `NE ${co}: ${chyby.join(' | ')} · ${stav}` : `ok ${co}`);
    bezi = false;
    return chyby.length;
  } catch (e) {
    console.log(
      `NE ${co}: ${String(e.message || e).slice(0, 700)}\n${p.logs
        .filter(l => /rror/.test(l))
        .slice(0, 4)
        .join('\n')
        .slice(0, 800)}`
    );
    return 1;
  } finally {
    await p.close();
  }
};
const r = await Promise.all(CASTI.filter(c => !JEN.length || JEN.includes(c)).map(jeden));
if (r.some(Boolean)) process.exit(1);
