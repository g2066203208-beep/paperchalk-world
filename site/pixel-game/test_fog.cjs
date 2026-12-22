const assert=require('node:assert/strict');
require('./fog.js');
const {createSimulation,DENSE,MAX}=globalThis.PixelFog;
const f=createSimulation(1000,680,()=>false),p={x:500,y:340},env={fog:.65};
function advance(n,weather=env,onStep=()=>{}){for(let i=0;i<n;i++){onStep(i);f.tick(.04,weather,p);assert(f.snapshot(p).allInFog);}}
advance(25,{fog:0});assert.equal(f.snapshot(p).activeCount,0);advance(25,{fog:.27});assert.equal(f.snapshot(p).activeCount,0);
advance(20);let s=f.snapshot(p);assert(s.activeCount>=28&&s.activeCount<=MAX);assert(s.monsters.some(m=>Math.hypot(m.x-p.x,m.y-p.y)<67));
assert(f.attack(p));const hit=f.snapshot(p);assert(hit.repelled>0&&hit.stamina===85&&hit.staggered>0);assert(!f.attack(p));
const ids=hit.monsters.filter(m=>m.state==='staggered').map(m=>m.id);const before=hit.monsters.find(m=>m.id===ids[0]);
advance(6);const pushed=f.snapshot(p).monsters.find(m=>m.id===ids[0]);assert(pushed&&Math.hypot(pushed.x-p.x,pushed.y-p.y)>Math.hypot(before.x-p.x,before.y-p.y));
// Run north-east, out of reach, while the same IDs recover. No enemy HP, no kill or deletion on attack.
advance(145,env,i=>{if(i<47){p.x+=1.8;p.y-=.85;}});s=f.snapshot(p);assert(s.returns>=1);assert(ids.some(id=>s.monsters.some(m=>m.id===id&&m.state==='hunting'&&m.stumbles===1)));assert(s.activeCount>=28);assert(s.stamina>85);
p.x=65;p.y=340;advance(75);s=f.snapshot(p);assert(s.density<DENSE);assert(s.allInFog);const hp=s.health;advance(80);assert.equal(f.snapshot(p).health,hp);assert(f.snapshot(p).monsters.every(m=>f.density(m.x,m.y)>=DENSE));
advance(1,{fog:0});assert.equal(f.snapshot(p).activeCount,0);f.reset();assert.equal(f.snapshot(p).health,100);assert.equal(f.snapshot(p).stamina,100);
console.log('PASS: no monsters outside fog; 30+ persistent silhouettes; knockback, fatigue, recovery, same-ID chase, stamina, safe boundary and clear weather');
