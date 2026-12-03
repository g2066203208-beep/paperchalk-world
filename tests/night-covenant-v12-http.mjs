import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({headless:true});
try{
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[],statuses=new Map();
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>statuses.set(new URL(r.url()).pathname.split('/').pop(),r.status()));
 let url=new URL(process.argv[2]);url.searchParams.set('view','forest');
 assert.equal((await p.goto(url.href,{waitUntil:'load',timeout:90000})).status(),200);
 await p.waitForFunction(()=>window.ready===true,{},{timeout:120000});
 for(const f of ["physics.js","scene.js","environment.js","world.js","architecture.js","climate.js","humanoid.js","combat.js","atlas.js","runtime.js"])assert.equal(statuses.get(f),200,f);
 await p.evaluate(()=>{Game.setPaused(true);autoClock=false;Game.tick()});
 const state=()=>p.evaluate(()=>({x:player.x,y:player.y,z:player.z,cut:cutawayId(),free:worldPhysics.free(player),count:facades.length}));
 const tick=async(n,render=true)=>p.evaluate(([n,render])=>Game.tick(1/60,n,render),[n,render]);
 assert.ok(await p.evaluate(()=>Game.testPlace(116.456,.002,STREET)));
 let outside=await state();assert.equal(outside.count,7);assert.equal(outside.cut,'');
 await p.keyboard.press('e');await tick(200);let entry=await state();assert.equal(entry.cut,'ranger');assert.ok(entry.z>.6&&entry.free);
 await p.keyboard.press('e');await tick(200);let exit=await state();assert.equal(exit.cut,'');assert.ok(exit.z< -2.75&&exit.free);
 assert.ok(await p.evaluate(()=>Game.testPlace(95,.002,STREET)));
 await p.keyboard.down('d');await p.keyboard.down('Shift');await tick(700,false);await p.keyboard.up('Shift');await p.keyboard.up('d');await tick(20);let walk=await state();assert.ok(walk.x>139&&walk.free);
 for(const portal of await p.evaluate(()=>portals.filter(p=>facades.some(f=>f.id===p.id)).map(p=>({id:p.id,x:p.x})))){
  assert.ok(await p.evaluate(x=>{entryTransit=null;LANE=STREET;return Game.testPlace(x,.002,STREET)},portal.x));
  await p.keyboard.press('e');await tick(200,false);await tick(1);let inside=await state();assert.equal(inside.cut,portal.id);assert.ok(inside.free&&inside.z>.6,portal.id);
  await p.keyboard.press('e');await tick(200,false);await tick(1);let outside=await state();assert.equal(outside.cut,'');assert.ok(outside.free&&outside.z< -2.75,portal.id);
 }
 assert.ok(await p.evaluate(()=>facades.every(f=>!worldPhysics.free({...player,h:1.68,w:.38,d:.36},f.x+.3,.12,0))));
 assert.deepEqual(errors,[]);console.log(JSON.stringify({outside,entry,exit,walk,errors}));
}finally{await b.close();}
