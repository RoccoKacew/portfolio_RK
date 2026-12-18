'use strict';

// Validate records before producing any partial results.
function number(value, integer = false) {
  if (!/^\d+(\.\d+)?$/.test(value)) throw Error('Se esperaba un número no negativo.');
  const n = Number(value);
  if (n > 1e6 || (integer && !Number.isInteger(n))) throw Error('Valor fuera de rango o no entero.');
  return n;
}

function unique(rows, key) {
  const seen = new Set();
  for (const row of rows) {
    if (seen.has(row[key])) throw Error('Identificador repetido: ' + row[key]);
    seen.add(row[key]);
  }
}

function parse(source, headers) {
  const lines = source.trim().split(/\r?\n/);
  if (lines.shift().trim() !== headers) throw Error('Encabezado esperado: ' + headers);
  if (!lines.length || lines.length > 5000) throw Error('Ingresá entre 1 y 5000 filas.');
  return lines.map((line, i) => {
    const fields = line.split(',').map(s => s.trim());
    if (fields.length !== headers.split(',').length || fields.some(x => !x || /["\r]/.test(x)))
      throw Error('Revisá los campos de la línea ' + (i + 2) + '.');
    return fields;
  });
}

function inventory(rows) {
  unique(rows, 0);
  const data = rows.map(([product, stock, sales, days, reserve]) => {
    const available = number(stock, true);
    const monthly = number(sales, true);
    const target = Math.ceil(monthly * number(days, true) / 30) + number(reserve, true);
    if (!Number.isSafeInteger(target)) throw Error("Objetivo fuera de rango.");
    return [product, available, target, Math.max(0, target - available)];
  }).sort((a,b) => b[3] - a[3]);
  return {columns:['Producto','Stock','Objetivo','Pedir'], data,
    metric:data.reduce((sum,r) => sum + r[3], 0), label:'unidades para reponer'};
}

function bikes(rows) {
  const stations = new Map();
  for (const [start, end, minutes] of rows) {
    const duration = number(minutes);
    if (!duration) throw Error('La duración debe ser positiva.');
    for (const name of [start,end]) {
      if (!stations.has(name)) stations.set(name, {out:0, arrivals:0, minutes:0});
    }
    const origin = stations.get(start);
    origin.out++;
    origin.minutes += duration;
    stations.get(end).arrivals++;
  }
  const data = Array.from(stations, ([name,s]) => [name,s.out,s.arrivals,
    s.out ? (s.minutes/s.out).toFixed(1) : '—',s.arrivals-s.out]);
  data.sort((a,b) => a[4]-b[4]);
  return {columns:['Estación','Salidas','Llegadas','Min. por salida','Saldo'],data,
    metric:rows.length,label:'viajes analizados'};
}

function invoices(rows) {
  unique(rows,0);
  function cents(value) {
    if (!/^\d+(\.\d{1,2})?$/.test(value)) throw Error('Usá hasta dos decimales.');
    return Math.round(number(value)*100);
  }
  let balance = 0;
  const data = rows.map(([id,customer,amount,paid,days]) => {
    const due = cents(amount)-cents(paid);
    if (due < 0) throw Error('El pago supera la factura ' + id + '.');
    const overdue = number(days,true);
    if (overdue) balance += due;
    return [id, customer, due === 0 ? 'Pagada' : overdue ? 'Vencida' : 'Al día',
      due ? overdue : 0, (due/100).toFixed(2)];
  }).sort((a,b) => b[3]-a[3]);
  return {columns:['Factura','Cliente','Estado','Días de mora','Saldo ARS'], data,
    metric:(balance/100).toFixed(2),label:'ARS vencidos por cobrar'};
}

// Nonnegative, directed links. A disconnected destination has no route.
function route(rows, from, to) {
  const graph = new Map();
  for (const [a,b,cost] of rows) {
    if (!graph.has(a)) graph.set(a,[]);
    if (!graph.has(b)) graph.set(b,[]);
    graph.get(a).push([b, number(cost,true)]);
  }
  if (!graph.has(from) || !graph.has(to)) throw Error('Elegí nodos presentes en los enlaces.');
  const pending = new Set(graph.keys());
  const distance = new Map([[from,0]]);
  const previous = new Map();
  while (pending.size) {
    let best = Infinity, current;
    for (const node of pending) {
      if (distance.get(node) < best) {
        current = node;
        best = distance.get(node);
      }
    }
    if (!current || current === to) break;
    pending.delete(current);
    for (const [next, cost] of graph.get(current)) {
      if (best + cost < (distance.get(next) ?? Infinity)) {
        distance.set(next,best+cost);
        previous.set(next,current);
      }
    }
  }
  if (!distance.has(to)) throw Error('No hay ruta en ese sentido.');
  const data = [];
  for (let n = to; n !== undefined; n = previous.get(n)) {
    const parent = previous.get(n);
    data.push([n,distance.get(n)-(distance.get(parent) ?? 0),distance.get(n)]);
  }
  return {columns:['Nodo','Tramo (ms)','Acumulado (ms)'],data:data.reverse(),
    metric:distance.get(to),label:'ms de latencia mínima'};
}

if (typeof module !== 'undefined') module.exports = {parse,inventory,bikes,invoices,route,number};
