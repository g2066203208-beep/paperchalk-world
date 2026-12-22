const assert=require('node:assert/strict');require('./expedition.js');require('./fog.js');require('./radio.js');
const e=PixelExpedition.create(1647320),r=PixelRadio.create(e),map=e.map,p={...map.start,angle:0};
const clear={active:false,density:()=>0,inFog:()=>false,monsters:[]};
const step=(sec,f=clear)=>{for(let i=0;i<Math.round(sec*10);i++)r.advance(p,.1,f);};
assert(r.transmit('listen',p,clear));assert(r.snapshot().messages.some(m=>m.ch===0));assert(!r.transmit('sos',p,clear));step(1.6);
assert(r.transmit('contact',p,clear));const first=r.snapshot(true);assert(first.reports.some(a=>a.truth&&a.status==='pending'));assert(!('truth' in r.snapshot().reports[0]));assert(!('source' in r.snapshot().reports[0]));step(1.6);
assert(r.transmit('position',p,clear));assert(r.snapshot().reports.some(a=>a.kind==='position'&&a.status==='verified'));step(1.6);
const claim={x:p.x+100,y:p.y+50};assert(r.transmit('claim',p,clear,claim));assert(r.snapshot(true).reports.some(a=>a.kind==='position'&&!a.truth&&a.status==='pending'));step(1.6);
// The rally issues real navigation orders, not a virtual counter.
const s=map.survivors[0];const near=map.center(map.nearestCell(s.x+50,s.y));Object.assign(p,near);const start={x:s.x,y:s.y};assert(r.transmit('rally',p,clear));assert(r.snapshot().base&&r.snapshot().orders>0);step(2);assert(Math.hypot(s.x-start.x,s.y-start.y)>4);assert.equal(e.count(),1);
// Arriving at a genuine report, or finding the survivor, verifies the claim. Power off stops received reports.
r.setOn(false);const messages=r.snapshot().messages.length;step(12);assert.equal(r.snapshot().messages.length,messages);assert(!r.transmit('contact',p,clear));r.setOn(true);
const creature={id:5,x:p.x+85,y:p.y+10,active:true,state:'hunting',disguised:false};const dense={active:true,density:()=>.8,inFog:()=>true,monsters:[creature]};
step(50,dense);assert(r.level()>=1);assert(r.snapshot().messages.some(m=>m.call==='附近的声音'));
while(r.level()<2)step(1,dense);step(1.6,dense);assert(r.transmit('contact',p,dense));const fake=r.snapshot(true).reports.find(a=>a.kind==='report'&&!a.truth);assert(fake&&creature.radioUsed);assert(r.snapshot().reports.find(a=>a.id===fake.id).status==='pending');
// Visiting a false report cannot rescue a real survivor or auto-confirm it.
Object.assign(p,{x:fake.x,y:fake.y});step(.2,dense);assert.equal(r.snapshot().reports.find(a=>a.id===fake.id).status,'unconfirmed');
while(r.level()<3)step(1,dense);const c=map.supplies.find(s=>!s.taken&&s.food>1),f0=c.food;Object.assign(creature,{x:c.x,y:c.y,disguised:true});step(.2,dense);assert(creature.carryFood&&c.food===f0-1);const n=map.supplies.length;creature.disguised=false;step(.2,dense);assert(!creature.carryFood&&map.supplies.length===n+1&&map.supplies.at(-1).food===1);
// Real fog simulation with late evolution: creature wears human guise, sheds it on hit, never exits fog.
const q={x:600,y:345},sim=PixelFog.createSimulation(1200,2160,()=>false,{zoneHeight:720,evolution:()=>3});for(let i=0;i<10;i++)sim.tick(.04,{fog:.65},q);const before=sim.snapshot(q);assert(before.allInFog&&before.monsters.some(m=>m.disguised));assert(sim.attack(q));assert(sim.snapshot(q).allInFog&&sim.snapshot(q).monsters.filter(m=>m.state==='staggered').every(m=>!m.disguised));
console.log('PASS radio receive, cooldown, report truth hidden, selectable false claims, real survivor rally movement, power off, voice mimic, false SOS, unverified visits, late prop scavenging/drop, fog disguise and boundary');
