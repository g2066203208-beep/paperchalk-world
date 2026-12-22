from pathlib import Path
import math, json, zipfile
import numpy as np
from PIL import Image, ImageDraw
ROOT=Path(__file__).resolve().parent
# XY cross-sections on an integer grid; Z=0 is the ground.
X,Y,Z=35,29,49
xx,yy=np.meshgrid(np.arange(X)-X//2,np.arange(Y)-Y//2)
V=np.zeros((Z,Y,X),np.uint8)
P=[(0,0,0),(58,43,36),(87,57,43),(125,84,60),(67,68,66),(105,105,96),(145,143,126),(42,35,29),(74,53,37),(101,73,47),(136,100,63),(168,128,79),(205,157,121),(232,185,145),(250,210,174),(103,86,65),(143,126,93),(184,161,117),(218,194,146),(237,218,175),(64,52,46),(54,76,87),(123,158,165),(226,229,210),(138,105,76),(178,140,81),(39,39,36),(75,80,65),(116,124,94)]
# Each function changes an actual horizontal sprite layer; no mesh required.
def ell(cx,cy,rx,ry):return ((xx-cx)/rx)**2+((yy-cy)/ry)**2<=1
def setm(z,mask,c): V[z][mask]=c
def box(x0,x1,y0,y1):return (xx>=x0)&(xx<=x1)&(yy>=y0)&(yy<=y1)
# Boots: generous toe box, heel and curved leather shaft.
for z in range(14):
 for s in (-1,1):
  cx=5*s
  if z<2: cy,rx,ry=-1.5,4.2,5.5
  elif z<5:cy,rx,ry=-1.6,4.1,5.2-(z-2)*.5
  else:cy,rx,ry=0,3.6+(z-5)*.05,3.4+(z-5)*.05
  m=ell(cx,cy,rx,ry);setm(z,m,1 if z<2 else 2)
  if z>=2:
   setm(z,m&(yy<=-1)&(xx<=cx+1),3)
   if z in (5,11,12):setm(z,m,1 if z==5 else 3)
   if z==11:setm(z,m&(xx==cx+s*3)&(yy<=0)&(yy>=-1),25)
# Trousers and hips, visible below the cloak.
for z in range(12,22):
 for s in (-1,1):
  cx=s*(5-(z-12)*.15);m=ell(cx,0,3.35+(z-12)*.13,3.1+(z-12)*.1);setm(z,m,5);setm(z,m&(yy<=-1)&(xx<cx+1),6)
 if z>=19:setm(z,ell(0,0,8.8,4.6),5)
# Cloak. Broad short cape, a diagonal fold and double-breasted front.
for z in range(17,33):
 k=(z-17)/15
 rx=12.3-2.8*k if z<30 else 10.0-(z-30)*2.0
 ry=6.2-.9*k if z<30 else 5.2-(z-30)*.65
 m=ell(0,0.2,rx,ry)
 setm(z,m,9)
 setm(z,m&(yy>=2),8)
 setm(z,m&(xx<=-rx*.28)&(yy<2),10)
 setm(z,m&(xx>=rx*.43)&(yy<2),8)
 # Vertical folds in cloth, kept sparse to avoid noise.
 for sx in [-1,1]:
  xfold=round(sx*(7.4-2.1*k));setm(z,m&(xx==xfold)&(yy< -1),8)
 if z in (17,18):setm(z,m,8)
 if z==19:setm(z,m&(xx<0)&(yy<0),10)
 # Front overlapping panel and buttons.
 seam=round(-1+(z-17)*.18)
 setm(z,m&(xx==seam)&(yy<=-3),7)
 if z in (22,23,27,28):setm(z,m&(xx==seam+2)&(yy<=-3),25 if z in (23,28) else 8)
# Gloves peek below the cape. Arms are restrained in a relaxed pose.
for z in range(15,23):
 for s in (-1,1):
  cx=s*(11.1 if z<19 else 10.9-(z-19)*.15);m=ell(cx,-.3,1.8,2.15)
  setm(z,m,27 if z<19 else 8);setm(z,m&(yy<-1)&(xx<cx+.5),28 if z<18 else 10)
# Collar, neck and high black lining.
for z in range(30,35):
 m=ell(0,0,5.4-(z-30)*.42,4.5-(z-30)*.35);setm(z,m,7 if z<33 else 12)
 if z<33:setm(z,m&(yy<0),26)
# Head, with tapered chin and fuller cranium. Hair is attached in cross sections.
for z in range(33,49):
 d=z-33
 rx=[4.8,6.2,7.3,8.1,8.6,9,9.2,9.4,9.5,9.4,9.3,9.1,8.7,8,6.8,4.5][d]
 ry=[4.2,5.0,5.6,6.0,6.4,6.6,6.8,6.9,7,7,6.9,6.7,6.4,6.0,5.2,3.8][d]
 m=ell(0,-.7,rx,ry)
 setm(z,m,13)
 setm(z,m&(xx<-2)&(yy<-1),14)
 setm(z,m&(xx>4),12)
 # Long hair wrapping around the back and temples, asymmetric fringe.
 hair=m&((yy>1.4)|((abs(xx)>rx*.76)&(yy>=-3))|(z>=45))
 hair|=m&(yy<0)&(z>=np.clip(42.5+.43*xx,39.2,46.0))
 hair|=m&(xx<=-5)&(xx>=-8)&(yy<-2)&(z>=37)
 hair|=m&(xx>=7)&(yy<-1)&(z>=38)
 setm(z,hair,17)
 setm(z,hair&(xx<-2)&(yy<2),18)
 setm(z,hair&(xx>4)&(yy>0),16)
 # Two restrained streaks follow the sweep of the hair.
 setm(z,hair&(abs(xx-(-4+(z-43)*.8))<.7)&(yy<-2)&(z>=42),19)
 setm(z,hair&(abs(xx-(4-(z-44)*.5))<.6)&(yy<-1)&(z>=44),18)
# Ears and slight face relief.
for z in range(38,42):
 for s in (-1,1):
  cx=8.4*s;m=ell(cx,-.4,1.5,2);setm(z,m,12);setm(z,m&(xx<cx+.1)&(yy<-1),13)
for z in (37,38):setm(z,ell(0,-7.0,1.25,1.2),14 if z==38 else 12)
# Eyes are inked on the nearest face surface, not hidden inside the head.
for z in (39,40,41):
 for s in (-1,1):
  for x in range(s*4-1,s*4+2):
   col=x+X//2; js=np.flatnonzero(V[z,:,col]);
   if len(js)==0:continue
   j=js.min();
   if V[z,j,col] not in (12,13,14):continue
   V[z,j,col]=20 if z==41 else (21 if z==40 and x==s*4 else 22 if z==39 and x==s*4 else 23 if z==39 else 20)
# Mouth, small and stern.
for x in (-1,0,1):
 col=x+X//2;js=np.flatnonzero(V[35,:,col]);
 if len(js):V[35,js.min(),col]=24
# Tied low ponytail, draping over back of cape. No hat or added props.
for z in range(26,43):
 k=(42-z)/16;cx=2.7+1.5*k;cy=6.1+5.4*k
 rx=3.9-2.3*k;ry=3.3-1.1*k
 m=ell(cx,cy,rx,ry);setm(z,m,17);setm(z,m&(xx<cx),18);setm(z,m&(xx>cx+1),16)
 if z in (39,40):setm(z,m,15)
# Render by exact orthographic ray sampling of the same XY layers.
palette=np.array(P,dtype=float)
def render(deg,size=(64,64),elev=17):
 W,H=size; a=math.radians(deg);e=math.radians(elev)
 right=np.array([math.cos(a),math.sin(a),0]);toward=np.array([math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)])
 up=np.cross(toward,right)
 U,Q=np.meshgrid(np.arange(W)-(W-1)/2,(H-1)/2-np.arange(H)); center=np.array([0,0,23.2]);p=center+U[:,:,None]*right+Q[:,:,None]*up
 hits=np.zeros((H,W),np.uint8);normal=np.zeros((H,W,3));coord=np.zeros((H,W,3),int);prev=None
 for t in np.arange(55,-55,-.28):
  q=np.floor(p+t*toward+.5).astype(int);xi=q[:,:,0]+X//2;yi=q[:,:,1]+Y//2;zi=q[:,:,2]
  ok=(xi>=0)&(xi<X)&(yi>=0)&(yi<Y)&(zi>=0)&(zi<Z)&(hits==0)
  c=np.zeros((H,W),np.uint8);c[ok]=V[zi[ok],yi[ok],xi[ok]];m=c>0
  if m.any():
   hits[m]=c[m];coord[m]=q[m]
   if prev is not None:
    n=prev-q;ax=np.argmax(np.abs(n),axis=-1);temp=np.zeros_like(normal);rr,cc=np.where(m);temp[rr,cc,ax[m]]=np.sign(n[rr,cc,ax[m]]);normal[m]=temp[m]
  prev=q
 mask=hits>0; light=np.array([-.42,-.55,.72]);light=light/np.linalg.norm(light);shade=.83+.26*np.maximum(0,normal@light)
 # Modest contact shadow and directional side shading, no anti-aliasing.
 shade*=np.where(coord[:,:,2]<2,.83,1)
 color=np.clip(palette[hits]*shade[:,:,None],0,255).astype(np.uint8)
 out=np.zeros((H,W,4),np.uint8);out[mask,:3]=color[mask];out[mask,3]=255
 # One-pixel contour only around the silhouette, not around individual voxels.
 padded=np.pad(mask,1);near=padded[1:-1,:-2]|padded[1:-1,2:]|padded[:-2,1:-1]|padded[2:,1:-1]
 out[near&~mask]=[38,31,28,255]
 return Image.fromarray(out,'RGBA')
