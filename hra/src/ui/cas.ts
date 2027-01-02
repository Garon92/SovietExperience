// Okno Čas: jedním posuvníkem se určí, jak dlouho čekat nebo spát, a hned je vidět, co to bude stát.
import type { Ui } from './ui';
import { S, clamp, has, hodCs, it, jeZam, maxHp, prizen, stranka, temp } from '../core/state';
import { UCINKY } from '../data/ucinky';
import { domuPak } from '../game/misto';
import { hori, jeTreba, kusStanice, paliva, tady } from '../game/stanice';
import { kPosteli } from '../game/luzka';
import { jeLuzko } from '../game/cinnost';
import { dlazdiceVeci } from '../world/interior';
import { maDomov } from '../game/svet';
import { ic } from './kit';
import { audio } from '../audio/audio';
import { T } from './rozhovor';
import { OBDOBI, dayN, obdobi } from '../core/state';
import { TYDEN, coDoba, denObdobi, doRoku, rok, svetloDne, zaDni } from '../game/rok';
import { hodiny } from '../game/nebe';
/** Kolik zdraví za hodinu bere záření v těle, když ho je moc (viz zdraviKus). */
const ZARENI_H = 0.11 * 60,
  ZARENI_CS = 'Záření v těle',
  velke = (ne: boolean, t: string) => (ne ? t : t[0].toUpperCase() + t.slice(1)),
  POTOM: Record<string, string> = { 'máš žízeň': 'přijde žízeň', 'máš hlad': 'přijde hlad', 'je ti zima': 'přijde zima' };
