import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
const source=readFileSync('identity.js','utf8');
const outputs=[];
for(const crypto of [webcrypto,{}]){
  const el={};
  vm.runInNewContext(source,{document:{getElementById:()=>el},crypto,TextDecoder,atob});
  for(let i=0;i<50&&!el.textContent;i++) await new Promise(resolve=>setTimeout(resolve,10));
  assert.match(el.textContent,/^by : [^ ]+@[^ ]+$/);
  assert(!source.includes(el.textContent.split(' : ')[1]));
  outputs.push(el.textContent);
}
assert.equal(outputs[0],outputs[1]);
const ui=readFileSync('presensi.js','utf8');
assert(ui.includes('Monitor tap · Piket'));
assert(!ui.includes('p_uid'));
console.log('Attribution and monitor checks passed.');
