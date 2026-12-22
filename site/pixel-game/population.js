/* Independent survivors: bounded perception, memory, needs, cooperation and replanning. */
(function(root){'use strict';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const labels={evacuate:'前往撤离门',assemble:'等待同伴开门',food:'搜集食物',scout:'搜索建筑与物资',rally:'前往约定位置',flee:'躲避黑影',rest:'休息恢复',rescue:'救助倒地同伴',party:'随队撤离',evacuated:'已撤离',collapsed:'倒地'};
const roles=['斥候','医护','维修工','向导','农民','商贩','猎人','普通居民'];
const first=['林','许','沈','陈','周','何','叶','苏','顾','陆','程','罗'];
const last=['远','雨','安','青','宁','南','舟','晓','川','羽','柏','桐'];
function create(map,options={}){
 const seed=map.seed,hash=(a,b)=>root.PixelExpedition.hash(a,b,seed),agents=map.survivors,events=[];let time=0,serial=0,foodTaken=0,shared=0,revived=0,departed=0,decisions=0,repels=0,arrivals=0;
 const living=()=>agents.filter(a=>!a.collapsed&&!a.evacuated),independent=()=>living().filter(a=>!a.joined),zone=a=>Math.min(2,Math.floor(a.y/root.PixelExpedition.ZH));
 const memory=new Map(),internals=new Map();
 for(const a of agents){const h=hash(a.id,1);Object.assign(a,{name:first[(a.id+Math.floor(hash(a.id,5)*12))%12]+last[(Math.floor(a.id/12)+Math.floor(hash(a.id,6)*12))%12]+'·'+String(a.id).padStart(2,'0'),profession:roles[Math.floor(hash(a.id,7)*roles.length)],courage:.3+hash(a.id,2)*.65,sociability:.3+hash(a.id,3)*.65,resourcefulness:.35+hash(a.id,4)*.65,inventory:2+Math.floor(h*4),energy:75+hash(a.id,9)*25,stamina:100,intent:'scout',target:null,evacuated:false,group:0,travel:0,knownFood:0});memory.set(a.id,new Map());internals.set(a.id,{next:hash(a.id,8)*1.8,route:[],lastMoved:0,wait:0,radio:null,lastShare:-100,lastRepel:-100,partyWait:0,avoidUntil:0,visited:new Set(),lastEvent:-100});}
 function log(a,type,text){events.push({id:++serial,time,who:a.id,name:a.name,type,text,x:Math.round(a.x),y:Math.round(a.y)});if(events.length>100)events.shift();}
 function gateFor(a){return map.gates.find(g=>a.y<=g.y+12)||map.gates.at(-1);}
 function routeTo(a,target){return map.findPath(a.x,a.y,target.x,target.y);}
 function choose(a,intent,target,delay=1.5){const q=internals.get(a.id);if(!target)return false;const path=routeTo(a,target);if(!path.length&&dist(a,target)>9)return false;const changed=a.intent!==intent||!a.target||dist(a.target,target)>16;a.intent=intent;a.target={x:target.x,y:target.y};q.route=path;q.next=time+delay+hash(a.id,Math.floor(time))*1.1;if(changed){decisions++;if(time-q.lastEvent>3){log(a,intent,labels[intent]);q.lastEvent=time;}}return true;}
 function currentGateGoal(a,g){const col=(a.id%7)-3,row=Math.floor((a.id%21)/7);return {x:g.x+col*10,y:g.y+(g.open?34+row*10:-22-row*11)};}
 function know(a,f){const mem=memory.get(a.id),radius=f?.density?.(a.x,a.y)>=.43?70:150;for(const s of map.supplies){if(!s.taken&&s.food>0&&dist(a,s)<radius)mem.set(s.id,{id:s.id,x:s.x,y:s.y,time});if(s.taken)mem.delete(s.id);}a.knownFood=mem.size;}
 function communicate(a){const q=internals.get(a.id);if(time-q.lastShare<3)return;q.lastShare=time;const near=living().filter(b=>b!==a&&dist(a,b)<70&&!map.blocked((a.x+b.x)/2,(a.y+b.y)/2));const friends=near.filter(b=>dist(a,b)<42);if(friends.length&&a.sociability>.4){let group=Math.min(a.group||a.id,...friends.map(b=>b.group||b.id));a.group=group;for(const b of friends)b.group=group;}
 for(const b of near){const ma=memory.get(a.id),mb=memory.get(b.id);for(const [id,r] of ma)if(!mb.has(id)||mb.get(id).time<r.time)mb.set(id,r);for(const [id,r] of mb)if(!ma.has(id)||ma.get(id).time<r.time)ma.set(id,r);if(!a.joined&&!b.joined&&a.inventory>2.4&&b.inventory<.5){a.inventory-=1;b.inventory+=1;shared++;log(a,'share','分给 '+b.name+' 一份口粮');}}
 }
 function danger(a,f){if(!f?.active)return 0;const near=(f.monsters||[]).filter(m=>m.active&&m.state==='hunting'&&dist(m,a)<100);return near.reduce((s,m)=>s+(1-dist(a,m)/100),0)+Math.max(0,(f.density?.(a.x,a.y)||0)-.35)*1.8;}
 function safeTarget(a,f){const g=gateFor(a);let best=null,score=-Infinity;for(let i=0;i<20;i++){const ang=i*Math.PI*2/20,rr=i%2?95:150,cell=map.nearestCell(a.x+Math.cos(ang)*rr,a.y+Math.sin(ang)*rr);if(cell<0)continue;const q=map.center(cell);if(map.blocked(q.x,q.y)||Math.floor(q.y/root.PixelExpedition.ZH)!==zone(a))continue;const fog=f.density(q.x,q.y);const threats=(f.monsters||[]).filter(m=>m.active&&dist(a,m)<170);const proximity=threats.length?Math.min(...threats.map(m=>dist(q,m))):180;let v=proximity*.6-fog*220-dist(q,g)*.11;if(v>score){score=v;best=q;}}return best;}
 function foodGoal(a,f){let mem=memory.get(a.id),choices=[];for(const [id,r] of mem){const s=map.supplies.find(c=>c.id===id);if(!s||s.taken||s.food<=0){mem.delete(id);continue;}if(zone(s)!==zone(a))continue;choices.push({s,score:dist(a,r)+(f?.density?.(r.x,r.y)||0)*(170-a.courage*80)});}choices.sort((a,b)=>a.score-b.score);return choices.slice(0,4).map(x=>x.s);}
 function scoutTarget(a){const q=internals.get(a.id),z=zone(a),sites=(map.sites||[]).filter(s=>s.zone===z&&!q.visited.has(s.id)).sort((x,y)=>dist(a,x)-dist(a,y));for(const s of sites){const p=s.access;if(p&&!map.blocked(p.x,p.y)&&dist(a,p)>15){q.visited.add(s.id);return p;}}return null;}
 function plan(a,p,f,partyFood){const q=internals.get(a.id),g=gateFor(a);know(a,f);communicate(a);const threat=danger(a,f);if(threat>1.1+a.courage*.7){let target=safeTarget(a,f);if(target&&choose(a,'flee',target,.65)){q.avoidUntil=time+2;return;}}
 if(a.joined){a.intent='party';q.route=[];q.next=time+1.3;return;}
 if(a.health<42&&a.energy<65&&threat<.25){a.intent='rest';q.route=[];q.next=time+2;return;}
 if(q.radio&&q.radio.until>time&&threat<.7&&a.inventory>.35&&a.hunger<.65){if(dist(a,q.radio.target)<15){a.intent='rally';q.route=[];q.next=time+1.4;if(!q.radio.arrived){q.radio.arrived=time;arrivals++;log(a,'rally','抵达约定集合点');}if(time-q.radio.arrived<12)return;q.radio=null;}else if(choose(a,'rally',q.radio.target,2))return;}
 const down=agents.filter(b=>b!==a&&b.collapsed&&!b.evacuated&&dist(a,b)<120&&a.inventory>=1&&danger(b,f)<.5).sort((b,c)=>dist(a,b)-dist(a,c))[0];if(down&&a.sociability>.52&&choose(a,'rescue',down,2))return;
 if(a.inventory<1.65||a.hunger>.15){for(const s of foodGoal(a,f))if(choose(a,'food',s,2))return;const target=scoutTarget(a);if(target&&choose(a,'scout',target,4))return;}
 const goal=currentGateGoal(a,g);if(dist(a,goal)<13&&!g.open){a.intent='assemble';a.target=goal;q.route=[];q.next=time+1.5;q.wait+=1.5;return;}
 if(g.open&&a.y>g.y+12){if(g.id===3){a.evacuated=true;a.joined=false;a.moving=false;a.intent='evacuated';log(a,'evacuated','独立撤离成功');return;}}
 if(choose(a,'evacuate',goal,2.4))return;
 const target=scoutTarget(a);if(target&&choose(a,'scout',target,2))return;a.intent='assemble';q.next=time+1.4;q.route=[];
 }
 function issue(id,target,ttl=32){const a=agents.find(s=>s.id===id);if(!a||a.joined||a.collapsed||a.evacuated)return false;const q=internals.get(id),path=routeTo(a,target);if(!path.length)return false;q.radio={target:{...target},until:time+ttl,arrived:null};q.route=path;q.next=time;a.target={...target};return true;}
 function cancel(id){const q=internals.get(id);if(q)q.radio=null;}
 function hasOrder(id){const q=internals.get(id);return !!(q?.radio&&q.radio.until>time);}
 function tick(dt,p,f,partyFood){dt=clamp(dt,0,.1);time+=dt;
 for(const a of agents){const q=internals.get(a.id);if(a.evacuated){a.moving=false;continue;}if(a.collapsed){a.intent='collapsed';a.moving=false;continue;}
  a.hurtCD=Math.max(0,(a.hurtCD||0)-dt);a.stamina=Math.min(100,a.stamina+dt*9);const risk=danger(a,f);if((f?.density?.(a.x,a.y)||0)<.43)a.health=Math.min(100,a.health+dt*(a.intent==='rest'?3.3:.8));
  if(a.joined){q.partyWait=p.moving?Math.max(0,q.partyWait-dt*2):q.partyWait+dt;const desert=(q.partyWait>42+a.sociability*30&&dist(a,gateFor(a))>65)||(partyFood<.2&&a.inventory<.5&&a.hunger>.55);if(desert){a.joined=false;a.inventory=Math.max(a.inventory,0);a.leaveUntil=time+45;a.intent='evacuate';q.next=time;departed++;log(a,'depart','决定自行寻找撤离路线');}else{a.intent='party';a.energy=Math.min(100,a.energy+dt*.3);continue;}}
  const need=dt/root.PixelExpedition.RATION_SECONDS,used=Math.min(a.inventory,need);a.inventory-=used;a.hunger=clamp(a.hunger+dt*(used>=need*.99?-.04:1/48),0,1);if(a.hunger>=1){a.collapsed=true;a.moving=false;log(a,'collapsed','因饥饿倒地');continue;}
  const nearby=(f?.monsters||[]).filter(m=>m.active&&m.state==='hunting'&&dist(a,m)<36);if(nearby.length&&a.stamina>=25&&time-q.lastRepel>3.5&&f?.repelAt){const n=f.repelAt(a,42,3);if(n){a.stamina-=25;q.lastRepel=time;repels+=n;log(a,'defend','击退靠近的黑影');}}
  if(risk>.9&&a.intent!=='flee'&&q.avoidUntil<time)q.next=Math.min(q.next,time+.05);
  if(time>=q.next)plan(a,p,f,partyFood);
  if(a.evacuated||a.joined)continue;
  if(a.intent==='rest'){a.energy=Math.min(100,a.energy+dt*12);if(a.energy>85)q.next=time;}
  for(const s of map.supplies){if(s.taken||s.food<=0||dist(a,s)>18||a.inventory>=4.8||map.blocked((a.x+s.x)/2,(a.y+s.y)/2))continue;const n=Math.min(s.food,Math.max(1,Math.ceil(4.8-a.inventory)),3);a.inventory+=n;s.food-=n;foodTaken+=n;if(s.food<=0)s.taken=true;log(a,'food','取得 '+n+' 份食物');if(a.intent==='food')q.next=time;break;}
  if(a.intent==='rescue'){const b=agents.find(b=>b.collapsed&&!b.evacuated&&dist(a,b)<19);if(b&&a.inventory>=1){a.inventory-=1;b.collapsed=false;b.health=60;b.hunger=.3;b.inventory=Math.max(b.inventory,1);internals.get(b.id).next=time;revived++;log(a,'rescue','救起 '+b.name);q.next=time;}}
  while(q.route.length&&dist(a,q.route[0])<3.2)q.route.shift();const target=q.route[0];a.moving=false;
  if(target){let dx=target.x-a.x,dy=target.y-a.y,d=Math.hypot(dx,dy),speed=(a.intent==='flee'?112:69+17*a.resourcefulness)*(1-a.hunger*.5)*(.55+.45*a.health/100),step=Math.min(d,speed*dt);let x=a.x+dx/d*step,y=a.y+dy/d*step;let ox=a.x,oy=a.y;if(!map.blocked(x,a.y))a.x=x;if(!map.blocked(a.x,y))a.y=y;const moved=dist(a,{x:ox,y:oy});if(moved>.001){a.moving=true;a.angle=Math.atan2(-(a.x-ox),-(a.y-oy)/.43);a.frame=(a.frame+moved/4.275)%20;a.travel+=moved;a.energy=Math.max(0,a.energy-dt*.38);q.lastMoved=time;}else if(time-q.lastMoved>.6){q.route=[];q.next=time;}}
  else if(a.intent==='evacuate'&&a.target&&dist(a,a.target)>16)q.next=time;
  if(map.gates[2].open&&a.y>map.gates[2].y+12){a.evacuated=true;a.joined=false;a.moving=false;a.intent='evacuated';q.route=[];log(a,'evacuated','穿过最后铁门，成功撤离');}
 }
 }
 function damage(a,n){if(a.collapsed||a.evacuated||a.hurtCD>0)return;a.hurtCD=1.15;a.health=Math.max(0,a.health-n);if(a.health===0){a.collapsed=true;a.joined=false;a.moving=false;log(a,'collapsed','被雾中黑影击倒');}else internals.get(a.id).next=Math.min(internals.get(a.id).next,time+.1);}
 function snapshot(){const states={};for(const a of agents)states[a.intent]=(states[a.intent]||0)+1;return {time,living:living().length,independent:independent().length,evacuated:agents.filter(a=>a.evacuated).length,collapsed:agents.filter(a=>a.collapsed&&!a.evacuated).length,foodTaken,shared,revived,departed,decisions,repels,arrivals,groups:new Set(living().filter(a=>a.group).map(a=>a.group)).size,states,events:events.slice(-16),agents:agents.map(a=>({id:a.id,name:a.name,profession:a.profession,intent:a.intent,label:labels[a.intent],x:Math.round(a.x),y:Math.round(a.y),food:Math.round(a.inventory*10)/10,hunger:a.hunger,health:a.health,group:a.group,travel:Math.round(a.travel),target:a.target,evacuated:a.evacuated,joined:a.joined,knownFood:a.knownFood}))};}
 return {tick,damage,living,independent,snapshot,issue,cancel,hasOrder,labels};
}
root.PixelPopulation={create,labels};})(typeof window!=='undefined'?window:globalThis);
