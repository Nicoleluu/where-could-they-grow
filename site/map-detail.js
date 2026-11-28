import {smooth} from './story-motion.mjs';

export const coverBandKey='<span class="legend-title">Tree crown cover · 30 m data</span><div class="cover-band-key"><span><i style="background:#edd29a"></i>0–24%</span><span><i style="background:#d6e1b7"></i>25–49%</span><span><i style="background:#b3d0bc"></i>50–74%</span><span><i style="background:#72aa9a"></i>75–100%</span></div><small class="detail-contour-key">Elevation lines · 10 m / bold every 50 m</small>';

// Geographic detail is independent of plant judgments and of solar shading.
export function createMapDetail({map,data,url,opacity,paint,stage}){
 map.addSource('detail-canopy',{type:'geojson',data:url(data.cover_bands.path),tolerance:.2});
 map.addLayer({id:'detail-canopy',type:'fill',source:'detail-canopy',paint:{'fill-color':['match',['get','band'],0,'#edd29a',1,'#d6e1b7',2,'#b3d0bc','#72aa9a'],'fill-opacity':0}},'sculpted-relief');
 map.addLayer({id:'detail-canopy-edges',type:'line',source:'detail-canopy',layout:{'line-join':'round'},paint:{'line-color':'#f3f7f1','line-width':['interpolate',['linear'],['zoom'],12,.15,15,.5],'line-opacity':0}},'water-fill');
 map.addLayer({id:'detail-relief',type:'hillshade',source:'relief-dem',paint:{'hillshade-method':'igor','hillshade-exaggeration':0,'hillshade-illumination-anchor':'map','hillshade-illumination-direction':315,'hillshade-illumination-altitude':42,'hillshade-shadow-color':'rgba(49,77,69,.5)','hillshade-highlight-color':'rgba(255,255,255,.35)','hillshade-accent-color':'rgba(72,98,88,.25)'}},'water-fill');
 map.addSource('detail-contours',{type:'geojson',data:url(data.contours.path),tolerance:.2});
 for(const index of [false,true])map.addLayer({id:index?'detail-contours-index':'detail-contours-minor',type:'line',source:'detail-contours',filter:['==',['get','index'],index],layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':index?'#52776c':'#66877c','line-width':index?.9:.55,'line-opacity':0}},'roads-line');
 map.addLayer({id:'detail-water-edge',type:'line',source:'water',paint:{'line-color':'#8aaeb6','line-width':.7,'line-opacity':0}},'roads-line');
 return {update(u){
  const active=smooth(7.35,7.9,u),regional=smooth(8.35,8.94,u)*(1-smooth(9.25,9.85,u));
  const soil=smooth(9.3,9.85,u)*(1-smooth(11.4,11.95,u));
  const end=smooth(11.5,11.9,u),answer=smooth(14.35,14.92,u),soilFocus=smooth(13.35,13.85,u)*(1-smooth(14.2,14.8,u));
  const cover=u<11.5?regional*.83+soil*.08:end*(.83-.67*soilFocus-.43*answer);
  opacity('habitat-canopy',0);
  opacity('detail-canopy',cover);opacity('detail-canopy-edges',cover*.48);
  const terrain=active*(1-.35*answer);
  paint('detail-relief','hillshade-exaggeration',terrain*.65*smooth(8.15,8.6,u));
  opacity('detail-contours-index',['interpolate',['linear'],['zoom'],11,0,12,.12*terrain,14,.5*terrain,16,.6*terrain]);
  opacity('detail-contours-minor',['interpolate',['linear'],['zoom'],12,0,13,.1*terrain,15,.3*terrain,16,.4*terrain]);
  opacity('detail-water-edge',active*.8);
  if(u>=7.35){opacity('contours',0);opacity('ridge-detail-contours',0);}
  stage.dataset.mapDetail=JSON.stringify({cover:'vector bands',coverOpacity:+cover.toFixed(3),contourInterval:10,indexInterval:50,relief:+terrain.toFixed(3)});
 }};
}
