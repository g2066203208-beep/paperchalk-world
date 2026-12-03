import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({headless:true});
try {
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[],status=new Map();
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>status.set(new URL(r.url()).pathname.split('/').pop(),r.status()));
 assert.equal((await p.goto(process.argv[2],{waitUntil:'load',timeout:90000})).status(),200);
 await p.waitForFunction(()=>window.ready===true&&window.Game?.combat?.zombies?.length===1000,{},{timeout:120000});
 for(const f of ['physics.js','scene.js','humanoid.js','combat.js','atlas.js','runtime.js'])assert.equal(status.get(f),200,f);
 const r=await p.evaluate(()=>{Game.setPaused(true);let rows=[];for(let i=0;i<180;i++){let t=performance.now();Game.tick();if(i>=60)rows.push(performance.now()-t);}rows.sort((a,b)=>a-b);let max=0,bad=0,count=0;for(let i=0;i<72;i++)for(let face of [-1,1])for(let state of ['walk','run','idle','leap','grab'])for(let j=0;j<24;j++){let profile=Humanoid.profile(i),P=Humanoid.pose({profile,face,state,phase:j*Math.PI/12}),sc=profile.height/1.68;for(let side of ['l','r']){let h=P['h'+side],k=P['k'+side],a=P['a'+side],s=P['s'+side],e=P['e'+side],w=P['w'+side],len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);max=Math.max(max,Math.abs(len(h,k)-.39*sc),Math.abs(len(k,a)-.39*sc),Math.abs(len(s,e)-.29*sc),Math.abs(len(e,w)-.27*sc));if(((a[0]-h[0])*(k[1]-h[1])-(a[1]-h[1])*(k[0]-h[0]))*face<0)bad++;}count++;}return {total:zombies.length,moved:zombies.filter(z=>z.phase!==z.profile.phase).length,stats:Game.stats.crowd,median:rows[59],p95:rows[113],max,bad,count};});
 assert.equal(r.total,1000);assert.ok(r.moved>900);assert.ok(r.stats.visible>100);assert.equal(r.bad,0);assert.ok(r.max<1e-9);assert.deepEqual(errors,[]);console.log(JSON.stringify(r));
}finally{await b.close();}
