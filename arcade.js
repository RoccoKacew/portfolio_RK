'use strict';

// Bounds in the original transparent atlas. Center of rotation is independent of the weapon length.
const art60=(()=>{
 const sprites=new Image(),terrain=new Image();
 sprites.src='fleet.webp';terrain.src='terrain.webp';
 const boxes=[
 [9,81,299,167],[329,86,286,152],[624,87,314,162],[966,44,252,247],
 [6,320,311,305],[323,318,302,302],[635,319,293,301],[934,374,320,195],
 [3,631,306,280,123],[316,632,312,277,119],[630,635,258,275],[900,633,354,275,121],
 [23,975,219,188],[312,937,269,262],[620,934,282,275],[911,919,338,305]];
 let loaded=false;
 // Cache downsampled sprites and native-size backgrounds once per game.
 const tiles=[],scenes=[];
 function prepare(){
  if(typeof document==='undefined')return;
  function bake(source,x,y,w,h,width,height){
   const layer=Object.assign(document.createElement('canvas'),{width,height});
   const context=layer.getContext('2d');context.imageSmoothingQuality='high';
   context.drawImage(source,x,y,w,h,0,0,width,height);
   return layer;
  }
  for(const [x,y,w,h] of boxes){
   const width=Math.min(w,200);
   tiles.push(bake(sprites,x,y,w,h,width,Math.round(width*h/w)));
  }
  scenes.push(bake(terrain,0,3,1254,621,1036,584),bake(terrain,0,630,1254,621,1024,576));
 }
 const ready=Promise.all([sprites.decode(),terrain.decode()]).then(()=>{prepare();return loaded=true}).catch(()=>false);
 function sprite(g,i,x,y,w,a=0){
  const [sx,sy,sw,sh,anchor=sw/2]=boxes[i],scale=w/sw;
  g.save();g.translate(x,y);g.rotate(a);
  if(tiles[i])g.drawImage(tiles[i],-anchor*scale,-sh*scale/2,w,sh*scale);
  else g.drawImage(sprites,sx,sy,sw,sh,-anchor*scale,-sh*scale/2,w,sh*scale);
  g.restore();
 }
 function field(g,ice,t){
  const layer=scenes[Number(ice)];
  if(!layer){g.drawImage(terrain,0,ice?630:3,1254,621,0,0,1024,576);return}
  if(ice){g.drawImage(layer,0,0);return}
  // One slow drift and a second translucent swell in place of per-strip resampling.
  const dx=5*Math.sin(t*.63),dy=3*Math.cos(t*.82);
  g.drawImage(layer,-6+dx,-4+dy);
  g.globalAlpha=.17;g.drawImage(layer,-6-dx,-4-dy);g.globalAlpha=1;
 }
 function glow(g,x,y,r,c){
  const shade=g.createRadialGradient(x,y,0,x,y,r);
  shade.addColorStop(0,c+'af');shade.addColorStop(1,c+'00');circle(g,x,y,r,shade);
 }
 function shadow(g,x,y,w,h){
  g.save();g.translate(x+3,y+6);g.scale(1,h/w);glow(g,0,0,w,'#000610');g.restore();
 }
 function tracer(g,x,y,dx,dy,c,r){
  glow(g,x,y,r*3,c);line(g,x-dx,y-dy,x,y,c,r*.75);circle(g,x,y,r,c);circle(g,x,y,r*.55,'#ffffff');
 }
 return {sprite,field,glow,shadow,tracer,ready,get loaded(){return loaded}};
})();


