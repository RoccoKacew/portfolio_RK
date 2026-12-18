'use strict';
// CPU ray tracer. A median-split bounding volume hierarchy prunes primary and shadow rays.
function trace({objects,camera,width,height,quality,light}){
 const pixels=new Uint8ClampedArray(width*height*4);
 const surfaces=new Uint16Array(width*height);
 const minus=(a,b)=>a.map((v,i)=>v-b[i]);
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const unit=a=>{const n=Math.hypot(...a);return a.map(x=>x/n)};
 const tree=list=>{
  const lo=[0,1,2].map(i=>Math.min(...list.map(o=>o.lo[i]))),hi=[0,1,2].map(i=>Math.max(...list.map(o=>o.hi[i])));
  if(list.length<4)return {lo,hi,list};
  const span=minus(hi,lo),axis=span.indexOf(Math.max(...span));
  list.sort((a,b)=>a.center[axis]-b.center[axis]);
  const mid=list.length>>1;
  return {lo,hi,a:tree(list.slice(0,mid)),b:tree(list.slice(mid))};
 };
 let serial=0;
 for(const o of objects){
  o.id=++serial;
  o.lo=minus(o.center,o.r);
  o.hi=o.center.map((v,i)=>v+o.r[i]);
  o.rgb=[1,3,5].map(i=>parseInt(o.color.slice(i,i+2),16));
 }
 const root=tree(objects);
 function box(p,inv,o){
  let near=-1e9,far=1e9;
  for(let i=0;i<3;i++){
   const t=(o.lo[i]-p[i])*inv[i],u=(o.hi[i]-p[i])*inv[i];
   near=Math.max(near,Math.min(t,u));far=Math.min(far,Math.max(t,u));
   if(far<near||far<.0001)return Infinity;
  }
  return Math.max(0,near);
 }
 function cast(p,d,limit=100,shadow=false){
  const inv=[1/(d[0]||1e-12),1/(d[1]||1e-12),1/(d[2]||1e-12)];
  let hit=null,dist=limit;
  const visit=node=>{
   if((shadow&&hit)||box(p,inv,node)>=dist)return;
   if(!node.list){visit(node.a);visit(node.b);return}
   for(const o of node.list){
    let t=box(p,inv,o);
    if(t>=dist)continue;
    if(o.ball){
     let a=0,b=0,c=-1;
     for(let i=0;i<3;i++){
      const x=(p[i]-o.center[i])/o.r[i],y=d[i]/o.r[i];
      a+=y*y;b+=x*y;c+=x*x;
     }
     if(b*b<a*c)continue;
     t=(-b-Math.sqrt(b*b-a*c))/a;
    }
    if(t>.0001&&t<dist){hit=o;dist=t;if(shadow)return}
   }
  };
  visit(root);
  return {hit,dist};
 }
 let seed=653;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const {eye,front,right,up,zoom}=camera;
 const sun=light===2?[1.65,2.55,.6]:[-2,2.75,-1.35];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=(x+.5-width/2)/height/zoom,v=(height/2-y-.5)/height/zoom;
  const dir=[0,1,2].map(i=>front[i]+right[i]*u+up[i]*v);
  const {hit:o,dist}=cast(eye,dir),k=4*(x+y*width);
  pixels[k+3]=255;
  if(!o){
   const c=light===2?35:232-15*y/height;
   pixels[k]=c-6;pixels[k+1]=c;pixels[k+2]=c+5;continue;
  }
  const point=eye.map((z,i)=>z+dist*dir[i]);
  const rel=minus(point,o.center).map((q,i)=>q/o.r[i]);
  const axis=Math.abs(rel[0])>Math.abs(rel[1])?0:1;
  const face=Math.abs(rel[axis])>Math.abs(rel[2])?axis:2;
  surfaces[k/4]=o.id*4+(o.ball?3:face);
  const n=o.ball?unit(rel.map((q,i)=>q/o.r[i])):[0,1,2].map(i=>i===face?Math.sign(rel[i]):0);
  const p=point.map((q,i)=>q+n[i]*.0006);
  let diffuse=0,ambient=0;
  for(let j=0;j<quality;j++){
   const delta=minus(sun,p);
   if(quality>1){delta[0]+=rand()*1.45-.725;delta[2]+=rand()*1.4-.7}
   const brightness=Math.max(0,dot(n,unit(delta)));
   if(brightness&&!cast(p,delta,.999,true).hit)diffuse+=brightness;
   if(quality>1){
    const sample=unit([rand()-.5,rand()-.5,rand()-.5]);
    const bounce=sample.map((s,i)=>s+n[i]);
    ambient+=cast(p,bounce,.39,true).hit?0:1;
   }else ambient+=.78;
  }
  const [X,Y,Z]=p;
  let shade=.37+.18*n[1]+.32*ambient/quality;
  const direct=diffuse/quality;
  let grain=1;
  if(o.mat==='wood'||o.mat==='floor'){
   const row=Math.floor((Z+8)*5);
   const a=X+row*.736,b=(Z+8)*5-row;
   const seams=o.mat==='floor'&&(b<.018||Math.abs(a%1.56)<.004);
   grain=seams?.52:.965+.043*Math.sin(7*row)+.039*Math.sin(101*b+4*Math.sin(a*3)+Math.sin(29*b))+.02*rand();
  }
  if(o.mat==='cloth')grain=.945+rand()*.1;
  if(o.mat==='tile'&&(Math.abs(X%.55)<.008||Math.abs(Z%.55)<.008))grain=.69;
  const castColor=light===1?[1.2,.92,.68]:light===2?[1.38,.98,.58]:[1.02,1,.97];
  for(let i=0;i<3;i++){
   const base=light===2?shade*[.43,.5,.69][i]:shade;
   const intensity=o.mat==='light'?1.17:base+direct*(light===2?.82:.48)*castColor[i];
   pixels[k+i]=o.rgb[i]*grain*intensity;
  }
 }
 // Edge-aware smoothing: never blend across different surfaces.
 if(quality>1){
  const copy=pixels.slice();
  for(let y=2;y<height-2;y++)for(let x=2;x<width-2;x++){
   const i=y*width+x;
   if(!surfaces[i])continue;
   let r=0,g=0,b=0,n=0;
   for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++){
    const j=i+v*width+u;
    if(surfaces[j]!==surfaces[i])continue;
    const w=(3-Math.abs(v))*(3-Math.abs(u));
    r+=w*copy[j*4];g+=w*copy[j*4+1];b+=w*copy[j*4+2];n+=w;
   }
   pixels[4*i]=.85*r/n+.15*copy[4*i];
   pixels[4*i+1]=.85*g/n+.15*copy[4*i+1];
   pixels[4*i+2]=.85*b/n+.15*copy[4*i+2];
  }
 }
 return pixels;
}
if(typeof module!=='undefined')module.exports=trace;
