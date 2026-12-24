# Cuts source/logo/original.png into layers and makes the glow and every icon. Needs Pillow, numpy and scipy. Run in source/.
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
from scipy import ndimage as nd
O='public/logo/'; a=np.array(Image.open('logo/original.png').convert('RGBA')); H,W=a.shape[:2]; al=a[...,3]; rgb=a[...,:3].astype(int); y,x=np.mgrid[:H,:W]
# The ball between the words is taken out, and the parts of the X and the E that it covered are drawn in again.
near=((x-480.5)/98)**2+((y-444)/105)**2<=1; ball=(((x-480.5)/93)**2+((y-444)/100)**2<=1)|(near&(rgb[...,2]>rgb[...,0]+70))
K=4; patch=Image.new('RGBA',(W*K,H*K)); d=ImageDraw.Draw(patch); z=lambda *q:[((340+u/4)*K,(230+v/4)*K) for u,v in q]
def ink(*q,c): 
    d.line(z(*q),fill=c,width=18,joint='curve')
    for u,v in z(*q): d.ellipse((u-9,v-9,u+9,v+9),fill=c)
R,B=(54,13,14,255),(5,14,48,255)
d.polygon(z((170,520),(410,490),(430,440),(505,430),(490,470),(440,612),(200,640)),fill=(62,42,42,255)); d.polygon(z((640,430),(720,440),(745,490),(960,535),(905,650),(700,607),(650,480)),fill=(62,42,42,255))
d.polygon(z((170,520),(410,490),(430,430),(200,430)),fill=(98,70,69,255)); d.polygon(z((720,430),(745,490),(960,535),(930,430)),fill=(98,70,69,255))
ink((170,522),(290,506),(410,488),(432,425),c=R); ink((410,488),(442,612),c=R); ink((500,440),(486,480),(442,612),(330,628),(200,640),c=R)
ink((720,430),(745,488),(850,512),(960,535),c=R); ink((745,488),(702,607),c=R); ink((640,430),(655,490),(702,607),(800,632),(905,650),c=R)
d.polygon(z((250,1180),(860,1180),(860,1290),(250,1290)),fill=(74,84,110,255)); ink((280,1178),(400,1184),(560,1178),(700,1181),(860,1186),c=B)
patch=np.array(patch.resize((W,H),Image.LANCZOS)); a[ball]=patch[ball]; al=a[...,3]; rgb=a[...,:3].astype(int)
some=al>20; lab,n=nd.label(some,np.ones((3,3))); fill=(rgb.sum(2)>150)&(al>200)
letters=np.isin(lab,[i for i in range(1,n+1) if (fill&(lab==i)).sum()>2000])
warm=rgb[...,0]>rgb[...,2]
# The two words are told apart by colour; their thin dark outlines follow the nearest filled part.
seed=fill&letters; idx=nd.distance_transform_edt(~seed,return_distances=False,return_indices=True); w=warm[idx[0],idx[1]]
def layer(m): r=a.copy(); r[...,3]=np.where(m,al,0); return Image.fromarray(r,'RGBA')
nexus,dev=layer(letters&w),layer(letters&~w)
# A cracked crystal takes the place of the ball, in the ball's purple and with the same kind of outline.
def crystal():
    im=Image.new('RGBA',(W*K,H*K)); d=ImageDraw.Draw(im); q=lambda *p:[((481+u)*K,(448+v)*K) for u,v in p]
    T,Z=(3,-108),(-3,112); A,Bq,C,D=(-50,-44),(-19,-30),(23,-33),(51,-47); E,F,G,I=(-44,40),(-15,52),(21,49),(45,36)
    for s,c in [((T,A,Bq),(142,72,232)),((T,Bq,C),(214,176,255)),((T,C,D),(104,38,196)),((A,Bq,F,E),(98,30,190)),((Bq,C,G,F),(166,98,250)),((C,D,I,G),(66,8,146)),((E,F,Z),(66,8,146)),((F,G,Z),(112,44,204)),((G,I,Z),(44,2,104))]: d.polygon(q(*s),fill=c+(255,))
    d.polygon(q((-15,-24),(-4,-26),(-2,30),(-11,44)),fill=(226,198,255,255)); d.polygon(q((-2,-92),(4,-40),(-10,-36)),fill=(250,242,255,255))
    def l(*p,w=17,c=(20,2,52,255)):
        r=np.random.default_rng(int(p[0][0]*7+p[-1][1]*3)%999); m=[]
        for (x1,y1),(x2,y2) in zip(p,p[1:]): m+=[(x1+(x2-x1)*k/4+(r.uniform(-.9,.9) if k else 0),y1+(y2-y1)*k/4+(r.uniform(-.9,.9) if k else 0)) for k in range(4)]
        d.line(q(*m,p[-1]),fill=c,width=w,joint='curve')
    l(A,Bq,C,D,w=11); l(E,F,G,I,w=11); l(T,Bq,F,Z,w=11); l(T,C,G,Z,w=11); l(T,A,E,Z,I,D,T,w=20)
    l((40,-40),(24,-12),(32,4),(12,20),(16,40),w=8,c=(240,225,255,255)); l((24,-12),(6,-6),w=7,c=(240,225,255,255)); l((12,20),(-12,12),(-34,24),w=7,c=(240,225,255,255))
    return im.resize((W,H),Image.LANCZOS)
