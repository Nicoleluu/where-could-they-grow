Minnewaska — local GIS assets for MapLibre GL

Use manifest.json as the catalog. All paths are relative to this directory.
Keep terrain/, overlays/, vectors/, manifest.json and solar_metadata.json together
when copying into the website. No external map tile service or API token is required.

Terrain
- 251 Mapbox Terrain-RGB PNG tiles, zooms 10–13, 256×256 pixels.
- Source: final_maps/solar/extended_dem_30m.tif, USGS 3DEP at 30 m ground spacing.
- Extended DEM covers about 45×46 km, substantially beyond the narrative viewport.
- EPSG:32618 raster reprojected to spherical Mercator XYZ tile grids using bilinear
  interpolation. Tiles encode true elevation. The website keeps top views at 1× and uses a labeled 3.2× display exaggeration in the oblique terrain/sunlight passage. This viewer setting does not change the analysis rasters.
- Decoding: elevation(m) = -10000 + (R*65536 + G*256 + B)*0.1.
- Each encoded, saved PNG is reopened and decoded; maximum numerical encoding
  error is recorded in manifest.json and is below 0.1 m. This is encoding precision,
  not a claim of 0.1 m DEM source accuracy.
- Beyond the downloaded DEM, tile padding has alpha 0 and encodes 0 m. Keep story
  cameras within coverage bounds, especially in pitched views; padding is not real
  terrain and is not used in the solar analysis.

Image overlays
- Every PNG shares one Web Mercator raster grid (579×500), with WGS84 source
  corners provided as [NW, NE, SE, SW]. The source maps have 30 m ground cells.
- elevation_tint: color from actual elevation only, no baked sun direction.
- terrain_context: elevation tint plus fixed illustrative hillshade. This is a
  cartographic background, NOT a solar analysis or a changing sunlight result.
- aspect: eight 45-degree compass classes; nearly level (<2° slope) is separate.
  The 2-degree display choice is not a plant suitability threshold.
- canopy: USFS/MRLC 2025 percent tree canopy cover. It is not understory light,
  transmitted sunlight, crown height, or a conversion factor for sunlight hours.
- sun_hours and 33 sun_snapshots cover 2025-05-15, 05:00–21:00 EDT at 30-minute
  snapshot intervals. Daily accumulation uses the finer interval documented in
  solar_metadata.json; it is not a count of the visible snapshot frames.
  Refer to solar_metadata.json for the method and scientific validation.
  Daily values are terrain-only potential direct sunlight on the slope surface,
  not solar energy or observed weather. The daily color ramp is in hours; the
  study's actual modeled range is 9.167–14.5 hours, not the full 0–15 color ramp.
- Solar legend colors and PNG alpha values are recorded in manifest.json. The
  four states distinguish direct sun, terrain blocking while facing the sun,
  a surface facing away, and the sun below the geometric horizon. Use the pure
  elevation_tint background beneath these computed solar layers.
- Categorical and analytical solar exports use nearest-neighbor reprojection;
  continuous elevation/relief background uses bilinear interpolation.
- Missing/outside-AOI pixels remain transparent; they are not zero sunlight.
- Export QA confirms all 33 states and daily hours have the same 24,889 nonempty
  display pixels as the canopy/AOI mask after reprojection. The 579×500 grid spans
  the wider context; only the northeast AOI receives analysis colors.

Vectors
- Eight existing GeoJSON inputs retained without geometry simplification or point
  snapping. Only whitespace is compacted. Source URLs and coordinate precision
  fields survive in plant records.
- Boundary is the community-defined study/search area, NOT a legal park boundary.
- 64 public plant records across the full area, 41 in the northeast window.
- Soil polygons are mixed map units, not point-level measured soil conditions.
- Roads/contours come from the earlier atlas. Water is NLCD 2016 context and does
  not claim current water boundaries or current trail access.

Rebuild
  python3 final_maps/web_export/build_assets.py
  python3 final_maps/web_export/build_assets.py --solar-only
The second command appends/rebuilds analytical solar images without rebuilding
the unchanged terrain tiles. Source rasters and GeoJSON stay untouched.

Format documentation (the encoding format is used, not Mapbox's elevation data):
https://docs.mapbox.com/data/tilesets/reference/mapbox-terrain-rgb-v1/
https://maplibre.org/maplibre-style-spec/sources/#raster-dem
https://maplibre.org/maplibre-style-spec/sources/#image
