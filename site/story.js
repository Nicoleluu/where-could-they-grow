import {Map as LandscapeMap, Marker, setWorkerUrl} from './vendor/maplibre-gl.mjs';
import {createSolarStory} from './solar-story.js?v=separate-map-labels-1';
import {createHabitatStory} from './habitat-story.js?v=separate-map-labels-1';
import {createFinalStory} from './final-story.js?v=separate-map-labels-1';
import {createMapDetail} from './map-detail.js';
import {createReadingLayout,registerMapLabel} from './reading-layout.js?v=separate-map-labels-1';
import {cameraPose, cameraValue, smooth, ridgeWeights} from './story-motion.mjs';
setWorkerUrl(new URL('./vendor/maplibre-gl-worker.mjs',import.meta.url).href);
const stage=document.querySelector('.map-stage'), status=document.querySelector('.map-status');
const legend=document.querySelector('.map-legend'), sceneName=document.querySelector('.scene-name'), sceneDetail=document.querySelector('.scene-detail');
const terrainNote=document.querySelector('.terrain-display');
const botanicalOpening=document.getElementById('plant-opening-preview');
let openingBottom=0;
let readingLayout;
const steps=[...document.querySelectorAll('.map-step')], reduce=matchMedia('(prefers-reduced-motion: reduce)');
const base=new URL('./map-data/',import.meta.url), url=p=>new URL(p,base).href;
// URL serialisation escapes braces; tile templates must retain their placeholders.
const tileUrl=p=>url(p).replaceAll('%7B','{').replaceAll('%7D','}');
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), ease=t=>t*t*(3-2*t), lerp=(a,b,t)=>a+(b-a)*t;
const poses=[
 [-74.297,41.717,11.25,0,0],[-74.237,41.727,12.3,0,0],
 [-74.2406,41.7132,15.05,64,15],[-74.2410,41.7126,15.3,54,-12],
 [-74.2411,41.7128,15.3,57,-5],[-74.2413,41.7131,15.18,53,8],[-74.2426,41.7135,15.1,59,22],
 [-74.2415,41.7131,14.75,26,5],[-74.2411,41.7130,15.65,32,-4],
 [-74.2369,41.7304,15.25,0,0],[-74.2328,41.7305,14.6,0,0],
 [-74.2217,41.7370,14.9,0,0],[-74.2369,41.7303,15.15,15,-8],
 [-74.2365,41.7306,15.1,8,4],[-74.2331,41.7307,14.65,0,0],[-74.240,41.729,12.9,0,0]
];
// Display geometry only. All GIS rasters and analytical values retain true heights.
const verticalScales=[1,1,3.2,3.2,3.2,3.2,3.2,1,1,1,1,1,1,1,1,1];
let shownVerticalScale=1;
const names=['Minnewaska, New York','Northeast analysis window','3D terrain / ridges and slopes','Slope direction','Terrain sunlight','Terrain sunlight','Terrain sunlight','Potential direct-sun duration','Tree canopy cover','Two sample cells','Soil map units / dominant drainage','C / a recorded cinnamon fern','Pitch pine','Cinnamon fern','Mountain laurel','The research answer'];
const swatch=(c,t)=>`<span><i class="legend-swatch" style="--swatch:${c}"></i>${t}</span>`;
const items=(title,parts)=>`<span class="legend-title">${title}</span><div class="legend-items">${parts.join('')}</div>`;
const ramp=(title,gradient,a,b)=>`<span class="legend-title">${title}</span><div class="legend-ramp" style="background:linear-gradient(90deg,${gradient})"></div><div class="legend-ends"><span>${a}</span><span>${b}</span></div>`;
const plantRecords=local=>items(local?'41 observations inside the window':'64 observations in the search area',[swatch('#b59c54',local?'Pitch pine · 9':'Pitch pine'),swatch('#67988a',local?'Cinnamon fern · 10':'Cinnamon fern'),swatch('#c88d9f',local?'Mountain laurel · 22':'Mountain laurel')])+`<span class="record-legend-note">April–June 2025 · iNaturalist<br>${local?'Reported location accuracy varies.':'Recorded sightings, not abundance or suitability.'}</span>`;
const soilColors=['match',['coalesce',['get','dominant_drainage'],'Unknown'],'Somewhat excessively drained','#eee5c4','Well drained','#dce4ce','Moderately well drained','#c8dfd9','Somewhat poorly drained','#b9d6df','Very poorly drained','#a3becf','#e6e5e5'];
let map, manifest, solar, ridge, reading, sunStory, sunController, habitat, habitatController, synthesis, finalController, detailController, ready=false, scheduled=false, anchors=[], currentScene=-1, currentSnapshot=-1, markers=[], contextMarkers=[], ridgeMarkers=[], failures=[], visualScroll=null, lastFrame=0;
window.__landscapeQA={ready:false,errors:failures};
function fail(error){failures.push(String(error));status.textContent='The 3D map could not load. A static terrain overview is shown; please reopen this page through the local preview server.';stage.classList.add('failed');console.error(error);}
async function json(path){const r=await fetch(url(path));if(!r.ok)throw new Error(`${path}: ${r.status}`);return r.json();}
const paintCache=new Map();
function paint(id,property,value){const key=id+property,signature=JSON.stringify(value);if(paintCache.get(key)!==signature){map.setPaintProperty(id,property,value);paintCache.set(key,signature);}}
function opacity(id,value){if(map.getLayer(id))paint(id,map.getLayer(id).type==='raster'?'raster-opacity':map.getLayer(id).type==='fill'?'fill-opacity':map.getLayer(id).type==='line'?'line-opacity':'circle-opacity',value);}
function imageLayer(id,spec,alpha=0){map.addSource(id,{type:'image',url:url(spec.path),coordinates:spec.coordinates});map.addLayer({id,type:'raster',source:id,paint:{'raster-opacity':alpha,'raster-fade-duration':0,'raster-resampling':id==='relief'||id==='tint'?'linear':'nearest'}});}
function getSnapshotPath(s){return s.path||s.overlay?.path;}
function setScene(i){
 currentScene=i;
 const scene=steps[i].dataset.scene;
 stage.dataset.scene=scene;
 stage.dataset.tilesLoaded='false';
 legend.classList.toggle('legend-right',!steps[i].classList.contains('pos-right'));
 sceneName.textContent=names[i];sceneDetail.textContent='30 m source grid · Minnewaska, New York';
 ['aspect','sun-hours','canopy','sun-state'].forEach(id=>opacity(id,0));
 opacity('relief',i>=4&&i<=7?0:1);opacity('tint',i>=4&&i<=7?1:0);
 map.setLayoutProperty('sculpted-relief','visibility',i>=1&&i<=6?'visible':'none');
 if(i<4){map.setPaintProperty('sculpted-relief','hillshade-illumination-direction',315);map.setPaintProperty('sculpted-relief','hillshade-illumination-altitude',40);}
 opacity('soil-fill',[10,11].includes(i)?.86:0);opacity('soil-lines',[10,11].includes(i)?.75:0);
 opacity('scope-mask',i===1?.76:0);opacity('search-mask',i===0?.78:0);opacity('scope-tint',i<=1?.05:0);
 opacity('observations',i===0?1:i===1?.12:0);map.setPaintProperty('observations','circle-stroke-opacity',i===0?1:i===1?.12:0);
 opacity('observations-ne',i===1?1:0);map.setPaintProperty('observations-ne','circle-stroke-opacity',i===1?1:0);
 opacity('contours',i===2?.52:i>=3&&i<=6?.22:0);
 opacity('aoi-line',i<=1?1:i===9||i===11?.13:.7);opacity('boundary-line',i===0?.85:i===1?.22:.13);
 map.setPaintProperty('aoi-line','line-width',i<=1?1.8:1.2);
 contextMarkers.forEach(({marker,scenes})=>{marker.getElement().style.display=scenes.includes(i)?'block':'none';});
 if(i===2||i===3){opacity('aoi-line',0);opacity('boundary-line',0);opacity('contours',.12);sceneName.textContent='South of Lake Minnewaska';}
 markers.forEach((m,j)=>{m.getElement().style.display='none';});
 if(i<=1){legend.innerHTML=plantRecords(i===1);sceneDetail.textContent=i===0?'Shawangunk Ridge · Ulster County':'22.35 km² · terrain, canopy and soil';}
 if(i===2){legend.innerHTML='';sceneDetail.textContent='A 360 m section across the ridge';}
 if(i===3){legend.innerHTML='';sceneDetail.textContent='Two slope patches, different directions';}
 if(i>=4&&i<=6){legend.innerHTML=items('Color now shows sunlight',[swatch('#dfc17b','Direct sun'),swatch('#668c9d','Terrain blocks sun'),swatch('#b8b0c6','Faces away')]);}
 if(i===7){opacity('sun-hours',.9);legend.innerHTML=ramp('Daily potential direct sun · 15 May','#9bbbc8,#c6d8ce 45%,#eadbaa','9.2 h','14.5 h');sceneDetail.textContent='Selected patch medians · no canopy or weather';}
 if(i===8||i===9){opacity('canopy',.9);legend.innerHTML=ramp('Tree canopy cover · 2025','#fbfcf8,#c7dcd0,#668f86','0%','100%');if(i===9)sceneDetail.textContent='A + B · illustrative 30 m cells, not observations';}
 if(i===10||i===11){legend.innerHTML=items('Dominant component drainage',[swatch('#eee5c4','Somewhat excessive'),swatch('#dce4ce','Well'),swatch('#c8dfd9','Moderately well'),swatch('#b9d6df','Somewhat poor'),swatch('#a3becf','Very poor'),swatch('#e6e5e5','Unclassified / nonsoil')]);sceneDetail.textContent=i===10?'USDA SSURGO · mixed soil map units':'Cinnamon fern observation · local moisture unresolved';}
 if(i===12){opacity('canopy',.66);legend.innerHTML=ramp('Tree canopy cover · 2025','#fbfcf8,#c7dcd0,#668f86','0%','100%');sceneName.textContent='A / evidence for three plants';sceneDetail.textContent='Illustrative 30 m cell · no suitability score';}
 window.__landscapeQA.scene=scene;
}
function alignRidgeLabels(){ridgeMarkers.forEach(({marker,kind,side})=>{const half=marker.getElement().offsetWidth/2;marker.setOffset(kind==='crest'?[0,-30]:innerWidth<701?[side==='nw'?-12:12,-28]:[side==='nw'?-half-10:half+10,-8]);});}
function geometry(){openingBottom=window.scrollY+botanicalOpening.getBoundingClientRect().bottom;anchors=steps.map(el=>window.scrollY+el.getBoundingClientRect().top+el.offsetHeight*.5-window.innerHeight*.5);alignRidgeLabels();sunController?.layout();habitatController?.layout();finalController?.layout();visualScroll=window.scrollY;request();}
function openingState(y){
 const progress=clamp(y/Math.max(1,openingBottom-innerHeight));
 const handoff=smooth(openingBottom-innerHeight,openingBottom,y);
 return {progress,handoff,veil:(.76-.04*progress)*(1-handoff),labels:smooth(.42,.94,handoff),chrome:smooth(.78,1,handoff),plants:1-smooth(0,.85,handoff)};
}
function paintOpening(entry){
 stage.dataset.opening=String(entry.handoff<1);
 stage.style.setProperty('--opening-map-wash',entry.veil.toFixed(4));
 stage.style.setProperty('--opening-labels',entry.labels.toFixed(4));
 stage.style.setProperty('--opening-chrome',entry.chrome.toFixed(4));
 botanicalOpening.style.setProperty('--botanical-exit',entry.plants.toFixed(4));
 if(currentScene===0){
  opacity('observations',entry.labels);paint('observations','circle-stroke-opacity',entry.labels);
  opacity('aoi-line',entry.labels);opacity('boundary-line',.85*entry.labels);
  opacity('search-mask',.78*entry.labels);opacity('scope-tint',.05*entry.labels);
  opacity('roads-line',.42*entry.labels);opacity('contours',.22*(1-entry.labels));
  opacity('relief',entry.labels);
 }else opacity('roads-line',.42);
 paint('opening-relief','hillshade-exaggeration',.72*(1-entry.handoff));
 stage.dataset.openingHandoff=JSON.stringify(Object.fromEntries(Object.entries(entry).map(([key,value])=>[key,Number(value.toFixed(4))])));
}
function paintRidge(u){
 const w=ridgeWeights(u),round=x=>Math.round(x*1000)/1000;
 document.querySelector('.ridge-atmosphere').style.opacity=String(round(w.land));
 opacity('ridge-detail-contours',round(w.land*.38));opacity('ridge-halo',round(w.land*.45));opacity('ridge-line',round(w.land*.72));
 opacity('ridge-section',round(w.section*.8));opacity('ridge-section-points',round(w.section));paint('ridge-section-points','circle-stroke-opacity',round(w.section));
 opacity('ridge-wash',round(w.aspect*.8));opacity('slope-arrows',round(w.aspect*.85));
 ridgeMarkers.forEach(({marker,kind})=>{const e=marker.getElement(),alpha=kind==='aspect'?w.aspect*smooth(2.48,2.78,u)*(1-smooth(3.2,3.5,u)):w.section*(1-smooth(2.1,2.45,u));e.style.setProperty('--reveal',String(round(alpha)));e.style.visibility=alpha>.01?'visible':'hidden';});
 if(u>=1&&u<=4){opacity('relief',round(1-smooth(3.3,4,u)));opacity('tint',round(smooth(3.3,4,u)));paint('sculpted-relief','hillshade-exaggeration',round(lerp(.74,.8,smooth(3.3,4,u))));}
 if(u>=1&&u<=2){const leave=1-smooth(1.1,1.85,u);opacity('scope-mask',round(.76*leave));opacity('scope-tint',round(.05*leave));opacity('observations-ne',round(leave));paint('observations-ne','circle-stroke-opacity',round(leave));opacity('aoi-line',round(leave));opacity('boundary-line',round(.22*leave));}
 stage.dataset.ridgeReveal=JSON.stringify({land:round(w.land),section:round(w.section),aspect:round(w.aspect)});
}
function drawSection(){
 const p=reading.profile,x=d=>32+(d+180)/360*276,y=h=>116-(h-470)/65*86;
 const line=p.distance_m.map((d,i)=>`${i?'L':'M'}${x(d).toFixed(1)},${y(p.elevation_m[i]).toFixed(1)}`).join(' ');
 const ticks=[480,500,520].map(h=>`<line x1="32" x2="308" y1="${y(h)}" y2="${y(h)}"/><text x="23" y="${y(h)+4}" text-anchor="end">${h}</text>`).join('');
 document.querySelector('#ridge-profile').innerHTML=`<svg viewBox="0 0 340 150" role="img" aria-label="Elevation profile across 360 metres. Crest 525 metres; endpoints 484 and 476 metres."><g class="profile-grid">${ticks}</g><path d="${line} L308,116 L32,116 Z" fill="#c9d8d4" fill-opacity=".38"/><path d="${line}" fill="none" stroke="#658c88" stroke-width="2" stroke-linejoin="round"/><circle cx="170" cy="${y(p.crest_elevation_m)}" r="3" fill="#456b69"/><text x="170" y="${y(p.crest_elevation_m)-10}" text-anchor="middle" class="profile-peak">525 m</text><text x="32" y="139">0</text><text x="308" y="139" text-anchor="end">360 m</text></svg><figcaption>Elevation (m) · vertical scale enlarged</figcaption>`;
}
function render(now){
 scheduled=false;if(!ready)return;
 const target=window.scrollY,dt=lastFrame?Math.min(now-lastFrame,48):16;lastFrame=now;
 if(visualScroll===null||reduce.matches||Math.abs(target-visualScroll)>innerHeight*2.2)visualScroll=target;
 else visualScroll+= (target-visualScroll)*(1-Math.exp(-dt/75));
 if(Math.abs(target-visualScroll)<.15)visualScroll=target;
 const y=visualScroll,entry=openingState(y);
 let n=0;while(n<anchors.length-2&&y>anchors[n+1])n++;
 const f=clamp((y-anchors[n])/(anchors[n+1]-anchors[n])), t=reduce.matches?(f>.5?1:0):ease(f);
 const i=n+(f>.5?1:0);if(i!==currentScene)setScene(i);
 const u=n+f,mobile=innerWidth<701;
 const v=reduce.matches?poses[i].slice():cameraPose(poses,u);
 const exaggeration=reduce.matches?verticalScales[i]:cameraValue(verticalScales,u);
 if(Math.abs(exaggeration-shownVerticalScale)>.004){shownVerticalScale=exaggeration;map.setTerrain({source:'dem',exaggeration});}
 terrainNote.textContent=exaggeration>1.02?`Display height ×${exaggeration.toFixed(1)} · analysis uses true elevation`:'';
 stage.dataset.verticalExaggeration=exaggeration.toFixed(3);
 // Frame positions interpolate with the camera, never switch sides at a scene boundary.
 const side=steps.map(step=>step.classList.contains('pos-right')?-.12:.12);
 const sidePosition=reduce.matches?side[i]:cameraValue(side,u);
 const entryFrame=entry.handoff;
 const offset=mobile?[0,-innerHeight*.17*entryFrame]:[innerWidth*sidePosition*entryFrame,0];
 const framing=ease(clamp((v[3]-5)/40));
 const padding={top:Math.max(offset[1],0)*2*framing,bottom:Math.max(-offset[1],0)*2*framing,left:Math.max(offset[0],0)*2*framing,right:Math.max(-offset[0],0)*2*framing};
 const ridgeBlend=smooth(1,2,u)*(1-smooth(3,4,u));
 const mobileZoom=(n===0?lerp(.5+Math.max(0,Math.log2(640/innerWidth)),.5,t):lerp(.5,.35,framing))+ridgeBlend*Math.max(0,Math.log2(430/innerWidth));
 map.jumpTo({center:[v[0],v[1]],zoom:v[2]-(mobile?mobileZoom:0),pitch:v[3],bearing:v[4],padding});
 if(framing<1&&(offset[0]||offset[1])){const center=map.unproject([innerWidth/2-offset[0]*(1-framing),innerHeight/2-offset[1]*(1-framing)]);map.jumpTo({center});}
 paintRidge(reduce.matches?i:u);
 document.querySelector('.north-arrow').style.transform=`rotate(${-v[4]}deg)`;
 sunController.update(reduce.matches?i:u,v[4]);
 habitatController.update(reduce.matches?i:u);
 finalController.update(reduce.matches?i:u);
 detailController.update(reduce.matches?i:u);
 paintOpening(entry);
 window.__landscapeQA.camera={center:map.getCenter().toArray(),zoom:map.getZoom(),pitch:map.getPitch(),bearing:map.getBearing()};
 stage.dataset.camera=JSON.stringify(window.__landscapeQA.camera);
 stage.dataset.storyProgress=u.toFixed(4);stage.dataset.motionSettled=String(visualScroll===target);stage.dataset.scrollInput=String(target);
 if(visualScroll!==target)request();
}
function request(){if(!scheduled){scheduled=true;requestAnimationFrame(render);}}
try{
 [manifest,solar,ridge,reading,sunStory,habitat,synthesis]=await Promise.all([json('manifest.json'),json('solar_metadata.json'),json('narrative-ridge/metadata.json'),json('narrative-ridge/reading-metadata.json'),json('solar-story/metadata.json'),json('habitat-story/metadata.json'),json('final-story/metadata.json')]);
 drawSection();
 const info=solar.comparison_sites;
 map=new LandscapeMap({container:'landscape-map',style:{version:8,transition:{duration:0,delay:0},sources:{},layers:[{id:'paper',type:'background',paint:{'background-color':'#fafcfc'}}]},center:poses[0].slice(0,2),zoom:poses[0][2],interactive:false,attributionControl:false,maxPitch:75,fadeDuration:0,canvasContextAttributes:{antialias:true}});
 map.on('error',e=>{failures.push(String(e.error?.message||e.error));console.error(e.error);status.textContent='Some map data could not load. Reload this preview to retry.';});
 map.on('load',()=>{
  try{
   map.addSource('dem',{type:'raster-dem',tiles:manifest.terrain.tiles.map(tileUrl),tileSize:256,encoding:'mapbox',minzoom:10,maxzoom:13,bounds:manifest.terrain.bounds});
   map.addSource('relief-dem',{type:'raster-dem',tiles:manifest.terrain.tiles.map(tileUrl),tileSize:256,encoding:'mapbox',minzoom:10,maxzoom:13,bounds:manifest.terrain.bounds});
   imageLayer('relief',manifest.overlays.terrain_context,1);imageLayer('tint',manifest.overlays.elevation_tint,0);
   imageLayer('aspect',manifest.overlays.aspect);imageLayer('sun-hours',manifest.overlays.sun_hours);imageLayer('canopy',manifest.overlays.canopy);
   const initial=manifest.sun_snapshots[2];imageLayer('sun-state',{path:getSnapshotPath(initial),coordinates:initial.coordinates||manifest.overlays.sun_hours.coordinates});
   // Fine surface relief aids reading the mesh; the colored sun-state raster,
   // not this local hillshade, carries the computed terrain-obstruction result.
   map.addLayer({id:'sculpted-relief',type:'hillshade',source:'relief-dem',layout:{visibility:'none'},paint:{'hillshade-method':'igor','hillshade-exaggeration':.8,'hillshade-illumination-anchor':'map','hillshade-illumination-direction':305,'hillshade-illumination-altitude':35,'hillshade-shadow-color':'rgba(77,105,110,0.56)','hillshade-highlight-color':'rgba(255,255,255,0.18)','hillshade-accent-color':'rgba(80,109,112,0.28)'}});
   // Geographic context for the opening, using the same DEM as the GIS scenes.
   map.addLayer({id:'opening-relief',type:'hillshade',source:'relief-dem',paint:{'hillshade-method':'igor','hillshade-exaggeration':.72,'hillshade-illumination-anchor':'map','hillshade-illumination-direction':315,'hillshade-illumination-altitude':40,'hillshade-shadow-color':'#7b9b93','hillshade-highlight-color':'#ffffff','hillshade-accent-color':'#aec5b7'}});
   for(const [key,spec]of Object.entries(manifest.vectors))map.addSource(key,{type:'geojson',data:url(spec.path)});
   map.addSource('ridge-detail-contours',{type:'geojson',data:url('narrative-ridge/detail-contours.geojson')});
   map.addLayer({id:'ridge-detail-contours',type:'line',source:'ridge-detail-contours',paint:{'line-color':'#8ca8a0','line-width':.65,'line-opacity':0}});
   map.addSource('ridge-reading',{type:'geojson',data:url('narrative-ridge/reading.geojson')});
   imageLayer('ridge-wash',reading.aspect_wash,0);map.moveLayer('ridge-wash','sculpted-relief');map.setPaintProperty('ridge-wash','raster-resampling','linear');
   map.addLayer({id:'ridge-halo',type:'line',source:'ridge-reading',filter:['==',['get','role'],'crest'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffffff','line-width':4,'line-opacity':0}});
   map.addLayer({id:'ridge-line',type:'line',source:'ridge-reading',filter:['==',['get','role'],'crest'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#6c8d85','line-width':1.5,'line-opacity':0}});
   map.addLayer({id:'ridge-section',type:'line',source:'ridge-reading',filter:['==',['get','role'],'section'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#527776','line-width':1.3,'line-dasharray':[3,3],'line-opacity':0}});
   map.addLayer({id:'ridge-section-points',type:'circle',source:'ridge-reading',filter:['==',['get','role'],'section-point'],paint:{'circle-color':'#648680','circle-radius':3,'circle-stroke-color':'white','circle-stroke-width':1.5,'circle-opacity':0,'circle-stroke-opacity':0}});
   map.addLayer({id:'slope-arrows',type:'line',source:'ridge-reading',filter:['==',['get','role'],'arrow'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#526e73','line-width':1.4,'line-opacity':0}});
   map.addLayer({id:'soil-fill',type:'fill',source:'soils',paint:{'fill-color':soilColors,'fill-opacity':0}});
   map.addLayer({id:'soil-lines',type:'line',source:'soils',paint:{'line-color':'#fff','line-width':.8,'line-opacity':0}});
   map.addLayer({id:'water-fill',type:'fill',source:'water',paint:{'fill-color':'#d7e9ee','fill-opacity':.88}});
   map.addLayer({id:'roads-line',type:'line',source:'roads',paint:{'line-color':'#c6d2d3','line-width':.5,'line-opacity':.42}});
   map.addLayer({id:'contours',type:'line',source:'contours',paint:{'line-color':'#849f9d','line-width':.6,'line-opacity':.16}});
   map.addSource('scope-context',{type:'geojson',data:new URL('./scope-context.geojson',import.meta.url).href});
   map.addLayer({id:'scope-mask',type:'fill',source:'scope-context',filter:['==',['get','role'],'outside-analysis'],paint:{'fill-color':'#fafcfc','fill-opacity':0}});
   map.addLayer({id:'search-mask',type:'fill',source:'scope-context',filter:['==',['get','role'],'outside-search'],paint:{'fill-color':'#fafcfc','fill-opacity':0}});
   map.addLayer({id:'scope-tint',type:'fill',source:'aoi',paint:{'fill-color':'#729c91','fill-opacity':0}});
   map.addLayer({id:'boundary-line',type:'line',source:'boundary',paint:{'line-color':'#97b0b3','line-width':1,'line-opacity':.65}});
   map.addLayer({id:'aoi-line',type:'line',source:'aoi',paint:{'line-color':'#647f85','line-width':1.2,'line-dasharray':[3,3],'line-opacity':.7}});
   map.addLayer({id:'observations',type:'circle',source:'observations',paint:{'circle-radius':['interpolate',['linear'],['zoom'],10,3,14,5],'circle-color':['match',['get','scientific'],'Pinus rigida','#b59c54','Osmundastrum cinnamomeum','#67988a','#c88d9f'],'circle-stroke-width':1.2,'circle-stroke-color':'#fff','circle-opacity':1}});
   map.addLayer({id:'observations-ne',type:'circle',source:'observations_ne',paint:{'circle-radius':['interpolate',['linear'],['zoom'],10,3,14,5],'circle-color':['match',['get','scientific'],'Pinus rigida','#b59c54','Osmundastrum cinnamomeum','#67988a','#c88d9f'],'circle-stroke-width':1.2,'circle-stroke-color':'#fff','circle-opacity':0,'circle-stroke-opacity':0}});
   map.setTerrain({source:'dem',exaggeration:1});
   const makeRidgeLabel=(point,html,className,kind,side)=>{const el=document.createElement('div');el.className=`ridge-map-label ${className}`;el.innerHTML=`<span class="ridge-label-content">${html}</span>`;el.style.setProperty('--reveal','0');el.style.visibility='hidden';return{marker:registerMapLabel(new Marker({element:el,anchor:'bottom'}).setLngLat(point).addTo(map)),kind,side};};
   ridgeMarkers=Object.entries(reading.profile.points).map(([key,p])=>makeRidgeLabel(p.coordinate,`${key==='crest'?'<span class="label-whisper">Ridge crest</span>':''}<span>${Math.round(p.elevation_m)} m</span>`,`section-label ${key}`,key==='crest'?'crest':'section',key));
   ridgeMarkers.push(...ridge.patches.map(p=>makeRidgeLabel(p.label_coordinate,`<span class="direction-dot ${p.id}"></span>${p.name}`,`aspect-label ${p.id}`,'aspect',p.id)));
   sunController=createSolarStory({map,Marker,data:sunStory,url,imageLayer,opacity,paint,request,stage});
   habitatController=createHabitatStory({map,Marker,data:habitat,display:synthesis.color_display,url,imageLayer,opacity,paint,stage});
   finalController=createFinalStory({map,Marker,data:synthesis,opacity,paint,stage});
   detailController=createMapDetail({map,data:synthesis.map_detail,url,opacity,paint,stage});
   const places=[
    {label:'Analysis window',detail:'22.35 km² · Northeast',point:[-74.205,41.755],className:'map-scope-label',anchor:'bottom-right',offset:[-6,-9],scenes:[0,1]},
    {label:'Record search area',detail:'Community-defined boundary',point:[-74.319862,41.76104],className:'map-search-label',anchor:'bottom',offset:[0,-6],scenes:[0]},
    {label:'Lake Minnewaska',point:[-74.235419,41.725235],className:'map-lake-label',anchor:'top-right',offset:[-9,15],scenes:[0,1]},
    {label:'Lake Awosting',point:[-74.290240,41.706210],className:'map-lake-label',anchor:'top',offset:[0,7],scenes:[0]}
   ];
   contextMarkers=places.map(p=>{const el=document.createElement('div');el.className=`map-place-label ${p.className}`;el.textContent=p.label;if(p.detail){const detail=document.createElement('span');detail.className='label-detail';detail.textContent=p.detail;el.append(detail);}el.style.display='none';return{marker:registerMapLabel(new Marker({element:el,anchor:p.anchor,offset:p.offset}).setLngLat(p.point).addTo(map),p.anchor),scenes:p.scenes};});
   markers=info.map((s,j)=>{const el=document.createElement('div');el.className='site-marker';el.textContent=s.id;el.style.display='none';return new Marker({element:el}).setLngLat(j===2?[s.observation_longitude,s.observation_latitude]:[s.longitude,s.latitude]).addTo(map);});
   readingLayout=createReadingLayout({stage,steps,records:plantRecords});
   map.on('render',()=>readingLayout.update());
   ready=true;status.textContent='';window.__landscapeQA.ready=true;window.__landscapeQA.terrain=map.getTerrain();window.__landscapeQA.map=map;geometry();
   map.on('idle',()=>{window.__landscapeQA.initialTilesLoaded=map.areTilesLoaded();stage.dataset.tilesLoaded=String(map.areTilesLoaded());stage.dataset.terrainElevation=String(map.queryTerrainElevation([-74.23786636,41.72941679]));stage.dataset.mapErrors=String(failures.length);stage.dataset.rasterOpacities=JSON.stringify(Object.fromEntries(['relief','tint','sun-state','sun-hours','canopy'].map(k=>[k,map.getPaintProperty(k,'raster-opacity')])));});
  }catch(error){fail(error);}
 });
}catch(error){fail(error);}
addEventListener('scroll',request,{passive:true});addEventListener('resize',()=>{map?.resize();geometry();});reduce.addEventListener('change',request);document.fonts.ready.then(geometry);
