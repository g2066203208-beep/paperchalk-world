import {createTrial} from './shoulder-retopo-trial01.mjs';
export function designCharacter(db,createTrial,variation=1){
 const t=createTrial(db),base=t.base,recipe=t.recipe;recipe.offsets={};recipe.modules=[];recipe.ears=false;recipe.base=base.id="pixel-apprentice-v01";recipe.id="pixel-apprentice-v01";recipe.label="工坊学徒 · Q版像素低模";recipe.status="独立原创试制";recipe.faceTexture="apprentice-face";recipe.bodyUV={};recipe.bodyTextures={};
 // Style proportions: shortened body, slightly wider head, with feet returned to original floor.
 const ground=Math.min(...base.positions.map(p=>p[1])),neck=2.10;
 base.positions=base.positions.map(([x,y,z])=>{let h=Math.max(0,Math.min(1,(y-neck)/.14));return [x*(1+.12*h),y<neck?ground+(y-ground)*.88:ground+(neck-ground)*.88+(y-neck)*1.13,z*(1+.10*h)]});
 const source=db.base.positions,head=new Set([ ...Array.from({length:16},(_,i)=>i+16),...Array.from({length:16},(_,i)=>i+48),13,14,15,45,46,47,12,44,71,72,73,74,75,76,83,84,85,86,87,88]);
 const edge=(a,b)=>[Math.min(a,b),Math.max(a,b)].join(":");
 const edgeCounts=new Map(),hairVerts=new Set();
 for(const i of head){const q=base.polygons[i];for(let k=0;k<4;k++){let a=q[k],b=q[(k+1)%4],e=edge(a,b);hairVerts.add(a);let z=edgeCounts.get(e)||{a,b,count:0};z.count++;edgeCounts.set(e,z)}}
 const border=[...edgeCounts.values()].filter(e=>e.count===1),borderVerts=new Set(border.flatMap(e=>[e.a,e.b])),mapping=new Map(),centerY=ground+(neck-ground)*.88+.38;
 for(const id of hairVerts){let [x,y,z]=base.positions[id],old=source[id],n=[x,y-centerY,z],l=Math.hypot(...n)||1;let thickness=(.04+.025*Math.max(0,Math.min(1,(old[1]-2.34)/.50)))*variation;let next=[x+n[0]/l*thickness,y+n[1]/l*thickness,z+n[2]/l*thickness];
  // Angular fringe: two unequal locks at the front edge, controlled by existing silhouette landmarks.
  if(borderVerts.has(id)&&old[2]>.20&&old[1]>2.60&&old[1]<2.70){next[1]-=(id===40?.085:id===41?.115:id===51?.045:.055)*variation;next[2]+=.018*variation}
  if(borderVerts.has(id)&&old[2]<-.08&&old[1]<2.4)next[1]-=.018*variation;
  if(borderVerts.has(id)){mapping.set(id,base.positions.length);base.positions.push(next);base.uv.push(base.uv[id].slice());base.zones.push(0)}else{mapping.set(id,id);base.positions[id]=next}
 }
 recipe.bodyMaterials=recipe.bodyMaterials.map((m,i)=>base.origFace[i]<92? "skin":({jacket:"coat",cuff:"cuff",glove:"glove",tights:"pants",shorts:"pants",boot:"boot",sole:"sole",skin:"skin",hairDark:"skin"}[m]||"coat"));
 for(const i of head){base.polygons[i]=base.polygons[i].map(j=>mapping.get(j));recipe.bodyMaterials[i]="hair"}
 for(const {a,b} of border){base.polygons.push([a,b,mapping.get(b),mapping.get(a)]);base.origFace.push(900);recipe.bodyMaterials.push("hairEdge")}
 recipe.palette={skin:[241,200,166],hair:[60,45,40],hairEdge:[46,34,31],coat:[62,91,100],cuff:[39,58,64],glove:[94,68,47],pants:[62,56,52],boot:[91,65,42],sole:[42,37,33],scarf:[151,66,50],shirt:[219,195,149]};
 // Face-specific UV assignments are explicit; they do not overlap other logical texture channels.
 for(let i=0;i<base.polygons.length;i++){
  let q=base.polygons[i],ps=q.map(j=>base.positions[j]),m=recipe.bodyMaterials[i],orig=base.origFace[i],avg=k=>ps.reduce((s,p)=>s+p[k],0)/4;
  if(m==="coat"&&avg(1)>ground+(1.90-ground)*.88&&Math.abs(avg(0))<.15)recipe.bodyMaterials[i]="scarf";
  if(m==="coat"&&avg(2)>.12&&Math.abs(avg(0))<.17){recipe.bodyUV[i]=ps.map(([x,y,z])=>[Math.max(0,Math.min(1,.5+x/.55)),Math.max(0,Math.min(1,(ground+(2.07-ground)*.88-y)/.65))]);recipe.bodyTextures[i]="apprentice-coat"}
  if(m==="hair"){recipe.bodyUV[i]=q.map(j=>[base.uv[j][0],1-base.uv[j][1]]);recipe.bodyTextures[i]="apprentice-hair"}
 }
 return {base,recipe,rings:t.rings,borderCount:border.length};
}
export const VARIATION=1;
export const buildApprentice=db=>designCharacter(db,createTrial,VARIATION);
