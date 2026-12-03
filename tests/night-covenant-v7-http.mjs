import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({headless:true});
try {
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[],status=new Map();
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>status.set(new URL(r.url()).pathname.split('/').pop(),r.status()));
 assert.equal((await p.goto(process.argv[2],{waitUntil:'load',timeout:90000})).status(),200);
 await p.waitForFunction(()=>window.ready===true&&window.Game?.combat?.zombies?.length>0,{},{timeout:90000});
 for(const f of ['physics.js','scene.js','humanoid.js','combat.js','runtime.js'])assert.equal(status.get(f),200,f);
 const result=await p.evaluate(()=>{Game.setPaused(true);Game.tick(1/60,1);let styles=new Set(Array.from({length:72},(_,i)=>Humanoid.profile(i).style));let z={x:24,y:0,z:.65,vx:1,face:1,state:'run',phase:1,profile:Humanoid.profile(9)};z.rag=Humanoid.ragdoll(z);for(let i=0;i<180;i++)Humanoid.solve(z,1/60,worldPhysics);return {styles:styles.size,nodes:Object.keys(z.rag.points).length,error:z.rag.error,finite:Object.values(z.rag.points).every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)),count:Game.combat.zombies.length+Game.combat.dead+Game.combat.remaining};});
 assert.equal(result.styles,12);assert.equal(result.nodes,18);assert.ok(result.finite&&result.error<.04);assert.equal(result.count,72);assert.deepEqual(errors,[]);
 console.log(JSON.stringify(result));
}finally{await b.close();}
