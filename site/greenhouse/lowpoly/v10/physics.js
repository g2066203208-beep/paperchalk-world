/* Metric collision world. Side-view movement plane with explicit depth. */
(function(g){
'use strict';
const EPS=0.001, DT=1/60;
const overlap=(a,b)=>a.x<b.x+b.w-EPS&&a.x+a.w>b.x+EPS&&a.y<b.y+b.h-EPS&&a.y+a.h>b.y+EPS&&a.z<b.z+b.d-EPS&&a.z+a.d>b.z+EPS;
class World {
 constructor(){this.cells=new Map();this.static=[];this.dynamic=[];}
 add(b){this.static.push(b);for(let i=Math.floor(b.x/2);i<=Math.floor((b.x+b.w)/2);i++){if(!this.cells.has(i))this.cells.set(i,[]);this.cells.get(i).push(b);}return b;}
 query(a){let out=[];for(let b of this.dynamic)if(!b.disabled&&overlap(a,b))out.push(b);let first=Math.floor(a.x/2),end=Math.floor((a.x+a.w)/2);for(let i=first;i<=end;i++){let cell=this.cells.get(i);if(!cell)continue;for(let b of cell)if((i===first||Math.floor(b.x/2)===i)&&!b.disabled&&overlap(a,b))out.push(b);}return out;}
 body(p,x=p.x,y=p.y,z=p.z,h=p.h,w=p.w){return {x:x-w/2,y,z:z-p.d/2,w,h,d:p.d};}
 free(p,x=p.x,y=p.y,z=p.z,h=p.h,w=p.w){return this.query(this.body(p,x,y,z,h,w)).length===0;}
 ground(p,x=p.x,y=p.y,z=p.z,down=.10){let a=this.body(p,x,y-down,z,down+EPS*2),best=-Infinity;for(let b of this.query(a)){let top=b.y+b.h;if(top<=y+EPS&&top>=y-down-EPS)best=Math.max(best,top);}return best;}
 axis(p,k,delta){if(!delta)return 0;const start=p[k];let next=start+delta;let a=this.body(p,k==='x'?next:p.x,k==='y'?next:p.y,k==='z'?next:p.z);let hits=this.query(a);if(!hits.length){p[k]=next;return delta;}if(k==='x'||k==='z'){let step=Math.max(...hits.map(b=>b.y+b.h))-p.y;if(p.grounded&&step>EPS&&step<=.19&&this.free(p,p.x,p.y+step+EPS,p.z)&&this.free(p,k==='x'?next:p.x,p.y+step+EPS,k==='z'?next:p.z)){p.y+=step+EPS;p[k]=next;return delta;}}
 let lo=0,hi=1;for(let i=0;i<12;i++){let t=(lo+hi)/2,v=start+delta*t;if(this.free(p,k==='x'?v:p.x,k==='y'?v:p.y,k==='z'?v:p.z))lo=t;else hi=t;}p[k]=start+delta*lo;return p[k]-start;}
 move(p,dx,dy,dz=0){let n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))/.035)),start=p.x,sy=p.y;for(let i=0;i<n;i++){this.axis(p,'x',dx/n);this.axis(p,'z',dz/n);let actual=this.axis(p,'y',dy/n);if(Math.abs(actual-dy/n)>.0001)p.vy=0;let gy=this.ground(p,p.x,p.y,p.z,p.vy<=0?.075:.002);p.grounded=Number.isFinite(gy);if(p.grounded&&p.vy<=0){p.y=gy+EPS;p.vy=0;}}return {dx:p.x-start,dy:p.y-sy};}
}
const approach=(a,b,d)=>a+Math.max(-d,Math.min(d,b-a));
const sizes={stand:{h:1.68,w:.38},crouch:{h:1.15,w:.43},crawl:{h:.48,w:1.08}};
function stance(world,p,s){let a=sizes[s];if(world.free(p,p.x,p.y,p.z,a.h,a.w)){p.h=a.h;p.w=a.w;p.stance=s;return true;}return false;}
function advance(world,p,input,dt=DT){let desired=input.crawl?'crawl':input.crouch?'crouch':'stand';stance(world,p,desired);let dx=Number(input.right)-Number(input.left),dz=Number(input.back)-Number(input.front);let speed=p.stance==='crawl'?.65:p.stance==='crouch'?1.05:input.run?4.5:1.65;let norm=Math.max(1,Math.hypot(dx,dz));speed/=1+(p.load||0)*.035;p.vx=approach(p.vx,dx*speed/norm,dt*(dx?11:16));p.vz=approach(p.vz,dz*speed/norm,dt*10);if(dx)p.face=dx;if(input.jump&&p.grounded&&p.stance==='stand'){p.vy=4.4;p.grounded=false;}p.vy=Math.max(-13,p.vy-9.81*dt);let moved=world.move(p,p.vx*dt,p.vy*dt,p.vz*dt);if(Math.abs(moved.dx-p.vx*dt)>.001)p.vx=0;p.distance+=Math.abs(moved.dx);p.speed=Math.abs(moved.dx)/dt;return moved;}
g.NightPhysics={World,advance,stance,sizes,DT,overlap};
})(globalThis);
