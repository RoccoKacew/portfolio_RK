'use strict';
// Side cutaway. Each layer shares its index with the price and compatibility model.
function tower({parts,ids,sticks},active,categories){
 const [cpu,board,ram,gpu,disk,psu,box]=ids;
 const white=box===2,frame=white?'#dbe4ee':'#374355',trim=white?'#91a4bb':'#192332';
 const repeats=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const rect=(x,y,w,h,fill,r=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
 const line=(x,y,x2,y2,c,w=1)=>`<path d="M${x} ${y}L${x2} ${y2}" stroke="${c}" stroke-width="${w}"/>`;
 const label=(x,y,t,c='#eaf3ff',size=11)=>`<text x="${x}" y="${y}" fill="${c}" font-family="monospace" font-size="${size}" font-weight="700">${t}</text>`;
 const fan=(x,y,r,rgb)=>`<g transform="translate(${x} ${y}) scale(${r/48})">
 <circle r="48" fill="#0a111d" stroke="#728399" stroke-width="1"/>
 <circle r="43" fill="url(#halo)" stroke="${rgb?'url(#rgb)':'#5b697a'}" stroke-width="4"/>
 <g class="rotor">${repeats(9,i=>`<path transform="rotate(${i*40})" d="M0 8Q-27 20 -15 36 Q-2 42 9 34 Q-5 26 8 8Z" fill="url(#blade)" />`)}</g>
 <circle r="12" fill="url(#steel)" stroke="#263345"/><circle r="8" fill="#162333"/></g>`;
 const layer=(id,x,y,w,h,body)=>`<g data-slot="${id}" tabindex="0" role="button" aria-label="Editar ${categories[id]} · ${parts[id][0]}" aria-pressed="${active===id}">
 ${body}<rect class="hit" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>
 <g class="pin" transform="translate(${x+11} ${y+10})"><circle r="10"/>${label(-3.6,4,id+1,'currentColor',12)}</g></g>`;
 const gradient=(id,colors)=>`<linearGradient id="${id}" x2="1" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
 return `<svg viewBox="0 0 540 424" aria-label="Interior del gabinete. Elegí una pieza">
 <defs>${gradient('steel',['#e1ecf4','#607088','#a5b3be'])}${gradient('blade',['#7b8fa8','#213041','#52667f'])}
 ${gradient('rgb',['#71ffe0','#65bffa','#b274ff','#ff8abc'])}
 <radialGradient id="halo"><stop stop-color="#111a2b"/><stop offset="1" stop-color="${box?'#275274':'#212733'}"/></radialGradient>
 <pattern id="mesh" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.8" fill="#060d16"/></pattern></defs>
 ${rect(45,383,52,17,trim)}${rect(407,383,52,17,trim)}
 <path d="M30 34L65 12H511L478 34Z" fill="${frame}"/><path d="M478 34L511 12V365L478 390Z" fill="${trim}"/>
 ${rect(30,32,450,358,frame,7)}${rect(41,42,427,335,'#0b111c') }
 ${layer(6,351,41,117,333,`${rect(350,43,116,331,trim)}${rect(351,44,115,330,'url(#mesh)')}
 ${repeats(box===2?2:3,i=>fan(409,box===2?128+i*151:101+i*106,box===2?54:49,box))}`)}
 ${fan(84,105,39,box)}
 ${rect(47,155,68,144,trim)}${rect(48,158,66,140,'url(#mesh)')}
 ${layer(1,128,50,210,240,`${rect(128,50,210,240,['#353e47','#243845','#41464e','#1e3144'][board])}
 ${repeats(24,i=>`<path d="M${136+i*8} 54v39l-6 12v141" fill="none" stroke="#8295a5" opacity=".32"/>`)}
 ${rect(135,75,27,103,'url(#steel)')}${repeats(6,i=>rect(137+i*4,79,2,93,'#344051'))}
 ${label(153,66,parts[1][0].split(' ').slice(0,2).join(' '))}
 ${repeats(6,i=>rect(321,81+i*18,11,12,'#151b22'))}${rect(135,260,182,13,'#131d2a')}`)}
 ${layer(0,172,84,88,88,`${rect(172,84,88,88,'#111b27') }${rect(179,91,74,74,'url(#steel)',5)}
 ${rect(184,96,64,64,'#b9c4ce') }${label(191,123,'RYZEN '+parts[0][0][6],'#182736',12)}
 ${label(193,142,parts[0][0].split(' ').pop(),'#314056',12)}${rect(185,154,62,3,cpu>2?'#fa714d':'#465669')}`)}
 ${layer(2,270,77,47,109,repeats(2,i=>`${rect(273+i*22,78,18,106,'#090f18')}
 ${i<sticks?rect(274+i*22,81,16,100,['#434962','#2a333e','#527063','#9bafc9'][ram])+rect(279+i*22,84,5,94,ram===0?'url(#rgb)':'#c1d3eb'):''}`))}
 ${layer(4,153,190,147,30,`${rect(153,190,147,30,'#101722') }${rect(158,194,135,22,disk===2?'#314057':'#1a5261') }
 ${label(177,209,'NVMe   '+parts[4][0].split(' ').slice(-2).join(' '))}${rect(288,195,7,20,'#cfab6a')}`)}
 ${layer(3,56,229,gpu===3?231:286,76,gpu?`${rect(56,229,gpu===3?231:286,76,gpu===3?'#dce7f2':gpu===2?'#384459':'#262d38',7)}
 ${repeats(gpu===3?2:3,i=>fan(97+i*70,267,32,false))}
 ${label(gpu===3?203:273,263,'GEFORCE',gpu===3?'#122133':'#eee')}
 ${label(gpu===3?203:273,279,['','RTX 5050','RTX 5060','5060 Ti'][gpu],gpu===3?'#122133':'#c9ff82')}
 ${rect(64,298,213,3,gpu===3?'#8295af':'#9dce68')}`:`${rect(56,229,286,76,'#111c2b') }${label(110,270,'+  Instalar placa de video')}`)}
 ${rect(41,312,302,65,trim)}
 ${layer(5,48,316,187,56,`${rect(48,316,187,56,psu===1?'#dbe6ec':'#172132') }${rect(50,317,79,54,'url(#mesh)')}
 ${label(143,350,parts[5][4]+' W',psu===1?'#152031':'#e4edfa',20)}`)}
 ${rect(243,320,93,48,'url(#mesh)')}
 ${repeats(4,i=>`<circle cx="${i%2?474:36}" cy="${i<2?38:384}" r="3" fill="url(#steel)"/>`)}</svg>`;
}
if(typeof module!=='undefined')module.exports=tower;

