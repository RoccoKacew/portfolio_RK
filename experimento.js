'use strict';
function normalCDF(z){
 const t=1/(1+.2316419*Math.abs(z));
 const tail=.3989422804014327*Math.exp(-z*z/2)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
 return z<0?tail:1-tail;
}
function experiment(a,x,b,y,level=1){
 if(![a,x,b,y].every(Number.isInteger)||x<0||x>a||y<0||y>b||a<1||b<1)throw Error('Cada variante necesita visitas y las conversiones deben estar entre cero y el total.');
 const p=x/a,q=y/b,pool=(x+y)/(a+b),diff=q-p;
 const se=Math.sqrt(pool*(1-pool)*(1/a+1/b));
 const z=se?diff/se:0,pvalue=2*normalCDF(-Math.abs(z));
 const critical=[1.644853627,1.959963985,2.575829304][level];
 const band=critical*Math.sqrt(p*(1-p)/a+q*(1-q)/b);
 const valid=Math.min(x,y,a-x,b-y)>=10;
 return {p,q,diff,z,pvalue:Math.min(1,pvalue),lo:diff-band,hi:diff+band,valid,critical,
  verdict:!valid?'Muestra insuficiente para la aproximación normal':Math.abs(z)<=critical?'Sin evidencia suficiente de diferencia':diff>0?'Mayor conversión en B':'Mayor conversión en A'};
}
function sample(p,effect,critical){
 const q=p+effect,m=(p+q)/2;
 if(!(p>0&&q<1&&effect>0))throw Error('La conversión de partida y su mejora deben sumar menos del 100 %.');
 return Math.ceil(((critical*Math.sqrt(2*m*(1-m))+.841621234*Math.sqrt(p*(1-p)+q*(1-q)))/effect)**2);
}
if(typeof module!=='undefined')module.exports={normalCDF,experiment,sample};
else{
 const example=[6400,448,6300,535];
 lab.innerHTML=`<div id="stats"></div><div class="split"><div class="stack">
 ${panel('Experimento de conversión',`<div class="two">${['Usuarios A','Compras A','Usuarios B','Compras B'].map((l,i)=>field('n'+i,l,example[i],i%2?0:1,1e8,1)).join('')}</div>
 ${options('level','Confianza bilateral',['90 %','95 %','99 %'],1)}
 <div class="actions">${action('reset','Ejemplo')}${action('reverse','Intercambiar A/B')}${action('download','Exportar CSV',true)}</div>
 <small>Una observación por usuario. A es el control. Los datos de ejemplo son simulados.</small>`)}
 ${panel('Planificar otra prueba',field('prior','Conversión de partida (%)',7,.001,99.99)+field('lift','Mejora mínima (puntos porcentuales)',1,.001,99.99)+field('traffic','Usuarios diarios entre ambas ramas',800,1,1e9,1)+'<div id="plan"></div>')}
 </div><div class="stack"><div class="stack" id="results"></div>
 ${panel('Cómo interpretar el resultado',`<p>Test Z bilateral de dos proporciones con varianza agrupada bajo igualdad. El intervalo para B − A usa errores estándar separados. Por eso, cerca del umbral pueden diferir. Se requieren al menos diez éxitos y diez fracasos por grupo para mostrar la inferencia.</p><small>Asume asignación aleatoria, grupos independientes, una única métrica y un cierre definido antes de observar resultados. No aplica a monitoreo secuencial. La planificación supone 80 % de potencia y reparto 50/50.</small><div class="actions"><a class="file" href="experimento.xlsx">Planilla Excel ↓</a><a class="file" href="informe.qmd">Informe R / Quarto ↓</a></div>`)}
 </div></div>`;
 let rows;
 function calc(){
  const vals=example.map((_,i)=>num('n'+i)),l=num('level');
  try{
   if(lab.querySelector('input:invalid'))throw Error('Revisá los campos resaltados.');
   const r=experiment(...vals,l);
   const {p,q,diff,z,pvalue,lo,hi,valid,verdict,critical}=r;
   const pp=v=>fmt(v*100,4)+' pp',pct=v=>fmt(v*100,3)+' %';
   const reach=Math.max(Math.abs(lo),Math.abs(hi),.001)*1.18;
   const pos=v=>280+v/reach*240;
   el('stats').innerHTML=kpis([['Conversión A',pct(p)],['Conversión B',pct(q)],['Diferencia',pp(diff),'B menos A'],['Cambio relativo',p?pct(diff/p):'Sin base']]);
   const interval=`<svg viewBox="0 0 560 132" width="100%" role="img" aria-label="Intervalo de confianza para la diferencia">
    <path d="M35 61H525 M280 18V102" stroke="#a8bacd" stroke-dasharray="5 4"/>
    <path d="M${pos(lo)} 61H${pos(hi)}" stroke="#128372" stroke-width="9" stroke-linecap="round"/>
    <circle cx="${pos(diff)}" cy="61" r="9" fill="#13283b" stroke="white" stroke-width="3"/>
    <g fill="#304a63" font-size="14" text-anchor="middle"><text x="280" y="122">0</text><text x="${Math.max(59,pos(lo))}" y="35">${pp(lo)}</text><text x="${Math.min(501,pos(hi))}" y="94">${pp(hi)}</text></g></svg>`;
   const cohorts=panel('Conversión en perspectiva',`<div class="cohorts">${[p,q].map((a,i)=>`<div><b>Grupo ${'AB'[i]} · ${pct(a)}</b><div class="dotgrid">${Array.from({length:100},(_,j)=>`<i style="--fraction:${Math.max(0,Math.min(100,a*10000-j*100))}%"></i>`).join('')}</div><small>${fmt(vals[2*i+1])} de ${fmt(vals[2*i])} usuarios</small></div>`).join('')}</div>`,'Cada punto representa un punto porcentual. El relleno parcial muestra la fracción restante.');
   el('results').innerHTML=cohorts+panel('Resultado · '+[90,95,99][l]+' %',`<p class="callout ${valid?'':'warn'}">${verdict}</p>`+(valid?interval+table(['Estadístico Z','Valor p','IC de la diferencia'],[[fmt(z,4),pvalue<.0001?'< 0,0001':fmt(pvalue,4),pp(lo)+' a '+pp(hi)]]):''))+
    panel('Compras por cada 1.000 usuarios',[p,q].map((a,i)=>`<div class="row"><b>Variante ${'AB'[i]}</b><b>${fmt(a*100,1)}</b></div><div class="segment"><i style="background:${i?'#128372':'#284a71'};width:${100*a/Math.max(p,q,.001)}%"></i></div>`).join('')+'<small>Escala relativa a la tasa más alta.</small>');
   rows=[['grupo','usuarios','compras'],['A',vals[0],vals[1]],['B',vals[2],vals[3]]];
   el('download').disabled=false;
   try{
    const n=sample(num('prior')/100,num('lift')/100,critical);
    el('plan').innerHTML=`<p class="callout">${fmt(n)} por grupo · ${fmt(Math.ceil(2*n/num('traffic')))} días estimados</p>`;
   }catch(e){el('plan').textContent=e.message}
  }catch(e){el('download').disabled=true;el('stats').innerHTML=el('plan').innerHTML='';el('results').innerHTML=`<p class="callout warn">${esc(e.message)}</p>`}
 }
 const put=arr=>{arr.forEach((v,i)=>el('n'+i).value=v);calc()};
 el('reset').onclick=()=>put(example);
 el('reverse').onclick=()=>put([2,3,0,1].map(i=>num('n'+i)));
 el('download').onclick=()=>csv('experimento',rows);
 lab.oninput=calc;calc();
}
