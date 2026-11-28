Canopy and soil narrative — 28 November 2026

Rebuild evidence by running final_maps/scripts/build_habitat_story.py inside QGIS.
Then rebuild the local website with final_feasibility/hero_preview/build_story_site.py.

The story keeps the two existing ridge patches, then moves to illustrative cells
A and B north of Lake Minnewaska, then to the existing cinnamon fern record C.
It modifies four scenes without adding a fifth chapter or a suitability score.

QGIS checks:
- Original 30 m grid geometry matches between canopy and solar duration.
- NW / SE: canopy medians 78 / 84%; terrain-sun medians 11.1667 / 13.0 h.
- A / B: both 14.5 h terrain sunlight; crown cover 0 / 80%; 300 m apart.
- A / B lie inside the same SSURGO polygon, 392847277, map unit 295533 (RXC).
- RXC: rock outcrop 45%, Arnot 35%, Lordstown 10%, Wurtsboro 5%, Tuller 5%.
- Arnot: somewhat excessively drained; representative mineral horizons
  intersecting the upper 30 cm have pH 5.0–5.3.
- C observation is in the exact 30 m cell and soil polygon sampled for it:
  13.0 h terrain sunlight, 66% canopy; Bath is 40% of its BOD map unit.

metadata.json stores source checksums, component records and limitations.
evidence.geojson contains original 30 m sample-cell outlines, the two selected
soil polygons, a 300 m A/B connecting line, and C's reported observation point.
canopy-soft.png uses the broader canopy raster for context, with exactly equal
values inside the analysis window. The colors are softened over 13.5 m and
resampled for display; sample values and analytical rasters are unchanged.

Soil percentages describe map-unit composition, not component locations or
probabilities at a point. The pH values are not field measurements at A or B.
Canopy percentage is not light transmission; no multiplication of sunlight hours
by uncovered fraction is used. C does not establish a measured wet microsite.

The browser keeps the crest while sunlight fades into canopy. A/B labels persist
as the soil boundary arrives. Every note states a changed inference or a remaining
unknown. The continuous camera interpolation, native scrolling, reduced-motion
mode, Gridnik/Inter typography and original watercolor opening remain.

Plant interpretations follow the NC State Extension profiles already linked in
the website methodology (Pinus rigida, Osmundastrum cinnamomeum, Kalmia latifolia),
reviewed again for this revision. They are conditional clues, not suitability
thresholds or planting instructions.

verification.json checks data and preserved sections; browser-verification.json
records desktop, mobile and scrolling checks. Screenshots live under
final_maps/previews/website-canopy-*.jpg and website-soil-*.jpg.
