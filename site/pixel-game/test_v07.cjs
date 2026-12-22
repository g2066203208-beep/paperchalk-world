const assert=require('node:assert/strict');require('./architecture.js');require('./expedition.js');require('./population.js');require('./fog.js');require('./radio.js');const E=PixelExpedition;
for(const seed of [0,1,6,97,1647320,4294967295,42,20261222]){
 const m=E.generate(seed);assert(m.buildings.length>=12);assert(m.props.length>1600);assert(m.animals.length===36);assert(m.survivors.length===27&&m.supplies.length===40);
 for(const s of [...m.survivors,...m.supplies])assert(m.access[m.cell(s.x,s.y)]>=0&&!m.blocked(s.x,s.y,false));
 for(const b of m.buildings){assert(b.walls.length>=6&&b.doors.length>=2&&b.furniture.length>=4);const door=b.doors[0];assert(!m.blocked(b.x+door.x,b.y+door.y,false));assert(m.blocked(b.x-b.w/2,b.y,false));for(const r of b.rooms)assert(m.access[m.cell(b.x+r.x,b.y+r.y)]>=0,JSON.stringify({seed,b:b.id,r}));}
 assert(m.buildings.some(b=>m.supplies.some(s=>PixelArchitecture.contains(b,s.x,s.y))));
 console.log('seed',seed,'buildings',m.buildings.length,'objects',m.props.length,'all rooms / caches / survivors reachable');
}
const e=E.create(1647320,{autonomous:true}),p={...e.map.start,angle:0,moving:false};const original={...p};for(let i=0;i<1800;i++)e.advance(p,.1,{},null);const s=e.snapshot(p);console.log('autonomous',s.population.states,'doors',s.gatesOpened,'evacuated',s.population.evacuated,'decisions',s.population.decisions,'food',s.population.foodTaken,'shared',s.population.shared);assert(s.population.decisions>80);assert(s.population.foodTaken>0);assert(s.population.evacuated>0);assert(s.gatesOpened===3);assert.deepEqual(p,original);
console.log('PASS independent population, randomized architecture and navigable rooms');
