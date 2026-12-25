"""Reference-based minimal cowgirl. Actual editable polygon geometry, no textures.
Python standard library only. +Z up, -Y front, X bilateral symmetry.
"""
from pathlib import Path
import math, json, struct, hashlib, collections
ROOT=Path(__file__).resolve().parent
TAU=2*math.pi
class Mesh:
    def __init__(self,name): self.name=name;self.v=[];self.f=[]
    def vertex(self,p):self.v.append(tuple(round(float(a),7) for a in p));return len(self.v)-1
    def ring(self,points):return [self.vertex(p) for p in points]
    def bridge(self,a,b,skip=()):
        assert len(a)==len(b)
        for i in range(len(a)):
            if i not in skip:self.f.append([a[i],a[(i+1)%len(a)],b[(i+1)%len(a)],b[i]])
    def cap(self,r):
        # Convex even loops: quad fan, no center star and no n-gon.
        assert len(r)%2==0
        for i in range(1,len(r)-2,2):self.f.append([r[0],r[i],r[i+1],r[i+2]])
    def ellipse(self,rx,ry,z,n=12,cx=0,cy=0):
        return self.ring([(cx+rx*math.sin(i*TAU/n),cy-ry*math.cos(i*TAU/n),z) for i in range(n)])
    def orient(self):
        uses=collections.defaultdict(list)
        for i,f in enumerate(self.f):
            for a,b in zip(f,f[1:]+f[:1]):uses[tuple(sorted((a,b)))].append((i,a,b))
        assert all(len(a)==2 for a in uses.values()), (self.name,[(k,len(v))for k,v in uses.items()if len(v)!=2])
        flips={}; components=0
        for start in range(len(self.f)):
            if start in flips:continue
            components+=1;flips[start]=False;queue=[start]
            while queue:
                i=queue.pop()
                f=self.f[i]
                for a,b in zip(f,f[1:]+f[:1]):
                    for j,c,d in uses[tuple(sorted((a,b)))]:
                        if j==i:continue
                        want=flips[i] ^ (a==c)
                        if j in flips:assert flips[j]==want, 'non-orientable'
                        else:flips[j]=want;queue.append(j)
        self.f=[list(reversed(f))if flips[i]else f for i,f in enumerate(self.f)]
        volume=self.volume()
        if volume<0:self.f=[list(reversed(f)) for f in self.f]
        assert components==1,(self.name,components)
        assert self.volume()>1e-8
        return self
    def triangles(self):
        return [(f[0],f[i],f[i+1]) for f in self.f for i in range(1,len(f)-1)]
    def volume(self):
        return sum(dot(self.v[a],cross(self.v[b],self.v[c])) for a,b,c in self.triangles())/6
    def data(self):return {'name':self.name,'vertices':self.v,'faces':self.f}
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def unit(v):
    l=math.sqrt(dot(v,v));return tuple(x/l for x in v)
def make_body():
    m=Mesh('Body_Continuous')
    # Shaped hip, waist, underarm and shoulder loops: not concatenated primitives.
    specs=[(.225,.126,.465),(.195,.114,.565),(.205,.122,.735),(.219,.128,.855)]
    loops=[m.ellipse(*a) for a in specs]
    for a,b in zip(loops[:-2],loops[1:-1]):m.bridge(a,b)
    m.bridge(loops[2],loops[3],skip=(2,3,8,9))
    # True shared-vertex shoulder sockets, each continuing into six-sided arms.
    under,upper=loops[2:4]
    for side in (1,-1):
        ids=[2,3,4] if side==1 else [10,9,8]
        boundary=[under[i] for i in ids]+[upper[i] for i in reversed(ids)]
        yz=[(-.866,-.5),(0,-1),(.866,-.5),(.866,.5),(0,1),(-.866,.5)]
        prev=boundary
        for x,z,ry,rz in [(.285,.798,.071,.074),(.405,.795,.061,.061),(.596,.795,.041,.044),(.649,.795,.052,.036),(.765,.795,.039,.027)]:
            r=m.ring([(side*x,ny*ry,z+nz*rz)for ny,nz in yz]);m.bridge(prev,r);prev=r
        m.cap(prev)
    # Neck is welded to shoulders and the closed blank head, not a hidden cylinder.
    prev=loops[-1]
    for rx,ry,z,cy in [(.083,.068,.91,0),(.195,.155,.988,-.012),(.324,.255,1.065,-.018),(.404,.305,1.27,0),(.367,.292,1.49,.015),(.23,.215,1.585,.022)]:
        r=m.ellipse(rx,ry,z,cy=cy);m.bridge(prev,r);prev=r
    m.cap(prev)
    # Split the pelvis into two leg loops with a shared crotch seam.
    crotch=m.vertex((0,0,.365));hip=loops[0]
    for side in (1,-1):
        boundary=([hip[i]for i in range(7)]if side==1 else [hip[i%12]for i in range(12,5,-1)])+[crotch]
        prev=boundary
        for cx,cy,z,rx,ry in [(.14,0,.272,.091,.087),(.143,0,.23,.117,.108),(.143,-.018,.08,.110,.122),(.145,-.061,.035,.133,.166),(.145,-.057,0,.120,.153)]:
            points=[]
            for i in range(8):
                t=math.radians(-135+i*45);points.append((side*(cx+rx*math.cos(t)),cy+ry*math.sin(t),z))
            r=m.ring(points);m.bridge(prev,r);prev=r
        m.cap(prev)
    return m.orient()
