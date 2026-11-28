import {registerMapLabel} from './reading-layout.js?v=separate-map-labels-1';
import {smooth} from './story-motion.mjs';
import {coverBandKey} from './map-detail.js';

// Interpretations are conditional comparisons of the same source cells.
// Status colors belong to evidence labels, never to a suitability surface.
const species=[
 {id:'pine',name:'Pitch pine',target:'pine-evidence',rows:[
  ['Tree cover','mixed','A: support · B: possible limit','Open A offers the stronger light clue for a sun-preferring pine; dense crowns at B may limit seedling light.'],
  ['Soil','support','Conditional support for both','Rocky, freely drained components fit pine tolerances where they occur.']
 ],labels:[['support','Open-light support','0% cover · 14.5 h terrain sun'],['limit','Possible light limit','80% cover · 14.5 h terrain sun']]},
 {id:'fern',name:'Cinnamon fern',target:'fern-comparison-evidence',rows:[
  ['Tree cover','support','B gains a shade clue','B’s cover adds shelter evidence. Open A offers little shade evidence.'],
  ['Soil','limit','A possible moisture limit','Arnot’s somewhat excessive drainage may conflict with moist-soil needs, where that component occurs.']
 ],labels:[['limit','Little shade evidence','0% cover · moisture unknown'],['support','Shelter evidence','80% cover · moisture unknown']]},
 {id:'laurel',name:'Mountain laurel',target:'laurel-evidence',rows:[
  ['Light','mixed','No clear A/B preference','Broad light tolerance makes the cover contrast less decisive. Actual partial shade is unmeasured.'],
  ['Soil','support','A shared acid-soil clue','Arnot’s acidity supports laurel’s needs only where that component occurs.']
 ],labels:[['unknown','Local soil unresolved','Shared acidic-soil clue'],['unknown','Local soil unresolved','Shared acidic-soil clue']]}
];
const round=x=>Math.round(x*1000)/1000;
const evidenceColors={support:'#287253',limit:'#ab5d2b',unknown:'#536ba0'};
const coverKey=coverBandKey;
const soilKey='<span class="legend-title"><i class="soil-color-swatch"></i>Shared soil map unit</span><span class="soil-color-description">Lavender = mixed soils within one boundary</span>';
const statusKey='<div class="final-legend-status"><span class="evidence-tag support">Support</span><span class="evidence-tag limit">Possible limit</span><span class="evidence-tag unknown">Unknown</span></div>';
export function finalWeights(u){return {active:smooth(11.5,11.9,u),pair:smooth(11.6,11.92,u)*(1-smooth(14.2,14.65,u)),answer:smooth(14.35,14.92,u)};}
export function createFinalStory({map,Marker,data,opacity,paint,stage}){
 for(const sp of species)document.getElementById(sp.target).innerHTML=sp.rows.map(([source,status,label,text])=>`<div class="evidence-row"><div class="evidence-source">${source}</div><div><span class="evidence-tag ${status}">${label}</span><p>${text}</p></div></div>`).join('');
 const unitFilter=['all',['==',['get','role'],'soil-unit'],['==',['get','mukey'],'295533']];
 map.addLayer({id:'final-unit-fill',type:'fill',source:'habitat-evidence',filter:unitFilter,paint:{'fill-color':'#b6a5d1','fill-opacity':0}},'water-fill');
 map.addLayer({id:'final-unit-line',type:'line',source:'habitat-evidence',filter:unitFilter,paint:{'line-color':'#8871aa','line-width':1.5,'line-opacity':0}});
 for(const id of ['A','B']){
  const filter=['all',['==',['get','id'],id],['==',['get','role'],'cell']];
  map.addLayer({id:`final-cell-fill-${id}`,type:'fill',source:'habitat-evidence',filter,paint:{'fill-color':'#287253','fill-opacity':0}});
  map.addLayer({id:`final-cell-${id}`,type:'line',source:'habitat-evidence',filter,paint:{'line-color':'#64816e','line-width':1.3,'line-opacity':0,'line-dasharray':[3,2]}});
 }
 map.addLayer({id:'final-sites',type:'circle',source:'habitat-evidence',filter:['all',['==',['get','role'],'sample'],['in',['get','id'],['literal',['A','B']]]],paint:{'circle-radius':3.5,'circle-color':'#688575','circle-stroke-color':'white','circle-stroke-width':1.5,'circle-opacity':0,'circle-stroke-opacity':0}});
 map.addLayer({id:'final-observation',type:'circle',source:'habitat-evidence',filter:['==',['get','role'],'observation'],paint:{'circle-radius':3.5,'circle-color':'#688575','circle-stroke-color':'white','circle-stroke-width':1.5,'circle-opacity':0,'circle-stroke-opacity':0}});
 const markers=[];
 function marker(point,html,kind){const el=document.createElement('div');el.className=`final-map-label ${kind}`;el.innerHTML=`<div>${html}</div>`;el.style.visibility='hidden';const m=registerMapLabel(new Marker({element:el,anchor:'bottom'}).setLngLat(point).addTo(map));const entry={el,m,kind};markers.push(entry);return entry;}
 const pair=data.sites.map(s=>marker(s.coordinate,`<span class="final-site-id">${s.id}</span><strong class="final-site-reading"></strong><small class="final-site-data"></small>`,'final-site'));
 marker([-74.23677,41.73049],'<strong>A + B · the reading changes</strong><small>Equal sun, different cover; shared soil clue</small>','final-context');
 marker([-74.2213583333,41.7386866667],'<strong>Fern observation C</strong><small>Local moisture remains unmeasured</small>','final-context');
 marker([-74.2407,41.7131],'<strong>The ridge · sun and tree cover</strong><small>Long terrain exposure, dense crowns</small>','final-context');
 const notes=['compare','compare-fern','compare-laurel','answer'].map(id=>document.querySelector(`#map-${id} .story-note`));
 let lastPhase=-1;
 const legend=document.querySelector('.map-legend'),name=document.querySelector('.scene-name'),detail=document.querySelector('.scene-detail');
 function show(el,a){el.style.setProperty('--reveal',String(round(a)));el.style.visibility=a>.01?'visible':'hidden';}
 function layout(){pair.forEach(({m,el},i)=>{const mobile=innerWidth<701;el.dataset.side=mobile?'above':i?'right':'left';m.setOffset(mobile?[i?16:20,-22]:[i?el.offsetWidth/2+18:-el.offsetWidth/2-18,-14]);});markers.slice(2).forEach(({m,el},i)=>{el.dataset.context=String(i);m.setOffset([innerWidth<701&&i===1?-el.offsetWidth/2+18:0,-18]);});}
 function update(u){
  const w=finalWeights(u),phase=Math.max(0,Math.min(3,Math.floor(u-11.5)));
  if(u>=11.5){
   const soilFocus=smooth(13.35,13.85,u)*(1-smooth(14.2,14.8,u));
   opacity('habitat-canopy',round(w.active*(.8-.65*soilFocus-.42*w.answer)));opacity('relief',.48);opacity('soil-fill',0);opacity('soil-lines',0);
   opacity('aoi-line',round(.8*w.answer));opacity('boundary-line',0);opacity('contours',round(.13*(1-w.answer)));
   name.textContent=phase<3?["Return to A + B · pitch pine","Same A + B · cinnamon fern","Same A + B · mountain laurel"][phase]:'Minnewaska · three findings from selected cases';
   detail.textContent=phase<3?['Open-light support and a possible light limit','A shade clue cannot establish root moisture','Shared soil acidity; local soil unresolved'][phase]:'15 May 2025 terrain sun · 30 m source cells';
   if(phase!==lastPhase){
    legend.innerHTML=phase<3?(phase===2?soilKey:coverKey)+statusKey+'<small class="legend-caution">Symbols and colored cells = evidence, not suitability.</small>':coverKey+'<small class="legend-caution">Local soil and root moisture remain unresolved.</small>';
    if(phase<3)pair.forEach(({el},i)=>{const [state,title,sub]=species[phase].labels[i];el.dataset.state=state;el.querySelector('.final-site-reading').textContent=title;el.querySelector('.final-site-data').textContent=sub;paint(`final-cell-fill-${i?'B':'A'}`,'fill-color',evidenceColors[state]);paint(`final-cell-${i?'B':'A'}`,'line-color',evidenceColors[state]);});
    layout();lastPhase=phase;
   }
  }else lastPhase=-1;
  const soilReveal=smooth(13.35,13.85,u)*(1-smooth(14.2,14.8,u));
  opacity('final-unit-fill',round(soilReveal*.64+w.answer*.36));opacity('final-unit-line',round(w.pair*(.3+.65*soilReveal)+w.answer*.5));
  for(const id of ['A','B'])opacity(`final-cell-fill-${id}`,round(w.pair*.9));
  for(const id of ['A','B'])opacity(`final-cell-${id}`,round(w.pair*.85));opacity('final-sites',Math.max(w.pair,w.answer));paint('final-sites','circle-stroke-opacity',Math.max(w.pair,w.answer));
  opacity('final-observation',w.answer);paint('final-observation','circle-stroke-opacity',w.answer);
  markers.forEach(({el,kind})=>show(el,kind==='final-site'?w.pair:w.answer));
  const noteWeights=notes.map((el,i)=>{const n=i+12,a=smooth(n-.55,n-.3,u)*(i===3?1:1-smooth(n+.18,n+.45,u));el.style.opacity=String(round(a));el.style.visibility=a>.01?'visible':'hidden';return round(a);});
  stage.dataset.colorEncoding=JSON.stringify({surface:phase===2?'shared mixed soil unit':'crown cover 0–100%',cells:phase<3?species[phase].labels.map(l=>l[0]):[],soilFill:round(soilReveal*.64+w.answer*.36)});
  stage.dataset.finalPhase=u<11.5?'none':phase<3?species[phase].id:'answer';stage.dataset.finalNotes=JSON.stringify(noteWeights);stage.dataset.finalWeights=JSON.stringify(Object.fromEntries(Object.entries(w).map(([k,v])=>[k,round(v)])));
 }
 return {update,layout};
}
