// Přenos hry mezi zařízeními: kousky se dají složit v libovolném pořadí, i když se jich půlka ztratí.
import { Prijem, doZ, roztahni, stlac, zabal, zeZ } from '../../src/core/prenos';
import { ABC, qr, vejdeA, verzePro } from '../../src/core/qr';
const chyby: string[] = [],
  ok = (p: boolean, co: string) => void (p || chyby.push(co));
let x = 12345;
const nah = () => ((x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff), x / 0x7fffffff);
const data = (n: number) => Uint8Array.from({ length: n }, () => (nah() * 256) | 0);
const stejne = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((q, i) => q === b[i]);
for (const n of [0, 1, 2, 3, 10, 255]) {
  const d = data(n),
    t = doZ(d);
  ok(
    [...t].every(c => ABC.includes(c)),
    `znaky ${n}`
  );
  ok(stejne(zeZ(t)!, d), `tam a zpátky ${n}`);
}
ok(zeZ('///') === null && zeZ('a') === null, 'nesmysl neprojde');
let navic = 0,
  pokusu = 0;
for (const [N, v] of [
  [40, 12],
  [900, 12],
  [25000, 12],
  [25000, 20],
  [90000, 12],
  [90000, 24]
] as const)
  for (const ztrata of [0, 0.3, 0.7]) {
    const d = data(N),
      Z = zabal(d, v, 46),
      P = new Prijem();
    ok(Z.kus(0).length <= vejdeA(v, 46), `kousek se vejde do verze ${v}`);
    let hotovo: Uint8Array | null = null,
      chytil = 0;
    const od = Math.floor(nah() * Z.k * 2);
    for (let n = od; n < od + Z.k * 20 + 60 && !hotovo; n++) {
      if (nah() < ztrata) continue;
      chytil++;
      const r = P.dej(Z.kus(n));
      ok(r !== null, 'kousek je čitelný');
      P.dej(Z.kus(n));
      if (r instanceof Uint8Array) hotovo = r;
    }
    ok(!!hotovo && stejne(hotovo, d), `složeno ${N} B, verze ${v}, ztráta ${ztrata}`);
    ok(chytil <= Z.k + 14, `${N} B: stačí ${Z.k} dílů, bylo jich třeba ${chytil}`);
    navic += chytil - Z.k;
    pokusu++;
  }
// během čtení se změní hustota: příjem začne znovu a dočte to
{
  const d = data(5000),
    A = zabal(d, 20, 46),
    B = zabal(d, 10, 46),
    P = new Prijem();
  for (let n = 0; n < A.k - 1; n++) P.dej(A.kus(n));
  let r: any = false;
  for (let n = 0; n < B.k; n++) r = P.dej(B.kus(n));
  ok(r instanceof Uint8Array && stejne(r, d), 'změna hustoty');
  ok(P.dej('AHOJ') === null, 'cizí kód se pozná');
}
{
  const t = JSON.stringify({ a: 'Příliš žluťoučký kůň', b: Array(500).fill('Воркута') });
  ok((await roztahni(await stlac(t))) === t, 'stlačení');
}
// hra běží na garon.cz i na staré adrese, kód přenosu musí jít přečíst z obou
for (const adr of ['https://garon.cz/sovietexperience/#p=', 'https://garon92.github.io/SovietExperience/#p='])
  for (const v of [verzePro(adr), 7, 12, 20, 27, 40]) {
    const z = vejdeA(v, adr.length),
      q = qr(z > 0 && v > 6 ? [['b', adr], ['a', 'A'.repeat(z)]] : [['b', adr]], v); // prettier-ignore
    ok(q.n === v * 4 + 17 && q.d.length === q.n ** 2, `rozměr ${v} pro ${adr}`);
    const p = q.d.reduce((a, b) => a + b, 0) / q.d.length;
    ok(p > 0.4 && p < 0.6, `vyvážený vzor ${v} pro ${adr}: ${p.toFixed(2)}`);
  }
console.log(chyby.length ? chyby.join('\n') : `přenos v pořádku, navíc je třeba průměrně ${(navic / pokusu).toFixed(1)} kousku`);
if (chyby.length) process.exit(1);
