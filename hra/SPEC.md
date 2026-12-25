# SovietExperience: jak je hra postavená

Izometrické RPG o přežití v zemi po válce. TypeScript a three.js, žádný herní engine ani framework. Obrazy, hudba, města i lidé vznikají v kódu, z internetu se za hry nestahuje nic. Výsledek je jeden soubor HTML.

**Pozor, spoilery.** Příhody, problémy, tajemství a šéfové jsou v kódu čitelné. Soubory, které něco prozrazují, mají na prvním řádku `POZOR, PROZRAZUJE`. Kdo chce hrát, ať je neotvírá.

## Spuštění

| Příkaz | Co udělá |
|---|---|
| `npm ci` | stáhne závislosti (stačí jednou, Node.js 22 nebo novější) |
| `npm run dev` | hra na http://localhost:5183, po obnovení stránky se sestaví znovu |
| `npm run build` | `dist/index.html`, celá hra v jednom souboru |
| `npm test` | typy a všechny zkoušky pravidel, asi minuta |
| `npm run roboti` | pět stylů hráčů odehraje celou hru a sečte výsledky (potřebuje Chrome) |
| `npm run opice` | náhodné klikání po celé hře, hledá pády a zamrznutí (potřebuje Chrome) |

Když Chrome není na obvyklém místě, řekne cestu k němu proměnná `CHROME`.

## Kde co je

| Složka | Obsah |
|---|---|
| `src/core` | stav hry a ukládání, náhoda, štěstí, český rod |
| `src/data` | obsah: věci, soupeři, kraje, města, plány, stroje, schopnosti, situace |
| `src/game` | pravidla: boj, lidé, ekonomika, doprava, továrna, moc, režie náhody |
| `src/world` | generátor měst, domů a bytů, 3D rekvizity |
| `src/render` | kamera, světla, mlha, sníh, materiály, postavy, malované portréty |
| `src/map` | mapa země |
| `src/ui` | okna, ukazatele, vysvětlivky po najetí |
| `src/audio` | hudba, stanice, ruchy a hlasy počítané za běhu |
| `tools` | sestavení, ikony, malování věcí a portrétů, zkoušky |

## Pravidla kódu

- Jedna jednotka je metr, Y míří nahoru, +X na východ, +Z na jih. Postavy s natočením 0 hledí k +Z.
- Ulice i patro domu mají stejné rozhraní `Level`: jedno hledání cesty, jedna viditelnost, jeden boj.
- Všechno náhodné ve světě jde přes `rng(seed)`, stejné číslo dá stejné město. Uložené hry na tom stojí: pořadí tahů v generátoru se nesmí měnit, nové věci se přidávají na konec.
- Verze uložené hry je v `Save.v`. Hru ze starší verze `srovnej()` nenačte, zůstane uložená stranou.
- Texty pro hráče: nejvýš osm slov v okně, dvanáct v rozhovoru. Rod podle postavy řeší `[muž|žena]` a `{muž|žena}`.
- Formát hlídá Prettier (`.prettierrc.json`).
- Vzhled: špinavé malované barvy, teplé světlo znamená člověka, studené blikání nájemníka. Žádní vůdci, žádná propaganda.
- Výbušniny, plyn a silné léky se ve hře nevyrábějí.

Pravidla a čísla hry jsou v [NAVRH.md](NAVRH.md), přehled v [PLAN.md](../PLAN.md).
