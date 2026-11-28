import {registerMapLabel} from './reading-layout.js?v=separate-map-labels-1';
import {smooth} from './story-motion.mjs';
import {coverBandKey} from './map-detail.js';

// Each reading rests on a source: crown cover, two matched sun cells, a mixed
// soil unit, then a real observation. Never infer understory hours from cover.
export function habitatWeights(u){return {
 canopy:smooth(7.2,7.7,u)*(1-smooth(9.25,9.85,u)),
 ridge:smooth(7.45,7.9,u)*(1-smooth(8.18,8.55,u)),
 pair:smooth(8.65,8.94,u)*(1-smooth(10.3,10.68,u)),
 soil:smooth(9.3,9.85,u)*(1-smooth(11.4,11.95,u)),
 ab:smooth(9.35,9.9,u)*(1-smooth(10.3,10.75,u)),
 fern:smooth(10.55,10.92,u)*(1-smooth(11.35,11.85,u))
};}
const round=n=>Math.round(n*1000)/1000;
const reveal=(el,a)=>{el.style.setProperty('--reveal',round(a));el.style.visibility=a>.01?'visible':'hidden';};
export function createHabitatStory({map,Marker,data,display,url,imageLayer,opacity,paint,stage}){
 map.addSource('habitat-evidence',{type:'geojson',data:url('habitat-story/evidence.geojson')});
 map.addSource('habitat-sample-polygons',{type:'geojson',data:url('final-story/canopy-patches.geojson')});
 map.addLayer({id:'habitat-sample-fill',type:'fill',source:'habitat-sample-polygons',paint:{'fill-color':['interpolate',['linear'],['get','canopy_median'],0,'#efd08b',50,'#b9d9c4',100,'#4b998a'],'fill-opacity':0}},'water-fill');
 map.addLayer({id:'habitat-sample-halo',type:'line',source:'habitat-sample-polygons',paint:{'line-color':'#fff','line-width':4,'line-opacity':0}});
 map.addLayer({id:'habitat-sample-outline',type:'line',source:'habitat-sample-polygons',paint:{'line-color':'#496e57','line-width':1.6,'line-dasharray':[4,2],'line-opacity':0}});
 map.addSource('habitat-patches',{type:'geojson',data:{type:'FeatureCollection',features:data.patches.map(p=>({type:'Feature',properties:{id:p.id},geometry:{type:'Point',coordinates:p.coordinate}}))}});
 map.addLayer({id:'habitat-soil-context',type:'fill',source:'soils',paint:{'fill-color':'#e4ece5','fill-opacity':0}},'water-fill');
 map.addLayer({id:'habitat-soil-boundaries',type:'line',source:'soils',paint:{'line-color':'#a2b4aa','line-width':.7,'line-opacity':0}},'water-fill');
 for(const [id,key]of [['ab','295533'],['fern','295456']]){
  const filter=['all',['==',['get','role'],'soil-unit'],['==',['get','mukey'],key]];
  map.addLayer({id:`habitat-${id}-fill`,type:'fill',source:'habitat-evidence',filter,paint:{'fill-color':'#b6a5d1','fill-opacity':0}},'water-fill');
  map.addLayer({id:`habitat-${id}-halo`,type:'line',source:'habitat-evidence',filter,paint:{'line-color':'#ffffff','line-width':4,'line-opacity':0}});
  map.addLayer({id:`habitat-${id}-line`,type:'line',source:'habitat-evidence',filter,paint:{'line-color':'#8871aa','line-width':1.5,'line-opacity':0}});
 }
 for(const id of ['A','B','C'])map.addLayer({id:`habitat-cell-${id}`,type:'line',source:'habitat-evidence',filter:['all',['==',['get','role'],'cell'],['==',['get','id'],id]],paint:{'line-color':'#446e68','line-width':1.3,'line-opacity':0,'line-dasharray':[3,2]}});
 map.addLayer({id:'habitat-pair-link',type:'line',source:'habitat-evidence',filter:['==',['get','role'],'pair-distance'],paint:{'line-color':'#789388','line-width':1,'line-opacity':0,'line-dasharray':[2,4]}});
 map.addLayer({id:'habitat-record-dot',type:'circle',source:'habitat-evidence',filter:['==',['get','role'],'observation'],paint:{'circle-radius':4,'circle-color':'#648974','circle-stroke-color':'#fff','circle-stroke-width':2,'circle-opacity':0,'circle-stroke-opacity':0}});
 map.addLayer({id:'habitat-patch-dots',type:'circle',source:'habitat-patches',paint:{'circle-radius':3,'circle-color':'#527c70','circle-stroke-width':1.5,'circle-stroke-color':'#fff','circle-opacity':0,'circle-stroke-opacity':0}});
 const labels=[];
 function label(coordinate,html,kind,id){const el=document.createElement('div');el.className=`habitat-map-label habitat-${kind}`;el.innerHTML=`<div class="habitat-label-content">${html}</div>`;reveal(el,0);const marker=registerMapLabel(new Marker({element:el,anchor:'bottom'}).setLngLat(coordinate).addTo(map));const entry={el,marker,kind,id};labels.push(entry);return entry;}
 data.patches.forEach(p=>label(p.coordinate,`<span>${p.name} sample</span><strong>${p.sun_median.toFixed(1)} h terrain sun</strong><small>${p.canopy_median}% tree cover · median</small>`,'ridge',p.id));
 data.sites.forEach(s=>label(s.coordinate,`<span class="habitat-site-name"><b>${s.id}</b> ${s.id==='C'?'Recorded cinnamon fern':s.id==='A'?'Open cell':'Tree-covered cell'}</span><strong>${s.canopy_percent}% crown cover</strong><small>${s.potential_direct_sun_hours.toFixed(1)} h terrain sun</small>`,'site',s.id));
 label([-74.2315,41.7340],'<span>RXC map unit</span><strong>Rock outcrop + Arnot</strong><small>Components are mixed within this boundary</small>','soil','ab');
 label([-74.2183,41.7353],'<span>BOD map unit</span><strong>Bath · 40% of the unit</strong><small>Well drained ≠ no damp microsites</small>','soil','fern');
 label([-74.23542,41.72523],'<span>Lake Minnewaska</span>','lake','lake');
 const notes=['canopy','canopy-compare','soil','fern-record'].map(id=>document.querySelector(`#map-${id} .story-note`));
 const legend=document.querySelector('.map-legend');
 let currentU=0,lastPhase='';
 const hoursNote=document.querySelector('#map-hours .story-note');
 function layout(){labels.forEach(({marker,el,kind,id})=>{
  const mobile=innerWidth<701;
  el.dataset.placement=mobile?'above':kind==='ridge'?(id==='nw'?'left':'right'):kind==='site'?(id==='A'?'left':'right'):'above';
  let offset=[0,-19];
  if(kind==='ridge')offset=mobile?[id==='nw'?-26:24,-22]:[id==='nw'?-el.offsetWidth/2-12:el.offsetWidth/2+12,-12];
  if(kind==='site')offset=mobile?[id==='A'?0:id==='B'?12:0,-22]:[id==='A'?-el.offsetWidth/2-17:el.offsetWidth/2+17,-10];
  if(kind==='soil')offset=mobile?[-20,0]:[0,0];
  if(kind==='lake')offset=[0,0];
  marker.setOffset(offset);
 });}
 drawEvidence(data);
 function update(u){
  currentU=u;const hoursAlpha=1-smooth(7.18,7.48,u);hoursNote.style.opacity=String(round(hoursAlpha));hoursNote.style.visibility=hoursAlpha>.01?'visible':'hidden';const w=habitatWeights(u),end=smooth(11.5,12,u);
  if(u>=7.25){
   const regional=smooth(8.35,8.94,u)*(1-smooth(9.25,9.85,u));
   opacity('canopy',0);opacity('habitat-canopy',round(regional*.8+w.soil*.10+end*.65));
   opacity('soil-fill',0);opacity('soil-lines',0);
   opacity('relief',round(.65-.37*regional-.3*w.soil));opacity('tint',0);
   opacity('boundary-line',0);opacity('aoi-line',0);opacity('contours',.06);
   if(u<=8.6){const crest=1-smooth(8.12,8.55,u);opacity('ridge-line',round(.7*crest));opacity('ridge-halo',round(.55*crest));opacity('ridge-detail-contours',round(.32*crest));}
   if(u<11.5){const mode=w.ridge>.02?'visible':'none';if(map.getLayoutProperty('sculpted-relief','visibility')!==mode)map.setLayoutProperty('sculpted-relief','visibility',mode);if(w.ridge>.02){paint('sculpted-relief','hillshade-exaggeration',.65);paint('sculpted-relief','hillshade-illumination-direction',315);paint('sculpted-relief','hillshade-illumination-altitude',40);}}
  }else opacity('habitat-canopy',0);
  opacity('habitat-sample-fill',round(w.ridge*.72));opacity('habitat-sample-halo',round(w.ridge*.85));opacity('habitat-sample-outline',round(w.ridge*.95));
  opacity('habitat-soil-context',round(w.soil*.34));opacity('habitat-soil-boundaries',round(w.soil*.55));
  for(const key of ['ab','fern']){opacity(`habitat-${key}-fill`,round(w[key]*.72));opacity(`habitat-${key}-halo`,round(w[key]*.9));opacity(`habitat-${key}-line`,round(w[key]*.9));}
  for(const id of ['A','B'])opacity(`habitat-cell-${id}`,round(w.pair*.85));opacity('habitat-cell-C',round(w.fern*.75));opacity('habitat-record-dot',w.fern);paint('habitat-record-dot','circle-stroke-opacity',w.fern);
  opacity('habitat-pair-link',round(w.pair*.5));opacity('habitat-patch-dots',w.ridge);paint('habitat-patch-dots','circle-stroke-opacity',w.ridge);
  labels.forEach(({el,kind,id})=>{const a=kind==='ridge'?w.ridge:kind==='site'?(id==='C'?w.fern:w.pair):kind==='soil'?w[id]:smooth(8.5,8.85,u)*(1-smooth(10.18,10.6,u));reveal(el,a);});
  const noteWeights=notes.map((el,i)=>{const n=i+8,a=smooth(n-.55,n-.3,u)*(1-smooth(n+.2,n+.48,u));el.style.opacity=String(round(a));el.style.visibility=a>.01?'visible':'hidden';return round(a);});
  if(u>=7.5&&u<11.5){
   const phase=u<8.5?'ridge':u<9.5?'pair':u<10.5?'soil':'fern';
   document.querySelector('.scene-name').textContent={ridge:'Same ridge · now read the tree cover',pair:'Move north of the lake · selected cells A + B',soil:'Stay with A + B · one mixed soil unit',fern:'Visit C · a recorded fern northeast of A/B'}[phase];
   document.querySelector('.scene-detail').textContent={ridge:'2025 crown cover · same 30 m slope samples',pair:'Equal terrain sun · contrasting crown cover',soil:'Component shares do not locate soil at each cell',fern:'A known occurrence · unmeasured root moisture'}[phase];
   if(phase!==lastPhase){
   if(phase==='ridge')legend.innerHTML='<span class="legend-title">The same two slope samples</span><span class="sample-outline-key"></span>Dashed outlines = analysis areas<br>Green fill = high tree cover in both samples.';
   else if(phase==='pair')legend.innerHTML=coverBandKey;
   else legend.innerHTML='<span class="legend-title"><i class="soil-color-swatch"></i>Lavender = selected soil map unit</span><span>Several components share this area.<br>Their individual locations are unknown.</span>';lastPhase=phase;}
  }
  if(u<7.5||u>=11.5)lastPhase='';
  stage.dataset.habitatWeights=JSON.stringify(Object.fromEntries(Object.entries(w).map(([k,v])=>[k,round(v)])));stage.dataset.habitatNotes=JSON.stringify(noteWeights);
 }
 return {update,layout};
}

