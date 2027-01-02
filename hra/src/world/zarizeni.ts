// Čím jsou zařízené místnosti druhé generace: nemocnice, kasárna, metro, štoly, chrámy, lodě…
import type { Floor, Put, Room } from './interior';
import type { Rng } from '../core/rng';
import { E_WALL } from './level';
import type { RT } from './plan';
import { jeVestibul, zaridVestibul } from './metro-vestibul';
export interface PO {
  walls?: string;
  mid?: boolean;
  on?: boolean;
  broken?: boolean;
  /** smí stát i před oknem */ okna?: boolean;
}
/** P = ke zdi nebo doprostřed, M = pravidelná mřížka řad, r = náhoda, sv = jde proud. */
export interface Zar {
  F: Floor;
  R: Room;
  r: Rng;
  sv: boolean;
  P: (k: string, o?: PO) => Put | null;
  /** n kusů ke zdi */ N: (k: string, n: number, o?: PO) => number;
  /** mřížka: rozestup sx × sz, okraj od zdí, nejvýš n */ M: (
    k: string,
    sx: number,
    sz: number,
    o?: PO & { okraj?: number; n?: number; ry?: number; sance?: number }
  ) => number;
  m: (p: number, f: () => void) => void;
}
const PI = Math.PI;
/** Jídelní stoly i se židlemi. Kde se vaří, tam se dá sednout ke každému; v opuštěné jídelně zbyl jeden celý a ostatní židle někdo roztahal. */
function stolovani({ F, R, r, N }: Zar, n: number) {
  const zije = !!F.o.zije;
  let k = 0;
  for (let z = R.z0 + 2; z + 2 <= R.z1 && k < n; z += 4)
    for (let x = R.x0 + 1; x + 2 <= R.x1 && k < n; x += 3) {
      if (!F.polozka(R, 'stul', x, z, 0, { broken: !zije && k > 0 && r.ch(F.b.ruin * 0.35) })) continue;
      const cely = zije || !k;
      let sedi = 0;
      for (const [dx, dz] of r.shuf([
        [0, -1],
        [1, 1],
        [1, -1],
        [0, 1]
      ]))
        if (r.ch(sedi < 2 && cely ? 1 : zije ? 0.55 : 0.2) && F.polozka(R, 'zidle', x + dx, z + dz, dz < 0 ? 0 : PI, {})) sedi++;
      k++;
    }
  // kam se řada nevešla, tam stojí aspoň stolek pro dva
  if (!k) {
    const s = F.place(R, 'stul', { mid: true });
    if (s) for (const dz of [-1, 1]) F.polozka(R, 'zidle', Math.round(s.x - 1), Math.round(s.z - 0.5) + dz, dz < 0 ? 0 : PI, {});
  }
  if (!zije) N('zidle', 3, { mid: true });
}
/** Kam se dívají lidé v lavicích: k oltáři, ať je od lodi na kterékoliv straně. */
function kOltari(F: Floor, R: Room): number {
  const O = F.rooms.find(q => (q.type as string) === 'oltar');
  if (!O) return PI;
  const dx = (O.x0 + O.x1 - R.x0 - R.x1) / 2,
    dz = (O.z0 + O.z1 - R.z0 - R.z1) / 2;
  return Math.abs(dz) >= Math.abs(dx) ? (dz < 0 ? PI : 0) : dx < 0 ? -PI / 2 : PI / 2;
}
/** Čelo sálu: zeď, na kterou se plátno vejde, a co nejblíž jejímu středu. Když je v ní okno nebo dveře, otočí se celý sál k boční zdi. */
function celoSalu(F: Floor, R: Room) {
  const L = F.lvl,
    cely = (s: 'N' | 'W') => {
      const N = s === 'N',
        [u0, u1, v0, v1] = N ? [R.x0, R.x1, R.z0, R.z1] : [R.z0, R.z1, R.x0, R.x1];
      let o: { c: number; d: number } | null = null;
      for (let u = u0; u + 6 <= u1; u++) {
        let ok = true;
        for (let i = u; i < u + 6 && ok; i++)
          ok = (N ? L.edge(i, v0, 0, -1) : L.edge(v0, i, -1, 0)) === E_WALL && (N ? F.room(i, v0) : F.room(v0, i))?.id === R.id;
        const d = Math.abs(u + 3 - (u0 + u1) / 2);
        if (ok && (!o || d < o.d)) o = { c: u + 3, d };
      }
      // zrcadlově: zeď W běží při pohledu ze sálu opačným směrem než její souřadnice
      return o && v1 - v0 >= 6 ? { s, u0, u1, v0, v1, d: o.d, c: N ? o.c : u0 + u1 - o.c, ry: N ? 0 : PI / 2 } : null;
    },
    A = cely('N'),
    B = cely('W');
  return A && (!B || A.d <= B.d + 2) ? A : B;
}
type Fn = (z: Zar) => void;
export const ZARIZENI: Partial<Record<RT, Fn>> = {
  // ——— venkov ———
  kuchyn_pec({ P, m, r }) {
    P('pec_ruska', { walls: 'NW', on: r.ch(0.4) }) || P('kamna', { walls: 'NW' });
    if (P('kuch_stul')) {
      P('zidle');
      m(0.6, () => P('zidle'));
    }
    P('police_kompoty', { walls: 'NW' });
    m(0.4, () => P('linka', { walls: 'NW' }));
    m(0.3, () => P('lednice', { walls: 'NW' }));
    m(0.3, () => P('kober_zed', { walls: 'NW' }));
  },
  sin({ P, m }) {
    P('botnik', { walls: 'NW' });
    m(0.45, () => P('truhla_malovana', { walls: 'NW' }));
    m(0.3, () => P('krabice'));
  },
  svetnice({ F, P, m, r, sv }) {
    const v = F.b.styl === 'asie' || F.b.styl === 'kazach' || F.b.styl === 'kavkaz';
    if (v) {
      P('stul_caj', { mid: true });
      P('lehatko_jurta', { walls: 'NW' });
      m(0.6, () => P('lehatko_jurta'));
      P('kober_zed', { walls: 'NW' });
    } else {
      P(r.ch(0.6) ? 'postel' : 'pohovka');
      if (P('stul', { mid: true })) P('zidle', { mid: true });
      m(0.5, () => P('kober_zed', { walls: 'NW' }));
      m(0.5, () => P('kober_zem', { mid: true }));
    }
    P('truhla_malovana', { walls: 'NW' });
    m(0.4, () => P('televize', { walls: 'NW', on: r.ch(0.4) && sv }));
    m(0.35, () => P('siciak'));
    m(0.25, () => P('tkalcovsky_stav', { walls: 'NW' }));
    m(0.5, () => P('kvetina'));
  },
  komora({ P, N, m }) {
    N('police_kompoty', 2, { walls: 'NW' });
    P('hromada_brambor');
    m(0.5, () => P('bedna'));
    m(0.5, () => P('krabice'));
    m(0.3, () => P('sane_naklad'));
  },
  jurta({ P, m }) {
    P('ohniste_jurta', { mid: true, on: true });
    P('lehatko_jurta', { walls: 'NW' });
    P('lehatko_jurta');
    P('truhla_malovana', { walls: 'NW' });
    m(0.5, () => P('kober_zed', { walls: 'NW' }));
    m(0.4, () => P('stul_caj', { mid: true }));
    m(0.3, () => P('tkalcovsky_stav', { walls: 'NW' }));
  },
  sklep({ P, N, m, r }) {
    N('police_kompoty', r.int(1, 3), { walls: 'NW' });
    P('hromada_brambor');
    m(0.6, () => P('hromada_uhli'));
    N(r.pick(['bedna', 'krabice']), r.int(1, 3));
    m(0.4, () => P('regal', { walls: 'NW' }));
    m(0.3, () => P('sut'));
    m(0.25, () => P('kufr'));
  },
  // ——— nemocnice, lázně ———
  rentgen({ P, m, sv }) {
    P('rentgen', { walls: 'NW', on: sv });
    P('psaci_stul');
    P('skrin_leky', { walls: 'NW' });
    m(0.5, () => P('luzko'));
  },
  lekarna({ P, N }) {
    N('skrin_leky', 3, { walls: 'NW' });
    P('pult_obchod', { mid: true }) || P('pult_obchod');
    P('kasa');
    P('regal', { walls: 'NW' });
  },
  recepce({ P, N, m, sv }) {
    P('recepce', { walls: 'NW', on: sv }) || P('recepce', { mid: true });
    N('kreslo', 2);
    P('palma') || P('kvetina');
    m(0.5, () => P('kufry'));
    m(0.4, () => P('lavice_cekarna'));
  },
  luzka({ R, P, M, N, m, r }) {
    const v = R.x1 - R.x0 >= R.z1 - R.z0;
    M('luzko', v ? 2 : 3, v ? 3 : 2, { okraj: 0, n: 6, sance: 0.9 }) || N('luzko', 4);
    P('kapacka');
    m(0.4, () => P('skrin_leky', { walls: 'NW' }));
    m(0.4, () => P('zidle'));
    void r;
  },
  operace({ P, N, sv }) {
    P('operacni_stul', { mid: true });
    P('lampa_operacni', { mid: true, on: sv }) || P('lampa_operacni', { on: sv });
    N('skrin_leky', 2, { walls: 'NW' });
    P('kapacka');
    P('umyvadlo', { walls: 'NW' });
  },
  marnice({ M, N, P, sv }) {
    M('operacni_stul', 3, 3, { okraj: 1, n: 4 });
    N('mraznicka_lab', 2, { walls: 'NW', on: sv });
    P('sut');
  },
  chodba_b({ P, m }) {
    m(0.5, () => P('skrinky', { walls: 'NW' }));
    m(0.5, () => P('sut'));
    m(0.35, () => P('bedna'));
    m(0.3, () => P('lavice_cekarna', { walls: 'NW' }));
  },
  bazen({ P, N, m }) {
    P('bazen', { mid: true });
    N('lavice_cekarna', 2, { walls: 'NW' });
    m(0.6, () => P('palma'));
    m(0.5, () => P('sut'));
  },
  lazen({ M, P, N }) {
    M('vana_lecebna', 2, 3, { okraj: 1, n: 6 });
    N('skrinky', 2, { walls: 'NW' });
    P('palma');
    P('skrin_leky', { walls: 'NW' });
  },
  umyvarna({ N, m, P }) {
    N('zachod', 2, { walls: 'NWE' });
    N('umyvadlo', 4, { walls: 'NW' });
    N('zachod', 1);
    m(0.3, () => P('sut'));
  },
  // ——— úřad, hotel, kultura ———
  archiv({ N, P, M }) {
    N('kartoteka', 4, { walls: 'NW' });
    M('regal_knihy', 4, 2, { okraj: 1, n: 3 }) || N('regal_knihy', 2, { walls: 'NWE' });
    P('psaci_stul');
    P('zidle');
    P('krabice');
  },
  prepazky({ F, R, M, N, P, sv }) {
    // podle cedule: za přepážkami pošty se třídí, na radnici visí plán města a světlá místa po tom, co se sundalo
    const dal = (F.b.name === 'ПОЧТА' && ['trideni', 'vozik_posta', 'pytle_posta']) || (F.b.name === 'ГОРСОВЕТ' && ['plan_ulic', 'otisky_zed']) || [];
    F.navic(R, () =>
      dal.forEach(
        k => P(k, { walls: 'NW', on: sv }) || (k !== 'otisky_zed' && P(k, { walls: 'NW', mid: true, on: sv })) || (k === 'pytle_posta' && P(k))
      )
    );
    // kde jsou v zadní zdi okna nebo dveře, stojí přepážky v řadě před ní
    if (N('prepazka', 4, { walls: 'NW', on: sv }) < 2) M('prepazka', 4, 3, { okraj: 1, n: Math.max(2, Math.floor((R.x1 - R.x0 - 1) / 4)), on: sv });
    M('lavice_cekarna', 4, 2, { okraj: 1, n: 4 });
    P('prapory');
    P('busta');
    P('kvetina');
  },
  zasedacka({ M, N, P }) {
    M('stul_dlouhy', 3, 4, { okraj: 1, n: 2 });
    N('zidle', 7, { mid: true });
    // mapa potřebuje kus holé zdi, prapory se vejdou kamkoliv
    P('mapa_stena', { walls: 'NW' });
    P('busta', { walls: 'NW' });
    N('prapory', 2, { walls: 'NW' });
  },
  velin({ N, P, sv }) {
    // kde jsou v zadní zdi jen okna, stojí pracoviště volně před nimi
    N('pult', 2, { walls: 'NW', on: sv }) || P('pult', { walls: 'N', mid: true, on: sv }) || P('pult', { walls: 'W', mid: true, on: sv });
    P('mapa_stena', { walls: 'NW', on: sv });
    P('kreslo');
    P('rozvadec', { on: sv });
    P('radiotocka', { walls: 'NW' });
  },
  reditel({ P, m, sv }) {
    P('psaci_stul', { mid: true, on: sv }) || P('psaci_stul', { on: sv });
    P('kreslo');
    P('busta', { walls: 'NW' });
    m(0.7, () => P('trezor_velky', { walls: 'NW' }));
    P('regal_knihy', { walls: 'NW' });
    P('prapory', { walls: 'NW' });
    P('kober_zem', { mid: true });
    P('kartoteka', { walls: 'NW' });
    m(0.4, () => P('globus'));
  },
  herna({ P, N }) {
    P('kulecnik', { mid: true });
    N('zidle', 3);
    P('kreslo');
    P('sachy') || P('kuch_stul');
  },
  bar({ P, N, m, sv }) {
    P('bar', { walls: 'NW', on: sv }) || P('bar', { on: sv });
    N('kuch_stul', 3, { mid: true });
    N('zidle', 4, { mid: true });
    m(0.5, () => P('palma'));
    P('radiotocka', { walls: 'NW' });
  },
  hpokoj({ P, m, r, sv }) {
    P('postel', { walls: 'NW' }) || P('postel');
    m(0.4, () => P('postel'));
    P('skrin', { walls: 'NW' });
    m(0.6, () => P('umyvadlo', { walls: 'NW' }));
    m(0.5, () => P('lampa', { on: r.ch(0.5) && sv }));
    m(0.45, () => P('kufry'));
    m(0.4, () => P('televize', { walls: 'NW' }));
    m(0.5, () => P('kober_zem', { mid: true }));
  },
  chodba_h({ P, M, m }) {
    M('koberec_dlouhy', 5, 5, { okraj: 0, n: 6, ry: PI / 2 });
    m(0.6, () => P('palma'));
    m(0.5, () => P('kreslo'));
  },
  knihovna({ M, N, P, sv }) {
    N('regal_knihy', 3, { walls: 'NW' });
    M('regal_knihy', 4, 3, { okraj: 1, n: 4 });
    P('psaci_stul', { on: sv });
    P('globus');
    P('zidle');
  },
  promitac({ F, R, P, N, sv }) {
    // míří do sálu, ať je kterýmkoliv směrem
    const S = F.rooms.find(q => q.type === 'sal'),
      dx = S ? S.x0 + S.x1 - R.x0 - R.x1 : 0,
      dz = S ? S.z0 + S.z1 - R.z0 - R.z1 : -1,
      walls = Math.abs(dz) >= Math.abs(dx) ? (dz < 0 ? 'S' : 'N') : dx < 0 ? 'E' : 'W';
    P('promitacka', { walls, on: sv }) || P('promitacka', { mid: true, on: sv }) || P('promitacka', { on: sv });
    P('regal', { walls: 'NW' });
    N('krabice', 2);
    P('zidle');
  },
  hudebna({ P, N }) {
    P('piano', { walls: 'NW' });
    P('bubny');
    N('zidle', 4, { mid: true });
    P('gramofon') || P('radiotocka', { walls: 'NW' });
  },
  // ——— výroba ———
  hala({ M, N, P, sv, r }) {
    M('soustruh', 5, 4, { okraj: 2, n: 6 });
    P('lis', { mid: true });
    P('dopravnik', { mid: true, on: sv });
    N('rozvadec', 2, { walls: 'NW', on: sv });
    P('ventilator', { walls: 'NW', on: sv });
    N('bedna', r.int(2, 4));
    P('regal_dily', { walls: 'NW' });
    P('sut');
  },
  hala_pec({ M, N, P, sv, r }) {
    M('pec_tavici', 7, 5, { okraj: 2, n: 3 });
    for (const p of [1, 2]) if (r.ch(0.5)) P('ingoty', { on: sv && p === 1 });
    P('lis', { mid: true });
    P('dopravnik', { mid: true });
    N('bedna', 2);
    P('ventilator', { walls: 'NW', on: sv });
    P('sut');
  },
  satna_p({ N, P }) {
    N('skrinky', 5, { walls: 'NW' });
    N('lavicka_metro', 2, { mid: true });
    P('umyvadlo', { walls: 'NW' });
  },
  rozvodna({ N, P, sv }) {
    N('rozvodna', 2, { walls: 'NW', on: sv });
    P('transformator', { mid: true });
    N('rozvadec', 2, { walls: 'NW', on: sv });
  },
  dilna({ N, P, sv }) {
    P('ponk', { walls: 'NW' });
    N('regal_dily', 2, { walls: 'NW' });
    P('soustruh');
    N('bedna', 2);
    P('kamna_plech', { walls: 'NW', on: sv });
  },
  sklad_v({ M, N, r }) {
    M('regal', 3, 3, { okraj: 1, n: 10, sance: 0.85 });
    N('bedna', r.int(3, 6));
    N('krabice', 3);
  },
  stodola({ P, N, m }) {
    P('stoh');
    m(0.5, () => P('traktor', { mid: true }));
    N('pytle_obili', 3);
    P('hromada_brambor');
    m(0.5, () => P('vuz', { mid: true }));
    m(0.4, () => P('sane_naklad'));
    m(0.5, () => P('bedna'));
  },
  hangar({ P, N, m, r }) {
    P(r.pick(['kamaz', 'uaz', 'ural', 'zil']), { mid: true, broken: true }) || P('zigulik', { mid: true });
    N('sudy_nafty', 2);
    P('ponk', { walls: 'NW' });
    N('regal_dily', 2, { walls: 'NW' });
    N('bedna', 3);
    m(0.4, () => P('motor_lod'));
  },
  lampovna({ N, P }) {
    P('regal', { walls: 'NW' });
    N('skrinky', 3, { walls: 'NW' });
    P('ponk');
  },
  turbiny({ M, N, sv }) {
    M('turbina', 6, 5, { okraj: 2, n: 3, ry: 0 });
    N('rozvodna', 2, { walls: 'NW', on: sv });
    N('rozvadec', 2, { on: sv });
  },
  // ——— nádraží, obchod ———
  uschovna({ N, P }) {
    N('regal', 3, { walls: 'NW' });
    N('kufry', 4);
    P('pult_obchod');
  },
  pokladna({ N, P, m }) {
    N('pokladna', 2);
    P('psaci_stul');
    m(0.4, () => P('trezor', { walls: 'NW' }));
  },
  cekarna_n({ M, N, P }) {
    M('lavice_cekarna', 5, 3, { okraj: 1, n: 8, sance: 0.9 });
    P('vaha');
    N('kufry', 2);
    N('palma', 2);
    P('prapory', { walls: 'NW' });
  },
  trznice({ M, N, P }) {
    M('pult_obchod', 4, 3, { okraj: 1, n: 8 });
    P('vaha');
    N('regal', 2, { walls: 'NW' });
    N('krabice', 3);
  },
  // ——— vojáci, vězení ———
  noclehy({ R, M, N, P, m }) {
    const v = R.x1 - R.x0 >= R.z1 - R.z0;
    M('palanda_voj', v ? 2 : 3, v ? 3 : 2, { okraj: 0, n: 7, sance: 0.95 }) || N('palanda_voj', 4);
    N('skrinky', 2, { walls: 'NW' });
    m(0.7, () => P('kamna_plech', { on: true }));
  },
  zbrojnice({ N, P }) {
    N('stojan_zbrani', 2, { walls: 'NW' }) || P('stojan_zbrani', { walls: 'ES' });
    N('bedna_munice', 3);
    P('skrinky', { walls: 'NW' }) || P('skrinky', { walls: 'ES' });
  },
  jidelna_v({ M, N, P }) {
    M('stul_dlouhy', 4, 2, { okraj: 1, n: 4 });
    N('zidle', 4, { mid: true });
    P('kotel_kuchyn', { on: true });
    P('prapory', { walls: 'NW' });
  },
  kuchyn_v({ N, P }) {
    N('kotel_kuchyn', 2, { walls: 'NW', on: true });
    P('sporak', { walls: 'NW' });
    P('linka', { walls: 'NW' });
    P('mrazak');
    P('regal', { walls: 'NW' });
  },
  velitel({ P, m, sv }) {
    P('psaci_stul', { mid: true, on: sv }) || P('psaci_stul', { on: sv });
    P('mapa_stena', { walls: 'NW', on: sv });
    m(0.7, () => P('trezor_velky', { walls: 'NW' }));
    P('postel');
    P('prapory', { walls: 'NW' });
    P('kartoteka', { walls: 'NW' });
    m(0.6, () => P('stojan_zbrani', { walls: 'NW' }));
  },
  straznice({ P, N }) {
    P('stojan_zbrani', { walls: 'NW' });
    if (P('kuch_stul')) N('zidle', 2);
    P('kamna_plech', { on: true });
    P('radiotocka', { walls: 'NW' });
  },
  cela({ N, P }) {
    P('umyvadlo', { walls: 'NW' });
    N('pricna', 2, { walls: 'NWE' });
    P('zachod');
  },
  skladiste_v({ N, r }) {
    N('regal', 4, { walls: 'NW' });
    N('bedna', r.int(3, 5));
    N('bedna_munice', 1);
  },
  // ——— víra ———
  sakristie({ N, P }) {
    N('skrin', 2, { walls: 'NW' });
    P('truhla_malovana', { walls: 'NW' });
    P('svicny', { on: true });
  },
  oltar({ F, P, N }) {
    // ikonostas je stěna sám o sobě: okna za ním zakryje a na zlato svítí zepředu svíčky
    if (F.b.styl !== 'pobalti') P('ikonostas', { walls: 'NW', okna: true, on: true }) || P('ikonostas', { okna: true, on: true });
    P('oltar', { mid: true }) || P('oltar');
    N('svicny', 2, { on: true });
  },
  chram({ F, R, M, N, P }) {
    if (F.b.styl === 'pobalti' || F.b.styl === 'kavkaz') {
      const ry = kOltari(F, R),
        bok = Math.abs(Math.sin(ry)) > 0.5;
      M('lavice_kostel', bok ? 2 : 4, bok ? 4 : 2, { okraj: 1, n: 8, ry });
    } else {
      M('koberec_dlouhy', 6, 4, { okraj: 2, n: 3 });
      N('lavice_kostel', 2);
    }
    N('svicny', 3, { on: true });
    if (!F.rooms.some(q => (q.type as string) === 'oltar')) P('ikonostas', { walls: 'NW', okna: true });
    P('zvon', { mid: true });
  },
  krypta({ M, N, P }) {
    M('sarkofag', 3, 3, { okraj: 1, n: 4 });
    N('svicny', 2, { on: true });
    P('sut');
  },
  poklad({ N, P }) {
    P('trezor_velky', { walls: 'NW' });
    N('truhla_malovana', 2);
    P('sarkofag', { mid: true });
    P('svicny', { on: true });
  },
  cela_m({ P }) {
    P('lehatko_jurta', { walls: 'NW' }) || P('postel');
    P('stojan_kniha');
    P('truhla_malovana');
    P('kober_zem', { mid: true });
  },
  mihrab({ P, M, N }) {
    P('mihrab', { walls: 'N', on: true }) || P('mihrab', { on: true });
    M('koberec_dlouhy', 2, 4, { okraj: 1, n: 4 });
    N('stojan_kniha', 2);
    P('svicny', { on: true });
  },
  nadvori({ P, N }) {
    P('kasna', { mid: true });
    N('dzbany', 2);
    P('lavicka');
    P('lucerna', { on: true, mid: true });
    P('koberce', { walls: 'NW' });
  },
  cajovna({ M, P, N }) {
    M('stul_caj', 3, 3, { okraj: 0, n: 3 });
    P('kober_zed', { walls: 'NW' });
    P('kamna', { walls: 'NW' });
    N('dzbany', 1);
  },
  // ——— metro a bunkry ———
  vestibul(z) {
    const { M, P, N, F } = z;
    if (F.rooms.some(R => jeVestibul(F.b, F.f, R))) return zaridVestibul(z, F.metroSviti());
    M('turniket', 2, 9, { okraj: 1, n: 4 });
    P('pokladna', { walls: 'NW' });
    N('lavicka_metro', 2);
  },
  trh_metro({ M, N, P }) {
    M('stanek', 3, 3, { okraj: 1, n: 4 });
    N('bedna', 2);
    P('svicny', { on: true });
    P('kufry');
  },
  noclehy_m({ M, N, P }) {
    M('stan', 4, 3, { okraj: 0, n: 3 }) || N('siciak', 2);
    P('barel', { on: true, mid: true });
    N('kufry', 2);
    N('pricna', 2, { walls: 'NW' });
  },
  prestup({ M, N, P }) {
    M('sloup_metro', 4, 3, { okraj: 1, n: 6 });
    N('lavicka_metro', 2, { walls: 'NW' });
    P('sut');
  },
  tunel({ F, R, r }) {
    const L = F.lvl,
      v = R.x1 - R.x0 > R.z1 - R.z0,
      n = v ? R.x1 - R.x0 : R.z1 - R.z0;
    // koleje středem, na jedné z nich stojí souprava
    for (let i = 0; i < n; i += 2) F.polozka(R, 'koleje_metro', v ? R.x0 + i : R.x0 + 1, v ? R.z0 + 1 : R.z0 + i, v ? PI / 2 : 0, {}, true);
    const a = r.int(2, Math.max(2, n - 13));
    if (r.ch(0.75)) F.polozka(R, 'vagon', v ? R.x0 + a : R.x0, v ? R.z0 : R.z0 + a, v ? 0 : PI / 2, { on: r.ch(0.4) }, true);
    for (let i = 0; i < 3; i++) F.place(R, 'sut' as any, {});
    void L;
  },
  nastupiste({ M, N, P }) {
    M('sloup_metro', 4, 3, { okraj: 1, n: 14 });
    N('lavicka_metro', 4, { mid: true });
    N('kufry', 2);
    P('barel', { mid: true, on: true });
    N('sut', 2);
  },
  velin_b({ N, P }) {
    N('pult', 3, { walls: 'NW', on: true });
    P('mapa_stena', { walls: 'NW', on: true });
    N('kreslo', 2, { mid: true });
    P('salovy_pocitac', { on: true });
    P('pult', { mid: true, on: true });
  },
  laborator({ M, N, P, sv }) {
    M('stul_lab', 3, 3, { okraj: 1, n: 5 });
    N('mraznicka_lab', 1, { walls: 'NW', on: sv });
    P('skrin_leky', { walls: 'NW' });
    P('salovy_pocitac', { walls: 'NW', on: sv });
    P('umyvadlo', { walls: 'NW' });
  },
  pocitace({ M, N, P }) {
    M('salovy_pocitac', 3, 3, { okraj: 1, n: 8 });
    P('pult', { walls: 'NW', on: true });
    N('ventilator', 1, { walls: 'NW', on: true });
    P('kartoteka', { walls: 'NW' });
  },
  silo({ P, N }) {
    P('raketa_uvnitr', { mid: true, on: true });
    N('rozvadec', 2, { walls: 'NW', on: true });
    P('pult', { walls: 'NW', on: true });
    P('ventilator', { on: true });
  },
  strojovna({ P, N, sv }) {
    P('generator', { on: sv });
    P('motor_lod', { mid: true });
    N('ventilator', 2, { walls: 'NW', on: sv });
    P('rozvadec', { walls: 'NW', on: sv });
    P('transformator', { mid: true });
    P('regal_dily', { walls: 'NW' });
  },
  trezorova({ N, P }) {
    N('trezor_velky', 2, { walls: 'NW' });
    N('trezor', 2, { walls: 'NW' });
    P('bedna_munice');
    P('ingoty');
  },
  // ——— loď ———
  kajuta({ P, m }) {
    P('kajuta_postel', { walls: 'NW' }) || P('kajuta_postel');
    P('skrin', { walls: 'NW' }) || P('kufr');
    m(0.5, () => P('kufr'));
    P('umyvadlo', { walls: 'NW' }) || P('zidle');
  },
  chodba_l({ P, m }) {
    m(0.6, () => P('sut'));
    m(0.5, () => P('krabice'));
  },
  sklad_l({ P, N }) {
    P('hromada_siti');
    N('bedna', 3);
    P('krabice');
  },
  mustek({ P, sv }) {
    P('kormidlo', { mid: true }) || P('kormidlo');
    P('pult', { walls: 'NW', on: sv });
    P('mapa_stena', { walls: 'NW' });
    P('kreslo');
    P('globus');
  },
  kapitan({ P }) {
    P('kajuta_postel', { walls: 'NW' }) || P('kajuta_postel');
    P('psaci_stul', { on: true });
    P('trezor_velky', { walls: 'NW' });
    P('globus');
    P('kober_zem', { mid: true });
  },
  radio({ P, sv }) {
    P('vysilacka', { on: sv });
    P('psaci_stul');
    P('rozvadec', { on: sv });
    P('zidle');
  },
  paluba({ N, P }) {
    N('hromada_siti', 2);
    N('bedna', 3);
    P('sudy_nafty');
  },
  strojovna_l({ M, N, P, sv }) {
    M('motor_lod', 5, 4, { okraj: 1, n: 2 });
    N('rozvadec', 1, { walls: 'NW', on: sv });
    P('ponk', { walls: 'NW' });
    N('bedna', 2);
  },
  podpalubi({ N, P }) {
    N('hromada_siti', 2);
    N('mrazak', 2);
    N('bedna', 6);
    N('sudy_nafty', 2);
    P('krabice');
  },
  // ——— laboratoř ———
  mraznice({ N, sv }) {
    N('mraznicka_lab', 4, { walls: 'NW', on: sv });
    N('mrazak', 2);
  },
  pokus({ P, N, sv }) {
    P('operacni_stul', { mid: true });
    P('lampa_operacni', { mid: true, on: sv });
    P('pult', { walls: 'NW', on: sv });
    P('stul_lab');
    P('sut');
  },
  // ——— důl ———
  stola({ R, M, F, P, r, N }) {
    const v = R.x1 - R.x0 > R.z1 - R.z0;
    // výdřeva a koleje, kde se vejdou
    M('koleje_dul', 1, 1, { okraj: 1, n: 40, ry: v ? PI / 2 : 0 });
    N('vzpera', Math.min(10, Math.round(R.cells.length / 12)), { walls: 'NWSE' });
    if (r.ch(0.7)) P('uhelny_vozik');
    if (r.ch(0.6)) P('lucerna', { on: true });
    if (r.ch(0.5)) P('sut');
    void F;
  },
  sloj({ N, P, m }) {
    N('zila_uhli', 5, { walls: 'NWE' });
    N('vzpera', 3);
    m(0.6, () => P('vrtacka'));
    m(0.5, () => P('uhelny_vozik'));
    P('lucerna', { on: true });
  },
  ruda({ N, P, m }) {
    N('zila_ruda', 5, { walls: 'NWE' });
    N('vzpera', 2);
    m(0.6, () => P('vrtacka'));
    m(0.4, () => P('bedna'));
  },
  zaval({ N, P }) {
    N('sut', 5);
    P('sut_velka');
    N('vzpera', 2, { broken: true });
    P('kufr');
  },
  dilna_d({ N, P }) {
    P('ponk', { walls: 'NW' });
    N('regal_dily', 2, { walls: 'NW' });
    P('klec', { mid: true });
    P('lucerna', { on: true });
    N('bedna', 2);
  },
  jeskyne({ N, P, m }) {
    N('zila_ruda', 3, { walls: 'NWE' });
    P('ohniste', { mid: true, on: true });
    N('siciak', 2);
    m(0.5, () => P('kufr'));
    N('bedna', 2);
  }
};
/** Pult a kasa stojí metr ode zdi: kdo prodává, má kde stát, a z boku se k němu dá dojít. */
function obsluha(F: Floor, R: Room, K: string[], on: boolean): boolean {
  const L = F.lvl,
    // pult je na tři pole, kasa na jedno
    sir = K.map(k => (k === 'kasa' ? 1 : 3)),
    w = sir.reduce((a, b) => a + b, 0);
  for (const N of [true, false]) {
    const [a0, a1, b] = N ? [R.x0, R.x1, R.z0] : [R.z0, R.z1, R.x0],
      na = (a: number, q: number): [number, number] => (N ? [a, b + q] : [b + q, a]),
      volne = (a: number, q: number) => {
        const [x, z] = na(a, q);
        return F.room(x, z) === R && !L.solid[L.i(x, z)];
      };
    for (let a = a0 + 1; a + w <= a1; a++) {
      let ok = true;
      for (let i = -1; i <= w && ok; i++) for (let q = 0; q < 3 && ok; q++) ok = volne(a + i, q) || (i === w && a + w === a1);
      if (!ok) continue;
      let t = a;
      const hotovo = K.every((k, i) => {
        const [x, z] = na(t, 1);
        t += sir[i];
        return !!F.polozka(R, k, x, z, N ? 0 : Math.PI / 2, { on });
      });
      if (!hotovo) return F.puts.some(p => p.room === R.id && (p.k as string) === K[0]);
      for (let i = -1; i < w; i++) F.keep.add(L.i(...na(a + i, 0)));
      F.keep.add(L.i(...na(a - 1, 1)));
      return true;
    }
  }
  return false;
}
/** Doplňky do místností, které existovaly už dřív, ale v nových budovách si zaslouží víc. */
export const DOPLNKY: Partial<Record<RT, Fn>> = {
  /** ve škole ani v ústavu se nekoupe */ koupelna: q => ZARIZENI.umyvarna!(q),
  trida({ M, N, P, r }) {
    const T = P('tabule', { walls: 'N' }) || P('tabule', { walls: 'W' }) || P('tabule');
    // lavice koukají na tabuli, ať visí na kterékoli zdi
    M('lavice_skolni', 2, 2, { okraj: 1, n: 12, sance: 0.92, ry: T?.ry });
    N('zidle', 3, { mid: true });
    P('skrin', { walls: 'NW' });
    P('globus');
    if (r.ch(0.4)) P('regal_knihy', { walls: 'NW' });
  },
  ordinace({ P, N, m }) {
    P('skrin_leky', { walls: 'NW' });
    P('luzko');
    P('psaci_stul');
    m(0.5, () => P('kapacka'));
    m(0.6, () => P('lekar', { walls: 'NW' }));
    N('zidle', 1);
  },
  cekarna({ N, P }) {
    P('nastenka', { walls: 'NW' });
    N('lavice_cekarna', 3);
    P('kvetina');
  },
  kancelar({ P, N, m, sv }) {
    P('psaci_stul', { mid: true, on: sv }) || P('psaci_stul', { on: sv });
    P('zidle', { mid: true });
    N('kartoteka', 2, { walls: 'NW' });
    m(0.6, () => P('regal_knihy', { walls: 'NW' }));
    m(0.35, () => P('trezor', { walls: 'NW' }));
    m(0.4, () => P('kvetina'));
    m(0.3, () => P('busta'));
  },
  sal({ F, R, P, N, r, sv }) {
    const C = celoSalu(F, R);
    if (!C) return void (P('podium', { walls: 'NW' }), P('piano'), N('lavice_cekarna', 4));
    const { s, u0, u1, v0, v1, c, ry } = C,
      // u běží podél plátna, v od něj do sálu
      dej = (k: string, u: number, v: number, w: number, d: number, o: PO = {}, ot = 0) =>
        s === 'N' ? F.polozka(R, k, u, v0 + v, ry + ot, o) : F.polozka(R, k, v0 + v, u1 + u0 - u - w, ry + ot, o),
      kus = (n: number) => Math.round(c - n / 2);
    dej('platno', kus(6), 0, 6, 1);
    const J = dej('podium', kus(4), 0, 4, 2);
    // bloky po pěti sedadlech souměrně kolem osy plátna, mezi nimi uličky
    const n = Math.max(1, Math.floor((u1 - u0 - 1) / 4)),
      od = Math.max(u0 + 1, Math.min(u1 - n * 4, Math.round(c - (n * 4 - 1) / 2)));
    let kolik = 0;
    for (let v = J ? 3 : 2; v < v1 - v0 - 1 && kolik < 14; v += 2)
      for (let i = 0; i < n && kolik < 14; i++) if (r.ch(0.92) && dej('sedadla', od + i * 4, v, 3, 1, { broken: r.ch(F.b.ruin * 0.35) }, PI)) kolik++;
    // promítá se od zadní zdi přes hlavy, co nejblíž ose
    const u = Math.round(c - 0.5);
    [0, 1, -1, 2, -2, 3, -3].some(x => dej('promitacka', u + x, v1 - v0 - 1, 1, 1, { on: sv }, PI)) || P('promitacka', { mid: true, on: sv });
    // piano patří k boční zdi: před plátnem by zakrylo kus filmu
    const B = s === 'N' ? ['W', 'E'] : ['N', 'S'];
    B.some(walls => P('piano', { walls }));
    N('sut', 1, { mid: true });
  },
  /** kuchyň hotelu nebo prodejny: vaří se ve velkém, i když už dávno ne */
  kuchyn({ N, P, m, sv }) {
    N('kotel_kuchyn', 2, { walls: 'NW', on: sv });
    P('sporak', { walls: 'NW' });
    N('linka', 2, { walls: 'NWE' });
    P('kuch_stul', { mid: true });
    m(0.6, () => P('regal', { walls: 'NWE' }));
    m(0.5, () => P('lednice', { walls: 'NWE' }));
  },
  foyer({ F, R, P, N, sv }) {
    // v kině se kupují lístky u okénka, klíče od pokojů patří do hotelu
    if (F.b.kind !== 'kino' || !obsluha(F, R, ['kasa'], sv)) P('recepce', { walls: 'NW', on: sv });
    N('lavice_cekarna', 2);
    N('palma', 2);
    P('busta');
  },
  satna({ N, P }) {
    N('skrinky', 3, { walls: 'NW' });
    P('botnik');
    P('lavicka_metro', { mid: true });
  },
  jidelna(Z) {
    const { P } = Z;
    stolovani(Z, 6);
    P('bar', { walls: 'NW' }) || P('linka', { walls: 'NW' });
    P('lednice', { walls: 'NW' });
    P('kvetina');
  },
  obchod({ F, R, M, N, P, sv }) {
    // co visí nade dveřmi, to je vidět i uvnitř; skrýší je všude stejně
    const n = F.b.name,
      regal = n === 'ХЛЕБ' ? 'regal_chleb' : 'regal';
    if (n === 'ХЛЕБ')
      P('okno_vydej', { walls: 'N', on: sv }) || P('okno_vydej', { walls: 'W', on: sv }) || P('okno_vydej', { walls: 'NW', mid: true, on: sv });
    if (n === 'МОЛОКО') P('prepravky', { walls: 'NW' });
    if (obsluha(F, R, ['pult_obchod', 'kasa'], sv)) P('pult_obchod');
    else {
      N('pult_obchod', 2);
      P('kasa');
    }
    M(regal, n === 'ХЛЕБ' ? 4 : 3, 3, { okraj: 1, n: n === 'ХЛЕБ' ? 4 : 6 });
    if (n === 'ТОВАРЫ') P('vitrina_zamek', { walls: 'NW', on: sv }) || P('vitrina_zamek', { walls: 'NW', mid: true, on: sv });
    else if (n !== 'ХЛЕБ') P('mrazak', { on: sv });
    N(regal, n === 'ХЛЕБ' ? 3 : 2, { walls: 'NW' });
    N('krabice', n === 'ХЛЕБ' ? 5 : 2);
  },
  sklad({ N, r }) {
    N('regal', 3, { walls: 'NWE' });
    N(r.pick(['bedna', 'krabice']), 3);
    N('bedna', 1);
  },
  kotle({ F, R, M, N, P, r }) {
    N('kamna', 3, { walls: 'NW' });
    P('hromada_uhli');
    P('ponk');
    N('bedna', 2);
    if (r.ch(0.5)) P('ventilator', { walls: 'NW' });
    P('rozvadec', { walls: 'NW' });
    // kotle stojí v řadě uprostřed, v menším sklepě jeden
    F.navic(
      R,
      () =>
        M('kotel_parni', 4, 4, { okraj: 2, n: 3, on: true }) || M('kotel_parni', 1, 1, { okraj: 1, n: 1, on: true }) || P('kotel_parni', { on: true })
    );
  },
  chodba({ F, N, P, m }) {
    m(0.6, () => P('nastenka', { walls: 'N' }));
    N('zidle', 1);
    m(0.5, () => P('kvetina'));
    m(0.4, () => P('skrinky', { walls: 'NW' }));
    // z toho, co zůstalo na chodbě, se pozná, čím dům byl
    m(0.3, () => {
      const n = F.b.kind;
      n === 'nadrazi' || n === 'hotel' ? P('kufry') : n === 'nemocnice' || n === 'poliklinika' ? P('luzko', { walls: 'NW' }) : P('krabice');
    });
  }
};
