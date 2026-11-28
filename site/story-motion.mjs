// Shape-preserving cubic interpolation: adjacent camera legs share a tangent.
// Opposing directions settle at their turning point without overshooting.
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t);}
export function cameraValue(values,u){
 const i=Math.min(values.length-2,Math.max(0,Math.floor(u))),t=clamp(u-i);
 const slope=j=>{if(j===0||j===values.length-1)return 0;const a=values[j]-values[j-1],b=values[j+1]-values[j];return a*b>0?2*a*b/(a+b):0;};
 const a=values[i],b=values[i+1],m0=slope(i),m1=slope(i+1),t2=t*t,t3=t2*t;
 return (2*t3-3*t2+1)*a+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b+(t3-t2)*m1;
}
export function cameraPose(poses,u){return poses[0].map((_,k)=>cameraValue(poses.map(p=>p[k]),u));}
export const ridgeWeights=u=>({land:smooth(1.35,1.9,u)*(1-smooth(6.45,7.35,u)),section:smooth(1.5,1.95,u)*(1-smooth(2.15,2.8,u)),aspect:smooth(2.15,2.8,u)*(1-smooth(3.35,3.9,u))});
