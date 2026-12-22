"""Extract reusable articulated sprites from the approved turnaround, without redrawing."""
from PIL import Image, ImageDraw
import numpy as np, json, pathlib, sys
root=pathlib.Path(__file__).resolve().parent
src=Image.open(sys.argv[1] if len(sys.argv)>1 else root/'turnaround.webp').convert('RGB')
views={'front':src.crop((85,60,478,610)), 'side':src.crop((485,63,770,605)), 'back':src.crop((755,60,1125,610))}
parts={}; imgs={}
# Coordinates relative to the three original views; joint overlap is intentional.
def part(view,name,poly,pivot):
    im=views[view]; a=np.asarray(im).astype(float)
    hi=a.max(2); lo=a.min(2); chroma=hi-lo
    # The sheet is white with neutral dashed guides; preserve cream cloth and warm highlights.
    mat=np.clip((chroma-8)/12,0,1)
    mat=np.maximum(mat,np.clip((195-lo)/30,0,1))
    mask=Image.new('L',im.size); ImageDraw.Draw(mask).polygon(poly,fill=255)
    alpha=(mat*np.asarray(mask)).astype('uint8')
    rgba=np.dstack([np.asarray(im),alpha]); p=Image.fromarray(rgba,'RGBA'); bbox=p.getbbox()
    if not bbox: raise ValueError((view,name))
    p=p.crop(bbox); key=view+'_'+name
    imgs[key]=p; parts[key]={'offset':[bbox[0]-pivot[0],bbox[1]-pivot[1]],'pivot':pivot}
# Front: retain original head, hair, fringe, clothing, belt and holster artwork.
for v,cx in [('front',197),('back',191)]:
    d=cx-197
    def pp(name,poly,pivot):part(v,name,[(x+d,y) for x,y in poly],[pivot[0]+d,pivot[1]])
    pp('head',[(43,0),(350,0),(350,181),(318,206),(75,206),(43,181)],(197,199))
    pp('torso',[(148,198),(246,198),(255,218),(244,252),(244,273),(230,278),(228,294),(164,294),(162,276),(148,271),(155,245),(144,218)],(197,294))
    pp('hips',[(145,285),(248,285),(250,301),(244,326),(249,349),(214,353),(196,342),(178,353),(144,348),(147,324),(141,306)],(197,337))
    pp('holsterL',[(110,301),(143,291),(149,305),(148,388),(109,396),(105,321)],(146,303))
    pp('holsterR',[(250,291),(285,301),(284,390),(249,395),(244,316)],(248,303))
    pp('armL',[(76,201),(160,201),(160,247),(82,251),(74,239)],(151,225))
    pp('foreL',[(3,202),(94,201),(94,252),(8,258),(2,242)],(89,227))
    pp('armR',[(234,200),(319,201),(320,252),(238,250)],(244,225))
    pp('foreR',[(301,201),(392,203),(392,259),(301,252)],(305,227))
    pp('thighL',[(151,336),(189,337),(176,435),(121,430),(132,403),(145,362)],(164,341))
    pp('thighR',[(206,337),(243,336),(251,361),(266,407),(272,432),(218,435)],(230,341))
    pp('bootL',[(96,413),(190,417),(193,466),(185,490),(186,544),(62,546),(61,506),(97,475)],(146,429))
    pp('bootR',[(207,417),(295,413),(300,478),(334,503),(333,547),(203,547),(200,486)],(251,429))
# Side profile. Separate foreground arm; torso crop excludes elbow/hand.
def sp(n,p,j):part('side',n,p,j)
sp('head',[(0,0),(283,0),(283,190),(225,195),(220,242),(174,240),(175,206),(44,198),(0,95)],(119,198))
sp('torso',[(86,191),(160,191),(195,237),(193,265),(154,280),(150,296),(82,299),(77,268)],(119,295))
sp('hips',[(78,291),(157,290),(162,350),(144,357),(90,353),(79,330)],(123,337))
sp('holster',[(101,304),(152,305),(153,382),(134,392),(108,389),(99,357)],(123,319))
sp('arm',[(107,207),(144,201),(155,230),(149,280),(113,288),(105,265)],(126,216))
# Side arm lower forearm from the visible skin/wrist, uses the original small sleeve & glove area.
sp('fore',[(112,269),(145,268),(148,299),(135,310),(113,302)],(129,276))
sp('thigh',[(99,338),(144,337),(153,432),(105,433),(96,374)],(120,340))
# Rebuild only the occluded upper side thigh beneath the original holster.
# Visible skin and boot artwork remain sourced from the sheet.
k='side_thigh'; p=imgs[k]; dx,dy=parts[k]['offset']; xx=120+dx; yy=340+dy
patch=Image.new('RGBA',p.size); dr=ImageDraw.Draw(patch)
poly=[(101-xx,338-yy),(144-xx,338-yy),(146-xx,386-yy),(114-xx,390-yy),(105-xx,366-yy)]
dr.polygon(poly,fill=(252,214,179,255),outline=(114,74,49,255),width=2)
pix=np.array(p); q=np.array(patch); m=q[:,:,3]>0; pix[m]=q[m]; imgs[k]=Image.fromarray(pix,'RGBA')
sp('boot',[(91,411),(168,409),(190,430),(189,535),(50,541),(50,512),(92,480)],(129,424))
# Pack with padding so interpolation does not leak adjacent textures.
W=1024; x=y=4; row=0; positions={}
for k,p in imgs.items():
    if x+p.width+4>W: x=4; y+=row+8; row=0
    positions[k]=(x,y);x+=p.width+8;row=max(row,p.height)
H=y+row+4; atlas=Image.new('RGBA',(W,H))
for k,p in imgs.items():
    x,y=positions[k];atlas.paste(p,(x,y));parts[k]['rect']=[x,y,p.width,p.height]
atlas.save(root/'rig.png',optimize=True)
(root/'rig.json').write_text(json.dumps(parts,ensure_ascii=False,separators=(',',':')))
print('Parts',len(parts),'atlas',atlas.size)
