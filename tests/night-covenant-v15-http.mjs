import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({headless:true});
try{
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[],statuses=new Map();
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>statuses.set(new URL(r.url()).pathname.split('/').pop(),r.status()));
 const url=new URL(process.argv[2]);url.searchParams.set('view','city');
 assert.equal((await p.goto(url.href,{waitUntil:'load',timeout:90000})).status(),200);
 await p.waitForFunction(()=>window.ready===true,{},{timeout:120000});
 for(const f of ["metric.js","physics.js","scene.js","environment.js","world.js","architecture.js","climate.js","humanoid.js","combat.js","atlas.js","citylife.js","runtime.js"])assert.equal(statuses.get(f),200,f);
 const result=await p.evaluate(()=>{Game.setPaused(true);autoClock=false;Game.tick();let masks=new Set(),samples=[];for(let i=0;i<12;i++){let p=Humanoid.profile(i);let c=Hunter.render(0,'idle',null,false,p),a=c.getContext('2d').getImageData(0,0,160,104).data;let mask='';for(let j=3;j<a.length;j+=4)mask+=a[j]>=128?'1':'0';masks.add(mask);}for(let i=0;i<72;i++){let p=Humanoid.profile(i),[a]=CrowdAtlas.get({profile:p,face:1,state:'idle',phase:0});let lo=Infinity,hi=-Infinity;for(let j=0;j<a.length;j+=6){lo=Math.min(lo,a[j+1]);hi=Math.max(hi,a[j+1]);}samples.push({error:Math.abs((hi-lo+1)/PPM-p.height),sole:hi});}return {hero:player.h,ppm:PPM,masks:masks.size,samples,citizens:civilians.length}});
 assert.equal(result.hero,1.6);assert.equal(result.ppm,32);assert.ok(result.masks>=10);assert.equal(result.citizens,24);assert.ok(result.samples.every(x=>x.error<=1/32+1e-8&&x.sole===-1));
 await p.evaluate(()=>{Game.startHorde();Game.tick()});
 assert.equal(await p.evaluate(()=>zombies.length),1000);assert.deepEqual(errors,[]);
 console.log(JSON.stringify(result));
}finally{await b.close();}
