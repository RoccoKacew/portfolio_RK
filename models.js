'use strict';

const Models = (() => {
  const { inventory, bikes, invoices, route, number } =
    typeof module === 'undefined' ? globalThis : require('./analysis.js');

  const total = (rows, key) => rows.reduce((sum, row) => sum + row[key], 0);

  // Allocate whole packs to the shortest coverage first. An unfunded SKU
  // does not prevent cheaper items from using the remaining budget.
  function purchases(rows, { demand, delay, horizon, budget }) {
    const prices = new Map();
    const inputs = rows.map(([sku, stock, sales, days, reserve, price, pack]) => {
      const unit = number(price, true);
      const lot = number(pack, true);
      if (!unit || !lot) throw Error('El precio y el empaque deben ser positivos.');
      prices.set(sku, {unit, lot, days:Number(days),reserve:Number(reserve),daily: number(sales,true) * demand / 3000});
      return [sku, stock, sales, days, reserve];
    });
    const products = inventory(inputs).data.map(([sku, stock]) => {
      const {unit, lot, daily} = prices.get(sku);
      const target = Math.ceil(daily * (delay + horizon + prices.get(sku).days) - 1e-9)
        + prices.get(sku).reserve;
      const need = Math.max(0, target - stock);
      return {sku, stock, unit, lot, daily, target, need,
        coverage: daily ? stock/daily : Infinity,
        packs: Math.ceil(need/lot)};
    }).sort((a,b) => a.coverage-b.coverage || b.need-a.need);
    let left = budget;
    for (const p of products) {
      p.buy = Math.min(p.packs, Math.floor(left/(p.unit*p.lot))) * p.lot;
      p.cost = p.buy*p.unit;
      p.gap = Math.max(0,p.need-p.buy);
      left -= p.cost;
    }
    return {products, spent:budget-left, left, units:total(products,'buy'),
      missing:total(products,'gap'), short:products.filter(p=>p.gap).length};
  }

  // Replay trip requests in departure order. A bicycle in transit occupies
  // neither station. A blocked return waits at the destination.
  function mobility(rows,{hour, capacity, initial, transfers}) {
    const stats = bikes(rows).data;
    const stations = new Map(stats.map(([name])=>[name,{
      name, count:initial, lost:0, blocked:0, out:0, arrivals:0, moved:0
    }]));
    for (const [from,to,qty] of transfers) {
      const a = stations.get(from), b = stations.get(to);
      if (!a || !b || a === b || !Number.isInteger(qty) || qty<1 ||
          a.count < qty || b.count + qty > capacity)
        throw Error('El traslado supera el stock o los anclajes disponibles.');
      a.count -= qty;
      b.count += qty;
      a.moved -= qty;
      b.moved += qty;
    }
    const events = [];
    rows.forEach(([a,b,duration,start],i)=>{
      const t = number(start,true);
      if (t>=1440) throw Error('La salida debe estar entre 0 y 1439 minutos.');
      events.push({time:t,i,station:a,departure:true});
      events.push({time:t+Number(duration),i,station:b,departure:false});
    });
    events.sort((a,b)=>a.time-b.time || Number(a.departure)-Number(b.departure));
    const moving = new Set();
    const timeline = Array.from({length:24},()=>({requests:0,served:0}));
    let requests=0, served=0;
    for (const event of events) {
      if (event.time >= hour*60) break;
      const s=stations.get(event.station);
      const bucket=timeline[Math.floor(event.time/60)];
      if (event.departure) {
        requests++;
        bucket.requests++;
        if (!s.count) { s.lost++; continue; }
        served++;
        bucket.served++;
        moving.add(event.i);
        s.count--;
        s.out++;
      } else if (moving.delete(event.i)) {
        if (s.count === capacity) s.blocked++;
        else { s.count++; s.arrivals++; }
      }
    }
    const data = Array.from(stations.values());
    return {data, timeline, requests, served, lost:requests-served,
      blocked:total(data,'blocked'), transit:moving.size, stats};
  }

  // Search a bounded neighborhood of the current plan. Prefer fewer
  // rejected departures, then fewer blocked returns, then smaller loads.
  function suggest(rows, config) {
    const base = mobility(rows,config);
    if (rows.length>600 || base.data.length>10)
      throw Error('La búsqueda admite hasta 600 viajes y 10 estaciones.');
    let best;
    for (const a of base.data) for (const b of base.data) {
      if (a===b) continue;
      const max = Math.min(8,config.initial+a.moved,config.capacity-config.initial-b.moved);
      for(let n=1;n<=max;n++){
        const move=[a.name,b.name,n];
        const r=mobility(rows,{...config,transfers:[...config.transfers,move]});
        const gain=base.lost-r.lost, freed=base.blocked-r.blocked;
        if(gain<0 || (!gain && freed<=0)) continue;
        const score=gain*(rows.length+1)*10 + freed*10 - n;
        if(!best || score>best.score) best={move,gain,freed,score};
      }
    }
    return best;
  }

  function collections(rows, {advance, rates}) {
    const ledger = invoices(rows).data.map(([id,customer,status,days,due])=>{
      const cents = Math.round(Number(due)*100);
      const age = cents ? days + advance : 0;
      const band = age === 0 ? 0 : age<=30 ? 1 : age<=60 ? 2 : 3;
      return {id,customer,cents,age,band,expected:Math.round(cents*rates[band]/100)};
    });
    const bands = ['Al día','1–30 días','31–60 días','Más de 60'].map((name,i)=>{
      const records = ledger.filter(r=>r.band===i && r.cents);
      return {name, count:records.length, amount:total(records,'cents'), expected:total(records,'expected')};
    });
    const customers = new Map();
    for (const r of ledger) {
      if (!r.cents) continue;
      if (!customers.has(r.customer)) customers.set(r.customer,{name:r.customer,balance:0,risk:0,oldest:0});
      const c = customers.get(r.customer);
      c.balance += r.cents;
      c.risk += r.cents-r.expected;
      c.oldest = Math.max(c.oldest,r.age);
    }
    return {ledger,bands,balance:total(ledger,'cents'),overdue:total(ledger,'cents')-bands[0].amount,
      expected:total(ledger,'expected'),customers:[...customers.values()].sort((a,b)=>b.risk-a.risk)};
  }

  function network(rows, {from,to,load,disabled,limit}) {
    const names = new Set(rows.flatMap(([a,b])=>[a,b]));
    if (names.size>60) throw Error('El simulador admite hasta 60 nodos.');
    if (!names.has(from) || !names.has(to)) throw Error('Elegí dos nodos de la red.');
    const seen = new Set();
    const links = rows.map(([a,b,ms,capacity],id)=>{
      const delay = number(ms,true), mbps=number(capacity,true);
      const key = JSON.stringify([a,b]);
      if (a===b || seen.has(key) || !mbps) throw Error('Revisá los enlaces duplicados, circulares o sin capacidad.');
      seen.add(key);
      return {id,a,b,delay,mbps,active:!disabled.includes(id) && mbps>=load};
    });
    function solve(exclude=-1) {
      if (from===to) return {metric:0,data:[[from,0,0]],ids:[]};
      const valid = links.filter(l=>l.active && l.id!==exclude);
      const edges = valid.map(l=>[l.a,l.b,l.delay]);
      if (![from,to].every(n=>valid.some(l=>l.a===n || l.b===n))) return null;
      try {
        const path = route(edges,from,to);
        const ids = path.data.slice(1).map(([name],i)=>
          valid.find(l=>l.a===path.data[i][0] && l.b===name).id);
        return {...path,ids};
      } catch (err) {
        if (err.message==='No hay ruta en ese sentido.') return null;
        throw err;
      }
    }
    const best = solve();
    // Every different simple route omits at least one edge of the best path.
    const failures = (best?.ids || []).map(id=>({id, backup:solve(id)}));
    const alternative = failures.map(f=>f.backup).filter(Boolean).sort((a,b)=>a.metric-b.metric)[0];
    return {links,names:[...names],best,failures,alternative,
      critical:failures.filter(f=>!f.backup || f.backup.metric>limit).length};
  }
  return {purchases,mobility,collections,network,suggest};
})();
if (typeof module !== 'undefined') module.exports = Models;
