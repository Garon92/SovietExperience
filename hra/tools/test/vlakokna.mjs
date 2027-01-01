// Okno vlaku a lišta za jízdy: nic se nepřekrývá ani neuřízne, náklad umí všechno naráz, pravé tlačítko věc použije a za jízdy nic neposkakuje.
// Úpravy aut jsou na stejné úrovni jako u vlaku: u každé je bez najíždění vidět, co udělá, co stojí a co chybí.
// Otevřené vagony, lišta po přehození vozů, nástupiště podle města; v batohu nic neupadne omylem a nic schovaného nejde zahodit.
// node tools/build.mjs --robot && node tools/test/vlakokna.mjs [okno|telefon|jizda|vozy|batoh|auta|autatel]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  JEN = process.argv.slice(2).filter(a => /^[a-z]+$/.test(a));

/** Běží ve stránce. */
function vStrance(co) {
  const G = se.G,
    S = se.S,
    chyby = (window.vady = []),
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
      throw new Error(t);
    },
    q = s => document.querySelector(s),
    Q = s => [...document.querySelectorAll(s)],
    r = e => e.getBoundingClientRect(),
    kolik = (L, i) => L.reduce((a, s) => a + (s.i === i ? s.n : 0), 0),
    vse = L => L.reduce((a, s) => a + s.n, 0),
    /** Prvek je celý v rámu a nic přes něj neleží. */
    vidno = (e, ram, t) => {
      if (!e) return ok(false, t + ': chybí');
      const a = r(e),
        b = r(ram),
        z = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2);
      ok(
        a.width > 4 && a.left >= b.left - 1.5 && a.right <= b.right + 1.5 && a.top >= b.top - 1.5 && a.bottom <= b.bottom + 1.5,
        `${t}: čouhá z rámu`
      );
      ok(z && (e.contains(z) || z.contains(e)), `${t}: leží přes to ${z?.className}`);
    },
    zal = k => q(`.vgn [data-zal=${k}]`).click(),
    vlak = () => S.auta.find(a => a.id === 'vt'),
    /** Klik na místo na obrazovce: dostane ho to, co tam opravdu leží. */
    klikni = (x, y) => document.elementFromPoint(x, y)?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })),
    /** Pohled zvenku se zavře kliknutím kamkoliv do obrazu. */
    zpatky = () => {
      for (let i = 1; i < 6; i++)
        for (let j = 1; j < 6; j++)
          ok(document.elementFromPoint((innerWidth * i) / 6, (innerHeight * j) / 6)?.closest('.vpo'), `pohled zvenku: klik v ${i}/${j} nikdo nečeká`);
      klikni(innerWidth / 2, innerHeight / 2);
    },
    pravy = (e, shift) => {
      const o = {
        bubbles: true,
        cancelable: true,
        button: 2,
        buttons: 2,
        shiftKey: !!shift,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: r(e).left + 5,
        clientY: r(e).top + 5
      };
      e.dispatchEvent(new PointerEvent('pointerdown', o));
      e.dispatchEvent(new MouseEvent('contextmenu', o));
      dispatchEvent(new PointerEvent('pointerup', { ...o, buttons: 0 }));
      e.isConnected && e.dispatchEvent(new PointerEvent('pointerup', { ...o, buttons: 0 }));
    },
    vec = (p, i) => Q(`.nks[data-np=${p}] .it`).find(x => x.dataset.i === i || x.querySelector(`[data-i="${i}"]`));
  return (async () => {
    window.bezOken = 1;
    S.goals.uvod = 1;
    delete S.uvod;
    delete S.radi;
    Object.assign(S, { rub: 400000, lvl: 30, pts: 0, hp: 999, food: 90, water: 95, nrg: 60 });
    S.stats.prihody = 5;
    const V16 = 'sluzba spaci jidelni dilna obranny elektrarna'.split(' ').concat(Array(10).fill('nakladni'));
    (S.auta ||= []).push({
      id: 'vt',
      t: 'vlak',
      kde: S.city,
      st: 90,
      jm: 'Santa',
      up: ['pistala'],
      nak: [],
      vag: co === 'jizda' ? ['sluzba', 'spaci', 'jidelni'] : V16
    });
    if (co === 'batoh') {
      G.ui.level = () => {};
      const kde = () => Object.values(G.c.boxes).reduce((a, L) => a + vse(L), 0),
        v = (i, k = 'inv') => Q(`.vyp[data-kam=${k}] .it`).find(x => x.dataset.i === i || x.querySelector(`[data-i="${i}"]`)),
        dvakrat = async e => {
          const x = r(e).left + 5,
            y = r(e).top + 5;
          for (let i = 0; i < 2; i++) {
            const c = document.elementFromPoint(x, y);
            c.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y }));
            await cekej(40);
          }
        };
      S.auta = [];
      // venku, vedle batohu je jen zem
      if (G.floor) G.exit();
      await az(() => !G.floor && G.mode === 'volno' && !G.lock, 9000, 'nevyšel ven');
      // dost daleko od dveří i dvora: vedle batohu nesmí být sklad
      for (let i = 0; i < 4000 && (G.isHome() || !i); i++) {
        const x = (i * 37) % G.city.w,
          z = (i * 53) % G.city.h;
        if (G.lvl.free(x, z)) G.me.at(x, z, 0);
      }
      ok(!G.isHome(), 'zkouška stojí doma');
      S.inv = [
        { i: 'prkna', n: 12 },
        { i: 'chleb', n: 14 },
        { i: 'helma', n: 1, q: 0 },
        { i: 'helma', n: 1, q: 2 }
      ];
      G.ui.cmd('bag');
      await cekej(300);
      const pred = kde();
      pravy(v('prkna'));
      await cekej(60);
      ok(kolik(S.inv, 'prkna') === 12 && kde() === pred, 'pravé tlačítko shodilo prkna na zem');
      ok(/Prkna/i.test(q('.vyd')?.textContent || ''), 'pravé tlačítko na prkna neukáže, co s nimi jde');
      await dvakrat(v('prkna'));
      ok(kolik(S.inv, 'prkna') === 12 && kde() === pred, 'dvojklik shodil prkna na zem');
      // schválně to jde pořád
      q('.vyd [data-x=put],.vyd [data-x=drop]')?.click();
      await cekej(60);
      ok(kde() > pred, 'odložit prkna schválně nejde');
      // výběr nahoře schová vybranou věc: dole nesmí zůstat její tlačítka
      const helma = q0 => Q('.vyp[data-kam=inv] .it').filter(x => x.classList.contains('q' + q0) && x.querySelector('[data-i=helma]'))[0];
      helma(0)?.click();
      await cekej(400);
      ok(q('.vyd [data-x]'), 'vybraná helma nemá tlačítka');
      q('.vyhl [data-u="2"]').click();
      await cekej(60);
      ok(!helma(0) && !q('.vyd [data-x]'), 'schovaná helma zůstala vybraná');
      q('.vyhl [data-u="2"]').click();
      await cekej(60);
      // nosit u sebe: klik nastaví, kolik má teď, druhý klik zruší, a nápověda říká totéž
      v('chleb').click();
      await cekej(400);
      const cis = () => q('.vyd [data-nos="0"]');
      ok(/nosit 14/.test(q('.kns')?.dataset.tip || ''), 'nápověda u čísla: ' + q('.kns')?.dataset.tip);
      cis().click();
      await cekej(40);
      ok(S.nosit?.chleb === 14, 'klik na číslo nastavil ' + S.nosit?.chleb);
      q('.vyd [data-nos="-1"]').click();
      await cekej(40);
      cis().click();
      await cekej(40);
      ok(S.nosit?.chleb === 14, 'klik na jiné číslo má dát, kolik jich je teď, dal ' + S.nosit?.chleb);
      ok(/zrušit/.test(q('.kns')?.dataset.tip || ''), 'nápověda neříká, že klik nošení zruší');
      cis().click();
      await cekej(40);
      ok(!S.nosit?.chleb, 'druhý klik nošení nezrušil');
      G.ui.close();
      // doma: vybraná skupina ze skladu naráz, kolik se unese
      const B = G.c.base;
      G.enterFloor(B.b, B.sec, B.floor, 'domu');
      await az(() => G.floor && G.mode === 'volno' && !G.lock, 9000, 'nedošel domů');
      const byt = G.floor.rooms.find(x => x.flat === B.flat && x.cells.some(c => G.floor.lvl.free(...c)));
      G.me.at(...byt.cells.find(c => G.floor.lvl.free(...c)), G.floor.y);
      G.look2();
      ok(G.isHome(), 'zkouška nestojí doma');
      S.inv = [];
      S.store = [
        { i: 'chleb', n: 9 },
        { i: 'tusonka', n: 7 },
        { i: 'ocel', n: 900 }
      ];
      G.ui.cmd('bag');
      await cekej(300);
      ok(!q('[data-vez]'), 'bez výběru jde vzít celý sklad naráz');
      const druh = i => {
        // tlačítka se po každém kliknutí překreslí
        for (const c of Q('.vyhl [data-c]').map(b => b.dataset.c)) {
          q('.vyhl [data-c=""]').click();
          if (!c) continue;
          q(`.vyhl [data-c="${c}"]`).click();
          if (v(i, 'store')) return true;
        }
      };
      ok(druh('chleb') && q('[data-vez]'), 'u vybraného druhu chybí „Tyhle k sobě“');
      q('[data-vez]')?.click();
      await cekej(60);
      ok(kolik(S.inv, 'chleb') === 9 && kolik(S.inv, 'tusonka') === 7 && !kolik(S.inv, 'ocel'), 'vzalo se: ' + JSON.stringify(S.inv));
      S.inv = [];
      ok(druh('ocel') && q('[data-vez]'), 'u materiálu chybí „Tyhle k sobě“');
      const slib = +(/· (\d+)/.exec(q('[data-vez]')?.textContent) || [])[1];
      q('[data-vez]')?.click();
      await cekej(60);
      ok(
        slib > 0 && slib < 900 && kolik(S.inv, 'ocel') === slib && kolik(S.store, 'ocel') === 900 - slib,
        `oceli slíbil ${slib}, vzal ${kolik(S.inv, 'ocel')}`
      );
      return JSON.stringify(chyby);
    }
    if (co === 'vozy') {
      const ruzne = ['sluzba', 'sklenik', 'cisterna', 'jerabovy', 'svetlomet', 'delovy'];
      vlak().vag = [...ruzne];
      G.ui.level = () => {};
      se.T.vagony(G.ui, vlak());
      q('.vgn [data-nast]').click();
      await az(() => G.mode === 'volno' && !G.lock && !G.ui.cur && se.T.vlakVen(), 9000, 'nenastoupil');
      const lista = () => Q('#vjz .vr3 button[data-v]').map(b => b.dataset.tip.split('|')[0]),
        JM = {};
      await az(() => lista().length === ruzne.length, 9000, 'lišta neukázala všechny vagony');
      const P0 = lista();
      ruzne.forEach((v, i) => (JM[v] = P0[i]));
      ok(new Set(P0).size === ruzne.length, 'v liště jsou stejná jména: ' + P0);
      // každé rozhraní, oba směry: lišta sedí hned, ještě před prvním kliknutím
      for (let i = 0; i < ruzne.length - 1; i++)
        for (const s of [1, -1]) {
          const od = s > 0 ? i : i + 1,
            ma = [...vlak().vag];
          se.T.vagony(G.ui, vlak());
          await cekej(60);
          q(`.vps [data-od="${od}"]`)?.click();
          await cekej(30);
          q(`.vgn [data-po="${s}"]`)?.click();
          await cekej(120);
          G.ui.close();
          await cekej(180);
          ok(vlak().vag[od + s] === ma[od], `vagon ${od} se neposunul o ${s}: ${vlak().vag}`);
          ok(
            lista().join() ===
              vlak()
                .vag.map(v => JM[v])
                .join(),
            `lišta po posunu ukazuje ${lista()}, vlak je ${vlak().vag}`
          );
        }
      // nástupiště: věci stojí na betonu, ne v něm
      const V = se.T.vlakVen(),
        g = V.peron.g.children[0].geometry.getAttribute('position'),
        hrana = [];
      for (let i = 0; i < g.count; i++) if (Math.abs(g.getZ(i) - 2.75) < 0.05) hrana.push(g.getY(i));
      ok(hrana.length > 20 && Math.max(...hrana) < 0.93, `deska nástupiště sahá do ${Math.max(...hrana).toFixed(2)} m`);
      // otevřeným vozem se dá projít od dveří ke dveřím a nemá stěny
      for (const R of G.floor.rooms.filter(x => x.x1 - x.x0 >= 11)) {
        const L = G.floor.lvl,
          a = [R.x0, R.z0 + 2],
          b = [R.x1 - 1, R.z0 + 2];
        ok(L.path(a, b, {})?.length >= 11, `${R.type}: nedá se projít`);
      }
      return JSON.stringify(chyby);
    }
    if (co !== 'jizda') {
      const z = se.T.vagony(G.ui, vlak());
      await cekej(500);
      const pruh = () => q('.vps'),
        kusy = () => Q('.vps .rad > *');
      // celý vlak, nebo aspoň dosažitelný: první i poslední kus se dá ukázat celý
      ok(kusy().length >= 17, 'v pruhu je kusů ' + kusy().length);
      if (co === 'okno') {
        for (const [i, e] of kusy().entries())
          ok(r(e).left >= r(pruh()).left - 1 && r(e).right <= r(pruh()).right + 1, `kus ${i} je za okrajem pruhu`);
        ok(pruh().scrollWidth <= pruh().clientWidth + 1, 'šestnáct vagonů se nevejde celé');
      } else {
        pruh().scrollLeft = 0;
        // pod zátěží přijde událost posunu později: počká se na ni, nejdéle vteřinu a půl
        for (let k = 0; k < 25 && !pruh().classList.contains('zp'); k++) await cekej(60);
        ok(r(kusy()[0]).left >= r(pruh()).left - 1, `poslední vagon se nedá ukázat, uříznutý o ${Math.round(r(pruh()).left - r(kusy()[0]).left)}`);
        ok(pruh().classList.contains('zp') && !pruh().classList.contains('zl'), 'není poznat, že vlak pokračuje');
        pruh().scrollLeft = 1e6;
        await cekej(60);
        ok(r(kusy().at(-1)).right <= r(pruh()).right + 1, 'lokomotiva se nedá ukázat celá');
      }
      const rad = q('.vps .rad');
      ok(rad.scrollWidth <= rad.offsetWidth + 1, 'koleje pod vlakem končí dřív než vlak');
      // karta na zkoušku: vagon i stroj
      delete vlak().lok;
      for (const [nab, z] of [
        ['vag', 'vag:'],
        ['lok', 'lok:']
      ]) {
        if (nab === 'vag') vlak().vag.length = 3;
        se.T.vagony(G.ui, vlak());
        await cekej(150);
        q(`.vgn [data-nab=${nab}]`)?.click();
        const d = q(`.vgn [data-zk^="${z}"]:not([disabled])`);
        if (!d) {
          ok(false, 'není co zkusit: ' + nab);
          continue;
        }
        d.click();
        await cekej(250);
        const k = q('.vkd.zkus'),
          b = q('.vkd [data-nic]');
        ok(k, nab + ': karta na zkoušku chybí');
        if (!k) continue;
        if (co === 'okno') vidno(k, k.parentElement, nab + ': karta');
        b.scrollIntoView({ block: 'nearest' });
        vidno(b, co === 'okno' ? k : q('.win, #win') || document.body, nab + ': tlačítko');
        ok(b.textContent.trim() === 'Nechat být' && b.querySelector('svg'), `${nab}: na tlačítku je „${b.textContent.trim()}“`);
        ok(getComputedStyle(k).position !== 'absolute' && getComputedStyle(k).position !== 'fixed', nab + ': karta plave mimo své místo');
        for (const e of Q('.vps .zkus'))
          ok(r(e).top >= r(q('.vps')).top - 14 && r(e).bottom <= r(q('.vps')).bottom + 2, nab + ': kus na zkoušku je mimo pruh');
        b.click();
        await cekej(120);
      }
      // náklad: všechno naráz, srovnání a pravé tlačítko
      S.inv = [
        { i: 'kniha', n: 3 },
        { i: 'tusonka', n: 2 },
        { i: 'obvaz', n: 8 },
        { i: 'ocel', n: 4 },
        { i: 'uhli', n: 9 }
      ];
      S.store = [
        { i: 'tusonka', n: 9 },
        { i: 'cihly', n: 7 }
      ];
      S.nosit = { tusonka: 5, obvaz: 3 };
      vlak().nak = [{ i: 'kniha', n: 2 }];
      se.T.vagony(G.ui, vlak());
      zal('naklad');
      await cekej(200);
      q('.vgn [data-nm=batoh]').click();
      await cekej(80);
      for (const s of ['[data-nw]', '[data-ns]']) {
        q('.vgn ' + s)?.scrollIntoView({ block: 'nearest' });
        vidno(q('.vgn ' + s), q('.nks[data-np=L]') || document.body, 'náklad ' + s);
      }
      const pred = vse(S.inv) + vse(S.store) + vse(vlak().nak);
      q('.vgn [data-ns]').click();
      ok(kolik(S.inv, 'tusonka') === 5 && kolik(S.inv, 'obvaz') === 3 && !kolik(S.inv, 'ocel'), 'srovnaný batoh: ' + JSON.stringify(S.inv));
      ok(kolik(vlak().nak, 'ocel') === 4 && kolik(S.store, 'tusonka') === 6, 'srovnání vzalo zásoby odjinud');
      // knihy odešly do vlaku s ostatními věcmi, jedna se vrátí do batohu
      S.inv.push({ i: 'kniha', n: 1 });
      q('.vgn [data-nm=batoh]').click();
      // pravé tlačítko knihu přečte, ať leží v batohu, nebo ve vlaku; se Shiftem jde po kuse
      for (const [p, L] of [
        ['V', () => vlak().nak],
        ['L', () => S.inv]
      ]) {
        const n = [kolik(L(), 'kniha'), kolik(S.inv, 'kniha') + kolik(vlak().nak, 'kniha')];
        pravy(vec(p, 'kniha'));
        await cekej(80);
        if (G.ui.cur !== 'vagony') {
          G.ui.close(true);
          se.T.vagony(G.ui, vlak());
          zal('naklad');
          q('.vgn [data-nm=batoh]').click();
        }
        const m = [kolik(L(), 'kniha'), kolik(S.inv, 'kniha') + kolik(vlak().nak, 'kniha')];
        ok(m[0] === n[0] - 1 && m[1] === n[1] - 1, `pravé tlačítko na knihu (${p}): ${n} → ${m}`);
      }
      const u = kolik(S.inv, 'tusonka');
      pravy(vec('L', 'tusonka'), true);
      await cekej(80);
      ok(kolik(S.inv, 'tusonka') === u - 1, `Shift a pravé: ${u} → ${kolik(S.inv, 'tusonka')}`);
      q('.vgn [data-nm=batoh]').click();
      q('.vgn [data-nw]').click();
      ok(
        !kolik(S.inv, 'tusonka') && !kolik(S.inv, 'obvaz') && vse(S.inv) + vse(S.store) + vse(vlak().nak) === pred - 1,
        'vše do vlaku: ' + JSON.stringify(S.inv)
      );
      q('.vgn [data-nm=sklad]').click();
      q('.vgn [data-nw]').click();
      ok(!vse(S.store), 'sklad se nevyprázdnil: ' + JSON.stringify(S.store));
      // stálé zásoby: přidat klikem, napsat číslo, doplnit tlačítkem i otevřením mapy
      vlak().nak = [{ i: 'uhli', n: 30 }];
      S.store = [
        { i: 'uhli', n: 900 },
        { i: 'hrebiky', n: 60 },
        { i: 'obvaz', n: 4 }
      ];
      q('.vgn [data-mt]').click();
      await cekej(60);
      vidno(q('.vgn [data-mt]'), q('.nks[data-np=V]') || document.body, 'stálé zásoby');
      vec('L', 'hrebiky').click();
      ok(
        kolik(S.store, 'hrebiky') === 60 && vlak().mit?.hrebiky > 0,
        'klik věc přesunul, místo aby ji přidal do seznamu: ' + JSON.stringify(vlak().mit)
      );
      // právě přidaný řádek drží v okně stejně jako ostatní
      const siroke = () => q('.vgn .nkrs').scrollWidth - q('.vgn .nkrs').clientWidth;
      ok(siroke() <= 1, 'řádek stálých zásob vyčnívá o ' + siroke());
      (q('.vgn [data-mp=uhli]') || vec('L', 'uhli')).click();
      ok(siroke() <= 1, 'druhý řádek stálých zásob vyčnívá o ' + siroke());
      const napis = (i, t) => {
        const p = q('.vgn [data-mi=' + i + ']');
        p.focus();
        p.value = t;
        p.dispatchEvent(new Event('input', { bubbles: true }));
        p.blur();
        p.dispatchEvent(new Event('change', { bubbles: true }));
      };
      napis('uhli', '50a0');
      await cekej(80);
      napis('hrebiky', '20');
      await cekej(80);
      ok(vlak().mit?.uhli === 500 && vlak().mit?.hrebiky === 20, 'napsané množství neplatí: ' + JSON.stringify(vlak().mit));
      ok(vlak().jm === undefined || !/^\d/.test(vlak().jm), 'číslo zásob přejmenovalo vlak na ' + vlak().jm);
      for (const s of ['[data-mdo]', '[data-mr=uhli] [data-mk="1"]', '[data-mr=uhli] input']) {
        q('.vgn ' + s)?.scrollIntoView({ block: 'nearest' });
        vidno(q('.vgn ' + s), q('.nks[data-np=V]') || document.body, 'stálé zásoby ' + s);
      }
      const radek = () =>
        Q('.vgn [data-mr]')
          .map(x => x.dataset.mr)
          .join();
      const pr = radek();
      q('.vgn [data-mr=hrebiky] [data-mx]').click();
      ok(radek() === pr && !vlak().mit.hrebiky, 'vyřazený řádek uskočil pod myší');
      q('.vgn [data-mr=hrebiky] [data-mk="1"]').click();
      ok(vlak().mit.hrebiky === 1, 'plus po vyřazení: ' + vlak().mit.hrebiky);
      q('.vgn [data-mdo]').click();
      ok(kolik(vlak().nak, 'uhli') === 500 && kolik(vlak().nak, 'hrebiky') === 1, 'doplnit teď: ' + JSON.stringify(vlak().nak));
      q('.vgn [data-mt]').click();
      vlak().mit = { uhli: 600 };
      G.ui.map('zeme');
      await cekej(300);
      // kdo se jen dívá do mapy, ten nic nenaloží: doloží se až s odjezdem
      ok(kolik(vlak().nak, 'uhli') === 500, 'mapa naložila vlak sama: ' + kolik(vlak().nak, 'uhli'));
      G.ui.close(true);
      delete vlak().mit;
      se.T.vagony(G.ui, vlak());
      zal('naklad');
      return JSON.stringify(chyby);
    }
    // ——— jízda ———
    vlak().nak = [
      { i: 'uhli', n: 60 },
      { i: 'ropa', n: 60 },
      { i: 'chleb', n: 30 }
    ];
    se.T.vagony(G.ui, vlak());
    q('.vgn [data-nast]').click();
    await az(() => G.mode === 'volno' && !G.lock && !G.ui.cur && se.T.vlakVen(), 9000, 'nenastoupil');
    G.ui.cmd('map');
    await cekej(500);
    for (const k of se.T.kolejeZ()) {
      G.ui.wmPick(k);
      const b = q('[data-jed]');
      if (b && !b.disabled) {
        b.click();
        await az(() => S.vlak?.j, 6000, 'nevyjel');
        break;
      }
    }
    if (!S.vlak?.j) throw new Error('nenašel, kam jet');
    S.vlak.j.ud = [];
    await az(() => se.T.vlakVen().v > 5, 9000, 'nerozjel se');
    // jízda začíná pohledem zvenku a tam lišta není
    await az(() => q('.vpo'), 6000, 'pohled zvenku').catch(() => 0);
    await cekej(1200);
    if (q('.vpo')) zpatky();
    await az(() => !q('.vpo') && !document.body.classList.contains('scena') && q('#vjz')?.offsetWidth, 16000, 'lišta se neukázala');
    await cekej(700);
    S.food = 47;
    S.water = 62;
    q('#vjz [data-t="2"]').click();
    const tvary = new Map(),
      casy = new Set(),
      obr = new Set(),
      od = performance.now(),
      od0 = S.t;
    while (performance.now() - od < 7000 && S.vlak.j) {
      const P = q('#vjz');
      if (P?.offsetWidth && !q('.vpo')) {
        const k = [P.offsetWidth, ...[...P.querySelectorAll('.pr,.kdy,.vr2 button:not([data-co=stuj])')].map(x => Math.round(r(x).left))].join();
        tvary.set(k, (tvary.get(k) || 0) + 1);
        casy.add(P.querySelector('.kdy').textContent.trim());
      }
      for (const e of Q('.nd em .im'))
        if (/url/.test(getComputedStyle(e).backgroundImage) && r(e).width > 10) obr.add(e.closest('[data-n]').dataset.n + ':' + e.dataset.i);
      await new Promise(requestAnimationFrame);
    }
    ok(
      tvary.size === 1,
      `lišta za jízdy poskakuje: ${[...tvary]
        .slice(0, 3)
        .map(x => x.join('×'))
        .join(' | ')}`
    );
    ok(casy.size > 5 && [...casy].every(c => /^\d+:\d\d$/.test(c)), 'čas do cíle: ' + [...casy].slice(0, 6));
    ok(S.t - od0 > 60, 'jízda se nehýbe');
    ok(obr.has('food:chleb') && obr.has('water:samovar'), 'na ukazateli není vidět, co se snědlo a vypilo: ' + [...obr]);
    ok(S.vlak.vzal?.length >= 2, 'nezapsalo se, co si hráč vzal');
    // o půlnoci se změní roční období: město se přestaví, ale nádraží, odkud vlak vyjel, zůstane schované a krajina jede dál
    const stoji = kdy => {
      ok(!G.view.root.visible && !G.yv.root.visible, kdy + ': přes krajinu je vidět nádraží, odkud vlak vyjel');
      const V = se.T.vlakVen();
      ok(V && V.root.parent === G.e.scene, kdy + ': krajina za okny zmizela');
      ok(V.v > 1, kdy + ': krajina stojí');
      const x = [...V.L.values()].map(d => d.g.position.x);
      ok(x.length > 3 && x.every(q => Math.abs(q - V.s) < 0.01), kdy + ': kus krajiny zůstal stát');
    };
    if (S.vlak.j) {
      stoji('za jízdy');
      // celá cesta se posune tak, aby za dvanáct minut začalo jiné období
      const D = S.vlak.j,
        novy = Math.ceil((S.t + 60) / 10080) * 10080 - 12,
        mesto0 = G.city;
      D.t0 += novy - S.t;
      D.t1 = novy + 400;
      S.t = novy;
      await az(() => G.city !== mesto0 || !S.vlak.j, 9000, 'město se s novým obdobím nepřestavělo');
      await cekej(300);
      stoji('po změně ročního období');
      // pohled zvenku a zpátky nesmí nádraží ukázat taky
      q('#vjz [data-co=zvenku]')?.click();
      await az(() => q('.vpo'), 4000, 'pohled zvenku').catch(() => 0);
      await cekej(900);
      if (q('.vpo')) zpatky();
      await az(() => !q('.vpo') && !document.body.classList.contains('scena'), 9000, 'pohled zvenku neskončil');
      await cekej(500);
      stoji('po pohledu zvenku');
    }
    if (S.vlak.j) {
      S.nrg = 30;
      const t0 = S.t;
      q('#vjz [data-co=dojed]').click();
      await cekej(1500);
      const h = (S.t - t0) / 60;
      ok(h < 0.3 || S.nrg - 30 > Math.min(60, h * 9), `prospaná cesta: ${h.toFixed(1)} h, odpočinek 30 → ${S.nrg.toFixed(0)}`);
    }
    return JSON.stringify(chyby);
  })();
}
/** Běží ve stránce: úpravy všech aut na autoplacu i v okně jednoho auta. */
function vAutech(co) {
  const G = se.G,
    S = se.S,
    chyby = (window.vady = []),
    ok = (p, t) => p || chyby.push(t),
    cekej = ms => new Promise(r => setTimeout(r, ms)),
    q = s => document.querySelector(s),
    Q = s => [...document.querySelectorAll(s)],
    r = e => e.getBoundingClientRect(),
    TYPY = 'kolo sane ural ziguli uaz zil kamaz drezina motorova parni vlak obrneny kolos lod an2 sobi'.split(' ');
  return (async () => {
    window.bezOken = 1;
    S.goals.uvod = 1;
    delete S.uvod;
    Object.assign(S, { rub: 900000, lvl: 30, pts: 0, hp: 999, food: 90, water: 95, nrg: 90 });
    S.stats.prihody = 5;
    S.inv = [
      ['prkna', 14],
      ['ocel', 6],
      ['hrebiky', 12]
    ].map(([i, n]) => ({ i, n }));
    S.auta = [];
    const jde = [];
    for (const t of TYPY) {
      S.auta = [{ id: 'x' + t, t, kde: S.city, st: 100, up: [], nak: [] }];
      try {
        G.ui.auta('x' + t);
      } catch {
        continue;
      }
      if (q('.gar .slt .bt')) jde.push(t);
    }
    ok(jde.length >= 5, 'úpravy jdou otevřít jen u ' + jde);
    for (const sam of [false, true])
      for (const t of jde) {
        const a = { id: 'x' + t, t, kde: S.city, st: 100, up: [], nak: [] },
          kde = `${t}${sam ? ', okno auta' : ''}`;
        S.auta = [a];
        G.ui.close();
        G.ui.auta(sam ? a.id : undefined);
        if (!sam) {
          // po kolejích se na autoplac nejezdí
          const karta = q(`.akr[data-id=x${t}]`);
          if (!karta) {
            ok(/^(drezina|motorova|parni|vlak|obrneny)$/.test(t), `${kde}: na autoplacu není`);
            continue;
          }
          karta.click();
        }
        await cekej(30);
        const okno = q('.gar'),
          vejde = (e, co) => {
            const o = r(okno),
              b = r(e);
            ok(b.left >= o.left - 1 && b.right <= o.right + 1, `${kde}: ${co} čouhá do strany`);
            ok(e.scrollWidth <= e.clientWidth + 1, `${kde}: ${co} je uříznuté`);
          };
        ok(Q('.gar .slt .pr').length >= 1 && Q('.gar .slt .m').length === 0, `${kde}: nejsou vidět volná místa`);
        for (const e of Q('.gar .bok .bt,.gar .bok .fk>div')) vejde(e, '„' + e.textContent.trim() + '“');
        q('.gar .slt .bt').click();
        await cekej(30);
        const K = Q('.gar .uk .stk');
        ok(K.length >= (/^(kolo|sane|sobi|drezina)$/.test(t) ? 1 : 3), `${kde}: úprav je ${K.length}`);
        for (const k of K) {
          const jm = kde + ' ' + k.dataset.zk;
          ok(k.querySelector('h4').textContent.trim() && k.querySelector('p').textContent.trim(), `${jm}: není vidět, co udělá`);
          ok(k.querySelectorAll('.zdr .im,.zdr .i').length >= 1, `${jm}: není vidět, co stojí`);
          const b = k.querySelector('button'),
            chybi = !!k.querySelector('.zdr .z');
          ok(b, `${jm}: nemá tlačítko`);
          ok(!!b?.disabled === chybi, `${jm}: ${b?.disabled ? 'nejde přidělat a není vidět proč' : 'jde přidělat, i když něco chybí'}`);
          vejde(k, 'karta ' + k.dataset.zk);
        }
        // karty nejsou schované ve škvíře: vejde se aspoň jedna celá a dojede se i k poslední
        for (const k of [K[0], K.at(-1)]) {
          k.scrollIntoView({ block: 'nearest' });
          const c = r(k),
            u = r(q('.gar .uk')),
            v = r(q('.gar .tl'));
          ok(
            Math.min(u.bottom, v.bottom) - Math.max(u.top, v.top) >= Math.min(c.height, 150) - 2 && c.bottom <= Math.min(u.bottom, v.bottom) + 2,
            `${kde}: karta ${k.dataset.zk} se nedá ukázat celá`
          );
        }
        ok(Q('.gar .uk .stk.on').length === 1 && q('.gar .nah .aim'), `${kde}: není náhled`);
        // co se změní, je vidět v údajích
        const kor = q('.gar .stk[data-zk=korba]');
        if (!kor) continue;
        kor.click();
        await cekej(30);
        ok(q('.gar .fk .d s'), `${kde}: delší korba neukáže, kolik uveze pak`);
        ok(/Delší|sáně|vozík|korba/i.test(q('.gar .nah em').textContent), `${kde}: náhled ukazuje něco jiného`);
        const dole = q('.gar .uk').scrollTop;
        if (co === 'auta' && t === jde[0]) {
          G.pass = m => (S.t += m);
          q('.gar .stk[data-zk=korba] button').click();
          for (let i = 0; i < 60 && !a.up.length; i++) await cekej(100);
          await cekej(400);
          ok(a.up.join() === 'korba', `${kde}: přidělat nejde (${a.up})`);
          ok(q('.gar .stk[data-zk=korba] .hot'), `${kde}: po přidělání není vidět, že na autě je`);
          ok(q('.gar .uk').scrollTop === dole, `${kde}: karty po přidělání poskočily`);
          S.inv.push({ i: 'prkna', n: 14 }, { i: 'ocel', n: 6 }, { i: 'hrebiky', n: 12 });
        }
        q('.gar .uph .tb').click();
        await cekej(30);
        ok(!q('.gar .uk') && q(sam ? '.gar .vel' : '.gar .lst'), `${kde}: z úprav se nedá vrátit`);
      }
    return JSON.stringify(chyby);
  })();
}
const CASTI = {
  okno: [1728, 1084],
  telefon: [390, 800],
  jizda: [1728, 1084],
  vozy: [1728, 1084],
  batoh: [1728, 1084],
  auta: [1728, 1084],
  autatel: [390, 800]
};
const jeden = async co => {
  const [w, h] = CASTI[co],
    p = await open(`file://${path.join(K, '.tmp/robot.html')}?auto=hornik&seed=777&kraj=sever&q=0`, { w, h, dpr: 1, limit: 110000, jenTohle: true });
  try {
    await p.until('!!(window.se&&se.G&&se.G.me&&!se.G.lock)', 40000);
    const chyby = JSON.parse(await p.eval(`await (${co.startsWith('auta') ? vAutech : vStrance})('${co}')`));
    if (co === 'jizda') {
      // hra zavřená ve vlaku: na titulu je ten vlak, ne nádraží s domem místo vagonů
      await p.eval(`(se.S.city.endsWith('~vlak') && se.G.save(), setTimeout(() => (location.href = location.href.split('?')[0] + '?q=0'), 50), 1)`);
      await p.wait(600);
      await p.until(`!!document.querySelector('#ti .sw') && !!window.se && !!se.G.view`, 25000);
      const t = JSON.parse(
        await p.eval(`JSON.stringify([se.S.city, se.G.view.root.visible, !!se.G.floor?.root.visible, !!se.T.vlakVen(), se.G.me.a.root.visible])`)
      );
      if (JSON.stringify(t.slice(1)) !== '[false,true,true,false]') chyby.push('titul s hrou uloženou ve vlaku: ' + JSON.stringify(t));
    }
    chyby.push(...p.logs.filter(l => /rror/.test(l)).slice(0, 4));
    if (process.env.FOTO) await p.shot(path.join(K, `.tmp/vlakokna-${co}.png`));
    console.log(chyby.length ? `NE ${co}: ${chyby.join(' | ')}` : `ok ${co}`);
    return chyby.length;
  } catch (e) {
    if (process.env.FOTO) await p.shot(path.join(K, `.tmp/vlakokna-${co}.png`)).catch(() => 0);
    console.log(
      `NE ${co}: ${await p.eval(`(window.vady || []).join(' | ')`).catch(() => '')} ${String(e.message || e).slice(0, 500)} ${p.logs
        .filter(l => /rror/.test(l))
        .slice(0, 2)
        .join(' ')
        .slice(0, 600)}`
    );
    return 1;
  } finally {
    await p.close();
  }
};
// nejvýš čtyři prohlížeče naráz, ať se na sebe nečekají
const fronta = Object.keys(CASTI).filter(c => !JEN.length || JEN.includes(c)),
  v = [];
await Promise.all(
  [0, 1, 2, 3].map(async () => {
    for (let c; (c = fronta.shift());) v.push(await jeden(c));
  })
);
console.log(v.some(Boolean) ? 'okna vlaku mají vady' : 'okna vlaku v pořádku');
process.exit(v.some(Boolean) ? 1 : 0);
