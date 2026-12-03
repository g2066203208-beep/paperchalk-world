
'use strict';
const PPM=32,W=640,H=360, WORLD=100, XOFF=100,YOFF=520,RW=3400,RH=800, ZF=0.225, ZS=0.085;
const canvas=document.querySelector('#screen'),ctx=canvas.getContext('2d',{alpha:false});ctx.imageSmoothingEnabled=false;
let cars=[],portals=[],albedoData=null; let worldPhysics, staticDepth, staticIds, staticShadow, solidBoxes=[];
let seed=20261203,rs=seed, meshes=[],lights=[],doors=[],stairs=[],items=[],breakables=[],floors=[],trees=[],mode='final',weather=true,cache={},stats={};
function rnd(){rs=(Math.imul(rs,1664525)+1013904223)>>>0;return rs/4294967296}function range(a,b){return a+(b-a)*rnd()}function hash(x,y,z=0){let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(z|0,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}
// RGB base, roughness, emission. All surface coordinates use metre-space texels.
const MAT=[['brick',[106,83,74],.87],['plaster',[124,122,113],.91],['concrete',[88,94,94],.93],['wood',[98,77,57],.75],['metal',[75,86,87],.37],['glass',[63,85,94],.15],['cloth',[81,89,80],.95],['asphalt',[56,62,65],.38],['soil',[63,60,51],.94],['bark',[68,65,55],.9],['leaf',[43,62,57],.96],['roof',[66,70,75],.8],['black',[32,37,40],.9],['lamp',[255,191,111],.4,1],['paper',[151,141,113],.9],['tile',[115,121,112],.65],['rust',[111,64,50],.7],['stone',[83,92,87],.95],['white',[170,172,160],.85],['green',[69,91,79],.72],['water',[46,65,75],.12],['red',[109,62,61],.8],['gold',[162,137,85],.5],['denim',[57,80,102],.86],['ink',[43,47,53],.9],['ochre',[151,114,67],.87],['wine',[112,61,67],.9],['olive',[76,94,63],.9],['khaki',[128,122,91],.88],['cream',[175,169,149],.93],['slate',[86,100,110],.92],['skin0',[174,147,125],.91],['skin1',[143,111,88],.93],['skin2',[107,81,69],.94],['skin3',[193,170,151],.91],['hair0',[48,38,32],.94],['hair1',[104,76,50],.9],['hair2',[158,146,119],.9],['hair3',[39,43,42],.94]];const M=Object.fromEntries(MAT.map((x,i)=>[x[0],i]));
let group=null, room=0;function tri(a,b,c,m,shade=1){let u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;n=n.map(x=>x/l);meshes.push({a,b,c,n,m:M[m],shade,group,room})}function quad(a,b,c,d,m,s=1){tri(a,b,c,m,s);tri(a,c,d,m,s)}
function box(x,y,z,w,h,d,m,s=1){if(w<=0||h<=0||d<=0)return;if(!group&&w>=.065&&h>=.075&&d>=.06&&z<6&&z+d>-4)solidBoxes.push({x,y,z,w,h,d,m});let A=[x,y,z],B=[x+w,y,z],C=[x+w,y+h,z],D=[x,y+h,z],E=[x,y,z+d],F=[x+w,y,z+d],G=[x+w,y+h,z+d],I=[x,y+h,z+d];quad(B,A,D,C,m,s);quad(E,F,G,I,m,s);quad(A,E,I,D,m,s);quad(F,B,C,G,m,s);quad(D,I,G,C,m,s);quad(A,B,F,E,m,s)}
function beam(a,b,r1,r2,m,n=7){let v=b.map((x,i)=>x-a[i]),len=Math.hypot(...v);if(len<.001)return;v=v.map(x=>x/len);let t=Math.abs(v[1])>.95?[1,0,0]:[0,1,0];let u=[v[1]*t[2]-v[2]*t[1],v[2]*t[0]-v[0]*t[2],v[0]*t[1]-v[1]*t[0]],l=Math.hypot(...u);u=u.map(x=>x/l);let w=[v[1]*u[2]-v[2]*u[1],v[2]*u[0]-v[0]*u[2],v[0]*u[1]-v[1]*u[0]];let ring=(p,r,i)=>p.map((x,j)=>x+r*(Math.cos(i*2*Math.PI/n)*u[j]+Math.sin(i*2*Math.PI/n)*w[j]));for(let i=0;i<n;i++){let A=ring(a,r1,i),B=ring(a,r1,i+1),C=ring(b,r2,i+1),D=ring(b,r2,i);quad(A,B,C,D,m);tri(a,B,A,m);tri(b,D,C,m)}}
function rock(x,y,z,w,h,d,m='stone'){let a=[],b=[],c=[x,y+h,z];for(let i=0;i<7;i++){let t=i*2*Math.PI/7;a.push([x+Math.cos(t)*w*.52,y,z+Math.sin(t)*d*.5]);b.push([x+Math.cos(t)*w*range(.30,.48),y+h*range(.36,.72),z+Math.sin(t)*d*.38])}for(let i=0;i<7;i++){let j=(i+1)%7;quad(a[i],a[j],b[j],b[i],m);tri(b[i],b[j],c,m)}}
function lamp(x,y,z,r=4,p=1,col=[1,.65,.32],rm=room){lights.push({id:"light-"+lights.length,x,y,z,r,p,col,room:rm,broken:false});box(x-.13,y+.04,z-.1,.26,.07,.2,'metal');box(x-.10,y,z-.08,.2,.045,.16,'lamp')}
function floor(x,y,w,d=4.4,m='wood'){box(x,y-.24,0,w,.24,d,'concrete');box(x+.02,y-.015,.03,w-.04,.025,d-.06,m);box(x,y-.22,-.04,w,.10,.05,'brick');floors.push({x,y,w})}
function wall(x,y,z,w,h,d=.24,m='plaster'){box(x,y,z,w,h,d,m);box(x,y+.025,z-.025,w,.12,.035,'wood')}
function window3(x,y,z,w=1.2,h=1.3,broken=false){box(x-.10,y-.10,z,w+.2,h+.2,.13,'concrete');box(x,y,z-.035,w,h,.04,'black');if(!broken)box(x+.06,y+.06,z-.07,w-.12,h-.12,.035,'glass');for(let k of [0,w*.5,w-.06])box(x+k,y,z-.13,.065,h,.085,'wood');box(x,y+h*.52,z-.13,w,.055,.085,'wood');box(x-.12,y-.1,z-.20,w+.24,.11,.27,'concrete')}
function door(x,y,z,id,front=false){let xx=x+.45;doors.push({id,x:xx,y,z:.12,open:false,angle:0,target:0,hp:100});box(xx-.085,y+2.1,.10,.17,.13,1.08,'wood');box(xx-.085,y,.04,.17,2.23,.075,'wood');box(xx-.085,y,1.12,.17,2.23,.075,'wood');}
function entry(x,y,id,m='brick',depth=4.5,height=2.76){box(x,y,0,.25,height,.12,m);box(x,y,1.2,.25,height,depth-1.2,m);box(x,y+2.1,.12,.25,height-2.1,1.08,m);door(x+.125-.45,y,.12,id);}

function cabinet(x,y,z,w=1,h=1,m='wood'){box(x,y+.07,z,w,h-.07,.48,m);box(x-.035,y+h,z-.03,w+.07,.07,.54,m);for(let i=0;i<Math.ceil(w/.47);i++){let xx=x+i*w/Math.ceil(w/.47);box(xx+.025,y+.13,z-.035,w/Math.ceil(w/.47)-.05,h-.24,.045,m,.92);box(xx+.11,y+h*.62,z-.07,.16,.035,.035,'metal')}for(let xx of [x+.06,x+w-.11])box(xx,y,z+.05,.065,.09,.34,'wood')}
function table(x,y,z,w=1.4,d=.72){box(x,y+.72,z,w,.075,d,'wood');for(let xx of [x+.06,x+w-.13])for(let zz of [z+.06,z+d-.13])box(xx,y,zz,.07,.72,.07,'wood')}
function chair(x,y,z){box(x,y+.44,z,.43,.07,.43,'wood');for(let xx of [x+.03,x+.34])for(let zz of [z+.03,z+.34])box(xx,y,zz,.055,.44,.055,'wood');for(let xx of [x+.02,x+.35])box(xx,y+.51,z+.37,.055,.44,.055,'wood');box(x+.015,y+.72,z+.38,.40,.23,.05,'wood')}
function shelf(x,y,z,w=1.1,h=2){for(let xx of [x,x+w-.06])box(xx,y,z,.06,h,.37,'wood');box(x,y,z+.34,w,h,.035,'wood');for(let yy=y+.09;yy<y+h;yy+=.37){box(x,yy,z,w,.055,.37,'wood');let xx=x+.09;while(xx<x+w-.17){let ww=range(.07,.15);box(xx,yy+.055,z+range(.02,.10),ww,range(.12,.27),.19,['paper','green','red','metal','white'][Math.floor(rnd()*5)]);xx+=ww+.028}}}
function bed(x,y,z){for(let xx of [x+.06,x+1.94])box(xx,y,z+.04,.055,.35,.86,'wood');box(x,y+.23,z,2,.14,.94,'wood');box(x+.02,y+.37,z+.02,1.96,.16,.90,'white');box(x+.42,y+.53,z+.02,1.53,.065,.9,'cloth');box(x+.06,y+.53,z+.09,.32,.10,.72,'paper');box(x-.025,y+.22,z,.07,.66,.94,'wood')}
function sofa(x,y,z){box(x,y+.09,z,1.95,.33,.82,'cloth');box(x,y+.40,z+.65,1.95,.50,.17,'cloth');for(let xx of [x,x+1.77])box(xx,y+.40,z,.18,.27,.82,'cloth');for(let xx of [x+.22,x+1])box(xx,y+.42,z+.04,.73,.10,.58,'cloth',1.13)}
function pipe(a,b,r=.05,m='metal'){beam(a,b,r,r,m,6)}function streetlamp(x,z){beam([x,0,z],[x,3.5,z],.085,.045,'metal');beam([x,3.5,z],[x+.55,3.76,z],.05,.045,'metal');lamp(x+.65,3.68,z,5,1.9,[1,.72,.42],0)}
function roof(x,y,z,w,d,rise){let a=[x,y,z],b=[x+w,y,z],c=[x+w,y,z+d],e=[x,y,z+d],f=[x,y+rise,z+d*.5],g=[x+w,y+rise,z+d*.5];quad(a,b,g,f,'roof');quad(f,g,c,e,'roof');tri(a,f,e,'brick');tri(b,c,g,'brick');for(let xx=x;xx<x+w;xx+=.48){beam([xx,y+.025,z],[xx,y+rise+.025,z+d*.5],.022,.022,'roof',4)}box(x-.12,y-.08,z-.12,w+.24,.13,.18,'metal')}
function staircase(x,y,z,dir=1){for(let i=0;i<17;i++){let xx=x+dir*i*.27;box(xx,y+(i+1)*3/17-.16,z,.29,.16,.98,'wood');if(i%3===0)box(xx+.05,y+i*3/17+.14,z-.02,.045,.83,.045,'metal')}beam([x+.08,y+.95,z],[x+dir*16*.27+.08,y+3.78,z],.035,.035,'metal');stairs.push({x:x+(dir<0?-4.32:0),w:4.65,y,dir})}
function car(x,z,cutaway=false){let y=.04;box(x,y+.30,z,4.35,.46,1.72,'rust');let A=[x+.40,.76,z+.09],B=[x+3.91,.76,z+.09],C=[x+3.15,1.37,z+.20],D=[x+1.25,1.37,z+.20],E=[x+.40,.76,z+1.62],F=[x+3.91,.76,z+1.62],G=[x+3.15,1.37,z+1.51],I=[x+1.25,1.37,z+1.51];if(!cutaway)quad(A,B,C,D,'glass');quad(E,I,G,F,'glass');quad(A,D,I,E,'glass');quad(B,F,G,C,'glass');quad(D,C,G,I,'rust');for(let xx of [x+1.45,x+2.3,x+3.05])beam([xx,.77,z+.065],[xx,1.35,z+.20],.035,.035,'metal');for(let xx of [x+.76,x+3.48])for(let zz of [z-.04,z+1.62]){beam([xx,.34,zz],[xx,.34,zz+.20],.33,.33,'black',10);beam([xx,.34,zz-.015],[xx,.34,zz+.22],.15,.15,'metal',8)}box(x-.07,.36,z+.02,.10,.18,1.68,'metal');box(x+4.31,.36,z+.02,.10,.18,1.68,'metal');box(x+.03,.59,z-.025,.32,.12,.06,'white');box(x+4,.59,z-.025,.28,.12,.06,'red')}
function tree(x,z,h){let y=0,r=h*.038;let a=[x,y,z],b=[x+range(-.35,.35),h*.40,z+range(-.24,.24)],c=[b[0]+range(-.6,.6),h*.77,b[2]+range(-.35,.35)],d=[c[0]+range(-.5,.5),h,c[2]+range(-.2,.2)];beam(a,b,r,r*.72,'bark',8);beam(b,c,r*.72,r*.36,'bark',7);beam(c,d,r*.36,.035,'bark',6);for(let i=0;i<5;i++){let t=i*1.256+range(-.25,.25),p=[x+Math.cos(t)*r*3.0,.04,z+Math.sin(t)*r*3];beam([x,.47,z],p,r*.55,.025,'bark',5)}for(let i=0;i<6;i++){let t=range(0,6.28),p=i<3?b:c, q=[p[0]+Math.cos(t)*h*range(.12,.25),p[1]+h*range(.11,.25),p[2]+Math.sin(t)*h*.18],e=[q[0]+Math.cos(t)*h*.12,q[1]+h*.13,q[2]+Math.sin(t)*h*.09];beam(p,q,r*.40,.09,'bark',6);beam(q,e,.09,.018,'bark',5);for(let j=0;j<3;j++)rock(e[0]+range(-1,1),e[1]-.4+range(-.3,.4),e[2]+range(-.8,.8),h*range(.19,.33),h*range(.10,.22),h*.24,'leaf')}rock(d[0],d[1]-.8,d[2],h*.36,h*.19,h*.32,'leaf');trees.push({x,z,h})}
function build(){rs=seed;cars=[];portals=[];solidBoxes=[];meshes=[];lights=[];doors=[];stairs=[];items=[];breakables=[];floors=[];trees=[];room=0;group=null;
// continuous streets and excavated basement cross-section
box(22,-.30,-6,80,.25,6,'asphalt');box(22,-.09,-1.1,80,.10,1.1,'concrete');box(-2,-.35,0,43.8,.32,25,'soil');box(46.7,-.35,0,55.3,.32,25,'soil');box(41.8,-.35,1.25,4.9,.32,23.75,'soil');box(-2,-.30,-6,24,.26,6,'soil');box(-2,-7,0,104,1,6,'soil');box(-2,-6.2,-.02,36,5.9,.30,'soil');box(46.2,-6.2,-.02,56,5.9,.30,'soil');
for(let x=22;x<100;x+=.95)box(x,-.04,-1.1,.93,.08,.12,'stone');for(let x=24;x<100;x+=4)box(x,-.041,-3.7,1.5,.008,.065,'paper',.6);
// forest: several genuine depth bands and irregular faceted branching trees
for(let i=0;i<36;i++){let x=range(-3,23),z=range(3,17);tree(x,z,range(5.5,11.7))}for(let i=0;i<17;i++)tree(range(-2,22),range(.7,3.9),range(5.7,10.7));for(let i=0;i<45;i++){let x=range(-1,23),z=range(-.4,4.5);rock(x,.04,z,range(.22,1.15),range(.1,.5),range(.3,.9),i%3?'stone':'green')}
for(let i=0;i<190;i++){let x=range(0,24),z=range(-.7,4.5);beam([x,.02,z],[x+range(-.1,.1),range(.09,.32),z+range(-.1,.1)],.018,.005,'leaf',3)}
for(let i=0;i<80;i++){let x=range(0,22),z=range(-3.7,-.1);rock(x,-.035,z,range(.12,.75),range(.015,.09),range(.1,.5),i%3?'soil':'stone')}for(let x=17;x<24;x+=1.6){box(x,0,2,.08,1.25,.08,'rust');for(let y of [.42,1.03])beam([x,y,2],[x+1.6,y,2],.014,.014,'metal',4)}streetlamp(20,-.5);
// distant actual geometry, softened by atmosphere
for(let i=0;i<28;i++){let x=24+i*3,z=range(12,25),h=range(7,17),w=range(2.7,4.5);box(x,0,z,w,h,range(3,6),'concrete',.68);for(let y=1;y<h-1;y+=2.6)for(let xx=x+.45;xx<x+w-.4;xx+=1.25)box(xx,y,z-.025,.47,.83,.035,rnd()<.13?'lamp':'black',.65);box(x-.07,h,z-.1,w+.14,.12,3,'roof')}
// apartment x 28..42.5, ground commercial and two residential storeys
let ax=28,aw=14.5;for(let y of [0,3,6,9])floor(ax,y,aw,4.5,y===0?'tile':'wood');roof(ax-.20,9,0,aw+.4,4.5,1.35);box(30,9.4,3,.55,1.45,.58,'brick');box(29.94,10.8,2.94,.67,.12,.7,'concrete');
for(let f=0;f<3;f++){let y=f*3;for(let x of [ax,ax+aw-.25])entry(x,y,'entry'+f+'-'+x);for(let r=0;r<3;r++){room=1+f*3+r;let x=ax+.25+r*4.67;wall(x,y,4.15,4.67,2.76,.35,f===0?'brick':'plaster');window3(x+.55,y+.94,4.13,1.28,1.35);box(x+.48,y+.16,4.05,1.4,.49,.10,'metal');for(let k=0;k<10;k++)box(x+.51+k*.13,y+.18,3.99,.052,.44,.065,'white');if(r<2){let xx=x+4.45;box(xx,y,1.24,.19,2.76,3.24,'plaster');box(xx,y+2.13,0,.19,.63,1.24,'plaster');door(xx-.45,y,.10,'door'+f+r)}lamp(x+2.2,y+2.47,2.55,4.7,f===0?3.8:(f===2&&r===1?.8:f===1&&r===2?1.55:2.9),f===1&&r===2?[.60,.80,1]:[1,.68,.38],room);box(x+2.1,y+2.49,2.43,.2,.11,.22,'lamp');beam([x+2.2,y+2.6,2.55],[x+2.2,y+2.75,2.55],.02,.02,'metal',4);if(f===0&&r===0){for(let k=0;k<3;k++)shelf(x+.15+k*1.39,y,3.25,1.15,2);cabinet(x+.25,y,1.6,2.1,.96);box(x+.3,y+1.04,1.65,.33,.19,.33,'metal');}else if(f===0&&r===1){shelf(x+.35,y,3.3,1.25,2.2);table(x+2.2,y,2.4,1.3);chair(x+2.4,y,1.84);box(x+2.35,y+.8,2.5,.36,.25,.08,'black');}else if(f===0&&r===2){cabinet(x+.3,y,3.3,1.3,1.8,'metal');table(x+1.9,y,2.7,1.6);chair(x+2.4,y,2.15);shelf(x+3.2,y,3.45,.9,1.7);}else if(r===0&&f===2){bed(x+.45,y,2.8);cabinet(x+2.75,y,3.25,1.15,1.6);table(x+.7,y,1.6,.85,.5);chair(x+.9,y,1.1);box(x+.4,y+.024,1.0,2.8,.015,2.4,'cloth',.86);}else if(r===0&&f===1){cabinet(x+.3,y,3.25,1.6,1.85,'wood');table(x+1.1,y,1.5,1.5);chair(x+1.4,y,.97);shelf(x+2.95,y,3.3,1.1,2.05);box(x+.55,y+1.35,4.03,.62,.83,.06,'paper');}else if(r===1){sofa(x+.35,y,3);table(x+.75,y,1.9,1.12,.60);cabinet(x+3,y,3.4,1.15,.7);box(x+3.15,y+.78,3.46,.82,.53,.1,'black');box(x+.35,y+.023,1.1,3.25,.016,2.3,'cloth',.8);}else{cabinet(x+.30,y,3.30,2.1,.82);box(x+.25,y+.9,3.25,2.2,.055,.58,'stone');box(x+2.75,y,3.23,.78,1.82,.64,'white');box(x+2.82,y+.68,3.16,.07,.40,.065,'metal');table(x+.55,y,1.75,1.3);chair(x+.75,y,1.18);chair(x+1.56,y,1.18)}for(let k=0;k<5;k++){let xx=x+range(.4,4);box(xx,y+range(1.4,2.1),4.09,range(.13,.28),range(.17,.34),.035,'paper',.67)} }room=0;box(ax-.12,y+2.75,-.18,aw+.24,.12,.32,'brick');if(f===0){box(ax+2.5,y,-.18,.21,2.75,.22,'concrete');box(ax+2.44,y,-.24,.33,.12,.32,'stone');}}
// external fire escape, accessible stairs + interior stair landings
floor(46.70,0,2.25,1.2,'concrete');staircase(47.15,0,.12,-1);floor(42.25,3,.65,1.2,'metal');

// facade next building, shop at street level, detailed sign cornice
room=0;let sx=49;floor(sx,0,9.5,4.4,'tile');floor(sx,3.8,9.5,4.4,'concrete');roof(sx-.15,3.8,0,9.8,4.4,.8);room=11;wall(sx+.25,0,4.15,9,3.56,.25,'tile');entry(sx,0,'shop-west','brick',4.4,3.56);entry(sx+9.25,0,'shop-east','brick',4.4,3.56);for(let k=0;k<5;k++)shelf(sx+.65+k*1.6,0,3.2,1.25,2.15);cabinet(sx+.45,0,1.55,2.2,.97,'wood');box(sx+.5,1.04,1.60,.45,.22,.3,'black');box(sx+7.95,0,1.5,.8,2.04,.66,'white');for(let y of [.4,1.05,1.68])box(sx+8.01,y,1.45,.68,.5,.04,'glass');lamp(sx+2.5,3.25,2,4,2,[.76,.88,.83],11);lamp(sx+7,3.25,2,4,2,[.76,.88,.83],11);room=0;box(sx-.07,3.08,-.35,9.64,.43,.4,'green');box(sx-.12,3.01,-.39,9.74,.07,.45,'metal');for(let x=sx+.3;x<sx+9.3;x+=.52)box(x,2.82,-.18,.30,.12,.36,'metal');for(let k=0;k<5;k++){let x=sx+.4+k*1.7;if(k===2)continue;group='glass'+k;box(x,.35,.12,1.38,2.28,.06,'glass');breakables.push({id:group,x:x+.7,y:1.4,z:.12});group=null;box(x-.04,.25,.05,.07,2.5,.10,'metal');box(x+1.39,.25,.05,.07,2.5,.10,'metal');box(x-.04,2.65,.05,1.5,.07,.10,'metal')}
// chapel / hunter office with pointed arch and slate roof
let cx=62;floor(cx,0,12,5.2,'stone');room=12;wall(cx+.25,0,4.94,11.5,4.4,.25,'stone');for(let x of [cx,cx+11.72])entry(x,0,'chapel-'+x,'stone',5.2,4.4);roof(cx-.2,4.4,0,12.4,5.2,2.2);for(let x of [cx+1,cx+4.8,cx+8.7]){window3(x,1.4,4.85,1.25,2.3);tri([x,3.7,4.77],[x+1.25,3.7,4.77],[x+.63,4.26,4.77],'glass')}
for(let x of [cx+1,cx+3.05,cx+5.1,cx+7.15]){box(x,.42,2.1,1.45,.09,.55,'wood');box(x,.52,2.59,1.45,.5,.08,'wood');for(let xx of [x,x+1.35])box(xx,0,2.1,.1,.43,.55,'wood')}
box(cx+9.9,.08,2.6,1.25,.9,1.2,'stone');box(cx+9.76,1.02,2.48,1.53,.12,1.4,'stone');box(cx+10.47,1.14,3.02,.13,1.45,.13,'wood');box(cx+10.05,2.12,3.02,.96,.13,.13,'wood');lamp(cx+10.5,2.8,2.2,4,2,[1,.59,.29],12);lamp(cx+3.1,3.3,2.2,4,.8,[1,.72,.45],12);room=0;box(cx+11.9,0,2,2.5,8.8,2.7,'stone');roof(cx+11.7,8.8,1.8,2.9,3.1,1.8);window3(cx+12.5,6.7,1.94,1.1,1.6);
// underground: open cross-section, actual walls and pipes, stair entry
room=13;floor(34,-3,12.2,4.4,'concrete');wall(34,-3,4.15,12.2,2.76,.25,'brick');for(let x of [34,46])box(x,-3,0,.25,2.76,4.4,'concrete');for(let y of [-.7,-1.15])pipe([34.3,y,3.85],[45.8,y,3.85],.12,'rust');for(let x of [35.2,38.8,43.4]){pipe([x,-.7,3.85],[x,-2.8,3.85],.09);box(x-.18,-1.22,3.8,.36,.17,.12,'metal')}cabinet(35,-3,3,1.3,1.8,'metal');shelf(38,-3,3.3,1.6,1.6);lamp(36.8,-.45,2,4,1.1,[.8,.86,.72],13);lamp(43.3,-.45,2,3,1.4,[1,.58,.30],13);staircase(41.8,-3,.12,1);room=0;
for(let x of [25,47,60,77,91])streetlamp(x,-.65);cars=[23.2,53,78].map((x,i)=>({id:"car-"+i,x:x+2.175,y:-.05,z:i===0?-2.8:-4.65,w:4.35,h:1.45,d:1.60,vx:0,vy:0,grounded:true,fuel:100,hp:100}));for(let x of [26.3,47.5,60.2,76]){box(x,.05,1.80,.63,.88,.68,'green');box(x-.04,.9,1.77,.71,.08,.75,'metal')}
for(let x=28;x<76;x+=7.5){box(x,0,4.8,.11,5.1,.11,'wood');beam([x,4.95,4.85],[x+7.5,4.95,4.85],.015,.015,'black',4)}for(let i=0;i<65;i++){let x=range(22,87),z=range(-.9,.1);box(x,.05,z,range(.04,.14),.025,range(.04,.16),i%4?'paper':'stone',.75)}
for(let i=0;i<4;i++){let x=47.6+i*.52;group='crate'+i;box(x,0,1.75,.47,.48,.47,'wood');box(x+.035,.06,1.71,.4,.06,.04,'wood');box(x+.035,.35,1.71,.4,.06,.04,'wood');breakables.push({id:group,x:x+.23,y:.25,z:1.75});group=null}
// Street-facing entry portals, with a real door and a free passage into each cutaway.
for(let [id,x,h] of [['apartment',29.55,2.1],['shop',53.15,2.1],['chapel',63.8,2.1]]){let z=-.12;let d={id:'front-'+id,x:x-.49,y:0,z,angle:Math.PI/2,target:Math.PI/2,open:false,hp:100,portal:id};doors.push(d);portals.push({id,x,z,door:d});for(let xx of [x-.61,x+.49])box(xx,0,z-.075,.12,h+.15,.18,'wood');box(x-.61,h,z-.075,1.22,.15,.18,'wood');box(x-.68,-.055,z-.72,1.36,.065,.83,'stone');}
items=[{id:'med-1',x:29.3,y:.12,z:.6,name:'医疗包',type:'med',mass:.4},{id:'weapon-1',x:51.2,y:.12,z:.6,name:'猎人长枪',type:'weapon',mass:3.1,ammo:20,reserve:120},{id:'supply-1',x:27.1,y:.12,z:.6,name:'猎人补给',type:'med',mass:.5},{id:'bag-1',x:26.2,y:.15,z:.6,name:'帆布背包',type:'bag',mass:1.2,contents:[]}];worldPhysics=new NightPhysics.World();for(let b of solidBoxes)worldPhysics.add(b);}
// Orthographic software renderer: geometry -> depth/normal/material -> sun shadow -> ambient occlusion -> lighting -> reflection.
const proj=p=>[XOFF+(p[0]+ZS*p[2])*PPM,YOFF-(p[1]+ZF*p[2])*PPM,p[2]-ZF*p[1]-ZS*p[0]];
const SW=1800,SH=760,SCALE=16;const sun=[-.38,.84,-.40];const sp=p=>[80+(p[0]-p[1]*sun[0]/sun[1])*SCALE,240+(p[2]-p[1]*sun[2]/sun[1])*SCALE,-p[1]];
function raster(tris,w,h,project,shadow=false,reflect=false){let depth=new Float32Array(w*h);depth.fill(1e6);let ids=shadow?null:new Int32Array(w*h);if(ids)ids.fill(-1);let active= new Set([...doors.filter(d=>d.open).map(d=>d.id),...breakables.filter(d=>d.broken).map(d=>d.id)]);for(let j=0;j<tris.length;j++){let t=tris[j];if(active.has(t.group))continue;if(reflect&&Math.max(t.a[1],t.b[1],t.c[1])<=.02)continue;if(!shadow&&!reflect&&t.n[0]*(-ZS)+t.n[1]*ZF-t.n[2]<-.0001)continue;let pp=[t.a,t.b,t.c].map(p=>project(reflect?[p[0],-p[1],p[2]]:p)),[a,b,c]=pp;let den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(den)<1e-6)continue;let x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));let ux=(b[1]-c[1])/den,vx=(c[1]-a[1])/den;for(let y=y0;y<=y1;y++){let u=((b[1]-c[1])*(x0+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/den,v=((c[1]-a[1])*(x0+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/den;for(let x=x0;x<=x1;x++,u+=ux,v+=vx){if(u<-.0001||v<-.0001||u+v>1.0001)continue;let d=u*a[2]+v*b[2]+(1-u-v)*c[2],k=y*w+x;if(d<depth[k]){depth[k]=d;if(ids)ids[k]=j}}}}return{depth,ids}}
function tex(t,x,y,z){let i=t.m,n=t.n;let u=Math.abs(n[0])>.65?z:x,v=Math.abs(n[1])>.65?z:y;let U=Math.floor(u*32),V=Math.floor(v*32);let h=hash(U,V,i),cl=hash(Math.floor(U/5),Math.floor(V/7),i);let q=.91+.13*cl+.07*h;let mod=(a,b)=>((a%b)+b)%b;if(i===M.brick){let row=Math.floor(V/3),xx=mod(U+(row%2)*4,8);q*=mod(V,3)===0||xx===0?.53:.92+hash(Math.floor((U+(row%2)*4)/8),row)*.25;}if(i===M.wood){q*=.80+.16*hash(Math.floor(U/2),Math.floor(V/17),4)+.08*hash(U,Math.floor(V/6));if(Math.abs(n[1])>.65&&mod(U,9)===0)q*=.58}if(i===M.tile){if(mod(U,10)===0||mod(V,10)===0)q*=.62;else q*=((Math.floor(U/10)+Math.floor(V/10))&1)?.80:1.08}if(i===M.bark){q*=.67+.45*hash(Math.floor(U/2),Math.floor(V/18),9)}if(i===M.roof){if(mod(V,6)===0||mod(U+(Math.floor(V/6)%2)*5,10)===0)q*=.63}if(i===M.plaster||i===M.concrete){let damp=hash(Math.floor(U/9),Math.floor(V/13),7);q*=.76+.28*damp;if(mod(V,96)<8)q*=.69+.17*cl}if(i===M.leaf)q*=.69+.38*hash(Math.floor(U/4),Math.floor(V/4),6);if(i===M.asphalt)q*=.78+.24*cl;return MAT[i][1].map(v=>v*q*t.shade)}
function makeImage(){let start=performance.now(),g=raster(meshes,RW,RH,proj),shadow=raster(meshes,SW,SH,sp,true).depth,refl=raster(meshes,RW,RH,proj,false,true),N=RW*RH;let al=new Uint8ClampedArray(N*4),fin=new Uint8ClampedArray(N*4),noao=new Uint8ClampedArray(N*4),ao=new Uint8ClampedArray(N*4);let buckets=Array.from({length:110},()=>[]);let ds=g.depth,ids=g.ids;staticDepth=ds;staticIds=ids;staticShadow=shadow;let ambient=weather?[.23,.29,.38]:[.28,.34,.42];for(let yy=0;yy<RH;yy++)for(let xx=0;xx<RW;xx++){let k=yy*RW+xx,j=ids[k],o=k*4;if(j<0){let y=(YOFF-yy)/PPM,haze=Math.max(0,Math.min(1,(12-y)/15)),bg=[21+25*haze,32+31*haze,48+36*haze];for(let a of [al,fin,noao]){a[o]=bg[0];a[o+1]=bg[1];a[o+2]=bg[2];a[o+3]=255}ao[o]=ao[o+1]=ao[o+2]=255;ao[o+3]=255;continue}let t=meshes[j],n=t.n,d=ds[k],sx=(xx+.5-XOFF)/PPM,sy=(YOFF-yy-.5)/PPM,z=(d+ZF*sy+ZS*sx)/(1+ZF*ZF+ZS*ZS),x=sx-ZS*z,y=sy-ZF*z;let color=tex(t,x,y,z);let s=sp([x+n[0]*.035,y+n[1]*.035,z+n[2]*.035]),vis=0,ix=Math.floor(s[0]),iy=Math.floor(s[1]);for(let a of [-1,1])for(let b of [-1,1]){let u=ix+a,v=iy+b;vis+=(u<0||v<0||u>=SW||v>=SH||s[2]<=shadow[v*SW+u]+.095)? .25:0}let nd=Math.max(0,n[0]*sun[0]+n[1]*sun[1]+n[2]*sun[2]),occ=0,ct=0;for(let rr of [3,8,16])for(let [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]]){let u=xx+a*rr,v=yy+b*rr;if(u<0||v<0||u>=RW||v>=RH)continue;let dk=ds[v*RW+u],dif=d-dk;if(dif>.06&&dif<1.8)occ+=(1-dif/1.8);ct++}let av=Math.max(.45,1-occ/Math.max(ct,1)*1.15);let indoor=roomAt(x,y,z)>0;let L=indoor?interiorAmbient(x,y,z):[ambient[0]+nd*vis*.32,ambient[1]+nd*vis*.38,ambient[2]+nd*vis*.49],local=[0,0,0];for(let l of buckets[Math.max(0,Math.min(109,Math.floor(x)))]){if(l.room&&l.room!==t.room&&t.room!==0)continue;let a=l.x-x,b=l.y-y,c=l.z-z,dist=Math.hypot(a,b,c);if(dist>l.r||dist<.001)continue;let nl=Math.max(0,(a*n[0]+b*n[1]+c*n[2])/dist);let att=(1-dist/l.r)**1.5*l.p*(.12+.88*nl);for(let i=0;i<3;i++)local[i]+=att*l.col[i]}let fog=Math.max(0,Math.min(.86,(z-3.5)*.046));let glow=0;let reflective=(t.m===M.asphalt&&Math.abs(n[1])>.7&&weather);let rid=reflective?refl.ids[k]:-1;let rc=rid>=0?MAT[meshes[rid].m][1]:null;for(let i=0;i<3;i++){let light=L[i]+local[i];let raw=color[i]*light+glow*color[i]*.84;let val=color[i]*(L[i]*av+local[i]*Math.sqrt(av))+glow*color[i]*.84;let spec=local[i]*Math.pow(Math.max(0,n[1]),3)*(1-MAT[t.m][2])*25;val+=spec;raw+=spec;if(rc){let strength=.10+.13*hash(Math.floor(x*5),Math.floor(z*4));val=val*(1-strength)+rc[i]*strength*(meshes[rid].m===M.lamp?0:.12);raw=raw*(1-strength)+rc[i]*strength*.12}if(reflective){for(let l of buckets[Math.max(0,Math.min(109,Math.floor(x)))]){if(l.room)continue;let dx=Math.abs(x-l.x),dz=Math.abs(z-l.z);let streak=Math.exp(-dx*dx*3.4)*Math.exp(-dz*.34)*(.32+.68*hash(Math.floor(x*32),Math.floor(z*12)));val+=streak*l.col[i]*31;raw+=streak*l.col[i]*31}}let fcol=[27,38,50][i];fin[o+i]=Math.min(255,(val*(1-fog)+fcol*fog)*1.17);noao[o+i]=Math.min(255,(raw*(1-fog)+fcol*fog)*1.17);al[o+i]=color[i];ao[o+i]=av*255}fin[o+3]=noao[o+3]=al[o+3]=ao[o+3]=255}
function cvs(buf){let c=document.createElement('canvas');c.width=RW;c.height=RH;c.getContext('2d').putImageData(new ImageData(buf,RW,RH),0,0);return c}albedoData=al;cache={final:cvs(fin),direct:cvs(noao),albedo:cvs(al),ao:cvs(ao)};stats={triangles:meshes.length,lights:lights.length,cacheMs:Math.round(performance.now()-start),width:RW,height:RH,seed,doors:doors.length,trees:trees.length};}

const Hunter=(()=>{const assets={
  "head": {
    "anchor": [
      10,
      18
    ],
    "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABUAAAAVCAYAAACpF6WWAAABqUlEQVR4nMWUv0sCYRzGHyPahUSJTBwOEZtEITiXXBTSoa7ahLMzcHEXxwZx6h+QfsyBNWRgi0MkBMXVEofcIGaE0tDecg3xvrzv3Xvq5jO973vvfd7n+7zfO2CRalaL1rx7PfMAonHJscfQTRw3LoTvL4mA0biEaFxCoaICABKyjIQsIxQOcge5uXec9HhVtwBwgE6rS8eFiorvrw8AwHAwErrmnDarRSsUDlIggRUqKrJKGgDw0uvR/ezBrJbZiT27rJJGp9VFVknDt7ZBXRm6SZ+LwI5M7WIPIm5LZQ2lsoZ1XxjDwQiGbnL5Uqei0Elmdu2qdW6+s+Xn5lz5rN5uX+mYzfjuaYLI/gEauf8Kqm0T+HwQX5So55JyjI7Jjd9c1igQABo5CfntFMb3Z7RSR6ZuJbtp0u8DAAIZTdxSqcOah4C9m6t47r3TZ51WF6Wy5oD6IxHH2szbH//+CNfb59ec06lQ4tbQTQ4YWPFy+3JHe8LSAZcfChFpMwJMyjEaCblEO1DolNW0jghkNI8IOBNqdzmvZkLzJ6dTIxLJ9Yuyi22vhegPeoSW3lo38GQAAAAASUVORK5CYII="
  },
  "tail": {
    "anchor": [
      5,
      2
    ],
    "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAwAAAAZCAYAAAAFbs/PAAAAtElEQVR4nGNgIBEwogu4m1n8D3HShPNTO+Yz4tQwuyLxv6aRKsP1c7dRDEHWxILNWo9gJ4aH9x8zMDAwYGhmQjcdBkysrVFsxtCQ2jGfEd00bIAJXQCbJmQ/MOGSINoGGHj97BFpGki24eH9x1j9Q9AGdH9R7iSPYCfSNDAw4HY/hgbkJMDAgD1eMGzAZzqKBvTER1ADDMBMx5VM4BqIMR3DBkKmw8HsisT/6CFEUAPRimkOADMlTEyngmrzAAAAAElFTkSuQmCC"
  },
  "torso": {
    "anchor": [
      13,
      29
    ],
    "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAiCAYAAABMfblJAAAB7klEQVR4nMWXT0sCQRjGHzXyTwQuioKgsqGCdIn1UCCd/ATdw4OfoUPfoA59Bg/RvQ+xGHVQukgg0aJBYCieFDqoHWS20Z1/u2v1gOCMM/Ob93nf2VkBDzooHS29zAOAwG+A3nrP3HWlQK/R8KBB0aRK2fBsHW+jQuBkvkCjmkCjmtgalGtppWwsJ/OF3aahzdZYCciydYcHAwAtFMTZieYANaoJJpTu10Js85gREqChh5FPx1DSNWSyKfv3+tWDHXGzNV77DgC1QhQd6wsA0H7prDGYEW4qk03h4/3Tbl+fF3B59+qIqhiPMDdPQ4VFQ0TDiBrVBIrxCMzuFMV4BLVCFLnkat3BaAlDDzPXcgDpo5BPx5iTetZEZZ9qQCLeDmld1HXXQKUcsmR2pzC7FgDYVhLlkgFu0SjlkJYfOz0B/er/gcRzkgM3Gozkz3phhP3hbK1N8kf6WVUqKhgpUKabW8tRoTJJgSVdkw0BsLJTBe4pQpVcbRUokih/UiD9LOUdeHqM7yp1I9Xi8fXwBoDjSko+SAR0+6b21Hbela6ARKL80faZ3SmAn/wl93e9Ad2IdVHznOIC7x9XUfGqczPK08M9R78SkD4/BNofztY+LBFrZRJuR1ZAhh5m3iq8Qy8FqkBVQVuTnz88f6JvE0DCJleo5QIAAAAASUVORK5CYII="
  },
  "cape": {
    "anchor": [
      13,
      4
    ],
    "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABkAAAAlCAYAAAC3UUK1AAABWElEQVR4nM2WPWsDMQyGdaVw0O0g0C3FSyCrs/Rv9Ifn1kCXkGyBQLdAp+tStbasL7su7Tv65Hssv9KdAP6Tdtu4tO4degD2h1l9z70XEMPIPp+P79Yr4M6MSABPjw/qQSSpmey2cXl5ngAAYBMmeD2+ec5USMwkPd0mTNmz8/X74Jillg0L0XzAKztflwymyeXJT2VC6FV1h3DVdLrc2FitV0QI9YOrrPVqaOsTq+a9ZqsQTdJVdYW0SoVgZbV2ugtSo+qOr5H0de4K8YiFxDAWjdhaWQWk9hdLe0bab16Xp7IsX0RIjw+jCemp7hDOFxaClYV+aJWF5mu+FBBPc9XqC0LTlKpqvZLnOGmo+BvjWzrdGpEyyG/4AfA5QXJll2aA2eEa+kLXUTGM2b9/4CD0A3m63NiBQZqR0/j9YR6yUklh9DSWpPgCQkE0mFuvjXdt7r2nmz4AJBmP9gh7jGUAAAAASUVORK5CYII="
  },
  "pelvis": {
    "anchor": [
      8,
      5
    ],
    "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABEAAAAMCAYAAACEJVa/AAAAn0lEQVR4nGNgoAJghDGMNY3+k6Lx7PVzcL0syBKpmRkoCnW0xDE0X7n2kmH29BkoYkyk2I4MkF3OBBNAdwUpAKtLLly+hlcTzEKYa+CGIPvTQFeLoEEYLkEOaWSDlqzcjyJ25dpLFAth+uAuOXv9HCN6qCNrhNHYAIYLZkya9R9mmKmNHcPpI4fgcqmZGRiuwGoIAwNxCQ9bEOAFhAwFAN5RQDB2O2wTAAAAAElFTkSuQmCC"
  },
  "thigh": {
    "anchor": [
      6,
      3
    ],
    "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA4AAAAVCAYAAAB2Wd+JAAAA2ElEQVR4nGNgwAOMNY3+45JjwacoNTODgWH6jP8MDAwMZ6+fY0SWY0TWmJqZwcDAwMCgoyWOYkB+biOcDTOACZdTZKRFUGyGGQoDTLic+eTpGxTN6ACnjcgA2ekwS4jSSJSN6AGDVyN6UKODK9dewtkEQ5WBARJAMDB7+gxMG4m1jSSNyADZSygaL1y+hlUDujMZGJDSKixlLFm5n4GBgYEhJtwRr+1YUw5MEy7/YTgVn03oUQbXiM0f+ABGArhy7SXcifhSEUp+ZGCABBI22/GmLnxFBdUAALYNThKxVLMcAAAAAElFTkSuQmCC"
  },
  "shin": {
    "anchor": [
      6,
      2
    ],
    "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA0AAAAVCAYAAACdbmSKAAAA3UlEQVR4nJWUsQqDMBRFT4pSaJfSpbgKDln1I/rN/QhdMwiuxUW6tFAs2EETU42N3inIO977Hi8RDMpk2uFRrgoBEOgP+32wXA283x9zNpXxSQCQRIcZUN5fqLpPk6tCBK5oSXwegaoBQF5CVN0CsPP14dImSA9iNaSjbXb6gXJVCPtPWmXVUN5fbshV7HXygapuzRD+QqudqkfHTT1HN0c/MKxRJtNOXkKgXyMN6tX66wQY4CqPi/F+VjuJDiTRYu3cSdXtYg9TmdB2X7am457Fs7fCvgqbtOYJWK0vQoRWBQeEaTMAAAAASUVORK5CYII="
  },
  "foot": {
    "anchor": [
      4,
      2
    ],
    "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAALCAYAAAB24g05AAAAs0lEQVR4nI1Suw6DIBQ9NBgTRhfDasLACn/RD+4fdMSVgcSpSePiaGJsQocKRpTqmbjnXs59EizQUnkcwNiWHPEBNDxkXUBwBvceo9P287+/AIBbSgjOIDiLdq6yjUAuSNbF9QpCVtFUuyAtlc8loSnhugGiqaLQHcDj+Vq8q0gYLtVS+bRU1w0be53JGAdt7I8hqUC6iRxsP8PYlpDQY1nuuslimj6xhXgkZ+tKcXZgl/EFFpk6wtjpDGgAAAAASUVORK5CYII="
  },
  "upper": {
    "anchor": [
      6,
      3
    ],
    "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA0AAAARCAYAAAAG/yacAAAAuklEQVR4nKVSsQrDIBB9kYDQrVDo1uJSyGr+/xPqWsgidSsImVrIZIdwYu4UGvpAUHx3997ddSgwDjahgfvDdXTPl3GwyRpdDXB+2QT2nHA9Hzbv5+sDa3QOBADFZd3MMR8O4in+MfkZk59F5VK64iZ/gahUVgRWTwCkp734L6g2I5JGIO+i5TWUfoS8EFPO3qoCFBvh/AJrNEJMCPGdyZeTnEZPWUgiJ3FpQl6NwKUBxZYD7Ybs3ZgqvhoKUubumCxsAAAAAElFTkSuQmCC"
  },
  "fore": {
    "anchor": [
      5,
      2
    ],
    "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAwAAAAQCAYAAAAiYZ4HAAAAnElEQVR4nGNkgAJjTaP/DHjA2evnGBkYGBhYkAWNFNmxKj53/yeczYIuKS/OhcJ/+PIbCp8JXYOaoiCGDUaK7HAnY2i4df89g5qiIFaNWJ0E04QLYNiADZy7/xMeSng1oHuYKBuQTYdrMNY0+o8eB9hMJ8oGdIASSo/e/Gd49OYrYQ0QN2I6i4GBgeHNZzw2MDCgphuCgFCKJQsAAENwM6AHj8g5AAAAAElFTkSuQmCC"
  },
  "hand": {
    "anchor": [
      4,
      4
    ],
    "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAsAAAAKCAYAAABi8KSDAAAAiklEQVR4nI2QMQ6DMAxFXxDq1CPAASJFDDAhVYw9eVcyVJHSPRyBiSWdjFIwUt9m6/v726Aw2D5rfaMJbu2dLa3M0ZtSXJcCwXUNgYWxnXI5VIur6xoAHs7yChGpffr8xhifUxbHkvBeAPZI1dUxlwcOts+nzAdXgApgjt5saVXXn5wFLdLxfX/zBY4dPgAt5G93AAAAAElFTkSuQmCC"
  },
  "rifle": {
    "anchor": [
      24,
      7
    ],
    "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEEAAAAPCAYAAAC7paJZAAABa0lEQVR4nO2WMUvDQBTH/4KhEOrSJRSdCkFucUhwEvwAzm4uOung1A/i5KCbi5ufwrX0hixHCbiGLi4NAekQh3LH5XpJXmIjHfJbEu5e7t77v8d7AXp6AOCgajNkQT4XvNLG5DS8zFlwRrYXPMJi/tnojl1zWLYRsiBnngMgyPV1iiiCR6TLn++O8chJpp2yFVDINkEzz4E/dhEnmdoTy3XlYak7bO1IXTVIv3aJTGjhYl2Aq4sTtR5/fW+emiA2ZqsB2YFhlpJtda6n962+M/l4ei2KYGbfn4xU4ADgT0bqXV8HisLMVgNQ+oHgEc6PfuCPXbLTcZJBLNd/qjadYZYqEVRPkAIAlkArAjcRPMLtww3eXt5rHamrLBttK6iKQmOMk8yanabOUgRoQ9NJRWVrOkghbIHXNUa49J5AOu+fsI5IUwDprJkJW8cuK1fz20UjN7ul0BglzHNKAy+jzY/VXtPFTO7p2X9+AVptlJKbXpByAAAAAElFTkSuQmCC"
  }
};const scratch=document.createElement("canvas");scratch.width=160;scratch.height=104;const c=scratch.getContext("2d"),imgs={};const pi=Math.PI,TAU=2*pi;let ready=false;function pt(x,y){return{x,y}}function add(a,b){return pt(a.x+b.x,a.y+b.y)}function rot(p,a){return pt(p.x*Math.cos(a)-p.y*Math.sin(a),p.x*Math.sin(a)+p.y*Math.cos(a))}function mix(a,b,k){return a+(b-a)*k}function mod(x,y){return ((x%y)+y)%y}
// The two-link solver computes joint location from shared proximal and distal points. No independent leg swinging.
function ik(a,b,L,M,sign){let dx=b.x-a.x,dy=b.y-a.y,raw=Math.hypot(dx,dy),D=Math.max(Math.abs(L-M)+.001,Math.min(raw,L+M-.001));let u=pt(dx/(raw||1),dy/(raw||1)),v=pt(u.y,-u.x),along=(L*L-M*M+D*D)/(2*D),height=Math.sqrt(Math.max(0,L*L-along*along));return {j:add(a,add(pt(u.x*along,u.y*along),pt(v.x*height*sign,v.y*height*sign))),end:add(a,pt(u.x*D,u.y*D)),err:Math.abs(raw-D)}}
function draw(n,p,a=0,far=false){let q=assets[n];c.save();c.translate(Math.round(p.x),Math.round(p.y));c.rotate(a);c.imageSmoothingEnabled=false;if(far)c.filter='brightness(76%) saturate(85%)';c.drawImage(imgs[n],-q.anchor[0],-q.anchor[1]);c.restore()}
function link(n,a,b,far=false){draw(n,a,Math.atan2(-(b.x-a.x),b.y-a.y),far)}
function walkFoot(q,range,lift,base,stance=.60){if(q<stance){return {p:pt(mix(range,-range,q/stance),base),ground:true}}let z=(q-stance)/(1-stance);return{p:pt(mix(-range,range,z*z*(3-2*z)),base-lift*Math.sin(pi*z)),ground:false}}
function rig(time,mode='walk',contact=null,held=false){let moving=mode==='walk'||mode==='run',run=mode==='run',cycle=run?.65:1.1,phase=mod(time/cycle,1),r=run?13:9,ground=89,base=82;
 let A=moving?walkFoot(phase,r,run?12:7,base,run?.44:.60):{p:pt(-4,base),ground:true};let B=moving?walkFoot(mod(phase+.5,1),r,run?12:7,base,run?.44:.60):{p:pt(5,base),ground:true};
 if(contact){for(let f of [A,B])f.p.y+=contact(f.p.x,f.ground);}
 if(mode==='seat'){let hip=pt(65,62),angle=.15,neck=add(hip,rot(pt(0,-27),angle)),shoulder=add(hip,rot(pt(3,-22),angle)),farShoulder=add(hip,rot(pt(6,-22),angle));let A={p:pt(20,85),ground:false},B={p:pt(18,84),ground:false},legA=ik(add(hip,pt(-2,0)),add(pt(65,0),A.p),16,16,1),legB=ik(add(hip,pt(2,0)),add(pt(65,0),B.p),16,16,1),weapon=pt(85,44),wa=0,grip=pt(85,44),grip2=pt(83,48),armA=ik(shoulder,grip,12,11,-1),armB=ik(farShoulder,grip2,12,11,-1);return{hip,neck,shoulder,farShoulder,angle,A,B,legA,legB,weapon,wa,grip,grip2,armA,armB,headAngle:0,tailAngle:.12,capeAngle:.15};}if(mode==='crawl'){let q=time*6;let hip=pt(65,75),neck=pt(87,72),shoulder=pt(82,74),farShoulder=pt(80,75),angle=1.42;let A={p:pt(-26+4*Math.sin(q),84),ground:true},B={p:pt(-23-4*Math.sin(q),84),ground:true},legA=ik(hip,add(pt(65,0),A.p),16,16,-1),legB=ik(hip,add(pt(65,0),B.p),16,16,-1),weapon=pt(96,82),wa=0,grip=pt(98+5*Math.sin(q),83),grip2=pt(98-5*Math.sin(q),83),armA=ik(shoulder,grip,12,11,-1),armB=ik(farShoulder,grip2,12,11,-1);return{hip,neck,shoulder,farShoulder,angle,A,B,legA,legB,weapon,wa,grip,grip2,armA,armB,headAngle:-.2,tailAngle:1.2,capeAngle:1.4}} let compression=moving?(run?1.8:1.2)*Math.cos(TAU*phase*2-.55):.4*Math.sin(TAU*time/2.6),drop=mode==='crouch'||mode==='seat'?17:0;
 let hip=pt(65+(moving?.9*Math.sin(TAU*phase):0),51+compression+drop+(run?1:0));let lean=run?.17:mode==='crouch'?.58:moving?.06+.045*Math.sin(TAU*phase):.025;
 // Lower the pelvis only as much as needed to keep planted endpoints reachable.
 for(const [f,x] of [[A,-2],[B,2]]){let dx=65+f.p.x-(hip.x+x);hip.y=Math.max(hip.y,f.p.y-Math.sqrt(Math.max(0,31.98**2-dx**2)));}
 let angle=lean,neck=add(hip,rot(pt(0,-27),angle)),shoulder=add(hip,rot(pt(3,-22),angle)),farShoulder=add(hip,rot(pt(6,-22),angle));
 const legA=ik(add(hip,pt(-2,0)),add(pt(65,0),A.p),16,16,1),legB=ik(add(hip,pt(2,0)),add(pt(65,0),B.p),16,16,1);
 let wa=held&&typeof aimAngle==='number'?aimAngle:.20;let weapon=held?add(shoulder,rot(pt(13+(recoil>0?-3*recoil:0),2),wa)):add(hip,rot(pt(9,-14),angle));let grip=held?weapon:add(shoulder,pt(moving?-7*Math.sin(TAU*phase):1,20)),grip2=held?add(weapon,rot(pt(13,0),wa)):add(farShoulder,pt(moving?7*Math.sin(TAU*phase):-2,20));let armA=ik(shoulder,grip,12,11,-1),armB=ik(farShoulder,grip2,12,11,-1);
 return {hip,neck,shoulder,farShoulder,angle,A,B,legA,legB,weapon,wa,grip,grip2,armA,armB,phase,moving,run,ground,cycle,range:r,headAngle:-angle*.45,tailAngle:moving?.12+.11*Math.sin(TAU*phase-1):.06*Math.sin(time*2),capeAngle:angle+(moving?.10+.07*Math.sin(TAU*phase-1.1):.025*Math.sin(time*2))}}

function render(time,mode,contact=null,held=false){let s=rig(time,mode,contact,held);c.clearRect(0,0,160,104);if(!ready)return scratch; let {hip,neck,shoulder,farShoulder,angle,legA,legB,armA,armB,A,B,weapon,wa,grip,grip2}=s,hA=add(hip,pt(-2,0)),hB=add(hip,pt(2,0));
 // back-to-front layer ordering; joint overlaps hide seams, separate boot feet preserve ground contact.
 draw('cape',add(hip,rot(pt(-4,-26),angle)),s.capeAngle,true);link('thigh',hB,legB.j,true);link('shin',legB.j,legB.end,true);draw('foot',legB.end,B.ground?0:-.18,true);draw('pelvis',hip,angle);link('thigh',hA,legA.j);link('shin',legA.j,legA.end);draw('foot',legA.end,A.ground?0:-.18);
 link('upper',farShoulder,armB.j,true);link('fore',armB.j,armB.end,true);draw('tail',add(neck,rot(pt(-6,-4),s.headAngle)),s.tailAngle);draw('torso',hip,angle);draw('head',neck,s.headAngle);link('upper',shoulder,armA.j);link('fore',armA.j,armA.end);if(held)draw('rifle',weapon,wa);draw('hand',armB.end,wa,true);draw('hand',armA.end,wa);
return scratch} Promise.all(Object.entries(assets).map(([n,o])=>new Promise((res,rej)=>{let i=new Image();i.onload=res;i.onerror=rej;i.src=o.src;imgs[n]=i}))).then(()=>ready=true);return {render,rig};})();
