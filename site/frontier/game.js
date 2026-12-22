const canvas=document.querySelector('#game'), ctx=canvas.getContext('2d',{alpha:false});
const W=1920,H=1080,TAU=Math.PI*2;
const keys=new Set(),joy={x:0,y:0};
const player={x:960,y:590,vx:0,vy:0,phase:0,walk:0,face:'front',mirror:1};
const initial={...player};const boundary={l:185,r:1735,t:240,b:860};
const obstacles=[{x:290,y:250,rx:145,ry:76},{x:1620,y:240,rx:145,ry:70},{x:160,y:525,rx:60,ry:45},{x:1745,y:490,rx:75,ry:65},{x:910,y:865,rx:130,ry:56}];
let rig,bg,atlas,loaded=false,t=0,steps=0,last=0,paused=false;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const image=src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('素材加载失败：'+src));i.src=src});
function safeMove(x,y){x=clamp(x,boundary.l,boundary.r);y=clamp(y,boundary.t,boundary.b);for(const o of obstacles){let dx=x-o.x,dy=y-o.y;let d=Math.hypot(dx/(o.rx+18),dy/(o.ry+15));if(d<1){if(d<.001){dx=0;dy=1;d=1/(o.ry+15)}x=o.x+dx/d;y=o.y+dy/d;}}return [clamp(x,boundary.l,boundary.r),clamp(y,boundary.t,boundary.b)];}
function step(dt){
 let dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joy.x,dy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+joy.y;
 const len=Math.hypot(dx,dy);if(len>1){dx/=len;dy/=len}const run=keys.has('shift');const speed=run?300:175, response=1-Math.exp(-dt*18);
 player.vx+=(dx*speed-player.vx)*response;player.vy+=(dy*speed-player.vy)*response;
 if(len>.12){if(Math.abs(dx)>Math.abs(dy)*.83){player.face='side';player.mirror=dx>0?-1:1}else{player.face=dy>0?'front':'back';player.mirror=1;}}
 let [x,y]=safeMove(player.x+player.vx*dt,player.y+player.vy*dt),travel=Math.hypot(x-player.x,y-player.y);player.x=x;player.y=y;
 player.walk+=(clamp(travel/Math.max(dt*speed,.001),0,1)-player.walk)*(1-Math.exp(-dt*15));
 player.phase=(player.phase+travel*(TAU/(run?114:88)))%TAU;if(travel>.02)steps++;t+=dt;
}
function part(v,n,x,y,rot=0,sx=1,sy=1){const p=rig[v+'_'+n];if(!p)return;const [a,b,w,h]=p.rect,[ox,oy]=p.offset;ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(sx,sy);ctx.drawImage(atlas,a,b,w,h,ox,oy,w,h);ctx.restore()}
function limb(v,side,hip,knee,rot,flex,lift,depth=1){ctx.save();ctx.translate(...hip);ctx.rotate(rot);ctx.scale(1,depth);part(v,'thigh'+side,0,0);ctx.translate(knee[0]-hip[0],knee[1]-hip[1]);ctx.rotate(flex);part(v,'boot'+side,0,-lift);ctx.restore()}
function arm(v,side,shoulder,elbow,angle,bend){ctx.save();ctx.translate(...shoulder);ctx.rotate(angle);part(v,'arm'+side,0,0);ctx.translate(elbow[0]-shoulder[0],elbow[1]-shoulder[1]);ctx.rotate(bend);part(v,'fore'+side,0,0);ctx.restore()}
function drawHero(){const p=player,v=p.face,m=p.walk,phase=p.phase,s=Math.sin(phase),c=Math.cos(phase);const size=136/540;const bob=(-Math.abs(c)*6*m+Math.sin(t*2.1)*1.4*(1-m));
 ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='rgba(72,41,22,.17)';ctx.beginPath();ctx.ellipse(0,1,31,9,0,0,TAU);ctx.fill();ctx.fillStyle='rgba(72,41,22,.13)';ctx.beginPath();ctx.ellipse(0,1,23,6,0,0,TAU);ctx.fill();
 ctx.scale(size*p.mirror,size);ctx.translate(v==='side'?-123:v==='front'?-197:-191,-540+bob);
 if(v==='side'){
   const a=s*m, rear=-a;ctx.save();ctx.filter='brightness(.85)';limb(v,'',[120,340],[129,424],rear*.48,Math.max(0,-rear)*.36,0,1-Math.max(0,-rear)*.045);ctx.restore();
   limb(v,'',[120,340],[129,424],a*.48,Math.max(0,-a)*.36,0,1-Math.max(0,-a)*.045);
   part(v,'hips',123,337);part(v,'holster',123,319);part(v,'torso',119,295,-a*.015);
   // The profile's near shoulder and sleeve move as their own segment.
   arm(v,'',[126,216],[129,276],-a*.22,Math.max(0,a)*.20);
   part(v,'head',119,198,-a*.018);
 }else{
   const o=v==='back'?-6:0;const cx=197+o;
   // Left/right contact and swing legs alternate. Vertical stride is foreshortened, never a whole-image swing.
   const depthL=1-.095*Math.max(0,s)*m,depthR=1-.095*Math.max(0,-s)*m;
   const left=()=>limb(v,'L',[164+o,341],[146+o,429],-.13+s*.035*m,Math.max(0,s)*.05*m,Math.max(0,s)*4*m,depthL);
   const right=()=>limb(v,'R',[230+o,341],[251+o,429],.13+s*.035*m,-Math.max(0,-s)*.05*m,Math.max(0,-s)*4*m,depthR);
   if(s>0){left();right()}else{right();left()}
   part(v,'hips',cx,337);part(v,'holsterL',146+o,303,-s*.018*m);part(v,'holsterR',248+o,303,s*.018*m);
   arm(v,'L',[151+o,225],[89+o,227],-1.24+s*.13*m,-.13-s*.09*m);
   arm(v,'R',[244+o,225],[305+o,227],1.24+s*.13*m,.13-s*.09*m);
   part(v,'torso',cx,294,s*.01*m);part(v,'head',cx,199,s*.023*m);
 }
 ctx.restore();}