def make_hair():
    m=Mesh('Hair_Mass')
    # Only the broad hair envelope. No individual strands or braid engraving.
    n=12
    boundary=[]
    zprofile=[1.365,1.35,1.19,1.14,1.07,1.035,1.035,1.035,1.07,1.14,1.19,1.35]
    for i in range(n):
        t=i*TAU/n
        x=.446*math.sin(t);y=.333*-math.cos(t)
        if i in (2,10):x*=1.10
        boundary.append((x,y,zprofile[i]))
    low=m.ring(boundary);mid=m.ellipse(.43,.333,1.495,n,cy=.012);top=m.ellipse(.29,.249,1.637,n,cy=.022)
    m.bridge(low,mid);m.bridge(mid,top);m.cap(top)
    ilow=m.ring([(x*.965,y*.965,z+.008)for x,y,z in boundary]);imid=m.ellipse(.415,.318,1.495,n,cy=.012);itop=m.ellipse(.277,.236,1.624,n,cy=.022)
    m.bridge(low,ilow);m.bridge(ilow,imid);m.bridge(imid,itop);m.cap(itop)
    return m.orient()
def make_hat():
    m=Mesh('Hat_Hollow_BrimAndCrown');n=12
    def ring(rx,ry,z,curve=0,top=False):
        pts=[]
        for i in range(n):
            t=i*TAU/n;s,c=math.sin(t),math.cos(t)
            zz=z+curve*abs(s)**2+.012*c
            if top:zz-=.035*(1-abs(s))
            pts.append((rx*s,-ry*c,zz))
        return m.ring(pts)
    innerbase=ring(.382,.303,1.661)
    rings=[innerbase,ring(.433,.354,1.653),ring(.849,.603,1.646,.15),ring(.849,.603,1.675,.15),ring(.433,.354,1.684),ring(.327,.269,2.0,top=True)]
    for a,b in zip(rings[:-1],rings[1:]):m.bridge(a,b)
    m.cap(rings[-1]);itop=ring(.302,.244,1.960,top=True)
    m.bridge(innerbase,itop);m.cap(itop)
    return m.orient()
def make_tail(side):
    m=Mesh('Hair_Tie_Mass_'+('L' if side>0 else 'R'))
    prev=None
    for x,y,z,rx,ry in [(.292,.218,1.105,.069,.073),(.388,.228,.985,.082,.074),(.445,.23,.914,.031,.034)]:
        r=m.ellipse(rx,ry,z,n=6,cx=side*x,cy=y)
        if prev is None:m.cap(r)
        else:m.bridge(prev,r)
        prev=r
    m.cap(prev);return m.orient()
def build():return [make_body(),make_hair(),make_hat(),make_tail(1),make_tail(-1)]
def audit(meshes):
    records=[]
    for m in meshes:
        area=[]
        for a,b,c in m.triangles():
            v=cross(sub(m.v[b],m.v[a]),sub(m.v[c],m.v[a]));area.append(math.sqrt(dot(v,v))/2)
        assert min(area)>1e-8,(m.name,min(area))
        edge=collections.Counter(tuple(sorted((a,b)))for f in m.f for a,b in zip(f,f[1:]+f[:1]))
        assert all(n==2 for n in edge.values())
        records.append(dict(name=m.name,vertices=len(m.v),quads=sum(len(f)==4 for f in m.f),triangles=len(m.triangles()),boundary_edges=0,nonmanifold_edges=0,components=1,euler=len(m.v)-len(edge)+len(m.f),volume=round(m.volume(),6),minimum_triangle_area=min(area)))
    allv=[v for m in meshes for v in m.v];rounded=set(tuple(round(x,6) for x in v)for v in allv)
    symmetry=max(min(sum((a-b)**2 for a,b in zip((-x,y,z),q))for q in allv)**.5 for x,y,z in allv)
    assert symmetry<1e-5,symmetry
    return dict(objects=records,vertices=sum(r['vertices']for r in records),quads=sum(r['quads']for r in records),triangles=sum(r['triangles']for r in records),materials=1,textures=0,uv_layers=0,color_attributes=0,subdivision=False,decimate=False,flat_shading=True,symmetry_max_error=symmetry,bounds=[[min(v[i]for v in allv)for i in range(3)],[max(v[i]for v in allv)for i in range(3)]],rigged=False,reference_note='Single supplied 16-panel cowgirl image. Front / side / back used for proportions; perspective panels used only for shape checks. Not a calibrated multi-view reconstruction.',limits=['No facial details, fingers, embroidery, buckles or holsters.','Static blockout; no rig or animation-deformation validation.','Manifold checks are per module. Hair and its tie masses are fitted accessory pieces, not a Boolean union.'])
