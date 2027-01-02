// POZOR, PROZRAZUJE: co je vidět cestou a jak vypadá příjezd.
// Pohledy z očí na cestě: z okna vlaku a z kabiny v noci.
import * as THREE from 'three';
import type { Game } from '../game/game';
import type { Kuzel, Lamp, Mood } from '../render/engine';
import { GB } from '../render/geo';
import { S, temp, pocasi, obdobi } from '../core/state';
import { jeVidet } from '../game/svet';
import { clamp, hash, rng } from '../core/rng';
import { audio } from '../audio/audio';
import { hrajVuz, maMotor } from '../audio/vozy';
import { MESTO } from '../data/cities';
import { naUhli } from '../data/auta';
import { tma } from '../game/nebe';
import { SEZ, sezona, nastavSezonu } from './sezona';
import { napis } from './dominanty';
import { addProp } from './props';
import type { VolbyPohledu, Zaber } from './oci';
import { naladaOci } from './pohled-ven';
import { krajina, kolejnice, para, patniky, silnice, sloupy, vesnice, zamrzla, znak } from './krajina';
import { oknoVagonu } from './pohled-kabiny';
import { vozidlo } from './pohled-vozy';
import { kmM, stavCest } from '../game/doprava';
import { hladce, hladceji, hlava, kus, li, V3, zareTex } from './pohled-ramy';

const noc = () => clamp(tma() * 1.15 - 0.1, 0, 1);
/** Postaví něco v podnebí jiného kraje a vrátí to, co platilo. */
function vKraji<T>(kraj: string, f: () => T): T {
  const bylo = { ...SEZ };
  nastavSezonu(sezona(kraj, obdobi()));
  try {
    return f();
  } finally {
    nastavSezonu(bylo);
  }
}
/** Nízký měsíc nebo slunce proti nám: sníh se leskne a stromy vrhají stíny k cestě. `a` = o kolik stranou od osy pohledu. */
const svetlo = (smer: number, a: number, vys: number): V3 => {
  const q = smer + a;
  return [Math.sin(q) * Math.cos(vys), Math.sin(vys), Math.cos(q) * Math.cos(vys)];
};