/** „2 h 30 min“ */
export const trva = (h: number) => {
  const m = Math.round(h * 60);
  return [m >= 60 ? `${Math.floor(m / 60)} h` : '', m % 60 ? `${m % 60} min` : ''].filter(Boolean).join(' ');
};
const st = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
/** Od kdy do kdy je dnes světlo, stejně jako na hodinách vedle mapy. */
export function dnesSvetlo(): string {
  const h = hodiny();
  return h.up == null ? (svetloDne() ? 'celý den' : 'vůbec ne') : `${hodCs(Math.round(h.up * 60))}–${hodCs(Math.round(h.dark! * 60))}`;
}
/** „6 až 8 h“: nejkratší a nejdelší den období */
export function delkaDne([a, b]: [number, number]): string {
  const [x, y] = [Math.round(a), Math.round(b)];
  if (y === 0) return b > 0 ? 'ani hodinu' : 'polární noc';
  if (x === 24) return a === 24 ? 'polární den' : 'skoro celý den';
  return x === y ? `${x} h` : `${x} až ${y} h`;
}
/** Celý rok na jednom řádku: čtyři období po sedmi dnech, kde v něm hráč je a co které znamená v tomhle městě. */
function rokPas(): string {
  const ted = obdobi(),
    dn = denObdobi();
  return `<div class="rokp">${OBDOBI.map(([n, i], o) => {
    const D = coDoba(o),
      za = ((o - ted + 4) % 4) * TYDEN - dn + 1;
    return `<div class="${o === ted ? 'on' : ''}" ${T(
      n[0].toUpperCase() + n.slice(1),
      o === ted ? `Dnes je ${dn}. den ze ${TYDEN}.` : `Přijde ${zaDni(za)}, trvá ${TYDEN} dní.`,
      [
        ['teplota', `${st(D.od)} až ${st(D.do)}°`],
        ...(o === ted ? [['dnes světlo', dnesSvetlo()] as [string, string]] : []),
        ['den trvá', delkaDne(D.svetlo)],
        ['cesty', D.cesty],
        ['pole', D.pole, D.pole === 'stojí' ? -1 : D.pole === 'dají víc' ? 1 : 0],
        ...(D.led ? [['řeky', 'zamrzlé'] as [string, string]] : []),
        ...(D.tuzsi ? [['tužší než první zima', `o ${String(D.tuzsi).replace('.', ',')}°`, -1] as [string, string, number]] : [])
      ],
      o === ted ? 'teď' : ''
    )}>${ic(i)}<b>${n}</b><i>${Array.from({ length: TYDEN }, (_, k) => `<u class="${o === ted ? (k + 1 < dn ? 'by' : k + 1 === dn ? 'dn' : '') : ''}"></u>`).join('')}</i></div>`;
  }).join('')}</div><small class="rokn">${rok()}. rok, den ${dayN()}. Nový rok ${zaDni(doRoku())}.</small>`;
}
export function casOkno(ui: Ui) {
  const G = ui.G,
    doma = G.isHome(),
    safe = doma || (G.vKostele() && prizen('verici') >= 2),
    pytel = !safe && (has(S.inv, 'spacak') > 0 || S.a.vyd >= 8),
    dang = G.hrozi(),
    kdoTu = dang ? `Je tu ${dang.name || dang.foe!.cs}. ` : '',
    kam = tady(G, 'kamna'),
    // ohřát se jde jen u ohně: buď už hoří, nebo je čím zatopit
    ohen = hori(G) || paliva().some(x => x[1] > 0),
    wood = ohen || !jeTreba(G),
    /** Čeká v bytě, kam se jde spát, nějaké lůžko? */
    maPostel = () =>
      G.c.base &&
      (G.c.puts[[G.c.base.b, G.c.base.sec, G.c.base.floor, G.c.base.flat].join('/')] || [{ k: 'postel' }]).some(p => jeLuzko(p.k as string)),
    hod = (S.t % 1440) / 60,
    den = hod >= 5 && hod < 19,
    // nahoru na celé minuty, ať „do rána“ neskončí v 5:59
    doRana = Math.ceil(((30 - hod) % 24 || 24) * 60) / 60,
    doVecera = Math.ceil((20 - hod) * 60) / 60,
    /** Co hráče čeká, když tu prospí celou zvolenou dobu. */
    KDE = (): [string, number] => {
      const w = potom(true)[2];
      // kamna, která za chvíli vyhasnou, teplo do rána neudrží
      if (w < 1) return [safe ? 'bezpečí, ale promrzneš' : pytel && has(S.inv, 'spacak') ? 'ani spacák nestačí, promrzneš' : 'promrzneš', -1];
      return KDE0[1] > 0 && w < 22 && w < S.warm ? ['bezpečí, ale vychladne ti', 0] : KDE0;
    },
    KDE0: [string, number] = safe
      ? !doma || !jeTreba(G) || (wood && kam)
        ? ['teplo a bezpečí', 1]
        : G.tok({ rest: true })[2] <= 0
          ? ['bezpečí, a v oblečení ti zima nebude', 1]
          : [kam ? 'bezpečí, ale není čím topit' : 'bezpečí, ale zima', 0]
      : [
          pytel
            ? (temp() > 4 ? 'zima ti nebude' : has(S.inv, 'spacak') ? 've spacáku nezmrzneš' : 'mráz vydržíš') + ', bezpečí to není'
            : G.floor
              ? G.mojePatro()
                ? 'na schodech, doma je bezpečí'
                : 'cizí dům, na vlastní riziko'
              : 'venku, na vlastní riziko',
          -1
        ];
  let h = 1;
  const w = ui.win('rest', `<div class="cas"></div>`),
    e = w.querySelector('.cas') as HTMLElement;
  /** Jak na tom hráč bude: jídlo, voda, teplo a odpočinek po čekání nebo po spánku. */
  const odhad = (spat: boolean, H = h) => {
    const k = spat + '/' + H;
    return (pamet[k] ||= G.odhad(H * 60, { rest: true, fire: spat && safe && !doma, pytel: spat && pytel, bdi: !spat }));
  };
  /** tatáž doba se při jednom překreslení počítá jen jednou */ let pamet: Record<string, ReturnType<typeof G.odhad>> = {};
  /** Jak dlouho se dá opravdu čekat: co dojde dřív, to čekání ukončí. */
  const cekej = (): { H: number; proc: string } => {
    const o = odhad(false);
    return o[6] >= 0 && o[6] < h * 60 - 1 ? { H: o[6] / 60, proc: o[7] } : { H: h, proc: '' };
  };
  const potom = (spat: boolean) => {
    const H = spat ? h : cekej().H,
      [j, v, t, nrg] = H > 0 ? odhad(spat, H) : [S.food, S.water, S.warm, 0];
    return [j, v, t, S.nrg + nrg + H * (spat ? (safe ? 13 : pytel ? 11 : 9) * (stranka('spi') ? 2 : 1) : stranka('spi') ? 14 : 7)].map(v =>
      clamp(v, 0, 100)
    );
  };
  /** Za jak dlouho bude spáč úplně odpočatý: po pěti minutách, ať nezaspí ani chvíli navíc. */
  const do100 = () => {
    const bylo = h;
    // půlením: od půl hodiny do šestnácti hodin je to po pěti minutách osm pokusů
    let a = 6,
      b = 16 * 12;
    while (a < b) {
      const m = (a + b) >> 1;
      h = m / 12;
      if (potom(true)[3] < 99.5) a = m + 1;
      else b = m;
    }
    h = bylo;
    return a / 12;
  };
  const cisla = () => {
    pamet = {};
    const a = potom(false),
      b = potom(true),
      R: [string, string, number][] = [
        ['food', 'jídlo', S.food],
        ['water', 'voda', S.water],
        ['warm', 'teplo', S.warm],
        ['moon', 'odpočinek', S.nrg]
      ];
    return R.map(([i, t, ted], k) => {
      // všechna čísla platí pro spánek; kde by čekání dopadlo jinak, řekne to vysvětlivka
      const v = Math.round(b[k]),
        c = Math.round(a[k]),
        malo = (x: number, dost = 12) => x < dost && x < ted,
        zle = malo(v),
        // čekání skončí, jakmile něco dochází: stejná hranice, jakou pak hlídá hra
        konec = k < 3 && malo(c, 14);
      return `<div class="${zle ? 'zle' : ''}" ${T(
        t,
        zle
          ? 'Tolik nevydržíš, nejdřív něco udělej.'
          : c === v
            ? ''
            : konec
              ? 'Vyspíš se, ale jen čekat se tu tak dlouho nedá.'
              : 'Spát a čekat není totéž.',
        [
          ['teď', Math.round(ted)],
          ...(c === v
            ? [['potom', v, zle ? -1 : 0]]
            : [
                ['když to prospíš', v, zle ? -1 : 0],
                ['když počkáš', c, konec ? -1 : 0]
              ])
        ] as any
      )}>${ic(i)}<span>${Math.round(ted)}</span><i></i><b>${v}</b></div>`;
    }).join('');
  };
  /** na tuhle volbu už hra upozornila, že ji hráč nepřežije: další klik platí */ let jist = '';
  /** Za kolik minut by při tom došlo zdraví; 0 = nedojde. Čekání na hlad, žízeň a zimu skončí samo, rána ani záření ho nezastaví. */
  const umre = (spat: boolean) => {
    const H = spat ? h : cekej().H;
    return H > 0 ? odhad(spat, H)[5] : 0;
  };
  /** Co bere nejvíc zdraví a čím z toho, co je po ruce, se to zažene. */
  const rana = () => {
    const u = S.uc.filter(u => (UCINKY[u.id]?.hp || 0) < 0).sort((a, b) => UCINKY[a.id].hp! - UCINKY[b.id].hp!)[0],
      U = u && UCINKY[u.id],
      vse = [...S.inv, ...(doma ? S.store : [])].filter(s => !jeZam(s));
    // záření nad sedmdesát ubírá zdraví samo, i bez nemoci: víc než otrava, míň než krvácení
    if (S.rad > 70 && (!U || U.hp! > -ZARENI_H)) {
      const L = vse.filter(s => (it(s).rad || 0) < 0).sort((a, b) => it(a).rad! - it(b).rad!);
      return { cs: ZARENI_CS, lek: L[0] };
    }
    return U && { cs: U.cs, lek: vse.find(s => U.lek?.includes(s.i)) };
  };
  /** Tlačítka a věta pod nimi: s delším spánkem se může změnit, co hráče čeká. */
  const dole = () => {
    const [kde, jak] = KDE(),
      smrtC = dang ? 0 : umre(false),
      smrtS = dang ? 0 : umre(true),
      z = rana(),
      stuj = cekej(),
      // kdo se v bezpečí probudí, tomu spánek zdraví i přidá
      zbude = (spat: boolean) => {
        const H = spat ? h : cekej().H,
          o = H > 0 ? odhad(spat, H) : [0, 0, 0, 0, S.hp, 0];
        return o[5] ? 0 : Math.min(maxHp(), o[4] + (spat && safe ? G.zaSpanek(h, doma ? tady(G, 'lekar') : 0) : 0));
      },
      radky = (spat: boolean) =>
        (z || smrtS ? [['zdraví', `${Math.ceil(S.hp)} → ${Math.ceil(zbude(spat))}`, zbude(spat) < S.hp ? -1 : 0]] : []) as [string, string, number][];
    return `<div class="casb"><button class="bt ${smrtC ? 'r' : ''}" data-jdi="cekat" ${dang ? 'disabled' : ''} ${T('Počkat', dang ? kdoTu + 'Teď ne.' : 'Čas běží, dvůr pracuje. Když ti dojde jídlo, voda nebo teplo, nebo někdo přijde, čekání skončí.', radky(false))}>${ic('wait')}${smrtC && jist === 'cekat' ? 'Opravdu?' : 'Počkat'}</button>
    <button class="bt ${smrtS ? 'r' : jak < 0 && maDomov(G.c) && !doma ? '' : 'g'}" data-jdi="spat" ${dang ? 'disabled' : ''} ${T('Spát', dang ? kdoTu + 'Teď ne.' : kde + '. Doma tě vzbudí siréna, když někdo přijde na dvůr.', radky(true))}>${ic('bed')}${smrtS && jist === 'spat' ? 'Opravdu?' : 'Spát'}</button></div>
    <p class="${smrtS || smrtC ? 'zle' : jak > 0 ? 'ok' : jak < 0 ? 'zle' : ''}">${
      dang
        ? kdoTu + 'Teď nejde čekat ani spát.'
        : smrtS || smrtC
          ? `${z ? z.cs + ': ' : ''}${velke(!!z, smrtS && smrtC ? 'tohle' : smrtS ? 'spánek' : 'čekání')} nepřežiješ. Zdraví dojde za ${trva((smrtS || smrtC) / 60)}.`
          : 'Spánek: ' +
            kde +
            (stuj.proc ? `. Čekat vydržíš ${stuj.H * 60 < 1 ? 'jen chvíli' : trva(stuj.H)}, pak ${POTOM[stuj.proc] || stuj.proc}` : '')
    }</p>
    ${z?.lek && !dang ? `<button class="bt mal g" data-jdi="lek" ${T('Ošetřit', (it(z.lek).rad || 0) < 0 && z.cs === ZARENI_CS ? 'Záření v těle klesne.' : `${z.cs} přestane hned.`)}>${ic('bandage')}Ošetřit: ${it(z.lek).cs.toLowerCase()}</button>` : ''}
    ${!doma && !dang && maDomov(G.c) ? `<button class="bt mal ${jak < 0 ? 'g' : ''}" data-jdi="domu" ${T('Spát doma', maPostel() ? 'Dojdeš ke své posteli a pak si vybereš, jak dlouho.' : 'Dojdeš domů a pak si vybereš, jak dlouho. Postel tam ještě nemáš.')}>${ic('home')}Spát doma</button>` : ''}
    ${doma && kam ? `<button class="bt mal" data-jdi="ohrat" ${T(kusStanice(G, 'kamna') ? 'Ohřát se u kamen' : 'Ohřát se u radiátoru', !ohen ? 'Není čím topit. Chce to dřevo nebo uhlí.' : S.warm > 96 ? 'Zima ti není.' : 'Dvacet minut u ohně.', [])} ${ohen && S.warm <= 96 ? '' : 'disabled'}>${ic('fire')}Ohřát se u ${kusStanice(G, 'kamna') ? 'kamen' : 'radiátoru'}, 20 min</button>` : ''}`;
  };
  const draw = () => {
    const chip = (t: string, n: number) =>
      n >= 0.5 && n <= 16 ? `<button data-n="${n}" class="${Math.abs(n - h) < 0.02 ? 'on' : ''}">${t}</button>` : '';
    e.innerHTML = `<h2>${ic('clock')}ČAS</h2>
    ${rokPas()}
    <div class="cash"><b>${trva(h)}</b><span>teď ${hodCs(S.t)}, potom ${hodCs(S.t + h * 60)}</span></div>
    <input type="range" min=".5" max="16" step=".5" value="${h}" aria-label="Jak dlouho">
    <div class="casc">${plny ? chip(`${ic('moon')}na 100`, plny) : ''}${chip('hodina', 1)}${den ? chip('do večera', doVecera) : ''}${chip('do rána', doRana)}${chip('8 hodin', 8)}</div>
    <div class="casu">${cisla()}</div>
    <div class="casd" style="display:contents">${dole()}</div>`;
  };
  // okno se otevře rovnou na tom, co hráč nejspíš chce: vyspat se akorát do plna
  const plny = S.nrg < 99.5 ? do100() : 0;
  h = plny || 1;
  draw();
  const nastav = (n: number) => {
    h = clamp(n, 0.5, 16);
    jist = '';
    draw();
  };
  w.addEventListener('input', ev => {
    const x = ev.target as HTMLInputElement;
    if (x.type !== 'range') return;
    h = +x.value;
    jist = '';
    // posuvník se nepřekresluje pod rukou, jen čísla kolem něj
    e.querySelector('.cash')!.innerHTML = `<b>${trva(h)}</b><span>teď ${hodCs(S.t)}, potom ${hodCs(S.t + h * 60)}</span>`;
    e.querySelector('.casu')!.innerHTML = cisla();
    e.querySelector('.casd')!.innerHTML = dole();
    for (const b of e.querySelectorAll<HTMLElement>('[data-n]')) b.classList.toggle('on', Math.abs(+b.dataset.n! - h) < 0.02);
  });
  w.addEventListener('click', ev => {
    const q = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLButtonElement | null;
    ev.stopPropagation();
    let x = q('[data-n]');
    if (x) {
      audio.sfx('click');
      return nastav(+x.dataset.n!);
    }
    x = q('[data-jdi]');
    if (!x || x.disabled) return;
    if (x.dataset.jdi === 'lek') {
      const l = rana()?.lek;
      if (l) G.use(l);
      // ošetřením se mohlo změnit i to, jak dlouho se vyplatí spát
      if (ui.cur === 'rest') nastav(h);
      return;
    }
    // co hráč nepřežije, to neudělá jedním klikem
    if ((x.dataset.jdi === 'spat' || x.dataset.jdi === 'cekat') && jist !== x.dataset.jdi && umre(x.dataset.jdi === 'spat')) {
      jist = x.dataset.jdi;
      audio.sfx('locked', { vol: 0.5 });
      e.querySelector('.casd')!.innerHTML = dole();
      return;
    }
    ui.close();
    if (x.dataset.jdi === 'domu') return void domuPak(G as any, () => kPosteli(G, () => casOkno(ui)));
    if (x.dataset.jdi === 'ohrat') {
      // ke kamnům se napřed dojde; u radiátoru se hřeje tam, kde se stojí
      const p = kusStanice(G, 'kamna');
      return void (p ? G.act(dlazdiceVeci(p), true, () => void G.warmUp()) : G.warmUp());
    }
    if (x.dataset.jdi === 'spat') return void G.sleep(h);
    const cekal = h;
    void G.pockejKlidne(h).then(([n, proc]) => {
      // prohra má vlastní okno
      if (G.poSmrti()) return;
      G.look2();
      ui.toast(proc ? `Po ${trva(Math.max(1 / 60, n))} konec: ${proc}` : trva(cekal) + ' pryč', 'clock', proc ? -1 : 0);
    });
  });
}
