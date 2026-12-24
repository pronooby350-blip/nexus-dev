# Cuts source/logo/original.png into layers and makes the glow and every icon. Needs Pillow, numpy and scipy. Run in source/.
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter
from scipy import ndimage as nd
O='public/logo/'; a=np.array(Image.open('logo/original.png').convert('RGBA')); H,W=a.shape[:2]; al=a[...,3]; rgb=a[...,:3].astype(int); y,x=np.mgrid[:H,:W]
ball=((x-480.5)/92)**2+((y-444)/99)**2<=1
ink=(al>20)&~ball; lab,n=nd.label(ink,np.ones((3,3))); fill=(rgb.sum(2)>150)&(al>200)
big=[i for i in range(1,n+1) if (fill&(lab==i)).sum()>2000]; letters=np.isin(lab,big)
sizes=nd.sum(ink,lab,range(n+1)); marks=ink&~letters&(sizes[lab]>150)
warm=rgb[...,0]>rgb[...,2]
# The two words are told apart by colour; their thin dark outlines follow the nearest filled part.
seed=fill&letters; idx=nd.distance_transform_edt(~seed,return_distances=False,return_indices=True); w=warm[idx[0],idx[1]]
def layer(m,c=None):
    r=a.copy(); r[...,3]=np.where(m,al,0)
    if c: r[...,:3]=c
    return Image.fromarray(r,'RGBA')
nexus,dev=layer(letters&w),layer(letters&~w)
b=layer(ball); face=Image.new('RGBA',(W,H)); f=np.zeros((H,W,4),np.uint8); f[((x-480.5)/70)**2+((y-444)/80)**2<=1]=[255,255,255,255]; f[~ball]=0; ballimg=Image.alpha_composite(Image.fromarray(f,'RGBA'),b)
light=layer(marks,(206,232,255)) # The ink marks are black in the drawing. On a black page they have to be light.
# Strokes that run off the paper fade out instead of ending in a straight cut.
edge=np.minimum.reduce([x,y,W-1-x,H-1-y])/45; m=np.array(light); m[...,3]=(m[...,3]*np.clip(edge,0,1)).astype(np.uint8); light=Image.fromarray(m,'RGBA')
def halo(im,c,r,k):
    m=im.getchannel('A').filter(ImageFilter.GaussianBlur(r)).point(lambda v:min(255,int(v*k))); g=Image.new('RGBA',im.size,c+(0,)); g.putalpha(m); return g
P=100
def pad(im): r=Image.new('RGBA',(W+2*P,H+2*P)); r.paste(im,(P,P)); return r
def stack(*l):
    r=Image.new('RGBA',l[0].size)
    for i in l: r=Image.alpha_composite(r,i)
    return r
nexus,dev,ballimg,light=map(pad,(nexus,dev,ballimg,light))
glow=stack(halo(nexus,(255,64,72),34,.95),halo(dev,(64,140,255),34,.95),halo(ballimg,(225,240,255),22,1),halo(light,(120,190,255),10,1.2))
rim=lambda im,c,k=1:halo(im,c,4*k,2.4)
words=stack(rim(nexus,(255,150,150)),rim(dev,(130,185,255)),nexus,dev); ballimg=stack(rim(ballimg,(235,245,255)),ballimg)
save=lambda im,n,s=820,q=88: im.resize((s,round(s*im.height/im.width)),Image.LANCZOS).save(O+n,quality=q,method=6)
save(words,'words.webp'); save(ballimg,'ball.webp'); save(light,'marks.webp'); save(glow,'glow.webp',410,70)
up=lambda i,k:(lambda e:(e.putalpha(i.getchannel('A')),e)[1])(ImageEnhance.Color(ImageEnhance.Brightness(i.convert('RGB')).enhance(k)).enhance(1.5).convert('RGBA'))
core=stack(rim(nexus,(255,110,110),1.6),rim(dev,(90,160,255),1.6),up(nexus,1.75),up(dev,1.5),ballimg); big=stack(words,ballimg) # Brighter, because tabs show it at 16 to 32 pixels.
box=core.getbbox(); s=max(box[2]-box[0],box[3]-box[1]); cx,cy=(box[0]+box[2])//2,(box[1]+box[3])//2; sq=(cx-s//2,cy-s//2,cx+s//2,cy+s//2)
small=core.crop(sq); save(small,'mark.webp',176)
for n in (32,192,512): small.resize((n,n),Image.LANCZOS).save(f'{O}icon-{n}.png',optimize=True)
small.resize((48,48),Image.LANCZOS).save('public/favicon.ico',sizes=[(16,16),(32,32),(48,48)])
full=stack(glow,light,big); back=lambda w,h:Image.new('RGBA',(w,h),(0,0,0,255))
def on(w,h,k): r=back(w,h); i=full.resize((k,round(k*full.height/full.width)),Image.LANCZOS); r.alpha_composite(i.crop((max(0,(k-w)//2),max(0,(i.height-h)//2),max(0,(k-w)//2)+min(w,k),max(0,(i.height-h)//2)+min(h,i.height))),(max(0,(w-k)//2),max(0,(h-i.height)//2))); return r.convert('RGB')
on(180,180,206).save(O+'touch.png',optimize=True); on(512,512,500).save(O+'maskable.png',optimize=True); on(1200,630,620).save(O+'share.jpg',quality=86)
on(900,900,900).save('/tmp/logo-look.png')
