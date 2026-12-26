// Vlak jako domov: koupit vagony, nastoupit, jet, uložit a načíst za jízdy, vyspat se, uvařit, ubránit se a vystoupit.
// node tools/build.mjs --robot && node tools/test/vlak.mjs [cesta|doma|noc]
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
    volno = () => G.mode === 'volno' && !G.lock && !G.ui.cur,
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
    for (const v of ['sluzba', 'spaci', 'jidelni']) klik(`[data-pr=${v}]`);
    ok(S.rub === 60000 - 1100 - 3200 - 3800, 'cena vagonů nesedí');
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
      klik('#vjz [data-co=dojed]');
      await az(() => volno() && !se.S.vlak.j, 45000, 'nedojel');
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
      klik('[data-pr=nakladni]');
      klik('[data-pr=radio]');
      ok(vagonu() === 5, 'vagon se ve vlaku nepřipojil');
      const veci = F().puts.length;
      klik('[data-od="1"]');
      ok(vagonu() === 5, 'odpojil bez ptaní');
      klik('[data-od="1"]');
      ok(vagonu() === 4 && !vlak().vag.includes('spaci'), 'vagon se neodpojil');
      ok(F().puts.length < veci, 'věci z prodaného vagonu zůstaly');
      const mimo = F().puts.filter(p => !F().lvl.in(Math.floor(p.x), Math.floor(p.z)));
      ok(!mimo.length, 'věci mimo vlak: ' + mimo.map(p => p.k));
      klik('[data-pr=spaci]');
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
    return JSON.stringify({ chyby, stav: stav() });
  })();
}
const jeden = async co => {
  const p = await open(`file://${path.join(K, '.tmp/robot.html')}?auto=hornik&seed=777&kraj=sever&q=0`, { w: 1200, h: 720 });
  try {
    await p.until('!!(window.se&&se.G&&se.G.me&&!se.G.lock)', 40000);
    const { chyby, stav } = JSON.parse(await p.eval(`await (${vStrance})('${co}')`));
    chyby.push(...p.logs.filter(l => /rror/.test(l)).slice(0, 4));
    console.log(chyby.length ? `NE ${co}: ${chyby.join(' | ')} · ${stav}` : `ok ${co}`);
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
const r = await Promise.all(['cesta', 'doma', 'noc'].filter(c => !JEN.length || JEN.includes(c)).map(jeden));
if (r.some(Boolean)) process.exit(1);
