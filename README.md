# SovietExperience

[**Hrát v prohlížeči**](https://garon92.github.io/SovietExperience/)

[![Zasněžený dvůr mezi paneláky, svítí jen lampa a sud s ohněm](hra/assets/nahled.jpg)](https://garon92.github.io/SovietExperience/)

Země po válce je tmavá a ve tmě někdo volá. Zapneš rádio a jdeš za hlasy. Rozsvítíš okno, pak dům a nakonec třeba celý Svaz. Světlo přitáhne lidi a obchod, ale i každého, kdo ti ho chce vzít.

Temné RPG o přežití pro jednoho hráče. Prohledáváš paneláky, bojuješ na tahy, na dvoře stavíš továrnu a cestuješ i obchoduješ po celé mapě Sovětského svazu. Bydlet můžeš kdekoliv, klidně ve vesnici o čtyřech domech. Konec to nemá.

Hraje se zdarma, bez instalace, bez účtu a bez reklam. Nejlíp potmě, na počítači a se sluchátky.

| ![Noční mapa země, západ už svítí](plan/svaz.jpg) | ![Továrna na dvoře: pásy, pece a věže](plan/tovarna.jpg) |
|---|---|
| ![Rozhovor, každá odpověď ukazuje šanci](plan/lide.jpg) | ![Noční nájezd na dvůr](plan/najezd.jpg) |

## Co v ní je

- **Rádio:** 84 velkých hlasů a desítky menších. Vidíš, jak jsou daleko a jestli na ně máš, ale ne jestli mluví pravdu.
- **Postava:** ksicht ze skládačky, 10 povolání, 12 dovedností, 96 schopností a 6 cest.
- **Domy:** každý vchod má svůj domovní řád. Kdo ho dodrží, projde bez boje.
- **Domov:** lidé přijdou sami, když mají světlo, teplo a jídlo. Dům po domě vyroste celé město.
- **Továrna:** 57 strojů a staveb, pásy ve třech rychlostech, potrubí, moduly, 56 objevů a raketa.
- **Obchod:** 343 skutečných měst, velkých podle sčítání z roku 1989. Ceny, vlaky a karavany se hýbou i bez tebe.
- **Svaz:** 14 krajů s vlastními domy, počasím, pravidly, hudbou a věcí, kterou jinde nevyrobíš. A Moskva pro toho, kdo si troufne.
- **Náhoda:** 250 situací s 619 volbami. Šanci na úspěch vždycky vidíš předem.

Celý přehled s obrázky je v [PLAN.md](PLAN.md), pravidla a čísla v [NAVRH.md](hra/NAVRH.md).

## Ovládání

Všechno jde myší. Tyhle klávesy to zrychlí:

| Klávesa | Co udělá |
|---|---|
| `W` `A` `S` `D`, `Shift` | chůze, běh |
| pravé na úkolu v rohu | dovede tě rovnou na místo |
| `mezera` | nejbližší věc, v boji konec tahu |
| `B` v boji | bojovat samo |
| `I` `K` `B` `M` `J` | batoh, postava, stavění, mapa, zápisník |
| `Shift` + klik, `Shift` + pravé | přendat celou hromádku, jeden kus |
| `P` `V` | na dvoře přehled výroby a výzkum |
| `Esc` | nastavení a celý seznam kláves |

## Uložená hra

Ukládá se sama do prohlížeče, ve kterém hraješ. Jinam ji přeneseš souborem: v nastavení dej **Uložit do souboru** a na novém místě hned na úvodní obrazovce **Nahrát ze souboru**.

## Spuštění u sebe

Potřebuješ [Node.js](https://nodejs.org) 22 nebo novější.

```bash
cd hra
npm ci
npm run dev
```

Hra poběží na <http://localhost:5183>. `npm run build` ji složí do jediného souboru HTML, který jde hrát i bez internetu. Jak je kód postavený, popisuje [SPEC.md](hra/SPEC.md).

> **Pozor, spoilery.** Příhody, tajemství a šéfové jsou v kódu čitelné. Soubory, které něco prozrazují, mají na prvním řádku upozornění.

## Licence

Kód, obrázky i hudba mají licenci [MIT](LICENSE). Výjimky:

- ikony jsou z [game-icons.net](https://game-icons.net) (Lorc, Delapouite a další, CC BY 3.0),
- písma Russo One, PT Sans Narrow a PT Mono mají licenci OFL,
- 3D vykresluje [three.js](https://threejs.org) (MIT),
- mapa vychází z dat [Natural Earth](https://www.naturalearthdata.com).

Plné texty jsou v [LICENCE-TRETICH-STRAN.txt](hra/LICENCE-TRETICH-STRAN.txt).

Inspirací byly hry Day R Survival, Vampire's Fall 2 a Factorio. Tahle s nimi nijak nesouvisí a nic z nich nepoužívá.
