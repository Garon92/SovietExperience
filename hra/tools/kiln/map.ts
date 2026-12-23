// Zkušebna mapy: /tools/kiln/map.html?here=vorkuta&v=vorkuta:1,inta:.4&known=…&sel=…&at=město (at = kam se podívat)
import { createWorldMap, kmBetween, MapState } from '../../src/map/worldmap';
import { CITIES } from '../../src/data/cities';
const q = new URLSearchParams(location.search),
  host = document.getElementById('host')!,
  w = window as any;
const visited: Record<string, number> = Object.fromEntries(
  (q.get('v') ?? 'vorkuta:1,inta:.45,uchta:.15')
    .split(',')
    .filter(Boolean)
    .map(s => {
      const [a, b] = s.split(':');
      return [a, +(b ?? 1)];
    })
);
const st: MapState = { here: q.get('here') || 'vorkuta', visited, known: q.has('known') ? q.get('known')!.split(',').filter(Boolean) : undefined };
w.picks = [];
w.t0 = performance.now();
w.map = createWorldMap(host, {
  state: st,
  onPick(id, km) {
    w.picks.push([id, km]);
  }
});
w.tCreate = performance.now() - w.t0;
w.st = st;
w.kmBetween = kmBetween;
w.CITIES = CITIES;
if (q.has('at')) w.map.focus(q.get('at')!, 0);
if (q.has('sel')) w.map.select(q.get('sel'));
w.marks = () =>
  Object.fromEntries(
    performance
      .getEntriesByType('mark')
      .filter(m => m.name.startsWith('mapa:'))
      .map(m => [m.name.slice(5), Math.round(m.startTime - w.t0)])
  );
// Enter = cesta do naposled vybraného města
addEventListener('keydown', e => {
  if (e.key === 'Enter' && w.picks.length) {
    const [id] = w.picks[w.picks.length - 1];
    w.map.travel(id, 3000).then(() => {
      st.here = id;
      st.visited[id] ??= 0.05;
      w.map.update(st);
    });
  }
});