gem=crystal()
def halo(im,c,r,k):
    m=im.getchannel('A').filter(ImageFilter.GaussianBlur(r)).point(lambda v:min(255,int(v*k))); g=Image.new('RGBA',im.size,c+(0,)); g.putalpha(m); return g
P=100
def pad(im): r=Image.new('RGBA',(W+2*P,H+2*P)); r.paste(im,(P,P)); return r
def stack(*l):
    r=Image.new('RGBA',l[0].size)
    for i in l: r=Image.alpha_composite(r,i)
    return r
nexus,dev,gem=map(pad,(nexus,dev,gem))
glow=stack(halo(nexus,(255,64,72),34,.95),halo(dev,(64,140,255),34,.95),halo(gem,(150,60,255),30,1.2))
rim=lambda im,c,k=1:halo(im,c,4*k,2.4)
words=stack(rim(nexus,(255,150,150)),rim(dev,(130,185,255)),nexus,dev); gem=stack(rim(gem,(205,150,255)),gem)
save=lambda im,n,s=820,q=88: im.resize((s,round(s*im.height/im.width)),Image.LANCZOS).save(O+n,quality=q,method=6)
save(words,'words.webp'); save(gem,'crystal.webp'); save(glow,'glow.webp',410,70)
up=lambda i,k:(lambda e:(e.putalpha(i.getchannel('A')),e)[1])(ImageEnhance.Color(ImageEnhance.Brightness(i.convert('RGB')).enhance(k)).enhance(1.5).convert('RGBA'))
core=stack(rim(nexus,(255,110,110),1.6),rim(dev,(90,160,255),1.6),up(nexus,1.75),up(dev,1.5),gem); big=stack(words,gem) # Brighter, because tabs show it at 16 to 32 pixels.
box=core.getbbox(); s=max(box[2]-box[0],box[3]-box[1]); cx,cy=(box[0]+box[2])//2,(box[1]+box[3])//2; sq=(cx-s//2,cy-s//2,cx+s//2,cy+s//2)
small=core.crop(sq); save(small,'mark.webp',176)
for n in (32,192,512): small.resize((n,n),Image.LANCZOS).save(f'{O}icon-{n}.png',optimize=True)
small.resize((48,48),Image.LANCZOS).save('public/favicon.ico',sizes=[(16,16),(32,32),(48,48)])
full=stack(glow,big); back=lambda w,h:Image.new('RGBA',(w,h),(0,0,0,255))
def on(w,h,k): r=back(w,h); i=full.resize((k,round(k*full.height/full.width)),Image.LANCZOS); r.alpha_composite(i.crop((max(0,(k-w)//2),max(0,(i.height-h)//2),max(0,(k-w)//2)+min(w,k),max(0,(i.height-h)//2)+min(h,i.height))),(max(0,(w-k)//2),max(0,(h-i.height)//2))); return r.convert('RGB')
on(180,180,206).save(O+'touch.png',optimize=True); on(512,512,500).save(O+'maskable.png',optimize=True); on(1200,630,620).save(O+'share.jpg',quality=86)
on(900,900,900).save('/tmp/logo-look.png')
