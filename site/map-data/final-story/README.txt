Final plant comparison and conclusion, 28 November 2026

Preview: http://127.0.0.1:8770/index.html#map-compare
Clarified canopy scene: http://127.0.0.1:8770/index.html#map-canopy

Three scroll scenes interpret the same illustrative A/B cells for pitch pine,
cinnamon fern and mountain laurel. Each separates terrain sunlight, canopy,
soil and remaining unknowns. The final study-window view explicitly answers
how additional sources change the evidence. This is a conditional evidence
comparison, not a fitted habitat-suitability model or a planting recommendation.

A/B share 14.5 terrain-only sunlight hours on 15 May 2025 and one RXC soil
polygon, but have 0% and 80% crown cover. Soil component shares and pH do not
locate component soils at either point. Root moisture and light beneath trees
remain unmeasured. C is a real fern observation; A/B are not plant sightings.

The canopy scene restores terrain shading and contours, identifies the original
northwest/southeast samples and pairs them with 78%/84% cover bars. Its display
outlines use QGIS Chaikin rounding within 7.5 m of the original 30 m boundaries;
original cells, masks and statistics are unchanged. Rebuild display geometry
with scripts/build_final_display.py inside QGIS. Fills identify sampling areas,
not individual crowns.

metadata.json: source values, scientific limits and primary plant profile links.
verification.json: unchanged source hashes/opening, source values and build audit.
browser-verification.json: observed desktop/mobile DOM diagnostic snapshots.
scroll-verification.json: observed scroll/camera progression through final scenes.

Website source: final_feasibility/hero_preview/site/final-story.js,
site/habitat-story.js, site/story.fragment.html, site/styles.css and site/story.js.
Build all four identical site entries with hero_preview/build_story_site.py.
No original terrain, sun-hour, canopy or soil analytical datasets were changed.

Color revision: continuous crown cover now runs from gold at 0%, through mint
at 50%, to teal at 100%. The display is softened at 9 m; source cells remain
unchanged. Rebuild the display raster in QGIS with scripts/build_canopy_color.py.
Selected mixed soil units are filled lavender. A/B cell fills, marker badges,
status tags and the final table carry matching evidence colors. These status
colors are not extended into unmeasured surroundings. The mobile map retains
a compact environmental color key. See color-verification.json.

CURRENT DISPLAY — sharp map detail revision:
The blurred crown-cover image is no longer loaded by the map. Four vector
isobands show 0–24%, 25–49%, 50–74% and 75–100% cover. Boundaries interpolate
between original 30 m sample centers; they do not locate individual trees.
The map preserves A=0% in band 0 and B=80% in band 3. Neutral terrain hillshade,
10 m contours and stronger 50 m index lines supply landform detail. These are
separate from the solar analysis and its shadows. The earlier continuous-raster
color settings above describe the superseded preview only.
Reproduce in QGIS with scripts/build_map_detail.py. The current display metadata
is metadata.json > map_detail; source checks are in detail-verification.json.