def write_obj(meshes,path):
    lines=['# Editable quad source, Z-up, -Y forward. Uniform matte white.','mtllib cowgirl_white.mtl'];off=1
    for m in meshes:
        lines+=['o '+m.name,'usemtl White_Clay','s off']
        lines+=['v %.7f %.7f %.7f'%v for v in m.v]
        lines+=['f '+' '.join(str(i+off)for i in f)for f in m.f];off+=len(m.v)
    path.write_text('\n'.join(lines)+'\n')
    (path.parent/'cowgirl_white.mtl').write_text('newmtl White_Clay\nKd 0.82 0.82 0.82\nKa 0.18 0.18 0.18\nKs 0.0 0.0 0.0\nNs 1\nd 1\nillum 2\n')
def write_glb(meshes,path):
    data=bytearray();views=[];access=[];out=[]
    def add(vals,kind,ct,target):
        while len(data)%4:data.append(0)
        start=len(data);flat=[x for a in vals for x in a]if kind=='VEC3'else vals
        data.extend(struct.pack('<'+('f'if ct==5126 else'I')*len(flat),*flat));vi=len(views);views.append(dict(buffer=0,byteOffset=start,byteLength=len(data)-start,target=target))
        a=dict(bufferView=vi,componentType=ct,count=len(vals),type=kind)
        if kind=='VEC3':a.update(min=[min(p[i]for p in vals)for i in range(3)],max=[max(p[i]for p in vals)for i in range(3)])
        access.append(a);return len(access)-1
    for m in meshes:
        pos=[];norm=[];idx=[]
        # Flat per-source-face normals, not artificially smooth cylinder normals.
        for f in m.f:
            pts=[m.v[i]for i in f];normal=unit(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])))
            off=len(pos);pos.extend([(x,z,-y)for x,y,z in pts]);nx,ny,nz=normal;norm.extend([(nx,nz,-ny)]*len(f));idx.extend(k for i in range(1,len(f)-1)for k in (off,off+i,off+i+1))
        pa=add(pos,'VEC3',5126,34962);na=add(norm,'VEC3',5126,34962);ia=add(idx,'SCALAR',5125,34963)
        out.append(dict(name=m.name,primitives=[dict(attributes={'POSITION':pa,'NORMAL':na},indices=ia,material=0,mode=4)]))
    doc=dict(asset={'version':'2.0','generator':'Cowgirl white blockout / explicit polygon construction'},scene=0,scenes=[{'nodes':list(range(len(meshes)))}],nodes=[{'name':m.name,'mesh':i}for i,m in enumerate(meshes)],meshes=out,materials=[{'name':'White_Clay','pbrMetallicRoughness':{'baseColorFactor':[.82,.82,.82,1],'metallicFactor':0,'roughnessFactor':.91},'doubleSided':False}],buffers=[{'byteLength':len(data)}],bufferViews=views,accessors=access)
    j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*((-len(j))%4);data+=b'\0'*((-len(data))%4)
    path.write_bytes(struct.pack('<III',0x46546c67,2,12+8+len(j)+8+len(data))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(data),0x004e4942)+data)
def main():
    meshes=build();report=audit(meshes);(ROOT/'mesh.json').write_text(json.dumps({'version':1,'axis':'Z up; -Y front','meshes':[m.data()for m in meshes]},separators=(',',':')))
    (ROOT/'audit.json').write_text(json.dumps(report,indent=2));write_obj(meshes,ROOT/'cowgirl_white.obj');write_glb(meshes,ROOT/'cowgirl_white.glb');print(json.dumps(report,indent=2))
if __name__=='__main__':main()
