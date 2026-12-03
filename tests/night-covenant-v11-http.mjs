import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({headless:true});
try{
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[],statuses=new Map();
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>statuses.set(new URL(r.url()).pathname.split('/').pop(),r.status()));
 let url=new URL(process.argv[2]);url.searchParams.set('view','forest');
 assert.equal((await p.goto(url.href,{waitUntil:'load',timeout:90000})).status(),200);
 await p.waitForFunction(()=>window.ready===true,{},{timeout:120000});
 for(const f of ['physics.js','scene.js','environment.js','world.js','climate.js','humanoid.js','combat.js','atlas.js','runtime.js'])assert.equal(statuses.get(f),200,f);
 await p.evaluate(()=>{Game.setPaused(true);autoClock=false;Game.tick()});
 const state=()=>p.evaluate(()=>({x:player.x,y:player.y,z:player.z,transit:!!entryTransit,free:worldPhysics.free(player)}));
 const tick=async(n,render=true)=>p.evaluate(([n,render])=>Game.tick(1/60,n,render),[n,render]);
 assert.equal(await p.evaluate(()=>Game.districts.length),9);
 await p.locator('#mapOpen').click();assert.ok(await p.locator('#worldMap').isVisible());await p.locator('#mapOpen').click();
 assert.ok(await p.evaluate(()=>Game.testPlace(116.456,.002,STREET)));
 await p.keyboard.press('e');await tick(200);let entry=await state();assert.ok(entry.z>.6&&entry.free&&!entry.transit);
 await p.keyboard.press('e');await tick(200);let exit=await state();assert.ok(exit.z< -2.75&&exit.free);
 assert.ok(await p.evaluate(()=>Game.testPlace(95,.002,STREET)));
 await p.keyboard.down('d');await p.keyboard.down('Shift');await tick(700,false);await p.keyboard.up('Shift');await p.keyboard.up('d');await tick(20);let walk=await state();assert.ok(walk.x>139&&walk.free);
 assert.ok(await p.evaluate(()=>Game.testPlace(122,.002,STREET)));await p.keyboard.press('e');await tick(200);await p.keyboard.down('d');await tick(530,false);await p.keyboard.up('d');await tick(10);let tower=await state();assert.ok(tower.y>=6&&tower.free);
 let climate=await p.evaluate(()=>{Game.setClimate(12,'clear');let day=Game.snapshot();Game.setClimate(22,'rain');let night=Game.snapshot();return {different:day!==night,weather:Game.climate.weather,wet:Game.climate.wetness}});assert.ok(climate.different&&climate.weather==='rain'&&climate.wet===1);
 await p.evaluate(()=>{Game.testPlace(28.05,.002,STREET);Game.startHorde();Game.tick()});assert.equal(await p.evaluate(()=>Game.combat.zombies.length),1000);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({entry,exit,walk,tower,climate,errors}));
}finally{await b.close();}
