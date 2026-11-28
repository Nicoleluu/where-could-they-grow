"""Build the approved botanical opening plus the local GIS scrollytelling site."""
from pathlib import Path
from PIL import Image
import base64,io,re,json,shutil,hashlib
HERE=Path(__file__).resolve().parent
opening=(HERE/'source/opening.fragment.txt').read_text()
# Preserve the approved illustrations, text, poses and timing; use one document scroll.
opening=opening.replace("const scroller=root.querySelector('.opening-scroll');", "const scroller=window;")
opening=opening.replace("const max=Math.max(1,scroller.scrollHeight-scroller.clientHeight);\n      const p=clamp(scroller.scrollTop/max);currentP=p;", "const max=Math.max(1,root.offsetHeight-window.innerHeight);\n      const p=clamp(-root.getBoundingClientRect().top/max);currentP=p;")
opening=opening.replace("if(Number.isFinite(data.scrollProgress))scroller.scrollTop=clamp(data.scrollProgress)*(scroller.scrollHeight-scroller.clientHeight);", "/* A website visit starts at its native browser scroll position. */")
for token,name,mime in [('__GRIDNIK__','gridnik-regular.ttf','font/ttf'),('__INTER__','inter-regular.woff2','font/woff2')]:
 opening=opening.replace(token,'data:'+mime+';base64,'+base64.b64encode((HERE/'assets'/name).read_bytes()).decode())
for token,name in [('__PINE__','pine-watercolor.webp'),('__FERN__','fern-watercolor.webp'),('__LAUREL__','laurel-watercolor.webp')]:
 im=Image.open(HERE/'assets'/name).convert('RGBA');im.thumbnail((720,800));buf=io.BytesIO();im.save(buf,format='PNG',optimize=True)
 opening=opening.replace(token,'data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode())
assert not re.search(r'__[A-Z][A-Z_]+__',opening)
assert opening.count('<img ')==3 and opening.count('<article ')==3
story=(HERE/'site/story.fragment.html').read_text()
meta=json.loads((HERE/'site/map-data/solar_metadata.json').read_text())
median=meta['daily_hours_quantiles']['median']
story=story.replace('median of 14.0 hours',f'median of {median:.1f} hours')
version=hashlib.sha256((HERE/'site/styles.css').read_bytes()+(HERE/'site/story.js').read_bytes()+(HERE/'site/story-motion.mjs').read_bytes()+(HERE/'site/solar-story.js').read_bytes()+(HERE/'site/habitat-story.js').read_bytes()+(HERE/'site/final-story.js').read_bytes()+(HERE/'site/map-detail.js').read_bytes()+(HERE/'site/reading-layout.js').read_bytes()).hexdigest()[:12]
# One sticky map spans the botanical opening and every GIS scene. Moving the
# existing stage keeps the data, viewport and camera continuous at the handoff.
stage_start=story.index('  <div class="map-stage">')
stage_end=story.index('  <div class="map-steps">')
map_stage=story[stage_start:stage_end].replace('<div class="map-stage">','<div class="map-stage" data-opening="true">',1)
map_stage=map_stage.replace('    <div class="ridge-atmosphere"', '    <div class="opening-map-wash" aria-hidden="true"></div>\n    <div class="ridge-atmosphere"',1)
story=story[:stage_start]+story[stage_end:]
footer_start=story.index('<footer class="closing-text">')
map_story,footer=story[:footer_start],story[footer_start:]
html='''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Read the terrain, light and plant habitats of Minnewaska through a scrolling GIS landscape."><title>Where Could They Grow? — Minnewaska</title><link rel="stylesheet" href="site/vendor/maplibre-gl.css"></head><body>'''+ '<main class="landscape-journey">'+map_stage+opening+f'<link rel="stylesheet" href="site/styles.css?v={version}">'+map_story+'</main>'+footer+f'<script type="module" src="site/story.js?v={version}"></script></body></html>'
entries=['index.html']
for name in entries:(HERE/name).write_text(html)
(HERE/'story-build-audit.json').write_text(json.dumps({'entries':entries,'identical':True,'embedded_opening_plants':3,'map_steps':story.count('data-scene='),'solar_date':meta['date'],'median_hours':median,'bytes':len(html.encode())},indent=2))
print('Built',len(entries),'complete entries with',story.count('data-scene='),'map scenes.')
