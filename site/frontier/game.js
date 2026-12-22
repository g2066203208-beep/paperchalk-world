const canvas=document.querySelector('#game'), ctx=canvas.getContext('2d',{alpha:false});
const W=1920,H=1080,TAU=Math.PI*2;
const keys=new Set(),joy={x:0,y:0};
const pointer={x:960,y:700,active:false,id:null,held:0,fire:false,goal:null};
const bullets=[],sparks=[];let shots=0,lastShot=null;const debugBones=new URLSearchParams(location.search).has('rig');
const player={x:960,y:590,vx:0,vy:0,phase:0,walk:0,face:'front',mirror:1,hand:1,recoil:0,flash:0,cooldown:0};
const initial={...player};const boundary={l:185,r:1735,t:240,b:860};
const obstacles=[{x:290,y:250,rx:145,ry:76},{x:1620,y:240,rx:145,ry:70},{x:160,y:525,rx:60,ry:45},{x:1745,y:490,rx:75,ry:65},{x:910,y:865,rx:130,ry:56}];
let rig,bg,atlas,loaded=false,t=0,steps=0,last=0,paused=false;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const image=src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('素材加载失败：'+src));i.src=src});
function safeMove(x,y){x=clamp(x,boundary.l,boundary.r);y=clamp(y,boundary.t,boundary.b);for(const o of obstacles){let dx=x-o.x,dy=y-o.y;let d=Math.hypot(dx/(o.rx+18),dy/(o.ry+15));if(d<1){if(d<.001){dx=0;dy=1;d=1/(o.ry+15)}x=o.x+dx/d;y=o.y+dy/d;}}return [clamp(x,boundary.l,boundary.r),clamp(y,boundary.t,boundary.b)];}
function step(dt){
 let dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joy.x,dy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+joy.y;
 if(pointer.id!==null){pointer.held+=dt;if(pointer.held>=.23){pointer.fire=true;pointer.goal=null;}}
 if(pointer.goal){const gx=pointer.goal[0]-player.x,gy=pointer.goal[1]-player.y,g=Math.hypot(gx,gy);if(g<5)pointer.goal=null;else{const f=Math.min(1,g/36);dx+=gx/g*f;dy+=gy/g*f;}}
 const len=Math.hypot(dx,dy);if(len>1){dx/=len;dy/=len}const run=keys.has('shift');const speed=run?300:175, response=1-Math.exp(-dt*18);
 player.vx+=(dx*speed-player.vx)*response;player.vy+=(dy*speed-player.vy)*response;
 if(pointer.active){const ax=pointer.x-player.x,ay=pointer.y-(player.y-79);if(Math.hypot(ax,ay)>20){if(Math.abs(ax)>15)player.hand=ax<0?-1:1;const ratio=Math.abs(ax)/Math.max(1,Math.abs(ay));if(ratio>(player.face==='side'?.76:1.05)){player.face='side';player.mirror=ax>0?-1:1}else{player.face=ay>0?'front':'back';player.mirror=1;}}}
 else if(len>.12){if(Math.abs(dx)>Math.abs(dy)*.83){player.face='side';player.mirror=dx>0?-1:1}else{player.face=dy>0?'front':'back';player.mirror=1;}}
 let [x,y]=safeMove(player.x+player.vx*dt,player.y+player.vy*dt),travel=Math.hypot(x-player.x,y-player.y);player.x=x;player.y=y;
 player.walk+=(clamp(travel/Math.max(dt*speed,.001),0,1)-player.walk)*(1-Math.exp(-dt*15));
 player.phase=(player.phase+travel*(TAU/(run?114:88)))%TAU;if(travel>.02)steps++;t+=dt;
 if(pointer.goal&&travel<.025&&len>.1&&Math.hypot(player.vx,player.vy)>10)pointer.goal=null;
 player.recoil*=Math.exp(-dt*16);player.flash=Math.max(0,player.flash-dt);player.cooldown=Math.max(0,player.cooldown-dt);
 if(pointer.fire&&player.cooldown<=0)fire();
 for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];b.life-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.life<=0||b.x<0||b.x>W||b.y<0||b.y>H)bullets.splice(i,1)}
 for(let i=sparks.length-1;i>=0;i--){const q=sparks[i];q.life-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.life<=0)sparks.splice(i,1)}
}
function part(v,n,x,y,rot=0,sx=1,sy=1){const p=rig[v+'_'+n];if(!p)return;const [a,b,w,h]=p.rect,[ox,oy]=p.offset;ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(sx,sy);ctx.drawImage(atlas,a,b,w,h,ox,oy,w,h);ctx.restore()}
function limb(v,side,hip,knee,rot,flex,lift,depth=1){ctx.save();ctx.translate(...hip);ctx.rotate(rot);ctx.scale(1,depth);part(v,'thigh'+side,0,0);ctx.translate(knee[0]-hip[0],knee[1]-hip[1]);ctx.rotate(flex);part(v,'boot'+side,0,-lift);ctx.restore()}
// Hierarchical articulated arms, independent wrists, palm and thumb.
const SIZE=136/540,L1=61,L2=38;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,s)=>[a[0]*s,a[1]*s],mag=a=>Math.hypot(...a),ang=a=>Math.atan2(a[1],a[0]);
const unit=(a,f=[1,0])=>mag(a)>.001?mul(a,1/mag(a)):f;
const rot=(a,r)=>[a[0]*Math.cos(r)-a[1]*Math.sin(r),a[0]*Math.sin(r)+a[1]*Math.cos(r)];
function twoBone(shoulder,target,side){
 const delta=sub(target,shoulder),r=clamp(mag(delta),L1-L2+.5,L1+L2-.5),u=unit(delta,[side,0]),n=[-u[1],u[0]],d=(L1*L1-L2*L2+r*r)/(2*r),h=Math.sqrt(Math.max(0,L1*L1-d*d)),mid=add(shoulder,mul(u,d)),wrist=add(shoulder,mul(u,r));
 const e1=add(mid,mul(n,h)),e2=add(mid,mul(n,-h)),score=e=>e[1]+side*e[0]*.55;
 return {shoulder,elbow:score(e1)>score(e2)?e1:e2,wrist,side};
}
function pose(){
 const p=player,v=p.face,m=p.walk,s=Math.sin(p.phase),c=Math.cos(p.phase),bob=-Math.abs(c)*6*m+Math.sin(t*2.1)*1.4*(1-m),cx=v==='side'?123:v==='front'?197:191;
 const root=[-cx,-540+bob],world=q=>[p.x+(root[0]+q[0])*SIZE*p.mirror,p.y+(root[1]+q[1])*SIZE],local=q=>[(q[0]-p.x)/(SIZE*p.mirror)-root[0],(q[1]-p.y)/SIZE-root[1]];
 const target=pointer.active?local([pointer.x,pointer.y]):[cx+(v==='side'?-400:0),v==='back'?-350:650],facing=unit(sub(target,[cx,225]),[0,1]),gunSide=v==='side'?-1:p.hand;
 const arms=[-1,1].map(side=>{
  const grip=side===gunSide,sh=v==='side'?(side===-1?[126,216]:[115,219]):[cx+(side<0?-46:47),225];
  let reach;
  if(grip){const outward=unit([side*Math.max(.64,Math.abs(facing[0])),facing[1]*.66],[side,0]);reach=add(sh,mul(outward,91-p.recoil*14));reach[1]-=p.recoil*4;}
  else reach=add(sh,[side*(16+s*m*9),84-Math.abs(s)*m*8]);
  const arm=twoBone(sh,reach,side),to=sub(target,arm.wrist),d=mag(to);
  arm.grip=grip;arm.rotation=grip?(d>23?ang(to)+Math.asin(13/d):ang(facing)):ang(sub(arm.wrist,arm.elbow));
  arm.palm=add(arm.wrist,rot([12,0],arm.rotation));arm.thumb=add(arm.wrist,rot([8,-7],arm.rotation));
  if(grip){arm.muzzle=add(arm.wrist,rot([93,-13],arm.rotation));arm.dir=rot([1,0],arm.rotation)}
  return arm;
 });
 const gun=arms.find(a=>a.grip);
 return {v,cx,bob,root,arms,gun,world,muzzle:world(gun.muzzle),direction:[gun.dir[0]*p.mirror,gun.dir[1]]};
}
function polygon(points,fill,stroke='#49342a',width=3){
 ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineJoin='round';ctx.stroke();
}
function gunArt(){
 polygon([[-5,-4],[16,-7],[23,6],[8,28],[-6,24],[-11,14]],'#895633');
 polygon([[-7,-19],[18,-24],[47,-24],[52,-17],[91,-17],[94,-13],[92,-9],[48,-8],[43,-2],[15,-1],[8,5],[-3,3]],'#6e6055','#392c25');
 polygon([[19,-22],[43,-21],[46,-7],[22,-4],[16,-9]],'#a4937b','#49382b',2.4);
 polygon([[51,-16],[90,-16],[90,-11],[51,-11]],'#d2bea0','#574337',1.7);
 polygon([[86,-21],[91,-21],[91,-17],[86,-17]],'#51443c','#392d29',1.5);
 ctx.strokeStyle='#59483c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(29,-21);ctx.lineTo(29,-6);ctx.moveTo(38,-21);ctx.lineTo(38,-7);ctx.stroke();
}
function handArt(grip,recoil){
 polygon([[-7,-7],[4,-10],[15,-9],[23,-3],[22,7],[16,12],[7,11],[-7,6]],'#eac099','#6b4834',2.5);
 polygon([[-1,-10],[12,-10],[18,-6],[20,5],[15,11],[6,10],[-2,5]],'#835332','#4b3026',2.5);
 ctx.save();ctx.translate(7,-5);ctx.rotate(grip?-.25-recoil*.13:.2);
 polygon([[-2,-4],[8,-6],[14,-3],[14,1],[8,4],[0,3]],'#edb990','#6b4834',2);ctx.restore();
}
function drawArm(q,v){
 const side=q.side<0?'L':'R',view=v==='back'?'back':'front',base=q.side<0?Math.PI:0,ua=ang(sub(q.elbow,q.shoulder)),fa=ang(sub(q.wrist,q.elbow));
 // Original sleeve texture retained. A short skin segment covers elbow to wrist.
 part(view,'arm'+side,...q.shoulder,ua-base);
 ctx.save();ctx.translate(...q.elbow);ctx.rotate(fa);
 polygon([[-6,-12],[17,-10],[39,-7],[43,7],[16,11],[-5,12]],'#edbd98','#76503a',2.5);
 polygon([[25,-9],[37,-9],[40,8],[26,9]],'#885832','#51372b',2);ctx.restore();
 ctx.save();ctx.translate(...q.wrist);ctx.rotate(q.rotation);
 if(q.grip)gunArt();
 handArt(q.grip,player.recoil);ctx.restore();
}
function drawHero(){const p=player,q=pose(),v=q.v,m=p.walk,s=Math.sin(p.phase);ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='rgba(72,41,22,.19)';ctx.beginPath();ctx.ellipse(0,1,31,9,0,0,TAU);ctx.fill();ctx.fillStyle='rgba(72,41,22,.13)';ctx.beginPath();ctx.ellipse(0,1,23,6,0,0,TAU);ctx.fill();
 ctx.scale(SIZE*p.mirror,SIZE);ctx.translate(...q.root);
 if(v==='side'){
  const a=s*m;ctx.save();ctx.filter='brightness(.85)';limb(v,'',[120,340],[129,424],-a*.48,Math.max(0,a)*.36,0,1);drawArm(q.arms[1],v);ctx.restore();
  limb(v,'',[120,340],[129,424],a*.48,Math.max(0,-a)*.36,0,1);part(v,'hips',123,337);part(v,'holster',123,319);part(v,'torso',119,295,-a*.015);drawArm(q.arms[0],v);part(v,'head',119,198,-a*.018);
 }else{
  const o=v==='back'?-6:0,cx=q.cx;
  const left=()=>limb(v,'L',[164+o,341],[146+o,429],-.13+s*.035*m,Math.max(0,s)*.05*m,Math.max(0,s)*4*m,1-.095*Math.max(0,s)*m);
  const right=()=>limb(v,'R',[230+o,341],[251+o,429],.13+s*.035*m,-Math.max(0,-s)*.05*m,Math.max(0,-s)*4*m,1-.095*Math.max(0,-s)*m);
  if(s>0){left();right()}else{right();left()}
  part(v,'hips',cx,337);part(v,'holsterL',146+o,303);part(v,'holsterR',248+o,303);
  drawArm(q.arms.find(a=>!a.grip),v);part(v,'torso',cx,294,s*.01*m);drawArm(q.gun,v);part(v,'head',cx,199,s*.023*m);
 }
 if(debugBones){ctx.lineWidth=3;for(const a of q.arms){ctx.strokeStyle=a.grip?'#fbe66b':'#60e1d6';ctx.beginPath();ctx.moveTo(...a.shoulder);ctx.lineTo(...a.elbow);ctx.lineTo(...a.wrist);ctx.lineTo(...a.palm);ctx.stroke();for(const point of [a.shoulder,a.elbow,a.wrist,a.palm,a.thumb]){ctx.fillStyle='#fff2a0';ctx.beginPath();ctx.arc(...point,5,0,TAU);ctx.fill()}}}
 ctx.restore();
}
function fire(){
 const q=pose(),[x,y]=q.muzzle,[dx,dy]=q.direction;shots++;lastShot={x,y,dx,dy};player.cooldown=.23;player.recoil=1;player.flash=.085;
 bullets.push({x,y,vx:dx*1450,vy:dy*1450,life:.72});
 for(let i=0;i<6;i++){const a=Math.atan2(dy,dx)+(Math.random()-.5)*.8,s=65+Math.random()*110;sparks.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.13+Math.random()*.1})}
}
function draw(){
 ctx.drawImage(bg,0,0,W,H);
 if(pointer.goal){const [x,y]=pointer.goal;ctx.strokeStyle='#785237a0';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y,13,6,0,0,TAU);ctx.stroke();ctx.beginPath();ctx.moveTo(x-6,y);ctx.lineTo(x+6,y);ctx.stroke()}
 drawHero();for(const b of bullets){ctx.strokeStyle='#6d462a';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(b.x-b.vx*.012,b.y-b.vy*.012);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.strokeStyle='#ffe6a0';ctx.lineWidth=2.5;ctx.stroke()}
 for(const s of sparks){ctx.globalAlpha=Math.min(1,s.life*7);ctx.fillStyle='#ffe5a0';ctx.fillRect(s.x,s.y,3,3)}ctx.globalAlpha=1;
 if(player.flash>0){const q=pose();ctx.save();ctx.translate(...q.muzzle);ctx.rotate(ang(q.direction));ctx.globalAlpha=player.flash/.085;polygon([[0,-3],[9,-8],[8,-3],[21,0],[8,3],[9,8],[0,3]],'#fff2a4','#d58a37',1);ctx.restore()}
 if(pointer.active){ctx.strokeStyle='#62452e';ctx.lineWidth=2;const {x,y}=pointer;ctx.beginPath();ctx.arc(x,y,9,0,TAU);ctx.moveTo(x-14,y);ctx.lineTo(x-5,y);ctx.moveTo(x+5,y);ctx.lineTo(x+14,y);ctx.moveTo(x,y-14);ctx.lineTo(x,y-5);ctx.moveTo(x,y+5);ctx.lineTo(x,y+14);ctx.stroke()}
}
function loop(now){const dt=Math.min(.04,Math.max(0,(now-last)/1000||0));last=now;if(loaded){if(!paused)step(dt);draw()}requestAnimationFrame(loop)}
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift'].includes(k)){e.preventDefault();keys.add(k)}});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));function stopPointer(){pointer.id=null;pointer.fire=false;pointer.held=0}
function clearInput(){keys.clear();joy.x=joy.y=0;pointer.goal=null;stopPointer();knob.style.transform='translate(-50%,-50%)'}
window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput()});
document.querySelector('#reset').onclick=()=>{clearInput();Object.assign(player,initial);pointer.active=false;bullets.length=sparks.length=0;shots=0;lastShot=null;};
function aim(e){const r=canvas.getBoundingClientRect();pointer.x=clamp((e.clientX-r.left)*W/r.width,0,W);pointer.y=clamp((e.clientY-r.top)*H/r.height,0,H);pointer.active=true;}
canvas.addEventListener('pointermove',e=>{if(pointer.id===null||pointer.id===e.pointerId)aim(e)});
canvas.addEventListener('pointerdown',e=>{if(e.button!==0||pointer.id!==null)return;e.preventDefault();aim(e);pointer.id=e.pointerId;pointer.held=0;pointer.fire=false;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointerup',e=>{if(pointer.id!==e.pointerId)return;aim(e);if(!pointer.fire)pointer.goal=safeMove(pointer.x,pointer.y);stopPointer()});
for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(pointer.id===e.pointerId)stopPointer()});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
const pad=document.querySelector('#joy'),knob=document.querySelector('#knob');let active=null;function updateJoy(e){const r=pad.getBoundingClientRect(),max=r.width*.31;let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,d=Math.hypot(x,y);if(d>max){x*=max/d;y*=max/d}joy.x=x/max;joy.y=y/max;knob.style.transform=`translate(calc(-50% + ${x}px),calc(-50% + ${y}px))`}
pad.addEventListener('pointerdown',e=>{active=e.pointerId;pad.setPointerCapture(active);updateJoy(e)});pad.addEventListener('pointermove',e=>{if(active===e.pointerId)updateJoy(e)});function release(e){if(active!==e.pointerId)return;active=null;joy.x=joy.y=0;knob.style.transform='translate(-50%,-50%)'}pad.addEventListener('pointerup',release);pad.addEventListener('pointercancel',release);pad.addEventListener('lostpointercapture',release);
window.__FRONTIER__={snapshot:()=>({...player,loaded,steps,assets:rig?Object.keys(rig).length:0,boundary,shots,lastShot,bulletCount:bullets.length,goal:pointer.goal,firing:pointer.fire,aim:[pointer.x,pointer.y],bones:loaded?pose().arms.map(a=>({shoulder:a.shoulder,elbow:a.elbow,wrist:a.wrist,palm:a.palm,thumb:a.thumb,grip:a.grip})):[],muzzle:loaded?pose().muzzle:null,direction:loaded?pose().direction:null}),freeze:v=>{paused=!!v},pose:(face,phase,walk=1)=>{player.face=face;player.phase=phase;player.walk=walk;draw()},setPosition:(x,y)=>{[player.x,player.y]=safeMove(x,y);draw()}};
try{[bg,atlas,rig]=await Promise.all([image('./arena.png'),image('./rig.png'),fetch('./rig.json').then(r=>{if(!r.ok)throw Error('角色骨骼数据加载失败');return r.json()})]);loaded=true;document.querySelector('#loading').hidden=true;draw();requestAnimationFrame(loop)}catch(err){document.querySelector('#loading').hidden=true;const el=document.querySelector('#error');el.hidden=false;el.textContent=err.message;console.error(err)}
