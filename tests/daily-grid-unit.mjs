import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../site/daily-grid/app.js',import.meta.url),'utf8').split('const $=')[0];
const ctx=vm.createContext({});vm.runInContext(src,ctx);
const {generate,assess,optimal,random}=ctx;
for(let day=20000;day<21000;day++){
 const g=generate(day),a=assess(g.w,g.n,g.t,g.best.cells);
 assert.equal(a.valid,true);assert.equal(a.cost,g.best.cost);
 assert.equal(JSON.stringify(g.w),JSON.stringify(generate(day).w));
}
for(let day=1;day<=100;day++){
 const n=3,t=[0,2,7],r=random(day),w=Array.from({length:9},()=>Math.floor(r()*4)+1);t.forEach(i=>w[i]=0);
 let brute=Infinity;for(let m=0;m<512;m++){
  const a=assess(w,n,t,Array.from({length:9},(_,i)=>i).filter(i=>m>>i&1));if(a.valid)brute=Math.min(brute,a.cost);
 }
 assert.equal(optimal(w,n,t).cost,brute);
}
console.log('PASS: 1000 daily puzzles; 100 brute-force exact cost comparisons');
