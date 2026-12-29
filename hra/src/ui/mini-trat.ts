// Kulatá mapka vpravo nahoře, když hráč sedí ve vlaku: kus trati kolem, kudy se jede a co je na ní rozbité.
// Plán města by ve vlaku ukazoval jen vymyšlené kolejiště, ve kterém vagony stojí.
import { S } from '../core/state';
import { misto, odVlaku } from '../data/mista';
import { MESTO } from '../data/cities';
import { jeZast } from '../data/zastavky';
import { bod, poTrati } from '../map/kresba';
import { lomena } from '../map/worldmap';
import { opraveno, useky, zatarM } from '../game/koleje';
import { kdeJede } from '../game/jizda-vlaku';
type P2 = [number, number];
const NEZNAM = '#5d5342',
  ROZBITE = '#b5583c',
  CELE = '#d9b36a',
  JEDE = '#ffc154';
/** Kde vlak na mapě je a kam míří: `r` je směr na mapce v radiánech. */
export function kdeVlak(): { p: P2; r: number | null; cil: P2 | null; zbyva: number } {
  const j = S.vlak?.j;
  if (!j) return { p: bod(odVlaku(S.city)), r: null, cil: null, zbyva: 0 };
  const c = lomena(poTrati(j.pres)),
    k = kdeJede(j),
    p = c.at(k),
    q = k > 0.99 ? c.at(k - 0.02) : c.at(k + 0.01),
    s = k > 0.99 ? -1 : 1;
  return { p, r: Math.atan2((q[1] - p[1]) * s, (q[0] - p[0]) * s), cil: bod(j.kam), zbyva: c.L * (1 - k) };
}
/** Nakreslí okolí vlaku do plátna `n` × `n`. */
export function miniTrat(x: CanvasRenderingContext2D, n: number) {
  const V = kdeVlak(),
    j = S.vlak?.j,
    // celá zbylá cesta se vejde do kruhu; když vlak stojí, je vidět na dva dny cesty kolem
    R = Math.max(170, Math.min(720, V.cil ? Math.hypot(V.cil[0] - V.p[0], V.cil[1] - V.p[1]) * 1.25 : 330)),
    m = n / 2,
    k = (m - 10) / R,
    P = (p: P2): P2 => [m + (p[0] - V.p[0]) * k, m + (p[1] - V.p[1]) * k],
    cara = (L: P2[]) => {
      x.beginPath();
      L.forEach((p, i) => (i ? x.lineTo(...P(p)) : x.moveTo(...P(p))));
      x.stroke();
    };
  x.setTransform(1, 0, 0, 1, 0, 0);
  const g = x.createRadialGradient(m, m, 8, m, m, m);
  g.addColorStop(0, '#24261c');
  g.addColorStop(1, '#101009');
  x.fillStyle = g;
  x.fillRect(0, 0, n, n);
  // kružnice po sto kilometrech: podle nich je vidět, jak daleko co je
  x.lineWidth = 1.5;
  x.strokeStyle = 'rgba(214,196,148,.11)';
  for (let r = 100; r < R; r += R > 420 ? 200 : 100) {
    x.beginPath();
    x.arc(m, m, r * k, 0, 7);
    x.stroke();
  }
  x.lineCap = x.lineJoin = 'round';
  const blizko = (p: P2) => Math.hypot(p[0] - V.p[0], p[1] - V.p[1]) < R * 1.7,
    U = useky().filter(u => blizko(bod(u[0])) || blizko(bod(u[1]))),
    vidim = new Set<string>(),
    jede = new Set(j ? j.pres.slice(1).map((b, i) => [j.pres[i], b].sort().join('|')) : []);
  for (const [a, b] of U) {
    const L = poTrati([a, b]),
      ok = opraveno(a, b);
    vidim.add(a).add(b);
    x.setLineDash([]);
    x.strokeStyle = '#0b0a07';
    x.lineWidth = 9;
    cara(L);
    x.strokeStyle = ok ? CELE : ROZBITE;
    x.lineWidth = ok ? 3.6 : 3;
    x.setLineDash(ok ? [] : [7, 9]);
    cara(L);
    if (ok) {
      // pražce, ať je na první pohled poznat, že je to trať
      x.strokeStyle = 'rgba(217,179,106,.5)';
      x.lineWidth = 9;
      x.setLineDash([1.6, 10]);
      cara(L);
    }
  }
  x.setLineDash([]);
  if (j) {
    x.strokeStyle = JEDE;
    x.lineWidth = 5.5;
    x.shadowColor = '#ff9a2e';
    x.shadowBlur = 12;
    cara(poTrati(j.pres));
    x.shadowBlur = 0;
  }
  // místa: cíl a křižovatky mají jméno, ostatní jen tečku
  const jm: [P2, string, boolean][] = [],
    tady = odVlaku(S.city),
    cil = j?.kam;
  for (const id of new Set([...vidim, ...(j?.pres || []), tady])) {
    if (!MESTO[id] && !misto(id)) continue;
    const p = P(bod(id)),
      d = Math.hypot(p[0] - m, p[1] - m);
    if (d > m - 6) continue;
    const dul = id === cil || (!j && id === tady),
      zna = !!S.cities[id];
    x.beginPath();
    x.arc(...p, dul ? 8 : jeZast(id) ? 4 : 5.5, 0, 7);
    x.fillStyle = dul ? JEDE : zna ? '#e8dcbc' : NEZNAM;
    x.strokeStyle = '#0b0a07';
    x.lineWidth = 3;
    x.fill();
    x.stroke();
    if (!jeZast(id)) jm.push([p, misto(id)!.cs, dul]);
  }
  // jména: napřed cíl, pak to nejbližší; co by přes sebe lezlo, zůstane bez jména
  jm.sort((a, b) => +b[2] - +a[2] || Math.hypot(a[0][0] - m, a[0][1] - m) - Math.hypot(b[0][0] - m, b[0][1] - m));
  const zab: [number, number, number, number][] = [[m - 20, m - 20, m + 20, m + 20]];
  x.font = "600 21px 'PT Sans Narrow', sans-serif";
  x.textBaseline = 'middle';
  for (const [p, s, dul] of jm) {
    const w = x.measureText(s).width;
    for (const [dx, dy] of [
      [0, -21],
      [0, 21],
      [w / 2 + 14, 0],
      [-w / 2 - 14, 0]
    ]) {
      const [cx, cy] = [p[0] + dx, p[1] + dy],
        q: [number, number, number, number] = [cx - w / 2 - 3, cy - 11, cx + w / 2 + 3, cy + 11];
      if (
        [
          [q[0], q[1]],
          [q[2], q[1]],
          [q[0], q[3]],
          [q[2], q[3]]
        ].some(c => Math.hypot(c[0] - m, c[1] - m) > m - 8) ||
        zab.some(z => q[0] < z[2] && q[2] > z[0] && q[1] < z[3] && q[3] > z[1])
      )
        continue;
      zab.push(q);
      x.textAlign = 'center';
      x.lineWidth = 5;
      x.strokeStyle = '#0b0a07';
      x.strokeText(s, cx, cy);
      x.fillStyle = dul ? '#ffd68c' : '#cfc3a4';
      x.fillText(s, cx, cy);
      break;
    }
  }
  // co leží přes trať
  for (const [a, b] of U) {
    const z = zatarM(a, b);
    if (!z) continue;
    const p = P(bod(z.z));
    if (Math.hypot(p[0] - m, p[1] - m) > m - 8) continue;
    x.strokeStyle = '#ff6a44';
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(p[0] - 7, p[1] - 7);
    x.lineTo(p[0] + 7, p[1] + 7);
    x.moveTo(p[0] + 7, p[1] - 7);
    x.lineTo(p[0] - 7, p[1] + 7);
    x.stroke();
  }
  // vlak uprostřed
  x.save();
  x.translate(m, m);
  x.fillStyle = '#fff2c4';
  x.strokeStyle = '#000';
  x.lineWidth = 4;
  x.beginPath();
  if (V.r == null) x.arc(0, 0, 8, 0, 7);
  else {
    x.rotate(V.r);
    x.moveTo(15, 0);
    x.lineTo(-9, 9);
    x.lineTo(-4, 0);
    x.lineTo(-9, -9);
    x.closePath();
  }
  x.stroke();
  x.fill();
  x.restore();
}
