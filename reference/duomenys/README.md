# Pirminiai lauko duomenys

Viskas, ko reikia aikštėms pagaminti iš naujo. Naujame kompiuteryje:

```
task setup                                       # bibliotekos, lazerio duomenys (5,3 GB) ir oro nuotraukos iš geoportal.lt
task zemelapiai                                  # visos keturios aikštės, aukščiai kas 0,7 m
task zemelapiai ZINGSNIS=0.5 KLUBAI="europos"    # smulkesnis tinklelis, tik vienas klubas
npm run test:holes                               # palygina reljefą su lazerio taškais ir pražaidžia visas duobutes
```

Reikia `python3` (su `venv`), `task`, Node.js ir ~5 GB laisvos atminties. Klubai gaminami po vieną.
`src/course/data/<klubas>.json` – rezultatas; žaidimas pats jokio Python nenaudoja.

| Kas | Kur | Git'e | Šaltinis ir licencija |
|---|---|---|---|
| Lazerinis skenavimas (LiDAR), iškirptas iki aikščių ribų + 5 m: `x, y, z`, atspindžio stiprumas, taško klasė | `lidar/` (1,3 GB) | ne (per dideli); iškerpa `task setup` | geoportal.lt rinkinys Lidar_DR_LT, © Nacionalinė žemės tarnyba prie AM. Atviri duomenys; pagal platintojo aprašą – CC BY 4.0. Pakeista: iškirpta, pašalinti nenaudojami laukai |
| Tie patys 22 kvadratai neiškirpti, 5,3 GB | `lidar-pirminiai/` | ne | atsisiunčia `task setup`; iškirpus galima ištrinti |
| Ortofoto ORT10LT, 4 aikštės, ~55 MB | `ortofoto/`, `../klubai/*/oro-nuotrauka.jpg` | ne: atviros licencijos neradome | © geoportal.lt, © Nacionalinė žemės tarnyba; atsisiunčia `task setup` |
| Keliai, pastatai, tiltai, vanduo | `osm/map.json` (Vilkė), `osm/{europos,vgolf,klaipeda}.json` | taip | © OpenStreetMap bendradarbiai, ODbL |
| Atstumai, par ir SI | `src/course/scorecard.json`, `tools/klubai/*-kontur.py` | taip | Vilkė ir Europa – klubų svetainės; V Golf ir National – GolfPass kortelės (jardai perskaičiuoti metrais) |
| Klubų planai | `../wolfgolf/`, `../klubai/` | ne (klubų autorių teisės – neviešinti) | klubų svetainės. Gaminant aikštes nereikalingi: iš jų nustatyti kontūrai jau yra `tools/` |
| Tarpiniai skaičiavimai | `darbas/` | ne | sukuria `task zemelapiai`; galima ištrinti |

Šaltinių sąrašas su kontrolinėmis sumomis – `tools/duomenys/saltiniai.json`. Jei geoportal.lt nuotraukas ar skenavimą atnaujintų,
siuntimo scenarijus apie tai įspėja: tada aikštės išeis kiek kitokios. Tiems patiems rezultatams išsaugok `lidar/`, `ortofoto/` ir `../klubai/` kopiją.

Skenavimo metai ir žemės taškų tankis: Vilkė 2019 m. (~5 taškai/m²), National 2022 m. (~6), V Golf 2025 m. (~11), Europa 2025 m. (~12).

Žaidime nurodoma: „Reljefas: © Nacionalinė žemės tarnyba (CC BY 4.0) · © OpenStreetMap bendradarbiai“.

`ortofoto/ort10lt-pradzia.npy` – nuotraukos kairysis viršutinis kampas (LKS-94) ir pikselio dydis metrais.

## Koordinatės

Vienas metras žaidime = vienas metras tikrovėje. `x = E − 488100`, `z = 5997750 − N` (LKS-94, EPSG:3346); aukščiai – LAS07 metrai minus 100.

## Tikslumas

Aukščiai įrašyti kas 0,7 m centimetro tikslumu (toliau nei 80 m nuo žaidimo vietų – 4 cm), tarp jų – glotnus paviršius.
Glotninimas (~0,4 m) parinktas pagal lazerio taškus, kurie iš skaičiavimo buvo išimti: mažiau glotninant įsimaišo matavimo
triukšmas, daugiau – dingsta tikri nuolydžiai. Smulkesnis nei 0,5 m tinklelis nieko neprideda, nes taškai sudedami į 0,5 m langelius.

`npm run test:holes` lygina žaidimo reljefą su 4500 atsitiktinių pirminių lazerio taškų kiekvienam klubui (`tests/relief/`).
Vidutinė kvadratinė paklaida:

| Klubas | Greenai | Ferveiai | Rafas |
|---|---|---|---|
| Vilkė | 0,009 m | 0,013 m | 0,058 m |
| Europa | 0,009 m | 0,009 m | 0,013 m |
| V Golf | 0,007 m | 0,010 m | 0,015 m |
| National | 0,012 m | 0,012 m | 0,017 m |

Smėlis, vandens krantai ir startų aikštelės modeliuojami atskirai, todėl į šį palyginimą neįeina.
Tai atitikimas skenavimui; paties skenavimo aukščio paklaida – maždaug iki 0,1 m.

## Kas nustatyta ne iš matavimų

- Vėliavos vieta – lygiausia vieta netoli greeno vidurio (tikrovėje ji nuolat kilnojama).
- Upelių dugno gylis ir vandens lygis po tankia žole – pagal krantus.
- Baltų ribų kuoliukų linijos (4, 5, 6, 11 duobutės) – pagal klubo planus.
- Raudoni baudos kuoliukai prie vandens, nendrės, medžių rūšis (aukštis ir lajos plotis išmatuoti).
