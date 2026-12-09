import json, numpy as np
from PIL import Image, ImageDraw, ImageFont
d=json.load(open('/tmp/mapwork/data.json')); N=d['N']; S=d['S']; x0=d['x0']; z0=d['z0']; WATER=d['water']
h=np.fromfile('/tmp/mapwork/h.bin',dtype=np.float32).reshape(N,N)
gy,gx=np.gradient(h); shade=np.clip(1+(gx*-0.6+gy*-0.6)*0.9,0.6,1.35)
def c(hexs): return np.array([int(hexs[i:i+2],16) for i in (1,3,5)],float)
land=np.zeros((N,N,3))
lo,mid,hi,rock,snow=c('#7cc779'),c('#93bb7c'),c('#a9c98f'),c('#9a8f86'),c('#ffffff')
a=h-WATER
t=np.clip(a/20,0,1)[...,None]; land=lo*(1-t)+mid*t
t2=np.clip((a-20)/20,0,1)[...,None]; land=land*(1-t2)+hi*t2
t3=np.clip((a-34)/14,0,1)[...,None]; land=land*(1-t3)+rock*t3
land*=shade[...,None]
water=np.broadcast_to(c('#5fbfd0'),land.shape)*(1-np.clip((WATER-h)/6,0,0.35))[...,None]
img=np.where((h<WATER)[...,None],water,land)
im=Image.fromarray(np.clip(img,0,255).astype(np.uint8)).convert('RGB')
# the map's x: toScene X = -x*3, so flip horizontally to show game-left as left
im=im.transpose(Image.FLIP_LEFT_RIGHT).transpose(Image.FLIP_TOP_BOTTOM)
D=ImageDraw.Draw(im)
def P(X,Z): return (N-1-(X-x0)/S*N, N-1-(Z-z0)/S*N)
pts=[P(*p) for p in d['path']]
D.line(pts,fill=(255,255,255),width=9); D.line(pts,fill=(232,93,138),width=5)
s=pts[0]; D.ellipse([s[0]-14,s[1]-14,s[0]+14,s[1]+14],fill=(255,255,255),outline=(47,43,69),width=4)
e=pts[-1]; D.polygon([(e[0],e[1]-18),(e[0]+16,e[1]+12),(e[0]-16,e[1]+12)],fill=(47,43,69))
for X,Z in d['treats']:
  q=P(X,Z); D.ellipse([q[0]-4,q[1]-4,q[0]+4,q[1]+4],fill=(245,197,66))
for X,Z,em,got in d['wonders']:
  q=P(X,Z); D.ellipse([q[0]-16,q[1]-16,q[0]+16,q[1]+16],fill=(255,210,63) if got else (200,200,200),outline=(47,43,69),width=4)
try: f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',30); fs=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',21)
except: f=fs=None
D.rectangle([0,0,N,60],fill=(255,253,248)); D.text((20,14),'Pterry Flight 3D: forward-only flight, one whole round from above',fill=(47,43,69),font=f)
D.rectangle([0,N-50,N,N],fill=(255,253,248))
D.text((20,N-40),'Pink line: Pterry\'s flight (white circle = start, triangle = end)   Yellow circles: wonders found   Dots: rings, fruit',fill=(47,43,69),font=fs)
# scale bar: 300 scene units
L=300/S*N; D.rectangle([N-40-L,80,N-40,92],fill=(47,43,69)); D.text((N-40-L,98),'24 s of flying',fill=(47,43,69),font=fs)
im.save('/mnt/project-files/orlis/pterry-sky/map-forward-only.jpg',quality=90); print(im.size)
