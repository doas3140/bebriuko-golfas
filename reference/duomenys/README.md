# Pirminiai lauko duomenys

Iš jų `tools/zemelapis/generuoti.sh` sukuria `src/course/data/course.json` ir `layers.json`.

| Kas | Kur | Git'e | Šaltinis ir licencija |
|---|---|---|---|
| Lazerinis skenavimas (LiDAR), 4 kvadratai `57_19_14/15/19/20.laz`, 217 MB | `lidar/` | ne (per dideli) | geoportal.lt rinkinys Lidar_DR_LT, © Nacionalinė žemės tarnyba prie AM. Atviri duomenys; pagal platintojo aprašą – CC BY 4.0. Skenuota 2019 m. |
| Ortofoto ORT10LT, viso lauko vaizdas, 28 MB | `ortofoto/` | ne (per didelis) | geoportal.lt, © Nacionalinė žemės tarnyba prie AM |
| Keliai, pastatai, tiltai, vanduo | `osm/map.json` | taip | © OpenStreetMap bendradarbiai, ODbL |
| Klubo duobučių planai ir rezultatų kortelė | `../wolfgolf/` | ne (klubo autorių teisės – neviešinti) | wolfgolf.lt |
| Tarpiniai skaičiavimai | `darbas/` | ne | sukuria `generuoti.sh` |

Žaidime nurodoma: „Reljefas: © Nacionalinė žemės tarnyba (CC BY 4.0) · © OpenStreetMap bendradarbiai“.

`ortofoto/ort10lt-pradzia.npy` – nuotraukos kairysis viršutinis kampas (LKS-94) ir pikselio dydis metrais.

## Koordinatės

Vienas metras žaidime = vienas metras tikrovėje. `x = E − 488100`, `z = 5997750 − N` (LKS-94, EPSG:3346); aukščiai – LAS07 metrai minus 100.

## Tikslumas

`npm run test:holes` lygina žaidimo reljefą su 4500 atsitiktinių pirminių lazerio taškų (`tests/relief.json`).
Vidutinė kvadratinė paklaida: greenai 0,037 m, ferveiai 0,026 m, rafas ir miškas 0,059 m.
Tai atitikimas skenavimui; paties skenavimo aukščio paklaida – maždaug iki 0,1 m.

## Kas nustatyta ne iš matavimų

- Vėliavos vieta – lygiausia vieta netoli greeno vidurio (tikrovėje ji nuolat kilnojama).
- Upelių dugno gylis ir vandens lygis po tankia žole – pagal krantus.
- Baltų ribų kuoliukų linijos (4, 5, 6, 11 duobutės) – pagal klubo planus.
- Raudoni baudos kuoliukai prie vandens, nendrės, medžių rūšis (aukštis ir lajos plotis išmatuoti).
