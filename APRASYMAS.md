# Bebriuko kalėdinis žaidimas — aprašymas (juodraštis)

> Statusas: juodraštis. Punktai, pažymėti **❓**, dar laukia sprendimo.

## 1. Idėja

Naršyklėje žaidžiamas golfo žaidimas, kurio veiksmas vyksta Vilkės golfo klube
Druskininkuose. Žaidėjas įveikia klubo duobutes (links stiliaus aikštyną),
stengdamasis panaudoti kuo mažiau smūgių.

- **Pavadinimas:** „Bebriuko kalėdinis žaidimas“ (paantraštė, pvz., „Vilkės Golf Links“ ❓)
- **Nuotaika:** kalėdinė, bet aikštė žalia: tik dekoracijos (eglutės su lemputėmis, girliandos, dovanos, kalėdinė muzika („Jingle Bells“ muzikos dėžutės garsu, išjungiama nustatymuose), bebriuko kepurė). Sniego mechanikos nėra.
- **Logotipas:** originalus bebriuko piešinys, kurį sukursime patys (low-poly / iliustracija, kalėdinė kepurė ❓)
- **Projekto pobūdis:** asmeninis projektas — klubo logotipo ir prekės ženklo nenaudojame, Vilkė minima tik kaip vietovė.
- **Platforma:** naršyklė, **pirmiausia telefonas** (lietimo valdymas), veikia ir kompiuteryje
- **Technologijos:** Vite + TypeScript + **Three.js (3D)**
- **Kalba:** lietuvių

## 1a. Bebriukas

Žaidėjas — low-poly bebriukas-golfininkas su kalėdine kepure, matomas 3D scenoje ir mojuojantis lazda. Tas pats bebriukas — logotipe.

## 2. Tikslinė auditorija ❓

- Klubo nariai ir svečiai (pvz., žaidžia telefonu laukdami starto)?
- Platesnė publika, Druskininkų / klubo reklama?
- Vaikai ir šeimos?

## 3. Žaidimo eiga

1. Pradžios ekranas: pavadinimas, „Žaisti“, nustatymai.
2. Pasirenkama: 9 / 18 duobučių, žaidėjų skaičius ❓
3. Kiekvienoje duobutėje: taikymasis → smūgio jėga → kamuoliuko skrydis ir
   riedėjimas → kitas smūgis, kol kamuoliukas įkrenta į duobutę.
4. Rezultatų kortelė (scorecard): smūgiai, par, iš viso.

## 4. Valdymas

**Sprendimas:** abu būdai, pasirenkami nustatymuose:
- **Patempk ir paleisk** (kaip minigolfe) — paprasta, tinka telefonui.
- **Jėgos juosta** (paspaudimas jėgai, antras — tikslumui) — klasikinis golfo žaidimų stilius.
- **Lazdų rinkinys** (visos matomos juostoje viršuje kaip minimalios ikonos be teksto; pasirinkta lazda su auksiniu apvadu, po juosta tik jos atstumas): draiveris iki 200 m, 5 geležinė 160 m, 7 geležinė 130 m, 9 geležinė 90 m, sandas iki 60 m, pateris. Atstumai — su riedėjimu, lygiu fervėjumi, be vėjo.

## 5. Aikštynas

- **Duobutės pagal tikrą Vilkės klubo išdėstymą** (par, ilgis, kliūtys)
  — reikia schemos / žemėlapio / nuotraukų / reljefo duomenų.
- Paviršiai: ferveis (fairway), rafas (rough), grynas (green), smėlio bunkeriai,
  vanduo, medžiai / miškas, out of bounds.
- Kiekvienas paviršius skirtingai veikia riedėjimą ir kitą smūgį.
- **Simuliacinė fizika:** vėjas, sukimas (spin), nuolydžiai, kamuoliuko gulėjimas (lie), riedėjimas pagal paviršių.
- Žiemiški paviršiai? (sniegas vietoj rafo, užšalęs vanduo) ❓

## 6. Vaizdas ir garsas ❓

- **Perspektyva: 3D** (Three.js), kamera už žaidėjo nugaros, skrydžio sekimas, vaizdas iš viršaus taikantis ❓
- **Stilius: animacinis (cartoon)** — ryškios spalvos, toon / cel šešėliavimas, švelnūs kontūrai, išraiškingas, „animacinio filmo“ bebriukas; ne realistiška grafika. Kalėdinės dekoracijos.
- **Svarbus kontrastas:** vaizdas animacinis, bet **fizika itin realistiška** (simuliacija).
- Klubo logotipo ir prekės ženklo nenaudojame (asmeninis projektas).
- Garsai: smūgis, paukščiai, įkritimas į duobutę, muzika.

## 7. Papildomos funkcijos (galimos) ❓

