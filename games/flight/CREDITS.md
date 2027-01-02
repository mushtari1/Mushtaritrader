# Mushtari Flight Simulator: credits and licences of third-party data, code and assets

Everything not listed here (Chiriya, Koel and Titli planes, airports, city generator, landmarks, sky, clouds, water, sounds and music) is our own work, made in code.

## Map data
- © OpenStreetMap contributors, Open Database Licence (ODbL), https://www.openstreetmap.org/copyright: roads, rail, building
  footprints and levels, land use, coastline in the city, names. Shown on the start screen and on the full map.
- Google Open Buildings v3 (https://sites.research.google/open-buildings/), CC BY 4.0 (and ODbL): about 1.76 million extra
  building footprints in `kdata/b/` (the same files as Mushtari Karachi) and in the baked ground `kdata/ground.js`; modified
  (simplified to boxes and small polygons, tiled, filtered against OSM). Credited as "Google Open Buildings (CC BY 4.0)"
  on the start screen and the full map. Notice: `vendor/licenses/DATA-Google-Open-Buildings-CC-BY-4.0.txt`.
- Terrain heights: SRTM-derived Terrarium tiles (Mapzen / Tilezen, AWS Open Data); coast and rivers outside the city:
  Natural Earth (public domain).
- The Karachi ground texture (`kdata/ground.js`) is our own offline bake from the data above. No satellite imagery is used
  (EOX Sentinel-2 cloudless 2016 could not be reached from the build machine).

## Code
- three.js r128, MIT licence (`android/three.min.js`).
- FastNoiseLite 1.1.1, MIT licence, (c) Jordan Peck and contributors (`vendor/FastNoiseLite.js`, licence header kept).
- postprocessing v6.25.0 by Raoul van Rüschen (https://github.com/pmndrs/postprocessing), zlib licence, used for SMAA
  anti-aliasing on MEDIUM and HIGH (`vendor/postprocessing-smaa.js`, licence in `vendor/licenses/LICENSE-postprocessing-zlib.txt`).

## 3D models
- Baaz, Koonj and Uqaab shells: 3D aircraft models by amvlab (https://github.com/amvlab/aircraft-models), CC BY 4.0, modified
  (renamed, repainted in the Mushtari Air livery, re-oriented, scaled). Licence: `vendor/licenses/amvlab-aircraft-models-CC-BY-4.0.txt`.

## Not used
- No real airline, car or maker names or logos. The port, the airport and all landmarks are our own generic models.
