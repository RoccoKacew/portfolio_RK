'use strict';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const furniture=[
 ['Sofá',2.25,.91,'#e1ccb1'],['Mesa baja',1.18,.65,'#71412b'],['Alfombra',2.8,1.95,'#cfb69b'],
 ['Cama',1.75,2.15,'#a9b9b2'],['Biblioteca',1.4,.36,'#98664a'],['Planta',.52,.52,'#397456'],
 ['Lámpara',.46,.46,'#ffdfac'],['Escritorio',1.55,.7,'#b07c51'],['Butaca',.9,.9,'#798169'],['Mueble TV',1.9,.44,'#aa835e']
];
const place=(type,x,z,rot=0)=>({type,x,z,rot,color:furniture[type][3]});
const spaces=[
 [[2,0,.4],[0,-.03,-1.4],[1,.02,-.03],[8,1.71,-.04,1],[5,-2.12,-1.45],[6,1.54,-1.58],[4,2.56,-1.15,1]],
 [[2,0,.7],[3,-.55,-.65],[1,1.1,-1.35],[6,1.97,-1.5],[5,-2,.75],[4,2.45,.5,1]],
 [[7,-.35,-1.4],[8,-.38,-.45,2],[4,2.46,-.8,1],[5,1.25,-1.4],[6,-1.9,-1.55],[2,0,.2]]
];
function cameraFor(angle,elevation,zoom){
 const a=angle*Math.PI/180,b=elevation*Math.PI/180,c=Math.cos,s=Math.sin;
 const front=[-s(a)*c(b),-s(b),-c(a)*c(b)],right=[c(a),0,-s(a)],up=[-s(a)*s(b),c(b),-c(a)*s(b)];
 const blend=clamp(Math.max((elevation-10)/15,(Math.abs(angle)-12)/20),0,1);
 const distance=4.5+3.5*blend;
 return {eye:front.map((v,i)=>(i===1?1:i===2?-.62*(1-blend):0)-v*distance),front,right,up,zoom};
}
function bounds(f){
 const [,w,d]=furniture[f.type];return f.rot%2?[d,w]:[w,d];
}
function fit(f){
 const [w,d]=bounds(f);f.x=clamp(f.x,-2.8+w/2,2.8-w/2);f.z=clamp(f.z,-2+d/2,2-d/2);return f;
}
function scene(items,wall,floor,light,angle,elevation=9){
 const objs=[];let owner=0;
 function add(x,y,z,w,h,d,color,mat='',ball=false){
  objs.push({owner,center:[x,y,z],r:[w/2,h/2,d/2],color,mat,ball});
 }
 const oak='#a6744c',ivory='#eee9df',metal='#353432';
 add(0,-.085,0,5.8,.17,4.18,floor===0?'#c99b72':floor===1?'#837369':'#dfdcd2',floor===2?'tile':'floor');
 // Full-height picture window, linen folds and walnut acoustic panels.
 add(.82,1.4,-2.06,4.12,2.8,.12,wall);
 add(-2.71,1.4,-2.06,.34,2.8,.12,wall);
 add(-1.89,1.4,-2.11,1.32,2.8,.03,'#ffffff','sky');
 for(const x of [-2.54,-1.885,-1.23])add(x,1.4,-1.99,.033,2.8,.075,metal);
 for(const y of [.1,2.22,2.72])add(-1.89,y,-1.99,1.33,.036,.08,metal);
 for(const side of [-1,1]){
  if(angle*side>0)continue;
  add(2.87*side,1.4,0,.14,2.8,4,wall);
  add(2.78*side,.064,0,.04,.128,4,ivory);
 }
 for(const x of [-2.56,-1.19])for(let j=-3;j<=3;j++)
  add(x+j*.055,1.39,-1.845+.035*Math.cos(j*2),.093,2.76,.105,'#e6d9c6','drape');
 add(.79,.06,-1.975,4,.12,.046,ivory);
 add(1.94,1.4,-1.97,1.72,2.8,.07,'#a57751','slats');
 add(1.075,1.4,-1.94,.018,2.8,.03,'#ffd699','light');
 add(.02,1.76,-1.94,1.48,1.16,.06,'#503826','wood');
 add(.02,1.76,-1.9,1.44,1.12,.025,ivory);
 add(.02,1.76,-1.88,1.305,1,.02,'#e2ccae','art');
 if(Math.abs(angle)<30&&elevation<20){
  add(.94,2.54,-.4,.014,.52,.014,metal);
  for(let j=0;j<4;j++)add(.94,2.38-j*.068,-.4,.28+j*.112,.072,.28+j*.112,'#976745','round');
  add(.94,2.126,-.4,.42,.052,.42,'#ffe1b1','light',true);
 }

 for(const f of items){
  owner++;const {x,z,type:t,color:c,rot}=f,[,W,D]=furniture[t];
  const part=(u,y,v,w,h,d,col=c,mat='cloth',ball=false)=>{
   const a=[u,-v,-u,v][rot],b=[v,u,-v,-u][rot];
   add(x+a,y,z+b,rot%2?d:w,h,rot%2?w:d,col,mat,ball);
  };
  const legs=(h,col=metal)=>{for(const i of [-1,1])for(const j of [-1,1])part(i*(W/2-.09),h/2,j*(D/2-.085),.057,h,.057,col,'wood')};
  if(t===0||t===8){
   legs(.19,oak);part(0,.24,0,W,.22,D);
   const m=t===0?3:1;
   for(let i=0;i<m;i++){
    const a=(W-.27)/m,u=a*(i-(m-1)/2);
    part(u,.418,.09,a-.014,.155,D-.22);
    part(u,.684,-.34,a-.014,.68,.22);
   }
   for(const sign of [-1,1])part(sign*(W/2-.07),.45,0,.143,.51,D);
   part(-W*.27,.675,-.1,.41,.42,.22,'#b68157','cloth');
   if(t===0)part(.55,.67,-.13,.45,.4,.25,'#555e4d','cloth');
  }
  if(t===1||t===7){
   const h=t===1?.38:.77;if(t===7){legs(h);part(0,h,0,W,.07,D,c,'wood')}
   else{
    for(const sign of [-1,1])part(.32*sign,.2,0,.24,.38,.52,c,'wood');
    part(0,h,0,W,.07,D,c,'wood');
    part(.275,.528,-.04,.203,.265,.203,'#b98455','',true);
    part(.275,.67,-.04,.098,.082,.098,'#b98455','round');
    part(.275,.714,-.04,.071,.005,.071,metal,'round');
    part(.09,.46,.15,.119,.09,.119,ivory,'round');
    part(.09,.507,.15,.099,.004,.099,'#62422e','round');
   }
   part(-.18,h+.06,.05,.28,.05,.21,'#3f636b');
   part(-.17,h+.095,.05,.26,.02,.2,ivory);
   if(t===7){part(.23,1,-.16,.06,.5,.05,metal);part(.23,1.23,-.16,.83,.46,.06,metal);part(.23,1.23,-.12,.785,.41,.025,'#7293a1','light')}
  }
  if(t===2){
   part(0,.014,0,W,.028,D,c,'rug');
   for(const s of [-1,1])for(let j=0;j<3;j++)part(s*(W/2-.08-j*.044),.029,0,.015,.003,D-.03,ivory);
  }
  if(t===3){
   part(0,.19,0,W,.34,D,oak,'wood');part(0,.54,-1,W,1.08,.13,c);
   part(0,.424,0,W-.02,.22,D-.09,ivory);part(0,.56,.24,W+.05,.18,1.67,c);
   part(0,.66,.69,W+.065,.06,.36,'#d0a273');
   for(const sign of [-1,1])part(.41*sign,.64,-.71,.78,.25,.47,'#b68157','cloth');
  }
  if(t===4){
   for(const side of [-1,1])part(side*.68,1,0,.046,2,D,c,'wood');
   for(let j=0;j<=5;j++){
    part(0,.04+j*.39,0,1.36,.045,D,c,'wood');
    if(j<5)for(let k=0;k<9;k++){const h=.17+.12*Math.abs(Math.sin(10*k+j));part((j%2?.04:-.61)+k*.07,.063+j*.39+h/2,.018,.064,h,.25,[ivory,'#34495a','#b96344','#b7b89c'][k%4])}
   }
  }
  if(t===5){
   part(0,.22,0,.42,.44,.42,'#c59d74','round');part(0,.445,0,.38,.015,.38,metal,'round');
   part(0,.91,0,.045,1.1,.045,oak,'wood');
   for(let j=0;j<96;j++){
    const a=j*2.4,r=.16+.16*Math.sin(j*1.67),y=.65+.009*j+.21*Math.sin(a*4);
    part(r*Math.sin(a),y,r*Math.cos(a),.06+.14*Math.abs(Math.sin(a)),.024+.06*Math.abs(Math.cos(a)),.14,j%3?c:'#788944','',true)
   }
  }
  if(t===6){part(0,.05,0,.37,.07,.37,metal);part(0,.78,0,.03,1.55,.03,metal);part(0,1.56,0,.46,.36,.46,c,'round');part(0,1.37,0,.31,.08,.31,'#ffdead','light',true)}
  if(t===9){legs(.16);part(0,.33,0,W,.4,D,c,'wood');part(0,1.06,0,1.42,.82,.08,metal);part(0,1.06,.05,1.37,.77,.025,'#243951')}
 }
 return objs;
}
if(typeof module!=='undefined')module.exports={scene,fit,spaces,place,bounds,cameraFor};
else {
 let items=spaces[0].map(a=>place(...a)),index=1,undo=[],timer,drag,cam,room=0;
 const slider=(id,label,a,b,v,step=1)=>`<label>${label}<input type="range" id="${id}" min="${a}" max="${b}" value="${v}" step="${step}"></label>`;
 lab.innerHTML=`<div class="split wide"><div class="stack">
 <div class="lookbook" aria-label="Referencias de estilo">
 ${['Living','Dormitorio','Estudio'].map((v,i)=>`<button id="look${i}" style="--slide:${50*i}%">${v}</button>`).join('')}
 </div><div class="actions views">${action('inspire','Referencia')}${action('front','Interior')}${action('iso','Axonométrica')}${action('plan','Planta')}</div>
 <div id="reference" hidden><span>Referencia de estilo</span><button id="return3d">Volver al modelo 3D ↗</button></div>
 <canvas id="room" width="960" height="624" aria-label="Habitación tridimensional"></canvas>
 <div class="row"><small id="status" role="status"></small><div class="actions">${action('hq','Render HD',true)}${action('png','Descargar PNG')}</div></div>
 <div id="collision"></div>
 ${panel('Cámara y luz',`<div class="two">${slider('angle','Giro',-58,58,-9)}${slider('elevation','Altura',3,86,9)}${slider('zoom','Zoom',.7,2.1,1.43,.02)}${options('light','Iluminación',['Día','Atardecer','Noche'])}</div><small>Tocá cualquier mueble para editarlo. Arrastralo para moverlo. La vista en planta ayuda a ubicar cada pieza.</small>`)}
 </div><div class="stack">
 ${panel('Ambiente · 5,6 × 4 m',`${options('mood','Paleta',['Arena','Oliva','Terracota','Grafito'])}${options('space' ,'Plantilla',['Living','Dormitorio','Estudio'])}<div class="two"><label>Pared<input type="color" id="wall" value="#eee8dc"></label>${options('floor','Piso',['Roble','Nogal','Baldosa'])}</div><div class="actions">${action('save','Guardar diseño')}${action('load','Recuperar')}</div><small id="message">El diseño guardado queda en este navegador.</small>`)}
 ${panel('Mobiliario',`${options('type','Catálogo',furniture.map(x=>x[0]))}<div class="actions">${action('add','Añadir',true)}${action('undo','Deshacer')}</div><div id="selected"></div>`)}
 </div></div>`;
 const canvas=el('room'),ctx=canvas.getContext('2d');
 const workers=[],workerURL=URL.createObjectURL(new Blob([trace.toString()+`;onmessage=e=>{
  const {width,start,end}=e.data,pick=new Uint8Array(width*(end-start));
  const p=trace({...e.data,pick});postMessage({p,pick},[p.buffer,pick.buffer])
 }`],{type:'text/javascript'}));
 let hitMap,atlas,revision=0;
 const samples=new Image();
 samples.onload=()=>{
  try{
   const buf=document.createElement('canvas');buf.width=887;buf.height=592;
   const context=buf.getContext('2d');
   context.drawImage(samples,0,0);
   atlas=context.getImageData(0,0,887,592).data;
   if(!drag&&revision<3&&!canvas.hidden){draw()}
  }catch{/* A local file URL can have an opaque origin. Keep procedural materials. */}
 };
 samples.src='rooms.webp';
 function pass(width,quality){
  const height=Math.round(width*.65),pixels=new Uint8ClampedArray(width*height*4),ids=new Uint8Array(width*height);
  const data={width,height,atlas,camera:cam,objects:scene(items,el('wall').value,num('floor'),num('light'),num('angle'),num('elevation')),quality,light:num('light')};
  const token=++revision;
  workers.splice(0).forEach(w=>w.terminate());
  const count=Math.min(6,navigator.hardwareConcurrency||3);
  let pending=count;
  for(let i=0;i<count;i++){
   // Overlap filter edges to avoid visible boundaries between workers.
   const a=Math.floor(height*i/count),b=Math.floor(height*(i+1)/count);
   const start=Math.max(0,a-3),end=Math.min(height,b+3);
   function accept({p,pick}){
    if(token!==revision)return;
    pixels.set(p.subarray((a-start)*width*4,(b-start)*width*4),a*width*4);
    ids.set(pick.subarray((a-start)*width,(b-start)*width),a*width);
    if(--pending)return;
    hitMap=ids;
    canvas.width=width;canvas.height=height;ctx.putImageData(new ImageData(pixels,width,height),0,0);
    el('status').textContent=quality===1?'Ajustando sombras…':width+' × '+height+' · '+quality+' muestras por píxel';
    el('png').disabled=false;
    if(quality===1&&!drag)timer=setTimeout(()=>{timer=null;pass(width,6)},80);
   }
   function fallback(){
    const pick=new Uint8Array(width*(end-start));
    accept({p:trace({...data,start,end,pick}),pick});
   }
   try{
    const w=new Worker(workerURL);workers.push(w);
    w.onmessage=e=>{w.terminate();accept(e.data)};
    w.onerror=()=>{w.terminate();if(token===revision)fallback()};
    w.postMessage({...data,start,end});
   }catch{fallback()}
  }
 }

 function draw(hd=false){
  clearTimeout(timer);timer=null;
  referenceMode(false);
  for(let i=0;i<3;i++)el('look'+i).setAttribute('aria-pressed',String(i===room));
  cam=cameraFor(num('angle'),num('elevation'),num('zoom'));
  for(const id of ['front','iso','plan'])el(id).setAttribute('aria-pressed',String(id===(num('elevation')>72?'plan':num('elevation')<20?'front':'iso')));
  el('status').textContent=hd?'Calculando luz HD…':'Actualizando escena…';
  el('png').disabled=true;
  let conflicts=[];
  for(const [i,a] of items.entries())for(const b of items.slice(i+1)){
   if([a.type,b.type].includes(2))continue;
   const [w,d]=bounds(a),[u,v]=bounds(b);
   if(Math.abs(a.x-b.x)<(w+u)/2-.001&&Math.abs(a.z-b.z)<(d+v)/2-.001)conflicts.push(furniture[a.type][0]+' / '+furniture[b.type][0]);
  }
  el('collision').innerHTML=conflicts.length?`<p class="callout warn">Revisá la superposición en planta · ${conflicts.slice(0,3).join(', ')}</p>`:'';
  const width=hd?1600:Math.max(canvas.width,960);
  const first=revision<2&&!hitMap;
  if(!drag)hitMap=null;
  pass(width,hd?16:first?1:6);
 }
 function inspector(){
  const f=items[index];
  el('selected').innerHTML=!f?'<small>Elegí un mueble del catálogo.</small>':`${options('item','Editar',items.map((o,i)=>furniture[o.type][0]+' · '+(i+1)),index)}
   <small>${bounds(f).map(x=>fmt(x)).join(' × ')} m · giro ${f.rot*90}°</small>
   <label>Material<input type="color" id="paint" value="${f.color}"></label>
   ${slider('x','Izquierda / derecha',-2.8,2.8,f.x,.01)}${slider('z','Fondo / frente',-2,2,f.z,.01)}
   <div class="actions">${action('rotate','Girar 90°')}${action('del','Eliminar')}</div>`;
  el('undo').disabled=!undo.length;
 }
 const controls=['angle','elevation','zoom','wall','floor','light','space','mood'];
 const snapshot=()=>({items:structuredClone(items),index,values:controls.map(n=>el(n).value)});
 function restore(s){items=s.items;index=s.index;controls.forEach((n,i)=>el(n).value=s.values[i]??'0');room=num('space')}
 let previous=snapshot();
 function checkpoint(){undo.push(previous);if(undo.length>40)undo.shift();el('undo').disabled=false}
 function finish(){previous=snapshot();inspector();draw()}
 lab.onchange=e=>{
  const id=e.target.id;
  if(id==='type')return;
  if(drag?.slider){drag.released=true;drag=null}
  if(id==='item'){index=num(id);inspector();previous=snapshot();return}
  checkpoint();
  if(id==='space'){room=num(id);items=spaces[room].map(a=>place(...a));index=1}
  if(id==='mood'||id==='space'){
   const [wall,floor,sofa,rug,chair]=[
    ['#eee8dc',0,'#e1ccb1','#cfb69b','#798169'],['#9da48b',1,'#b9bea6','#eadcc6','#6b7659'],
    ['#d79e81',0,'#a35838','#ead5bd','#92523b'],['#565b60',2,'#535762','#929292','#c0a589']
   ][num('mood')];
   el('wall').value=wall;el('floor').value=floor;
   for(const f of items)f.color=({0:sofa,2:rug,3:sofa,8:chair})[f.type]||f.color;
  }
  finish();
 };
 lab.oninput=e=>{
  const id=e.target.id,f=items[index];
  if(e.target.tagName==='SELECT')return;
  if(id==='paint')f.color=el(id).value;
  if(id==='x'||id==='z'){
   if(hitMap&&!drag){drag={ox:f.x,oz:f.z,slider:true};lift()}
   f[id]=num(id);fit(f);
   if(drag?.slider){preview();return}
  }
  clearTimeout(timer);timer=null;
  el('status').textContent='Soltá para actualizar la iluminación.';
 };
 function referenceMode(on){
  el('reference').hidden=!on;canvas.hidden=on;
  el('reference').style.setProperty('--slide',room*50+'%');
  el('inspire').setAttribute('aria-pressed',String(on));
  for(const id of ['hq','png','status'])el(id).hidden=on;
 }
 lab.onclick=e=>{
  const id=e.target.id;
  if(e.target.tagName!=='BUTTON')return;
  if(id==='inspire'||id==='return3d')return referenceMode(id==='inspire'&&el('reference').hidden);
  if(id.startsWith('look')){
   const ref=!el('reference').hidden;
   if(room===+id.slice(-1))return referenceMode(!ref);
   el('space').value=id.slice(-1);el('space').dispatchEvent(new Event('change',{bubbles:true}));
   if(ref)referenceMode(true);return;
  }
  if(id==='hq')return draw(true);
  if(id==='png'){const link=document.createElement('a');link.href=canvas.toDataURL();link.download='ambiente.png';link.click();return}
  if(id==='save'){el('message').textContent=stash('space',snapshot())?'Diseño guardado.':'No se pudo guardar.';return}
  if(id==='undo'){if(undo.length)restore(undo.pop());finish();return}
  if(id==='add'&&items.length>=26){el('message').textContent='Máximo de 26 objetos.';return}
  if(id==='load'&&!read('space',null)){el('message').textContent='Todavía no hay un diseño guardado.';return}
  checkpoint();
  const views={front:[-9,9,1.43],iso:[27,32,1.18],plan:[0,86,1.56]};
  if(views[id])['angle','elevation','zoom'].forEach((k,i)=>el(k).value=views[id][i]);
  if(id==='load')restore(read('space',null));
  if(id==='add'){items.push(place(num('type'),0,0));index=items.length-1}
  if(id==='rotate'){const f=items[index];f.rot=(f.rot+1)%4;fit(f)}
  if(id==='del'){items.splice(index,1);index=Math.max(0,index-1)}
  finish();
 };
 // Retain full-resolution layers while the ray tracer rebuilds lighting.
 function project(x,z){
  const delta=[x-cam.eye[0],-cam.eye[1],z-cam.eye[2]];
  const dot=a=>a.reduce((v,c,i)=>v+c*delta[i],0),depth=Math.max(.1,dot(cam.front));
  const k=cam.zoom*canvas.height/depth;
  return {x:canvas.width/2+dot(cam.right)*k,y:canvas.height/2-dot(cam.up)*k,k};
 }
 function lift(){
  const d=drag,{width,height}=canvas,owner=index+1;
  workers.splice(0).forEach(w=>w.terminate());revision++;clearTimeout(timer);timer=null;
  el('png').disabled=true;
  const layer=()=>Object.assign(document.createElement('canvas'),{width,height});
  d.origin=project(d.ox,d.oz);d.base=layer();d.cut=layer();
  const bg=d.base.getContext('2d'),part=d.cut.getContext('2d');
  const raw=ctx.getImageData(0,0,width,height),cut=part.createImageData(width,height);
  const data=new Uint32Array(raw.data.buffer),fg=new Uint32Array(cut.data.buffer);
  for(let i=0;i<hitMap.length;i++)if(hitMap[i]===owner)fg[i]=data[i];
  part.putImageData(cut,0,0);
  // Leave the source visible as a faint placement guide until hidden surfaces resolve.
  bg.drawImage(canvas,0,0);bg.globalAlpha=.58;bg.globalCompositeOperation='source-atop';
  const tint=layer(),tc=tint.getContext('2d');tc.drawImage(d.cut,0,0);tc.globalCompositeOperation='source-in';tc.fillStyle='#efe7d8';tc.fillRect(0,0,width,height);bg.drawImage(tint,0,0);
  bg.globalAlpha=1;bg.globalCompositeOperation='source-over';
  try{
   const w=new Worker(workerURL),source=hitMap,token=revision;
   w.onmessage=e=>{
    w.terminate();
    if(d!==drag&&!(revision===token+1&&!hitMap&&d.released))return;
    const hole=new Uint32Array(e.data.p.buffer);
    for(let i=0;i<data.length;i++)if(source[i]===owner)data[i]=hole[i];
    bg.putImageData(raw,0,0);preview(d);
   };
   w.postMessage({width,height,start:0,end:height,camera:cam,atlas,mask:hitMap,owner,quality:2,light:num('light'),
    objects:scene(items,el('wall').value,num('floor'),num('light'),num('angle'),num('elevation')).filter(o=>o.owner!==owner)});
  }catch{/* The final render still falls back to the main thread. */}
 }
 function preview(d=drag){
  const f=items[index];
  if(!d?.cut||!f)return;
  const p=project(f.x,f.z),q=d.origin,scale=p.k/q.k;
  ctx.drawImage(d.base,0,0);
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(scale,scale);
  ctx.shadowBlur=16;ctx.shadowColor='#35261066';ctx.shadowOffsetY=8;
  ctx.drawImage(d.cut,-q.x,-q.y);ctx.restore();
  if(d.released)return;
  const overlap=items.some(o=>{if(o===f||o.type===2||f.type===2)return false;
   const [w,h]=bounds(o),[a,b]=bounds(f);return Math.abs(o.x-f.x)<(w+a)/2-.001&&Math.abs(o.z-f.z)<(h+b)/2-.001});
  el('status').textContent=furniture[f.type][0]+'  ·  '+fmt(f.x)+' m / '+fmt(f.z)+' m'+(overlap?'  ·  Superposición':'');
  el('x').value=f.x;el('z').value=f.z;
 }
 canvas.onpointerdown=e=>{
  if(drag||!hitMap||canvas.hidden)return;
  const b=canvas.getBoundingClientRect();
  const x=Math.floor((e.clientX-b.left)*canvas.width/b.width),y=Math.floor((e.clientY-b.top)*canvas.height/b.height);
  const target=hitMap[x+y*canvas.width]-1;
  if(!items[target])return;
  index=target;const f=items[index];
  drag={x:e.clientX,z:e.clientY,ox:f.x,oz:f.z,scale:canvas.height/b.height/project(f.x,f.z).k,id:e.pointerId};
  canvas.setPointerCapture(e.pointerId);inspector();previous=snapshot();
 };
 canvas.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const u=(e.clientX-drag.x)*drag.scale,v=(e.clientY-drag.z)*drag.scale/Math.max(.42,-cam.front[1]);
  if(!drag.moved){if(Math.abs(u)+Math.abs(v)<.025)return;checkpoint();drag.moved=true;lift()}
  fit(Object.assign(items[index],{x:drag.ox+u*cam.right[0]-v*cam.right[2],z:drag.oz+u*cam.right[2]+v*cam.right[0]}));
  preview();
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const moved=drag.moved;drag.released=true;drag=null;if(moved)finish();
 };
 finish();
}
