'use strict';

function trips() {
  const areas=['Palermo','Retiro','Recoleta','Belgrano','Centro','Puerto Madero'];
  const rows=[];
  let seed=271;
  function pick(n) {
    seed=seed*16807%2147483647;
    return seed%n;
  }
  for (let h=6;h<23;h++) {
    const morning=h>=7 && h<=9, evening=h>=17 && h<=19;
    for(let i=0;i<(morning||evening?24:9);i++){
      const home=pick(3), office=pick(3)+3;
      const a=morning?home:evening?office:pick(6);
      const b=morning?office:evening?home:(a+1+pick(5))%6;
      rows.push([areas[a],areas[b],8+pick(33),h*60+pick(60)]);
    }
  }
  return rows.sort((a,b)=>a[3]-b[3]);
}

const cases = {
  stock:{
    name:'Inventario', title:'Planificación de compras', sector:'Operaciones',
    question:'¿Qué comprar primero cuando el presupuesto no alcanza?',
    description:'Proyectá la demanda, simulá demoras y asigná el presupuesto entre productos que se compran por bulto.',
    color:'#175ddc', light:'#e5efff', tags:['Cobertura','Presupuesto','Compras por lote'],
    fields:['producto','stock','ventas_30d','plazo_dias','reserva','precio_ars','unidades_bulto'],
    labels:['Producto','Stock','Ventas 30 d','Plazo (d)','Reserva','ARS / u.','U. / bulto'],
    extra:[100,1], config:{demand:100,delay:0,horizon:7,budget:190000},
    presets:{'Demanda alta':{demand:150},'Proveedor demorado':{delay:6},'Caja ajustada':{budget:65000}},
    rows:[['Bolsa kraft',88,450,6,25,310,25],['Etiqueta térmica',125,375,8,32,290,10],
      ['Caja mediana',44,310,7,30,620,10],['Film estirable',36,64,5,6,3800,4],
      ['Rollo de cinta',27,182,6,15,980,6],['Sobre acolchado',98,195,9,15,380,20],
      ['Caja reforzada',18,88,10,10,1400,5],['Precinto',350,430,4,40,110,50]],
    method:'Se proyectan ventas diarias a partir de los últimos 30 días. El objetivo cubre el plazo, la demora y los días adicionales, más la reserva. Se asignan bultos completos por menor cobertura actual, con desempate por faltante. Es una política de prioridad, no una optimización global de costos.'
  },
  viajes:{
    name:'Movilidad',title:'Redistribución de bicicletas',sector:'Movilidad urbana',
    question:'¿Dónde conviene ubicar la flota antes de la hora pico?',
    description:'Reproducí una jornada de viajes, trasladá bicicletas entre estaciones y medí cuántas salidas recuperás.',
    color:'#007d68',light:'#d8f4ec',tags:['Simulación','Capacidad','Demanda horaria'],
    fields:['origen','destino','minutos','salida_min'], labels:['Origen','Destino','Duración (min)','Min. desde 00 h'],
    extra:[480],config:{hour:10,capacity:24,initial:12,transfers:[]},rows:trips(),
    presets:{'Pico de mañana':{hour:9},'Mediodía':{hour:13},'Día completo':{hour:24}},
    method:'Cada estación empieza con la misma dotación, ajustada por tus traslados. Se procesan los eventos anteriores a la hora de corte, con llegadas antes de salidas simultáneas. Si falta una bicicleta se pierde el viaje. Si no hay lugar al llegar, la bicicleta queda en espera fuera del sistema. Datos sintéticos inspirados en el sistema porteño.'
  },
  cobros:{
    name:'Cobranzas',title:'Riesgo de cobranza',sector:'Finanzas',
    question:'¿Qué clientes concentran el riesgo de la cartera?',
    description:'Registrá pagos parciales y compará escenarios de recupero según la antigüedad de cada factura.',
    color:'#a54b18',light:'#fff0dc',tags:['Mora','Flujo de caja','Pagos parciales'],
    fields:['factura','cliente','importe','pagado','dias_mora'],labels:['Factura','Cliente','Importe ARS','Pago ARS','Mora (d)'],
    extra:[],config:{advance:0,rates:[98,85,60,30]},
    presets:{'En 30 días':{advance:30},'Cobro favorable':{rates:[100,95,80,60]},'Estrés de caja':{rates:[85,60,35,10]}},
    rows:[['F-204','Litoral',358000,85000,45],['F-205','Casa Lago',298000,45000,12],
      ['F-206','Taller Sur',175000,0,0],['F-207','Litoral',220000,0,72],['F-208','Marea',92000,12000,58],
      ['F-209','Punto Norte',140000,30000,22],['F-210','Casa Lago',78000,78000,0],
      ['F-211','Marea',356000,0,0],['F-212','Taller Sur',122000,0,94]],
    method:'Se calcula en centavos. El recupero esperado es el saldo de cada factura por la tasa del tramo, redondeado por factura. El riesgo es la diferencia con el saldo. El avance de días supone que las facturas al día vencen hoy y que no hay pagos nuevos. Las tasas son hipótesis editables.'
  },
  rutas:{
    name:'Redes',title:'Resiliencia de red',sector:'Infraestructura',
    question:'¿Qué pasa si se corta el enlace más importante?',
    description:'Interrumpí enlaces, exigí capacidad mínima y encontrá una ruta alternativa con Dijkstra.',
    color:'#7047c6',light:'#f0e9ff',tags:['Grafos','Latencia','Tolerancia a fallos'],
    fields:['origen','destino','ms','mbps'],labels:['Origen','Destino','Latencia (ms)','Capacidad (Mbps)'],
    extra:[1000],config:{from:'BUE',to:'LIM',load:50,limit:68,disabled:[]},
    presets:{'Alta demanda':{load:260},'Latencia estricta':{limit:40},'Sin restricciones':{load:0,disabled:[]}},
    rows:[['BUE','COR',11,500],['BUE','ROS',6,350],['BUE','MVD',5,150],['ROS','COR',4,400],
      ['ROS','ASU',14,200],['COR','SCL',19,450],['COR','ASU',16,500],['MVD','SAO',23,140],
      ['ASU','SAO',13,250],['ASU','LIM',36,200],['SCL','LIM',23,400],['SAO','LIM',48,300]],
    method:'Los enlaces son dirigidos. Se excluyen los enlaces cortados o sin capacidad suficiente. Dijkstra calcula la ruta de menor latencia. Se retira por turno cada tramo de esa ruta y se vuelve a calcular. La mejor de esas alternativas puede compartir otros tramos. Las latencias son ilustrativas.'
  }
};
if (typeof module !== 'undefined') module.exports = cases;
