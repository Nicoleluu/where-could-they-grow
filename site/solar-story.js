import {registerMapLabel} from './reading-layout.js?v=separate-map-labels-1';
import {smooth,clamp} from './story-motion.mjs';

// Hold each modeled moment while its explanation is readable. Advance through
// real 30-minute snapshots in the gaps; never blend categorical classifications.
export function solarHour(u){
 if(u<=4.35)return 6;
 if(u<4.72)return 6+7*smooth(4.35,4.72,u);
 if(u<=5.35)return 13;
 if(u<5.72)return 13+6.5*smooth(5.35,5.72,u);
 return 19.5;
}
export function noteWeights(u){return [smooth(3.45,3.75,u)*(1-smooth(4.16,4.34,u)),smooth(4.73,4.88,u)*(1-smooth(5.16,5.34,u)),smooth(5.73,5.88,u)*(1-smooth(6.25,6.55,u))];}

export function createSolarStory({map,Marker,data,url,imageLayer,opacity,paint,request,stage}){
 const names=['morning','noon','evening'],notes=names.map(n=>document.querySelector(`#map-${n} .story-note`));
 const hud=document.querySelector('.solar-position'),clock=hud.querySelector('.solar-clock'),direction=hud.querySelector('.solar-direction');
 const compass=hud.querySelector('.solar-compass-bearing'),sun=hud.querySelector('.solar-compass-sun');
 let current=-1,currentU=0;
 for(const frame of data.snapshots){const id=`sun-focus-${frame.index}`;imageLayer(id,frame.overlay,0);map.moveLayer(id,'sculpted-relief');map.setPaintProperty(id,'raster-resampling','linear');}
 imageLayer('solar-daily',data.daily_overlay,0);map.moveLayer('solar-daily','sculpted-relief');map.setPaintProperty('solar-daily','raster-resampling','linear');
 map.on('sourcedata',e=>{if(e.sourceId?.startsWith('sun-focus-'))request();});
 map.addSource('solar-sightline',{type:'geojson',data:url('solar-story/evening-ray.geojson')});
 map.addLayer({id:'solar-sightline',type:'line',source:'solar-sightline',filter:['==',['get','role'],'sightline'],paint:{'line-color':'#55798b','line-width':1.5,'line-dasharray':[3,3],'line-opacity':0}});
 map.addLayer({id:'solar-ray-points',type:'circle',source:'solar-sightline',filter:['!=',['get','role'],'sightline'],paint:{'circle-radius':3.5,'circle-color':'#55798b','circle-stroke-width':1.5,'circle-stroke-color':'#ffffff','circle-opacity':0,'circle-stroke-opacity':0}});
 map.addSource('solar-patch-points',{type:'geojson',data:{type:'FeatureCollection',features:data.patches.map(p=>({type:'Feature',properties:{id:p.id},geometry:{type:'Point',coordinates:p.label_coordinate}}))}});
 map.addLayer({id:'solar-patch-points',type:'circle',source:'solar-patch-points',paint:{'circle-radius':3,'circle-color':'#ffffff','circle-stroke-width':1.2,'circle-stroke-color':'#6d8e91','circle-opacity':0,'circle-stroke-opacity':0}});
 const patchLabels=data.patches.map(p=>{const el=document.createElement('div');el.className='solar-patch-label';el.innerHTML=`<span class="solar-patch-name">${p.name} slope</span><strong class="solar-patch-value"></strong><span class="solar-patch-detail"></span>`;el.style.visibility='hidden';return{patch:p,el,marker:registerMapLabel(new Marker({element:el,anchor:'bottom'}).setLngLat(p.label_coordinate).addTo(map))};});
 const blocker=document.createElement('div');blocker.className='solar-blocker-label';blocker.innerHTML='<span class="blocker-title">Blocking hillside</span><span class="blocker-detail">Skyline from the marked NW cell</span>';blocker.style.visibility='hidden';
 const blockerMarker=registerMapLabel(new Marker({element:blocker,anchor:'bottom',offset:[0,-18]}).setLngLat(data.evening_ray.blocker).addTo(map));
 function layout(){patchLabels.forEach(({marker,el,patch})=>{const side=patch.id==='nw'?-1:1,below=innerWidth>=701&&patch.id==='se'&&currentU>5.45&&currentU<6.8;el.dataset.placement=innerWidth<701?'above':below?'below':patch.id;marker.setOffset(innerWidth<701?[patch.id==='nw'?-17:-4,-28]:below?[0,78]:[side*(el.offsetWidth/2+10),-12]);});blockerMarker.setOffset(innerWidth<701?[40,-20]:[0,-18]);}
 function show(el,a){const value=String(Math.round(a*1000)/1000);if(el===hud)el.style.opacity=value;else el.style.setProperty('--reveal',value);el.style.visibility=a>.01?'visible':'hidden';}
 function cardinal(deg){return ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][Math.round(deg/22.5)%16];}
 function describe(stats){const pct=Math.round(stats.direct_fraction*100);if(pct===100)return ['100% direct sun','Whole selected patch','direct'];if(pct===0)return ['0% direct sun',stats.dominant_state===2?'Terrain blocks sun':stats.counts['2']?'Mostly faces away':'Faces away',stats.dominant_state===2?'blocked':'away'];return [`${pct}% direct sun`,'Share of the selected patch','mixed'];}

 drawHorizon(data.evening_ray);drawDay(data);
 function update(u,bearing){
  currentU=u;
  const active=smooth(3.45,3.9,u)*(1-smooth(6.45,7.05,u)),daily=smooth(6.6,7.05,u)*(1-smooth(7.35,7.85,u));
  const idx=clamp(Math.round((solarHour(u)-5)*2),2,29),id=`sun-focus-${idx}`;
  if(active>0&&map.isSourceLoaded(id)&&idx!==current){if(current>=0)opacity(`sun-focus-${current}`,0);current=idx;}
  if(current>=0)opacity(`sun-focus-${current}`,Math.round(active*.9*1000)/1000);
  const frame=data.snapshots[current>=0?current:idx];
  const sky=frame.sun_elevation_deg,az=frame.sun_azimuth_deg;
  show(hud,active*(1-smooth(6.45,6.8,u)));clock.textContent=frame.label.replace(' EDT','');direction.textContent=`Sun from ${cardinal(az)} · ${sky.toFixed(1)}° high`;
  compass.setAttribute('transform',`rotate(${-bearing} 36 36)`);sun.setAttribute('transform',`rotate(${az} 36 36)`);
  noteWeights(u).forEach((a,i)=>{notes[i].style.opacity=String(a);notes[i].style.visibility=a>.01?'visible':'hidden';});
  patchLabels.forEach(({patch,el})=>{
   let [value,detail,state]=daily>active?[`${data.daily[patch.id].median.toFixed(1)} h`,'Median for this patch','duration']:describe(frame.patches[patch.id]);
   el.querySelector('.solar-patch-name').textContent=innerWidth<701?(patch.id==='nw'?'NW patch':'SE patch'):`${patch.name} patch`;
   if(innerWidth<701&&daily<=active){value=`${Math.round(frame.patches[patch.id].direct_fraction*100)}% direct sun`;detail=state==='away'?'Mostly faces away':state==='blocked'?'Terrain blocks sun':state==='direct'?'Whole patch':'Selected patch';}
   el.querySelector('.solar-patch-value').textContent=value;el.querySelector('.solar-patch-detail').textContent=detail;el.dataset.state=state;show(el,Math.max(active,daily)*(1-smooth(7.18,7.48,u)));
  });layout();opacity('solar-patch-points',Math.max(active,daily));paint('solar-patch-points','circle-stroke-opacity',Math.max(active,daily));
  const ray=smooth(5.74,5.95,u)*(1-smooth(6.35,6.75,u));
  opacity('solar-sightline',Math.round(ray*.8*1000)/1000);opacity('solar-ray-points',ray);paint('solar-ray-points','circle-stroke-opacity',ray);show(blocker,ray);
  if(u>=3.4&&u<=7.1){
   const light=smooth(3.4,3.95,u),end=smooth(6.45,7.1,u);
   opacity('relief',1-.35*light);opacity('tint',0);opacity('sun-hours',0);
   paint('sculpted-relief','hillshade-illumination-direction',315);paint('sculpted-relief','hillshade-illumination-altitude',40);paint('sculpted-relief','hillshade-exaggeration',.74-.2*light);
   opacity('aoi-line',.08*end);opacity('boundary-line',0);
  }
  opacity('solar-daily',smooth(6.45,7.05,u)*(1-smooth(7.2,7.7,u))*.9);if(u>=6.45&&u<8)opacity('sun-hours',0);
  if(u>=3.5&&u<=6.5){document.querySelector('.scene-name').textContent='15 May 2025 · same two slopes';document.querySelector('.scene-detail').textContent='Terrain-only sunlight · no canopy or weather';}
  stage.dataset.solarSnapshot=frame.label;stage.dataset.solarIndex=String(frame.index);stage.dataset.solarLayer=current<0?'none':`sun-focus-${current}`;
  stage.dataset.solarOpacity=active.toFixed(3);stage.dataset.solarPatchStats=JSON.stringify(frame.patches);stage.dataset.solarNotes=JSON.stringify(noteWeights(u).map(n=>+n.toFixed(3)));
 }
 return{update,layout};
}

