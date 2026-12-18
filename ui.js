'use strict';

const app = document.querySelector('#app');
const editor = document.querySelector('#editor');
const $ = selector => document.querySelector(selector);
const escapeText = value => String(value).replace(/[&<>"']/g, c =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => n.toLocaleString('es-AR',{maximumFractionDigits:2});
const money = cents => '$'+fmt(cents/100);
const sum = list => list.reduce((a,b)=>a+b,0);
const button = (action,label,style='') => `<button type="button" class="${style}" data-action="${action}">${label}</button>`;
const names = rows => [...new Set(rows.flatMap(([a,b])=>[a,b]))];
const pathText = p => p ? p.data.map(r=>escapeText(r[0])).join(' → ') : 'Sin conexión';
const sessions = new Map();
let key, spec, state, report;
const engines = {stock:Models.purchases,viajes:Models.mobility,cobros:Models.collections,rutas:Models.network};

const additions={
 casa:['Diseño 3D','Estudio de interiores','Amueblá un ambiente, cambiá los materiales y renderizá la escena con luz de día o de noche.','Trazado de rayos · Web Workers · PNG','#775337','#f2e4ce'],
 precios:['Negocios','Calculadora de precios','Combiná descuentos y comisiones sin perder de vista tu margen. Compará precios según el volumen de venta.','Costos · Punto de equilibrio · CSV','#076553','#d6f4e6'],
 equipo:['Hardware','Armador de PC','Compará dos configuraciones pieza por pieza con precios argentinos y cuatro controles de compatibilidad.','Presupuesto · AM4 y AM5 · ARS','#4336a1','#e8e6ff'],
 marea:['Juegos','Marea de cobre','Pilotá una patrullera, rescatá tripulaciones y elegí mejoras entre cinco oleadas de combate naval.','Acción · Supervivencia · Canvas','#036580','#d5f3fd'],
 bastion:['Juegos','Bastión polar','Defendé un núcleo industrial con cinco tipos de torres. Redistribuí energía antes de que avancen los drones.','Estrategia · Gestión de energía · Canvas','#864020','#ffe9d0'],
 experimento:['Datos','Laboratorio A/B','Compará dos tasas de conversión y estimá cuántos usuarios necesitás para detectar una mejora.','Inferencia · Python y SQL · Excel','#23457e','#deecff'],
 codec:['Sistemas','Compresor Huffman','Convertí texto o archivos en códigos binarios, inspeccioná el diccionario y recuperá el original.','Compresión · C++ · Entropía','#6b4588','#efe5ff']
};
function home(){
 document.title='Rocco Kacew · Portfolio';
 app.style.cssText='';
 const group={stock:'Negocios',viajes:'Datos',cobros:'Negocios',rutas:'Sistemas'};
 const all={...additions};
 for(const [id,c] of Object.entries(cases))all[id]=[group[id],c.title,c.question,c.tags.join(' · '),c.color,c.light];
 const filters=['Todos',...new Set(Object.values(all).map(v=>v[0]))];
 app.innerHTML=`<section class="hero hero3"><div><div class="eyebrow">Rocco Kacew &nbsp; / &nbsp; Tecnología Digital · UTDT</div><h1>Software para <em>probar.</em></h1>
 <p>Once proyectos interactivos. Diseñá un ambiente, armá una PC o comandá una patrullera.</p>
 <div class="actions"><a class="launch" href="casa.html">Explorar el estudio 3D ↗</a><a class="code" href="https://github.com/RoccoKacew/portfolio_RK">Ver código →</a></div></div>
 <a href="casa.html" class="showcase"><span>ESTUDIO DE INTERIORES  ↗</span></a></section>
 <div class="row filter"><div class="actions">${filters.map((s,i)=>`<button data-filter="${s}" aria-pressed="${!i}">${s}</button>`).join('')}</div><small id="count">11 proyectos</small></div>
 <div class="cards gallery">${Object.entries(all).map(([id,[cat,title,q,tags,color,tint]],i)=>`<a class="card" data-category="${cat}" style="--accent:${color};--tint:${tint}" href="${cases[id]?'#'+id:id+'.html'}">
 <div class="frame ${id}"></div>
 <div class="cardbody"><div class="eyebrow">${String(i+1).padStart(2,'0')} · ${cat}</div>
 <div class="row"><h2>${title}</h2><span class="arrow">↗</span></div><p>${q}</p>
 <div class="tags">${tags.split(' · ').map(t=>`<span>${t}</span>`).join('')}</div></div></a>`).join('')}</div>`;
 window.scrollTo(0,0);
}
function filterHome(category){
 const cards=document.querySelectorAll('[data-category]');
 let n=0;
 for(const c of cards){c.hidden=category!=='Todos'&&c.dataset.category!==category;if(!c.hidden)n++}
 for(const b of document.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',b.dataset.filter===category);
 $('#count').textContent=n+(n===1?' proyecto':' proyectos');
}

function fresh(rows=spec.rows) {
  const config=structuredClone(spec.config);
  if(key==='rutas'){
    config.from=rows[0][0];
    config.to=rows.at(-1)[1];
  }
  return {rows:rows.map(row=>row.map(String)),config,original:structuredClone(rows),custom:rows!==spec.rows};
}
function start() {
  editor.close();
  key=location.hash.slice(1);
  if(!Object.hasOwn(cases,key)) return home();
  spec=cases[key];
  if(!sessions.has(key)) sessions.set(key,fresh());
  state=sessions.get(key);
  document.title=spec.title+' · Rocco Kacew';
  app.style.cssText=`--accent:${spec.color};--tint:${spec.light}`;
  app.innerHTML=`<div class="strip"><a href="#inicio">← Inicio</a>${Object.entries(cases).map(([id,c])=>
    `<a href="#${id}" ${id===key?'aria-current="page"':''}>${c.name}</a>`).join('')}</div>
    <div class="intro row editorial"><div class="frame ${key}"></div><div><div class="eyebrow">${spec.sector}</div><h1>${spec.title}</h1><p>${spec.description}</p></div>
    <div class="actions">${button('reset','Restaurar ejemplo')}${button('edit','Editar datos','primary')}${button('export','Exportar CSV ↓')}</div></div>
    <div id="stats" class="stats" aria-live="polite"></div>
    <div class="grid"><aside class="panel controls" id="controls"></aside><div class="stack" id="results"></div></div>`;
  draw();
  window.scrollTo(0,0);
}

function slider(label,field,min,max,step,suffix=''){
  const value=field.startsWith('rate')?state.config.rates[+field.slice(4)]:state.config[field];
  return `<label><span class="row">${label}<output>${fmt(value)}${suffix}</output></span>
    <input aria-label="${label}" data-field="${field}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-unit="${suffix}"></label>`;
}
function select(label,field,options,selected){
  return `<label>${label}<select id="${field}">${options.map(n=>`<option ${n===selected?'selected':''}>${escapeText(n)}</option>`).join('')}</select></label>`;
}
function controls() {
  const c=state.config;
  let fields;
  if(key==='stock') fields=slider('Demanda prevista','demand',0,250,5,'%')+
    slider('Demora adicional','delay',0,30,1,' d')+slider('Cobertura extra','horizon',0,60,1,' d')+
    slider('Presupuesto','budget',0,2000000,5000,' ARS');
  if(key==='viajes'){
    const stations=names(state.rows);
    fields=slider('Hora de corte','hour',1,24,1,':00')+slider('Anclajes por estación','capacity',4,60,1)+
      slider('Bicicletas iniciales','initial',0,c.capacity,1)+`<small>Cambiar la dotación o los anclajes reinicia los traslados.</small>
      <h3 style="margin-top:20px">Traslado antes de abrir</h3>
      ${select('Desde','origin',stations,stations[0])}${select('Hacia','destination',stations,stations[1])}
      <label>Bicicletas<input type="number" id="quantity" min="1" max="60" value="3"></label>
      ${button('move','Trasladar','primary')} ${c.transfers.length?button('undo','Deshacer'):''}
      <div style="margin-top:12px">${button('suggest','Sugerir traslado')}</div>
      <p class="note" id="advice" role="status"></p>
      <div class="error" id="transferError" role="alert"></div>
      ${c.transfers.map(([a,b,n])=>`<p class="note">${escapeText(a)} → ${escapeText(b)} · ${n}</p>`).join('')}`;
  }
  if(key==='cobros') fields=slider('Avanzar','advance',0,90,1,' d')+'<h3>Tasa de recupero</h3>'+
    ['Al día','1–30 días','31–60 días','Más de 60 días'].map((n,i)=>slider(n,'rate'+i,0,100,1,'%')).join('');
  if(key==='rutas'){
    const nodes=names(state.rows);
    fields=select('Origen','from',nodes,c.from)+select('Destino','to',nodes,c.to)+
      slider('Capacidad mínima','load',0,1000,10,' Mbps')+slider('Límite de latencia','limit',0,250,1,' ms')+
      button('reconnect','Reconectar todos');
  }
  $('#controls').innerHTML=`<h3>Escenarios</h3><div class="actions">
    ${Object.keys(spec.presets).map((label,i)=>button('preset:'+i,label)).join('')}
    ${button('base','Volver a la base')}</div><div class="fields">${fields}</div>
    <small>${state.rows.length} registros · ${state.custom?'Datos editados':'Datos de ejemplo'}</small>
    <details><summary>Cómo se calcula</summary><p>${spec.method}</p></details>`;
}

function metrics(items) {
  $('#stats').innerHTML=items.map(([label,value,detail])=>`<div class="stat"><small>${label}</small><b>${value}</b><small>${detail}</small></div>`).join('');
}
function panel(title,body,caption=''){
  return `<section class="panel"><h3>${title}</h3>${body}${caption?`<p class="caption">${caption}</p>`:''}</section>`;
}
function table(headers,rows,actions=[]) {
  return `<div class="scroll"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}${actions.length?'<th>Acción</th>':''}</tr></thead>
    <tbody>${rows.map((row,i)=>`<tr>${row.map(x=>`<td>${escapeText(x)}</td>`).join('')}${actions.length?`<td>${actions[i]}</td>`:''}</tr>`).join('')}</tbody></table></div>`;
}
function bars(rows) {
  const max=Math.max(1,...rows.map(([,a,b])=>a+b));
  return `<div class="chart">${rows.map(([label,a,b,value])=>`<div class="bar">
    <span>${escapeText(label)}</span><div class="track"><i style="width:${100*a/max}%"></i><i class="rest" style="width:${100*b/max}%"></i></div>
    <strong>${escapeText(value)}</strong></div>`).join('')}</div>`;
}
function diff(n){return (n>0?'+':'')+fmt(n)}
function stockView(r,base){
  metrics([['Inversión','$'+fmt(r.spent),'ARS en compras'],['Unidades',fmt(r.units),diff(r.units-base.units)+' vs. base'],
    ['Sin cubrir',fmt(r.missing),r.short+' productos con faltante'],['Disponible','$'+fmt(r.left),'ARS sin asignar']]);
  const p=r.products;
  report={headers:['Producto','Stock','Objetivo','Bultos','Comprar','Costo ARS','Falta'],rows:p.map(x=>[x.sku,x.stock,x.target,x.buy/x.lot,x.buy,x.cost,x.gap])};
  const first=p.find(x=>x.gap);
  return panel('Compra asignada y faltante · unidades',bars(p.slice(0,10).map(x=>[x.sku,x.buy,x.gap,fmt(x.buy)+' / '+fmt(x.gap)])),
    (first?`${escapeText(first.sku)} necesita ${first.gap} unidades adicionales. Un bulto cuesta $${fmt(first.unit*first.lot)}.`:'El pedido cubre todos los objetivos.')+
    ' En gris se muestra el faltante. Se grafican hasta 10 productos por prioridad.')+
    panel('Pedido sugerido',table(report.headers,report.rows),'Ordenado por días de stock disponibles antes de la compra.');
}

function bikeView(r,base){
  metrics([['Viajes iniciados',r.served,'de '+r.requests+' solicitudes'],['Sin bicicleta',r.lost,diff(r.lost-base.lost)+' vs. sin traslados'],
    ['Sin anclaje',r.blocked,'llegadas en espera'],['En tránsito',r.transit,'al cierre del intervalo']]);
  const rows=r.data.map(s=>[s.name,s.count,s.moved,s.out,s.arrivals,s.lost,s.blocked]);
  report={headers:['Estación','Stock','Traslado','Salidas','Llegadas','Sin bici','En espera'],rows};
  const horizon=r.timeline.slice(0,state.config.hour);
  const max=Math.max(1,...horizon.map(t=>t.requests));
  const chart=horizon.map((t,i)=>`<g><title>${i} h · ${t.served} de ${t.requests}</title>
    <rect x="${i*26}" y="${133-120*t.requests/max}" width="19" height="${120*t.requests/max}" fill="#aabace"/>
    <rect x="${i*26}" y="${133-120*t.served/max}" width="19" height="${120*t.served/max}" fill="var(--accent)"/>
    ${i%2?'':`<text x="${i*26}" y="152" font-size="12">${i}h</text>`}</g>`).join('');
  return panel('Viajes por hora',`<svg viewBox="0 0 630 160" role="img" aria-label="Salidas realizadas y solicitudes perdidas">${chart}</svg>`,
    `El color indica viajes iniciados y el gris, pedidos perdidos. Pico de demanda de ${Math.max(...horizon.map(t=>t.requests))} pedidos por hora.`)+
    panel('Estado de la flota',table(report.headers,rows),`${sum(r.data.map(s=>s.count))} en estaciones + ${r.transit} en viaje + ${r.blocked} en espera = ${r.data.length*state.config.initial} bicicletas.`)+
    panel('Demanda del día completo',table(['Estación','Salidas','Llegadas','Min. por salida','Saldo'],r.stats),'Incluye todas las solicitudes del archivo, antes de aplicar límites de capacidad.');
}

function cashView(r,base){
  metrics([['Saldo abierto',money(r.balance),'ARS por cobrar'],['Saldo vencido',money(r.overdue),'ARS con mora'],
    ['Recupero estimado',money(r.expected),diff((r.expected-base.expected)/100)+' ARS vs. base'],['En riesgo',money(r.balance-r.expected),'Saldo menos recupero']]);
  report={headers:['Factura','Cliente','Mora (d)','Saldo ARS','Recupero ARS'],rows:r.ledger.map(x=>[x.id,x.customer,x.age,(x.cents/100).toFixed(2),(x.expected/100).toFixed(2)])};
  return panel('Recupero por antigüedad',bars(r.bands.map(b=>[b.name,b.expected,b.amount-b.expected,money(b.amount)])),
    'Cada barra representa el saldo del tramo. El color muestra el recupero estimado y el gris, la parte en riesgo.')+
    panel('Prioridad por cliente',table(['Cliente','Mayor mora (d)','Saldo','En riesgo'],r.customers.map(c=>[c.name,c.oldest,money(c.balance),money(c.risk)])),
    r.customers.length?'La mayor exposición corresponde a '+escapeText(r.customers[0].name)+'.':'Todas las facturas están pagadas.')+
    panel('Facturas',table(report.headers,report.rows,r.ledger.map(x=>x.cents?button('pay:'+state.rows.findIndex(row=>row[0]===x.id),'Registrar pago'):'Pagada')));
}
function diagram(r) {
  if(r.names.length>14 || r.links.length>32) return '<p>Para redes grandes, usá los controles de la tabla de enlaces.</p>';
  const layout = {BUE:[48,147],ROS:[182,150],MVD:[175,257],COR:[210,40],ASU:[358,153],SCL:[425,40],SAO:[464,262],LIM:[603,120]};
  const positions=new Map(r.names.map((name,i)=>{
    const angle=i*2*Math.PI/r.names.length;
    return [name,!state.custom ? layout[name] : [325+260*Math.cos(angle),153+117*Math.sin(angle)]];
  }));
  const edges=r.links.map(l=>{
    const [x,y]=positions.get(l.a),[u,v]=positions.get(l.b);
    const dx=u-x, dy=v-y, len=Math.hypot(dx,dy);
    const bend=r.links.some(e=>e.a===l.b && e.b===l.a)?26:0;
    const midX=(x+u)/2-dy*bend/len, midY=(y+v)/2+dx*bend/len;
    const endX=u-(u-midX)*29/Math.hypot(u-midX,v-midY);
    const endY=v-(v-midY)*29/Math.hypot(u-midX,v-midY);
    const path=`M${x} ${y}Q${midX} ${midY} ${endX} ${endY}`;
    const selected=r.best?.ids.includes(l.id);
    const color=selected?spec.color:l.active?'#93a4bc':'#c45a49';
    const title=escapeText(l.a+' → '+l.b+' · '+l.delay+' ms');
    return `<g role="button" tabindex="0" data-action="toggle:${l.id}" aria-label="Alternar ${title}">
      <title>${title}</title><path d="${path}" stroke="transparent" stroke-width="18" fill="none"/>
      <path d="${path}" class="${selected?'traffic60':''}" stroke="${color}" stroke-width="${selected?4:2}" stroke-dasharray="${l.active?'none':'5 5'}" fill="none" marker-end="url(#tip)"/>
      <text x="${(x+u+2*midX)/4}" y="${(y+v+2*midY)/4+4}" fill="${color}" stroke="white" stroke-width="5" paint-order="stroke" font-weight="700" font-size="14">${l.delay}</text></g>`;
  }).join('');
  const nodes=r.names.map(name=>{
    const [x,y]=positions.get(name);
    return `<g transform="translate(${x} ${y})"><title>${escapeText(name)}</title>
      <circle r="25" fill="${[state.config.from,state.config.to].includes(name)?spec.color:'#17283e'}"/>
      <text fill="white" font-size="12" y="4">${escapeText(name.slice(0,5))}</text></g>`;
  }).join('');
  return `<div class="scroll"><svg class="graph" viewBox="0 0 650 310" text-anchor="middle">
    <defs><marker id="tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#52657c"/></marker></defs>
    ${edges}${nodes}</svg></div>`;
}

function networkView(r,base){
  const c=state.config;
  const time=path=>path?fmt(path.metric)+' ms':'Sin ruta';
  metrics([['Latencia',time(r.best),r.best && base.best?diff(r.best.metric-base.best.metric)+' ms vs. base':'Ruta principal'],
    ['Alternativa',time(r.alternative),'Mejor camino distinto'],['Enlaces activos',r.links.filter(l=>l.active).length,'de '+r.links.length+' dirigidos'],
    ['Tramos críticos',r.best?r.critical:'—','Cortes que incumplen el límite']]);
  const verdict=r.best?(r.best.metric<=c.limit?'Dentro del límite':'Supera el límite'):'Sin conexión';
  const rows=r.links.map(l=>[l.a,l.b,l.delay,l.mbps,c.disabled.includes(l.id)?'Cortado':l.active?'Activo':'Sin capacidad']);
  report={headers:['Desde','Hasta','ms','Mbps','Estado','Ruta principal'],rows:rows.map((row,i)=>[...row,r.best?.ids.includes(i)?'Sí':'No'])};
  return panel('Topología · '+verdict,diagram(r),
    `<b>${pathText(r.best)}</b><br>Alternativa · ${pathText(r.alternative)}<br>Tocá un enlace para cortarlo o reactivarlo. En rojo, enlaces fuera de servicio o sin capacidad.`)+
    panel('Simulación de fallas individuales',r.failures.length?table(['Corte','Ruta de respaldo','Tiempo','Límite'],
      r.failures.map(({id,backup})=>[r.links[id].a+' → '+r.links[id].b,backup?backup.data.map(n=>n[0]).join(' → '):'—',time(backup),backup && backup.metric<=c.limit?'Cumple':'Incumple'])):
      '<p>No hay tramos en la ruta seleccionada.</p>')+
    panel('Enlaces',table(report.headers.slice(0,-1),rows,r.links.map(l=>button('toggle:'+l.id,c.disabled.includes(l.id)?'Reconectar':'Cortar'))));
}

// Views operate on the same filtered data as each exported report.
function monitor(key,r){
 if(key==='stock'){
  const list=r.products.slice(0,8);
  return panel('Cobertura del pedido',`<div class="rack">${list.map(p=>{
   const have=Math.min(p.stock,p.target),total=Math.max(1,p.target);
   return `<div><small>${escapeText(p.sku)}</small><div class="shelf"><i style="width:${100*have/total}%"></i><i style="width:${100*Math.min(p.buy,p.target-have)/total}%"></i></div><b>${p.gap?fmt(p.gap)+' pendientes':'Cubierto'}</b></div>`
  }).join('')}</div>`,'Stock en azul, reposición en verde y faltante en ámbar. Hasta ocho productos prioritarios.');
 }
 if(key==='viajes'){
  const peak=Math.max(1,...r.data.map(d=>d.count));
  return panel('Bicicletas en estación',`<div class="stations">${r.data.slice(0,10).map(d=>`<div><b>${escapeText(d.name)}</b><div class="docks" style="--fill:${d.count/peak*100}%"></div><strong>${d.count}</strong></div>`).join('')}</div>`,'Al cierre de la hora elegida. Escala relativa a la estación con más bicicletas. Hasta diez estaciones.');
 }
 if(key==='cobros'){
  const share=r.balance?100*r.expected/r.balance:0;
  return panel('Exposición de la cartera',`<div class="exposure"><div class="meter" style="--fraction:${share}%"><b>${fmt(share)} %</b></div><div><small>Recupero estimado</small><h2>${money(r.expected)}</h2><p>${money(r.balance-r.expected)} en riesgo</p></div></div>`);
 }
 const route=r.best?.data||[];
 return panel('Recorrido del paquete',route.length?`<div class="routeflow">${route.map((a,i)=>`<span style="--step:${i}">${escapeText(a[0])}</span>`).join('')}</div>`:'<p>No hay una ruta disponible para la carga solicitada.</p>',route.length?fmt(r.best.metric)+' ms · '+(route.length-1)+' saltos. La animación indica el orden de paso.':'');
}

function results() {
  const engine=engines[key];
  const c=state.config;
  const baseline=fresh(state.original);
  if(key==='rutas') Object.assign(baseline.config,{from:c.from,to:c.to});
  if(key==='viajes') baseline.config={...c,transfers:[]};
  const result=engine(state.rows,c);
  const base=engine(baseline.rows,baseline.config);
  const views={stock:stockView,viajes:bikeView,cobros:cashView,rutas:networkView};
  $('#results').innerHTML=monitor(key,result)+views[key](result,base);
}

function draw(){
  controls();
  results();
}
function exportCSV(){
  const quote=value=>{
    let s=String(value);
    if(typeof value==='string' && /^[=+@-]/.test(s)) s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  };
  const csv=[report.headers,...report.rows].map(row=>row.map(quote).join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=url;
  a.download=key+'-resultado.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}

function showDialog(content){
  editor.innerHTML=content;
  if(!editor.open) editor.showModal();
}
function payment(index){
  const [id,client,amount,paid]=state.rows[index];
  const already=Math.round(Number(paid)*100);
  const balance=Math.round(Number(amount)*100)-already;
  showDialog(`<form id="payment"><div class="row"><h2 id="editorTitle">Registrar pago</h2>${button('close','Cerrar')}</div>
    <p>${escapeText(client)} · ${escapeText(id)} · Saldo ${money(balance)}</p>
    <label>Importe en pesos<input required type="number" id="amount" step="0.01" min="0.01" max="${balance/100}" value="${balance/100}"></label>
    <div class="error" role="alert" id="paymentError"></div><button class="primary">Aplicar pago</button></form>`);
  $('#payment').onsubmit=event=>{
    event.preventDefault();
    const cents=Math.round(Number($('#amount').value)*100);
    if(!Number.isSafeInteger(cents)||cents<1||cents>balance){
      $('#paymentError').textContent='Revisá el importe.';
      return;
    }
    state.rows[index][3]=((already+cents)/100).toFixed(2);
    editor.close();
    draw();
  };
}

let draft, mode;
function rowsText(rows) {
  return [spec.fields,...rows].map(r=>r.join(',')).join('\n');
}
function decode(text) {
  const full=spec.fields.join(',');
  const legacy=spec.fields.slice(0,spec.fields.length-spec.extra.length).join(',');
  if(text.trim().split(/\r?\n/)[0].trim()===legacy)
    return parse(text,legacy).map(row=>row.concat(spec.extra.map(String)));
  return parse(text,full);
}
function editInputs() {
  showDialog(`<div class="row"><h2 id="editorTitle">Editar datos · ${spec.name}</h2>${button('close','Cancelar')}</div>
    <p>Los cambios guardados pasan a ser tu base y reinician el escenario. Se conservan en esta pestaña hasta recargar.</p>
    <div class="row"><div class="actions">${button('switch',mode==='grid'?'Pegar CSV':'Ver tabla')}
    <label class="file">Abrir CSV<input id="file" type="file" accept=".csv,text/csv"></label>
    ${mode==='grid'?button('add','+ Fila'):''}</div>${button('save','Guardar y calcular','primary')}</div>
    <p class="note">Usá punto decimal y comas entre campos, sin comillas. Hasta 5000 filas. ${key==='viajes'?'La salida se expresa en minutos desde medianoche.':''}</p>
    <div role="alert" class="error" id="editError"></div>
    ${mode==='csv'?`<textarea aria-label="Datos CSV" id="raw">${escapeText(rowsText(draft))}</textarea>`:
      `<div class="scroll" id="sheet"><table><thead><tr>${spec.labels.map(s=>`<th>${s}</th>`).join('')}<th></th></tr></thead>
      <tbody>${draft.map((row,i)=>`<tr>${row.map((v,j)=>`<td><input aria-label="${spec.labels[j]} fila ${i+1}" data-i="${i}" data-j="${j}" value="${escapeText(v)}"></td>`).join('')}
      <td>${button('remove:'+i,'Quitar','mini')}</td></tr>`).join('')}</tbody></table></div>`}`);
  $('#file').onchange=async event=>{
    const file=event.target.files[0];
    if(!file) return;
    const current=event.target;
    try{
      if(file.size>2000000) throw Error('El archivo supera los 2 MB.');
      const content=await file.text();
      if(!current.isConnected) return;
      draft=decode(content);
      mode='grid';
      editInputs();
    }catch(error){if(current.isConnected) $('#editError').textContent=error.message;}
  };
}

editor.oninput=event=>{
  const {i,j}=event.target.dataset;
  if(i!==undefined) draft[i][j]=event.target.value;
};
editor.onclick=event=>{
  const action=event.target.dataset.action;
  if(!action) return;
  if(action==='close') return editor.close();
  try {
    if(action==='switch' || action==='save'){
      const source=mode==='csv'?$('#raw').value:rowsText(draft);
      const rows=decode(source);
      if(action==='save'){
        const candidate=fresh(rows);
        engines[key](candidate.rows,candidate.config);
        state=candidate;
        sessions.set(key,state);
        editor.close();
        draw();
        return;
      }
      draft=rows;
      mode=mode==='csv'?'grid':'csv';
    }
    const scroll=$('#sheet')?.scrollTop || 0;
    if(action==='add'){
      if(draft.length>=5000) throw Error('Máximo de 5000 filas.');
      draft.push(spec.fields.map(()=>''));
    }
    if(action.startsWith('remove:')) draft.splice(Number(action.split(':')[1]),1);
    editInputs();
    if($('#sheet')) $('#sheet').scrollTop=action==='add'?$('#sheet').scrollHeight:scroll;
  } catch(err){$('#editError').textContent=err.message;}
};

app.oninput=event=>{
  if(key==='viajes') $('#advice').textContent='';
  const input=event.target, field=input.dataset.field;
  if(!field) return;
  const c=state.config, value=Number(input.value);
  if(field.startsWith('rate')) c.rates[+field.slice(4)]=value;
  else c[field]=value;
  input.closest('label').querySelector('output').textContent=fmt(value)+input.dataset.unit;
  if(field==='capacity' || field==='initial'){
    c.initial=Math.min(c.initial,c.capacity);
    c.transfers=[];
    const initial=$('[data-field="initial"]');
    initial.max=c.capacity;
    initial.value=c.initial;
    initial.closest('label').querySelector('output').textContent=c.initial;
  }
  results();
};
app.onchange=event=>{
  const name=event.target.id;
  if(name==='from' || name==='to'){
    state.config[name]=event.target.value;
    results();
  }
  if(['capacity','initial'].includes(event.target.dataset.field)) controls();
};
app.onkeydown=event=>{
  if(event.target.getAttribute('role')==='button' && ['Enter',' '].includes(event.key)){
    event.preventDefault();
    event.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  }
};
app.onclick=event=>{
  if(event.target.dataset?.filter)return filterHome(event.target.dataset.filter);
  const action=event.target.closest('[data-action]')?.dataset.action;
  if(!action) return;
  const [op,index]=action.split(':');
  const c=state.config;
  if(op==='edit'){
    draft=structuredClone(state.rows);
    mode='grid';
    return editInputs();
  }
  if(op==='pay') return payment(Number(index));
  if(op==='export') return exportCSV();
  if(op==='preset') Object.assign(c,structuredClone(Object.values(spec.presets)[index]));
  if(op==='reset') state=fresh();
  if(op==='base'){
    const original=state.original;
    const custom=state.custom;
    state=fresh(original);
    state.custom=custom;
  }
  if(op==='toggle'){
    const id=Number(index);
    c.disabled=c.disabled.includes(id)?c.disabled.filter(n=>n!==id):[...c.disabled,id];
  }
  if(op==='reconnect') c.disabled=[];
  if(op==='suggest'){
    try{
      const plan=Models.suggest(state.rows,c);
      $('#transferError').textContent='';
      if(!plan){
        $('#advice').textContent='Ningún traslado individual de hasta 8 bicicletas mejora el resultado.';
        return;
      }
      const [a,b,n]=plan.move;
      $('#origin').value=a;
      $('#destination').value=b;
      $('#quantity').value=n;
      $('#advice').textContent=`${a} → ${b} · ${n} bicis. Cambio previsto en viajes iniciados: ${diff(plan.gain)}. En espera: ${diff(-plan.freed)}. Pulsá Trasladar para aplicar.`;
    }catch(error){$('#transferError').textContent=error.message;}
    return;
  }
  if(op==='move'){
    const transfer=[$('#origin').value,$('#destination').value,Number($('#quantity').value)];
    const proposed={...c,transfers:[...c.transfers,transfer]};
    try { Models.mobility(state.rows,proposed); }
    catch(error){$('#transferError').textContent=error.message;return;}
    c.transfers=proposed.transfers;
  }
  if(op==='undo') c.transfers.pop();
  sessions.set(key,state);
  draw();
};
window.onhashchange=start;
start();
