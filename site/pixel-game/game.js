'use strict';
const canvas=document.querySelector('#screen'), ctx=canvas.getContext('2d',{alpha:false}),status=document.querySelector('#status'), W=480,H=270, MW=1000,MH=680;
const player={x:MW/2,y:MH/2,angle:0,frame:0,moving:false,travel:0};
const key=new Set();let goal=null,pointer=null,inspection=false,inspectRun=false,ready=false,last=0,drawCount=0,obstacles=[];
const stage=document.createElement('canvas');stage.width=MW;stage.height=MH;const g=stage.getContext('2d');
const sprite=document.createElement('canvas');sprite.width=96;sprite.height=96;const sc=sprite.getContext('2d',{willReadFrequently:true});
let idle,runs=[];const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
let seed=352190;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),w,h)};
function makeTerrain(){g.fillStyle='#454d35';g.fillRect(0,0,MW,MH);
 const colors=['#41492f','#4b5439','#50573b','#3e472f','#5b5c40','#596144'];
 for(let i=0;i<19000;i++){const x=random()*MW,y=random()*MH;rect(colors[i%colors.length],x,y,1+Math.floor(random()*5),1+Math.floor(random()*3));}
 for(let y=0;y<MH;y++){const mid=MW/2+Math.sin((y-MH/2)/150)*65, width=37+Math.sin(y/24)*4;rect('#5d5942',mid-width,y,width*2,1);if(y%2===0)rect('#696049',mid-width+5,y,width*2-10,1);}
 for(let i=0;i<3500;i++){const y=random()*MH,x=MW/2+Math.sin((y-MH/2)/150)*65+(random()-.5)*65;rect(i%2?'#76684e':'#585440',x,y,2+Math.floor(random()*4),1);}
 for(let i=0;i<130;i++){const x=15+random()*(MW-30),y=15+random()*(MH-30);if(Math.abs(x-(MW/2+Math.sin((y-MH/2)/150)*65))<68||Math.hypot(x-player.x,y-player.y)<95)continue;
  const r=5+Math.floor(random()*8);obstacles.push({x,y,r:r*.85});rect('#343c2b',x-r-2,y+3,r*2+7,4);rect('#6c6d5b',x-r,y-r,r*2,r+4);rect('#858575',x-r+2,y-r-2,r*2-5,3);rect('#515745',x-r+3,y+1,r*2-1,3);}
 for(let i=0;i<3000;i++){const x=random()*MW,y=random()*MH;const mid=MW/2+Math.sin((y-MH/2)/150)*65;if(Math.abs(x-mid)<40)continue;rect(i%3?'#74805a':'#9b9460',x,y,1,2);if(i%8===0)rect('#b2aa72',x+1,y-1,1,1);}
}
function load(path){return new Promise((ok,fail)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>fail(new Error('无法加载 '+path));im.src=path})}
function drawStack(angle,frame,x,y){const im=frame<0?idle:runs[frame],sw=frame<0?35:49,sh=frame<0?29:61,layers=frame<0?49:56;
 sc.setTransform(1,0,0,1,0,0);sc.clearRect(0,0,96,96);sc.imageSmoothingEnabled=false;
 const a=angle,c=Math.cos(a),s=Math.sin(a),e=.43;for(let z=0;z<layers;z++){sc.setTransform(c,-e*s,s,e*c,48,76-z*.9);sc.drawImage(im,(z%7)*sw,Math.floor(z/7)*sh,sw,sh,-Math.floor(sw/2),-Math.floor(sh/2),sw,sh)}
 sc.setTransform(1,0,0,1,0,0);const data=sc.getImageData(0,0,96,96),p=data.data,orig=new Uint8ClampedArray(p);for(let j=1;j<95;j++)for(let i=1;i<95;i++){let n=(j*96+i)*4;if(orig[n+3]===0&&(orig[n-4+3]||orig[n+4+3]||orig[n-384+3]||orig[n+384+3])){p[n]=38;p[n+1]=31;p[n+2]=28;p[n+3]=255;}}sc.putImageData(data,0,0);
 ctx.drawImage(sprite,Math.round(x)-48,Math.round(y)-76);drawCount=layers;
}
function camera(){return {x:clamp(Math.round(player.x-W/2),0,MW-W),y:clamp(Math.round(player.y-H/2),0,MH-H)}}
function aim(x,y){const c=camera(),r=canvas.getBoundingClientRect();goal={x:clamp(c.x+(x-r.left)*W/r.width,15,MW-15),y:clamp(c.y+(y-r.top)*H/r.height,15,MH-15)}}
function move(dt){if(inspection){player.moving=inspectRun;player.angle=(player.angle+dt*.65)%(Math.PI*2);if(inspectRun)player.frame=(player.frame+dt*22.22)%20;return;}let dx=0,dy=0;if(key.has('a')||key.has('arrowleft'))dx--;if(key.has('d')||key.has('arrowright'))dx++;if(key.has('w')||key.has('arrowup'))dy--;if(key.has('s')||key.has('arrowdown'))dy++;if(dx||dy)goal=null;else if(goal){dx=goal.x-player.x;dy=goal.y-player.y;if(Math.hypot(dx,dy)<2){goal=null;dx=dy=0;}}
 const length=Math.hypot(dx,dy);if(length){const step=Math.min(95*dt,goal?length:Infinity),nx=clamp(player.x+dx/length*step,15,MW-15),ny=clamp(player.y+dy/length*step,15,MH-15);const blocked=(x,y)=>obstacles.some(o=>Math.hypot(x-o.x,y-o.y)<o.r+5);let ox=player.x,oy=player.y;if(!blocked(nx,player.y))player.x=nx;if(!blocked(player.x,ny))player.y=ny;const d=Math.hypot(player.x-ox,player.y-oy);player.moving=d>.001;if(!player.moving&&goal)goal=null;player.travel+=d;if(player.moving){const target=Math.atan2(-dx,-dy/.43),delta=Math.atan2(Math.sin(target-player.angle),Math.cos(target-player.angle));player.angle+=delta*Math.min(1,dt*17);player.frame=(player.frame+d/4.275)%20;}}else player.moving=false;
}
function render(){const cam=camera();ctx.imageSmoothingEnabled=false;ctx.drawImage(stage,cam.x,cam.y,W,H,0,0,W,H);let x=player.x-cam.x,y=player.y-cam.y;ctx.fillStyle='rgba(20,23,17,.34)';ctx.beginPath();ctx.ellipse(Math.round(x),Math.round(y),13,4,0,0,Math.PI*2);ctx.fill();if(goal){ctx.strokeStyle='#d0c494';ctx.strokeRect(Math.round(goal.x-cam.x)-3,Math.round(goal.y-cam.y)-3,6,6);}drawStack(player.angle,player.moving?Math.floor(player.frame)%20:-1,x,y);status.textContent=(inspection?'检查 · ':'')+(player.moving?'跑步 20 帧':'待机 49 层')+' · '+drawCount+' 切片';}
function tick(now){let dt=Math.min(.05,(now-last)/1000||0);last=now;move(dt);render();requestAnimationFrame(tick)}
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['a','d','w','s','arrowleft','arrowright','arrowup','arrowdown'].includes(k)){e.preventDefault();key.add(k)}});window.addEventListener('keyup',e=>key.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{key.clear();pointer=null;goal=null});
canvas.addEventListener('pointerdown',e=>{if(e.button!==0||inspection)return;pointer=e.pointerId;canvas.setPointerCapture(pointer);aim(e.clientX,e.clientY)});canvas.addEventListener('pointermove',e=>{if(pointer===e.pointerId)aim(e.clientX,e.clientY)});for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{if(pointer===e.pointerId){if(name==='pointercancel')goal=null;pointer=null}});
canvas.addEventListener('contextmenu',e=>e.preventDefault());document.querySelector('#reset').onclick=()=>{Object.assign(player,{x:MW/2,y:MH/2,angle:0,frame:0,moving:false,travel:0});goal=null;key.clear()};document.querySelector('#inspect').onclick=()=>{inspection=!inspection;goal=null;key.clear();document.querySelector('#inspect').setAttribute('aria-pressed',String(inspection));document.querySelector('#gallery').hidden=!inspection};document.querySelector('#cycle').onclick=()=>{inspectRun=!inspectRun};
window.__PIXEL_HUNTER__={snapshot:()=>({...player,ready,drawCount,inspection,goal,assets:1+runs.length}),setAngle:a=>{player.angle=a;render()}};
(async()=>{try{makeTerrain();[idle,...runs]=await Promise.all([load('assets/hunter_layers.png'),...Array.from({length:20},(_,i)=>load('assets/run_v2_layers_'+String(i).padStart(2,'0')+'.png'))]);if(idle.width!==245||idle.height!==203||runs.some(a=>a.width!==343||a.height!==488))throw Error('切片尺寸错误');ready=true;requestAnimationFrame(tick)}catch(e){document.querySelector('#error').hidden=false;document.querySelector('#error').textContent=e.message;status.textContent='加载失败'}})();
