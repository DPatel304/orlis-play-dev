import sys
from PIL import Image
import numpy as np
src, dst, D, T = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
im=Image.open(src).convert('RGBA'); W,H=im.size; S=4
a=np.asarray(im.resize((W*S,H*S),Image.BICUBIC)).astype(np.float32); h,w=a.shape[:2]
al=a[...,3]>128; rows=np.where(al.any(1))[0]; bot=rows[-1]
cols=np.where(al[int(h*0.6)])[0]; cx=(cols[0]+cols[-1])/2; R=(cols[-1]-cols[0])/2; cy=bot-R
# room above for the shoulders
pad=int(R*0.0)
yy,xx=np.mgrid[0:h,0:w].astype(np.float32); u=(xx-cx)/R; v=(yy-cy)/R
s=np.where(v<0, 1.0+0.05*np.clip(-v,0,1), 1.0-T*np.clip(v,0,1)**1.4)          # fuller shoulders, narrower bottom
sx=cx+(xx-cx)/s
sy=yy-D*R*np.exp(-(u/0.38)**2)*np.clip(-v,0,1)**1.6 + 0.08*R*np.exp(-(u/0.3)**2)*np.clip(v,0,1)**3
def sample(arr,x,y):
    x0=np.clip(np.floor(x).astype(int),0,w-2); y0=np.clip(np.floor(y).astype(int),0,h-2); fx=(x-x0)[...,None]; fy=(y-y0)[...,None]
    out=arr[y0,x0]*(1-fx)*(1-fy)+arr[y0,x0+1]*fx*(1-fy)+arr[y0+1,x0]*(1-fx)*fy+arr[y0+1,x0+1]*fx*fy
    out[(x<0)|(x>w-1)|(y<0)|(y>h-1)]=0; return out
res=Image.fromarray(np.clip(sample(a,sx,sy),0,255).astype(np.uint8),'RGBA').resize((W,H),Image.LANCZOS)
res=res.crop(res.getchannel('A').getbbox()); res.save(dst,'WEBP',quality=90)
