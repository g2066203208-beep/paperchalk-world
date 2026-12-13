// Original GOD ONE V1 visual-only sealed fantasy prop, same lattice as the delivered OBJ.
export const palette={steel:[73,87,91],steel_dark:[43,52,57],steel_light:[112,128,126],wood:[119,77,46],wood_light:[158,110,65],wood_dark:[83,50,34],brass_dark:[145,109,56],brass:[190,147,74],teal:[78,146,139]};
export function buildModel(){
 const cells=new Map(),key=(x,y,z)=>[x,y,z].join(',');
 const box=(x0,x1,y0,y1,z0,z1,m)=>{for(let x=x0;x<x1;x++)for(let y=y0;y<y1;y++)for(let z=z0;z<z1;z++)cells.set(key(x,y,z),m)};
 for(const b of [[0,2,-2,2,5,12,'steel_dark'],[2,6,-2,2,5,12,'wood'],[6,8,-2,2,6,12,'wood'],[8,10,-2,2,7,12,'wood'],[10,12,-2,2,8,12,'wood'],[2,5,-2,2,12,13,'wood_light'],[5,8,-2,2,11,12,'wood_light'],[10,22,-2,2,8,13,'steel'],[12,20,-2,2,13,14,'steel_dark'],[11,22,-2,2,8,9,'steel_dark'],[11,15,-2,2,6,8,'wood'],[10,14,-2,2,4,6,'wood'],[10,13,-2,2,3,4,'steel_dark'],[12,16,-1,1,3,4,'steel_dark'],[16,19,-1,1,3,4,'steel_dark'],[19,20,-1,1,4,8,'steel_dark'],[18,20,-1,1,3,4,'steel_dark'],[22,29,-2,2,8,12,'wood'],[22,24,-2,2,8,12,'steel_dark'],[28,30,-2,2,8,12,'steel_dark'],[29,36,-1,1,10,12,'steel'],[34,37,-2,2,9,13,'steel_dark'],[36,37,-1,1,10,12,'brass_dark'],[13,15,-1,1,14,15,'steel_dark'],[32,34,-1,1,12,13,'steel_dark'],[15,18,-3,-2,10,12,'brass_dark'],[15,18,2,3,10,12,'brass_dark']])box(...b);
 const dirs=[[[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],[[-1,0,0],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],[[0,1,0],[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]],[[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],[[0,0,1],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]],[[0,0,-1],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]];
 const vertices=[],vid=new Map(),quads=[],triangles=[],normals=[],materials=[];
 const sorted=[...cells].map(([k,m])=>[k.split(',').map(Number),m]).sort((a,b)=>a[0][0]-b[0][0]||a[0][1]-b[0][1]||a[0][2]-b[0][2]);
 for(const [[x,y,z],mat] of sorted)for(const [n,corners] of dirs){
  if(cells.has(key(x+n[0],y+n[1],z+n[2])))continue;
  let m=mat;
  if(n[1]){
   if(mat==='wood'&&((x+z*3)%11===0||(z===7&&x<10)||(z===9&&x>=24&&x<=27)))m='wood_dark';
   if(mat==='wood'&&((z===11&&x>=2&&x<=7)||(z===10&&x>=24&&x<=27)))m='wood_light';
   if(mat==='steel'&&x>=11&&x<=21&&z===12)m='steel_light';
   if(mat==='steel'&&((x===11&&z===9)||(x===20&&(z===9||z===11))))m='brass';
   if(mat==='brass_dark'&&x>=15&&x<=17&&z===11)m=x===16?'teal':'brass';
   if(x>=34&&x<=35&&z===11)m='steel_light';
  }
  const ids=corners.map(([a,b,c])=>{const k=key(x+a,y+b,z+c);if(!vid.has(k)){vid.set(k,vertices.length);vertices.push([x+a,y+b,z+c])}return vid.get(k)});
  quads.push(ids);triangles.push([ids[0],ids[1],ids[2]],[ids[0],ids[2],ids[3]]);normals.push(n);materials.push(m);
 }
 return {vertices,quads,triangles,normals,materials,cellCount:cells.size};
}
export function audit(m){
 const edges=new Map(),links=Array.from({length:m.vertices.length},()=>new Map()),duplicates=new Set();let duplicateFaces=0,volume=0;
 const adj=(g,a,b)=>{if(!g.has(a))g.set(a,new Set());g.get(a).add(b)};
 for(const f of m.triangles){
  const fk=[...f].sort((a,b)=>a-b).join(',');if(duplicates.has(fk))duplicateFaces++;duplicates.add(fk);
  for(let k=0;k<3;k++){const a=f[k],b=f[(k+1)%3],c=f[(k+2)%3],ek=[Math.min(a,b),Math.max(a,b)].join(',');let e=edges.get(ek)||[0,0];e[0]++;e[1]+=a<b?1:-1;edges.set(ek,e);adj(links[a],b,c);adj(links[a],c,b)}
  const [a,b,c]=f.map(i=>m.vertices[i]);volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;
 }
 let vertexLinkFailures=0;for(const g of links){const seen=new Set(),todo=[g.keys().next().value];while(todo.length){const x=todo.pop();if(seen.has(x))continue;seen.add(x);for(const n of g.get(x)||[])todo.push(n)}if(seen.size!==g.size||[...g.values()].some(s=>s.size!==2))vertexLinkFailures++}
 return {cells:m.cellCount,quads:m.quads.length,triangles:m.triangles.length,vertices:m.vertices.length,boundaryOrNonManifoldEdges:[...edges.values()].filter(e=>e[0]!==2).length,windingErrors:[...edges.values()].filter(e=>e[1]!==0).length,duplicateFaces,vertexLinkFailures,volumeMatchesCells:Math.abs(volume-m.cellCount)<1e-7};
}
