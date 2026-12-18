'use strict';
const sources=[
  "https://fullh4rd.com.ar/microprocesador/amd-am5",
  "https://fullh4rd.com.ar/cat/198/mb-amd-am4/1/menor",
  "https://fullh4rd.com.ar/cat/search/ddr5",
  "https://fullh4rd.com.ar/cat/search/16gb",
  "https://fullh4rd.com.ar/memorias/memoria-dim-ddr5",
  "https://fullh4rd.com.ar/cat/185/discos-ssd/7/2",
  "https://fullh4rd.com.ar/cat/211/fuentes-certificadas/1",
  "https://fullh4rd.com.ar/cat/search/gabinete/menor",
  "https://fullh4rd.com.ar/cat/search/rtx%2050/mayor",
  "https://fullh4rd.com.ar/cat/192/amd-am4/2/menor"
];
// Each SKU includes the observed ARS price, source index and comparison attributes.
const categories=['Procesador','Placa madre','Memoria','Placa de video','Almacenamiento','Fuente','Gabinete'];
const catalog=[
 [['Ryzen 5 5500',198600,9,'AM4 · requiere GPU',4,0],['Ryzen 5 5600',276080,9,'AM4 · requiere GPU',4,0],['Ryzen 7 5700G',399000,9,'AM4 · video integrado',4,1],['Ryzen 5 8500G',298270,0,'AM5 · video integrado',5,1],['Ryzen 5 8600G',337540,0,'AM5 · video integrado',5,1],['Ryzen 5 8400F',311460,0,'AM5 · requiere GPU',5,0]],
 [['MSI A520M-A PRO',92430,1,'AM4 · DDR4',4],['MSI B550M-A PRO',136190,1,'AM4 · DDR4',4],['ASUS Prime B550M-A AC',188020,1,'AM4 · DDR4 · Wi-Fi',4],['Gigabyte B650M D3HP AX',241620,2,'AM5 · DDR5',5]],
 [['XPG Spectrix D35G',319340,3,'16 GB DDR4 3200',4],['Kingston Fury Beast',569696,3,'16 GB DDR4 3600',4],['Hiksemi Hiker',494020,4,'16 GB DDR5 4800',5],['Patriot Signature Premium',502540,4,'16 GB DDR5 5600',5]],
 [['Sin placa dedicada',0,null,'Usar video del procesador',0],['Gigabyte RTX 5050 Gaming OC',888770,8,'8 GB · fuente de referencia 550 W',550],['Gigabyte RTX 5060 Gaming V2 OC',1111490,8,'8 GB · fuente de referencia 550 W',550],['Zotac RTX 5060 Ti Twin Edge White OC',1104570,8,'8 GB · fuente de referencia 600 W',600]],
 [['Kingston NV3 500 GB',205450,5,'M.2 NVMe · 5000 MB/s'],['Kingston NV3 1 TB',306550,5,'M.2 NVMe · 6000 MB/s'],['ADATA Legend 710 2 TB',622790,5,'M.2 NVMe · 2400 MB/s']],
 [['Raptor Volt 500 W',66321,6,'80 Plus Silver',500],['Gigabyte GP-P550SS ICE',83720,6,'550 W · 80 Plus Silver',550],['Sentey EPP600-GT',65224,6,'600 W · 80 Plus Bronze',600],['Raptor 650 W',67277,6,'80 Plus Bronze',650]],
 [['Gigabyte C102G',89560,7,'Micro ATX · negro'],['MSI MAG Forge M100A',91310,7,'4 ventiladores RGB'],['Cooler Master Elite 302 TG',90076,7,'3 ventiladores ARGB · blanco']]
];
const presets=[[2,0,0,0,0,0,0],[1,1,0,1,1,1,1],[4,3,3,3,1,3,2]];
function build(ids,custom={},sticks=1){
 const parts=ids.map((j,i)=>catalog[i][j]);
 const prices=parts.map((p,i)=>(custom[i+'-'+ids[i]]??p[1])*(i===2?sticks:1));
 const issues=[];
 if(parts[0][4]!==parts[1][4])issues.push('El socket del procesador no coincide con la placa.');
 if(parts[1][4]!==parts[2][4])issues.push('La generación DDR de la RAM no coincide con la placa.');
 if(!parts[0][5]&&!ids[3])issues.push('El procesador no tiene gráficos integrados. Agregá una GPU.');
 if(parts[5][4]<parts[3][4])issues.push('La fuente está por debajo de la recomendación de referencia de NVIDIA.');
 return {ids:[...ids],parts,prices,sticks,issues,total:prices.reduce((a,b)=>a+b,0)};
}
function matchParts(ids){
 const pick=[...ids],socket=catalog[0][pick[0]][4];
 for(const i of [1,2])if(catalog[i][pick[i]][4]!==socket)pick[i]=catalog[i].findIndex(x=>x[4]===socket);
 if(!catalog[0][ids[0]][5]&&!ids[3])pick[3]=1;
 if(catalog[5][ids[5]][4]<catalog[3][pick[3]][4])pick[5]=3;
 return pick;
}
if(typeof module!=='undefined')module.exports={build,matchParts,presets,catalog};
else {
 let ids=[...presets[1]],custom={},sticks=1,other=read('pc',null),result;
 lab.innerHTML=`<div class="actions">${['Oficina AM4','Gaming AM4','Gaming AM5'].map((s,i)=>action('p'+i,s)).join('')}${action('match','Ajustar compatibilidad',true)}${action('capture','Fijar como equipo A')}</div>
 <div class="workbench">
 <div class="chassis"><div class="row"><strong id="caseTitle"></strong><b id="liveTotal"></b></div>
 <div class="switcher"><button id="photoMode">Estudio</button><button id="techMode">Despiece</button></div>
 <div id="machine"></div><div id="focusLabel" aria-live="polite"></div><div id="slots"></div>
 <small>Imágenes de referencia por gabinete. En Despiece podés ver la configuración de cada pieza.</small></div>
 <div class="panel picker"><h3 id="currentPart"></h3><div id="choices"></div>
 <div id="ramCount">${options('units','Cantidad de módulos de RAM',['1 × 16 GB','2 × 16 GB'])}</div>
 <div id="checks"></div></div></div>
 <div id="budget60"></div><div id="info"></div>
 <div class="split"><div class="stack">${panel('Configuración B',`${field('budget','Presupuesto total (ARS)',2400000,1)}<div id="parts"></div>`)}</div>
 <div class="stack"><div id="bill"></div><div id="compare"></div>

 ${panel('Fuentes y alcance',`<p>Precios de referencia de FullH4rd Argentina consultados el 18/12/2026. Se tomó el primer importe publicado para cada producto. No son cotizaciones en vivo. Cada enlace abre el listado de origen.</p><small>Podés actualizar el precio unitario en la tabla. Las correcciones se conservan durante esta sesión de página. El equipo A se guarda localmente con sus importes originales.</small>
 <p>Chequeos de socket, generación de RAM, salida gráfica y <a style="text-decoration:underline" target="_blank" rel="noopener" href="https://www.nvidia.com/en-us/geforce/graphics-cards/compare/">potencia recomendada por NVIDIA ↗</a>. Verificá por separado BIOS, medidas, conectores, refrigeración, velocidad admitida y stock antes de comprar. No incluye armado, envío, periféricos ni licencia.</p>`)}</div></div>`;
 let active=0,technical=false;
 function paintPC(){
  const spots=[[41,36],[30,17],[53,39],[39,68],[57,57],[27,85],[74,26]];
  const preview=`<div class="product" style="--slide:${ids[6]*50}%">
    ${spots.map(([x,y],i)=>`<button class="spot" data-slot="${i}" style="left:${x}%;top:${y}%" aria-label="Editar ${categories[i]} · ${result.parts[i][0]}" aria-pressed="${active===i}" title="${categories[i]}">${i+1}</button>`).join('')}
    </div>`;
  el('photoMode').setAttribute('aria-pressed',String(!technical));
  el('techMode').setAttribute('aria-pressed',String(technical));
  el('machine').innerHTML=technical?tower(result,active,categories):preview;
  el('focusLabel').textContent=categories[active]+'  ·  '+(active===2?sticks+' × ':'')+result.parts[active][0];
  el('liveTotal').textContent=cash(result.total);
  el('caseTitle').textContent=result.parts[6][0];
  el('slots').innerHTML=categories.map((c,i)=>`<button data-slot="${i}" aria-pressed="${i===active}">${i+1} · ${c}</button>`).join('');
  el('currentPart').textContent=(active+1)+' / '+categories[active];
  el('ramCount').hidden=active!==2;
  el('choices').innerHTML=catalog[active].map(([name,price,,detail],i)=>{
   const amount=(custom[active+'-'+i]??price)*(active===2?sticks:1);
   return `<button data-model="${i}" aria-pressed="${i===ids[active]}"><span>${name}<small>${detail}</small></span><b>${cash(amount)}</b></button>`;
  }).join('');
 }
 function selectSlot(node){
  active=+node.dataset.slot;paintPC();
  el('budget60').querySelectorAll('.pieces60 button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.slot===active)));
  if(node.closest('#budget60'))el('machine').scrollIntoView({block:'center'});
  if(window.innerWidth<871)el('currentPart').scrollIntoView({block:'nearest'});
 }
 lab.onkeydown=e=>{
  const node=e.target.closest('g[data-slot]');
  if(node&&['Enter',' '].includes(e.key)){
   e.preventDefault();selectSlot(node);el('machine').querySelector(`[data-slot="${active}"]`).focus();
  }
 };

 function menus(){
  el('parts').innerHTML=catalog.map((group,i)=>options('part'+i,categories[i],group.map((x,j)=>x[0]+' · '+cash(custom[i+'-'+j]??x[1])),ids[i])).join('');
  el('units').value=sticks-1;
 }
 function update(rebuild=true){
  result=build(ids,custom,sticks);
  paintPC();
  const {parts,prices,issues,total}=result,delta=num('budget')-total;
  const colors=['#7eead1','#9faaff','#faac83','#ad84fb','#ffc860','#73c8ff','#f797b2'];
  el('budget60').innerHTML=panel('Distribución del presupuesto',`<div class="row"><b>${cash(total)} de ${cash(num('budget'))}</b><span>${fmt(total/num('budget')*100)} %</span></div>
   <div class="spend60">${prices.map((n,i)=>n?`<button data-slot="${i}" aria-label="Elegir ${categories[i]} por ${cash(n)}" title="${categories[i]} · ${cash(n)}" style="width:${n/Math.max(total,num('budget'))*100}%;background:${colors[i]}"></button>`:'').join('')}</div>
   <div class="pieces60">${prices.map((n,i)=>`<button data-slot="${i}" aria-pressed="${active===i}"><i style="background:${colors[i]}"></i>${categories[i]}<b>${cash(n)}</b></button>`).join('')}</div>`);
  el('info').innerHTML=kpis([['Total B',cash(total),'Pesos argentinos'],['Presupuesto',cash(Math.abs(delta)),delta<0?'Por encima del tope':'Disponible'],['Memoria',sticks*16+' GB','DDR'+parts[2][4]],['Plataforma','AM'+parts[0][4],parts[5][4]+' W de fuente']]);
  el('checks').innerHTML=`<div class="callout ${issues.length?'warn':''}">${issues.join('<br>')||'Sin conflictos en los cuatro chequeos básicos.'}${delta<0?'<br>Superaste tu presupuesto.':''}</div>`;
  if(rebuild)el('bill').innerHTML=panel('Precios unitarios · ARS',parts.map(([name,price,source,detail],i)=>`<div class="component"><div><b>${name}</b><small>${detail} ${source===null?'':` · <a href="${sources[source]}" target="_blank" rel="noopener" style="text-decoration:underline">Fuente ↗</a>`}</small></div>${price?field('cost'+i,'',custom[i+'-'+ids[i]]??price,0):'—'}</div>`).join('')+`<div class="actions">${action('restore','Precios originales')}${action('export','Exportar CSV',true)}</div>`);
  el('compare').innerHTML=panel('Comparación A / B',other?`<p class="callout">B cuesta ${cash(Math.abs(total-other.total))} ${total>=other.total?'más':'menos'} que A.</p>${table(['Pieza','Equipo A','Equipo B','Diferencia'],categories.map((s,i)=>[s,(i===2?other.sticks+' × ':'')+other.parts[i][0],(i===2?sticks+' × ':'')+parts[i][0],cash(prices[i]-other.prices[i])]).concat([['Total',cash(other.total),cash(total),cash(total-other.total)]]))}<small>A · ${other.issues.join(' ')||'Sin conflictos detectados.'}</small>${action('swap','Cargar A en el editor')}`:'<p>Fijá la selección actual como equipo A. Luego cambiá las piezas de B para comparar, componente por componente.</p>');
  document.querySelectorAll('.component input').forEach((node,i)=>node.setAttribute('aria-label','Precio de '+parts[+node.id.slice(4)][0]));
 }
 lab.oninput=e=>{
  if(e.target.tagName==='SELECT')return;
  if(!safeInputs())return;
  if(e.target.id.startsWith('cost')){let i=+e.target.id.slice(4);custom[i+'-'+ids[i]]=Number(e.target.value)}
  if(e.target.id.startsWith('cost'))menus();
  update(false);
 };
 lab.onchange=e=>{
  if(e.target.tagName!=='SELECT')return;
  technical=true;
  if(e.target.id==='units')sticks=1+num('units');
  else {active=Number(e.target.id.slice(4));ids[active]=Number(e.target.value)}
  update();
 };
 lab.onclick=e=>{
  if(['photoMode','techMode'].includes(e.target.id)){technical=e.target.id==='techMode';paintPC();return}
  const slot=e.target.closest('[data-slot]'),model=e.target.closest('[data-model]');
  if(slot){selectSlot(slot);return}
  if(model){
   if(!safeInputs())return;
   ids[active]=+model.dataset.model;technical=active!==6;menus();update();
   if(window.innerWidth<871)el('machine').scrollIntoView({block:'nearest'});
   return;
  }
  const id=e.target.id;
  if(!id||e.target.tagName!=='BUTTON')return;
  if(!['restore','p0','p1','p2'].includes(id)&&!safeInputs())return;
  if(/^p\d$/.test(id)){technical=false;ids=[...presets[+id[1]]];sticks=id==='p2'?2:1}
  if(id==='match')ids=matchParts(ids);
  if(id==='capture'){other=result;stash('pc',other)}
  if(id==='restore')custom={};
  if(id==='swap'){ids=[...other.ids];sticks=other.sticks;ids.forEach((j,i)=>custom[i+'-'+j]=other.prices[i]/(i===2?sticks:1))}
  if(id==='export')return csv('equipo',[['Componente','Modelo','Unidades','Subtotal ARS','Enlace'],...result.parts.map((p,i)=>[categories[i],p[0],i===2?sticks:1,result.prices[i],sources[p[2]]||'']),['Total','','',result.total],...result.issues.map(x=>[x])]);
  menus();update();
 };
 menus();update();
}
