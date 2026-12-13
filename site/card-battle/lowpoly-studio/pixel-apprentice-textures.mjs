export function makeTextures(expression="neutral"){
 const tex=(w,h,c)=>{let data=new Uint8ClampedArray(w*h*4);for(let i=0;i<data.length;i+=4)data.set([...c,255],i);return {width:w,height:h,data}};
 const rect=(t,x,y,w,h,c)=>{for(let j=Math.max(0,y);j<Math.min(y+h,t.height);j++)for(let i=Math.max(0,x);i<Math.min(x+w,t.width);i++)t.data.set([...c,255],(j*t.width+i)*4)};
 const face=tex(64,64,[241,200,166]),hair=tex(64,64,[66,49,43]),coat=tex(64,64,[62,91,100]);
 rect(face,0,50,64,14,[227,179,147]);rect(face,0,0,64,14,[228,181,150]);
 for(let i=0;i<64;i++){let x=Math.abs(i-31.5);if(x>24)rect(face,i,14,1,36,[230,184,153]);}
 const ink=[55,43,42],lash=[64,42,42],white=[245,231,206],iris=[57,111,105],irisDark=[33,75,73],glint=[193,229,210],blush=[222,149,126];
 for(const x of [13,37]){
  rect(face,x+2,25,9,2,[94,63,55]);rect(face,x,27,2,1,[94,63,55]);
  if(expression==="blink"){rect(face,x,34,13,2,ink);rect(face,x+2,36,9,1,lash)}
  else{rect(face,x+1,30,12,2,ink);rect(face,x,32,14,2,ink);rect(face,x+1,34,12,7,white);rect(face,x+3,33,8,8,irisDark);rect(face,x+4,36,6,5,iris);rect(face,x+4,33,3,3,glint);rect(face,x+9,38,2,2,[135,191,163]);rect(face,x+1,41,12,1,[152,96,83]);rect(face,x,32,2,3,lash);}
  rect(face,x+1,44,7,2,blush);
 }
 rect(face,31,42,2,2,[224,172,143]);
 if(expression==="smile"){rect(face,28,47,2,2,[137,79,69]);rect(face,30,49,5,2,[137,79,69]);rect(face,35,47,2,2,[137,79,69]);rect(face,31,48,4,1,[232,146,128])}
 else{rect(face,30,48,5,1,[139,86,77]);rect(face,31,49,3,1,[225,145,127])}
 // deliberate stepped highlights, following the hair's UV direction.
 for(let y=0;y<64;y++){let x=Math.round(13+(y-12)*.22);rect(hair,x,y,7,1,[80,58,47]);rect(hair,x+1,y,3,1,[99,73,55]);let a=47-Math.round(y*.19);rect(hair,a,y,5,1,[83,61,49]);if(y>38)rect(hair,0,y,64,1,[60,43,38]);}
 rect(coat,0,0,64,5,[44,68,76]);rect(coat,28,0,8,64,[43,64,69]);rect(coat,30,0,2,64,[113,134,131]);
 for(const y of [16,30,44,58]){rect(coat,33,y,3,3,[176,133,73]);rect(coat,33,y,2,1,[219,175,99])}
 rect(coat,9,22,12,3,[42,64,70]);rect(coat,43,22,12,3,[42,64,70]);rect(coat,10,25,10,10,[71,101,106]);rect(coat,44,25,10,10,[71,101,106]);rect(coat,0,59,64,5,[46,70,76]);
 return {"apprentice-face":face,"apprentice-hair":hair,"apprentice-coat":coat};
}