/** Příjezd vlakem: země za oknem, znak kraje na obzoru, a pak nástupiště a jméno města. */
export function vlak(G: Game, o: VolbyPohledu): Zaber | null {
  const c = MESTO[o.mesto ?? S.city];
  if (!c) return null;
  const e = G.e,
    seed = hash('vlak' + c.id),
    sv = jeVidet(c.id),
    V0 = 17,
    BRZDI = 5.6,
    DOBA = 5,
    KON = V0 * (BRZDI + DOBA / 2),
    /** kde je vlak v čase T */ kde = (T: number) => {
      const u = clamp((T - BRZDI) / DOBA, 0, 1);
      return T < BRZDI ? V0 * T : V0 * (BRZDI + DOBA * (u - u ** 3 + u ** 4 / 2));
    },
    ZX = KON + 44,
    ZZ = 236,
    nastupiste = (x: number, z: number, o = 0) => x > KON - 46 - o && x < KON + 52 + o && z < 24 + o,
    J = new THREE.Group(),
    venku = 1 - noc();
  return vKraji(c.kraj, () => {
    const K = krajina({
      kraj: c.kraj,
      seed,
      x0: -210,
      x1: KON + 330,
      cesta: 'kolej',
      nasep: 0.9,
      q: e.q,
      volno: (x, z) =>
        Math.max(
          nastupiste(x, z) ? 1 : nastupiste(x, z, 9) ? 0.5 : 0,
          // vesnice stojí na rovině
          1 - hladce(24, 46, Math.hypot(x - 96, (z - 84) * 1.2))
        ),
      // výhled na znak kraje zůstává volný
      holo: (x, z) => z > 24 && Math.abs(x - (KON + (z / ZZ) * 44)) < 5 + z * 0.075
    });
    J.add(K.g, kolejnice(-160, KON + 220, 5, -0.82));
    J.add(sloupy(K.Y, -170, KON + 260, 9.6, 42, x => x > KON - 30 && x < KON + 30));
    const ves = vesnice(K.povrch, c.kraj, 96, 84, 7, sv ? 4 : 1, seed & 1023);
    J.add(ves.g, znak(K.Y, c.kraj, ZX, ZZ, (seed & 255) + 3));
    // nástupiště, tabule a staniční budova
    const g = new GB(seed & 511),
      ru = c.ru.toUpperCase(),
      H = Math.min(0.5, 4.9 / (ru.length * 0.98)),
      W = ru.length * 0.98 * H + 0.5;
    g.at(KON + 3, -0.95, 5.1, g => {
      g.box(96, 1.2, 5, '#6f6b62', { j: 0.03 });
      for (let i = 0; i < 80; i++) g.at(-47.4 + i * 1.2, 1.2, -2.36, g => g.box(1.16, 0.05, 0.42, '#a29d8f', { j: 0.1 }));
    });
    g.at(
      KON + 0.15,
      0.25,
      4.9,
      g => {
        for (const x of [-W * 0.36, W * 0.36]) g.at(x, 0, 0, g => g.cyl(0.045, 0.05, 2.9, '#4b5358', { seg: 8 }));
        g.at(0, 1.72, 0.03, g => g.box(W, 1.02, 0.06, '#c9c4b2', { j: 0.02, ao: 0 }));
        for (const y of [1.72, 2.68]) g.at(0, y, 0.065, g => g.box(W + 0.06, 0.06, 0.03, '#33454f', { ao: 0 }));
        for (const x of [-W / 2, W / 2]) g.at(x, 1.72, 0.065, g => g.box(0.06, 1.02, 0.03, '#33454f', { ao: 0 }));
        g.push().t(0, 2.23 - H / 2, 0.075);
        napis(g, ru, H, '#1b2830', { t: H * 0.17 });
        g.pop();
      },
      Math.PI
    );
    g.at(KON + 24, 0.2, 14.6, g => addProp(g, 'nadrazi', 3 + (seed & 31), { on: sv }), Math.PI);
    g.at(KON - 11, 0.25, 6.3, g => addProp(g, 'lavicka', 5, {}), Math.PI);
    for (const x of [-32, -13, 13, 34]) g.at(KON + x, 0.25, 7, g => addProp(g, 'lampa_ulice', 4 + x, { on: sv }), Math.PI);
    J.add(kus(g, { snih: SEZ.snih * 0.85 }));
    const mrzne = temp() < 1 && pocasi().druh !== 'dest',
      kab = oknoVagonu({ mrzne, prsi: pocasi().druh === 'dest', seed: 11 + (seed % 60) }),
      dym = para(-10, KON + 60, e.q > 0 ? 26 : 12, seed),
      // světlo z oken vlaku běží po sněhu
      pruhy = new THREE.Group(),
      mP = new THREE.MeshBasicMaterial({ map: zareTex(), color: 0xff9a48, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = -5; i <= 5; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 5.4).rotateX(-Math.PI / 2), mP);
      m.position.set(i * 1.95, -0.62, 5.4);
      pruhy.add(m);
    }
    J.add(kab.g, dym.g, pruhy);
    const lampa: Lamp = { x: 0, y: 0, z: 0, color: 0xffa050, int: 0, dist: 4.5, flicker: 0.12, prio: 200, plamen: true, quiet: true },
      nastL: Lamp[] = sv ? [-13, 13].map(x => ({ x: KON + x, y: 5.2, z: 6, color: 0xffc27a, int: 26, dist: 16, prio: 60 })) : [],
      den = venku > 0.5,
      n = naladaOci({ hazeA: 0.94, fog: den ? 0.02 : 0.03, vig: 0.66 });
    if (!den) {
      n.expo = 1.85;
      n.sunI = 1.5;
    }
    const cP = new THREE.Color();
    let zni = 0,
      spoj = -1,
      klepK = 9;
    return {
      s: [12, 7.6],
      jeviste: J,
      nalada: n,
      lampy: [lampa, ...nastL],
      pred: 46,
      kus: 120,
      dolu: 3,
      kraj: [1.5, 0.8],
      tik(t, p, dt) {
        // krátká podoba začne až před stanicí
        const D = o.ms ? o.ms / 1000 : t && p ? t / p : 12,
          T = 12 - D + t,
          X = kde(T),
          v = clamp((kde(T + 0.05) - kde(T - 0.05)) / 0.1 / V0, 0, 1),
          h = hlava(t, 0.8);
        // kolo přejede spoj každých 12,5 metru, dvakrát těsně za sebou
        const sp = Math.floor(X / 12.5);
        klepK += dt;
        if (sp !== spoj) {
          spoj = sp;
          klepK = 0;
          if (v > 0.06) audio.sfx('koleje', { vol: 0.25 + 0.3 * v, rate: 0.7 + 0.3 * v });
        }
        const klep = v * (Math.exp(-klepK * 11) + 0.8 * Math.exp(-Math.max(0, klepK - 0.16) * 11) * (klepK > 0.16 ? 1 : 0)),
          kyv = Math.sin(t * 1.9) * 0.5 + Math.sin(t * 3.1 + 2) * 0.35;
        if (T > 0.6 && zni < 1 && D > 9) {
          zni = 1;
          audio.sfx('houkani', { vol: 0.5 });
        }
        if (T > BRZDI + 0.4 && zni < 2) {
          zni = 2;
          audio.sfx('brzdy', { vol: 0.4 });
        }
        if (T > BRZDI + DOBA - 0.35 && zni < 3) {
          zni = 3;
          audio.sfx('steam', { vol: 0.5 });
        }
        ves.tik(t);
        const oko: V3 = [X + h.x, 2.96 + h.y - klep * 0.004, -1.2],
          sila = noc() * (0.9 + 0.1 * Math.sin(t * 13) * Math.sin(t * 7.3));
        kab.g.position.set(X, 2.95, 0);
        kab.g.rotation.z = kyv * 0.0035 * v;
        kab.tik(t, klep, sila, venku);
        lampa.x = X + kab.lampa[0] + kyv * 0.07 * (0.3 + v);
        lampa.y = 2.95 + kab.lampa[1];
        lampa.z = kab.lampa[2];
        lampa.int = 0.62 * sila;
        pruhy.position.x = X;
        mP.opacity = 0.2 * sila * (1 - hladceji(BRZDI + 1.6, BRZDI + 3, T));
        dym.tik(oko, cP.setHex(n.sky).multiplyScalar(li(0.55, 1.1, venku)));
        // z okna vlaku padá světlo i na nástupiště: ze tmy vyjede jméno města
        const K: Kuzel[] = [],
          na = hladceji(BRZDI + 1, BRZDI + 3.4, T) * noc();
        if (na > 0.01)
          K.push({ p: [X + 0.5, 3.5, 0.4], l: [X - 0.05, 1.55, 5], barva: 0xffb468, int: 9 * na, uhel: 0.82, dal: 24, mlha: 0.018 * na });
        e.kuzely = K;
        const doJizdy = li(0.17, 0, hladceji(1, BRZDI + DOBA - 1, T)),
          nahoru = li(-0.035, -0.06, hladceji(BRZDI, BRZDI + DOBA, T));
        return {
          p: oko,
          l: [oko[0] + Math.tan(doJizdy) * 10 + h.lx * 0.6, oko[1] + nahoru * 10 + h.ly, oko[2] + 10],
          f: 52,
          roll: h.roll + kyv * 0.002 * v,
          near: 0.2,
          far: 720,
          opar: 34,
          dal: 330,
          vlocky: 1.3,
          svit: svetlo(0, 0.2, den ? 0.5 : 0.185)
        };
      }
    };
  });
}
/** Za volantem v noci: světlomety, sníh proti sklu a prázdná cesta. */
export function vuz(G: Game, o: VolbyPohledu): Zaber | null {
  const kraj = MESTO[S.city]?.kraj ?? 'stred',
    cil = MESTO[o.mesto ?? ''],
    e = G.e,
    V = vozidlo(
      o.auto ?? 'pesky',
      S.parta.find(q => !q.vyp),
      o.up
    );
  if (!V) return null;
  const seed = hash('vuz' + S.city + (o.mesto ?? '')) >>> 0,
    r = rng(seed),
    DOBA = 9.5,
    CELKEM = V.v * DOBA,
    kolej = V.cesta === 'kolej',
    // v zimě se mezi městy u velkých řek jezdí po ledě
    led = !kolej && !!o.mesto && stavCest(S.city, o.mesto) === 'led',
    BREH = 21,
    J = new THREE.Group();
  return vKraji(kraj, () => {
    const mrzne = temp() < 2,
      // kolem čeho se cestou projede
      ZNACKA = Math.round((CELKEM * 0.42 + 35) / 42) * 42 - 19,
      OCI = CELKEM * 0.74 + 34,
      SVETLO = CELKEM + 190,
      K = krajina({
        kraj,
        seed,
        x0: -50,
        x1: CELKEM + 330,
        obe: true,
        hloubka: 238,
        cesta: V.cesta,
        nasep: kolej ? 0.7 : 0.35,
        reka: led ? BREH : undefined,
        q: e.q,
        hust: 1.15,
        volno: (x, z) => (Math.hypot(x - SVETLO, z + 26) < 17 ? 1 : 0),
        holo: (x, z) => Math.abs(z) < (led ? BREH + 3 : 9) || (Math.abs(x - OCI) < 13 && z > 0 && z < 26)
      }),
      // na ledu se stojí na něm, ne na dně pod ním
      Yv = (x: number, z: number) => (led && Math.abs(z) < BREH - 2 ? 0 : K.Y(x, z));
    J.add(
      K.g,
      kolej ? kolejnice(-20, CELKEM + 260, 0) : led ? zamrzla(-20, CELKEM + 260, seed & 1023, BREH) : silnice(-20, CELKEM + 260, seed & 1023)
    );
    if (!led) J.add(sloupy(K.Y, -40, CELKEM + 280, kolej ? 6.4 : 8.6, 42));
    const pat = kolej || led ? null : patniky(K.Y, -20, CELKEM + 200),
      g = new GB(seed & 511);
    if (pat) J.add(pat.g);
    // cedule: kam to vede a jak je to daleko
    if (cil) {
      const ru = cil.ru.toUpperCase(),
        // u trati se počítají kilometry po trati a jen ty, které ještě zbývají
        km = String(Math.max(1, Math.round(o.zbyva ?? kmM(S.city, cil.id)))),
        H = Math.min(0.34, 2.6 / ru.length),
        W = Math.max(1.9, ru.length * 0.98 * H + 0.4),
        z = kolej ? 3.9 : 5.6,
        y = Yv(ZNACKA, z);
      g.at(
        ZNACKA,
        y - 0.2,
        z,
        g => {
          for (const x of [-W * 0.34, W * 0.34]) g.at(x, 0, -0.05, g => g.cyl(0.04, 0.045, 3.1, '#7a7a74', { seg: 7 }));
          g.at(0, 1.95, 0, g => g.box(W, 1.12, 0.05, '#c9c7ba', { ao: 0, j: 0.03 }));
          g.at(0, 2.0, 0.027, g => g.box(W - 0.1, 1.02, 0.004, '#27507a', { ao: 0, j: 0.03 }));
          g.push().t(0, 2.58, 0.036);
          napis(g, ru, H, '#e4e2d8', { t: H * 0.17 });
          g.pop();
          g.push().t(0, 2.14, 0.036);
          napis(g, km, 0.27, '#e4e2d8', { t: 0.046 });
          g.pop();
          // pár děr po brocích
          for (let i = 0; i < 5; i++)
            g.at(r.f(-W / 2.4, W / 2.4), r.f(2.05, 2.95), 0.0375, g =>
              g
                .push()
                .rx(Math.PI / 2)
                .cyl(0.018, 0.018, 0.001, '#171717', { seg: 6 })
            );
        },
        -Math.PI / 2 - 0.12
      );
    }
    // zapadlá auta u cesty
    for (const [i, d] of (kolej ? ['kontejner'] : ['vrak', 'zigulik']).entries()) {
      const x = CELKEM * (0.2 + i * 0.44) + 14,
        z = (i ? 1 : -1) * r.f(6.6, 8);
      g.at(x, Yv(x, z) - 0.28, z, g => addProp(g, d as any, 5 + i, {}), r.f(-0.5, 0.5));
    }
    J.add(kus(g, { snih: SEZ.snih * 0.9 }));
    // někde vepředu někdo svítí
    const ves = vesnice(K.povrch, kraj, SVETLO, -26, 1, 0, 3),
      dalka = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: zareTex(), color: 0xffa24c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
      );
    dalka.position.set(SVETLO - 4, K.Y(SVETLO, -26) + 1.7, -22.6);
    dalka.scale.setScalar(3.4);
    J.add(ves.g, dalka);
    // odrazky patníků a oči zvířat vracejí světlo zpátky řidiči
    const lesk = (barva: number, k: number) => {
        const s = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: zareTex(),
            color: barva,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            opacity: 0
          })
        );
        s.scale.setScalar(k);
        J.add(s);
        return s;
      },
      odr = (pat?.odrazky ?? []).filter(q => q[0] > 6).map(q => ({ q, s: lesk(q[2] > 0 ? 0xff5a30 : 0xffe9c0, 0.24) })),
      oci = [0, 1, 2].map(i => ({
        od: [OCI + 3 + i * 2.6, 11.5 + i * 3.1] as [number, number],
        v: 0.62 + i * 0.06,
        s: [lesk(0xa9ffb0, 0.2), lesk(0xa9ffb0, 0.2)]
      }));
    J.add(V.g);
    const n: Mood = { ...naladaOci({}, 1, 1), sunI: 0.62, hemI: 0.42, hazeA: 0.96, fog: 0.07, vol: 1, expo: 1.7, vig: 0.72 },
      lampa: Lamp | null = V.lampa
        ? {
            x: 0,
            y: 0,
            z: 0,
            color: V.lampa.color,
            int: 0,
            dist: V.lampa.dist,
            flicker: V.lampa.plamen ? 0.14 : 0.03,
            prio: 200,
            plamen: V.lampa.plamen,
            quiet: true
          }
        : null,
      posun = kolej ? 0 : V.v > 3 ? 0.7 : 0.4;
    let zni = 0,
      spoj = 0,
      klepK = 9,
      krok = 0;
    return {
      s: [DOBA, 6.4],
      jeviste: J,
      nalada: n,
      lampy: lampa ? [lampa] : [],
      pred: 11,
      kus: 70,
      dolu: 1.5,
      kraj: [1.3, 0.9],
      tik(t, p, dt) {
        const T = p * DOBA,
          X = V.v * T,
          h = hlava(t, 0.9),
          zat = Math.sin(T * 0.55 + 0.4) * 0.5 + Math.sin(T * 1.3) * 0.2,
          rychl = p > 0 && t > 0 ? (V.v * T) / t : V.v,
          Zv = posun + zat * (kolej ? 0 : 0.35);
        let hazi = 0;
        if (kolej) {
          const sp = Math.floor(X / 12.5);
          klepK += dt;
          if (sp !== spoj) {
            spoj = sp;
            klepK = 0;
            audio.sfx('koleje', { vol: 0.35 });
          }
          hazi = Math.exp(-klepK * 10) * 0.012;
        } else if (V.v > 3) hazi = (Math.sin(X * 0.9) * 0.4 + Math.sin(X * 2.3 + 1) * 0.3 + Math.sin(X * 0.31) * 0.6) * 0.009;
        else {
          // krok: hlava se zhoupne a sníh zavrže
          const f = T * 1.85;
          hazi = Math.abs(Math.sin(f * Math.PI)) * 0.045;
          if (Math.floor(f) !== krok) {
            krok = Math.floor(f);
            audio.sfx(mrzne ? 'step_snow' : 'step_floor', { vol: 0.4, rate: 0.9 + (krok % 2) * 0.08 });
          }
        }
        hazi *= V.tres || 1;
        if (zni < 1 && T > 0.1) {
          zni = 1;
          if (['ziguli', 'uaz', 'zil', 'kamaz', 'ural', 'motorova'].includes(o.auto ?? '')) audio.sfx('motor', { vol: 0.4 });
          if (o.auto && !maMotor(o.auto)) hrajVuz('jed', o.auto, true, 0.6);
          if (naUhli(o.auto)) audio.sfx('steam', { vol: 0.5 });
          if (['vlak', 'kolos'].includes(o.auto ?? '')) audio.sfx('motor_nahoru', { vol: 0.6, rate: o.auto === 'kolos' ? 0.55 : 0.68 });
        }
        V.g.position.set(X, hazi * 0.6, Zv);
        V.g.rotation.set(Math.sin(X * 0.5) * 0.004 * V.tres, -zat * (kolej ? 0 : 0.018), Math.sin(X * 0.8) * 0.004 * V.tres);
        V.tik(t, dt, rychl, zat);
        const M = (q: V3): V3 => [X + q[0], q[1] + hazi * 0.6, Zv + q[2]],
          mih = V.lampa?.plamen ? 0.92 + 0.08 * Math.sin(t * 11) * Math.sin(t * 6.1) : 1;
        if (lampa && V.lampa) {
          [lampa.x, lampa.y, lampa.z] = M(V.lampa.p);
          lampa.int = V.lampa.int * mih;
        }
        const nabeh = hladce(0.1, 0.9, T),
          K3: Kuzel[] = V.svetla.map((q, i) => ({
            ...q,
            p: M(q.p),
            l: M([q.l[0], q.l[1], q.l[2] + zat * 1.2]),
            int: q.int * nabeh * mih * (i === 1 && Math.sin(t * 37) > 0.93 ? 0.3 : 1)
          }));
        e.kuzely = K3;
        const dosah = V.svetla[0].dal,
          oko = M([V.oko[0] + 0, V.oko[1] + h.y + hazi * 0.5, V.oko[2] + h.x]);
        for (const { q, s } of odr) {
          const d = q[0] - X;
          s.position.set(...q);
          s.material.opacity = d < 3 ? 0 : 0.9 * hladce(dosah * 1.15, dosah * 0.4, d) * hladce(3, 8, d) * nabeh;
        }
        // oči: nejdřív svítí ze tmy, pak se jedny po druhých odvrátí
        oci.forEach((z, i) => {
          const d = z.od[0] - X,
            k = hladce(OCI - X < 90 ? 90 : 60, 40, d) * hladce(6, 16, d),
            mrk = Math.sin(t * 1.7 + i * 2.3) > 0.985 ? 0 : 1,
            pryc = hladce(z.v + 0.2, z.v + 0.26, p),
            [x, zz] = z.od,
            y = K.Y(x, zz) + 0.62;
          z.s.forEach((s, j) => {
            s.position.set(x + pryc * 1.2, y + Math.sin(t * 0.8 + i) * 0.015, zz + (j ? 0.05 : -0.05) + pryc * 1.5);
            s.material.opacity = 0.95 * k * mrk * (1 - pryc) * hladce(0.36, 0.46, p);
          });
        });
        dalka.material.opacity = 0.75 * (0.9 + 0.1 * Math.sin(t * 5));
        const vz = V.v > 3 ? 14 : 9;
        return {
          p: oko,
          l: [oko[0] + vz, oko[1] - V.dolu * vz + h.ly * 0.8, oko[2] - zat * 0.25 + h.lx * 0.9],
          f: 56,
          roll: h.roll + Math.sin(X * 0.5) * 0.004 * V.tres,
          near: 0.12,
          far: 520,
          opar: 30,
          dal: 190,
          vlocky: 1.7,
          box: 27,
          hvezdy: 0.8,
          den: 0,
          mraky: 0.3,
          svit: [0.62, 0.36, -0.7]
        };
      },
      konec() {
        V.konec?.();
      }
    };
  });
}
