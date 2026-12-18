'use strict';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const reefs=[[260,167,52],[706,410,63],[820,129,35],[390,474,28]];
const naval={
 id:'marea',title:'Marea de cobre',drag:true,
 hint:'Rescatá las balsas amarillas y sobreviví a cinco oleadas. El cañón apunta solo.',
 manual:'<p>Arrastrá sobre el mar para fijar rumbo o usá WASD y las flechas. El cañón dispara al rival más cercano dentro de alcance. Evitá los proyectiles rojos y rodeá los islotes. Usá el pulso (E) para despejar disparos y dañar enemigos próximos. Cada balsa repara el casco y da 40 puntos. Al terminar cada oleada elegí una mejora. Ganás al superar la quinta y rescatar cuatro balsas.</p>',
 initial(){return {x:500,y:290,angle:0,target:null,hp:100,max:100,score:0,wave:1,left:5,spawn:1,gun:0,rate:.41,range:325,shield:0,pulse:0,ring:0,time:0,foes:[],shots:[],trail:[],rafts:[{x:130,y:350},{x:914,y:232}],saved:0,seed:870,upgrade:false}},
 hud:s=>`Casco ${Math.ceil(s.hp)} / ${s.max}   ·   Oleada ${s.wave}/5   ·   Rescates ${s.saved}/4   ·   ${s.score} pts`,
 pointer(s,x,y){s.target={x,y}},
 key(s,k){if(k==='KeyE')naval.activate(s)},
 activate(s){if(s.pulse<=0&&!s.upgrade){s.pulse=7;s.ring=.45;s.shots=s.shots.filter(b=>!b.hostile||distance(s,b)>200);for(const f of s.foes)if(distance(s,f)<=200)f.hp-=3}},
 improve(s,i){
  if(!s.upgrade)return;
  if(i===0)s.rate*=.77;
  if(i===1){s.max+=30;s.hp=s.max}
  if(i===2)s.range+=100;
  s.wave++;s.upgrade=false;s.left=s.wave*3+2;s.spawn=.8;
  s.rafts.push({x:s.wave%2?124:892,y:s.wave%2?85:488});
 },
 tools(s,mode,beep){
  el('tools').innerHTML=`<div class="actions">${action('pulse','Pulso · E',true)}<small id="order"></small></div><div class="actions" id="perks" hidden>${['Cadencia +30 %','Reparar y reforzar','Alcance +100'].map((v,i)=>action('perk'+i,v)).join('')}</div>`;
  el('pulse').onclick=()=>{if(mode()==='play'){naval.activate(s);beep(210)}};
  for(let i=0;i<3;i++)el('perk'+i).onclick=()=>{if(mode()==='play')naval.improve(s,i)};
 },
 step(s,dt,keys,burst){
  if(s.upgrade)return;
  s.time+=dt;
  const rnd=()=>((s.seed=Math.imul(1664525,s.seed)+1013904223>>>0)/4294967296);
  for(const n of ['pulse','ring','spawn','gun','shield'])s[n]-=dt;
  let dx=+(keys.has('ArrowRight')||keys.has('KeyD'))-+(keys.has('ArrowLeft')||keys.has('KeyA'));
  let dy=+(keys.has('ArrowDown')||keys.has('KeyS'))-+(keys.has('ArrowUp')||keys.has('KeyW'));
  if(dx||dy)s.target=null;
  if(s.target){dx=s.target.x-s.x;dy=s.target.y-s.y;if(Math.hypot(dx,dy)<4){s.target=null;dx=dy=0}}
  function advance(o,a,speed,r){
   o.x+=Math.cos(a)*speed*dt;o.y+=Math.sin(a)*speed*dt;
   for(const [x,y,size] of reefs){
    const t=Math.atan2(o.y-y,o.x-x);
    if(Math.hypot(x-o.x,y-o.y)<size+r){o.x=x+Math.cos(t)*(size+r);o.y=y+Math.sin(t)*(size+r)}
   }
   o.x=Math.min(1024-r,Math.max(r,o.x));o.y=Math.min(576-r,Math.max(r,o.y));
  }
  if(dx||dy){
   s.angle=Math.atan2(dy,dx);advance(s,s.angle,212,17);
   s.trail.push([s.x,s.y]);if(s.trail.length>23)s.trail.shift();
  }else s.trail.shift();
  if(s.left&&s.spawn<=0){
   const side=Math.floor(rnd()*4),heavy=s.left===1&&s.wave>=3;
   s.foes.push({x:side<2?20+984*side:20+rnd()*984,y:side>=2?20+536*(side-2):20+rnd()*536,hp:heavy?9:2+Math.floor(s.wave/4),gun:.75+rnd(),heavy,angle:0});
   s.spawn=1.85-.19*s.wave;s.left--;
  }
  function shoot(o,a,hostile){
   const speed=hostile?128+13*s.wave:515;
   s.shots.push({x:o.x,y:o.y,dx:speed*Math.cos(a),dy:speed*Math.sin(a),hostile,life:hostile?4:1.4});
  }
  let target=null,best=s.range;
  for(const f of s.foes){
   const d=distance(f,s),a=Math.atan2(s.y-f.y,s.x-f.x);
   f.angle=a;
   if(d<best){target=f;best=d}
   advance(f,a+(d<165?1.38:0),f.heavy?47:60+s.wave*8,16);
   if((f.gun-=dt)<=0&&d<465){
    shoot(f,a,true);if(f.heavy){shoot(f,a+.24,true);shoot(f,a-.24,true)}
    f.gun=2.5-.15*s.wave;
   }
  }
  if(target&&s.gun<=0){shoot(s,Math.atan2(target.y-s.y,target.x-s.x),false);s.gun=s.rate}
  for(const b of s.shots){
   b.x+=b.dx*dt;b.y+=b.dy*dt;b.life-=dt;
   if(b.hostile&&distance(b,s)<22){
    b.life=0;if(s.shield<=0){s.hp=Math.max(0,s.hp-12);s.shield=.64;burst(s.x,s.y,'#ff9f60')}
   }
   if(!b.hostile)for(const f of s.foes)if(distance(f,b)<(f.heavy?28:19)){f.hp--;b.life=0;burst(b.x,b.y,'#ffdc85',3);break}
  }
  s.shots=s.shots.filter(b=>b.life>0&&b.x>0&&b.x<1024&&b.y>0&&b.y<576);
  s.foes=s.foes.filter(f=>{if(f.hp>0)return true;s.score+=f.heavy?100:20;burst(f.x,f.y,'#ff984f',17);return false});
  s.rafts=s.rafts.filter(r=>{if(distance(s,r)>36)return true;s.saved++;s.hp=Math.min(s.max,s.hp+25);s.score+=40;burst(r.x,r.y,'#ffec84',13);return false});
  if(!s.hp)s.end='Casco destruido';
  else if(!s.left&&!s.foes.length){
   s.shots=[];
   if(s.wave<5){s.upgrade=true;s.target=null}
   else if(s.saved>=4)s.end='Rescate completado';
  }
 },
 paint(g,s){
  if(art60.loaded){
  const {sprite,field,shadow,glow,tracer}=art60,t=s.time;
  field(g,false,t);
  reefs.forEach(([x,y,r],i)=>{
   glow(g,x,y,1.54*r,'#56dfc3');
   for(let n=0;n<2;n++){
    const q=(t*.45+n*.5)%1;
    g.globalAlpha=.38*(1-q);ring(g,x,y,r*(1+q*.32),'#aaffff',2);g.globalAlpha=1;
   }
   sprite(g,4+i%2,x,y,r*2.24,i*1.8);
  });
  for(const r of s.rafts){
   const q=t%1;glow(g,r.x,r.y,39,'#ffbf32');
   g.globalAlpha=1-q;ring(g,r.x,r.y,22+q*14,'#fff3a0',2);g.globalAlpha=1;
   sprite(g,3,r.x,r.y+2*Math.sin(t*3),36,t*.12);
  }
  if(s.target){ring(g,s.target.x,s.target.y,11,'#cafaff',2);g.setLineDash([4,6]);line(g,s.x,s.y,s.target.x,s.target.y,'#def7fd99');g.setLineDash([])}
  function ship(o,own){
   const size=o.heavy?86:own?67:57;
   shadow(g,o.x,o.y,size*.61,size*.41);
   g.save();g.translate(o.x,o.y);g.rotate(o.angle);
   if(!own||s.trail.length)for(let i=0;i<40;i++){
    const q=(i*.17+t*1.5)%1;
    g.globalAlpha=.62*(1-q);
    circle(g,-size*.32-q*56,Math.sin(i*14)*(7+q*14)+(i%2?1:-1)*(3+q*7),1+q*3,'#d4ffff');
   }
   g.restore();
   sprite(g,own?0:o.heavy?2:1,o.x,o.y,size,o.angle);
   if(own){
    g.save();g.translate(o.x,o.y);g.rotate(o.angle);
    poly(g,[[42,0],[34,-5],[34,5]],'#83ffe4');g.restore();
    box(g,o.x-22,o.y+23,44,5,'#092235',2);box(g,o.x-22,o.y+23,44*s.hp/s.max,5,s.hp>30?'#5cffcc':'#ff6445',2);
   }else{glow(g,o.x,o.y-19,10,'#ff462d');circle(g,o.x,o.y-19,3,'#ff624c')}
  }
  for(const f of s.foes)ship(f,false);
  ship(s,true);
  if(s.shield>0)ring(g,s.x,s.y,32,'#e9fbff',2);
  if(s.ring>0){const r=200*(1-s.ring/.45);ring(g,s.x,s.y,r,'#8dfff1',5);ring(g,s.x,s.y,r*.86,'#8dfff166',11)}
  for(const b of s.shots)tracer(g,b.x,b.y,b.dx*.047,b.dy*.047,b.hostile?'#ff4928':'#55fffc',b.hostile?6:4);
  if(s.upgrade){box(g,255,20,514,48,'#021a29e8',18);label(g,512,45,'Sector despejado · elegí una mejora abajo',20)}

  }else{
  const ocean=g.createLinearGradient(0,0,940,576);
  ocean.addColorStop(0,'#114865');ocean.addColorStop(.55,'#126b7c');ocean.addColorStop(1,'#102f54');
  box(g,0,0,1024,576,ocean);
  for(let i=0;i<240;i++){
   const x=(i*173+s.time*14)%1060-28,y=(i*113)%576+Math.sin(i+s.time)*4;
   line(g,x,y,x+9+i%21,y-2,'#a9ebed25',2);
  }
  for(const [x,y,r] of reefs){
   for(const [scale,c] of [[1.55,'#41b3b35c'],[1.25,'#6bd1bf'],[1.06,'#edce8c'],[.87,'#41795b'],[.63,'#276955']])circle(g,x,y,r*scale,c);
   for(let i=0;i<9;i++)circle(g,x+.51*r*Math.sin(i*4),y+.58*r*Math.cos(i*5),r*.21,i%2?'#579559':'#85ac65');
  }
  for(const r of s.rafts){
   ring(g,r.x,r.y,23+Math.sin(4*s.time)*3,'#ffe8a199',2);
   for(let i=-1;i<=1;i++)box(g,r.x+i*8-3,r.y-11,7,22,'#ffce44',3);
   line(g,r.x-12,r.y+4,r.x+12,r.y+4,'#8c4b29',3);
  }
  s.trail.forEach(([x,y],i)=>circle(g,x,y,13-i*.38,'#deffff35'));
  if(s.target){ring(g,s.target.x,s.target.y,11,'#cafaff',2);line(g,s.x,s.y,s.target.x,s.target.y,'#def7fd66')}
  function ship(o,own){
   g.save();g.translate(o.x,o.y);g.rotate(o.angle);if(o.heavy)g.scale(1.45,1.45);
   poly(g,[[-20,-12],[9,-11],[25,0],[9,11],[-20,12]],own?'#f5f4dd':'#ed7855');
   box(g,-16,-8,24,16,own?'#2e91a4':'#903947',4);
   box(g,-11,-6,9,12,'#192f42',2);circle(g,6,0,5,'#ffdb82');line(g,6,0,19,0,'#293744',3);
   g.restore();
  }
  for(const f of s.foes)ship(f,false);
  ship(s,true);
  if(s.shield>0)ring(g,s.x,s.y,32,'white',2);
  if(s.ring>0)ring(g,s.x,s.y,200*(1-s.ring/.45),'#8dfff1',5);
  for(const b of s.shots){circle(g,b.x,b.y,8,b.hostile?'#ff442d60':'#85fff860');circle(g,b.x,b.y,4.5,b.hostile?'#ff7850':'#edffff')}
  if(s.upgrade)label(g,512,45,'Sector despejado · elegí una mejora abajo',23);
  }
  el('perks').hidden=!s.upgrade;
  el('pulse').disabled=s.pulse>0||s.upgrade;
  const pulseLabel=s.pulse>0?'Recarga · '+Math.ceil(s.pulse)+' s':'Pulso · E';
  if(el('pulse').textContent!==pulseLabel)el('pulse').textContent=pulseLabel;
  const orderLabel=s.upgrade?'Elegí una mejora para continuar.':s.left+s.foes.length?'Restan '+(s.left+s.foes.length)+' barcos · alcance '+s.range:'Recogé las balsas restantes.';
  if(el('order').textContent!==orderLabel)el('order').textContent=orderLabel;
 }
};
if(typeof module!=='undefined')module.exports=naval;else new Arcade(naval);
