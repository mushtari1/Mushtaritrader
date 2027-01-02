# Mushtari Karachi: credits and licences of third-party data, code and assets

Everything not listed here (city generator, buildings, landmarks, cars' game logic, sky, clouds, water, people's clothes,
shop fronts, signs, effects, sound and music made in the page) is our own work.

## Map data
- © OpenStreetMap contributors, Open Database Licence (ODbL), https://www.openstreetmap.org/copyright. Roads, road names,
  building footprints and levels, coast, parks, rail, bridges, place names, food place names and positions. The credit is
  shown on the start menu and on the full map.
- v5.4: `kdata/poi.js` = positions and categories of shops, banks, ATMs, restaurants, schools, hospitals, masjids and other
  places from OpenStreetMap (ODbL), fetched through the Overpass API on 2027-01-02. Only generic category words are shown,
  never brand names. The facade shader, rooftop clutter, wires and shop fronts of v5.4 are procedural (our own work).
- Google Open Buildings v3 (https://sites.research.google/open-buildings/), CC BY 4.0 (and ODbL): extra building footprints,
  credited as "Google Open Buildings (CC BY 4.0)" on the start menu and on the full map.

## Code
- three.js r128 with GLTFLoader and RGBELoader, MIT licence, © 2010-2021 three.js authors (`android/three.min.js`,
  `vendor/GLTFLoader.js`, licence in `vendor/licenses/LICENSE-three.txt`).
- postprocessing v6.25.0 by Raoul van Rüschen (https://github.com/pmndrs/postprocessing), zlib licence, inlined in
  `index.html` with its licence header (SMAA on HIGH).
- ez-tree v1.1.0 by Daniel Greenheck (https://github.com/dgreenheck/ez-tree), MIT licence, generator code inlined in
  `index.html` (its image files are not used).
- meshoptimizer 1.3 by Arseny Kapoulkine (https://github.com/zeux/meshoptimizer), MIT licence: `vendor/meshopt_decoder.js`
  (runtime decoder, licence in `vendor/licenses/LICENSE-meshoptimizer.txt`). The vehicle models in `kdata/rz/v_*.js` were
  compressed offline with its `gltfpack` tool (v5.3).

## 3D models
- People: MakeHuman base mesh, CC0 1.0 (our own clothes, GPU skinning) in `kdata/people.js`.
- People's motion clips (v5.3): Quaternius **Universal Animation Library** and **Universal Animation Library 2**
  (Standard versions), CC0 1.0 (the licence file in each zip says "CC0 1.0 Universal (CC0 1.0) Public Domain Dedication";
  downloaded from the author's own uploads on OpenGameArt: https://opengameart.org/content/universal-animation-library and
  https://opengameart.org/content/universal-animation-library-2; author site https://quaternius.com). 19 clips (idle, folded
  arms, phone call, talking, walk, jog, sprint, sit, sit and talk, drive, guard, jab, cross, hit reaction, fall, get up, swim,
  carry, drink) were retargeted offline onto our MakeHuman rig and stored as angle tracks in `kdata/anim.js`; no Quaternius
  mesh is shipped.
- Airliner shell "Baaz": 3D aircraft model by amvlab (https://github.com/amvlab/aircraft-models), CC BY 4.0, modified
  (renamed, repainted, re-oriented and scaled); licence in `vendor/licenses/amvlab-aircraft-models-CC-BY-4.0.txt`.
- Cars, bikes, rickshaws, buses, boats, the Do Talwar and Teen Talwar monuments and all other landmarks: our own models
  (made by script for this game, no copied 3D files, no real brands, badges or model names).

## Textures and sky light: Poly Haven (https://polyhaven.com), CC0 1.0 (public domain)
Resized and repacked into `kdata/rz/` (plaster and shutter in greyscale):
- clean_asphalt "Clean Asphalt" by Dimitrios Savva
- asphalt_02 "Asphalt 02" by Rob Tuytel
- concrete_pavers "Concrete Pavers" by Amal Kumar
- brushed_concrete "Brushed Concrete" by Dario Barresi and Dimitrios Savva
- plaster_grey_04 "Plaster Grey 04" by Rob Tuytel
- concrete_wall_003 "Concrete Wall 003" by Dimitrios Savva and Rico Cilliers
- red_brick "Red Brick" by Rob Tuytel
- sandstone_blocks_08 "Sandstone Blocks 08" by Rob Tuytel
- painted_metal_shutter "Painted Metal Shutter" by Charlotte Baglioni, Rico Cilliers and Dario Barresi
- rusty_corrugated_iron "Rusty Corrugated Iron" by Charlotte Baglioni
- HDRIs: abandoned_tank_farm_03 (day) by Sergej Majboroda, cedar_bridge_sunset_2 (dusk) by Dario Barresi,
  cobblestone_street_night (night) by Greg Zaal and Jenelle van Heerden

Version 5.3 added no new textures: the rooftop clutter (stair rooms, dishes, solar panels, washing lines) is our own geometry.

Version 5.0 added no new third-party files: the new shop fronts, night windows, sky palette, monument lights and greenery
are drawn in code.

## Fonts
- Rajdhani and Russo One (SIL Open Font Licence), loaded from Google Fonts on the web; system fonts are used offline.

Version 5.5 added no third-party files. The street ambience ("gali ka shor": traffic, horns, rickshaw and motorbike engines,
bus air brakes, the market murmur, generator hum, cart squeak, hawker bell, pressure-cooker whistle, chai spoon, waves, gulls,
crickets and far dogs) is synthesized in the page with the Web Audio API from oscillators and noise: no recordings, no samples,
no voices or speech (the murmur is filtered noise and buzz with random formants, unintelligible by design), no songs. The
street life (thela carts, khokhas, kiosks, plastic chairs, benches, pigeons, dogs, litter) is our own geometry made by script,
and the wall murals are our own procedural canvas drawings (truck-art style borders, florals, peacock, parrots, sea waves,
kites, a star lattice): no text, no brands and no copy of any real mural. The people use the MakeHuman mesh and the
Quaternius clips listed above.