function drawEvidence(data){
 const coverKey='<div class="habitat-inline-key">'+coverBandKey+'</div>';
 document.querySelector('#ridge-canopy-evidence').innerHTML='<figure class="patch-cover-chart"><figcaption>How much tree cover? <span>Median of the original 30 m cells</span></figcaption>'+data.patches.map(p=>`<div class="patch-cover-row"><div><span>${p.name}</span><strong>${p.canopy_median}%</strong></div><i><b style="width:${p.canopy_median}%"></b></i></div>`).join('')+'<div class="patch-cover-axis"><span>0% · no mapped crowns</span><span>100% · covered</span></div></figure>';
 document.querySelector('#pair-canopy-evidence').innerHTML=`<p class="matched-sun">Same potential terrain sun <strong>${data.sites[0].potential_direct_sun_hours.toFixed(1)} h each</strong></p>`+'<div class="canopy-pair">'+data.sites.slice(0,2).map(s=>`<div><span>${s.id} · crown cover</span><strong>${s.canopy_percent}%</strong><i><b style="width:${s.canopy_percent}%"></b></i></div>`).join('')+'</div>'+coverKey;
 const comps=data.soil_units['295533'].components,rock=comps.find(c=>c.name==='Rock outcrop'),arnot=comps.find(c=>c.name==='Arnot');
 const parts=[{name:'Rock outcrop',value:rock.percent,color:'#c2c8c4'},{name:'Arnot',value:arnot.percent,color:'#dacb9d'},{name:'Other soils',value:100-rock.percent-arnot.percent,color:'#a9c3b1'}];
 document.querySelector('#soil-mixture-evidence').innerHTML='<p class="soil-area-key"><i class="soil-color-swatch"></i>Lavender area · shared soil map unit</p><div class="soil-share-bar" role="img" aria-label="Map unit composition: 45 percent rock outcrop, 35 percent Arnot, 20 percent other soils">'+parts.map(p=>`<i style="width:${p.value}%;background:${p.color}"></i>`).join('')+'</div><div class="soil-share-labels">'+parts.map(p=>`<span><i style="background:${p.color}"></i>${p.name} <b>${p.value}%</b></span>`).join('')+'</div>';
 const c=data.sites[2],bath=data.soil_units[c.soil.mukey].components.find(component=>component.name==='Bath');
 document.querySelector('#fern-evidence-chain').innerHTML=`<dl class="fern-chain"><div><dt>Record C</dt><dd>Cinnamon fern</dd></div><div><dt>Soil map</dt><dd>${bath.name} · ${bath.percent}% of the unit <span>${bath.drainage} component</span></dd></div><div class="unresolved"><dt>Not measured</dt><dd>Moisture at the roots</dd></div></dl>`;
 document.querySelector('#fern-record-source').innerHTML=`Reported location accuracy: ${c.observation_accuracy_m} m. <a href="${c.observation_url}" target="_blank" rel="noreferrer">View the fern record</a>.`;
}
