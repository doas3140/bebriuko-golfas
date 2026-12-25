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

- `WolfGolfLinks-scorecard-2026-web.jpg` — scorecard (perrašytas į `src/course/scorecard.json`, iš ten patenka į `data/vilkes.json`);
- `WolfGolfLinks-hole-10-v6.jpg` — 10-osios duobutės planas;
- `WolfGolfLinks-course-map-2026-v7.jpg` — aikštyno žemėlapis.

## 12. Visas aikštynas: 18 duobučių viename žemėlapyje

Visos 18 duobučių yra vienas bendras reljefas (1300 × 1370 m, vienas metras žaidime = vienas metras tikrovėje).
Kiekviena duobutė – langas į tą patį žemėlapį, todėl matosi gretimos duobutės, klubo pastatas, kelias ir upelis.
Meniu mygtukas „Laukas“ atveria bendrą žemėlapį, kuriame pasirenkama pradinė duobutė; toliau žaidžiama iki 18-osios.

- **Reljefas:** valstybinis lazerinis skenavimas (2019 m., jau po aikštyno pastatymo), aukščiai kas 0,7 m, tarp jų glotni interpoliacija.
- **Greenai, ferveiai, bunkeriai:** klubo planai, tiksliai uždėti ant ortofoto nuotraukos; bunkerių gylis išmatuotas (0,4–1 m).
- **Startai:** ant tikrų starto aikštelių, kurios reljefe matosi kaip lygūs stačiakampiai.
- **Medžiai:** vieta, aukštis ir lajos plotis iš skenavimo.
- **Atstumai:** iškaboje – klubo kortelės, žaidimo metu – tikras tiesus atstumas iki vėliavos. 9–11 duobutėse kortelės skaičiai gerokai didesni, nes jos lenktos.
- **Ribos:** balti kuoliukai pagal planus (4, 5, 6, 11), +1 ir smūgis kartojamas. Vanduo: +1, kamuoliukas padedamas ant to paties kranto, ne arčiau vėliavos. Miške galima žaisti; giliai miške – +1 ir smūgis kartojamas.
- Σ rodo sužaistų duobučių skirtumą nuo par, po 18-osios – suvestinė.

Šaltiniai, licencijos, tikslumas ir spėjimai: [reference/duomenys/README.md](reference/duomenys/README.md).
Ankstesni apytiksliai aukščiai (`reference/reljefas-11-12.md`, `reference/reljefas-13.md`) nebenaudojami.

## 13. Paleidimas

**Atnaujinta:** `task zaidimas` paleidžia Vite serverį (5188 prievadas), kad žaidimą būtų galima pasiekti telefonu vietiniame tinkle. Modelių peržiūra ir `task zaidimas-failas` lieka be serverio, kaip aprašyta toliau.

Jokio serverio nereikia: ir žaidimas, ir modelių peržiūra veikia vien naršyklėje. Vite naudojamas tik surinkimui: rezultatas yra savarankiškas HTML failas (kodas, stiliai ir modeliai viduje), kuris atsidaro tiesiai iš disko (`file://`). Einamojo žaidimo rezultatai saugomi iki naujo žaidimo arba puslapio atnaujinimo.

## 14. Bunkeriai

Bunkerių forma ir gylis – iš skenavimo (0,4–1 m). Pridėtas tik ~20 cm smėlio kraštas, kurio 0,7 m tinklelis neparodo. Forma veikia ir vaizdą, ir fiziką.

## 15. Riedėjimas

Fervėjus kietas, kaip links aikštyne: draiverio kamuoliukas nurieda apie 27 m, 5 geležinės apie 18 m, 7 geležinės apie 11 m, 9 geležinės apie 4 m, sando apie 1 m (įskaičiuota į lazdų atstumus).

Atšokimas – pagal A. R. Penner modelį („The run of a golf ball“, 2002): kuo stipresnis smūgis į žemę, tuo mažiau jos grąžina, o greitas ir žemas kamuoliukas atsiremia į savo paties įspaudą. Skrydžio atstumai palyginti su „TrackMan“ PGA Tour vidurkiais.

## 16. Starto iškaba

Prie kiekvienos starto aikštelės stovi medinė iškaba: duobutės numeris, par ir metrai nuo balto, geltono ir raudono starto, papuošta kalėdinėmis dekoracijomis. Tekstas piešiamas iš duobutės duomenų, kad ta pati iškaba tiktų visoms 18 duobučių.