function drawHorizon(ray){
 const scale=.66,x=d=>23+d*scale,y=z=>113-(z-ray.observer_elevation_m)*scale;
 const path=ray.distance_series_m.map((d,i)=>`${i?'L':'M'}${x(d).toFixed(1)},${y(ray.terrain_elevation_series_m[i]).toFixed(1)}`).join(' ');
 const last=ray.distance_series_m.at(-1),sunY=y(ray.observer_elevation_m+last*Math.tan(ray.sun_elevation_deg*Math.PI/180));
 document.querySelector('#evening-horizon').innerHTML=`<svg viewBox="0 0 325 152" role="img" aria-label="From the northwest sample cell, the terrain skyline is 12.5 degrees high. The sun at 6.1 degrees lies below it."><path d="${path} L${x(last)},129 L23,129 Z" fill="#c7d7dc" fill-opacity=".65"/><path d="${path}" fill="none" stroke="#648a9a" stroke-width="1.5"/><path d="M23,113 L${x(last)},${sunY}" stroke="#b9984e" stroke-width="1.4" stroke-dasharray="4 3" fill="none"/><circle cx="23" cy="113" r="3" fill="#486c78"/><circle cx="${x(last)}" cy="${sunY}" r="4" fill="#d9bd79"/><text x="${x(ray.distance_m)}" y="${y(ray.blocker_elevation_m)-9}" text-anchor="middle">Terrain 12.5°</text><text x="${x(last)}" y="${sunY+19}" text-anchor="end">Sun 6.1°</text><text x="23" y="146">NW cell</text><text x="${x(ray.distance_m)}" y="146" text-anchor="middle">360 m</text></svg><figcaption>View toward WNW from the marked cell · true vertical scale</figcaption>`;
}

