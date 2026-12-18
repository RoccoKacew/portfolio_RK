'use strict';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const furniture=[
 ['Sofá',2.25,.91,'#c4aa8f'],['Mesa baja',1.18,.65,'#885e46'],['Alfombra',2.8,1.95,'#b67554'],
 ['Cama',1.75,2.15,'#a9b9b2'],['Biblioteca',1.4,.36,'#98664a'],['Planta',.52,.52,'#397456'],
 ['Lámpara',.46,.46,'#ffdfac'],['Escritorio',1.55,.7,'#b07c51'],['Butaca',.9,.9,'#637a75'],['Mueble TV',1.9,.44,'#aa835e']
];
const place=(type,x,z,rot=0)=>({type,x,z,rot,color:furniture[type][3]});
const spaces=[
 [[2,0,.4],[0,-.55,-1.4],[1,-.3,.23],[8,1.8,.3,1],[5,-2.12,-1.45],[6,1.12,-1.58],[4,2.5,-1.15,1]],
 [[2,0,.7],[3,-.55,-.65],[1,1.1,-1.35],[6,1.97,-1.5],[5,-2,.75],[4,2.45,.5,1]],
 [[7,-.35,-1.4],[8,-.38,-.45,2],[4,2.46,-.8,1],[5,1.25,-1.4],[6,-1.9,-1.55],[2,0,.2]]
];
function cameraFor(angle,elevation,zoom){
 const a=angle*Math.PI/180,b=elevation*Math.PI/180,c=Math.cos,s=Math.sin;
 const front=[-s(a)*c(b),-s(b),-c(a)*c(b)],right=[c(a),0,-s(a)],up=[-s(a)*s(b),c(b),-c(a)*s(b)];
 return {eye:front.map((v,i)=>(i===1?.84:0)-v*8),front,right,up,zoom};
}
function bounds(f){
 const [,w,d]=furniture[f.type];return f.rot%2?[d,w]:[w,d];
}
function fit(f){
 const [w,d]=bounds(f);f.x=clamp(f.x,-2.8+w/2,2.8-w/2);f.z=clamp(f.z,-2+d/2,2-d/2);return f;
}
function scene(items,wall,floor,light,angle){
 const objs=[];
 function add(x,y,z,w,h,d,color,mat='',ball=false){
  objs.push({center:[x,y,z],r:[w/2,h/2,d/2],color,mat,ball});
 }
 const oak='#a6744c',ivory='#eee9df',metal='#353432';
 add(0,-.085,0,5.8,.17,4.18,floor===0?'#c99b72':floor===1?'#837369':'#dfdcd2',floor===2?'tile':'floor');
 // Back wall with real window opening, mullions and evening glass.
 add(.82,1.4,-2.06,4.12,2.8,.12,wall);
 add(-2.67,1.4,-2.06,.42,2.8,.12,wall);
 add(-1.85,.43,-2.06,1.24,.86,.12,wall);
 add(-1.85,2.62,-2.06,1.24,.36,.12,wall);
 add(-1.85,1.65,-2.11,1.24,1.59,.03,light===2?'#203955':'#ceefff','light');
 for(const x of [-2.48,-1.85,-1.22])add(x,1.65,-1.99,.046,1.63,.075,ivory);
 for(const y of [.86,1.65,2.44])add(-1.85,y,-1.99,1.31,.045,.08,ivory);
 add(-1.85,.84,-1.923,1.45,.06,.25,ivory);
 for(const side of [-1,1]){
  if(angle*side>4)continue;
  add(2.87*side,1.4,0,.14,2.8,4,wall);
  add(2.78*side,.064,0,.04,.128,4,ivory);
 }
 add(0,.06,-1.975,5.6,.12,.046,ivory);
 for(const x of [-.54,.35,1.24]){
  add(x,1.72,-1.96,.68,.95,.045,metal);
  add(x,1.72,-1.93,.62,.89,.026,ivory);
  add(x,1.82,-1.91,.41,.4,.02,x<0?'#ba6448':x<1?'#3b645c':'#ddab5c','',true);
  add(x,1.51,-1.896,.5,.21,.02,'#28485b');
 }
 for(const f of items){
  const {x,z,type:t,color:c,rot}=f,[,W,D]=furniture[t];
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
   part(-W*.22,.675,-.14,.41,.42,.22,ivory,'cloth',true);
   if(t===0)part(.55,.67,-.13,.45,.4,.25,'#a4573c','cloth',true);
  }
  if(t===1||t===7){
   const h=t===1?.38:.77;legs(h);part(0,h,0,W,.07,D,c,'wood');
   part(-.18,h+.06,.05,.28,.05,.21,'#3f636b');
   part(-.17,h+.095,.05,.26,.02,.2,ivory);
   if(t===7){part(.23,1,-.16,.06,.5,.05,metal);part(.23,1.23,-.16,.83,.46,.06,metal);part(.23,1.23,-.12,.785,.41,.025,'#7293a1','light')}
  }
  if(t===2){
   part(0,.014,0,W,.028,D,c);
   for(const s of [-1,1])for(let j=0;j<3;j++)part(s*(W/2-.08-j*.044),.029,0,.015,.003,D-.03,ivory);
  }
  if(t===3){
   part(0,.19,0,W,.34,D,oak,'wood');part(0,.54,-1,W,1.08,.13,c);
   part(0,.424,0,W-.02,.22,D-.09,ivory);part(0,.56,.24,W+.05,.18,1.67,c);
   part(0,.66,.69,W+.065,.06,.36,'#d0a273');
   for(const sign of [-1,1])part(.41*sign,.64,-.71,.78,.25,.47,ivory,'cloth',true);
  }
  if(t===4){
   for(const side of [-1,1])part(side*.68,1,0,.046,2,D,c,'wood');
   for(let j=0;j<=5;j++){
    part(0,.04+j*.39,0,1.36,.045,D,c,'wood');
    if(j<5)for(let k=0;k<9;k++){const h=.17+.12*Math.abs(Math.sin(10*k+j));part((j%2?.04:-.61)+k*.07,.063+j*.39+h/2,.018,.064,h,.25,[ivory,'#34495a','#b96344','#b7b89c'][k%4])}
   }
  }
  if(t===5){
   part(0,.25,0,.41,.51,.41,'#bc7550','',true);
   part(0,.91,0,.045,1.1,.045,oak,'wood');
   for(let j=0;j<28;j++){const a=j*2.4;part(.20*Math.sin(a),.61+j*.033,.20*Math.cos(a),.26+.16*Math.abs(Math.sin(a)),.115,.26+.15*Math.abs(Math.cos(a)),j%2?c:'#548559','',true)}
  }
  if(t===6){part(0,.05,0,.37,.07,.37,metal);part(0,.78,0,.03,1.55,.03,metal);part(0,1.56,0,.46,.42,.46,c,'light',true)}
  if(t===9){legs(.16);part(0,.33,0,W,.4,D,c,'wood');part(0,1.06,0,1.42,.82,.08,metal);part(0,1.06,.05,1.37,.77,.025,'#243951')}
 }
 return objs;
}
if(typeof module!=='undefined')module.exports={scene,fit,spaces,place,bounds,cameraFor};
else {
 let items=spaces[0].map(a=>place(...a)),index=1,undo=[],worker,timer,drag,cam,room=0;
 const slider=(id,label,a,b,v,step=1)=>`<label>${label}<input type="range" id="${id}" min="${a}" max="${b}" value="${v}" step="${step}"></label>`;
 lab.innerHTML=`<div class="split wide"><div class="stack">
 <canvas id="room" width="800" height="520" aria-label="Habitación tridimensional"></canvas>
 <div class="row"><small id="status" role="status"></small><div class="actions">${action('hq','Render HD',true)}${action('png','Descargar PNG')}</div></div>
 <div id="collision"></div>
 ${panel('Cámara y luz',`<div class="two">${slider('angle','Giro',-58,58,24)}${slider('elevation','Altura',10,86,27)}${slider('zoom','Zoom',.7,2.1,1.24,.02)}${options('light','Iluminación',['Día','Atardecer','Noche'])}</div><small>Arrastrá un mueble por su base o usá sus coordenadas. El primer pase prioriza velocidad. El render HD calcula sombras suaves y oclusión ambiental.</small>`)}
 </div><div class="stack">
 ${panel('Ambiente · 5,6 × 4 m',`${options('space','Plantilla',['Living','Dormitorio','Estudio'])}<div class="two"><label>Pared<input type="color" id="wall" value="#eee8dc"></label>${options('floor','Piso',['Roble','Nogal','Baldosa'])}</div><div class="actions">${action('save','Guardar diseño')}${action('load','Recuperar')}</div><small id="message">El diseño guardado queda en este navegador.</small>`)}
 ${panel('Mobiliario',`${options('type','Catálogo',furniture.map(x=>x[0]))}<div class="actions">${action('add','Añadir',true)}${action('undo','Deshacer')}</div><div id="selected"></div>`)}
 </div></div>`;
 const canvas=el('room'),ctx=canvas.getContext('2d');
 const workerURL=URL.createObjectURL(new Blob([trace.toString()+';onmessage=e=>{const p=trace(e.data);postMessage(p,[p.buffer])}'],{type:'text/javascript'}));
 function pass(width,quality){
  const height=Math.round(width*.65);
  const data={width,height,camera:cam,objects:scene(items,el('wall').value,num('floor'),num('light'),num('angle')),quality,light:num('light')};
  const show=p=>{
   canvas.width=width;canvas.height=height;ctx.putImageData(new ImageData(p,width,height),0,0);
   el('status').textContent=quality===1?'Vista rápida':width+' × '+height+' · '+quality+' muestras por píxel';
   el('png').disabled=false;
   if(quality===1&&!drag)timer=setTimeout(()=>pass(800,4),260);
  };
  worker?.terminate();
  try{
   worker=new Worker(workerURL);
   worker.onmessage=e=>show(e.data);
   worker.onerror=()=>{worker.terminate();show(trace(data))};
   worker.postMessage(data);
  }catch{show(trace(data))}
 }
 function draw(hd=false){
  clearTimeout(timer);timer=null;
  cam=cameraFor(num('angle'),num('elevation'),num('zoom'));
  el('status').textContent=hd?'Calculando luz HD…':'Actualizando escena…';
  el('png').disabled=true;
  let conflicts=[];
  for(const [i,a] of items.entries())for(const b of items.slice(i+1)){
   if([a.type,b.type].includes(2))continue;
   const [w,d]=bounds(a),[u,v]=bounds(b);
   if(Math.abs(a.x-b.x)<(w+u)/2-.001&&Math.abs(a.z-b.z)<(d+v)/2-.001)conflicts.push(furniture[a.type][0]+' / '+furniture[b.type][0]);
  }
  el('collision').innerHTML=conflicts.length?`<p class="callout warn">Revisá la superposición en planta · ${conflicts.slice(0,3).join(', ')}</p>`:'';
  pass(hd?1440:320,hd?10:1);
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
 const controls=['angle','elevation','zoom','wall','floor','light','space'];
 const snapshot=()=>({items:structuredClone(items),index,values:controls.map(n=>el(n).value)});
 function restore(s){items=s.items;index=s.index;controls.forEach((n,i)=>el(n).value=s.values[i]);room=num('space')}
 let previous=snapshot();
 function checkpoint(){undo.push(previous);if(undo.length>40)undo.shift();el('undo').disabled=false}
 function finish(){previous=snapshot();inspector();draw()}
 lab.onchange=e=>{
  const id=e.target.id;
  if(id==='type')return;
  if(id==='item'){index=num(id);inspector();previous=snapshot();return}
  checkpoint();
  if(id==='space'){room=num(id);items=spaces[room].map(a=>place(...a));index=0}
  finish();
 };
 lab.oninput=e=>{
  const id=e.target.id,f=items[index];
  if(e.target.tagName==='SELECT')return;
  if(id==='paint')f.color=el(id).value;
  if(id==='x'||id==='z'){f[id]=num(id);fit(f)}
  clearTimeout(timer);timer=setTimeout(()=>draw(),60);
 };
 lab.onclick=e=>{
  const id=e.target.id;
  if(e.target.tagName!=='BUTTON')return;
  if(id==='hq')return draw(true);
  if(id==='png'){const link=document.createElement('a');link.href=canvas.toDataURL();link.download='ambiente.png';link.click();return}
  if(id==='save'){el('message').textContent=stash('space',snapshot())?'Diseño guardado.':'No se pudo guardar.';return}
  if(id==='undo'){if(undo.length)restore(undo.pop());finish();return}
  if(id==='add'&&items.length>=26){el('message').textContent='Máximo de 26 objetos.';return}
  if(id==='load'&&!read('space',null)){el('message').textContent='Todavía no hay un diseño guardado.';return}
  checkpoint();
  if(id==='load')restore(read('space',null));
  if(id==='add'){items.push(place(num('type'),0,0));index=items.length-1}
  if(id==='rotate'){const f=items[index];f.rot=(f.rot+1)%4;fit(f)}
  if(id==='del'){items.splice(index,1);index=Math.max(0,index-1)}
  finish();
 };
 function floorPoint(e){
  const b=canvas.getBoundingClientRect(),u=(e.clientX-b.left-b.width/2)/b.height/cam.zoom,v=(b.top+b.height/2-e.clientY)/b.height/cam.zoom;
  const dir=cam.front.map((t,i)=>t+u*cam.right[i]+v*cam.up[i]);
  return [0,2].map(i=>cam.eye[i]-cam.eye[1]*dir[i]/dir[1]);
 }
 canvas.onpointerdown=e=>{
  const [x,z]=floorPoint(e);
  const matches=items.map((f,i)=>({f,i})).filter(({f})=>{const [w,d]=bounds(f);return Math.abs(x-f.x)<=w/2&&Math.abs(z-f.z)<=d/2});
  const m=matches.reverse().find(({f})=>f.type!==2)||matches[0];
  if(!m)return;
  checkpoint();index=m.i;drag=[m.f.x-x,m.f.z-z];canvas.setPointerCapture(e.pointerId);inspector();
 };
 canvas.onpointermove=e=>{
  if(!drag)return;
  const [x,z]=floorPoint(e);fit(Object.assign(items[index],{x:x+drag[0],z:z+drag[1]}));
  if(!timer)timer=setTimeout(()=>{timer=null;draw()},95);
 };
 canvas.onpointerup=canvas.onpointercancel=()=>{if(drag){drag=null;finish()}};
 finish();
}
