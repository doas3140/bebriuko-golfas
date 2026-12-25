# Pirminiai lauko duomenys

Iš jų `tools/zemelapis/generuoti.sh` sukuria `src/course/data/vilkes.json` (Wolf Golf Links),
o `tools/klubai/visi.sh` – `europos.json`, `vgolf.json` ir `klaipeda.json`. Kiekvienas klubas – vienas failas.

| Kas | Kur | Git'e | Šaltinis ir licencija |
|---|---|---|---|
| Lazerinis skenavimas (LiDAR), 4 kvadratai `57_19_14/15/19/20.laz`, 217 MB | `lidar/` | ne (per dideli) | geoportal.lt rinkinys Lidar_DR_LT, © Nacionalinė žemės tarnyba prie AM. Atviri duomenys; pagal platintojo aprašą – CC BY 4.0. Skenuota 2019 m. |
| Ortofoto ORT10LT, viso lauko vaizdas, 28 MB | `ortofoto/` | ne (per didelis) | geoportal.lt, © Nacionalinė žemės tarnyba prie AM |
| Keliai, pastatai, tiltai, vanduo | `osm/map.json` | taip | © OpenStreetMap bendradarbiai, ODbL |
| LiDAR kitiems trims klubams, 18 kvadratų, 5,1 GB: Klaipėda `24_57_03/04/08/09`, `24_58_23/24` (2022 m., ~12 taškų/m²); V Golf `74_35_03/04/08/09/13/14` (2025 m., ~48 taškai/m²); Europos centras `76_37_14/15/19/20/24/25` (2025 m., ~55 taškai/m²) | `lidar/` | ne (per dideli) | geoportal.lt, © Nacionalinė žemės tarnyba prie AM, CC BY 4.0 |
| Kitų trijų klubų keliai, pastatai, vanduo, dalis kontūrų | `osm/{europos,vgolf,klaipeda}.json` | taip | © OpenStreetMap bendradarbiai, ODbL |
| Kitų trijų klubų ortofoto ir klubų planai | `../klubai/` | ne (neviešinti) | geoportal.lt; klubų svetainės |
| Atstumai, par ir SI | `tools/klubai/*-kontur.py` | taip | Europos centras – klubo svetainė; V Golf ir Klaipėda – GolfPass kortelės (jardai perskaičiuoti metrais) |
| Klubo duobučių planai ir rezultatų kortelė | `../wolfgolf/` | ne (klubo autorių teisės – neviešinti) | wolfgolf.lt |
| Tarpiniai skaičiavimai | `darbas/` | ne | sukuria `generuoti.sh` |

Žaidime nurodoma: „Reljefas: © Nacionalinė žemės tarnyba (CC BY 4.0) · © OpenStreetMap bendradarbiai“.

`ortofoto/ort10lt-pradzia.npy` – nuotraukos kairysis viršutinis kampas (LKS-94) ir pikselio dydis metrais.

## Koordinatės

Vienas metras žaidime = vienas metras tikrovėje. `x = E − 488100`, `z = 5997750 − N` (LKS-94, EPSG:3346); aukščiai – LAS07 metrai minus 100.

## Tikslumas

`npm run test:holes` lygina žaidimo reljefą su 4500 atsitiktinių pirminių lazerio taškų kiekvienam klubui (`tests/relief/`).
Vidutinė kvadratinė paklaida:

| Klubas | Greenai | Ferveiai | Rafas |
|---|---|---|---|
| Wolf Golf Links | 0,037 m | 0,026 m | 0,059 m |
| Europos centras | 0,025 m | 0,010 m | 0,016 m |
| V Golf | 0,020 m | 0,011 m | 0,019 m |
| Klaipėda | 0,020 m | 0,012 m | 0,019 m |

Smėlis, vandens krantai ir startų aikštelės modeliuojami atskirai, todėl į šį palyginimą neįeina.
Tai atitikimas skenavimui; paties skenavimo aukščio paklaida – maždaug iki 0,1 m.

## Kas nustatyta ne iš matavimų

- Vėliavos vieta – lygiausia vieta netoli greeno vidurio (tikrovėje ji nuolat kilnojama).
- Upelių dugno gylis ir vandens lygis po tankia žole – pagal krantus.
- Baltų ribų kuoliukų linijos (4, 5, 6, 11 duobutės) – pagal klubo planus.
- Raudoni baudos kuoliukai prie vandens, nendrės, medžių rūšis (aukštis ir lajos plotis išmatuoti).
