const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

function loadApp() {
  const read = file => fs.readFileSync(path.join(__dirname,file),'utf8');
  const elements = new Map();
  let download;
  function element() {
    return {
      children:[],
      append(child) { this.children.push(child); },
      replaceChildren() { this.children=[]; },
      insertRow() {
        const row = element();
        this.append(row);
        return row;
      },
      setAttribute(name,value) { this[name] = value; },
      click() { download = this.href; }
    };
  }
  const html = read('index.html');
  for (const match of html.matchAll(/id="([^"]+)"/g)) elements.set(match[1],element());
  const get = id => elements.get(id);
  const context = vm.createContext({
    document:{getElementById:get,createElement:element,querySelectorAll:()=>get('nav').children},
    location:{hash:''}, window:{}, URL, Blob, setTimeout:()=>{}
  });
  vm.runInContext(read('analysis.js'),context);
  vm.runInContext(read('ui.js'),context);
  return {get, context, async csv() {
    get('download').onclick();
    const text = await (await fetch(download)).text();
    URL.revokeObjectURL(download);
    return text;
  }};
}

for (const [key, metric, custom, expected, last] of [
  ['stock','86','A,5,30,6,2','3','A,5,8,3'],
  ['viajes','6','Norte,Sur,12','1','Sur,0,1,—,1'],
  ['cobros','118.500','1,A,10,5,3','5','1,A,Vencida,3,5.00'],
  ['rutas','7','A,D,18','18','D,18,18']
]) {
  test(key + ' · ejemplo, edición, CSV, error y reinicio con DOM simulado',async () => {
    const {get,context,csv} = loadApp();
    context.location.hash = '#'+key;
    context.window.onhashchange();
    assert.equal(get('metric').textContent,metric);
    const header = get('input').value.split('\n')[0];
    get('input').value = header+'\n'+custom;
    get('form').oninput();
    assert.ok(get('result').hidden);
    get('form').onsubmit({preventDefault(){}});
    assert.equal(get('metric').textContent,expected);
    assert.ok((await csv()).endsWith(last));
    get('input').value = 'error';
    get('form').onsubmit({preventDefault(){}});
    assert.ok(get('result').hidden && get('error').textContent);
    get('reset').onclick();
    assert.equal(get('metric').textContent,metric);
  });
}
