'use strict';
const units=[
 {name:'Arco',cost:50,hp:5,cool:1.1,power:2,color:'#54e9da'},
 {name:'Escarcha',cost:70,hp:5,cool:1.8,power:1,color:'#83beff'},
 {name:'Reactor',cost:55,hp:4,cool:6,power:0,color:'#ffd777'},
 {name:'Barrera',cost:30,hp:22,cool:0,power:0,color:'#c8aedf'},
 {name:'Mortero',cost:110,hp:6,cool:2.8,power:5,color:'#fd9566'}
];
const lanes={
 id:'bastion',title:'Bastión polar',hint:'Protegé cuatro vías industriales de los drones. Seleccioná una torre y tocá una celda para instalarla.',
 manual:'<p>Empezás con 220 de energía y generás 5 por segundo. Arco dispara al frente. Escarcha frena. Reactor produce energía extra. Barrera absorbe golpes. Mortero daña en área. La flecha roja anuncia la próxima incursión. Tocá una torre con Mejorar para subirla a nivel 2 o 3. Reciclar devuelve la mitad de la inversión. Cada dron que atraviesa el límite consume una vida. Resistís seis oleadas para ganar.</p><small>Teclas 1 a 5 para elegir torre. U mejora, X recicla. Las torres solo disparan hacia la derecha. La partida se pausa al cambiar de pestaña.</small>',
 initial(){return {wave:1,score:0,energy:220,hp:5,time:0,queue:[],waveTime:0,wait:4,foes:[],shots:[],tiles:Array(28).fill(null),choice:0,speed:1,note:'Preparación · colocá tus primeras defensas',seed:321}},
 hud:s=>`Energía ${Math.floor(s.energy)}   ·   Núcleo ${s.hp}/5   ·   Oleada ${s.wave}/6   ·   ${s.score} pts`,
 tools(s,mode,beep){
  el('tools').innerHTML=`<div class="actions">${[...units.map(u=>u.name+' · '+u.cost),'Mejorar','Reciclar'].map((n,i)=>action('tool'+i,n)).join('')}${action('speed','Velocidad ×1')}</div><small id="advice"></small>`;
  for(let i=0;i<7;i++)el('tool'+i).onclick=()=>{s.choice=i;beep(540);s.note=i<5?'Elegí una celda libre.':i===5?'Costo · 75 % del valor inicial por nivel actual.':'Seleccioná una torre para recuperar energía.'};
  el('speed').onclick=()=>{s.speed=3-s.speed;el('speed').textContent='Velocidad ×'+s.speed};
 },
 key(s,k){const i=['Digit1','Digit2','Digit3','Digit4','Digit5','KeyU','KeyX'].indexOf(k);if(i>=0)s.choice=i},
 pointer(s,x,y,down,burst){
  const row=Math.floor((y-65)/119),col=Math.floor((x-85)/112);
  if(row<0||row>3||col<0||col>6)return;
  const index=row*7+col,t=s.tiles[index],u=units[s.choice];
  if(s.choice===6&&t){s.energy+=Math.floor(t.invested/2);s.tiles[index]=null;s.note='Torre reciclada.';return}
  if(s.choice===5&&t){
   const cost=Math.ceil(units[t.kind].cost*.75*t.level);
   if(t.level===3){s.note='Nivel máximo.';return}
   if(s.energy<cost){s.note='Necesitás '+cost+' de energía.';return}
   s.energy-=cost;t.invested+=cost;t.level++;t.max+=units[t.kind].hp;t.hp=t.max;s.note='Nivel '+t.level+' · estructura reparada.';burst(t.x,t.y,'#fbd974');return;
  }
  if(!u||t){s.note=t?'Celda ocupada. Elegí Mejorar o Reciclar.':'Elegí una torre existente.';return}
  if(s.energy<u.cost){s.note='Falta energía para '+u.name+'.';return}
  if(s.foes.some(f=>f.row===row&&Math.abs(f.x-(141+col*112))<46)){s.note='Un dron bloquea esa celda.';return}
  s.energy-=u.cost;
  s.tiles[index]={x:141+col*112,y:124+row*119,row,kind:s.choice,hp:u.hp,max:u.hp,invested:u.cost,level:1,clock:s.choice===2?u.cool:0};
  s.note=u.name+' instalado.';burst(x,y,u.color);
 },
 schedule(s){
  for(let i=0;i<4+s.wave*2;i++){
   s.seed=s.seed*16807%2147483647;
   const boss=s.wave%3===0&&i===3+s.wave*2;
   s.queue.push({row:i<4?(i+s.wave)%4:s.seed%4,kind:boss?3:s.wave>=3&&i%4===0?2:s.wave>=2&&i%3===1?1:0});
  }
 },
 step(s,dt,keys,burst){
  dt*=s.speed;s.time+=dt;s.energy+=dt*5;
  if(!s.queue.length&&!s.foes.length){
   if(s.wait===null){
    if(s.wave===6){s.end='Núcleo a salvo';s.score+=s.hp*100;return}
    s.wait=5;s.wave++;s.energy+=55;s.note='Oleada superada · +55 de energía';
   }
   lanes.schedule(s);
  }
  if(s.queue.length&&(s.wait-=dt)<=0){
   const {row,kind}=s.queue.shift();
   const max=[5,4,12,30][kind]+s.wave;
   s.foes.push({row,kind,x:1000,y:124+119*row,hp:max,max,slow:0,attack:0});
   s.wait=s.queue.length?2.55-s.wave*.2:null;
  }
  for(const t of s.tiles)if(t){
   const u=units[t.kind];
   t.clock-=dt;
   if(t.clock>0||t.kind===3)continue;
   if(t.kind===2){s.energy+=18*t.level;t.clock=u.cool;burst(t.x,t.y,u.color,4);continue}
   let target=null;
   for(const f of s.foes)if(f.row===t.row&&f.x>=t.x&&(!target||f.x<target.x))target=f;
   if(!target)continue;
   s.shots.push({x:t.x+15,y:t.y,row:t.row,power:u.power*t.level,kind:t.kind});
   t.clock=u.cool;
  }
  s.shots=s.shots.filter(b=>{
   b.x+=dt*410;
   const f=s.foes.find(f=>f.row===b.row&&Math.abs(f.x-b.x)<24&&f.hp>0);
   if(!f)return b.x<1030;
   if(b.kind===1)f.slow=2.8;
   if(b.kind===4){for(const other of s.foes)if(Math.hypot(other.x-f.x,other.y-f.y)<=136)other.hp-=b.power}
   else f.hp-=b.power;
   burst(f.x,f.y,units[b.kind].color,b.kind===4?13:3);return false;
  });
  s.foes=s.foes.filter(f=>{
   if(f.hp<=0){s.energy+=10;s.score+=25*(1+f.kind);burst(f.x,f.y,'#ff9468',12);return false}
   const i=s.tiles.findIndex(t=>t&&t.row===f.row&&f.x>=t.x-12&&f.x-t.x<=48);
   f.slow-=dt;f.attack-=dt;
   if(i>=0){
    if(f.attack<=0){s.tiles[i].hp-=f.kind>=2?3:1;f.attack=.85;if(s.tiles[i].hp<=0)s.tiles[i]=null}
   }else f.x-=dt*([42,74,30,23][f.kind]+s.wave*2)*(f.slow>0?.4:1);
   if(f.x<55){s.hp=Math.max(0,s.hp-1);burst(56,f.y,'#ee5961',15);return false}
   return true;
  });
  if(s.hp===0)s.end='Núcleo perdido';
 },
 paint(g,s){
  if(art60.loaded){
  const {field,sprite,glow,shadow,tracer}=art60;
  field(g,true,s.time);
  box(g,0,0,1024,57,'#081629c9');
  label(g,160,30,'BASTIÓN    /    0'+s.wave,18,'#a1ddff');
  label(g,819,30,'RESTAN  '+(s.queue.length+s.foes.length)+'  DRONES',17,'#f5dbad');
  for(let i=0;i<4;i++){
   const y=124+119*i,urgent=s.queue[0]?.row===i;
   box(g,80,y-52,915,104,urgent?'#d771351c':'#04102550',8);
   for(const offset of [-54,54])line(g,75,y+offset,981,y+offset,'#99bbcf55',1);
   for(let j=0;j<7;j++){
    const x=141+112*j;
    if(!s.tiles[i*7+j]){
     g.globalAlpha=.53;sprite(g,6,x,y,83);g.globalAlpha=1;
     line(g,x-7,y,x+7,y,'#a6c0db');line(g,x,y-7,x,y+7,'#a6c0db');
     if(s.hover===i*7+j&&s.choice<5){glow(g,x,y,61,units[s.choice].color);g.globalAlpha=.76;sprite(g,[8,9,10,7,11][s.choice],x,y,82);g.globalAlpha=1}
    }
   }
   if(urgent){glow(g,944,y,60,'#fa5124');box(g,892,y-20,100,40,'#310e0ab3',10);label(g,942,y,'◀  '+Math.ceil(s.wait)+'s',21,'#ffe0b7')}
   glow(g,52,y,40,'#23e5e2');box(g,35,y-34,7,68,'#68fffe',3);label(g,61,y,String(i+1),18);
  }
  for(const t of s.tiles)if(t){
   const {x,y,kind:k}=t,u=units[k];
   shadow(g,x,y,58,44);glow(g,x,y,57,u.color);
   sprite(g,[8,9,10,7,11][k],x,y,[92,94,78,96,103][k]);
   if(k===2)glow(g,x,y,19+6*Math.cos(s.time*4),'#ffd256');
   if([0,1,4].includes(k)&&t.clock>u.cool-.12)glow(g,x+51,y,25,'#fffc9a');
   box(g,x-26,y+40,52,5,'#001523',2);box(g,x-26,y+40,52*t.hp/t.max,5,'#80ffbf',2);
   circle(g,x-33,y-30,11,'#031423');label(g,x-33,y-30,String(t.level),14);
  }
  for(const f of s.foes){
   const {x,y}=f,fy=y+5*Math.sin(s.time*4+x*.02),c=f.slow>0?'#8fe4ff':['#ff7457','#ffc84f','#cd91fa','#ff5376'][f.kind];
   shadow(g,x,y+16,47,22);glow(g,x+26,fy,30,c);
   sprite(g,12+f.kind,x,fy,[65,57,69,94][f.kind]);
   box(g,x-22,fy-39,44,4,'#09182c');box(g,x-22,fy-39,44*f.hp/f.max,4,c);
  }
  for(const b of s.shots)tracer(g,b.x,b.y,26,0,units[b.kind].color,b.kind===4?9:5);
  for(let j=0;j<100;j++)circle(g,(j*237+s.time*13)%1024,(j*89+s.time*(17+j%20))%576,.6+j%3*.5,'#ebfbff77');

  }else{
  box(g,0,0,1024,576,'#0f2033');
  for(let i=0;i<4;i++){
   const y=124+119*i;
   box(g,18,y-54,992,108,i%2?'#172f47':'#193752',12);
   for(const offset of [-27,27])line(g,62,y+offset,1010,y+offset,'#34536d',3);
   for(let j=0;j<7;j++){
    const x=141+112*j;
    box(g,x-52,y-50,104,100,'#294960',10);
    box(g,x-48,y-46,96,92,'#203c52',9);
    line(g,x-7,y,x+7,y,'#517187');line(g,x,y-7,x,y+7,'#517187');
   }
   if(s.queue[0]?.row===i)label(g,956,y,'◀  '+Math.ceil(s.wait)+'s',22,'#ffa694');
   box(g,32,y-40,17,80,'#4bcbb3',7);label(g,62,y,String(i+1),17);
  }
  label(g,168,32,'NÚCLEO    /    0'+s.wave,18,'#90b4ce');
  label(g,758,32,'RESTAN  '+(s.queue.length+s.foes.length)+'  DRONES',17,'#f5dbad');
  for(const t of s.tiles)if(t){
   const {x,y,kind:k}=t,u=units[k];
   circle(g,x,y+6,35,'#0e2538');ring(g,x,y,31,u.color,3);
   if(k===3)for(let i=-1;i<=1;i++)box(g,x-19+i*3,y+i*15-7,39,13,u.color,3);
   else if(k===2){
    for(let j=0;j<6;j++){const a=s.time+j*Math.PI/3;circle(g,x+17*Math.cos(a),y+17*Math.sin(a),6,u.color)}
    circle(g,x,y,8,'white');
   }else{
    box(g,x,y-7,36,14,u.color,3);circle(g,x,y,k===4?22:16,u.color);circle(g,x,y,9,'#14243b');
    if(k===1)ring(g,x,y,23,'#bcdcff',2);
   }
   box(g,x-24,y+39,48*t.hp/t.max,4,'#80ffbf',2);label(g,x-33,y-32,String(t.level),15);
  }
  for(const f of s.foes){
   const {x,y}=f,c=f.slow>0?'#8fe4ff':['#f2896d','#ffc84f','#cd91fa','#ff5376'][f.kind];
   g.save();g.translate(x,y+4*Math.sin(s.time*4+x*.02));
   if(f.kind===3)g.scale(1.38,1.38);
   for(const sign of [-1,1]){line(g,-12,0,15,sign*22,c,7);box(g,-5,sign*22-4,29,8,c,4)}
   poly(g,[[-26,0],[-6,-17],[16,-12],[22,0],[16,12],[-6,17]],c);
   circle(g,-6,0,10,'#122639');circle(g,-8,0,5,'white');g.restore();
   box(g,x-22,y-39,44*f.hp/f.max,4,c);
  }
  for(const b of s.shots)circle(g,b.x,b.y,b.kind===4?9:5,units[b.kind].color);
  }
  for(let i=0;i<7;i++)el('tool'+i).classList.toggle('active',s.choice===i);
  if(el('advice').textContent!==s.note)el('advice').textContent=s.note;
 }
};
if(typeof module!=='undefined')module.exports=lanes;else new Arcade(lanes);
