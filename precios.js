'use strict';
// Margin is a fraction of the actual sale, not a markup on cost.
function quote(v,qty=v.qty,discount=v.discount){
 const variable=v.cost+v.pack+v.delivery;
 const fixed=v.fixed/qty;
 const load=(v.tax+v.fee)/100;
 const retained=1-load;
 const factor=(1-discount/100)*(1-v.coupon/100);
 const share=retained-(v.mode===0?v.goal/100:0);
 if(share<=0||factor<=0||retained<=0)throw Error('La suma de cargos y margen debe ser menor al 100 %. El descuento tampoco puede consumir el precio completo.');
 const target=(variable+fixed)*(v.mode===1?1+v.goal/100:1)+(v.mode===2?v.goal:0);
 const list=Math.ceil(target/(share*factor*v.round)-1e-10)*v.round;
 const sale=list*factor;
 const profit=sale*retained-variable-fixed;
 const contribution=sale*retained-variable;
 const minimum=v.fixed===0?0:contribution<=0?Infinity:Math.ceil(v.fixed/contribution-1e-10);
 return {variable,fixed,load,factor,list,sale,profit,margin:sale?100*profit/sale:0,minimum,
  maxDiscount:list?100*(1-(variable+fixed)/(retained*list)):0};
}
if(typeof module!=='undefined')module.exports=quote;
else {
 const defaults={cost:8400,pack:380,delivery:600,fixed:280000,qty:200,fee:6,tax:3,discount:15,coupon:5,mode:0,goal:24,round:100};
 const inputs=()=>Object.fromEntries(Object.keys(defaults).map(k=>[k,num(k)]));
 const restore=v=>{for(const k in defaults)el(k).value=v[k];refresh()};
 let saved=read('quotes',[]),sheet=[];
 lab.innerHTML=`<div id="summary"></div><div class="split"><div class="stack">
 ${panel('01   /   Estructura de costos · ARS',`<div class="two">${field('cost','Costo por unidad',8400)}${field('pack','Empaque',380)}${field('delivery','Envío a tu cargo',600)}${field('fixed','Fijos por mes',280000)}${field('qty','Unidades por mes',200,1,1e6,1)}${field('round','Redondear hacia arriba a',100,.01)}</div>`)}
 ${panel('02   /   Canal y ganancia',`<div class="two">${field('fee','Comisión (%)',6,0,99.99)}${field('tax','Otros cargos (%)',3,0,99.99)}${field('discount','Promoción (%)',15,0,99.99)}${field('coupon','Cupón adicional (%)',5,0,99.99)}</div>
 ${options('mode','Objetivo',['Margen sobre venta (%)','Ganancia sobre costo (%)','Ganancia por unidad ($)'])}
 ${field('goal','Quiero ganar',24)}<div class="actions">${action('reset','Restaurar ejemplo')}${action('save','Comparar escenario',true)}</div>`)}
 </div><div class="stack"><div id="details" class="stack"></div>
 ${panel('Escenarios guardados',`<div id="saved"></div><div class="actions">${action('export','Exportar CSV')}${action('print','Imprimir cotización')}</div><small>Hasta cinco escenarios en este navegador. Los descuentos se aplican uno después del otro. Los cargos se calculan sobre la venta efectiva. El modelo no liquida IVA ni contempla créditos fiscales.</small>`)}
 </div></div>`;
 function refresh(){
  const v=inputs();
  let q;
  try{
   if(lab.querySelector('input:invalid'))throw Error('Completá los campos resaltados con valores válidos.');
   q=quote(v);
  }catch(e){
   el('summary').innerHTML=`<div class="callout warn">${esc(e.message)}</div>`;
   el('details').innerHTML='';el('save').disabled=el('export').disabled=true;return;
  }
  el('save').disabled=el('export').disabled=false;
  const {sale,list,profit,margin,fixed,minimum,variable,load}=q;
  el('summary').innerHTML=kpis([['Precio de lista',cash(list),'Antes de promociones'],['Venta efectiva',cash(sale),fmt(100-100*q.factor)+' % de descuento'],['Ganancia por unidad',cash(profit),fmt(margin)+' % de margen'],['Ganancia mensual',cash(profit*v.qty),fmt(v.qty)+' unidades']]);
  const lines=[['Costos variables',variable,'#1f4862'],['Costos fijos',fixed,'#7098aa'],['Comisiones y cargos',sale*load,'#e1a24f'],['Ganancia',profit,'#13826a']];
  const matrix=[...new Set([0,10,20,30,40,v.discount])].sort((a,b)=>a-b).map(d=>{
   const s=list*(1-d/100)*(1-v.coupon/100);
   return [fmt(d)+' %',cash(s),cash(s*(1-load)-variable-fixed),cash(quote(v,v.qty,d).list)];
  });
  sheet=[['Concepto','ARS'],['Lista',list],['Venta',sale],...lines.map(([a,b])=>[a,b]),['Ganancia mensual',profit*v.qty],[],...Object.entries(v),[],['Promoción','Venta actual','Resultado unitario','Lista necesaria'],...matrix];
  // Keep list price and coupon fixed while exploring the promotion curve.
  const curve=Array.from({length:81},(_,i)=>list*(1-i/100)*(1-v.coupon/100)*(1-load)-variable-fixed);
  const max=Math.max(1,curve[0]),min=Math.min(-1,curve[80]);
  const py=a=>28+(max-a)/(max-min)*125;
  const threshold=clampRate((1-(variable+fixed)/Math.max(.000001,list*(1-v.coupon/100)*(1-load)))*100);
  function clampRate(a){return Math.max(0,Math.min(80,a))}
  const pivot=40+threshold*6;
  const graph=panel('Margen de maniobra',`<div class="canvas60"><div class="row"><span>Promoción simulada</span><b id="rate60"></b></div>
   <svg viewBox="0 0 560 190" width="100%" role="img" aria-label="Ganancia por unidad según descuento">
    <path d="M40 ${py(0)}H520" stroke="#bdcaca" stroke-dasharray="5 5"/>
    <path d="M40 ${py(curve[0])}L${pivot} ${py(curve[0]+(curve[80]-curve[0])*threshold/80)}" stroke="#53e8c2" stroke-width="4"/>
    <path d="M${pivot} ${py(curve[0]+(curve[80]-curve[0])*threshold/80)}L520 ${py(curve[80])}" stroke="#ff987f" stroke-width="4"/>
    <g fill="#c7dbe3" text-anchor="middle" font-size="14">${[0,20,40,60,80].map(n=>`<text x="${40+n*6}" y="180">${n}%</text>`).join('')}</g>
    <circle id="spot60" r="7" fill="white" stroke="#18475d" stroke-width="3"/>
   </svg>
   <input aria-label="Probar otra promoción" id="probe60" type="range" min="0" max="80" value="${Math.round(clampRate(v.discount))}"></div>`,'Mové el control para ver la ganancia por unidad manteniendo la lista y el cupón actuales.');

  el('details').innerHTML=graph+panel('Destino de cada venta',`<div class="segment">${lines.map(([,n,color])=>`<i style="background:${color};width:${sale?n/sale*100:0}%"></i>`).join('')}</div>${lines.map(([name,n,color])=>`<div class="row"><span><b style="color:${color}">●</b> ${name}</span><b>${cash(n)}</b></div>`).join('')}<p class="callout" style="margin-top:16px">Equilibrio mensual · ${fmt(minimum)} unidades. Con esta lista, el descuento total máximo para cubrir costos es ${fmt(q.maxDiscount)} %.</p>`)+
   panel('¿Hasta dónde puedo descontar?',table(['Promo','Venta','Ganancia/u.','Lista objetivo'],matrix)+'<small>Las dos columnas centrales mantienen la lista actual y el cupón. La última recalcula la lista para conservar tu objetivo.</small>')+
   panel('Sensibilidad al volumen',table(['Unidades','Fijos / u.','Lista objetivo','Resultado mensual¹'],[...new Set([.5,.75,1,1.25,1.5].map(n=>Math.max(1,Math.round(v.qty*n))))].map(n=>[n,cash(v.fixed/n),cash(quote(v,n).list),cash((sale*(1-load)-variable)*n-v.fixed)]))+'<small>¹ Si mantenés la lista y los descuentos actuales.</small>');
  const probe=el('probe60');
  probe.oninput=e=>{
   e?.stopPropagation();
   const n=Number(probe.value);
   el('spot60').setAttribute('cx',40+n*6);
   el('spot60').setAttribute('cy',py(curve[n]));
   el('rate60').textContent=n+' % · '+cash(curve[n])+' / u.';
  };
  probe.oninput();
 }
 function compare(){
  el('saved').innerHTML=saved.map((v,i)=>`<div class="row"><span>${i+1} · ${cash(quote(v).list)} · ${v.qty} u. · ${fmt(quote(v).margin)} %</span><div class="actions"><button data-open="${i}">Cargar</button><button data-remove="${i}">Quitar</button></div></div>`).join('')||'<p>Guardá la primera cotización y probá otra combinación de costos.</p>';
  stash('quotes',saved);
 }
 el('save').onclick=()=>{saved=[inputs(),...saved].slice(0,5);compare()};
 el('saved').onclick=e=>{let d=e.target.dataset;if(d.open!=null)restore(saved[d.open]);if(d.remove!=null){saved.splice(+d.remove,1);compare()}};
 el('reset').onclick=()=>restore(defaults);
 el('export').onclick=()=>csv('cotizacion',sheet);
 el('print').onclick=()=>window.print();
 lab.oninput=refresh;refresh();compare();
}
