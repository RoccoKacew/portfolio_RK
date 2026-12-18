'use strict';
// CPU ray tracer. A median-split bounding volume hierarchy prunes primary and shadow rays.
function trace({objects,camera,width,height,quality,light,start=0,end=height,pick,atlas,mask,owner}){
 const pixels=new Uint8ClampedArray(width*(end-start)*4);
 const surfaces=new Uint16Array(width*(end-start));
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
  if(o.mat==='cloth'||o.mat==='ceramic'||o.mat==='wood'||o.mat==='round'){
   const radius=o.mat==='round'?Math.min(o.r[0],o.r[2]):Math.min(...o.r)*(o.mat==='cloth'?.74:.14);
   o.bevel=radius>.006?radius:0;
   o.core=o.r.map((v,i)=>i===1&&o.mat==='round'?v:Math.max(0,v-radius));
  }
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
 // Signed distance to a filleted box or a capped vertical cylinder.
 function bevel(o,x,y,z){
  const a=Math.abs(x-o.center[0])-o.core[0],b=Math.abs(y-o.center[1])-o.core[1],c=Math.abs(z-o.center[2])-o.core[2];
  if(o.mat==='round')return Math.max(b,Math.sqrt(a*a+c*c)-o.bevel);
  return Math.sqrt(Math.max(0,a)**2+Math.max(0,b)**2+Math.max(0,c)**2)-o.bevel;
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
    if(o.bevel&&!o.ball){
     const len=Math.sqrt(dot(d,d));
     let step=0;
     for(;step<14&&t<dist;step++){
      const gap=bevel(o,p[0]+t*d[0],p[1]+t*d[1],p[2]+t*d[2]);
      if(gap<.00018)break;
      t+=gap/len;
     }
     if(step===14)continue;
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
 const sun=light===2?[1.65,2.55,.6]:[-2.35,2.42,-.85];
 for(let y=start;y<end;y++)for(let x=0;x<width;x++){
  if(mask&&mask[x+y*width]!==owner)continue;
  const u=(x+.5-width/2)/height/zoom,v=(height/2-y-.5)/height/zoom;
  const dir=[0,1,2].map(i=>front[i]+right[i]*u+up[i]*v);
  const {hit:o,dist}=cast(eye,dir),k=4*(x+(y-start)*width);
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
  let n=o.ball?unit(rel.map((q,i)=>q/o.r[i])):[0,1,2].map(i=>i===face?Math.sign(rel[i]):0);
  if(o.bevel&&!o.ball){
   const [a,b,c]=point,H=.00012;
   n=unit([bevel(o,a+H,b,c)-bevel(o,a-H,b,c),bevel(o,a,b+H,c)-bevel(o,a,b-H,c),bevel(o,a,b,c+H)-bevel(o,a,b,c-H)]);
  }
  if(pick)pick[k/4]=o.owner;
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
  let shade=.35+.12*n[1]+.31*ambient/quality+.055*n[2]-.045*n[0];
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
  let rgb=o.rgb;
  if(o.mat==='sky'){
   const tree=Math.sin(X*14+Y*5)+Math.sin(X*31-Y*23)*.45+Math.sin(X*74+Y*71)*.22;
   rgb=light===2?[32,49,72]:Y<1.24+.19*tree?[147+tree*19,171+tree*18,124+tree*18]:[212,228,238];
  }
  if(o.mat==='art'){
   const a=rel[0],b=rel[1];
   if((a-.32)**2+(b-.41)**2<.107)rgb=[184,83,45];
   if(b<-.11+.32*Math.cos(2.7*a+1.9))rgb=[190,148,107];
   if(b<-.35+.24*Math.sin(3*a-.5))rgb=[81,97,80];
   if(b<-.76+.22*Math.cos(3*a-.7))rgb=[47,50,43];
   grain=.94+rand()*.12;
  }
  if(o.mat==='rug'){
   const a=Math.abs(rel[0]),b=Math.abs(rel[2]),edge=Math.min(1-a,1-b);
   grain=(edge<.055||Math.abs(edge-.09)<.009?.68:1)*(.84+.21*rand()+.06*Math.sin(X*220));
   if(Math.abs(Math.sin(5*X+7*Z)*Math.sin(5*X-7*Z))<.08)grain*=.83;
  }
  if(o.mat==='slats')grain=.51+.47*Math.min(1,Math.abs(Math.sin(X*60))*2);
  if(o.mat==='drape')grain=.88+.13*Math.cos(X*74);
  const streak=X-Y*1.3-Z*.56;
  const beam=light===2?0:Math.min(1,Math.max(0,(1.05-Math.abs(streak-.48))*9))*Math.min(1,Math.abs(streak-.42)*14);
  shade+=beam*(.12+.14*Math.max(0,n[1]))+.06*Math.max(0,1-X*.6);
 // Project original material samples into local surface coordinates.
 // The geometry, visibility buffer and shadow rays stay independent of the textures.
 if(atlas){
  const u=(rel[0]+1)/2,v=(1-rel[1])/2;
  const texel=(x,y)=>{const k=4*(Math.floor(y)*887+Math.floor(x));return [atlas[k],atlas[k+1],atlas[k+2]]};
  const repeat=t=>t-Math.floor(t);
  if(o.mat==='art'){rgb=texel(337+318*u,90+182*v);grain=1.13}
  if(o.mat==='sky'&&light!==2){rgb=texel(2+91*u,3+418*v);grain=light===0?1.02:.76}
  if(o.mat==='drape')rgb=texel(111+30*u,35+401*v);
  if(o.mat==='slats'){rgb=texel(764+115*u,3+119*v);grain=1.3}
  if(o.mat==='rug'){grain*=.68+texel(122+712*u,551+32*(rel[2]+1)/2)[0]/495}
  if(o.mat==='cloth'){
   const a=repeat((face===0?Z:X)*2.7),b=repeat((face===1?Z:Y)*2.7);
   const fabric=texel(225+29*a,343+74*b);
   grain*=.78+fabric[0]/870;
  }
  if(o.mat==='wood'){
   const a=repeat((face===0?Z:X)*.76),b=repeat((face===1?Z:Y)*4);
   const wood=texel(287+a*360,484+b*26);
   grain*=.46+wood[0]/183+wood[1]/230;
  }
 }

  const castColor=light===1?[1.2,.92,.68]:light===2?[1.38,.98,.58]:[1.02,1,.97];
  for(let i=0;i<3;i++){
   const base=light===2?shade*[.43,.5,.69][i]:shade;
   const intensity=o.mat==='light'||o.mat==='sky'?1.17:base+direct*(light===2?.94:.36)*castColor[i]+(light===1?.19*beam*[1,.4,.04][i]:0);
   pixels[k+i]=rgb[i]*grain*intensity;
  }
 }
 // Edge-aware smoothing: never blend across different surfaces.
 if(quality>1){
  const copy=pixels.slice();
  for(let y=2;y<end-start-2;y++)for(let x=2;x<width-2;x++){
   const i=y*width+x;
   if(!surfaces[i])continue;
   let r=0,g=0,b=0,n=0;
   for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++){
    const j=i+v*width+u;
    if(surfaces[j]!==surfaces[i])continue;
    const w=(3-Math.abs(v))*(3-Math.abs(u));
    r+=w*copy[j*4];g+=w*copy[j*4+1];b+=w*copy[j*4+2];n+=w;
   }
   pixels[4*i]=.96*r/n+.04*copy[4*i];
   pixels[4*i+1]=.96*g/n+.04*copy[4*i+1];
   pixels[4*i+2]=.96*b/n+.04*copy[4*i+2];
  }
 }
 return pixels;
}
if(typeof module!=='undefined')module.exports=trace;
