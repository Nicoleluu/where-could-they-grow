# Narrative ridge and opposite slope patches

Selected for the website's terrain and aspect scenes, south of Lake Minnewaska.
Derived and checked in the live QGIS project through QGIS MCP on 2026-11-28.

- Reproduce with `final_maps/scripts/select_narrative_ridge.py` inside QGIS.
- Inputs: existing 30 m DEM, aspect and slope rasters in EPSG:32618. Input hashes are in `metadata.json`.
- Illustrative crest: approximately 582 m long, elevations 523–536 m. All 19 cross-sections descend on both sides at 180 m from the crest; minimum drop is 26.2 m.
- Northwest patch: 33 cells / 2.97 ha; circular mean direction 298°, individual cells 276–319°.
- Southeast patch: 50 cells / 4.50 ha; circular mean direction 127°, individual cells 102–137°.
- Polygons retain the original cell edges. Selection thresholds are for a clear cartographic example, not plant requirements. The patches do not classify the whole hillside.
- Arrow shafts follow each patch's circular mean aspect. Original DEM cells confirm a 22.7 m and 26.1 m fall along the two arrows.
- Crest locating uses a smoothed and interpolated copy; this does not improve the original 30 m resolution. Values and all sunlight calculations retain original elevations.
- Website relief is exaggerated 3.2× for display and explicitly labeled. Terrain shading illustrates shape, not a solar analysis result.

`ridge.geojson` contains all web features. `ridge-crest.geojson` and `slope-patches.geojson` are separate geometry layers in the optional “Narrative ridge example” group of `Minnewaska_Final.qgz`. The group starts unchecked.

See `qgis_verification.json` for source hash, geometry and downhill checks. This is an illustrative DEM-derived crest, not a surveyed or officially named ridgeline.

## Continuous reading revision

The website now uses `reading.geojson`, `aspect-wash.png` and `reading-metadata.json`, reproduced by `final_maps/scripts/build_ridge_reading_assets.py` in QGIS. The original cell polygons remain the analytical reference. Their display opacity is softened over approximately one 30 m source cell, and the illustrative crest is smoothed with a maximum 3.75 m displacement. These display treatments add no analytical resolution.

A separate 360 m cross-section through the crest at along-distance −150 m samples the original elevation grid using bilinear interpolation. The crest is the maximum sampled profile height (524.7 m); endpoints are 483.9 m and 475.8 m, giving drops of 40.9 m and 48.9 m. The SVG profile labels elevation and explicitly notes its enlarged vertical scale. Local 20 m contours support the oblique map reading.

The next beat compares the unchanged patch medians (18° and 17°) and circular mean aspects (298° and 127°). The camera continues to orbit while the section fades into aspect evidence. Original solar, canopy and soil values are unchanged.
