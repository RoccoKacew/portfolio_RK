'use strict';
// RK01 = magic, original length, FNV-1a checksum, 256 little-endian counts, MSB-first payload.
const HEADER=1036,LIMIT=2097152;
function checksum(bytes){
 let h=2166136261;
 for(const b of bytes)h=Math.imul(h^b,16777619);
 return h>>>0;
}
function dictionary(counts){
 const nodes=[],codes=Array(256).fill('');let serial=0;
 counts.forEach((weight,byte)=>{if(weight)nodes.push({weight,byte,order:serial++})});
 if(!nodes.length)throw Error('Ingresá al menos un byte.');
 while(nodes.length>1){
  nodes.sort((a,b)=>b.weight-a.weight||b.order-a.order);
  const left=nodes.pop(),right=nodes.pop();
  nodes.push({left,right,weight:left.weight+right.weight,order:serial++});
 }
 function walk(node,path){
  if(node.byte!==undefined)codes[node.byte]=path||'0';
  else {walk(node.left,path+'0');walk(node.right,path+'1')}
 }
 walk(nodes[0],'');
 return {tree:nodes[0],codes};
}
function compress(bytes){
 if(bytes.length>LIMIT)throw Error('Tamaño máximo · 2 MiB.');
 const counts=new Uint32Array(256);
 for(const b of bytes)counts[b]++;
 const {codes}=dictionary(counts);
 let entropy=0,bits=0;
 counts.forEach((n,i)=>{if(n){bits+=n*codes[i].length;entropy+=n/bytes.length*Math.log2(bytes.length/n)}});
 const packed=new Uint8Array(HEADER+Math.ceil(bits/8)),view=new DataView(packed.buffer);
 packed.set([82,75,48,49]);view.setUint32(4,bytes.length,true);view.setUint32(8,checksum(bytes),true);
 counts.forEach((v,i)=>view.setUint32(12+i*4,v,true));
 let bit=0;
 for(const b of bytes)for(const digit of codes[b]){
  if(digit==='1')packed[HEADER+(bit>>3)]|=128>>(bit%8);
  bit++;
 }
 return {counts,codes,bits,entropy,packed};
}
function expand(bytes){
 if(bytes.length<HEADER||bytes.slice(0,4).join(',')!=='82,75,48,49')throw Error('El archivo no tiene un encabezado RK01.');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=v.getUint32(4,true);
 const counts=Array.from({length:256},(_,i)=>v.getUint32(12+i*4,true));
 if(!n||n>LIMIT||counts.reduce((a,b)=>a+b,0)!==n)throw Error('Frecuencias inválidas.');
 const {tree,codes}=dictionary(counts);
 const bits=counts.reduce((sum,f,i)=>sum+f*codes[i].length,0);
 if(bytes.length!==HEADER+Math.ceil(bits/8))throw Error('Longitud incorrecta.');
 const output=new Uint8Array(n);
 let cursor=tree,j=0;
 for(let i=0;i<bits;i++){
  const bit=bytes[HEADER+(i>>3)]&(128>>(i%8));
  if(tree.byte===undefined)cursor=bit?cursor.right:cursor.left;
  else if(bit)throw Error('Código inválido.');
  if(cursor.byte!==undefined){
   if(--counts[cursor.byte]<0)throw Error('Frecuencias inconsistentes.');
   output[j++]=cursor.byte;cursor=tree;
  }
 }
 if(j!==n||cursor!==tree||checksum(output)!==v.getUint32(8,true))throw Error('Falló la verificación del contenido.');
 return output;
}
if(typeof module!=='undefined')module.exports={expand,compress,checksum};
else {
 let packed,raw,name='mensaje.txt';
 lab.innerHTML=`<div id="summary"></div><div class="split">
 <div class="stack">${panel('Entrada',`<label>Texto UTF-8<textarea id="message" rows="6" maxlength="80000">Buenos Aires · Buenos Aires · Datos y algoritmos</textarea></label>
 <div class="actions">${action('sample','Probar 40 KB')}${action('clear','Vaciar')}</div>
 <label>O elegí un archivo de hasta 2 MiB<input type="file" id="source"></label><small id="filename"></small>
 <div class="actions">${action('encode','Guardar .rk',true)}${action('decode','Descargar original')}</div>
 <label>Abrir un archivo comprimido .rk<input type="file" id="archive" accept=".rk"></label>
 <div role="status" id="status"></div>`)}
 ${panel('Qué se está midiendo','<p>Huffman usa códigos cortos para los bytes frecuentes. La cabecera de 1.036 bytes incluye un histograma y una suma de control. En archivos chicos puede costar más que el ahorro. El control detecta errores accidentales, no autentica el contenido.</p><small>Todo ocurre en este navegador. La versión de consola <a href="huffman.cpp" style="text-decoration:underline">en C++17</a> verifica el tamaño de la carga útil.</small>')}
 </div><div class="stack" id="output"></div></div>`;
 function report(bytes,filename){
  const c=compress(bytes),back=expand(c.packed);
  if(back.some((v,i)=>v!==bytes[i]))throw Error('Los bytes no coinciden.');
  packed=c.packed;raw=back;name=filename;
  el('filename').textContent=name;
  el('summary').innerHTML=kpis([['Original',fmt(bytes.length)+' B'],['Comprimido',fmt(packed.length)+' B','Incluye cabecera'],['Entropía',fmt(c.entropy,4),'bits por byte'],['Código medio',fmt(c.bits/bytes.length,4),'bits por byte']]);
  const rows=Array.from(c.counts,(n,i)=>[i,n]).filter(r=>r[1]).sort((a,b)=>b[1]-a[1]);
  const bits=Array.from(bytes.slice(0,42),b=>c.codes[b]).join(' ');
  const freq=panel('Frecuencia de bytes',`<div class="canvas60"><div class="hist60">${rows.slice(0,12).map(([b,n],j)=>`<button type="button" aria-label="Byte ${b}, ${n} apariciones" data-byte="${j}" style="--bar:${n/rows[0][1]*125}px">${b.toString(16).toUpperCase().padStart(2,'0')}</button>`).join('')}</div><div id="byte60"></div></div>`,'Tocá una barra para inspeccionar el código. Se muestran hasta 12 valores hexadecimales.');
  el('output').innerHTML=freq+panel('Secuencia de bits · primeros 42 bytes',`<pre>${bits}</pre><p class="callout">El archivo ${packed.length<=bytes.length?'ahorra':'crece'} ${fmt(Math.abs(1-packed.length/bytes.length)*100)} % con cabecera. Carga útil · ${fmt(c.bits)} bits.</p>`)+
    panel('Diccionario · '+rows.length+' símbolos',table(['Hex','ASCII','Apariciones','Código','Bits'],rows.map(([i,n])=>[i.toString(16).padStart(2,'0'),i===32?'Espacio':i>=33&&i<127?String.fromCharCode(i):'·',n,c.codes[i],c.codes[i].length])));
  const inspect=j=>{
   const [b,n]=rows[j];
   el('byte60').textContent='Byte '+b+' · '+fmt(n)+' apariciones · '+fmt(100*n/bytes.length)+' % · '+c.codes[b];
   el('output').querySelectorAll('[data-byte]').forEach(node=>node.setAttribute('aria-pressed',String(Number(node.dataset.byte)===j)));
  };
  el('output').onclick=e=>{if(e.target.dataset.byte!=null)inspect(+e.target.dataset.byte)};
  inspect(0);
  el('status').textContent='Verificación correcta · original recuperado byte por byte.';
  el('encode').disabled=el('decode').disabled=false;
 }
 function fail(e){el('status').textContent=e.message;el('encode').disabled=el('decode').disabled=true;el('summary').innerHTML=el('output').innerHTML='';el('filename').textContent=''}
 function textChange(){try{report(new TextEncoder().encode(el('message').value),'mensaje.txt')}catch(e){fail(e)}}
 el('message').oninput=textChange;
 el('clear').onclick=()=>{el('message').value='';textChange()};
 el('sample').onclick=()=>{el('message').value='ABRACADABRA 0123456\n'.repeat(2000);textChange()};
 el('encode').onclick=()=>download(name+'.rk',packed,'application/octet-stream');
 el('decode').onclick=()=>download(name+'.recuperado',raw,'application/octet-stream');
 for(const id of ['source','archive'])el(id).onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
   if(file.size>LIMIT*2+HEADER)throw Error('Archivo demasiado grande.');
   const bytes=new Uint8Array(await file.arrayBuffer());
   if(id==='archive')report(expand(bytes),file.name.replace(/\.rk$/i,''));
   else report(bytes,file.name);
   el('message').value='';
  }catch(err){fail(err)}
  e.target.value='';
 };
 textChange();
}
