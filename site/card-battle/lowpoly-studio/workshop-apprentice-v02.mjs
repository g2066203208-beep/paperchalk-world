import {createTrial,checkBody} from './shoulder-retopo-trial01.mjs';
import {designCharacter} from './pixel-apprentice-v01.mjs';
import {makeTextures} from './pixel-apprentice-textures.mjs';
export function designWorkshop(db,designCharacter,createTrial,checkBody){
 const {base,recipe,rings}=designCharacter(db,createTrial,1);
 base.id=recipe.base=recipe.id="workshop-tailor-v02";recipe.label="工坊学徒 · 设定图建模 V2";recipe.status="静态试制";recipe.modules=[];
 const V=base.positions,F=base.polygons,mat=recipe.bodyMaterials,uv=recipe.bodyUV,tex=recipe.bodyTextures;
 const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),mean=p=>mul(p.reduce(add,[0,0,0]),1/p.length);
 function vertex(p){V.push(p);base.uv.push([.5,.5]);base.zones.push(0);return V.length-1}
 function face(q,m){F.push(q);mat.push(m);base.origFace.push(901);return F.length-1}
 function setMat(i,m){mat[i]=m;delete tex[i];delete uv[i]}
 function appendRing(prev,pts,m,cap,idx){const next=pts.map(vertex);for(let k=0;k<4;k++){let j=(k+1)%4;face([prev[k],prev[j],next[j],next[k]],m)}F[idx]=next;setMat(idx,cap);return next}
 function extrusion(idx,stages){let prev=F[idx].slice(),orig=prev.map(i=>V[i]),c=mean(orig);for(let [target,s,m,cap] of stages){prev=appendRing(prev,orig.map(p=>add(target,mul(sub(p,c),s))),m,cap,idx)}}
 function trial(label,fn){const before={positions:V.map(p=>p.slice()),polygons:F.map(p=>p.slice()),uvs:base.uv.map(p=>p.slice()),zones:base.zones.slice(),orig:base.origFace.slice(),materials:mat.slice(),uv:JSON.parse(JSON.stringify(uv)),tex:{...tex}};fn();let q=checkBody(base,recipe);if(q.strictCrossings||q.badEdges||q.windingErrors||q.badLinks||q.degenerateTriangles||q.duplicateFaces){V.splice(0,V.length,...before.positions);F.splice(0,F.length,...before.polygons);base.uv=before.uvs;base.zones=before.zones;base.origFace=before.orig;mat.splice(0,mat.length,...before.materials);for(let k of Object.keys(uv))delete uv[k];Object.assign(uv,before.uv);for(let k of Object.keys(tex))delete tex[k];Object.assign(tex,before.tex);return {label,accepted:false,qa:q}}return {label,accepted:true,qa:q}}
 const operations=[];
 // Taller boot volume, looser sleeves and jacket. Constrained change of the original vertex positions, no imported garment offsets.
 operations.push(trial("body-proportion-and-boots",()=>{for(let i=0;i<V.length;i++){let [x,y,z]=V[i];if(y<.72){let k=Math.max(0,Math.min(1,(.72-y)/.23));let center=Math.sign(x)*.082;V[i]=[center+(x-center)*(1+.36*k)+Math.sign(x)*.019*k,y,z*(1+.32*k)]}else if(y<1.83&&y>1.12&&Math.abs(x)>.26){let center=Math.sign(x)*(.26+(1.83-y)*.18);let k=Math.min(1,Math.max(0,(Math.abs(x)-.26)/.08));V[i]=[center+(x-center)*(1+.12*k),y,z*(1+.28*k)]}}}));
 // Chamfered asymmetric hair tufts, selected faces; patch remains watertight.
 for(const [i,off,s] of [[12,[.11,-.09,.005],.10],[44,[-.11,-.09,.005],.10],[71,[.11,-.13,-.035],.10],[76,[-.105,-.14,-.025],.10],[73,[.025,-.105,-.04],.16],[75,[-.05,-.105,-.055],.15],[20,[.08,-.015,-.09],.18],[52,[-.08,-.025,-.09],.16],[17,[.025,-.09,.075],.12],[49,[-.045,-.055,.075],.12]]){
  const c=mean(F[i].map(j=>V[j]));
  operations.push(trial("hair-lock-"+i,()=>extrusion(i,[[add(c,mul(off,.38)),.88,"hair","hair"],[add(c,off),s,"hairShade","hair"]])));
 }
 // Animal-like ears are part of the head mesh, rather than a floating intersecting accessory.
 for(const [i,sign] of [[24,1],[56,-1]]){let c=mean(F[i].map(j=>V[j]));operations.push(trial("ear-"+i,()=>extrusion(i,[[add(c,[sign*.025,.075,-.01]),.78,"hair","earInner"],[[sign*.31,3.10,.055],.11,"hair","earTip"]])));}
 // Goggles: each lens is extruded from a disjoint forehead patch, with a rim, chamfer and colored cap.
 for(const i of [22,54]){const c=mean(F[i].map(j=>V[j]));operations.push(trial("goggle-"+i,()=>extrusion(i,[[add(c,[0,.008,.018]),.72,"hair","brassDark"],[add(c,[0,.026,.065]),.84,"brassDark","brass"],[add(c,[0,.040,.084]),.62,"brass","lens"]])));}
 // Open-front, thick, flared coat skirt. Disjoint closed component, checked against body.
 operations.push(trial("tailored-open-coat-skirt",()=>{
  const n=12,theta0=.57,theta1=Math.PI*2-.57;
  const layers=[[1.46,.207,.205],[1.25,.293,.249],[.92,.345,.269]],outer=[],inner=[];
  for(const [y,rx,rz] of layers){let a=[],b=[];for(let k=0;k<=n;k++){let t=theta0+(theta1-theta0)*k/n;let dy=.035*Math.cos(t),x=Math.sin(t),z=Math.cos(t);a.push(vertex([rx*x,y+dy,rz*z-.012]));b.push(vertex([(rx-.018)*x,y+dy,(rz-.018)*z-.012]));}outer.push(a);inner.push(b)}
  for(let l=0;l<2;l++)for(let k=0;k<n;k++){let j=k+1;face([outer[l][k],outer[l+1][k],outer[l+1][j],outer[l][j]],l===1&&k%4===0?"coatShade":"coat");face([inner[l][j],inner[l+1][j],inner[l+1][k],inner[l][k]],"lining")}
  for(let k=0;k<n;k++){let j=k+1;face([outer[0][j],inner[0][j],inner[0][k],outer[0][k]],"belt");face([outer[2][k],inner[2][k],inner[2][j],outer[2][j]],"coatHem")}
  for(let l=0;l<2;l++){face([outer[l][0],inner[l][0],inner[l+1][0],outer[l+1][0]],"coatHem");face([outer[l+1][n],inner[l+1][n],inner[l][n],outer[l][n]],"coatHem")}
 }));
 // Clothing materials on original body faces: red scarf collar, dark waistcoat, cream sleeves, leather boots and cuffs.
 recipe.palette={skin:[241,198,163],hair:[91,57,44],hairEdge:[62,39,32],hairShade:[73,45,35],earInner:[144,86,64],earTip:[69,43,36],coat:[225,215,194],coatShade:[193,184,171],coatHem:[128,105,84],lining:[102,81,70],cuff:[65,53,49],glove:[101,72,47],pants:[59,53,53],boot:[93,63,42],sole:[47,38,34],scarf:[143,49,43],shirt:[188,140,63],belt:[80,54,41],brassDark:[125,84,45],brass:[203,152,74],lens:[49,82,92]};
 for(let i=0;i<636;i++){
  let q=F[i],p=q.map(j=>V[j]),c=mean(p),m=mat[i];if(m==="coat"||m==="scarf"){
   if(c[1]>1.80&&Math.abs(c[0])<.15&&c[2]>.055){setMat(i,"scarf");continue}
   if(c[1]>1.41&&c[1]<1.76&&Math.abs(c[0])<.112&&c[2]>.1){setMat(i,"shirt");continue}
   if(c[1]>1.33&&c[1]<1.45&&Math.abs(c[0])<.2){setMat(i,"belt");continue}
   setMat(i,"coat");
   if(c[2]>.065&&Math.abs(c[0])<.23){uv[i]=p.map(([x,y,z])=>[Math.max(0,Math.min(1,.5+x/.58)),Math.max(0,Math.min(1,(1.87-y)/.60))]);tex[i]="workshop-coat"}
  }
  if(m==="pants"&&c[1]<.75&&c[1]>.43)setMat(i,"boot");
  if(m==="boot"&&c[1]>.47&&c[1]<.52)setMat(i,"belt");
 }
 // Export group statistics and scope, do not inherit the prior rig claims.
 return {base,recipe,rings,operations,qa:checkBody(base,recipe)};
}
export function workshopTextures(makeTextures,expr="neutral"){
 const ts=makeTextures(expr),f=ts["apprentice-face"],h=ts["apprentice-hair"],c=ts["apprentice-coat"];
 for(let i=0;i<f.data.length;i+=4){let [r,g,b]=f.data.subarray(i,i+3);if(g>r*1.25&&g>b*.8){f.data[i]=Math.min(235,Math.round(g*1.35));f.data[i+1]=Math.round(g*.48);f.data[i+2]=Math.round(b*.58)}}
 for(let i=0;i<h.data.length;i+=4){h.data[i]=Math.min(255,h.data[i]+25);h.data[i+1]+=8;h.data[i+2]+=3}
 for(let i=0;i<c.data.length;i+=4){let [r,g,b]=c.data.subarray(i,i+3);if(g>r&&b>r){c.data[i]=Math.min(255,Math.round(157+r*.95));c.data[i+1]=Math.min(255,Math.round(131+g*.95));c.data[i+2]=Math.min(255,Math.round(107+b*.9))}}
 ts["workshop-coat"]=c;return ts;
}
export const buildWorkshop=db=>finishWorkshop(designWorkshop(db,designCharacter,createTrial,checkBody),checkBody);
export const textures=expr=>workshopTextures(makeTextures,expr);