function draw(){ctx.drawImage(bg,0,0,W,H);drawHero();}
function loop(now){const dt=Math.min(.04,Math.max(0,(now-last)/1000||0));last=now;if(loaded){if(!paused)step(dt);draw()}requestAnimationFrame(loop)}
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift'].includes(k)){e.preventDefault();keys.add(k)}});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();joy.x=joy.y=0;knob.style.transform='translate(-50%,-50%)'});document.addEventListener('visibilitychange',()=>{if(document.hidden)keys.clear()});document.querySelector('#reset').onclick=()=>{Object.assign(player,initial);keys.clear();joy.x=joy.y=0;};
const pad=document.querySelector('#joy'),knob=document.querySelector('#knob');let active=null;function updateJoy(e){const r=pad.getBoundingClientRect(),max=r.width*.31;let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,d=Math.hypot(x,y);if(d>max){x*=max/d;y*=max/d}joy.x=x/max;joy.y=y/max;knob.style.transform=`translate(calc(-50% + ${x}px),calc(-50% + ${y}px))`}
pad.addEventListener('pointerdown',e=>{active=e.pointerId;pad.setPointerCapture(active);updateJoy(e)});pad.addEventListener('pointermove',e=>{if(active===e.pointerId)updateJoy(e)});function release(e){if(active!==e.pointerId)return;active=null;joy.x=joy.y=0;knob.style.transform='translate(-50%,-50%)'}pad.addEventListener('pointerup',release);pad.addEventListener('pointercancel',release);pad.addEventListener('lostpointercapture',release);
window.__FRONTIER__={snapshot:()=>({...player,loaded,steps,assets:rig?Object.keys(rig).length:0,boundary}),freeze:v=>{paused=!!v},pose:(face,phase,walk=1)=>{player.face=face;player.phase=phase;player.walk=walk;draw()},setPosition:(x,y)=>{[player.x,player.y]=safeMove(x,y);draw()}};
try{[bg,atlas,rig]=await Promise.all([image('./arena.png'),image('./rig.png'),fetch('./rig.json').then(r=>{if(!r.ok)throw Error('角色骨骼数据加载失败');return r.json()})]);loaded=true;document.querySelector('#loading').hidden=true;draw();requestAnimationFrame(loop)}catch(err){document.querySelector('#loading').hidden=true;const el=document.querySelector('#error');el.hidden=false;el.textContent=err.message;console.error(err)}