- Keli žaidėjai viename įrenginyje (pakaitomis).
- Rekordų lentelė (vietinė arba internetinė — reikėtų serverio).
- Iššūkiai, pasiekimai.
- Informacija apie klubą / nuorodos (rezervacija, kontaktai).

## 8. Techninė struktūra (preliminari)

```
golfas/
├─ index.html
├─ src/
│  ├─ main.ts          # paleidimas
│  ├─ game/            # žaidimo ciklas, būsenos
│  ├─ physics/         # kamuoliuko skrydis, riedėjimas, susidūrimai
│  ├─ course/          # duobučių aprašai (JSON)
│  ├─ render/          # piešimas
│  └─ ui/              # meniu, scorecard
└─ public/             # paveikslėliai, garsai
```

- Duobutės aprašomos duomenimis (JSON), kad būtų lengva pridėti / taisyti.
- Talpinimas: statinis puslapis (pvz., klubo svetainėje, GitHub Pages, Netlify) ❓

## 9. Pirmasis etapas (MVP) — siūlymas

- 1–3 tikros duobutės 3D low-poly su kalėdine aplinka, abu valdymo būdai, lazdų rinkinys.
- Paviršiai: ferveis, rafas, grynas, bunkeris, vanduo.
- Smūgių skaičiavimas ir rezultatų kortelė.
- Veikia ir telefone, ir kompiuteryje.

## 10. Darbo eiga

- Dideli ir ypač grafiniai darbai (3D scena, reljefas, modeliai, tekstūros) atliekami per Codex CLI su `gpt-6.3-astra`, medium.

## 11. Turima medžiaga apie aikštyną

**Wolf Golf Links** (wolfgolf.lt), prie Druskininkų: links tipo aikštynas, 18 duobučių,
par 72, 6 225 m, atidarytas 2011 m., projektavo Johan Benestam. Atviras reljefas,
strateginiai bunkeriai, natūralios kalvos; vakarinė dalis apsupta miško,
centre du tvenkiniai, aikštyną kerta upelis / grioviai su tilteliais, klubo pastatas pietvakariuose.

Atsisiųsta į `reference/wolfgolf/` (tik nuoroda modeliavimui, į žaidimą neįtraukiama):
- `siluetas.jpg` — viso aikštyno vaizdas iš viršaus;
- `masterplan.webp/.png` — generalinis planas.

- `WolfGolfLinks-scorecard-2026-web.jpg` — scorecard (perrašytas į `src/course/scorecard.json`);
- `WolfGolfLinks-hole-10-v6.jpg` — 10-osios duobutės planas;
- `WolfGolfLinks-course-map-2026-v7.jpg` — aikštyno žemėlapis.

## 12. Pirmoji duobutė: Nr. 10

Pirmoji sumodeliuota duobutė yra 10-oji. Dabar galima sužaisti 10–12 duobutes iš eilės.

- **Par 5, HCP (S.I.) 6.** Ilgis iki greeno vidurio: baltas 530 m, geltonas 490 m, raudonas 395 m.
- **Forma:** švelnus S. Nuo startų (pietryčiai) eina į šiaurės vakarus, ties ~300 m iki greeno
  išsiplečia, viršuje lenkiasi į dešinę (šiaurės rytus) link greeno.
- **Abi pusės apsodintos mišku** — tankus pušynas per visą ilgį.
- **Ferveio bunkeriai:** ~263 m iki greeno (kairėje centre), ~183 m (centre, kairiau).
- **Prie greeno:** du bunkeriai priekyje kairėje; žolynų / viržių (waste) plotai dešinėje,
  ties ~150–200 m ir už greeno dešinėje.
- **Greenas:** ovalus, 35 m gylio. 11-osios duobutės startas kairėje už greeno.
- Atstumų žymos: 100 / 150 / 200 / 300 m.

### 11 duobutė

Par 4, SI 10. Nuo balto, geltono ir raudono startų atitinkamai 320, 305 ir 240 m.
Miško apsuptas fervėjus suka dešinėn. Du smėlio bunkeriai yra ties 108 ir 66 m žymomis,
trečias – prie greeno, greta apvalaus medžio. Fervėjuje auga pavienė pušis.
Už greeno kairėje ribą žymi balti kuoliukai. Kamuoliukui išlėkus už ribų (OB),
įskaitomas smūgis, pridedamas vienas baudos smūgis ir vėl mušama iš ankstesnės vietos.

### 12 duobutė

