'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const q=require('./precios');
const pc=require('./equipo');
const {compress,expand}=require('./codec');
const {experiment,sample}=require('./experimento');
const room=require('./casa');
const trace=require('./render');
const naval=require('./marea'),lanes=require('./bastion');
const blank=()=>{};
const v={cost:100,pack:0,delivery:0,fixed:0,qty:1,fee:0,tax:0,discount:0,coupon:0,mode:0,goal:20,round:.01};
test('Margen, recargo y beneficio absoluto son objetivos distintos',()=>{
 assert.equal(q(v).list,125);
 assert.equal(q({...v,mode:1}).list,120);
 assert.equal(q({...v,mode:2,goal:60}).list,160);
});
test('Promociones sucesivas, no aditivas',()=>{
 const r=q({...v,discount:20,coupon:10});
 assert.ok(Math.abs(r.factor-.72)<1e-10);
 assert.ok(r.margin>=20);
});
test('Se rechazan objetivos inviables',()=>{
 assert.throws(()=>q({...v,fee:80}));assert.throws(()=>q({...v,coupon:100}));
});
test('El redondeo cubre los objetivos en 600 escenarios',()=>{
 for(let i=1;i<=600;i++){
  const x={...v,cost:i,fixed:80000,qty:i,discount:i%52,fee:i%11,goal:i%39,round:i%17+1};
  const r=q(x);
  assert.ok(r.margin+1e-7>=x.goal);
  assert.ok(r.minimum<=x.qty);
  assert.equal(r.list%x.round,0);
 }
});
test('Presets sin incompatibilidades detectadas',()=>{
 for(const a of pc.presets)assert.deepEqual(pc.build(a).issues,[]);
});
test('Cantidad de módulos y reemplazo de cotización',()=>{
 const b=pc.build(pc.presets[0],{'2-0':1500},2);
 assert.equal(b.prices[2],3000);
 assert.equal(b.total,b.prices.reduce((x,y)=>x+y));
});
test('Reparación de todos los cruces CPU, placa, RAM, GPU y fuente',()=>{
 let count=0;
 for(let a=0;a<6;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++)for(let d=0;d<4;d++)for(let e=0;e<4;e++){
  const ids=[a,b,c,d,0,e,0];
  assert.equal(pc.build(pc.matchParts(ids)).issues.length,0);count++;
 }
 assert.equal(count,1536);
});
test('El equipo sin gráficos y sin GPU no pasa la validación',()=>{
 assert.ok(pc.build([0,0,0,0,0,0,0]).issues.length);
});
test('El test bilateral da resultados iguales al intercambiar variantes',()=>{
 const a=experiment(6400,448,6300,535),b=experiment(6300,535,6400,448);
 assert.ok(a.pvalue<.01&&a.lo>0);
 assert.equal(a.pvalue,b.pvalue);assert.equal(a.lo,-b.hi);
});
test('Datos imposibles y aproximación insuficiente',()=>{
 assert.throws(()=>experiment(3,4,6,2));assert.equal(experiment(50,1,50,2).valid,false);
});
test('Exigir detectar una mejora más pequeña aumenta la muestra',()=>{
 assert.ok(sample(.1,.01,1.96)>sample(.1,.02,1.96));assert.throws(()=>sample(.96,.1,1.96));
});
test('Huffman conserva entradas UTF-8, un símbolo y los 256 bytes',()=>{
 for(const input of [Buffer.from('¡Hola! שלום 🌎'),Buffer.alloc(2049,78),Uint8Array.from({length:256},(_,i)=>i)]){
  const e=compress(input);
  assert.deepEqual(expand(e.packed),new Uint8Array(input));
  assert.ok(e.bits/input.length+1e-8>=e.entropy);
 }
});
test('Rechaza truncamientos, adulteraciones y archivos vacíos',()=>{
 const b=compress(Buffer.from('texto de prueba')).packed;
 assert.throws(()=>expand(b.slice(1)));assert.throws(()=>expand(b.slice(0,-1)));
 b[8]^=1;assert.throws(()=>expand(b));assert.throws(()=>compress(new Uint8Array()));
});
test('El código es prefijo libre',()=>{
 const {codes}=compress(fs.readFileSync(__filename));
 for(const a of codes.filter(Boolean))for(const b of codes.filter(Boolean))if(a!==b)assert.ok(!a.startsWith(b));
});
test('Los muebles rotados se mantienen dentro de las paredes',()=>{
 for(let i=0;i<10;i++)for(let rot=0;rot<4;rot++){
  const f=room.fit(room.place(i,15,-12,rot)),[w,d]=room.bounds(f);
  assert.ok(Math.abs(f.x)+w/2<=2.801&&Math.abs(f.z)+d/2<=2.001);
 }
});
test('Render completo de los tres espacios, cámara ortonormal y luz variable',()=>{
 const camera=room.cameraFor(24,27,1.24);
 for(const v of [camera.front,camera.right,camera.up])assert.ok(Math.abs(Math.hypot(...v)-1)<1e-8);
 for(const space of room.spaces){
  const render=light=>trace({objects:room.scene(space.map(args=>room.place(...args)),'#eeddcc',0,light,24),width:128,height:84,quality:2,camera,light});
  const day=render(0),night=render(2);
  assert.equal(day.length,128*84*4);
  assert.ok(new Set(day).size>120);
  assert.notDeepEqual(day,night);
 }
});
test('Reciclaje y niveles no duplican la inversión',()=>{
 const s=lanes.initial();lanes.pointer(s,141,124,true,blank);
 s.choice=5;lanes.pointer(s,141,124,true,blank);assert.equal(s.tiles[0].level,2);
 s.choice=6;lanes.pointer(s,141,124,true,blank);assert.equal(s.energy,176);
});
test('Pulso naval tiene alcance y recarga',()=>{
 const s=naval.initial();s.foes=[{x:501,y:290,hp:8},{x:90,y:100,hp:8}];
 naval.activate(s);naval.activate(s);assert.deepEqual(s.foes.map(f=>f.hp),[5,8]);
});
test('Campaña naval completa con rescates y mejoras',()=>{
 const s=naval.initial(),keys=new Set();
 for(let i=0;i<10800&&!s.end;i++){
  if(s.upgrade)naval.improve(s,0);
  const t=s.rafts[0]||{x:512+350*Math.sin(i/130),y:288+178*Math.cos(i/130)};
  naval.pointer(s,t.x,t.y);
  if(s.foes.some(f=>Math.hypot(s.x-f.x,s.y-f.y)<170))naval.activate(s);
  naval.step(s,1/60,keys,blank);
 }
 assert.equal(s.end,'Rescate completado');assert.ok(s.saved>=4);
});
test('Campaña industrial con y sin defensas',()=>{
 for(const active of [false,true]){
  const s=lanes.initial();
  for(let i=0;i<14400&&!s.end;i++){
   if(active&&i%60===0){
    const n=s.tiles.filter(Boolean).length;
    if(n<24)lanes.pointer(s,141+112*Math.floor(n/4),124+119*(n%4),true,blank);
   }
   lanes.step(s,1/60,null,blank);
  }
  assert.equal(s.end,active?'Núcleo a salvo':'Núcleo perdido');
 }
});
test('Los HTML apuntan a recursos locales existentes y sus scripts compilan juntos',()=>{
 for(const file of fs.readdirSync(__dirname).filter(x=>x.endsWith('.html'))){
  const html=fs.readFileSync(__dirname+'/'+file,'utf8');
  const scripts=[...html.matchAll(/<script src="([^"?]+)/g)].map(m=>fs.readFileSync(__dirname+'/'+m[1],'utf8'));
  assert.ok(scripts.length);
  new vm.Script(scripts.join('\n'));
 }
});

