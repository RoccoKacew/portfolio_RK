'use strict';
const el=id=>document.getElementById(id);
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(x,d=2)=>x.toLocaleString('es-AR',{maximumFractionDigits:d});
const cash=x=>'$'+fmt(x);
const num=id=>Number(el(id).value);
const field=(id,label,value,min=0,max=1e9,step='any')=>`<label>${label}<input id="${id}" type="number" required value="${value}" min="${min}" max="${max}" step="${step}"></label>`;
const options=(id,label,items,i=0)=>`<label>${label}<select id="${id}">${items.map((x,j)=>`<option value="${j}" ${i===j?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`;
const action=(id,label,primary=false)=>`<button id="${id}" class="${primary?'primary':''}" type="button">${label}</button>`;
const panel=(heading,body)=>`<section class="panel"><h3>${heading}</h3>${body}</section>`;
const kpis=items=>`<div class="stats">${items.map(([a,b,c=''])=>`<div class="stat"><small>${a}</small><b>${b}</b><small>${c}</small></div>`).join('')}</div>`;
const table=(head,rows)=>`<div class="scroll"><table><thead><tr>${head.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function download(file,data,type='text/plain'){
 const url=URL.createObjectURL(new Blob([data],{type}));
 const link=document.createElement('a');link.href=url;link.download=file;link.click();
 setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function csv(file,rows){
 const cell=x=>'"'+String(x).replace(/^[=+@-]/,c=>typeof x==='string'?"'"+c:c).replaceAll('"','""')+'"';
 download(file+'.csv','\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n'),'text/csv');
}
const stash=(key,x)=>{try{localStorage.setItem('rk3-'+key,JSON.stringify(x));return true}catch{return false}};
const read=(key,init)=>{try{return JSON.parse(localStorage.getItem('rk3-'+key))??init}catch{return init}};
function safeInputs(root='lab'){
 const bad=el(root).querySelector('input:invalid');
 if(bad){bad.reportValidity();return false}
 return true;
}
const lab=el('lab');

