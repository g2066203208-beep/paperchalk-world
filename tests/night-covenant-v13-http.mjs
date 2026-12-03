import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[],status=new Map();
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>status.set(new URL(r.url()).pathname.split('/').pop(),r.status()));
 let url=new URL(process.argv[2]);url.searchParams.set('view','city');
 assert.equal((await p.goto(url.href,{waitUntil:'load',timeout:90000})).status(),200);
 await p.waitForFunction(()=>window.ready===true,{},{timeout:120000});
 for(const f of ["physics.js","scene.js","environment.js","world.js","architecture.js","climate.js","humanoid.js","combat.js","atlas.js","citylife.js","runtime.js"])assert.equal(status.get(f),200,f);
 await p.evaluate(()=>{Game.setPaused(true);autoClock=false;Game.tick()});
 const npc=await p.evaluate(()=>{let a=civilians.map(n=>n.x);Game.tick(1/60,240,false);return {count:civilians.length,moved:civilians.filter((n,i)=>Math.abs(n.x-a[i])>.2).length,free:civilians.filter(n=>worldPhysics.free(n)).length}});
 assert.equal(npc.count,24);assert.ok(npc.moved>=20);assert.equal(npc.free,24);
 assert.ok(await p.evaluate(()=>Game.testPlace(25.2,.002,STREET)));
 await p.keyboard.press('v');assert.equal(await p.evaluate(()=>Game.combat.driving),'car-0');
 const on=await p.evaluate(()=>{Game.setClimate(22,'rain');Game.tick();return Game.snapshot()});
 await p.locator('#headlights').click();assert.equal(await p.evaluate(()=>driving.headlights),false);
 const off=await p.evaluate(()=>{Game.tick();return Game.snapshot()});assert.notEqual(on,off);
 await p.locator('#headlights').click();await p.keyboard.down('d');await p.evaluate(()=>Game.tick(1/60,120,false));await p.keyboard.up('d');await p.evaluate(()=>Game.tick());
 const drive=await p.evaluate(()=>({x:player.x,speed:Game.combat.speed,angle:driving?.wheelAngle}));assert.ok(drive.x>32&&drive.speed>5&&Math.abs(drive.angle)>10);
 await p.evaluate(()=>{reset();Game.setPaused(true);autoClock=false;Game.startHorde();Game.tick()});
 const perf=await p.evaluate(()=>{let a=[];for(let i=0;i<120;i++){let t=performance.now();Game.tick();if(i>=40)a.push(performance.now()-t)}a.sort((a,b)=>a-b);return {n:zombies.length,citizens:civilians.length,median:a[39],p95:a[75],visible:Game.stats.crowd.visible}});
 assert.equal(perf.n,1000);assert.equal(perf.citizens,24);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({npc,drive,perf,errors}));
}finally{await browser.close();}
