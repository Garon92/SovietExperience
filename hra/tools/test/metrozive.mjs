// POZOR, PROZRAZUJE: podzemí hlavního města. Projde všechny stanice i tunely ve spuštěné hře, z obou stran a dvěma hráči:
// jeden ví, co má dělat, druhý jen jde pořád dopředu. Ani ten nesmí umřít a oba musí projít.
// node tools/build.mjs --robot && node tools/test/metrozive.mjs [semínko] [--jen=3,7] [--bez=stanice|cesta] [--kdo=jde]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  volba = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1],
  seed = +process.argv[2] || 611,
  JEN = volba('jen')?.split(',').map(Number),
  BEZ = volba('bez') || '',
  KDO = volba('kdo');

function vStrance() {
  const G = se.G,
    M = se.T.MOS,
    cekej = ms => new Promise(r => setTimeout(r, ms)),
    az = async (f, ms, co) => {
      const t = performance.now();
      while (performance.now() - t < ms) {
        if (['level', 'news'].includes(G.ui.cur)) G.ui.close();
        const v = f();
        if (v) return v;
        await cekej(25);
      }
      throw new Error('nedočkal se: ' + co + ' · ' + [G.mode, G.lock, G.ui.cur, G.floor?.f]);
    },
    znacky = () => G.ui.scan(),
    /** Okno dočte do konce: vybere volbu podle textu, jinak poslední (odejít). */
    okno = async re => {
      await az(() => document.querySelector('.op [data-v]'), 4000, 'volby okna');
      const V = [...document.querySelectorAll('.op [data-v]:not([data-off])')],
        b = (re && V.find(b => re.test(b.textContent))) || V.at(-1),
        t = V.map(b => b.textContent.trim().slice(0, 40));
      b.click();
      for (let i = 0; i < 80 && (G.ui.cur || G.mode === 'okno'); i++) {
        document.querySelector('.op [data-e]')?.click();
        await cekej(40);
      }
      return t;
    },
    /** Kdo hlídá vestibul, s tím se hráč popere; tady jde o cestu. */
    bezBoje = async () => {
      for (let i = 0; i < 80 && (G.mode === 'boj' || G.ui.cur); i++) {
        if (G.mode === 'boj') for (const u of [...(G.F?.foes || [])]) G.F.kill(u);
        else G.ui.close();
        await cekej(60);
      }
    },
    B = () => G.city.blds.find(b => b.stanic != null),
    dovnitr = async (f, x, z) => {
      const b = B();
      G.lock = false;
      G.enterFloor(b.id, 0, f, 'zpet', { x: b.x + x, z: b.z + z, r: 0.5 });
      await cekej(60);
    };
  window.az = az;
  window.priprav = () => {
    se.S.mos.pet = 60;
    G.rizika = () => {};
    return !!B();
  };
  /** Stanice: lidé, práce, plán, nahoru, ústí; okno toho, kdo ji drží. */
  window.stanice = async s => {
    const zle = [];
    await bezBoje();
    await dovnitr(-1 - s, 30, 9);
    const q = await az(() => M.doleTed()?.s === s && M.doleTed(), 4000, 'stanice ' + s),
      b = B(),
      uvidi = async (x, z) => {
        const c = M.volnoD(q, b.x + x, b.z + z, 4);
        G.me.path = [];
        G.me.at(c[0], c[1], q.F.y);
        G.look2();
        await cekej(40);
        return znacky().map(m => m.k);
      },
      V = new Set();
    for (const [x, z] of [
      [5, 9],
      [18, 9],
      [30, 9],
      [42, 9],
      [54, 5],
      [54, 12],
      [4, 5],
      [4, 12]
    ])
      for (const k of await uvidi(x, z)) V.add(k);
    const tun = [0, 1, 2, 3].filter(i => M.tunelZ(s, i) >= 0);
    for (const k of ['mmplan', ...tun.map(i => 'mmx' + i), ...(s < 7 ? ['mmesk'] : []), ...(s === 10 ? ['mmsv'] : ['mmprace'])])
      if (!V.has(k)) zle.push('chybí značka ' + k);
    if (s !== 10) {
      const u = G.units.find(u => u.id === 'mm:kdo');
      if (!u && s !== 7) zle.push('nikdo tu není');
      if (u) {
        await uvidi(u.x - b.x + 1, u.z - b.z + 1);
        znacky()
          .find(m => m.k === 'mmm:kdo')
          .f(true);
        await az(() => G.ui.cur === 'event', 6000, 'okno stanice ' + s);
        const t = await okno();
        if (!/Jít dál/.test(t.at(-1) || '')) zle.push('okno nekončí odchodem: ' + t);
        await az(() => G.mode === 'volno' && !G.ui.cur, 4000, 'zavření okna');
      }
      const m = await az(
          () =>
            M.uzDnes?.('prace' + s)
              ? 1
              : znacky().find(m => m.k === 'mmprace') || (uvidi(Math.floor(q.F.body.prace[0]) - b.x, Math.floor(q.F.body.prace[1]) - b.z), 0),
          3000,
          'práce'
        ),
        p0 = se.S.mos.pet;
      se.S.nrg = 100;
      if (m !== 1) {
        m.f(true);
        await az(() => se.S.mos.pet > p0, 9000, 'mzda ve stanici ' + s);
        await az(() => G.ui.cur === 'event', 4000, 'okno mzdy');
        await okno();
      }
    }
    // uložit a načíst uprostřed stanice
    G.save();
    const S0 = JSON.stringify(se.S.kde);
    G.load();
    await cekej(80);
    if (M.doleTed()?.s !== s) zle.push(`po načtení jinde: ${S0} → ${G.floor?.f}`);
    return zle.join('; ');
  };
  /** Celá cesta očima hráče: z vestibulu dolů, tunelem do vedlejší stanice a eskalátorem nahoru v jiné čtvrti. */
  window.cesta = async () => {
    const b = B();
    G.enterFloor(b.id, 0, 0, 'vchod');
    // ve vestibulu může někdo být: vyřídí se a pak se jde dolů
    for (let i = 0; i < 12 && !(M.doleTed()?.s === 0); i++) {
      await cekej(500);
      await bezBoje();
      if (G.mode === 'volno' && !G.lock && !G.goalAct)
        znacky()
          .find(m => m.k === 'mmdolu')
          ?.f(true);
    }
    const q = await az(
        () => M.doleTed()?.s === 0 && !G.lock && M.doleTed(),
        9000,
        'cesta dolů · schody ' + JSON.stringify(G.floor?.down?.at) + ' hráč ' + [G.me.x, G.me.z] + ' značky ' + znacky().map(m => m.k)
      ),
      v = await window.tunel(0, true, 'vi'),
      n = await az(() => M.doleTed()?.s === 1 && !G.lock && M.doleTed(), 6000, 'druhá stanice');
    const c = M.volnoD(n, n.F.lvl.ox + 4, n.F.lvl.oz + 9, 4);
    G.me.at(c[0], c[1], n.F.y);
    G.look2();
    (await az(() => znacky().find(m => m.k === 'mmesk'), 4000, 'eskalátor nahoru')).f(true);
    await az(() => se.S.city === 'moskva#2' && !G.lock && G.mode === 'volno', 25000, 'druhá čtvrť');
    // podzemí končí s prvním snímkem nahoře
    await az(() => !M.doleTed(), 1500, 'nahoře pořád platí podzemí');
    return `dolů ${!!q}, tunel ${(v.ms / 1000).toFixed(0)} s a rány ${v.ran}, nahoře v ${se.S.city}${G.floor ? ' v domě' : ' na ulici'}`;
  };
  /** Tunel: kdo = 'vi' (dělá, co má) nebo 'jde' (jen dopředu). */
  window.tunel = async (t, odA, kdo) => {
    const S = se.S;
    delete S.mos.tun[t];
    Object.assign(S, { hp: 100, nrg: 100, torch: true, light: 90, warm: 90, food: 90, water: 90, lek: undefined });
    if (kdo === 'vi') delete S.mos.byl.dite;
    if (!M.doleTed()) await dovnitr(-1, 30, 9);
    G.lock = false;
    M.doTunelu(G, t, odA);
    let q = await az(() => M.doleTed()?.t === t && !G.lock && M.doleTed(), 6000, 'vstup do tunelu ' + t);
    const t0 = performance.now(),
      T = q.d.tt,
      hp0 = S.hp,
      zapsano = new Set();
    let ted = 0,
      pul = false,
      min = S.hp,
      ran = 0,
      last = S.hp,
      kde = 0,
      stoji = 0;
    const jdi = (m, bok = 0, run = false) => {
      if (G.goalAct || G.mode !== 'volno' || G.lock) return;
      // co nejdál dopředu, kam se dá dojít: za mezeru v chodbě se kliknout nedá
      for (let k = m; k > T.m + 0.6 || k === m; k -= 1) {
        const o = T.osa[Math.max(0, Math.min(T.osa.length - 1, Math.round(k * 2)))],
          c = M.volnoD(q, Math.floor(o[0]), Math.floor(o[1]), 3);
        if (c && G.lvl.path([G.me.x, G.me.z], c, { max: 20000 })) return void G.act([c], true, () => {}, run);
      }
    };
    while (M.doleTed() === q) {
      await cekej(50);
      if (performance.now() - t0 > 75000)
        throw new Error(
          `tunel ${t} ${kdo} od ${odA ? 'a' : 'b'}: uvázl na ${(T.kk * 100) | 0} %, ${[G.mode, G.lock, G.ui.cur, S.hp | 0, S.torch, JSON.stringify(Object.fromEntries(Object.entries(q.d).filter(([, v]) => typeof v === 'number')))]}`
        );
      if (S.hp < last) ran += last - S.hp;
      last = S.hp;
      min = Math.min(min, S.hp);
      if (S.hp <= 0) throw new Error('smrt v tunelu ' + t);
      if (G.ui.cur === 'event') {
        zapsano.add(document.querySelector('#wn .hd, #wn h2, .pri .nd')?.textContent?.slice(0, 20) || 'okno');
        await okno(kdo === 'vi' ? /Jít kus|Vzít ho|Nechat mu|Zaplatit/ : /Zaplatit|Zeptat|Zatím/);
        continue;
      }
      if (['level', 'news'].includes(G.ui.cur)) G.ui.close();
      if (G.mode === 'boj') {
        for (const u of [...G.F.foes]) G.F.kill(u);
        continue;
      }
      if (G.mode !== 'volno' || G.lock) continue;
      // v půli cesty uložit a načíst
      if (!pul && kdo === 'vi' && T.kk > 0.45) {
        pul = true;
        const g0 = G.me.px + G.me.pz;
        G.save();
        G.load();
        await cekej(120);
        const n = M.doleTed();
        if (n?.t !== t) throw new Error(`tunel ${t}: po načtení jinde (${JSON.stringify(S.kde)} → ${G.floor?.f})`);
        if (Math.abs(G.me.px + G.me.pz - g0) > 3) throw new Error(`tunel ${t}: po načtení o ${Math.abs(G.me.px + G.me.pz - g0).toFixed(1)} m vedle`);
        return window.tunelDal(n, kdo, t0, ran);
      }
      // značka musí být u hráče a dá se k ní dojít: jinak se na ni nedá kliknout
      for (const m of znacky())
        if (M.doleTed() === q && !zapsano.has(m.k)) {
          zapsano.add(m.k);
          const d = Math.hypot(m.p[0] - G.me.px, m.p[2] - G.me.pz);
          if (d > 40 || !M.kolemD(q, Math.floor(m.p[0]), Math.floor(m.p[2])).some(c => G.lvl.path([G.me.x, G.me.z], c, { near: true, max: 20000 })))
            throw new Error(`značka ${m.k} „${m.l}“ v tunelu ${t} leží ${d | 0} dlaždic od hráče a nejde k ní dojít`);
        }
      const L = znacky(),
        cil = L.find(m => m.k === (odA ? 'mmx1' : 'mmx0'));
      if (kdo === 'vi') {
        const r = rozum(q, T, L, jdi);
        if (r) continue;
      }
      if (cil) cil.f(kdo !== 'vi' || !['zaval', 'dite'].includes(T.k));
      else if (T.k === 'hudba') hudba(q, T, jdi, odA, kdo);
      else jdi(T.m + 5, 0, false);
      if (Math.abs(T.m - kde) > 0.4) ((kde = T.m), (stoji = ted));
    }
    return { ms: Math.round(performance.now() - t0), ran: Math.round(ran), min: Math.round(min), okna: [...zapsano].length };
  };
  const hudba = (q, T, jdi, odA, kdo) => {
    const F = q.F.lvl,
      x = G.me.px - F.ox;
    if (!odA || x > 40) return jdi(T.m + 5);
    const pr = kdo === 'vi' ? M.pravaChodba(q.t, q.d.kolo) : 1 + Math.floor(Math.random() * 3),
      b = T.T.dr[pr].b.at(-1);
    if (!G.goalAct) G.act([M.volnoD(q, Math.floor(F.ox + b[0] - 0.5), Math.floor(F.oz + b[1]), 2)], true, () => {});
  };
  /** Co dělá hráč, který dává pozor. Vrátí true, když zrovna nemá jít dál. */
  const rozum = (q, T, L, jdi) => {
    const S = se.S,
      d = q.d,
      me = G.me,
      stuj = () => ((me.path = []), (G.goalAct = null), true),
      vyk = () => {
        const m = L.filter(m => /^mmvy/.test(m.k)).sort(
          (a, b) => Math.hypot(a.p[0] - me.px, a.p[2] - me.pz) - Math.hypot(b.p[0] - me.px, b.p[2] - me.pz)
        )[0];
        if (m && !G.goalAct) m.f(true);
        return !!m;
      },
      ve = T.T.vyk.some(v => Math.hypot(q.F.lvl.ox + v.x + 1 - me.px, q.F.lvl.oz + v.z + 1 - me.pz) < 1.35);
    if (T.k === 'kroky') return !d.stary && T.kk > 0.2 ? stuj() : false;
    if (T.k === 'voda') return S.torch ? ((S.torch = false), G.look2(), false) : false;
    if (T.k === 'krysy') {
      const m = L.find(m => m.k === 'mmtb');
      if (m) m.f();
      return false;
    }
    if (T.k === 'zaval')
      return d.pad.length
        ? d.pad.some(k => Math.hypot(k.x - me.px, k.z - me.pz) < 1.4)
          ? (!me.path.length && jdi(T.m + 3), true)
          : stuj()
        : d.hl > 60 || (d.brzdi && d.hl > 12)
          ? ((d.brzdi = 1), stuj())
          : ((d.brzdi = 0), false);
    if (T.k === 'vlak') {
      if (d.kde != null || d.za < 4.7)
        return ve ? stuj() : ((me.path = G.goalAct && me.run ? me.path : []), G.goalAct && me.run ? 0 : (G.goalAct = null), vyk(), true);
      return false;
    }
    if (T.k === 'hlidka' && d.u) {
      const mu = Math.hypot(d.u.px - me.px, d.u.pz - me.pz);
      if (mu < 17 && (d.u.px - me.px) * (T.osa.at(-1)[0] - T.osa[0][0]) > -1) return ve ? stuj() : (vyk(), true);
      return false;
    }
    if (T.k === 'dite') {
      const m = L.find(m => m.k === 'mmdite');
      if (m && !G.goalAct) return (m.f(true), true);
      if (d.ruka && d.u && Math.hypot(d.u.px - me.px, d.u.pz - me.pz) > 5) return stuj();
      return false;
    }
    if (T.k === 'most') return d.huci || d.vitr ? stuj() : false;
    if (T.k === 'ticho' || T.k === 'tma') return false;
    return false;
  };
  /** Zbytek tunelu po načtení. */
  window.tunelDal = async (q, kdo, t0, ran) => {
    const S = se.S,
      T = q.d.tt,
      odA = !T.od;
    let last = S.hp,
      min = S.hp;
    const jdi = m => {
      const o = T.osa[Math.max(0, Math.min(T.osa.length - 1, Math.round(m * 2)))],
        c = M.volnoD(q, Math.floor(o[0]), Math.floor(o[1]), 3);
      if (c && !G.goalAct && G.mode === 'volno' && !G.lock) G.act([c], true, () => {}, false);
    };
    while (M.doleTed() === q) {
      await cekej(50);
      if (performance.now() - t0 > 110000)
        throw new Error(
          `tunel ${q.t} po načtení: uvázl na ${(T.kk * 100) | 0} %, ${[G.mode, G.lock, G.ui.cur, S.hp | 0, S.torch, JSON.stringify(Object.fromEntries(Object.entries(q.d).filter(([, v]) => typeof v === 'number')))]}`
        );
      if (S.hp < last) ran += last - S.hp;
      last = S.hp;
      min = Math.min(min, S.hp);
      if (S.hp <= 0) throw new Error('smrt v tunelu ' + q.t);
      if (G.ui.cur === 'event') {
        await okno(/Jít kus|Vzít ho|Nechat mu|Zaplatit/);
        continue;
      }
      if (['level', 'news'].includes(G.ui.cur)) G.ui.close();
      if (G.mode !== 'volno' || G.lock) continue;
      const L = znacky(),
        cil = L.find(m => m.k === (odA ? 'mmx1' : 'mmx0'));
      if (rozum(q, T, L, jdi)) continue;
      if (cil) cil.f(!['zaval', 'dite'].includes(T.k));
      else if (T.k === 'hudba') hudba(q, T, jdi, odA, kdo);
      else jdi(T.m + 5);
    }
    return { ms: Math.round(performance.now() - t0), ran: Math.round(ran), min: Math.round(min) };
  };
}
let zle = 0;
const p = await open(`file://${K}/.tmp/robot.html?auto=hornik&seed=${seed}&q=0`, { w: 900, h: 560, limit: 1500000, jenTohle: true });
try {
  await p.until('!!(window.se&&window.se.G&&window.se.G.me)', 60000);
  await p.wait(1500);
  // příjezd má svoji scénu a tu zkouší věže; tady by jen běžela přes první stanice
  await p.eval(
    `(()=>{const G=se.G;window.bezOken=1;Object.assign(se.T.MOS.mos().byl,{prijezd:1,c0:1,c1:1,c2:1,c3:1,c4:1,c5:1,c6:1});if(G.floor)G.packSeen();se.T.prestup(G,'moskva',se.S.t)})()`
  );
  await p.wait(1500);
  await p.eval(`(${vStrance})()`);
  await p.eval('se.SPD.k=3');
  if (!(await p.eval('priprav()'))) throw new Error('ve čtvrti není metro');
  if (!BEZ.includes('cesta')) {
    const r = await p.eval(`await cesta().catch(e=>'SPADLO '+e.message)`);
    if (/SPADLO/.test(r)) zle++;
    console.log('cesta: ' + r);
    await p.eval(`(()=>{const G=se.G;G.lock=false;if(G.floor)G.packSeen();if(se.S.city!=='moskva')se.T.prestup(G,'moskva',se.S.t)})()`);
    await p.wait(1200);
  }
  if (!BEZ.includes('stanice')) {
    for (let s = 0; s < 12; s++) {
      const r = await p.eval(`await stanice(${s}).catch(e=>'SPADLO '+e.message)`);
      if (r) (zle++, console.log(`stanice ${s}: ${r}`));
    }
    console.log('stanice prošlé');
  }
  for (let t = 0; t < 14; t++) {
    if (JEN && !JEN.includes(t)) continue;
    const o = [];
    for (const [odA, kdo] of KDO
      ? [[true, KDO]]
      : [
          [true, 'vi'],
          [false, 'jde'],
          [true, 'jde']
        ]) {
      const r = await p.eval(`await tunel(${t},${odA},'${kdo}').then(r=>JSON.stringify(r)).catch(e=>'SPADLO '+e.message)`);
      if (/SPADLO/.test(r)) {
        zle++;
        console.log(`tunel ${t} ${kdo} ${odA ? 'a→b' : 'b→a'}: ${r}`);
        await p.shot(`.tmp/metro_${t}_${kdo}.jpg`, { scale: 0.6 }).catch(() => {});
        await p.eval('se.G.F=null;se.G.lock=false;if(se.G.ui.cur)se.G.ui.close();se.G.mode="volno"').catch(() => {});
      } else {
        const j = JSON.parse(r);
        o.push(`${kdo}${odA ? '→' : '←'} ${(j.ms / 1000).toFixed(0)} s, rány ${j.ran}, nejmíň ${j.min}`);
      }
    }
    console.log(`tunel ${t}: ${o.join(' · ')}`);
  }
  const E = p.logs.filter(x => /error|Error/.test(x) && !/ERR_FILE|favicon/.test(x));
  if (E.length) (zle++, console.log('KONZOLE ' + E.slice(0, 5).join('\n').slice(0, 1500)));
} catch (e) {
  zle++;
  console.log('SPADLO ' + String(e).slice(0, 700));
} finally {
  await p.close();
}
console.log(zle ? `vad: ${zle}` : 'podzemí v pořádku');
process.exit(zle ? 1 : 0);
