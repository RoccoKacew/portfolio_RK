'use strict';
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
  g.textAlign='center';g.textBaseline='middle';
  const keys=new Set();
  let mode='ready',state,previous=0,acc=0,fx=[],audio,on=false,tick=0;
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
   if(mode==='end')reset();
   mode='play';el('cover').hidden=true;el('pause').textContent='Pausa';previous=performance.now();beep();
  }
  function paint(){
   game.paint(g,state);
   for(const p of fx){g.globalAlpha=p.t*2;circle(g,p.x,p.y,p.t*9,p.color)}
   g.globalAlpha=1;
   el('hud').textContent=game.hud(state);
  }
  function frame(t){
   if(mode==='play'){
    acc+=Math.min(.16,(t-previous)/1000);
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
   }else if(mode==='ready'&&++tick%15===0)paint();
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
  canvas.onpointermove=e=>{if(e.buttons&&game.drag)pointer(e)};
  window.addEventListener('keydown',e=>{
   if(e.repeat)return;
   if(e.code==='Space'&&mode!=='ready'){e.preventDefault();pause();return}
   if(mode!=='play')return;
   if(e.code.startsWith('Arrow'))e.preventDefault();
   keys.add(e.code);game.key?.(state,e.code,burst);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')pause()});
  reset();requestAnimationFrame(frame);
 }
}
function circle(g,x,y,r,c){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()}
function box(g,x,y,w,h,c,r=0){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()}
function line(g,x,y,u,v,c,w=2){g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
function label(g,x,y,s,size=16,c='white'){g.fillStyle=c;g.font='bold '+size+'px system-ui';g.fillText(s,x,y)}
function poly(g,points,c){g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.closePath();g.fillStyle=c;g.fill()}
function ring(g,x,y,r,c,w){g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