# Horizontal slice atlas: bottom to top, 8 columns.
atlas=Image.new('RGBA',(X*7,Y*7))
for z in range(Z):
 pix=np.zeros((Y,X,4),np.uint8);m=V[z]>0;pix[m,:3]=palette[V[z][m]].astype(np.uint8);pix[m,3]=255
 atlas.paste(Image.fromarray(pix),(z%7*X,z//7*Y))
atlas.save(ROOT/'hunter_layers.png')
frames=[render(a) for a in range(0,360,15)]
sheet=Image.new('RGBA',(64*8,64))
for i,a in enumerate(range(0,360,45)):sheet.paste(render(a),(i*64,0))
sheet.save(ROOT/'hunter_8directions.png')
render(25).save(ROOT/'hunter_sprite.png')
# A second renderer uses ONLY 2D slice transforms and draw calls, like a game SpriteStack.
# The source atlas is enough: the ray caster and voxel face normals are not used here.
def stack_render(deg):
 a=math.radians(deg);c=math.cos(a);s=math.sin(a);e=.43;scale_z=.90
 result=Image.new('RGBA',(64,64));cx=31.5;ground=54
 for z in range(Z):
  tile=atlas.crop((z%7*X,z//7*Y,(z%7+1)*X,(z//7+1)*Y));cy=ground-z*scale_z
  # Screen X = c*x+s*y; screen Y = e*(-s*x+c*y) - z*scale_z.
  coeff=(c,-s/e,X//2-c*cx+s*cy/e,s,c/e,Y//2-s*cx-c*cy/e)
  layer=tile.transform((64,64),Image.Transform.AFFINE,coeff,Image.Resampling.NEAREST)
  result.alpha_composite(layer)
 arr=np.array(result);mask=arr[:,:,3]>0;padded=np.pad(mask,1);near=padded[1:-1,:-2]|padded[1:-1,2:]|padded[:-2,1:-1]|padded[2:,1:-1]
 arr[near&~mask]=[38,31,28,255]
 return Image.fromarray(arr,'RGBA')
# Neutral pixel backdrop allows inspection of the true silhouette.
def display_sprite(im,scale=6):
 bg=Image.new('RGBA',im.size,(212,203,181,255));d=ImageDraw.Draw(bg);d.ellipse((15,54,49,61),fill=(169,156,135,255));bg.alpha_composite(im);return bg.convert('RGB').resize((im.width*scale,im.height*scale),Image.Resampling.NEAREST)
turn=[display_sprite(im) for im in frames];turn[0].save(ROOT/'hunter_rotation.gif',save_all=True,append_images=turn[1:],duration=105,loop=0,optimize=True)
stackframes=[display_sprite(stack_render(a)) for a in range(0,360,15)]
stackframes[0].save(ROOT/'hunter_stack_rotation.gif',save_all=True,append_images=stackframes[1:],duration=105,loop=0,optimize=True)
stack_render(25).save(ROOT/'hunter_stack_sprite.png')
# Four view preview.
preview=Image.new('RGB',(4*64*4,64*4),(212,203,181))
for i,a in enumerate((0,45,90,180)):preview.paste(display_sprite(render(a),4),(i*256,0))
preview.save(ROOT/'hunter_preview.png')
# Actual slice inspection: every 4th layer in ascending height.
lay=Image.new('RGB',(7*X*3,2*Y*3),(212,203,181));
for i,z in enumerate(range(0,Z,4)):
 im=atlas.crop((z%7*X,z//7*Y,(z%7+1)*X,(z//7+1)*Y));bg=Image.new('RGBA',im.size,(212,203,181,255));bg.alpha_composite(im);lay.paste(bg.convert('RGB').resize((X*3,Y*3),Image.Resampling.NEAREST),(i%7*X*3,i//7*Y*3))
lay.save(ROOT/'layers_preview.png')
meta={'kind':'sprite_stacking','slice_size':[X,Y],'layers':Z,'atlas_grid':[7,7],'layer_order':'bottom to top, row-major','origin':[X//2,Y//2,0],'world_units_per_layer':1,'character':'hunter marksman inspired prototype','sprite_size':[64,64],'direction_sheet_angles':[0,45,90,135,180,225,270,315],'note':'Original hand-authored Python layer shapes; not a reconstruction of the reference portrait. No rig or walk animation yet.'}
(ROOT/'hunter_layers.json').write_text(json.dumps(meta,indent=2),encoding='utf8')
assert np.all(np.any(V!=0,axis=(1,2))) and len(frames)==24
with zipfile.ZipFile(ROOT.parent/'hunter_sprite_stack.zip','w',zipfile.ZIP_DEFLATED) as z:
 for f in ['build_sprite.py','hunter_layers.png','hunter_layers.json','hunter_8directions.png','hunter_sprite.png','hunter_rotation.gif','hunter_stack_rotation.gif','hunter_stack_sprite.png','hunter_preview.png','layers_preview.png']:z.write(ROOT/f,f)
print('PASS',V.shape,'filled pixels',int(np.count_nonzero(V)), 'render',frames[0].size)
