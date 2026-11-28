# Sunlight narrative, 28 November 2026

This export follows the same two slope patches used in the terrain/aspect scenes, south of Lake Minnewaska. It is a display and evidence layer over the existing checked QGIS analysis, not a new ecological suitability model.

Run `final_maps/scripts/build_solar_story.py` inside the live QGIS Python environment. It reads the original 30 m terrain, patch polygons, 33 half-hour sun-state rasters, and daily direct-sun duration raster. `metadata.json` records input checksums, counts, coordinates, display limits and the evening ray. Build the website afterward with `final_feasibility/hero_preview/build_story_site.py`.

| Moment, 15 May 2025 EDT | Northwest patch, 33 cells | Southeast patch, 50 cells | Narrative purpose |
| --- | --- | --- | --- |
| 06:00 | 0 direct; 32 face away; 1 terrain-blocked | 50 direct | Low sunlight distinguishes the two aspects. |
| 13:00 | 33 direct | 50 direct | High sun reaches both selected slopes. |
| 19:30 | 33 terrain-blocked | 50 face away | Losing direct sun has two different causes. |
| Whole day | Median 11.1667 h | Median 13.0 h | A midday snapshot does not describe daily duration. |

The evening sightline is for one marked northwest cell. Along the approximate WNW solar bearing, terrain 360 m away produces a 12.54° skyline, above the 6.05° sun. The original DEM, bilinear ray samples and Earth curvature are used. This illustrative ray uses the study-center bearing; source classifications use per-cell solar positions. It does not identify a common blocker for all 33 cells.

Sun-state colors use the original mutually exclusive categories. Display-only Gaussian softening (16.5 m) and bilinear reprojection reduce raster edge artifacts; source counts remain unchanged. Context fades outside the selected ridge. The daily color scale is the observed study range, 9.2–14.5 h. Daily medians come from 10-minute integration; the paired time ribbons show half-hour snapshots, not integrated durations.

The website keeps actual sun-state snapshots and clock synchronized, holds 06:00 / 13:00 / 19:30 while their text is readable, and advances through snapshots between notes. It uses a continuous camera path with the existing ridge as a spatial reference. Fixed hillshade reveals landform; the categorical overlay carries the sunlight calculation. Display height is exaggerated 3.2× in oblique views and returns toward 1× in the daily view.

These results exclude canopy, weather, buildings, diffuse light and atmospheric refraction. They describe one spring date and selected patches, not whole-slope uniformity, seasonal habitat quality, or planting success.

Verification: `browser-verification.json` records desktop scenes, scrolling camera states, synchronized time/layer IDs and no console errors. Mobile layout was checked at 390 × 844 with no horizontal overflow. `hero_preview/site/solar-story-verification.json` records note/snapshot contract and patch-count checks. Four screenshots are in `final_maps/previews/website-solar-*.jpg`. Opening and nonsolar section content remain unchanged.
