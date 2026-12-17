const apps = {
  stock: {
    name:'Reposición', title:'Plan de compras', type:'Caso simulado · Comercio mayorista',
    intro:'Calculá cuánto comprar para cubrir el plazo de entrega y conservar una reserva.',
    method:'Objetivo = ventas de 30 días × plazo en días / 30, redondeado hacia arriba, más la reserva. Se descuenta el stock disponible.',
    header:'producto,stock,ventas_30d,plazo_dias,reserva',
    sample:'Cajas kraft,42,300,7,18\nRollos de cinta,56,120,5,10\nSobres,32,210,6,15\nEtiquetas,15,90,8,6',
    run:inventory
  },
  viajes: {
    name:'Bicicletas',title:'Balance por estación', type:'Adaptación académica · Movilidad urbana',
    intro:'Detectá qué estaciones pierden bicicletas y cuáles acumulan unidades durante el período.',
    method:'El saldo es la diferencia entre llegadas y salidas. La duración media se calcula por estación de origen. Los viajes son simulados.',
    header:'origen,destino,minutos',
    sample:'Palermo,Retiro,23\nPalermo,Recoleta,14\nRetiro,Recoleta,12\nBelgrano,Palermo,25\nPalermo,Retiro,21\nPalermo,Recoleta,18',
    run:bikes
  },
  cobros: {
    name:'Cobranzas',title:'Seguimiento de facturas',type:'Caso simulado · Estudio de diseño',
    intro:'Priorizá los cobros atrasados y revisá qué parte de cada factura queda pendiente.',
    method:'Ingresá los importes en pesos y usá 0 días para facturas al día. El total suma solo los saldos vencidos. Los pagos se procesan en centavos.',
    header:'factura,cliente,importe,pagado,dias_mora',
    sample:'A-102,Sur,58000,22000,15\nA-103,Norte,35600,35600,0\nA-104,Oeste,71500,0,0\nA-105,Este,92500,10000,36',
    run:invoices
  },
  rutas: {
    name:'Redes',title:'Rutas de mínima latencia',type:'Adaptación académica · Redes de computadoras',
    intro:'Encontrá el camino más rápido entre dos nodos y simulá una caída eliminando un enlace.',
    method:'Dijkstra minimiza la suma de latencias en milisegundos enteros. Cada fila tiene un sentido. Agregá otra para la vuelta.',
    header:'origen,destino,ms',
    sample:'A,B,8\nA,C,2\nC,B,1\nB,D,4\nC,D,12\nA,D,18',
    run:route
  }
};
const el = id => document.getElementById(id);
let active;
let output;
function cell(tag, content) {
  const element = document.createElement(tag);
  element.textContent = content;
  return element;
}
function reset() {
  el('input').value = active.header + '\n' + active.sample;
  el('from').value = 'A';
  el('to').value = 'D';
  calculate();
}
function select() {
  const key = Object.hasOwn(apps,location.hash.slice(1)) ? location.hash.slice(1) : 'stock';
  active = apps[key];
  for (const link of document.querySelectorAll('nav a'))
    link.setAttribute('aria-current',link.hash === '#'+key ? 'page' : 'false');
  for (const id of ['type','title','intro','method']) el(id).textContent = active[id];
  el('nodes').hidden = key !== 'rutas';
  reset();
}
function clearResult() {
  output = null;
  el('result').hidden = true;
  el('error').textContent = '';
}
function calculate() {
  clearResult();
  try {
    const rows = parse(el('input').value,active.header);
    output = active.run(rows,el('from').value.trim(),el('to').value.trim());
    el('metric').textContent = new Intl.NumberFormat('es-AR',{maximumFractionDigits:2}).format(output.metric);
    el('label').textContent = output.label;
    const table = el('table');
    table.replaceChildren();
    for (const [index,row] of [output.columns,...output.data].entries()) {
      const tr = table.insertRow();
      for (const value of row) tr.append(cell(index ? 'td':'th',value));
    }
    el('result').hidden = false;
  } catch (error) {
    el('error').textContent = error.message;
  }
}
for (const [key,app] of Object.entries(apps)) {
  const link = cell('a',app.name);
  link.href = '#'+key;
  el('nav').append(link);
}
el('download').onclick = () => {
  if (!output) return;
  function safe(value) {
    const text = String(value);
    return typeof value === 'string' && /^[=+@-]/.test(text) ? "'" + text : text;
  }
  const csv = [output.columns,...output.data].map(row=>row.map(safe).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
  const a = document.createElement('a');
  a.href = url;
  a.download = active.name+'.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
el('form').oninput = clearResult;
el('form').onsubmit = e => { e.preventDefault(); calculate(); };
el('reset').onclick = reset;
window.onhashchange = select;
select();
