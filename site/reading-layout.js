// Each scene has an authored composition. Actual note and map-label bounds
// refine it as the viewer scrolls; the key stays separate from the narrative.
const plans={overview:[1,.92,300],window:[0,.17,280],terrain:[1,.8,260],aspect:[1,.8,260],morning:[1,.22,260],noon:[0,.89,290],evening:[0,.26,260],hours:[1,.22,270],canopy:[0,.91,280],canopy_compare:[1,.88,280],soil:[0,.2,265],fern_record:[1,.88,265],compare:[0,.18,275],compare_fern:[1,.88,275],compare_laurel:[0,.86,275],answer:[1,.22,285]};
const registry=[];
export function registerMapLabel(marker,anchor='bottom'){
 registry.push({el:marker.getElement(),marker,anchor,dx:0,dy:0,last:null});return marker;
}
const box=(x,y,w,h)=>({left:x,top:y,right:x+w,bottom:y+h,width:w,height:h});
const intersects=(a,b,gap=12)=>a.left<b.right+gap&&a.right>b.left-gap&&a.top<b.bottom+gap&&a.bottom>b.top-gap;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distance=(a,b)=>Math.hypot(a.left-b.left,a.top-b.top);
function available(r,bounds,obstacles){return r.left>=bounds.left-.1&&r.top>=bounds.top-.1&&r.right<=bounds.right+.1&&r.bottom<=bounds.bottom+.1&&!obstacles.some(b=>intersects(r,b));}
function candidates(preferred,size,bounds,obstacles,previous){
 const {width:w,height:h}=size;
 const xs=[preferred.left,bounds.left,bounds.right-w],ys=[preferred.top,bounds.top,bounds.bottom-h];
 if(previous){xs.push(previous.left);ys.push(previous.top);}
 for(const r of obstacles){xs.push(r.left-w-16,r.right+16);ys.push(r.top-h-16,r.bottom+16);}
 const result=[],seen=new Set();
 for(const rawX of xs)for(const rawY of ys){
  const r=box(clamp(rawX,bounds.left,bounds.right-w),clamp(rawY,bounds.top,bounds.bottom-h),w,h);
  if(!available(r,bounds,obstacles))continue;
  const cost=distance(r,preferred)+(previous?distance(r,previous)*.18:0);
  const id=`${r.left.toFixed(1)},${r.top.toFixed(1)}`;
  if(!seen.has(id)){seen.add(id);result.push({r,cost});}
 }
 return result.sort((a,b)=>a.cost-b.cost);
}
function place(preferred,size,bounds,obstacles,previous){return candidates(preferred,size,bounds,obstacles,previous)[0]?.r||null;}
function packLabels(entries,bounds,occupied){
 let beam=[{rects:[],cost:0}];
 for(const {item,base}of entries){
  const next=[];
  for(const state of beam)for(const candidate of candidates(base,base,bounds,[...occupied,...state.rects],item.last).slice(0,10))next.push({rects:[...state.rects,candidate.r],cost:state.cost+candidate.cost});
  if(!next.length)return null;
  beam=next.sort((a,b)=>a.cost-b.cost).slice(0,8);
 }
 return beam[0].rects;
}
export function createReadingLayout({stage,steps}){
 const notes=steps.map(s=>s.querySelector('.story-note')),legend=stage.querySelector('.map-legend');
 legend.hidden=false;legend.removeAttribute('aria-hidden');legend.dataset.layoutManaged='true';
 const chrome=[...stage.querySelectorAll('.solar-position,.map-caption,.north,.map-source,.map-status')].map(el=>({el,dx:0,dy:0,last:null}));
 const labels=registry.slice().sort((a,b)=>priority(b.el)-priority(a.el));
 const ns='http://www.w3.org/2000/svg',leaders=document.createElementNS(ns,'svg');
 leaders.classList.add('map-label-leaders');leaders.setAttribute('aria-hidden','true');stage.append(leaders);
 labels.forEach(item=>{item.el.dataset.layoutManaged='true';item.el.removeAttribute('data-reading-hidden');item.el.removeAttribute('aria-hidden');item.line=document.createElementNS(ns,'path');leaders.append(item.line);});
 const key={el:legend,dx:0,dy:0,last:null};
 let scheduled=false,animating=false,lastFrame=0;
 function priority(el){return el.matches('.final-site,.habitat-site')?4:el.matches('.solar-patch-label,.ridge-map-label,.habitat-ridge')?3:el.matches('.map-lake-label,.habitat-lake')?0:2;}
 function present(el){const s=getComputedStyle(el),reveal=parseFloat(s.getPropertyValue('--reveal'));return s.display!=='none'&&s.visibility!=='hidden'&&el.style.opacity!=='0'&&(!Number.isFinite(reveal)||reveal>.01);}
 function natural(item){const r=item.el.getBoundingClientRect();return box(r.left-item.dx,r.top-item.dy,r.width,r.height);}
 function translate(item,target,base){
  item.dx=target.left-base.left;item.dy=target.top-base.top;item.last=target;
  item.el.style.setProperty('--layout-x',`${item.dx.toFixed(2)}px`);item.el.style.setProperty('--layout-y',`${item.dy.toFixed(2)}px`);
 }
 function advance(item,target,bounds,obstacles,dt){
  const old=item.last;
  if(!old||Math.abs(old.width-target.width)>2||!available(old,bounds,obstacles)||matchMedia('(prefers-reduced-motion: reduce)').matches)return target;
  const a=1-Math.exp(-dt/90),r=box(old.left+(target.left-old.left)*a,old.top+(target.top-old.top)*a,target.width,target.height);
  if(distance(r,target)<.4)return target;
  if(available(r,bounds,obstacles)){animating=true;return r;}
  return target;
 }
 function anchorFor(item,base){
  const o=item.marker.getOffset(),ax=item.anchor.includes('left')?0:item.anchor.includes('right')?1:.5,ay=item.anchor.includes('top')?0:item.anchor.includes('bottom')?1:.5;
  return {x:base.left+base.width*ax-o.x,y:base.top+base.height*ay-o.y};
 }
 function update(now){
  scheduled=false;animating=false;
  const dt=lastFrame?Math.min(48,now-lastFrame):16;lastFrame=now;
  const mobile=innerWidth<701,pad=mobile?16:Math.max(24,innerWidth*.04),scene=stage.dataset.scene,opening=stage.dataset.opening==='true';
  const mapBottom=mobile?Math.min(390,Math.max(250,innerHeight*.46)):innerHeight-25;
  stage.style.setProperty('--map-reading-bottom',`${mapBottom}px`);
  const visibleNotes=[];
  for(const note of notes){
   const r=note.getBoundingClientRect(),cut=mobile?Math.max(0,mapBottom+18-r.top):0;
   note.style.clipPath=cut?`inset(${Math.min(cut,r.height)}px 0 0 0)`:'none';
   if(!present(note)||Number(getComputedStyle(note).opacity)<=.01)continue;
   const top=Math.max(r.top,mobile?mapBottom+18:0),bottom=Math.min(r.bottom,innerHeight);
   if(bottom>top)visibleNotes.push(box(r.left,top,r.width,bottom-top));
  }
  const footer=document.querySelector('.closing-text').getBoundingClientRect();
  if(footer.top<innerHeight)visibleNotes.push(box(footer.left,Math.max(0,footer.top),footer.width,Math.min(innerHeight,footer.bottom)-Math.max(0,footer.top)));
  const bounds=box(pad,16,innerWidth-pad*2,(mobile?mapBottom:innerHeight-20)-16),occupied=[...visibleNotes],unplaced=[];
  for(const item of chrome){
   if(!present(item.el))continue;
   const base=natural(item),target=place(base,base,bounds,occupied,item.last);
   if(target){const r=advance(item,target,bounds,occupied,dt);translate(item,r,base);occupied.push(r);}else unplaced.push(item.el.className);
  }
  const active=labels.map(item=>({item,base:natural(item)})).filter(({item,base})=>present(item.el)&&base.width>0&&base.height>0);
  active.forEach(entry=>entry.point=anchorFor(entry.item,entry.base));
  const points=active.filter(({point:p})=>p.x>=0&&p.x<=innerWidth&&p.y>=0&&p.y<=innerHeight),guards=points.map(({point:p})=>box(p.x-24,p.y-24,48,48));
  const plan=plans[scene]||plans.overview;
  legend.style.setProperty('--key-width',`${mobile?innerWidth-pad*2:plan[2]}px`);
  const empty=!legend.textContent.trim();legend.dataset.empty=String(empty);
  if(!empty&&!(opening&&Number(stage.style.getPropertyValue('--opening-chrome'))<.01)){
   const size=legend.getBoundingClientRect();
   const preferred=mobile?box(pad,scene==='overview'||scene==='window'?82:100,size.width,size.height):box(pad+(innerWidth-pad*2-size.width)*plan[0],Math.max(105,(innerHeight-size.height-40)*plan[1]),size.width,size.height);
   const target=place(preferred,size,bounds,[...occupied,...guards],key.last)||place(preferred,size,bounds,occupied,key.last);
   if(target){const r=advance(key,target,bounds,occupied,dt);translate(key,r,box(0,0,size.width,size.height));occupied.push(r);legend.dataset.position=`${Math.round(r.left)},${Math.round(r.top)}`;}else unplaced.push('legend');
  }
  for(const item of labels)item.line.setAttribute('d','');
  const packed=packLabels(points,bounds,occupied);
  let positions=packed?.map((target,i)=>advance(points[i].item,target,bounds,occupied,dt));
  if(positions?.some((r,i)=>positions.some((other,j)=>i<j&&intersects(r,other))))positions=packed;
  active.filter(entry=>!points.includes(entry)).forEach(({item,base})=>translate(item,base,base));
  let count=0;
  for(let i=0;i<points.length;i++){
   const {item,base,point}=points[i],r=positions?.[i]||place(base,base,bounds,occupied,item.last);
   if(!r){unplaced.push(item.el.className);continue;}
   translate(item,r,base);occupied.push(r);count++;
   const x=clamp(point.x,r.left+4,r.right-4),y=clamp(point.y,r.top+4,r.bottom-4);
   if(Math.hypot(point.x-x,point.y-y)>8){item.line.setAttribute('d',`M${point.x.toFixed(1)},${point.y.toFixed(1)} L${x.toFixed(1)},${y.toFixed(1)}`);item.line.style.opacity=item.el.style.getPropertyValue('--reveal')||'1';}
  }
  stage.dataset.readingLayout=JSON.stringify({separateKey:true,scene,labels:count,unplaced,mapBottom:mobile?mapBottom:null});
  stage.dataset.labelsSettled=String(!animating);
  if(animating)schedule();
 }
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update);}}
 return {update:schedule};
}
