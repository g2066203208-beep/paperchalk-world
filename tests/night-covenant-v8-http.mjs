import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({headless:true});
try {
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[],status=new Map();
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>status.set(new URL(r.url()).pathname.split('/').pop(),r.status()));
 assert.equal((await p.goto(process.argv[2],{waitUntil:'load',timeout:90000})).status(),200);
 await p.waitForFunction(()=>window.ready===true&&window.Game?.combat?.zombies?.length>0,{},{timeout:90000});
 for(const f of ['physics.js','scene.js','humanoid.js','combat.js','runtime.js'])assert.equal(status.get(f),200,f);
 const tick=async(n,render=true)=>p.evaluate(([n,render])=>Game.tick(1/60,n,render),[n,render]);
 const state=()=>p.evaluate(()=>({x:player.x,z:player.z,door:portals[0].door.angle,free:worldPhysics.free(player),transit:!!entryTransit,hits:carHits,dead:deadCount}));
 const move=async(k,n)=>{await p.keyboard.down(k);await tick(n,false);await p.keyboard.up(k);await tick(12);};
 // Isolate entry-path test from horde interference.
 await p.evaluate(()=>{Game.setPaused(true);zombies=[];hordeOn=false;spawnLeft=0;Game.tick(1/60,1)});
 await move('d',120);let walk=await state();assert.ok(walk.x>30.5&&walk.z===-2.8&&walk.door>1.5&&walk.free);
 await move('a',65);await p.keyboard.press('e');await tick(200);let entry=await state();assert.ok(entry.z>.6&&entry.free&&!entry.transit&&entry.door<.12);
 await p.keyboard.press('e');await tick(200);let exit=await state();assert.ok(exit.z< -2.75&&exit.free&&!exit.transit);
 // Original normal horde; drive with actual keyboard input.
 await p.evaluate(()=>{reset();Game.setPaused(true);Game.tick(1/60,1)});await p.keyboard.press('v');
 assert.equal(await p.evaluate(()=>Game.combat.driving),'car-0');await p.keyboard.down('d');await tick(180,false);await p.keyboard.up('d');await tick(1);
 let car=await state();assert.ok(car.x>35&&car.hits>0&&car.dead>=car.hits);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({walk,entry,exit,car,errors}));
}finally{await b.close();}