function drawDay(data){
 const colors={1:'#dfc17b',2:'#668c9d',3:'#b8b0c6',4:'#e1e5e7'},rows=[];
 for(const key of ['nw','se']){
  let blocks='';data.snapshots.forEach((frame,i)=>{let top=0;for(const state of [1,2,3,4]){const height=frame.patches[key].counts[String(state)]/frame.patches[key].cells*26;blocks+=`<rect x="${i*8.5}" y="${top}" width="8.6" height="${height}" fill="${colors[state]}"/>`;top+=height;}});
  const name=key==='nw'?'Northwest':'Southeast',d=data.daily[key];
  rows.push(`<div class="sun-day-row"><div><span>${name}</span><strong>${d.median.toFixed(1)} h</strong><small>patch median</small></div><svg viewBox="0 0 281 26" preserveAspectRatio="none" role="img" aria-label="${name} patch sunlight states through the day">${blocks}</svg></div>`);
 }
 document.querySelector('#sun-day-comparison').innerHTML=rows.join('')+'<div class="sun-day-axis"><span>05:00</span><span>13:00</span><span>21:00</span></div><div class="sun-day-key"><span><i style="background:#dfc17b"></i>Direct sun</span><span><i style="background:#668c9d"></i>Blocked</span><span><i style="background:#b8b0c6"></i>Faces away</span><span><i style="background:#e1e5e7"></i>Sun below horizon</span></div><p class="sun-day-caption">30-minute snapshots above · daily hours summed every 10 minutes</p>';
}