// Fixed time steps separate the simulation clock from the screen refresh rate.
class Arcade {
 constructor(game){
  const {title,hint,id}=game;
  lab.innerHTML=`<div class="gamebar"><b id="hud"></b>${action('sound','Audio · off')+action('pause','Pausa')+action('restart','Reiniciar')}</div>
   <div class="stage"><canvas width="1024" height="576" id="screen" aria-label="${title}"></canvas>
   <div id="cover"><h2 id="caption">${title}</h2><p id="message">${hint}</p>${action('start','Jugar',true)}</div></div>
   <div id="tools"></div><div class="row"><small id="record"></small><small>Espacio · pausa automática al cambiar de pestaña</small></div>
   ${panel('Cómo jugar',game.manual)}`;
  const canvas=el('screen'),g=canvas.getContext('2d');
  const ratio=Math.min(1.75,Math.max(1,devicePixelRatio*canvas.clientWidth/1024));
  canvas.width=Math.round(1024*ratio);canvas.height=Math.round(576*ratio);
  g.scale(canvas.width/1024,canvas.height/576);g.imageSmoothingQuality='low';
  g.textAlign='center';g.textBaseline='middle';
  const keys=new Set();
  let mode='ready',state,previous=0,acc=0,fx=[],audio,on=false;
  const record=()=>el('record').textContent='Mejor puntaje local · '+read(id,0);
  function beep(hz=380){
   if(!on||!audio)return;
   const o=audio.createOscillator(),v=audio.createGain();
   o.type='sine';o.frequency.value=hz;v.gain.value=.055;
   v.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.13);
   o.connect(v);v.connect(audio.destination);o.start();o.stop(audio.currentTime+.14);
  }
  const burst=(x,y,color,n=8)=>{
   for(let i=0;i<n&&fx.length<160;i++)fx.push({x,y,color,dx:Math.random()*180-90,dy:Math.random()*180-90,t:.46});
   beep(n>10?125:590);
  };
  function overlay(caption,body,button){
   el('caption').textContent=caption;el('message').textContent=body;el('start').textContent=button;el('cover').hidden=false;
  }
  function reset(){
   state=game.initial();fx=[];keys.clear();acc=0;game.tools(state,()=>mode,beep);record();paint();
  }
  function pause(){
   if(mode==='play'){
    mode='pause';keys.clear();el('pause').textContent='Seguir';overlay('En pausa',game.hint,'Continuar');
   }else if(mode==='pause')start();
  }
  function start(){
   if(el('start').disabled)return;
   if(mode==='end')reset();
   document.body.classList.add('playing');
   el('lab').scrollIntoView({block:'start'});
   mode='play';el('cover').hidden=true;el('pause').textContent='Pausa';previous=performance.now();beep();
  }
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  function paint(){
   g.save();
   const shake=fx.length>12&&!reduce.matches?Math.min(2.5,fx.length/15):0;
   if(shake)g.translate(Math.sin(state.time*90)*shake,Math.cos(state.time*117)*shake);
   game.paint(g,state);
   for(const p of fx){g.globalAlpha=p.t*2;circle(g,p.x,p.y,p.t*9,p.color)}
   g.restore();
   const hud=game.hud(state);
   if(el('hud').textContent!==hud)el('hud').textContent=hud;
  }
  function frame(t){
   if(mode==='play'){
    acc+=Math.min(.5,Math.max(0,t-previous)/1000);
    while(acc>=1/60){
     game.step(state,1/60,keys,burst);
     for(const p of fx){p.x+=p.dx/60;p.y+=p.dy/60;p.t-=1/60}
     fx=fx.filter(p=>p.t>0);acc-=1/60;
     if(state.end){
      mode='end';stash(id,Math.max(read(id,0),state.score));record();
      overlay(state.end,'Puntaje · '+state.score+'  /  Oleada '+state.wave,'Volver a jugar');break;
     }
    }
    paint();
   }
   previous=t;requestAnimationFrame(frame);
  }
  el('start').onclick=start;el('pause').onclick=pause;el('restart').onclick=()=>{reset();start()};
  el('sound').onclick=()=>{if(!window.AudioContext)return;audio??=new AudioContext();audio.resume();on=!on;el('sound').textContent='Audio · '+(on?'on':'off');beep()};
  function pointer(e){
   if(mode!=='play')return;
   const r=canvas.getBoundingClientRect();
   game.pointer(state,1024*(e.clientX-r.left)/r.width,576*(e.clientY-r.top)/r.height,e.type==='pointerdown',burst);
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointer(e)};
  canvas.onpointermove=e=>{
   if(e.buttons&&game.drag)pointer(e);
   if(!game.drag){
    const r=canvas.getBoundingClientRect(),col=Math.floor(((e.clientX-r.left)*1024/r.width-85)/112);
    state.hover=col>=0&&col<7?7*Math.floor(((e.clientY-r.top)*576/r.height-65)/119)+col:-1;
   }
  };
  canvas.onpointerleave=()=>state.hover=-1;
  window.addEventListener('keydown',e=>{
   if(e.repeat)return;
   if(e.code==='Space'&&mode!=='ready'){e.preventDefault();pause();return}
   if(mode!=='play')return;
   if(e.code.startsWith('Arrow'))e.preventDefault();
   keys.add(e.code);game.key?.(state,e.code,burst);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')pause()});
  reset();
  const play=el('start');play.disabled=true;
  art60.ready.then(loaded=>{
   play.disabled=false;
   if(!loaded)el('message').textContent='Modo liviano · no se pudo cargar el arte. '+hint;
   paint();
  });
  requestAnimationFrame(frame);
 }
}
function circle(g,x,y,r,c){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()}
function box(g,x,y,w,h,c,r=0){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()}
function line(g,x,y,u,v,c,w=2){g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
function label(g,x,y,s,size=16,c='white'){g.fillStyle=c;g.font='bold '+size+'px system-ui';g.fillText(s,x,y)}
function poly(g,points,c){g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.closePath();g.fillStyle=c;g.fill()}
function ring(g,x,y,r,c,w){g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
