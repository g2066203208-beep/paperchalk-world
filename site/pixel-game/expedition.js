/* Three continuous, seeded rescue sectors. Pure gameplay / navigation; no DOM. */
(function(root){'use strict';
const W=1680,ZH=960,H=ZH*3, CELL=12, COLS=W/CELL, ROWS=H/CELL, R=7;
const RULES=[{need:4,rescues:6,caches:11,threat:16,name:'外围 · 废弃营地'},{need:9,rescues:9,caches:13,threat:30,name:'深林 · 隔离地带'},{need:15,rescues:12,caches:16,threat:48,name:'核心 · 撤离区'}];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
function hash(x,y,seed=0){let n=Math.imul(x+193,374761393)^Math.imul(y+971,668265263)^Math.imul(seed+37,2246822519);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
function generate(seed){const rand=rng(Math.floor(hash(seed,83)*4294967296)),gates=RULES.map((r,i)=>({id:i+1,x:Math.round(W*.29+rand()*W*.25),y:(i+1)*ZH-(i===2?92:28),half:47,need:r.need,open:false,opening:false,progress:0})),start={x:Math.round(W*.28+rand()*W*.25),y:Math.round(65+rand()*65)};
 const roadNodes=[{x:start.x,y:0},{...start}];for(let i=0;i<3;i++){const g=gates[i];roadNodes.push({x:Math.round(W*.28+rand()*W*.34),y:i*ZH+ZH*.32},{x:Math.round(W*.28+rand()*W*.34),y:i*ZH+ZH*.65},{x:g.x,y:g.y},{x:g.x,y:(i+1)*ZH+65});}
 const road=y=>{for(let i=1;i<roadNodes.length;i++){const a=roadNodes[i-1],b=roadNodes[i];if(y<=b.y){const t=clamp((y-a.y)/(b.y-a.y),0,1);return a.x+(b.x-a.x)*t;}}return roadNodes[roadNodes.length-1].x;};
 const riverPhase=rand()*6.28, river=y=>W*.80+Math.sin(y*.008+riverPhase)*34+Math.sin(y*.018)*10;
 const bridges=RULES.map((_,i)=>i*ZH+Math.round(ZH*.38+rand()*ZH*.22));const riverSurface=(x,y)=>Math.abs(x-river(y))<24;
 const isWater=(x,y)=>riverSurface(x,y)&&!bridges.some(b=>Math.abs(y-b)<24);
 const props=[], solids=[],survivors=[], supplies=[],sites=[],animals=[],branches=[],buildings=[];
 // Roadside settlement clusters and lateral roads form a deterministic connected network.
 const siteTypes=['homestead','farm','garage','camp','storehouse','checkpoint'];
 for(let z=0;z<3;z++){const upper=z*ZH,lower=gates[z].y;for(let k=0;k<5;k++){
 const y=Math.round(upper+155+k*140+(rand()-.5)*30),mid=road(y),side=k%2===0?-1:1;
 const x=Math.round(clamp(mid+side*(190+rand()*155),100,Math.min(W-100,river(y)-140)));
 if(Math.abs(x-mid)<155||y>lower-100||sites.some(q=>distance(q,{x,y})<185))continue;
 const kind=siteTypes[(k+z*2+Math.floor(rand()*siteTypes.length))%siteTypes.length];
 const spec=root.PixelArchitecture?.plan(kind),fy=y+(spec?spec.d/2+18:44),fx=x+(spec?spec.front.x:0);
 branches.push({x0:road(fy),x1:fx,y:fy,w:12+Math.floor(rand()*5),zone:z});
 const site={id:sites.length+1,zone:z,x,y,kind,side,access:{x:fx,y:fy}};sites.push(site);
 if(spec)buildings.push(root.PixelArchitecture.place(site));
 }}
 // A row-indexed road mask supports fast drawing and collision reservation.
 const branchRows=Array.from({length:H},()=>[]);for(const b of branches)for(let y=Math.max(0,b.y-b.w-65);y<=Math.min(H-1,b.y+b.w+65);y++)branchRows[y].push(b);
 function branchRoad(x,y,margin=0){const yy=Math.max(0,Math.min(H-1,Math.round(y)));return branchRows[yy].some(b=>Math.abs(y-b.y)<=b.w+margin&&x>=Math.min(b.x0,b.x1)-margin&&x<=Math.max(b.x0,b.x1)+margin);}

 function reserved(x,y,r=0){return buildings.some(b=>root.PixelArchitecture.contains(b,x,y,r+16))||Math.abs(x-road(y))<46+r||branchRoad(x,y,r+3)||gates.some(g=>Math.abs(y-g.y)<65+r)||Math.abs(x-river(y))<35+r||distance({x,y},start)<70+r||bridges.some(b=>Math.abs(y-b)<23+r&&x>road(b)-20-r&&x<river(b)+115+r);}
 function solid(x,y,r){return buildings.some(b=>root.PixelArchitecture.contains(b,x,y,r+12))||solids.some(o=>(x-o.x)**2+(y-o.y)**2<(r+o.r+9)**2);}
 function add(name,x,y,r=0,angle=0){const p={name,x:Math.round(x),y:Math.round(y),r,angle};props.push(p);if(r)solids.push(p);return p;}
 let solidGrid=null;const bucketSize=64,columns=Math.ceil(W/bucketSize);function bucket(x,y){return Math.floor(y/bucketSize)*columns+Math.floor(x/bucketSize);}
 function blockedBase(x,y){return x<15||x>W-15||y<15||y>H-8||isWater(x,y)||buildings.some(b=>root.PixelArchitecture.blocked(b,x,y,R))||(solidGrid?(solidGrid.get(bucket(x,y))||[]):solids).some(o=>(x-o.x)**2+(y-o.y)**2<(o.r+R)**2);}
 function blocked(x,y,locked=true){return blockedBase(x,y)||gates.some(g=>Math.abs(y-g.y)<R+4&&(Math.abs(x-g.x)>g.half-R||locked&&!g.open));}
 // Deliberately reserve gate aprons and a traversable main road. Each sector has distinct settlement clusters.
 for(let z=0;z<3;z++){let y0=z*ZH;
 for(const site of sites.filter(s=>s.zone===z)){
 const {x,y,kind,side}=site;const name={homestead:'cabin',farm:'barn',garage:'garage',camp:'tent',storehouse:'storehouse',checkpoint:'watchtower'}[kind],r={cabin:35,barn:42,garage:34,tent:20,storehouse:34,watchtower:16}[name];
 if(!root.PixelArchitecture&&!solid(x,y,r)&&Math.abs(x-river(y))>r+33)add(name,x,y,r);
 for(let q=0;q<5;q++){let a=q*Math.PI*2/5+rand()*.45,px=x+Math.cos(a)*(r+25+rand()*12),py=y+Math.sin(a)*(r+18+rand()*15),nm=['crate','barrel','sack','cart','waterTank','scrap','pallet'][Math.floor(rand()*7)],rad=nm==='cart'?12:nm==='waterTank'?11:7;if(!reserved(px,py,rad)&&!solid(px,py,rad))add(nm,px,py,rad,Math.floor(rand()*4)*Math.PI/2);}
 const vx=site.access.x+side*8,vy=y+44+rand()*8;if(!reserved(vx,vy,15)&&!solid(vx,vy,17))add(['pickup','van','tractor'][Math.floor(rand()*3)],vx,vy,17,Math.floor(rand()*4)*Math.PI/2);
 if(kind==='farm')for(let k=0;k<7;k++){let px=x+side*50+(k%3)*10,py=y-45+Math.floor(k/3)*12;if(!reserved(px,py,3)&&!solid(px,py,3))add('crop',px,py,0);}
 if(kind==='camp'||kind==='checkpoint'){let px=x+side*45,py=y+25;if(!reserved(px,py,5)&&!solid(px,py,5))add('lantern',px,py,3);}
 }
 // Additional abandoned vehicles and equipment are seeded, not fixed decorations.
 for(let i=0;i<10;i++){const y=y0+140+rand()*(gates[z].y-y0-250),side=rand()>.5?1:-1,x=road(y)+side*(65+rand()*70);if(!reserved(x,y,18)&&!solid(x,y,18))add(['pickup','van','tractor','scrap'][i%4],x,y,i%4===3?9:17,Math.floor(rand()*4)*Math.PI/2);}
 const trees=z===0?['tree0','tree1','birch','aspen','pine0']:z===1?['pine0','pine1','willow','tree2','snag']:['snag','pine1','snag','tree1','birch'];
 for(let i=0;i<390+z*60;i++){let x=30+rand()*(W-60),y=y0+48+rand()*(ZH-120),r=8+Math.floor(rand()*4);if(reserved(x,y,r)||solid(x,y,22))continue;add(trees[Math.floor(rand()*trees.length)],x,y,r);}
 for(let i=0;i<230;i++){let x=25+rand()*(W-50),y=y0+42+rand()*(ZH-110),r=6+Math.floor(rand()*6);if(reserved(x,y,r)||solid(x,y,r+3))continue;add(['rock0','rock1','rock2','stump','log','shrub'][Math.floor(rand()*6)],x,y,r,Math.floor(rand()*4)*Math.PI/2);}
 for(let i=0;i<690;i++){let x=20+rand()*(W-40),y=y0+25+rand()*(ZH-72);if(reserved(x,y,0)||solid(x,y,2))continue;add(['grass0','grass1','grass2','fern','flowers','mushrooms','shrub'][Math.floor(rand()*7)],x,y,0,Math.floor(rand()*2)*Math.PI/2);}
 for(let y=y0+30;y<y0+ZH-85;y+=34){if(bridges.some(b=>Math.abs(y-b)<45))continue;add('reeds',river(y)-27,y);add('reeds',river(y)+27,y+8);if(rand()>.5)add('lilies',river(y)+(rand()-.5)*22,y+13);}
 // Guarantee a conspicuous rescue camp and visible supply at a safe initial road-side position.
 }
 solidGrid=new Map();for(const o of solids){const r=o.r+R;for(let yy=Math.floor((o.y-r)/bucketSize);yy<=Math.floor((o.y+r)/bucketSize);yy++)for(let xx=Math.floor((o.x-r)/bucketSize);xx<=Math.floor((o.x+r)/bucketSize);xx++){const key=yy*columns+xx;if(!solidGrid.has(key))solidGrid.set(key,[]);solidGrid.get(key).push(o);}}
 // Navigation: evaluate each cell for existing solid obstacles only. Fence rows are explicit dynamic edges.
 const walkable=new Uint8Array(COLS*ROWS);for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++){const x=i*CELL+CELL/2,y=j*CELL+CELL/2;walkable[j*COLS+i]=blockedBase(x,y)?0:1;}
 const cell=(x,y)=>clamp(Math.floor(y/CELL),0,ROWS-1)*COLS+clamp(Math.floor(x/CELL),0,COLS-1),center=k=>({x:(k%COLS+.5)*CELL,y:(Math.floor(k/COLS)+.5)*CELL});
 const navPass=(k,allOpen=false)=>{if(!walkable[k])return false;const p=center(k);return !gates.some(g=>Math.abs(p.y-g.y)<R+4&&(Math.abs(p.x-g.x)>g.half-R||!allOpen&&!g.open));};
 const adjacency=Array.from({length:COLS*ROWS},(_,k)=>{if(!walkable[k])return [];const x=k%COLS,y=Math.floor(k/COLS),a=center(k),out=[];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||nx>=COLS||ny<0||ny>=ROWS)continue;const n=ny*COLS+nx,b=center(n);if(walkable[n]&&!blockedBase((a.x+b.x)/2,(a.y+b.y)/2))out.push(n);}return out;});
 function neighbors(k,allOpen=false){const a=center(k),out=[];for(let n of adjacency[k]){if(!navPass(n,allOpen))continue;let b=center(n);if(gates.some(g=>(a.y-g.y)*(b.y-g.y)<=0&&(Math.abs((a.x+b.x)/2-g.x)>g.half-R||!allOpen&&!g.open)))continue;out.push(n);}return out;}
 function nearestCell(x,y,allOpen=false){const k=cell(x,y);if(navPass(k,allOpen))return k;let a=center(k),best=-1,d=Infinity;for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){const xx=a.x+i*CELL,yy=a.y+j*CELL;if(xx<0||xx>=W||yy<0||yy>=H)continue;let n=cell(xx,yy),dd=Math.hypot(xx-x,yy-y);if(navPass(n,allOpen)&&dd<d){d=dd;best=n;}}return best;}
 function field(x,y,allOpen=false){const dst=nearestCell(x,y,allOpen),dist=new Int32Array(COLS*ROWS).fill(-1),queue=new Int32Array(dist.length);if(dst<0)return dist;let a=0,b=1;queue[0]=dst;dist[dst]=0;while(a<b){const k=queue[a++];for(let n of neighbors(k,allOpen)){if(dist[n]!==-1)continue;dist[n]=dist[k]+1;queue[b++]=n;}}return dist;}
 function findPath(x,y,tx,ty){const start=nearestCell(x,y),dest=nearestCell(tx,ty);if(start<0||dest<0)return [];if(start===dest)return blocked(tx,ty)?[]:[{x:tx,y:ty}];const goal=center(dest),src=center(start);if(gates.some(g=>!g.open&&(src.y-g.y)*(goal.y-g.y)<0))return [];
 const scores=new Int32Array(COLS*ROWS).fill(1e9),parent=new Int32Array(COLS*ROWS).fill(-1),heap=[];const heuristic=k=>Math.abs(k%COLS-dest%COLS)+Math.abs(Math.floor(k/COLS)-Math.floor(dest/COLS));
 function push(k,v){let i=heap.length;heap.push({k,v});while(i){let j=(i-1)>>1;if(heap[j].v<=v)break;heap[i]=heap[j];i=j;}heap[i]={k,v};}
 function pop(){const a=heap[0],b=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1].v<heap[j].v)j++;if(heap[j].v>=b.v)break;heap[i]=heap[j];i=j;}heap[i]=b;}return a;}
 scores[start]=0;push(start,heuristic(start));while(heap.length){const {k,v}=pop();if(v!==scores[k]+heuristic(k))continue;if(k===dest){let path=[];for(let n=dest;n!==start;n=parent[n]){if(n<0)return [];path.push(center(n));}path.reverse();if(!blocked(tx,ty))path.push({x:tx,y:ty});return path;}for(const n of neighbors(k)){const cost=scores[k]+1;if(cost>=scores[n])continue;scores[n]=cost;parent[n]=k;push(n,cost+heuristic(n));}}return [];}
 // Test reachability before placing a rescue or food cache, with gates provisionally open.
 const access=field(start.x,start.y,true);
 function candidate(z,i,kind){for(let t=0;t<700;t++){let y=z*ZH+90+rand()*(ZH-205),x=40+rand()*(W-80);const localSites=sites.filter(s=>s.zone===z);if(localSites.length&&t<12){const site=localSites[(i+t)%localSites.length],b=buildings.find(b=>b.id===site.id);if(b&&i%3===1&&t<5){const room=b.rooms[(i+t)%b.rooms.length];x=b.x+room.x+(rand()-.5)*10;y=b.y+room.y+(rand()-.5)*12;}else{x=site.access.x+(rand()-.5)*75;y=site.access.y+(rand()-.5)*60;}}if(i===0&&t===0){y=z*ZH+155+Math.round(rand()*45);x=road(y)+(kind==='rescue'?42:-42);}let k=nearestCell(x,y,true);if(k<0||access[k]<0)continue;let p=center(k);if(Math.floor(p.y/ZH)!==z||p.y>gates[z].y-80||blocked(p.x,p.y,false)||gates.some(g=>Math.abs(p.y-g.y)<80)||[...survivors,...supplies].some(q=>distance(q,p)<32))continue;return p;}throw Error('No reachable '+kind+' in zone '+z);}
 for(let z=0;z<3;z++){let r=RULES[z];for(let i=0;i<r.rescues;i++){const p=candidate(z,i,'rescue');survivors.push({...p,id:survivors.length+1,zone:z,role:Math.floor(rand()*4),joined:false,collapsed:false,hunger:0,health:100,hurtCD:0,angle:0,frame:0,moving:false});}for(let i=0;i<r.caches;i++){const p=candidate(z,i,'food');supplies.push({...p,id:supplies.length+1,zone:z,food:6+Math.floor(rand()*5),kind:['ration','canned','produce','berries'][Math.floor(rand()*4)],taken:false});}}
 for(const site of sites){const k=nearestCell(site.access.x,site.access.y,true);if(k>=0&&access[k]>=0)site.access=center(k);else site.access=null;}
 for(let z=0;z<3;z++)for(let i=0;i<9+z*3;i++){for(let j=0;j<80;j++){const x=35+rand()*(W-70),y=z*ZH+110+rand()*(ZH-270),k=nearestCell(x,y,true);if(k<0||access[k]<0)continue;const a=center(k);if(Math.floor(a.y/ZH)!==z||a.y>=gates[z].y-70||blocked(a.x,a.y,false))continue;animals.push({...a,id:animals.length+1,zone:z,kind:['deer','rabbit','boar'][Math.floor(rand()*3)],angle:rand()*Math.PI*2,phase:rand()*20,moving:false,home:{...a},target:null});break;}}
 return {seed:seed>>>0,start,gates,props,solids,survivors,supplies,sites,buildings,animals,branches,branchRoad,road,river,bridges,riverSurface,isWater,blocked,blockedBase,field,findPath,neighbors,cell,center,nearestCell,access,walkable};
}
const RATION_SECONDS=30;
function create(seed,options={}){const map=generate(seed);const population=options.autonomous&&root.PixelPopulation?root.PixelPopulation.create(map):null;let food=12,hunger=0,spent=0,elapsed=0,stage=0,won=false,lost=false,notice='沿路寻找幸存者与补给，带领队伍抵达铁门。',noticeT=7,flow=null,flowClock=0,flowCell=-1,gatesOpened=0, rescued=0, supplyCount=0,evacuated=0;
 const party=()=>map.survivors.filter(s=>s.joined&&!s.collapsed&&!s.evacuated),count=()=>party().length+1;
 const say=(s,t=3)=>{notice=s;noticeT=t;};
 function zone(p){return clamp(Math.floor(p.y/ZH),0,2);}
 function advance(p,dt,env={},f=null){if(won||lost)return;dt=clamp(dt,0,.1);elapsed+=dt;noticeT=Math.max(0,noticeT-dt);
  for(const s of map.survivors){if(s.evacuated||s.joined&&!s.collapsed)continue;if(distance(s,p)<25&&(!population||!s.leaveUntil||s.leaveUntil<elapsed)&&(!s.collapsed||food>=1)&&!map.blocked((s.x+p.x)/2,(s.y+p.y)/2)){s.joined=true;if(s.collapsed){food-=1;s.hunger=.35;s.health=60;s.collapsed=false;}else{rescued++;if(population){food+=s.inventory;s.inventory=0;}}say('幸存者加入队伍 · '+count()+' 人');}}
  for(const s of map.supplies){if(!s.taken&&distance(s,p)<24&&!map.blocked((s.x+p.x)/2,(s.y+p.y)/2)){s.taken=true;food+=s.food;supplyCount++;say('获得食物 +'+s.food+' 份');}}
  const companions=party(),need=(companions.length+1)*dt/RATION_SECONDS,used=Math.min(food,need);food-=used;spent+=used;const fed=need<1e-6?1:used/need;hunger=clamp(hunger+dt*(fed>.99?-.045:(1-fed)/48),0,1);
  for(const s of companions){if(!population)s.hurtCD=Math.max(0,s.hurtCD-dt);if(f&&f.density(s.x,s.y)<.43)s.health=Math.min(100,s.health+dt*2.5);s.hunger=clamp(s.hunger+dt*(fed>.99?-.045:(1-fed)/48),0,1);if(s.hunger>=1){s.collapsed=true;s.moving=false;say('有人因饥饿倒下，带食物回来可以救起。',5);}}
  if(hunger>=1){lost=true;say('食物耗尽，队伍无法继续前进。',60);return;}
  // Shared distance field allows followers to route around the same real obstacles and gate openings.
  const leadCell=map.cell(p.x,p.y);flowClock-=dt;if(companions.length&&(!flow||leadCell!==flowCell&&flowClock<=0)){flow=map.field(p.x,p.y);flowCell=leadCell;flowClock=.48;}
  const g=map.gates[Math.min(stage,2)],nearGate=distance(p,g)<158&&!g.open,crossing=g.open&&p.y>g.y+10&&distance(p,g)<160;
  for(let i=0;i<companions.length;i++){const s=companions[i];if(s.collapsed)continue;const rank=i+1,row=Math.ceil(rank/3),side=(i%3-1),a=p.angle||0;
   let tx=p.x+Math.sin(a)*row*13+Math.cos(a)*side*17,ty=p.y+Math.cos(a)*row*10-Math.sin(a)*side*9;
   if(nearGate){tx=g.x+((i%5)-2)*15;ty=g.y-22-Math.floor(i/5)*14;}else if(crossing){tx=g.x+((i%5)-2)*15;ty=g.y+24+Math.floor(i/5)*11;}
   const d=distance(s,{x:tx,y:ty});let dx=tx-s.x,dy=ty-s.y;const direct=(x,y)=>!map.blocked(x,y);let reachable=true;for(let q=1;q<=4;q++)if(!direct(s.x+dx*q/4,s.y+dy*q/4)){reachable=false;break;}
   if(!reachable||distance(s,p)>85){const k=map.nearestCell(s.x,s.y);if(k>=0&&flow[k]>0){let next=map.neighbors(k).filter(n=>flow[n]>=0&&flow[n]<flow[k]).sort((a,b)=>flow[a]-flow[b])[0];if(next!==undefined){const c=map.center(next);dx=c.x-s.x;dy=c.y-s.y;}}}
   let len=Math.hypot(dx,dy),speed=(distance(s,p)>70?115:86)*(1-s.hunger*.48),move=Math.min(len,dt*speed);s.moving=false;if(len>3&&d>5){let ox=s.x,oy=s.y,nx=ox+dx/len*move,ny=oy+dy/len*move;if(direct(nx,oy))s.x=nx;if(direct(s.x,ny))s.y=ny;const dist=Math.hypot(s.x-ox,s.y-oy);if(dist>.001){s.moving=true;s.angle=Math.atan2(-(s.x-ox),-(s.y-oy)/.43);s.frame=(s.frame+dist/4.275)%20;}}
  }
  if(population){population.tick(dt,p,f,food);for(const g of map.gates){if(g.open||g.opening)continue;const prev=g.id===1||map.gates[g.id-2].open;if(!prev)continue;const here=p.y<=g.y+2&&distance(p,g)<125?1:0,n=population.living().filter(s=>s.y<=g.y+2&&distance(s,g)<125).length+here;if(n>=g.need){g.opening=true;say('幸存者自行集结 · '+n+' 人 · 铁门开启中');}}}
  // Wildlife wanders across the whole map and flees people/fog. It never teleports.
  for(const a of map.animals){let near=population?population.living().find(s=>distance(s,a)<40):null;if(distance(p,a)<55)near=p;const threat=f?.density?.(a.x,a.y)>.43;
   if(near||threat){let dx=near?a.x-near.x:(a.x<map.road(a.y)?-1:1),dy=near?a.y-near.y:0,d=Math.hypot(dx,dy)||1;a.target={x:clamp(a.x+dx/d*100,20,W-20),y:clamp(a.y+dy/d*80,a.zone*ZH+30,map.gates[a.zone].y-30)};}else if(!a.target||distance(a,a.target)<8||Math.floor(elapsed/7)!==Math.floor((elapsed-dt)/7)){const ang=hash(a.id,Math.floor(elapsed/7),map.seed)*Math.PI*2;a.target={x:clamp(a.home.x+Math.cos(ang)*55,20,W-20),y:clamp(a.home.y+Math.sin(ang)*55,a.zone*ZH+35,map.gates[a.zone].y-35)};}
   const dx=a.target.x-a.x,dy=a.target.y-a.y,d=Math.hypot(dx,dy),step=Math.min(d,dt*(near||threat?82:18));a.moving=false;if(d>1){const nx=a.x+dx/d*step,ny=a.y+dy/d*step,ox=a.x,oy=a.y;if(!map.blocked(nx,a.y))a.x=nx;if(!map.blocked(a.x,ny))a.y=ny;const moved=distance(a,{x:ox,y:oy});if(moved>.001){a.moving=true;a.angle=Math.atan2(-dx,-dy/.43);a.phase+=moved*.26;}else a.target=null;}}
  for(const g of map.gates){if(g.opening&&!g.open){g.progress=Math.min(1,g.progress+dt/.95);if(g.progress>=1){g.open=true;gatesOpened++;flow=null;say('铁门开启，带领队伍穿过围栏。',5);}}}
  const gate=map.gates[stage];if(!population&&gate&&!gate.open&&!gate.opening&&p.y<gate.y+1&&distance(p,gate)<48){let assembled=1+party().filter(s=>s.y<=gate.y&&distance(s,gate)<125).length;if(assembled>=gate.need){gate.opening=true;say('人数核验通过 · 铁门开启中');}else if(noticeT<.2)say('铁门要求 '+gate.need+' 人到场，目前 '+assembled+' 人。',2);}
  // Gate state cannot be skipped by simply passing x/y coordinates in the normal game.
  if(gate?.open&&p.y>gate.y+10){const across=population?1+map.survivors.filter(s=>s.evacuated||!s.collapsed&&s.y>gate.y+11).length:1+party().filter(s=>s.y>gate.y+11&&(stage!==2||distance(s,gate)<155)).length;if((population&&stage<2)||across>=gate.need){if(stage===2){evacuated=across;won=true;say('成功撤离 · '+evacuated+' 人生还',60);}else{stage++;say('进入第 '+(stage+1)+' 等级区块',6);}}else if(noticeT<.2)say('等待队友过门 · '+across+' / '+gate.need+' 人',2);}
 }
 function damageCompanion(s,n){if(population){population.damage(s,n);return;}if(!s.joined||s.collapsed||s.hurtCD>0)return;s.hurtCD=1.15;s.health=Math.max(0,s.health-n);if(s.health===0){s.collapsed=true;s.moving=false;say('队友被黑影击倒，需要回去救援。',5);}}
 function snapshot(p){const g=map.gates[Math.min(stage,2)];return {seed:map.seed,stage:stage+1,zone:zone(p)+1,stageName:RULES[Math.min(stage,2)].name,people:count(),food:Math.max(0,food),rationPerMinute:count()*60/RATION_SECONDS,hunger,spent,elapsed,won,lost,notice:noticeT>0?notice:'',need:g.need,assembled:1+party().filter(s=>s.y<=g.y&&distance(s,g)<125).length,gates:map.gates.map(a=>({...a})),gatesOpened,rescued,supplyCount,evacuated,survivors:map.survivors.map(s=>({...s})),supplies:map.supplies.map(s=>({...s})),leftInZone:map.survivors.filter(s=>s.zone===stage&&!s.joined&&!s.evacuated).length,sites:map.sites.map(s=>({...s})),animals:map.animals.map(a=>({id:a.id,kind:a.kind,x:a.x,y:a.y,moving:a.moving})),population:population?.snapshot()};}
 return {map,population,advance,snapshot,party,count,damageCompanion,speed:()=>1-hunger*.45,get won(){return won},get lost(){return lost},get stage(){return stage},get food(){return food}};
}
root.PixelExpedition={create,generate,W,H,ZH,CELL,RULES,RATION_SECONDS,hash};})(typeof window!=='undefined'?window:globalThis);
