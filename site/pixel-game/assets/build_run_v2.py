from pathlib import Path
import math, json, zipfile
import numpy as np
from PIL import Image, ImageDraw
ROOT=Path(__file__).resolve().parent
# Read the actual previous 49-layer atlas. All body colors come from the approved prototype.
A=np.asarray(Image.open(ROOT/'hunter_layers.png').convert('RGBA'))
X,Y,Z=35,29,49
V=np.stack([A[(z//7)*Y:(z//7+1)*Y,(z%7)*X:(z%7+1)*X] for z in range(Z)])
# Expanded animation volume: world coordinates x=-24..24, y=-30..30, z=0..55.
SX,SY,SZ=49,61,56
OX,OY=SX//2,SY//2
zz,yy,xx=np.indices((Z,Y,X))
xyz=np.stack([xx-X//2,yy-Y//2,zz],axis=-1)
solid=V[...,3]>0
pal=np.array([(0,0,0),(58,43,36),(87,57,43),(125,84,60),(67,68,66),(105,105,96),(145,143,126),(42,35,29),(74,53,37),(101,73,47),(136,100,63),(168,128,79),(205,157,121),(232,185,145),(250,210,174),(103,86,65),(143,126,93),(184,161,117),(218,194,146),(237,218,175),(64,52,46),(54,76,87),(123,158,165),(226,229,210),(138,105,76),(178,140,81),(39,39,36),(75,80,65),(116,124,94)],np.uint8)
def rgba(c):return np.array([*pal[c],255],np.uint8)
def rot_x(a):
 c,s=np.cos(a),np.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def segment(mask):return xyz[mask&solid].astype(float),V[mask&solid]
# The array indices are NOT centered world coordinates. Segment masks must use xyz.
wx,wy,wz=np.moveaxis(xyz,-1,0)
leg_mask=(wz<17)&(np.abs(wx)<=9)
# Remove the original hanging glove voxels, not the cape itself.
glove_mask=(wz>=15)&(wz<=22)&(np.abs(wx)>=9)&(np.abs(wy)<=3)&((V[...,0]==75)|(V[...,0]==116))
body=segment(~(leg_mask|glove_mask))
legs={};gloves={}
for side in [-1,1]:
 m=(wx*side>0)&leg_mask
 legs[side]=[segment(m&(wz>=10)),segment(m&(wz>=4)&(wz<=12)),segment(m&(wz<=5))]
 gloves[side]=segment(glove_mask&(wx*side>0))
assert all(len(v[0])>25 for a in legs.values() for v in a)
assert not np.any((wz<15)&solid&~leg_mask), 'Unexpected stationary leg pixels'
# Voxel splats are inverse sampled by rotation in a bounded box. This keeps a continuous, non-stretching voxel silhouette.
def stamp(out,part,R=np.eye(3),src=(0,0,0),dst=(0,0,0)):
 pts,colors=part
 if len(pts)==0:return
 src=np.asarray(src);dst=np.asarray(dst)
 p=(pts-src)@R.T+dst
 lo=np.maximum(np.floor(p.min(0)-1).astype(int),[-OX,-OY,0]);hi=np.minimum(np.ceil(p.max(0)+1).astype(int),[OX,OY,SZ-1])
 if np.any(hi<lo):return
 z,y,x=np.mgrid[lo[2]:hi[2]+1,lo[1]:hi[1]+1,lo[0]:hi[0]+1];q=np.stack([x,y,z],axis=-1)
 old=np.rint((q-dst)@R+src).astype(int)
 mn=pts.min(0).astype(int);mx=pts.max(0).astype(int);sz=mx-mn+1
 vol=np.zeros((sz[2],sz[1],sz[0],4),np.uint8);i=pts.astype(int)-mn;vol[i[:,2],i[:,1],i[:,0]]=colors
 old-=mn;good=np.all((old>=0)&(old<sz),axis=-1);val=np.zeros(q.shape[:-1]+(4,),np.uint8);i=old[good];val[good]=vol[i[:,2],i[:,1],i[:,0]];m=val[...,3]>0
 out[z[m],y[m]+OY,x[m]+OX]=val[m]

def capsule(out,a,b,r,c,highlight=None):
 a=np.array(a);b=np.array(b);lo=np.maximum(np.floor(np.minimum(a,b)-r).astype(int),[-OX,-OY,0]);hi=np.minimum(np.ceil(np.maximum(a,b)+r).astype(int),[OX,OY,SZ-1]);
 z,y,x=np.mgrid[lo[2]:hi[2]+1,lo[1]:hi[1]+1,lo[0]:hi[0]+1];q=np.stack([x,y,z],axis=-1);v=b-a;t=np.clip(np.sum((q-a)*v,axis=-1)/max(.001,v@v),0,1);d=q-(a+t[...,None]*v);m=np.sum(d*d,axis=-1)<=r*r
 out[z[m],y[m]+OY,x[m]+OX]=rgba(c)
 if highlight is not None:
  k=m&(d[...,0]<-.25);out[z[k],y[k]+OY,x[k]+OX]=rgba(highlight)

def solve_leg(hip,ankle,l1=9,l2=8):
 # IK in the sagittal plane; knee bends forward, never backward.
 delta=np.array([ankle[1]-hip[1],ankle[2]-hip[2]]);dist=np.linalg.norm(delta);d=np.clip(dist,abs(l1-l2)+.01,l1+l2-.02);u=delta/max(dist,.001);v=np.array([u[1],-u[0]])
 along=(l1*l1-l2*l2+d*d)/(2*d);height=np.sqrt(max(0,l1*l1-along*along));k=hip[1:]+u*along+v*height
 end=hip[1:]+u*d;return np.array([hip[0],*k]),np.array([hip[0],*end])

def bone_angle(a,b):
 d=b-a;return math.atan2(d[1],-d[2])

def smooth(t):return t*t*(3-2*t)

def pose(phase):
 u=(phase/(2*math.pi))%1
 # Short ground contact followed by a long recovery, with two brief airborne phases.
 wave=.5-.5*math.cos(phase*2)
 pelvis_z=17.2+1.7*wave
 pivot=np.array([0,0,19.0]);dst=np.array([0,0,pelvis_z]);lean=rot_x(math.radians(17))
 out=np.zeros((SZ,SY,SX,4),np.uint8);diagnostics=[]
 for side in [-1,1]:
  q=(u+(0 if side==-1 else .5))%1
  hip=np.array([side*5,0,pelvis_z]);
  if q<.43:
   a=q/.43;y=-8.0+16.8*a;pitch=0;z=3.0
  else:
   a=(q-.43)/.57
   # Toe leaves the ground behind the hip, then swings forward with a bent knee.
   y=8.8-16.8*smooth(a);z=3+8.2*math.sin(math.pi*a)**1.2;pitch=math.radians(38*math.sin(2*math.pi*a))
  ankle=np.array([side*5,y,z]);knee,ankle=solve_leg(hip,ankle,8.5,8.5)
  # Correct masks retain only a single pair of legs. No original static lower body survives.
  capsule(out,hip,knee,2.65,5,6)
  capsule(out,knee,ankle,2.65,2,3)
  stamp(out,legs[side][0],rot_x(bone_angle(hip,knee)),[side*5,0,19],hip)
  stamp(out,legs[side][1],rot_x(bone_angle(knee,ankle)),[side*5,0,11],knee)
  stamp(out,legs[side][2],rot_x(pitch),[side*5,0,3],ankle)
  diagnostics.append((hip,knee,ankle,q))
 # Independent bent arms. Shoulders are carried by the original torso transform.
 for side in [-1,1]:
  q=(u+(0 if side==-1 else .5))%1; swing=math.cos(2*math.pi*(q-.11))
  shoulder=(np.array([side*8.2,0,28])-pivot)@lean.T+dst
  theta=math.radians(10+47*swing)
  elbow=shoulder+np.array([side*1.5,7.7*math.sin(theta),-7.7*math.cos(theta)])
  beta=theta-math.radians(78)
  hand=elbow+np.array([side*.3,6.3*math.sin(beta),-6.3*math.cos(beta)])
  capsule(out,shoulder,elbow,2.05,9,10);capsule(out,elbow,hand,1.9,8,9)
  capsule(out,hand,hand+[0,-.8,-.4],1.85,27,28)
 stamp(out,body,lean,pivot,dst)
 return out,diagnostics

def render_stack(volume,angle=55):
 # Actual 2D sprite stacking from animated horizontal RGBA slices; nearest-neighbor only.
 a=math.radians(angle);c,s=math.cos(a),math.sin(a);e=.43;sz=.90
 W,H=80,72;cx=39.5;ground=60
 out=Image.new('RGBA',(W,H))
 for z in range(SZ):
  if not volume[z,:,:,3].any():continue
  cy=ground-z*sz;tile=Image.fromarray(volume[z],'RGBA')
  coeff=(c,-s/e,OX-c*cx+s*cy/e,s,c/e,OY-s*cx-c*cy/e)
  layer=tile.transform((W,H),Image.Transform.AFFINE,coeff,Image.Resampling.NEAREST);out.alpha_composite(layer)
 arr=np.array(out);mask=arr[...,3]>0;p=np.pad(mask,1);near=p[1:-1,:-2]|p[1:-1,2:]|p[:-2,1:-1]|p[2:,1:-1];arr[near&~mask]=[38,31,28,255]
 return Image.fromarray(arr)

def showcase(sprite,scale=5):
 bg=Image.new('RGBA',sprite.size,(212,203,181,255));d=ImageDraw.Draw(bg);d.ellipse((23,58,56,64),fill=(169,156,135,255));bg.alpha_composite(sprite);return bg.convert('RGB').resize((sprite.width*scale,sprite.height*scale),Image.Resampling.NEAREST)


if __name__=='__main__':
 N=20;poses=[pose(2*math.pi*i/N) for i in range(N)]
 frames=[];side=[]
 for v,_ in poses:
  panel=Image.new('RGB',(240,72),(212,203,181))
  for j,a in enumerate([0,45,90]):panel.paste(showcase(render_stack(v,a),1),(j*80,0))
  frames.append(panel.resize((960,288),Image.Resampling.NEAREST));side.append(showcase(render_stack(v,90),6))
 for fn,fr in [('hunter_run_v2.gif',frames),('hunter_run_v2_side.gif',side)]:
  fr[0].save(ROOT/fn,save_all=True,append_images=fr[1:],duration=45,loop=0,disposal=2)
 prev=Image.new('RGB',(80*5*3,72*2*3),(212,203,181))
 for i in range(10):prev.paste(showcase(render_stack(poses[i*2][0],90),3),((i%5)*240,(i//5)*216))
 prev.save(ROOT/'hunter_run_v2_preview.png')
 for v,ds in poses:
  for hip,knee,ankle,_ in ds:
   assert abs(np.linalg.norm(hip-knee)-8.5)<1e-6 and abs(np.linalg.norm(knee-ankle)-8.5)<1e-6
 for i,(v,_) in enumerate(poses):
  atlas=Image.new('RGBA',(SX*7,SY*8))
  for z in range(SZ):atlas.paste(Image.fromarray(v[z]),((z%7)*SX,(z//7)*SY))
  atlas.save(ROOT/f'run_v2_layers_{i:02}.png')
 with zipfile.ZipFile(ROOT.parent/'hunter_run_v2.zip','w',zipfile.ZIP_DEFLATED) as f:
  for p in [ROOT/'build_run_v2.py',ROOT/'hunter_layers.png',ROOT/'hunter_run_v2.gif',ROOT/'hunter_run_v2_side.gif',*sorted(ROOT.glob('run_v2_layers_*.png'))]:f.write(p,p.name)
 print('PASS actual segment lengths, 20 frames, no stationary lower body')
