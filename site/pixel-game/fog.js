/* Fog-bound creatures: deterministic simulation and deliberately indistinct, native-pixel stacked silhouettes. */
(function(root){
'use strict';
const TAU=Math.PI*2, clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), smooth=v=>{v=clamp(v);return v*v*(3-2*v)}, lerp=(a,b,t)=>a+(b-a)*t;
const DENSE=.43, MAX=48, FIRST=30, RANGE=67, COST=15;
const hash=(x,y,z=0)=>{let n=Math.imul(x+193,374761393)^Math.imul(y+971,668265263)^Math.imul(z+37,2246822519);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
function field(x,y,t,strength,w,h){
 const cx=w*.54+Math.sin(t*.035)*56,cy=h*.50+Math.cos(t*.028)*24;
 const nx=(x-cx)/355,ny=(y-cy)/255;
 const edge=1-Math.hypot(nx,ny)+.12*Math.sin(x*.026+y*.019+t*.13)+.07*Math.cos(y*.044-x*.011-t*.09);
 return strength*smooth((edge+.12)/.49)*(.88+.12*Math.sin(x*.013-y*.025+t*.18)**2);
}
function createSimulation(w,h,blocked,options={}){
 let t=0,strength=0,active=false,stamina=100,health=100,attackCD=0,damageCD=0,recoverDelay=0,spawnClock=0,attackFx=0,hitFx=0,shots=0,repelled=0,returns=0,contacts=0,defeated=false;
 const monsters=Array.from({length:MAX},(_,i)=>({id:i+1,x:0,y:0,kind:i%3,angle:0,phase:hash(i,12)*TAU,active:false,state:'dormant',tired:0,wait:0,knockX:0,knockY:0,stumbles:0,spawns:0}));
 let region=0;
 const density=(x,y)=>{if(!options.zoneHeight)return field(x,y,t,strength,w,h);const zh=options.zoneHeight,zone=Math.max(0,Math.min(2,Math.floor(y/zh))),local=y-zone*zh;if(local<55||local>zh-110)return 0;const sx=x-(w-1000)/2+Math.sin(zone*2.8)*95;return field(sx,local,t+zone*21,strength,1000,zh);};
 const inFog=(x,y)=>density(x,y)>=DENSE;
 const pass=(x,y)=>x>=18&&x<=w-18&&y>=18&&y<=h-18&&inFog(x,y)&&!blocked(x,y);
 function sleep(m){m.active=false;m.state='dormant';m.disguised=false;m.radioUsed=false;m.knockX=m.knockY=0;m.wait=.7+hash(m.id,Math.floor(t))*2;}
 function spawn(m,p){
  for(let j=0;j<96;j++){const a=(j*.61803398875+hash(m.id,m.spawns,5))*TAU,r=72+hash(m.id,j,m.spawns+21)*162,x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;
   if(!pass(x,y)||monsters.some(o=>o.active&&Math.hypot(x-o.x,y-o.y)<15))continue;
   Object.assign(m,{x,y,active:true,state:'hunting',tired:0,angle:Math.atan2(-(p.x-x),-(p.y-y)/.43),spawns:m.spawns+1,knockX:0,knockY:0});return true;
  }return false;
 }
 function steer(m,dx,dy,dt,speed){
  let d=Math.hypot(dx,dy);if(d<.001)return false;let ux=dx/d,uy=dy/d,step=Math.min(d,dt*speed), best=null,score=-Infinity;
  for(let a of [0,.44,-.44,.9,-.9,1.45,-1.45,2.05,-2.05]){const c=Math.cos(a),s=Math.sin(a),x=m.x+(ux*c-uy*s)*step,y=m.y+(ux*s+uy*c)*step;if(!pass(x,y))continue;
   let near=0;for(let o of monsters){if(o===m||!o.active)continue;let q=Math.hypot(x-o.x,y-o.y);if(q<12)near+=(12-q)*.11;}
   const value=Math.cos(a)*2-near;if(value>score){score=value;best=[x,y]}
  }
  if(best){let mx=best[0]-m.x,my=best[1]-m.y,target=Math.atan2(-mx,-my/.43);m.angle+=Math.atan2(Math.sin(target-m.angle),Math.cos(target-m.angle))*Math.min(1,dt*8);m.x=best[0];m.y=best[1];m.phase+=Math.hypot(mx,my)*.15;return true;}return false;
 }
 function repelAt(p,range=42,limit=3){if(!active)return 0;let hits=0;for(const m of monsters.filter(m=>m.active&&m.state==='hunting'&&Math.hypot(m.x-p.x,m.y-p.y)<=range).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,limit)){let dx=m.x-p.x,dy=m.y-p.y,d=Math.hypot(dx,dy)||1;m.knockX=dx/d*140;m.knockY=dy/d*140;m.disguised=false;m.revealed=true;m.revealUntil=t+10;m.tired=3+hash(m.id,m.stumbles)*1.6;m.state='staggered';m.stumbles++;repelled++;hits++;}return hits;}
 function attack(p){
  if(!active||defeated||attackCD>0||stamina<COST)return false;
  stamina-=COST;attackCD=.55;recoverDelay=1.05;attackFx=.22;shots++;
  // Abstract close-range repulse. No health or death state exists on the creatures.
  const targets=monsters.filter(m=>m.active&&Math.hypot(m.x-p.x,m.y-p.y)<=RANGE).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,5);
  for(const m of targets){let dx=m.x-p.x,dy=m.y-p.y,d=Math.hypot(dx,dy);if(d<.1){dx=Math.cos(m.id);dy=Math.sin(m.id);d=1;}
   m.knockX=dx/d*155;m.knockY=dy/d*155;m.disguised=false;m.revealed=true;m.revealUntil=t+10;m.tired=2.9+hash(m.id,m.stumbles,12)*1.7;m.state='staggered';m.stumbles++;repelled++;
  }return true;
 }
 function tick(dt,env,p,paused=false){
  if(paused)return;dt=clamp(dt,0,.1);t+=dt;const nextRegion=options.zoneHeight?Math.max(0,Math.min(2,Math.floor(p.y/options.zoneHeight))):0;if(nextRegion!==region){region=nextRegion;if(!options.globalPopulation){spawnClock=0;for(const m of monsters)if(m.active)sleep(m);}}strength=clamp((env.fog-.27)/.38);active=strength>.08;
  attackCD=Math.max(0,attackCD-dt);damageCD=Math.max(0,damageCD-dt);recoverDelay=Math.max(0,recoverDelay-dt);attackFx=Math.max(0,attackFx-dt);hitFx=Math.max(0,hitFx-dt);
  if(recoverDelay===0&&!defeated)stamina=Math.min(100,stamina+dt*11);
  for(const m of monsters){if(m.active&&!inFog(m.x,m.y))sleep(m);m.wait=Math.max(0,m.wait-dt);}
  if(!active){spawnClock=0;for(const m of monsters)if(m.active)sleep(m);return;}
  if(strength>.55){spawnClock+=dt;const limit=options.globalPopulation?MAX:options.zoneHeight?[20,34,48][region]:MAX,first=options.globalPopulation?FIRST:options.zoneHeight?[16,26,38][region]:FIRST,target=Math.min(limit,first+Math.floor(spawnClock/2.8));let count=monsters.filter(m=>m.active).length;const anchors=options.globalPopulation?[p,...(options.targets?.()||[])].filter(s=>inFog(s.x,s.y)):[p];for(let m of monsters){if(count>=target||!anchors.length)break;if(!m.active&&m.wait<=0&&spawn(m,anchors[(m.id-1)%anchors.length]))count++;}}
  const playerInFog=inFog(p.x,p.y);let close=0;const companions=options.targets?options.targets().filter(s=>inFog(s.x,s.y)):[],npcHits=new Map();
  for(const m of monsters){if(!m.active)continue;let target=companions.reduce((best,s)=>Math.hypot(s.x-m.x,s.y-m.y)<Math.hypot(best.x-m.x,best.y-m.y)?s:best,p);const evolution=options.evolution?.()||0,signal=options.signal?.();if(evolution>=1&&signal&&inFog(signal.x,signal.y)&&Math.hypot(target.x-m.x,target.y-m.y)>65&&m.id%3===0)target=signal;const dx=target.x-m.x,dy=target.y-m.y,d=Math.hypot(dx,dy);if(m.revealed&&t>(m.revealUntil||0)&&d>95)m.revealed=false;if(evolution>=3&&m.id%5===0&&m.state==='hunting'&&!m.revealed&&d>45){m.disguised=true;m.radioUsed=true;}if(d<33){m.disguised=false;m.revealed=true;m.revealUntil=t+10;}
   if(m.state==='staggered'){
    // The whole body retreats, then stays exhausted for several seconds. Same ID recovers.
    const v=Math.hypot(m.knockX,m.knockY);if(v>1){steer(m,m.knockX,m.knockY,dt,v);const drag=Math.exp(-dt*4.6);m.knockX*=drag;m.knockY*=drag;}
    m.tired-=dt;if(m.tired<=0){m.state='recovering';m.tired=.75+hash(m.id,m.stumbles,2)*.5;}continue;
   }
   if(m.state==='recovering'){m.tired-=dt;if(m.tired<=0){m.state='hunting';returns++;}continue;}
   if(defeated)continue;
   if(d>11){const speed=(m.disguised?31:51)+hash(m.id,41)*28+(m.kind===2?10:0)+(options.zoneHeight?region*4:0);steer(m,dx,dy,dt,speed);}
   if(d<19){if(target===p){if(playerInFog)close++;}else if(companions.includes(target))npcHits.set(target,(npcHits.get(target)||0)+1);}
  }
  if(options.damageCompanion)for(const [s,n] of npcHits)options.damageCompanion(s,Math.min(13,4+n*2));
  if(close&&damageCD===0&&!defeated){health=Math.max(0,health-Math.min(18,5+close*3));damageCD=.65;hitFx=.25;contacts++;if(health===0)defeated=true;}
 }
 function reset(){t=0;region=0;strength=0;active=false;stamina=health=100;attackCD=damageCD=recoverDelay=spawnClock=attackFx=hitFx=shots=repelled=returns=contacts=0;defeated=false;for(const m of monsters)Object.assign(m,{active:false,state:'dormant',wait:0,tired:0,knockX:0,knockY:0,spawns:0,stumbles:0,disguised:false,revealed:false,radioUsed:false,carryFood:false,scavenged:false});}
 function snapshot(p){const live=monsters.filter(m=>m.active);return {active,strength,density:density(p.x,p.y),health,stamina,attackCD,attackFx,hitFx,defeated,activeCount:live.length,visibleCount:live.filter(m=>Math.hypot(m.x-p.x,m.y-p.y)<225).length,staggered:live.filter(m=>m.state==='staggered').length,recovering:live.filter(m=>m.state==='recovering').length,repelled,returns,shots,contacts,allInFog:live.every(m=>inFog(m.x,m.y)),time:t,monsters:live.map(m=>({id:m.id,x:m.x,y:m.y,state:m.state,stumbles:m.stumbles,disguised:!!m.disguised,radioUsed:!!m.radioUsed,carryFood:!!m.carryFood}))};}
 return {tick,reset,attack,repelAt,snapshot,density,inFog,monsters,get strength(){return strength},get active(){return active},get defeated(){return defeated},get time(){return t}};
}
// Volume geometry for three unsettling silhouettes. Every sample is an actual horizontal
// slice, sharing the world's 0.43 depth and 0.9 height projection. Only their black shapes are shown.
function silhouetteModels(){
 const cache=new Map;
 function build(kind,angle,phase){
  const W=86,H=112,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;
  const s=Math.sin(phase),v=Math.cos(phase),body=kind===0?53:kind===1?44:30,head=kind===0?74:kind===1?60:41,parts=[];
  function line(a,b,r1,r2=r1){const n=Math.ceil(Math.hypot(...b.map((x,i)=>x-a[i]))*1.15);for(let i=0;i<=n;i++){const t=i/Math.max(1,n);parts.push({x:lerp(a[0],b[0],t),y:lerp(a[1],b[1],t),z:lerp(a[2],b[2],t),r:lerp(r1,r2,t)});}}
  if(kind!==2){const hip=[0,0,30],neck=[1,-2,body+9];line(hip,[0,0,body-8],5.4,6.4);line([0,0,body-8],neck,7,4);line(neck,[2,-5,head],3,5.1);line([2,-5,head],[1,-6,head+4],5,3.4);
   for(let side of [-1,1]){const f=side*s,foot=[side*5,-f*10,3+Math.max(0,f)*3],knee=[side*5,-f*5-3,16];line([side*3,0,31],knee,3.3,2.7);line(knee,foot,2.7,1.8);line(foot,[side*5,-f*10-4,1],2,2.2);const shoulder=[side*7,0,body+5],elbow=[side*(kind===0?12:15),f*5,body-14],hand=[side*(kind===0?9:21),f*12,kind===0?11:19];line(shoulder,elbow,3,2.2);line(elbow,hand,2.1,1.6);line(hand,[hand[0]+side*2,hand[1]+3,hand[2]-6],1.3,.8);}
   if(kind===1)line([-2,3,body],[0,-10,body+10],5,4);
  }else{
   line([0,11,22],[0,-10,body],7,8);line([0,-10,body],[1,-17,head],4.5,5.3);line([1,-17,head],[1,-21,head-1],5,3);
   for(let side of [-1,1])for(let front of [-1,1]){const f=side*front*s,base=[side*5,front*9,front===-1?28:24],joint=[side*(12+front*2),front*15+f*4,21+v*2],foot=[side*(16+front*2),front*22+f*7,2+Math.max(0,f)*4];line(base,joint,3.6,2.4);line(joint,foot,2.3,1.3);line(foot,[foot[0]+side*3,foot[1]-3,1],1.5,1);}
  }
  const co=Math.cos(angle),si=Math.sin(angle),layers=Array.from({length:82},()=>[]);
  for(const p of parts)for(let z=Math.max(0,Math.floor(p.z-p.r));z<Math.min(layers.length,Math.ceil(p.z+p.r));z++){const r=Math.sqrt(Math.max(0,p.r*p.r-(z-p.z)**2));if(r>.25)layers[z].push({x:p.x,y:p.y,r});}
  g.fillStyle='#101718';for(let z=0;z<layers.length;z++){for(const q of layers[z]){const x=Math.round(W/2+q.x*co+q.y*si),y=Math.round(91+(-q.x*si+q.y*co)*.43-z*.9),rx=Math.max(1,Math.round(q.r)),ry=Math.max(1,Math.round(q.r*.43));for(let yy=-ry;yy<=ry;yy++){const r=Math.floor(rx*Math.sqrt(Math.max(0,1-(yy/(ry+.5))**2)));g.fillRect(x-r,y+yy,r*2+1,1);}}}
  // Pixel-sized feather around the opaque core: not a crisp character portrait.
  const im=g.getImageData(0,0,W,H),a=im.data,orig=new Uint8ClampedArray(a);for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){const i=(y*W+x)*4;let sum=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)sum+=orig[i+(dy*W+dx)*4+3];a[i]=12;a[i+1]=19;a[i+2]=21;a[i+3]=Math.round(orig[i+3]*.48+sum/9*.52);}g.putImageData(im,0,0);return c;
 }
 return (kind,angle,phase)=>{let a=((Math.round(angle/TAU*8)%8)+8)%8,p=((Math.round(phase/TAU*6)%6)+6)%6,k=kind+':'+a+':'+p;if(!cache.has(k))cache.set(k,build(kind,a/8*TAU,p/6*TAU));return cache.get(k);};
}
function create(w,h,blocked,options={}){
 const sim=createSimulation(w,h,blocked,options),sprite=silhouetteModels();const mask=document.createElement('canvas');mask.width=240;mask.height=135;const mg=mask.getContext('2d');const im=mg.createImageData(mask.width,mask.height);let lastMask=-1,maskKey='',rendered=0;
 function actors(ctx,cam,W,H,p){if(!sim.active)return [];return sim.monsters.filter(m=>m.active&&m.x>=cam.x-80&&m.x<=cam.x+W+80&&m.y>=cam.y-10&&m.y<=cam.y+H+100).map(m=>({y:m.y,draw:()=>{
  const d=Math.hypot(m.x-p.x,m.y-p.y),fog=sim.density(m.x,m.y);if(d>305)return;if(m.disguised&&options.drawDisguise){options.drawDisguise(ctx,m,cam);return;}const img=sprite(m.kind,m.angle,m.state==='hunting'?m.phase:1.7);const sx=Math.round(m.x-cam.x),sy=Math.round(m.y-cam.y),fade=clamp((305-d)/125),alpha=(.4+.46*clamp(1-d/210))*fade*(.8+fog*.2);ctx.save();ctx.globalAlpha=alpha;const tired=m.state!=='hunting';if(tired){const crouch=m.state==='staggered'?.63:.8;ctx.drawImage(img,0,0,img.width,img.height,sx-43,sy-Math.round(91*crouch),img.width,Math.round(img.height*crouch));}else ctx.drawImage(img,sx-43,sy-91);ctx.restore();
 }}));}
 function veil(ctx,cam,W,H,p){if(!sim.active)return;
  // A coherent, drifting world-space fog bank; gaps in the field are real safe ground.
  const stamp=Math.floor(sim.time*18),key=stamp+':'+cam.x+':'+cam.y+':'+Math.round(p.x)+':'+Math.round(p.y);if(key!==maskKey){maskKey=key;lastMask=stamp;
   for(let j=0;j<mask.height;j++)for(let i=0;i<mask.width;i++){const wx=cam.x+i*W/mask.width,wy=cam.y+j*H/mask.height,d=sim.density(wx,wy),dist=Math.hypot(wx-p.x,(wy-p.y)*1.05),near=smooth((dist-12)/120),wave=.5+.5*Math.sin(wx*.047+Math.sin(wy*.032)*2.6+sim.time*.39)*Math.cos(wy*.081-sim.time*.16);let a=clamp(d*(.19+near*.63)+wave*d*(.035+near*.085),0,.88);const shade=110+Math.round(wave*15+near*7),k=(j*mask.width+i)*4;im.data[k]=shade-4;im.data[k+1]=shade+9;im.data[k+2]=shade+11;im.data[k+3]=Math.round(a*255);}mg.putImageData(im,0,0);}
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(mask,0,0,W,H);ctx.restore();
 }
 function effects(ctx,cam,p,state=sim.snapshot(p)){if(state.attackFx>0){let x=Math.round(p.x-cam.x),y=Math.round(p.y-cam.y),r=12+Math.round((1-state.attackFx/.22)*27);ctx.save();ctx.strokeStyle='rgba(188,195,181,'+state.attackFx/.22*.57+')';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,y-6,r,r*.43,0,0,TAU);ctx.stroke();ctx.restore();}if(state.hitFx>0){ctx.save();ctx.strokeStyle='rgba(112,37,39,'+state.hitFx/.25*.62+')';ctx.lineWidth=5;ctx.strokeRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.restore();}}
 return {...sim,actors,veil,effects,get active(){return sim.active},get strength(){return sim.strength},get defeated(){return sim.defeated},get time(){return sim.time}};
}
root.PixelFog={create,createSimulation,field,DENSE,MAX};
})(typeof window!=='undefined'?window:globalThis);