Par 3, SI 12. Startai už 145, 120 ir 100 m. Trys bunkeriai saugo greeną.
Likus 23 m iki jo centro, žaidimo liniją įstrižai kerta upelis. Jis suka išilgai
dešiniojo greeno krašto. Kairėje vandenį kerta medinis tiltelis.
Kamuoliukui patekus į vandenį, pridedamas vienas baudos smūgis. Žaidimas tęsiamas
nuo starto pusės kranto, ant lėkštos žolėtos vietos šalia paskutinio vandens ribos
kirtimo taško. Nauja vieta negali būti arčiau duobutės nei tas taškas.
Perskridus upelį ar nusileidus ant tiltelio bauda neskiriama.

### Planai ir reljefas

Formos perkeltos iš `reference/wolfgolf/WolfGolfLinks-hole-11-v7.jpg` ir
`WolfGolfLinks-hole-12-v7.jpg`. Atstumai paimti iš `src/course/scorecard.json`.
10 ir 11 duobučių ilgis matuojamas išilgai žaidimo linijos, 12-osios – tiesiai.
Žaidimo metu rodomas tiesus atstumas nuo kamuoliuko iki vėliavėlės.

Aukščių šaltinis – `reference/reljefas-11-12.md` (Copernicus DEM GLO-30, palyginta su
EU-DEM). 11-osios startas miške pagal EU-DEM yra apie 126 m virš jūros lygio.
Iki žemiausios vietos ties 55 % kelio nusileidžiama maždaug 8,1 m, paskui iki greeno
pakylama 2,6 m. 12-ojoje nuo 115,9 m aukščio kalnelio leidžiamasi iki 112,8 m
aukščio kranto. Vanduo apie metrą žemiau, greeno centras apie 113,3 m aukštyje.
Tarp matavimo taškų aukštis kinta tolygiai, pridėta nedidelių žemės nelygumų.

### Rezultatai

Meniu pasirenkama pradinė duobutė. Užbaigus duobutę galima ją pakartoti arba
pereiti prie kitos. Pakartojus skaičiuojamas naujausias rezultatas.
Σ rodo užbaigtų duobučių smūgių skirtumą nuo par. Po 12-osios pateikiama sužaistų
duobučių suvestinė.

## 13. Paleidimas

**Atnaujinta:** `task zaidimas` paleidžia Vite serverį (5188 prievadas), kad žaidimą būtų galima pasiekti telefonu vietiniame tinkle. Modelių peržiūra ir `task zaidimas-failas` lieka be serverio, kaip aprašyta toliau.

Jokio serverio nereikia: ir žaidimas, ir modelių peržiūra veikia vien naršyklėje. Vite naudojamas tik surinkimui: rezultatas yra savarankiškas HTML failas (kodas, stiliai ir modeliai viduje), kuris atsidaro tiesiai iš disko (`file://`). Einamojo žaidimo rezultatai saugomi iki naujo žaidimo arba puslapio atnaujinimo.

## 14. Bunkeriai

Bunkeriai yra tikros, gilios duobės, bet ne su sienomis: švelniai išgaubtas dubuo, kurio **šonai padengti geltonu smėliu** iki pat žolės krašto. Krantai nuožulnūs (apie 25–35°), be velėnos sluoksnių ir stačių sienų. Gylis 1–3 m, kiek leidžia bunkerio plotis. Forma veikia ir vaizdą, ir fiziką.

## 15. Riedėjimas

Fervėjus kietas, kaip links aikštyne: draiverio kamuoliukas nurieda apie 28 m, 5 geležinės apie 16 m, 7 geležinės apie 9 m, sando apie 1 m (įskaičiuota į lazdų atstumus).

## 16. Starto iškaba

Prie kiekvienos starto aikštelės stovi medinė iškaba: duobutės numeris, par ir metrai nuo balto, geltono ir raudono starto, papuošta kalėdinėmis dekoracijomis. Tekstas piešiamas iš duobutės duomenų, kad ta pati iškaba tiktų visoms 18 duobučių.

## 17. Žolė

Žolės aukštis priklauso nuo vietos: rafe ir miške apie 5 cm, fervėjuje apie 1 cm (beveik be tekstūros), ant greeno žolės nėra. Aukščiai skaičiuojami tikro kamuoliuko masteliu ir padidinti tiek pat, kiek padidintas nupieštas kamuoliukas.

Upelio pusė pažymėta raudonais kuoliukais ir nendrėmis, nes nuo 12 duobutės aikštelės pats vanduo nesimato (jį slepia krantas). Medžiai prie pat kameros išnyksta, kad miške matytųsi bebriukas ir kamuoliukas.

Paukštelis (birdie): įmušus vienu smūgiu mažiau nei par, iš duobutės iššoka liepsnelė su kalėdine kepuraite, apsidairo, nuskrenda ir suka ratus aplink džiūgaujantį bebriuką (`src/render/bird.ts`).

9 geležinė: visas smūgis 90 m, o patempus už 100 % (raudona matuoklio dalis) – iki 100 m. Kitos lazdos turi tik savo maksimumą.
