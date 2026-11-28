import {coverBandKey} from './map-detail.js';

// Keys travel inside their own explanation, so they never form a second fixed
// text panel across the scrolling narrative. Existing inline keys are reused.
export function createReadingLayout({stage,steps,records}){
 const notes=steps.map(step=>step.querySelector('.story-note'));
 const soilKey='<span class="legend-title"><i class="soil-color-swatch"></i>Lavender · selected soil map unit</span><span>Components share this area; their local positions are unknown.</span>';
 const keys={
  hours:'<span class="legend-title">Daily potential terrain sun</span><div class="legend-ramp" style="background:linear-gradient(90deg,#9bbbc8,#c6d8ce 45%,#eadbaa)"></div><div class="legend-ends"><span>9.2 h</span><span>14.5 h</span></div>',
  canopy:'<span class="sample-outline-key"></span>Dashed outlines · the two slope samples<br>Green fill · high tree cover in both samples',
  fern_record:soilKey,
  compare:coverBandKey,
  compare_fern:coverBandKey,
  compare_laurel:soilKey,
  answer:coverBandKey+'<span class="answer-soil-key"><i class="soil-color-swatch"></i>Lavender · shared soil map unit</span>'
 };
 steps.forEach((step,i)=>{
  const existing=notes[i].querySelector('.record-map-key');
  if(existing)existing.innerHTML=records(i===1);
  if(!keys[step.dataset.scene])return;
  const key=document.createElement('div');
  key.className='scene-map-key';key.setAttribute('aria-label','Map color key');key.innerHTML=keys[step.dataset.scene];
  const end=notes[i].querySelector('.story-handoff,.source-requirement,.ridge-next,.answer-scope');
  notes[i].insertBefore(key,end);
 });
 const legend=stage.querySelector('.map-legend');
 legend.hidden=true;legend.setAttribute('aria-hidden','true');

 const overlaps=(a,b,gap=8)=>a.left<b.right+gap&&a.right>b.left-gap&&a.top<b.bottom+gap&&a.bottom>b.top-gap;
 const onScreen=r=>r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;
 const panels=[...notes,document.querySelector('.closing-text')];
 const chrome=[...stage.querySelectorAll('.solar-position,.map-caption,.north,.map-source,.map-status')];
 const labels=[...stage.querySelectorAll('.maplibregl-marker')].sort((a,b)=>priority(b)-priority(a));
 function priority(el){return el.matches('.final-site,.habitat-site')?4:el.matches('.solar-patch-label,.ridge-map-label,.habitat-ridge')?3:el.matches('.map-lake-label,.habitat-lake')?0:2;}
 function present(el){
  const style=getComputedStyle(el),reveal=parseFloat(style.getPropertyValue('--reveal'));
  return style.display!=='none'&&style.visibility!=='hidden'&&el.style.opacity!=='0'&&(!Number.isFinite(reveal)||reveal>.01);
 }
 function conceal(el,hidden){
  const value=String(hidden);
  if(el.dataset.readingHidden!==value){el.dataset.readingHidden=value;el.setAttribute('aria-hidden',value);}
 }
 function update(){
  const occupied=panels.filter(el=>el&&present(el)&&Number(getComputedStyle(el).opacity)>.01).map(el=>el.getBoundingClientRect()).filter(onScreen);
  const opening=stage.dataset.opening==='true';
  let hidden=0,visible=0;
  for(const el of [...chrome,...labels]){
   const rect=el.getBoundingClientRect();
   const active=present(el)&&onScreen(rect)&&!(opening&&Number(stage.style.getPropertyValue('--opening-chrome'))<.01);
   // Never detach a geographic label from its actual place to fit a card.
   // The text yields while a card passes; the mapped point/area stays intact.
   const collision=active&&occupied.some(box=>overlaps(rect,box));
   conceal(el,collision);
   if(active&&!collision){occupied.push(rect);visible++;}
   if(collision)hidden++;
  }
  stage.dataset.readingLayout=JSON.stringify({inlineKeys:true,visible,occluded:hidden});
 }
 let scheduled=false;
 return {update(){
  if(scheduled)return;
  scheduled=true;
  // MapLibre commits marker transforms after its render event. Measure on the
  // following frame, including the final frame after the camera has stopped.
  requestAnimationFrame(()=>{scheduled=false;update();});
 }};
}