export function finishWorkshop(d,checkBody){
 const {base,recipe}=d,V=base.positions,F=base.polygons,M=recipe.bodyMaterials;let log=[];
 const copy=x=>JSON.parse(JSON.stringify(x));
 function attempt(name,fn){let b=copy(base),r=copy(recipe);fn();let q=checkBody(base,recipe);let ok=!q.strictCrossings&&!q.badEdges&&!q.windingErrors&&!q.badLinks&&!q.degenerateTriangles&&!q.duplicateFaces;log.push({name,ok,crossings:q.strictCrossings});if(!ok){for(let k of Object.keys(base))base[k]=b[k];for(let k of Object.keys(recipe))recipe[k]=r[k];}return ok}
 function posEdit(fn){base.positions=base.positions.map((p,i)=>fn(p,i))}
 // The original rest pose is preserved except the arms, with a monotone, gradually increasing lateral offset.
 for(let amp of [.12,.08,.04]){if(attempt("arm-clearance-"+amp,()=>posEdit(([x,y,z],i)=>{if(i>=620)return [x,y,z];let zone=base.zones[i];if(zone!==1&&zone!==2)return [x,y,z];let k=Math.max(0,Math.min(1,(1.83-y)/.52));return [x+Math.sign(x)*amp*k*k,y,z]})))break}
 for(let amp of [.24,.14,.08])if(attempt("boot-volume-"+amp,()=>posEdit(([x,y,z],i)=>{if(y>.76)return [x,y,z];let k=Math.max(0,Math.min(1,(.76-y)/.27));return [x*(1+amp*k),y,z*(1+amp*k)]})))break;
 // Build a watertight open-front garment at the radial surface of the torso/legs.
 function coat(rows,start,n=16){
  const vv=base.positions,ff=base.polygons,mm=recipe.bodyMaterials;
  function vert(p){vv.push(p);base.uv.push([.5,.5]);base.zones.push(0);return vv.length-1}
  function face(q,m){ff.push(q);mm.push(m);base.origFace.push(902)}
  let out=[],ins=[];
  for(const [y,rx,rz] of rows){let o=[],i=[];for(let k=0;k<=n;k++){let a=start+(2*Math.PI-2*start)*k/n,x=Math.sin(a),z=Math.cos(a),dy=.014*z;o.push(vert([rx*x,y+dy,rz*z-.012]));i.push(vert([(rx-.012)*x,y+dy,(rz-.012)*z-.012]))}out.push(o);ins.push(i)}
  for(let j=0;j<rows.length-1;j++)for(let k=0;k<n;k++){let a=k+1;face([out[j][k],out[j+1][k],out[j+1][a],out[j][a]],k%4===0?"coatShade":"coat");face([ins[j][a],ins[j+1][a],ins[j+1][k],ins[j][k]],"lining")}
  const last=rows.length-1;for(let k=0;k<n;k++){let a=k+1;face([out[0][a],ins[0][a],ins[0][k],out[0][k]],"belt");face([out[last][k],ins[last][k],ins[last][a],out[last][a]],"coatHem")}
  for(let j=0;j<last;j++){face([out[j][0],ins[j][0],ins[j+1][0],out[j+1][0]],"coatHem");face([out[j+1][n],ins[j+1][n],ins[j][n],out[j][n]],"coatHem")}
 }
 const attempts=[
  [[1.43,.25,.26],[1.32,.32,.28],[1.22,.35,.30],[1.12,.36,.30],[.89,.38,.30]],
  [[1.45,.29,.28],[1.31,.35,.32],[1.17,.37,.33],[.90,.40,.34]],
  [[1.37,.32,.28],[1.23,.35,.32],[1.05,.36,.32],[.88,.38,.34]]
 ];
 let success=false;for(let rows of attempts)for(let ang of [.72,1.04,1.35]){if(success)break;if(attempt("coat-"+rows[0][0]+"-"+ang,()=>coat(rows,ang))){success=true;break}}
 // Recolor explicit seams and coat opening, remove misplaced cream crotch patches.
 for(let i=0;i<base.polygons.length;i++){const q=base.polygons[i],c=[0,1,2].map(k=>q.reduce((s,j)=>s+base.positions[j][k],0)/q.length),m=recipe.bodyMaterials[i];if(i<636){if(c[1]<1.29&&c[1]>1.00&&Math.abs(c[0])<.28&&(m==="coat"||m==="shirt"||m==="belt")){recipe.bodyMaterials[i]="pants";delete recipe.bodyTextures[i];delete recipe.bodyUV[i]}if(c[1]>1.80&&c[1]<1.92&&Math.abs(c[0])<.21&&m==="coat"){recipe.bodyMaterials[i]="scarf";delete recipe.bodyTextures[i];delete recipe.bodyUV[i]}}}
 // Distinguish a few explicit ear inner surfaces and fringe edges.
 d.finishing=log;d.coatAccepted=success;d.qa=checkBody(base,recipe);return d;
}
