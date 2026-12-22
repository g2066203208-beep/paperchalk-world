/* Real-time deterministic pixel atmosphere, shared world coordinates, no external art. */
(function(root){
'use strict';
const TAU=2*Math.PI, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t;
const hash=(x,y,z=0)=>{let n=Math.imul(x+193,374761393)^Math.imul(y+971,668265263)^Math.imul(z+37,2246822519);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
const presets={clear:{cloud:.18,rain:0,fog:0,wind:.45},overcast:{cloud:.82,rain:0,fog:.12,wind:.8},rain:{cloud:.92,rain:.64,fog:.17,wind:1.25},storm:{cloud:1,rain:1,fog:.27,wind:1.9},fog:{cloud:.5,rain:0,fog:.65,wind:.18}};
const names={auto:'自然变化',clear:'晴天',overcast:'阴天',rain:'雨天',storm:'雷雨',fog:'浓雾'};
function create(width,height,options={}){let elapsed=0,hour=9.5,mode='auto',actual='clear',state={...presets.clear},cloudX=0,cloudY=0,flash=0,manualTime=false,lastFlash=-1;
 const sprites=[],shadows=[];for(let n=0;n<5;n++){
  const w=76+n*10,d=43+n*4,h=18+n*2,c=document.createElement('canvas');c.width=w+4;c.height=Math.ceil(d*.43+h*.9)+6;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  // Puffy cloud shape made of contiguous volume slices, projected with the same transform as the ground props.
  const tile=document.createElement('canvas');tile.width=w;tile.height=d;const t=tile.getContext('2d');
  const lobes=Array.from({length:6},(_,i)=>[(hash(i,n,2)-.5)*w*.63,(hash(i,n,3)-.5)*d*.54,7+hash(i,n,4)*5,13+hash(i,n,5)*10,12+hash(i,n,6)*6,6+hash(i,n,7)*5]);
  for(let z=0;z<h;z++){let im=t.createImageData(w,d);for(let y=0;y<d;y++)for(let x=0;x<w;x++){let xx=x-w/2,yy=y-d/2;let q=Math.min(...lobes.map(([a,b,k,rx,ry,rz])=>((xx-a)/rx)**2+((yy-b)/ry)**2+((z-k)/rz)**2));if(q>.98+hash(x>>2,y>>2,z>>1)*.1)continue;let p=(y*w+x)*4,k=clamp(z/h);im.data[p]=Math.round(lerp(125,230,k));im.data[p+1]=Math.round(lerp(144,232,k));im.data[p+2]=Math.round(lerp(151,217,k));im.data[p+3]=225;}t.putImageData(im,0,0);g.setTransform(1,0,0,.43,2,c.height-d*.43-3-z*.9);g.drawImage(tile,0,0);}g.setTransform(1,0,0,1,0,0);sprites.push(c);
  const sh=document.createElement('canvas');sh.width=w+24;sh.height=Math.ceil(d*.43)+14;let sg=sh.getContext('2d'),im=sg.createImageData(sh.width,sh.height);for(let y=0;y<sh.height;y++)for(let x=0;x<sh.width;x++){let xx=x-sh.width/2,yy=(y-sh.height/2)/.43;let q=Math.min(...lobes.map(([a,b,,rx,ry])=>((xx-a)/(rx+6))**2+((yy-b)/(ry+5))**2));let alpha=clamp((1.18-q)*1.8);let p=(y*sh.width+x)*4;im.data[p]=24;im.data[p+1]=39;im.data[p+2]=34;im.data[p+3]=Math.round(80*alpha);}sg.putImageData(im,0,0);shadows.push(sh);
 }
 const clouds=Array.from({length:Math.max(24,Math.round(24*width*height/(1000*680)))},(_,i)=>({x:hash(i,19)*width,y:hash(i,29)*height,k:i%5,threshold:hash(i,47),speed:.7+hash(i,28)*.5}));
 function setWeather(v,immediate=false){if(!(v in names))throw Error('unknown weather');mode=v;if(v!=='auto'){actual=v;if(immediate)state={...presets[v]};}}
 function setHour(v){hour=((Number(v)%24)+24)%24;manualTime=true;}
 function resume(){manualTime=false;}
 function tick(dt){dt=clamp(dt,0,.1);elapsed+=dt;if(!manualTime)hour=(hour+dt*.05)%24;actual=mode==='auto'?(options.schedule?options.schedule(elapsed):['clear','overcast','rain','overcast','fog'][Math.floor(elapsed/85)%5]):mode;const goal=presets[actual],k=1-Math.exp(-dt*.7);for(let p in state)state[p]=lerp(state[p],goal[p],k);cloudX+=dt*(4+state.wind*7);cloudY+=dt*state.wind*.9;flash=Math.max(0,flash-dt*3.7);if(actual==='storm'&&state.rain>.8&&elapsed%17>16.87&&lastFlash!==Math.floor(elapsed/17)){lastFlash=Math.floor(elapsed/17);flash=.25+hash(lastFlash,8)*.25;}}
 function sunlight(){return clamp(Math.sin((hour-6)*Math.PI/12)*1.3+.13,.04,1);}
 const wrap=(v,n)=>((v%n)+n)%n;
 function cloudPositions(cam,w,h,fn){for(const c of clouds){if(c.threshold>state.cloud+.15)continue;let x=wrap(c.x+cloudX*c.speed,width+240)-120-cam.x,y=wrap(c.y+cloudY,height+180)-90-cam.y;if(x<-150||x>w+150||y<-150||y>h+160)continue;fn(c,x,y);}}
 function groundShadows(ctx,cam,w,h){if(state.cloud<.08)return;ctx.save();ctx.globalAlpha=state.cloud*sunlight()*.62;cloudPositions(cam,w,h,(c,x,y)=>{let s=shadows[c.k];ctx.drawImage(s,Math.round(x-s.width/2+14),Math.round(y-s.height/2+22));});ctx.restore();}
 const shade=document.createElement('canvas');shade.width=480;shade.height=270;const sh=shade.getContext('2d');
 // Discrete radial attenuation mask, cached at native pixel scale. Light cuts into the actual scene's night darkness.
 const glow=document.createElement('canvas');glow.width=81;glow.height=49;const gg=glow.getContext('2d');const gd=gg.createImageData(81,49);for(let y=0;y<49;y++)for(let x=0;x<81;x++){const r=Math.hypot((x-40)/40,(y-24)/24),v=Math.max(0,1-r);const p=(y*81+x)*4;gd.data[p]=255;gd.data[p+1]=180;gd.data[p+2]=86;gd.data[p+3]=Math.round(Math.floor(v*v*12)/12*255);}gg.putImageData(gd,0,0);
 function grade(ctx,w,h,cam,lights=[]){const sun=sunlight(),night=1-sun,twilight=Math.max(0,1-Math.abs(hour-18)/2.5)+Math.max(0,1-Math.abs(hour-6)/2);if(shade.width!==w||shade.height!==h){shade.width=w;shade.height=h;}sh.clearRect(0,0,w,h);sh.globalCompositeOperation='source-over';sh.fillStyle='rgba(8,20,39,'+(night*.76+state.cloud*.10)+')';sh.fillRect(0,0,w,h);if(night>.22){sh.globalCompositeOperation='destination-out';for(const l of lights){let x=Math.round(l.x-cam.x),y=Math.round(l.y-cam.y);if(x<-55||x>w+55||y<-55||y>h+55)continue;sh.globalAlpha=.83+Math.sin(elapsed*7+l.x)*.05;sh.drawImage(glow,x-40,y-24);}sh.globalAlpha=1;sh.globalCompositeOperation='source-over';}
 ctx.save();ctx.drawImage(shade,0,0);if(twilight>.03){ctx.fillStyle='rgba(177,94,45,'+(twilight*.12)+')';ctx.fillRect(0,0,w,h);}if(night>.22){ctx.globalCompositeOperation='screen';for(const l of lights){let x=Math.round(l.x-cam.x),y=Math.round(l.y-cam.y);if(x<-55||x>w+55||y<-55||y>h+55)continue;ctx.globalAlpha=night*.44*(.93+Math.sin(elapsed*9+l.x)*.07);ctx.drawImage(glow,x-40,y-24);ctx.globalAlpha=night*.78;ctx.fillStyle='#e5ae5b';ctx.fillRect(x-1,y-2,3,3);}}ctx.restore();}
 function overhead(ctx,cam,w,h){ctx.save();const sun=sunlight(); // Only sparse high clouds cross the game view; their ground shadows remain independent.
  cloudPositions(cam,w,h,(c,x,y)=>{let s=sprites[c.k];ctx.globalAlpha=(.035+state.cloud*.16)*(.25+sun*.75);ctx.drawImage(s,Math.round(x-s.width/2-18),Math.round(y-s.height/2-108));});ctx.globalAlpha=1;
  if(state.fog>.01){const f=state.fog;for(let i=0;i<8;i++){let y=Math.floor(wrap(i*37+elapsed*(1+state.wind),h+72))-36,x=Math.floor(wrap(i*97+elapsed*1.9,w+160))-80;ctx.fillStyle='rgba(152,171,166,'+(.018*f)+')';for(let j=0;j<5;j++)ctx.fillRect(x-j*18,y+j*3,140+j*36,10);}ctx.fillStyle='rgba(159,178,177,'+(f*.20)+')';ctx.fillRect(0,0,w,h);}
  const n=Math.floor(170*state.rain);ctx.fillStyle='rgba(171,199,216,'+(.18+state.rain*.26)+')';for(let i=0;i<n;i++){let x=Math.floor(wrap(hash(i,1)*w+elapsed*state.wind*32,w)),y=Math.floor(wrap(hash(i,2)*h+elapsed*(170+hash(i,3)*115),h));let len=3+Math.floor(hash(i,5)*4);for(let j=0;j<len;j++)ctx.fillRect(x+Math.floor(j*state.wind*.33),y+j,1,1);}
  if(flash>0){ctx.fillStyle='rgba(210,225,239,'+flash+')';ctx.fillRect(0,0,w,h);}ctx.restore();}
 function snapshot(){return {mode,weather:actual,hour,elapsed,...state,cloudX,cloudY,flash,sun:sunlight(),cloudModels:sprites.length,manualTime};}
 return {tick,setWeather,setHour,resume,snapshot,groundShadows,grade,overhead,names};
}
root.PixelWeather={create,presets,names};
})(typeof window!=='undefined'?window:globalThis);
