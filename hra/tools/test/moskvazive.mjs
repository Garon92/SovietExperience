// POZOR, PROZRAZUJE: řešení překážek v hlavním městě. Projde všech sedm věží v náhodném pořadí a s náhodnými spojenci.
// node tools/build.mjs --robot && node tools/test/moskvazive.mjs [semínko…] [--veze=6,3] [--jak=boj] [--sila=8]
// Se silou se nebojuje naoko: hráč dané úrovně má obvyklou výbavu a každý souboj za něj opravdu odehraje robot.
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  volba = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1],
  VEZE = volba('veze')?.split(',').map(Number),
  SEM = process.argv.slice(2).map(Number).filter(Boolean);
if (!SEM.length) SEM.push(511, 512);

/** Běží ve stránce: jedna věž odspodu až po maják. */
function vStrance() {
  const G = se.G,
    M = se.T.MOS,
    cekej = ms => new Promise(r => setTimeout(r, ms)),
    az = async (f, ms = 15000, co = '') => {
      const t = performance.now();
      while (performance.now() - t < ms) {
        // nová úroveň se hlásí oknem kdykoli; hráč ho zavře a jde dál
        if (['level', 'news'].includes(G.ui.cur)) G.ui.close();
        const v = f();
        if (v) return v;
        await cekej(20);
      }
      throw new Error('nedočkal se: ' + co);
    },
    zn = k => G.ui.scan().find(m => m.k === k),
    zmackni = async (k, jen) => {
      const m = await az(() => zn(k), 6000, 'značka ' + k + ' mezi ' + G.ui.scan().map(m => m.k));
      if (jen) return m;
      G.goalAct = null;
      m.f(true);
    },
    volba = async re => {
      const b = await az(
        () => [...document.querySelectorAll('.op [data-v]:not([data-off])')].find(b => re.test(b.textContent)),
        7000,
        'volba ' + re + ' · ' + document.querySelector('#wn')?.textContent.slice(0, 200)
      );
      b.click();
      await cekej(60);
      const d = await az(() => document.querySelector('.op [data-e]') || !document.querySelector('.op'), 6000, 'pokračování');
      if (d !== true) d.click();
      await cekej(40);
    },
    dej = (i, n) => se.S.inv.push({ i, n }),
    k = (q, x, z) => {
      for (let d = 1; d < 5; d++)
        for (let a = -d; a <= d; a++)
          for (let e = -d; e <= d; e++) if (q.F.lvl.free(x + a, z + e) && !G.occu(x + a, z + e)) return (G.me.at(x + a, z + e, q.F.y), G.look2());
    },
    osoba = async (q, id) => {
      const u = await az(() => G.units.find(u => u.id.endsWith(':' + id)), 4000, 'člověk ' + id);
      k(q, u.x, u.z);
      (await az(() => zn('m' + u.id), 5000, 'značka člověka ' + id)).f(true);
    },
    zavri = async () => {
      for (let i = 0; i < 60 && (G.ui.cur || G.mode === 'okno'); i++) {
        const b = document.querySelector('.op [data-e]') || document.querySelector('.op [data-v]:not([data-off])');
        if (b) b.click();
        else G.ui.close();
        await cekej(50);
      }
    },
    zabij = async () => {
      await cekej(500);
      if (window.SILA) {
        await az(() => G.mode === 'boj', 6000, 'začátek boje');
        const L = window.lab,
          kdo = G.F.foes.map(u => u.foe.id).join('+'),
          kol0 = performance.now();
        let mrtev = false;
        const bol = G.hurt;
        G.hurt = (n, s) => (n >= se.S.hp && (mrtev = true), window.OPRAVDU(Math.min(n, Math.max(0, se.S.hp - 1)), s));
        L.SPD.sim = true;
        L.SPD.k = 60;
        L.nastavStyl('opatrny');
        const kol = () => G.F?.round || 0;
        let R = 0;
        const hl = setInterval(() => (R = Math.max(R, kol())), 5);
        await L.boj();
        clearInterval(hl);
        L.SPD.sim = false;
        L.SPD.k = 7;
        G.hurt = bol;
        (window.BOJE ||= []).push([
          kdo,
          mrtev ? 'PROHRA' : 'výhra',
          Math.round((se.S.hp / L.maxHp()) * 100),
          R,
          Math.round(performance.now() - kol0)
        ]);
        se.S.hp = L.maxHp();
        if (G.ui.cur) G.ui.close();
        if (G.mode === 'boj') G.F.end('zkouška', true);
        await cekej(200);
      }
      for (let i = 0; i < 200 && G.units.some(u => u.side === 'zly' && u.st !== 'mrtvy'); i++) {
        if (G.F) for (const u of [...G.F.foes]) G.F.kill(u);
        else
          for (const u of G.units)
            if (u.side === 'zly' && u.st !== 'mrtvy') {
              G.c.dead[u.id] = 1;
              u.st = 'mrtvy';
            }
        await cekej(30);
      }
      await az(() => G.mode === 'volno' || G.ui.cur, 9000, 'konec boje');
      if (G.ui.cur) G.ui.close();
    };
  const patro = {
    hala: async () => {},
    straz: zabij,
    para: async q => {
      await zmackni('mspinac');
      if (q.c === 5) await volba(Math.random() < 0.5 ? /Zavřít/ : /Spravit/);
    },
    vitr: () => zmackni('mspinac'),
    voda: () => zmackni('mspinac'),
    sklenik: () => zmackni('mspinac'),
    svetlomet: () => zmackni('mspinac'),
    tma: async q => {
      const b = q.F.body.pojistky;
      k(q, Math.floor(b[0]), Math.floor(b[1]));
      await zmackni('mpojistky');
    },
    dira: async () => {
      await zmackni('mokraj');
      await volba(/prkna/);
    },
    hodiny: async () => {
      await zmackni('mspinac');
      const b = await az(() => document.querySelector('.mhod [data-h="0"]'), 5000, 'hodiny');
      const klik = h => document.querySelector(`.mhod [data-h="${h}"]`).click();
      for (let i = 0; i < 160 && document.querySelector('.mhod'); i++) {
        b.click();
        if (/přesně/.test(document.querySelector('.mhod p')?.textContent || '')) break;
        klik(5);
      }
      await az(() => !document.querySelector('.mhod'), 4000, 'zavření hodin');
    },
    dveschody: async () => {},
    byt: async () => {},
    kartoteka: async () => {
      const d = se.T.MOS.skrinPro(se.T.MOS.misto0());
      await zmackni('mk' + d);
      await volba(/Vzít|Připsat/);
    },
    ticho: zabij,
    zamek: async q => {
      const b = q.d.b;
      if (!b) throw new Error('zámek bez schránky s klíčem');
      void G.search(b, false, true);
      await cekej(400);
      await zavri();
    },
    clovek: async q => {
      await osoba(q, 'osoba');
      await az(() => document.querySelector('.op [data-v]:not([data-off])'), 9000, 'rozhovor');
      await volba(/./);
      if (G.F || G.units.some(u => u.side === 'zly' && u.st !== 'mrtvy')) await zabij();
    },
    vytah: async () => {
      await zmackni('mspinac');
      await volba(/Opravit/);
    },
    trh: async q => {
      await osoba(q, 'p0');
      await volba(/Koupit/);
    },
    vahy: async () => {
      await zmackni('mv1');
      await az(() => document.querySelector('.mvah'), 5000, 'váhy');
      for (let i = 0; i < 4 && !document.querySelector('[data-v="vzit"]'); i++) document.querySelector(`[data-l="${i}"]`)?.click();
      document.querySelector(Math.random() < 0.5 ? '[data-v="vzit"]' : '[data-v="nechat"]').click();
    },
    figuriny: async q => {
      const u = q.d.F[q.d.zivy];
      k(q, u.x, u.z);
      await zmackni('mfig' + q.d.zivy);
      await volba(/masku|najíst/);
    },
    satna: async q => {
      await zmackni('mo0');
      await cekej(1500);
      await osoba(q, 'garder');
    },
    jeviste: () => zmackni('mo1'),
    pan: async (q, jak) => {
      const u = G.units.find(M.jePan),
        L = q.F.lvl;
      // rozhovor se může otevřít sám hned za schody; jiné okno (nová úroveň) stojí v cestě
      if (G.ui.cur && G.ui.cur !== 'event') G.ui.close();
      if (!q.d.mluvi) {
        const p = L.path([G.me.x, G.me.z], [u.x, u.z], { near: true, shut: true, max: 9000 });
        if (p?.length > 3) G.me.at(...p[Math.max(0, p.length - 5)], q.F.y);
        G.look2();
      }
      await az(() => (G.mode === 'volno' && !q.d.mluvi && G.sense(), document.querySelector('.op [data-v]')), 9000, 'řeč s pánem');
      if (jak === 'boj') {
        await volba(/Vyhodit/);
        await cekej(500);
        await zabij();
      } else await volba(/./);
    },
    majak: async q => {
      G.look2();
      await zmackni('mmajak');
      await az(() => M.majM(q.c), 15000, 'maják');
      await az(() => document.getElementById('mpan'), 30000, 'obzor');
      await cekej(1700);
      document.getElementById('mpan').click();
      await az(() => !document.getElementById('mpan'), 5000, 'konec obzoru');
      await zavri();
      await az(() => G.mode === 'volno', 5000, 'volno po majáku');
    }
  };
  window.prijezd = async () => {
    (await az(() => G.lock && document.getElementById('mpan'), 25000, 'scéna příjezdu')) && (await cekej(1700));
    document.getElementById('mpan').click();
    await az(
      () => !document.getElementById('mpan') && G.mode === 'volno' && !G.lock && !document.body.classList.contains('scena'),
      5000,
      'konec scény příjezdu'
    );
  };
  window.vez = async (c, jak) => {
    window.bezOken = 1;
    G.rizika = () => {};
    window.OPRAVDU ||= G.hurt.bind(G);
    G.hurt = () => {};
    if (window.SILA) {
      let a = c * 7919 + window.SILA * 31 + 5;
      const f = () => (a = (a * 16807) % 2147483647) / 2147483647,
        r = {
          ch: p => f() < p,
          pick: L => L[Math.floor(f() * L.length)],
          shuf: L =>
            L.map(x => [f(), x])
              .sort((x, y) => x[0] - y[0])
              .map(x => x[1]),
          int: (m, n) => m + Math.floor(f() * (n - m + 1)),
          f: (m, n) => m + f() * (n - m)
        };
      window.lab.hrac(window.SILA, r, 0);
      G.dress();
    }
    se.S.hp = window.SILA ? window.lab.maxHp() : 100;
    se.S.nrg = 100;
    for (const [i, n] of [
      ['prkna', 6],
      ['soucastky', 14],
      ['ocel', 4],
      ['trubka', 3],
      ['papir', 12],
      ['cokolada', 3],
      ['filtr', 3],
      ['chleb', 6]
    ])
      if (se.IT({ i, n })) dej(i, n);
    for (const [i, n] of M.cenaPana(c).da || []) dej(i, n * 2);
    se.S.rub += 60000;
    const b = G.city.blds.find(b => b.vez != null),
      byl = [];
    G.enterFloor(b.id, 0, 0, 'vchod');
    for (let f = 0; f < 10; f++) {
      const q = await az(() => M.vezTed()?.f === f && !G.lock && M.vezTed(), 8000, 'patro ' + f);
      if (G.ui.cur && G.ui.cur !== 'event') G.ui.close();
      byl.push(q.k);
      q.klid = 1e9;
      try {
        if (!q.ok) await patro[q.k](q, jak);
        if (f === 9) break;
        await az(() => q.ok || ['hala', 'dveschody'].includes(q.k), 6000, 'vyřešení');
        if (G.ui.cur) G.ui.close();
        await az(() => G.mode === 'volno' && !G.lock, 5000, 'volno');
        // uprostřed věže: uložit a načíst, patro i co je hotové musí zůstat
        if (f === 5) {
          G.save();
          const J = JSON.parse(JSON.stringify(se.S));
          if (!(J.kde && J.kde.f === 5) || !J.mos?.vez[c + '/5'])
            throw new Error('v uložené hře chybí patro: ' + JSON.stringify([J.kde, J.mos?.vez]));
        }
        G.stairs(true);
      } catch (e) {
        throw new Error(
          `věž ${c}, patro ${f} ${q.k}: ${e.message} · hra: ${[G.mode, G.lock, G.ui.cur, q.ok, 'mluví ' + q.d.mluvi, 'úvod ' + G.uvod, 'kouř ' + ((se.S.stats.kourdo || 0) > se.S.t)]} ${G.units.filter(u => u.foe).map(u => [u.foe.id, u.st, u.rec ? 'řeč' : '', u.vis ? 'vidět' : '', Math.round(u.dist(G.me))].join('/'))} · ${document.querySelector('.op')?.parentElement?.textContent.slice(0, 160)}`
        );
      }
    }
    return byl.join(' ');
  };
}
let zle = 0;
for (const seed of SEM) {
  const p = await open(`file://${K}/.tmp/robot.html?auto=hornik&seed=${seed}&q=0`, { w: 1000, h: 640, limit: 560000, jenTohle: true });
  try {
    await p.until('!!(window.se&&window.se.G&&window.se.G.me)', 40000);
    await p.eval(`(${vStrance})()`);
    await p.eval(`se.SPD.k=7;window.SILA=${+volba('sila') || 0}`);
    const r = (
        s => () =>
          (s = (s * 16807) % 2147483647) / 2147483647
      )(seed),
      L = VEZE || [0, 1, 2, 3, 4, 5, 6].sort(() => r() - 0.5);
    for (const c of L) {
      const jak = volba('jak') || (r() < 0.5 ? 'boj' : 'spoj'),
        t = Date.now();
      await p.eval(`(()=>{const G=se.G;if(G.floor)G.packSeen();se.T.prestup(G,'${c ? 'moskva#' + (c + 1) : 'moskva'}',se.S.t)})()`);
      try {
        // první příjezd má svoji scénu: odehraje se a hra po ní musí jet dál
        if (c === L[0]) await p.eval('await prijezd()');
        await p.eval(`await vez(${c},'${jak}')`);
        console.log(
          `${seed} čtvrť ${c + 1}: ${jak} · ${((Date.now() - t) / 1000).toFixed(0)} s · ${await p.eval(`JSON.stringify(Object.entries(se.S.mos.pan).map(([c,p])=>c+':'+p.s+(p.zlo?'!':'')).join(' '))`)}`
        );
      } catch (e) {
        zle++;
        console.log(`${seed} VADA ${String(e).slice(0, 700)}`);
        await p.shot(`.tmp/mzive_${seed}_${c}.jpg`, { scale: 0.6 }).catch(() => {});
        await p.eval('se.G.F=null;se.G.lock=false;if(se.G.ui.cur)se.G.ui.close();se.G.mode="volno"').catch(() => {});
      }
    }
    const [n, sviti] = JSON.parse(await p.eval('JSON.stringify([Object.keys(se.S.mos.maj).length,!!se.S.svit?.moskva])'));
    if (!VEZE && (n !== 7 || !sviti)) (zle++, console.log(`${seed} VADA majáků ${n}/7, svítí ${sviti}`));
    const E = p.logs.filter(x => /error|Error/.test(x) && !/ERR_FILE|favicon/.test(x));
    if (E.length) (zle++, console.log(seed + ' KONZOLE ' + E.slice(0, 5).join('\n').slice(0, 1500)));
  } catch (e) {
    zle++;
    console.log(seed + ' SPADLO ' + String(e).slice(0, 700));
  } finally {
    await p.close();
  }
}
console.log(zle ? `vad: ${zle}` : 'věže v pořádku');
process.exit(zle ? 1 : 0);
