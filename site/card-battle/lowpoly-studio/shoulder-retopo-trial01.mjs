export function createTrial(db){
 const original=db.base,role=db.roles.cleaner,base=JSON.parse(JSON.stringify(original)),recipe=JSON.parse(JSON.stringify(role));
 const V=original.positions,F=original.polygons,mir=V.map((a,i)=>{let best=-1,d=1e-5;for(let j=0;j<V.length;j++){let b=V[j],x=Math.hypot(a[0]+b[0],a[1]-b[1],a[2]-b[2]);if(x<d){d=x;best=j}}return best});
 const faceKey=q=>[...q].sort((a,b)=>a-b).join(":"),lookup=new Map(F.map((q,i)=>[faceKey(q),i]));
 const a=[164,165,166,167,168,169],b=[508,509,512,514,516,518];
 const rings=[],splitFaces=[],added=[];const mix=(a,b)=>a.map((v,j)=>(v+b[j])/2);
 for(const [upper,lower] of [[a,b],[a.map(i=>mir[i]),b.map(i=>mir[i])]]){
  if([...upper,...lower].some(i=>i<0))throw Error("mirror mismatch");
  const ring=upper.map((u,k)=>{
   const l=lower[k],i=base.positions.length;
   base.positions.push(mix(V[u],V[l]));base.uv.push(mix(original.uv[u],original.uv[l]));base.zones.push(original.zones[u]);recipe.offsets[i]=mix(role.offsets?.[u]||[0,0,0],role.offsets?.[l]||[0,0,0]);return i;
  });rings.push(ring);
  for(let k=0;k<6;k++){
   let j=(k+1)%6,ids=[upper[k],upper[j],lower[j],lower[k]],i=lookup.get(faceKey(ids));if(i===undefined||role.bodyMaterials[i]!=="jacket")throw Error("expected shoulder face "+ids);
   let q=F[i],findNew=(x,y)=>{for(let n=0;n<6;n++)if((x===upper[n]&&y===lower[n])||(y===upper[n]&&x===lower[n]))return ring[n];return null};
   let rot=q.findIndex((v,n)=>findNew(v,q[(n+1)%4])===null&&upper.includes(v)&&upper.includes(q[(n+1)%4]));if(rot<0)throw Error("winding");
   q=Array.from({length:4},(_,j)=>q[(rot+j)%4]);let x=findNew(q[0],q[3]),y=findNew(q[1],q[2]);if(x===null||y===null)throw Error("bad split");
   base.polygons[i]=[q[0],q[1],y,x];base.polygons.push([x,y,q[2],q[3]]);base.origFace.push(original.origFace[i]);recipe.bodyMaterials.push(role.bodyMaterials[i]);splitFaces.push(i);added.push(base.polygons.length-1);
  }
 }
 base.id="V48-shoulder-support-trial-01";recipe.base=base.id;recipe.id="cleaner-shoulder-trial-01";recipe.label="清道夫 · 肩根布线试验 01";recipe.status="独立实验，静态拓扑检测；未绑定新权重";
 return {base,recipe,rings,splitFaces,added};
}
export function checkBody(base,role){
 const v=base.positions.map((p,i)=>p.map((x,j)=>x+(role.offsets?.[i]?.[j]||0))),f=base.polygons,edges=new Map(),links=v.map(()=>new Map()),dupes=new Set(),triangles=[];let deg=0,dup=0;
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=a=>Math.hypot(...a);
 for(const q of f){const k=[...q].sort((a,b)=>a-b).join(":");if(dupes.has(k))dup++;dupes.add(k);for(let j=0;j<q.length;j++){let a=q[j],b=q[(j+1)%q.length],prev=q[(j+q.length-1)%q.length],ek=[Math.min(a,b),Math.max(a,b)].join(":");let e=edges.get(ek)||[0,0];e[0]++;e[1]+=a<b?1:-1;edges.set(ek,e);let g=links[a];for(const [x,y] of [[b,prev],[prev,b]]){if(!g.has(x))g.set(x,new Set());g.get(x).add(y)}}
 for(let j=1;j<q.length-1;j++){const ids=[q[0],q[j],q[j+1]],p=ids.map(i=>v[i]);if(len(cross(sub(p[1],p[0]),sub(p[2],p[0])))<1e-10)deg++;triangles.push({ids,p,lo:[0,1,2].map(k=>Math.min(...p.map(x=>x[k]))),hi:[0,1,2].map(k=>Math.max(...p.map(x=>x[k])))})}}
 let badLinks=0;for(const g of links){const seen=new Set(),todo=[g.keys().next().value];while(todo.length){const k=todo.pop();if(seen.has(k))continue;seen.add(k);for(const x of g.get(k)||[])todo.push(x)}if(seen.size!==g.size||[...g.values()].some(s=>s.size!==2))badLinks++}
 const hit=(a,b,t)=>{const d=sub(b,a),e1=sub(t[1],t[0]),e2=sub(t[2],t[0]),h=cross(d,e2),det=dot(e1,h);if(Math.abs(det)<1e-12)return false;const s=sub(a,t[0]),u=dot(s,h)/det,q=cross(s,e1),w=dot(d,q)/det,k=dot(e2,q)/det,ep=1e-7;return u>ep&&w>ep&&u+w<1-ep&&k>ep&&k<1-ep};
 let crossings=0;const crossingExamples=[];for(let i=0;i<triangles.length;i++){const a=triangles[i];for(let j=i+1;j<triangles.length;j++){const b=triangles[j];if(a.ids.some(x=>b.ids.includes(x))||a.lo.some((x,k)=>x>b.hi[k]+1e-9||a.hi[k]<b.lo[k]-1e-9))continue;let found=false;for(let k=0;k<3&&!found;k++)found=hit(a.p[k],a.p[(k+1)%3],b.p)||hit(b.p[k],b.p[(k+1)%3],a.p);if(found){crossings++;if(crossingExamples.length<10)crossingExamples.push([i,j])}}}
 return {vertices:v.length,quads:f.filter(q=>q.length===4).length,triangles:triangles.length,edges:edges.size,euler:v.length-edges.size+f.length,badEdges:[...edges.values()].filter(e=>e[0]!==2).length,windingErrors:[...edges.values()].filter(e=>e[1]!==0).length,badLinks,degenerateTriangles:deg,duplicateFaces:dup,strictCrossings:crossings,crossingExamples,intersectionScope:"nonadjacent body triangles, strict noncoplanar segment-interior; no clothing, coplanar, contact or animation certification"};
}
