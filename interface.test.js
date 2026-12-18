'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const cases = require('./cases');
const {purchases,mobility,collections,network} = require('./models');

test('Presupuesto, unidades enteras y saldo conciliado',()=>{
  for(let budget=0;budget<600000;budget+=5117){
    const r=purchases(cases.stock.rows,{...cases.stock.config,budget});
    assert.equal(r.spent+r.left,budget);
    assert.ok(r.left>=0);
    assert.equal(r.products.reduce((n,p)=>n+p.cost,0),r.spent);
    for(const p of r.products){
      assert.equal(p.buy%p.lot,0);
      assert.ok(p.buy<=p.packs*p.lot);
    }
  }
});
test('Un lote caro no bloquea el siguiente',()=>{
  const r=purchases([['A',0,60,1,0,500,2],['B',1,60,1,0,10,1]],
    {...cases.stock.config,budget:10});
  assert.equal(r.products[1].buy,1);
});
test('Una transferencia conserva la flota a cada hora',()=>{
  for(let hour=1;hour<=24;hour++){
    const r=mobility(cases.viajes.rows,{...cases.viajes.config,hour,transfers:[['Centro','Palermo',8]]});
    assert.equal(r.data.reduce((n,s)=>n+s.count,0)+r.transit+r.blocked,72);
    assert.equal(r.requests,r.served+r.lost);
    assert.ok(r.data.every(s=>s.count>=0 && s.count<=24));
  }
});
test('Llegadas antes de salidas simultáneas',()=>{
  const r=mobility([['A','B',10,0],['B','A',10,10]],{initial:1,capacity:2,hour:1,transfers:[['B','A',1]]});
  assert.equal(r.served,2);
});
test('Impide traslados imposibles',()=>{
  assert.throws(()=>mobility(cases.viajes.rows,{...cases.viajes.config,transfers:[['Centro','Palermo',13]]}));
});
test('Límites de mora y conciliación en centavos',()=>{
  const rows=[0,1,30,31,60,61].map((d,i)=>[String(i),'A','10.05','0.03',d]);
  const r=collections(rows,cases.cobros.config);
  assert.deepEqual(r.bands.map(b=>b.count),[1,2,2,1]);
  assert.equal(r.balance,6012);
  assert.equal(r.overdue,5010);
  assert.equal(r.customers[0].risk+r.expected,r.balance);
});
test('Un cobro total sale de la cola de gestión',()=>{
  const r=collections([['F','A','12','12',3]],cases.cobros.config);
  assert.equal(r.customers.length,0);
  assert.equal(r.expected,0);
});
test('El respaldo se activa al perder un enlace de la ruta principal',()=>{
  const {rows,config}=cases.rutas;
  const r=network(rows,config);
  assert.equal(r.best.metric,52);
  assert.equal(r.alternative.metric,53);
  assert.equal(network(rows,{...config,disabled:[1]}).best.metric,53);
  assert.equal(network(rows,{...config,load:501}).best,null);
});
test('Contraste con enumeración exhaustiva en 80 grafos dirigidos',()=>{
  let seed=493;
  const random=n=>(seed=seed*16807%2147483647)%n;
  for(let trial=0;trial<80;trial++){
    const rows=[['A','E',50,100]];
    for(const a of 'ABCDE') for(const b of 'ABCDE'){
      if(a!==b && a+b!=='AE' && random(2)) rows.push([a,b,random(21),100]);
    }
    const costs=[];
    function walk(path,cost){
      if(path.endsWith('E')) return costs.push(cost);
      for(const [a,b,d] of rows) if(path.endsWith(a)&&!path.includes(b)) walk(path+b,cost+d);
    }
    walk('A',0);
    costs.sort((a,b)=>a-b);
    const r=network(rows,{...cases.rutas.config,from:'A',to:'E'});
    assert.equal(r.best.metric,costs[0]);
    assert.equal(r.alternative?.metric,costs[1]);
  }
});
function render(hash){
  const elements={};
  const document={querySelector:s=>elements[s]??={style:{},close(){},showModal(){}}};
  const ctx=vm.createContext({document,window:{scrollTo(){}},location:{hash},structuredClone});
  for(const file of ['analysis','models','cases','ui'])
    vm.runInContext(fs.readFileSync(__dirname+'/'+file+'.js','utf8'),ctx,{filename:file+'.js'});
  return {ctx,elements,click:action=>elements['#app'].onclick({target:{closest:()=>({dataset:{action}})}})};
}
test('Portada con once destinos',()=>{
  const {elements}=render('');
  for(const id of Object.keys(cases)) assert.ok(elements['#app'].innerHTML.includes('#'+id));
  for(const id of ["marea","bastion","codec","precios","equipo","casa","experimento"]) assert.ok(elements["#app"].innerHTML.includes(id+".html"));
});
for(const id of Object.keys(cases)) test(id+' · interfaz, escenarios, reinicio y CSV',()=>{
  const {ctx,elements,click}=render('#'+id);
  const original=elements['#stats'].innerHTML;
  assert.ok(original && elements['#results'].innerHTML);
  for(let i=0;i<3;i++){
    click('preset:'+i);
    assert.doesNotMatch(elements['#stats'].innerHTML,/NaN|undefined/);
    click('base');
    assert.equal(elements['#stats'].innerHTML,original);
  }
  assert.ok(vm.runInContext('JSON.stringify(decode(rowsText(state.rows)))===JSON.stringify(state.rows)',ctx));
  click('edit');
  assert.match(elements['#editor'].innerHTML,/Guardar y calcular/);
});
test('La recomendación de flota mejora la mañana y se puede ejecutar',()=>{
  const {rows,config}=cases.viajes;
  const plan=require('./models').suggest(rows,config);
  assert.ok(plan.gain>0);
  const after=mobility(rows,{...config,transfers:[plan.move]});
  assert.equal(after.lost,34-plan.gain);
});
