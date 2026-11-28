# Where Could They Grow?

Terrain, Light, and Plant Habitats in Minnewaska.

A scrolling final-project website comparing pitch pine, cinnamon fern and mountain laurel through terrain, potential sunlight, tree canopy and soil evidence. The opening uses transparent watercolor plants over a pale map; one map viewport continues into sixteen GIS scenes.

**Website:** https://nicoleluu.github.io/where-could-they-grow/

## Preview

The committed website is ready to serve. No API key or JavaScript build is needed.

```sh
python3 -m http.server 8770 --bind 127.0.0.1
```

Open http://127.0.0.1:8770/ . Use an HTTP server because WebGL workers, modules and map tiles cannot load reliably from a file URL.

## Edit and rebuild

- `source/opening.fragment.txt`: hero, plant introductions, illustration motion and sticker edges.
- `site/story.fragment.html`: GIS narrative and final research findings.
- `site/styles.css`: responsive layouts and pale map styling.
- `site/story.js` and the other story modules: map cameras, scroll transitions and evidence overlays.
- `site/map-data/`: exported GIS data, analysis metadata and local DEM tiles.
- `assets/`: watercolor cutouts and preview fonts.

```sh
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python build_site.py
```

Commit the source changes and rebuilt `index.html`, then push to `codex/website`. GitHub Pages publishes the repository root. `.nojekyll` keeps the static files intact. The raw QGIS workspace is maintained separately; the exported data needed by this website are included here.

## Reading the analysis

Terrain data are based on a 30 m grid. The opening overview uses true-scale height; oblique terrain and sunlight scenes explicitly display a 3.2× visual height exaggeration. Sunlight calculations retain the source elevations.

Sunlight is modeled for 15 May 2025, EDT. It describes potential terrain sunlight and does not include weather or tree shadows. Canopy percentage cannot be converted directly into understory sunlight hours. Soil map units can contain several components whose exact local positions are unresolved.

The website presents supporting evidence, possible limitations and unknown conditions, rather than a planting-success score. A/B are illustrative cells; C is a documented fern observation. See the website’s final methodology section and exported metadata for source links and qualifications.

## Sources and assets

Data: USGS 3DEP, USDA SSURGO, USFS/MRLC tree canopy, NLCD and iNaturalist. Source details and dates are listed in the website.

Map rendering: MapLibre GL JS; its license is included in `site/vendor/LICENSE-maplibre.txt`.

The watercolor illustrations were generated for this visual project and are not botanical identification plates. Inter is used for body text. The supplied Gridnik display font was retained from the approved local preview; no new font license is granted by this repository. See `ASSETS.txt` for the original provenance note.