## 17. Žolė

Žolės aukštis priklauso nuo vietos: rafe ir miške apie 5 cm, fervėjuje apie 1 cm (beveik be tekstūros), ant greeno žolės nėra. Aukščiai skaičiuojami tikro kamuoliuko masteliu ir padidinti tiek pat, kiek padidintas nupieštas kamuoliukas.

Upelio pusė pažymėta raudonais kuoliukais ir nendrėmis, nes nuo 12 duobutės aikštelės pats vanduo nesimato (jį slepia krantas). Medžiai prie pat kameros išnyksta, kad miške matytųsi bebriukas ir kamuoliukas.

Paukštelis (birdie): įmušus vienu smūgiu mažiau nei par, iš duobutės iššoka liepsnelė su kalėdine kepuraite, apsidairo, nuskrenda ir suka ratus aplink džiūgaujantį bebriuką (`src/render/bird.ts`).

9 geležinė: visas smūgis 90 m, o patempus už 100 % (raudona matuoklio dalis) – iki 100 m. Kitos lazdos turi tik savo maksimumą.

## 18. Pateris

Pateris ne ant greeno siekia iki 25 m, galia įvertina lėtesnę žolę kelyje iki greeno.

## 13. Keturi klubai, istorija ir paukštelių kalendorius

- **Klubai:** Vilkė (Wolf Golf Links), Europa (Europos centro golfo klubas), V Golf, National (Klaipėda) – po 18 duobučių, visi iš lazerinio skenavimo. Svetainėje įkeliamas tik žaidžiamas klubas.
- **Istorija:** kiekviena baigta duobutė, raundas ir nustatymai saugomi naršyklėje (`localStorage`, raktas `bebriuko-golfas`) ir atkuriami atvėrus žaidimą. Mygtukas „Rezultatai“ rodo rekordus, vidurkius ir paskutines duobutes.
- **Paukštelių kalendorius:** 72 durelės – po vienas kiekvienai duobutei, už jų 72 skirtingi Lietuvos paukščiai. Paukštelis (birdie) atveria dureles, erelis paukštį nuauksuoja. Pritrūkus vieno smūgio pro plyšį žvilgčioja akys.
- **Dovanos žaidime:** 3 paukšteliai – žvaigždžių uodega, 6 – kamuoliukas-burbuliukas, 10 – snygis, 18 – auksinis kamuoliukas, 36 – šiaurės pašvaistė, 72 – bebriuko karūna. Nustatymuose jas galima išjungti.
- **Lazdos:** draiveris – tik pirmam duobutės smūgiui, iš smėlio – tik 9 geležinė arba sandas; kitos tuo metu papilkėja.
- **Vėliava:** smūgiuojant ne nuo greeno vėliava lieka duobutėje. Kamuoliukas, pataikęs į kotą įprastu greičiu, įkrinta, o per stiprus atšoka (`npm run test:chips`).

## 19. Netikėtumai, dienos duobutė ir tęsimas

- **Krokodilas:** gyvena vandenyje. Kartais (35 %) išspjauna įkritusį kamuoliuką į krantą be baudos, o iki ~7 m nuo vandens sustojusį gali pagriebti ir nusviesti 7–15 m.
- **Šarka:** retkarčiais (7 %) nuneša kamuoliuką 12–26 m, dažniau link vėliavos.
- **Žąsys:** praskrenda žemai skersai duobutės. Pataikius į žąsį kamuoliukas netenka pusės greičio, žąsiai nieko nenutinka.
- Gyvūnas į kamuoliuką įsikiša daugiausia kartą per duobutę, niekada nepaskiria baudos ir nepalieka jo blogoje vietoje (`npm run test:holes`). Išjungiama nustatymuose („Netikėtumai aikštėje“).
- **Dienos duobutė:** kasdien viena duobutė, visiems tas pats startas ir vėjas, be gyvūnų. Įskaitomas pirmas bandymas, skaičiuojamos dienos iš eilės.
- **Tęsimas:** nebaigta duobutė išlieka uždarius puslapį.
- **http → https:** svetainė persiunčia į saugų adresą ir kartu perkelia istoriją (`src/game/secure.ts`).
- **Vilkės spalvos:** viržynai (iš oro nuotraukos) piešiami žaliai, ruda lieka tik prie pat vandens. Fizika ten kaip aukštoje žolėje.