test('Corte del gabinete: las 27 opciones se reflejan en sus siete zonas',()=>{
 const tower=require('./tower');
 const labels=['CPU','Mother','RAM','GPU','SSD','PSU','Case'];
 for(const [i,list] of pc.catalog.entries())for(const [j,part] of list.entries()){
  const ids=[...pc.presets[1]];ids[i]=j;
  const svg=tower(pc.build(ids),i,labels);
  assert.equal(svg.match(/data-slot=/g).length,7);
  assert.equal(svg.match(/aria-pressed="true"/g).length,1);
  assert.ok(svg.includes('Editar '+labels[i]+' · '+part[0]+'" aria-pressed="true"'));
  assert.ok(!/undefined|NaN/.test(svg));
 }
 const one=tower(pc.build(pc.presets[0]),2,labels);
 assert.match(one,/Instalar placa/);
 assert.notEqual(one,tower(pc.build(pc.presets[0],{},2),2,labels));
});
test('La selección por píxel coincide entre el render completo y por bandas',()=>{
 const width=180,height=117,pick=new Uint8Array(width*height);
 const data={width,height,quality:1,camera:room.cameraFor(-9,9,1.43),light:0,
 objects:room.scene(room.spaces[0].map(args=>room.place(...args)),'#eee8dc',0,0,-9)};
 trace({...data,pick});
 assert.ok(pick.includes(2)&&pick.includes(3));
 const section=new Uint8Array(width*50);
 trace({...data,start:40,end:90,pick:section});
 assert.deepEqual(section,pick.slice(width*40,width*90));
});

test('El parche del arrastre solo reconstruye los píxeles del objeto movido',()=>{
 const width=160,height=104,pick=new Uint8Array(width*height);
 const opts={width,height,quality:2,light:0,camera:room.cameraFor(-9,9,1.43),
  objects:room.scene(room.spaces[0].map(a=>room.place(...a)),'#eee8dc',0,0,-9)};
 trace({...opts,pick});
 const patch=trace({...opts,objects:opts.objects.filter(o=>o.owner!==3),owner:3,mask:pick});
 assert.ok(pick.includes(3));
 for(let i=0;i<pick.length;i++)assert.equal(patch[4*i+3],pick[i]===3?255:0);
});
for(const id of ['marea','bastion'])test(id+' · sprites durante la partida y coordenadas del atlas',async()=>{
 const calls=[],elements={};
 const g=new Proxy({drawImage:(...args)=>calls.push(args),createRadialGradient:()=>({addColorStop(){}})},{get:(o,key)=>o[key]||blank});
 const ctx=vm.createContext({Image:class{decode(){return Promise.resolve()}},module:{exports:{}},el:key=>elements[key]??={classList:{toggle(){}}}});
 vm.runInContext(fs.readFileSync('arcade.js','utf8'),ctx);
 await vm.runInContext('art60.ready',ctx);
 vm.runInContext(fs.readFileSync(id+'.js','utf8'),ctx);
 const game=ctx.module.exports,s=game.initial();
 if(id==='bastion')for(let j=0;j<5;j++){s.energy=999;s.choice=j;game.pointer(s,141+j*112,124,true,blank)}
 for(let i=0;i<360;i++)game.step(s,1/60,new Set(),blank);
 game.paint(g,s);
 const sprites=calls.filter(c=>c[0].src==='fleet.webp');
 assert.ok(sprites.length>=7);
 for(const [,x,y,w,h,...dest] of calls){
  assert.ok(x>=0&&y>=0&&x+w<=1254&&y+h<=1254);
  assert.ok(dest.every(Number.isFinite));
 }
});
