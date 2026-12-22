/* Shared architectural plans: world-space wall segments, doors, furniture and horizontal voxel slices.
   All x/y dimensions are ground-plane screen coordinates; bake uses the same 0.43/0.9 projection. */
(function(root){'use strict';
const E=.43, Z=.9;
const rect=(x1,y1,x2,y2,kind,extra={})=>({x1,y1,x2,y2,kind,...extra});
const inside=(r,x,y)=>x>=r.x1&&x<=r.x2&&y>=r.y1&&y<=r.y2;
const TYPES={homestead:{label:'乡间住宅',w:184,d:116,wall:'plank',roof:'roofTile',height:54,pitch:.36},farm:{label:'农场谷仓',w:156,d:96,wall:'coatRed',roof:'roofRust',height:61,pitch:.43},garage:{label:'修理车库',w:144,d:88,wall:'concrete',roof:'roofMetal',height:47,pitch:.08},storehouse:{label:'物资仓库',w:144,d:88,wall:'plank',roof:'roofMetal',height:53,pitch:.25},camp:{label:'林地避难所',w:120,d:80,wall:'wood',roof:'roofTile',height:45,pitch:.32},checkpoint:{label:'隔离区警卫室',w:132,d:84,wall:'concrete',roof:'roofMetal',height:48,pitch:.12}};
function plan(kind){const t=TYPES[kind]||TYPES.homestead,w=t.w,d=t.d,a=w/2,b=d/2,th=3,walls=[],windows=[],doors=[],furniture=[],rooms=[];
 const wall=(x1,y1,x2,y2,exterior=true)=>walls.push(rect(x1,y1,x2,y2,'wall',{exterior}));
 const furn=(x1,y1,x2,y2,type,height)=>furniture.push(rect(x1,y1,x2,y2,type,{height}));
 // Openings on the front and back are real gaps, not painted doors. A 36px clear opening accommodates 12px nav grid + actor radius.
 const frontX=kind==='garage'?0:kind==='homestead'?35:24,doorHalf=kind==='garage'?25:19;
 wall(-a,-b,-a+th,b);wall(a-th,-b,a,b);
 wall(-a,-b,-19,-b+th);wall(19,-b,a,-b+th);
 wall(-a,b-th,frontX-doorHalf,b);if(frontX+doorHalf<a)wall(frontX+doorHalf,b-th,a,b);
 doors.push({x:frontX,y:b,width:doorHalf*2},{x:0,y:-b,width:38});
 for(const x of [-a+17,a-19]){if(Math.abs(x-frontX)>doorHalf+11)windows.push(rect(x-8,b-th,x+8,b,'window'));windows.push(rect(x-8,-b,x+8,-b+th,'window'));}
 windows.push(rect(-a,-13,-a+th,10,'window'),rect(a-th,-13,a,10,'window'));
 if(kind==='homestead'){
  // Bedroom, kitchen and living room. Doors align with the same navigable ground-plane geometry.
  wall(-10,-b+th,-7,-47,false);wall(-10,-12,-7,12,false);wall(-10,47,-7,b-th,false);
  wall(-a+th,-2,-63,1,false);wall(-27,-2,-10,1,false);
  doors.push({x:-8.5,y:-29.5,width:35,internal:true},{x:-8.5,y:29.5,width:35,internal:true},{x:-45,y:0,width:36,internal:true});
  rooms.push({name:'卧室',x:-45,y:-28},{name:'厨房',x:-45,y:28},{name:'起居室',x:35,y:0});
  furn(-a+7,-b+7,-a+31,-b+23,'bed',13);furn(-a+7,-31,-a+19,-13,'cabinet',26);
  furn(-a+7,b-24,-a+22,b-7,'stove',18);furn(-a+23,b-17,-a+43,b-7,'counter',16);
  furn(a-36,-b+7,a-7,-b+21,'sofa',17);furn(a-29,-5,a-8,10,'table',13);
  furn(a-19,b-27,a-7,b-9,'shelf',25);furn(8,-b+7,26,-b+18,'radioDesk',18);
 }else if(kind==='camp'||kind==='checkpoint'){
  // Two rooms joined through a wide hallway opening. Leave the central corridor and exterior doors free.
  wall(-7,-b+th,-4,-15,false);wall(-7,17,-4,b-th,false);
  doors.push({x:-5.5,y:1,width:32,internal:true});rooms.push({name:kind==='checkpoint'?'值班室':'卧室',x:-29,y:2},{name:kind==='checkpoint'?'通讯室':'起居室',x:26,y:2});
  furn(-a+7,-b+7,-a+30,-b+20,'bed',12);furn(-a+7,b-16,-a+26,b-7,'cabinet',24);
  furn(a-28,-b+7,a-7,-b+18,kind==='checkpoint'?'radioDesk':'counter',18);
  furn(a-20,b-23,a-7,b-10,'shelf',25);
 }else{
  // Barn and workshop have a wide service aisle, divided storage/work bays and actual fixtures.
  rooms.push({name:'工作间',x:0,y:0},{name:'储物区',x:-36,y:0});
  furn(-a+7,-b+7,-a+26,-b+20,kind==='farm'?'hay':'shelf',24);
  furn(-a+7,b-20,-a+24,b-7,'crate',17);
  furn(a-31,-b+7,a-7,-b+20,kind==='garage'?'workbench':'shelf',21);
  furn(a-19,b-25,a-7,b-9,kind==='farm'?'hay':'cabinet',23);
 }
 const bounds=rect(-a,-b,a,b,'floor');return {...t,kind,w,d,bounds,walls,windows,doors,furniture,rooms,front:{x:frontX,y:b+14},rear:{x:0,y:-b-14}};
}
function place(site){return {...plan(site.kind),id:site.id,x:site.x,y:site.y,zone:site.zone};}
function contains(b,x,y,pad=0){return Math.abs(x-b.x)<=b.w/2+pad&&Math.abs(y-b.y)<=b.d/2+pad;}
function blocked(b,x,y,r=7){if(!contains(b,x,y,r+2))return false;x-=b.x;y-=b.y;return [...b.walls,...b.furniture].some(q=>x>=q.x1-r&&x<=q.x2+r&&y>=q.y1-r&&y<=q.y2+r);}
// A precomputed material-column grid avoids costly repeated rectangle queries on every z slice.
function volume(b,cut=false){const {model}=root.PixelWorld,a=b.w/2,by=b.d/2,ww=b.w+14,dd=Math.ceil((b.d+12)/E),hh=cut?34:Math.ceil(b.height+a*b.pitch+9),ox=Math.floor(ww/2),oy=Math.floor(dd/2),columns=new Array(ww*dd);
 for(let iy=0;iy<dd;iy++)for(let ix=0;ix<ww;ix++){const x=ix-ox,y=(iy-oy)*E,ax=Math.abs(x),ay=Math.abs(y),wall=b.walls.find(r=>inside(r,x,y)),window=b.windows.find(r=>inside(r,x,y)),portal=b.doors.find(d=>!d.internal&&Math.abs(y-d.y)<3&&Math.abs(x-d.x)<=d.width/2),item=b.furniture.find(r=>inside(r,x,y));columns[iy*ww+ix]={x,y,ax,ay,wall,window,portal,item,floor:inside(b.bounds,x,y),ridge:b.height+(a-ax)*b.pitch};}
 const n='building-'+b.kind+(cut?'-cut':'');return model(n,ww,dd,hh,(x,y0,z)=>{const q=columns[(y0+oy)*ww+x+ox],{y,ax,ay,wall,window,portal,item,floor,ridge}=q;
 if(floor&&z===0)return 'concrete';if(floor&&z===1){if(portal)return 'roofEdge';const stone=b.kind==='garage'||b.kind==='checkpoint'||b.kind==='homestead'&&x<-10&&y>0;if(stone)return (Math.floor(x/8)+Math.floor(y/4))%2?'floorStone':'floorStone2';return Math.floor((y+200)/3)%4===0?'floorSeam':(Math.floor((x+300)/23)+Math.floor((y+300)/3))%3===0?'floorWood2':'floorWood';}
 if(!cut&&portal&&z>=32&&z<=ridge-3)return z<35?'trim':b.wall;
 if(!cut&&portal&&Math.abs(Math.abs(x-portal.x)-portal.width/2)<1.1&&z<35)return 'trim';
 // Brick chimney supported by the interior stove and passing through the roof; only on homes and camps.
 if(!cut&&(b.kind==='homestead'||b.kind==='camp')&&x<-a+22&&x>-a+12&&y>by-24&&y<by-16&&z>=b.height-9&&z<Math.floor(b.height+a*b.pitch+6))return z%7===0?'roofEdge':'brick';
 if(!cut&&ax<=a+5&&ay<=by+3&&z>=ridge-3&&z<=ridge){if(Math.abs(x)<2||Math.abs(ax-a-3)<1||Math.abs(ay-by-2)<1)return 'roofEdge';const row=Math.floor((ax+2)/5),seam=Math.floor((y+200+row%2*4)/8);return (row+seam)%5===0?'roofTileShade':b.roof;}
 if(wall&&z<=(cut?(wall.exterior&&y<-by+4?27:wall.exterior?8:12):wall.exterior?ridge-3:b.height-1)){if(!cut&&window&&z>=18&&z<=32)return z===18||z===32||z===25||(Math.floor(x+200)%9===0)?'windowFrame':'glass';if(z<4||z%12===0&&wall.exterior)return 'trim';if(!cut&&wall.exterior&&(Math.floor(x+400)%17===0||ax>a-5&&ay>by-5))return b.wall==='concrete'?'floorStone':'wood';return wall.exterior?b.wall:'wallInside';}
 if(item&&z>1&&z<=item.height){const edge=x<item.x1+2||x>item.x2-2||y<item.y1+1||y>item.y2-1;switch(item.kind){case 'bed':if(z<=3)return 'wood';if(z<8)return edge?'wood':'linen';return y<item.y1+4?'linen':x<item.x1+3?'bedBlueShade':'bedBlue';case 'sofa':if(z<4)return 'wood';if(y<item.y1+4||x<item.x1+3||x>item.x2-3)return z<17?'coatGreen':null;return z<10?'coatGreen':null;case 'table':if(z>10)return 'floorWood2';return edge&&((x<item.x1+3||x>item.x2-3)&&(y<item.y1+2||y>item.y2-2))?'wood':null;case 'stove':if(z===18)return (Math.floor(x/4)+Math.floor(y/3))%2?'boot':'steel';return z>12?'iron':edge?'steel':'concrete';case 'shelf':return z%7<2||edge?'wood':(z>4&&Math.floor(x/4)%2===0?'foodTag':null);case 'hay':return z%5===0?'wood':'straw';case 'radioDesk':return z>13?(ax%8<3?'steelLight':'iron'):(z>9?'plank':edge?'wood':null);case 'workbench':return z>16?'steel':z>12?'plank':edge?'iron':null;case 'counter':return z>=15?'floorDark':'wallInside';case 'cabinet':return z%8===0||edge?'trim':'plank';default:return edge?'trim':'plank';}}
 });}
root.PixelArchitecture={TYPES,plan,place,contains,blocked,volume};})(typeof window!=='undefined'?window:globalThis);
