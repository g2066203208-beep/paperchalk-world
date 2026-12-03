import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({headless:true});
try {
 for(const forest of [true,false]){
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[],status=new Map();
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>status.set(new URL(r.url()).pathname.split('/').pop(),r.status()));
 const url=new URL(process.argv[2]);if(forest)url.searchParams.set('view','forest');
 assert.equal((await p.goto(url.href,{waitUntil:'load',timeout:90000})).status(),200);
 await p.waitForFunction(()=>window.ready===true,{},{timeout:120000});
 for(const f of ['physics.js','scene.js','environment.js','humanoid.js','combat.js','atlas.js','runtime.js'])assert.equal(status.get(f),200,f);
 await p.evaluate(()=>{Game.setPaused(true);Game.tick()});
 const initial=await p.evaluate(()=>({x:Game.player.x,trees:Game.stats.trees,lights:Game.stats.lights,count:Game.combat.zombies.length,visible:Game.stats.depth.visible,beam:Game.lights.some(l=>l.beam)}));
 assert.equal(initial.trees,59);assert.ok(initial.lights>=23&&initial.beam);assert.equal(initial.count,forest?0:1000);
 if(forest){assert.ok(initial.visible>0);await p.keyboard.down('d');await p.evaluate(()=>Game.tick(1/60,120));await p.keyboard.up('d');assert.ok(await p.evaluate(x=>Game.player.x>x+1,initial.x));}
 else{const perf=await p.evaluate(()=>{let a=[];for(let i=0;i<120;i++){let t=performance.now();Game.tick();if(i>=40)a.push(performance.now()-t)}a.sort((a,b)=>a-b);return {p50:a[39],p95:a[75],n:zombies.length,visible:Game.stats.crowd.visible};});assert.equal(perf.n,1000);console.log(JSON.stringify(perf));}
 assert.deepEqual(errors,[]);console.log(JSON.stringify(initial));await p.close();
 }
}finally{await b.close();}
