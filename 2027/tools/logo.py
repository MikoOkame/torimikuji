# N のロゴ（黒一色の透ける PNG）を朱に塗る：python3 tools/logo.py 受け取った絵.png assets/logo（pillow と numpy が要る）
#   地は敷かず、後ろの絵が透ける（N、2026-12-31。六通りから選んだ）。logo_futo.png は白い縁を太くした物で、朱の鳥居に重なる画像に使う
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import numpy as np, sys
SRC, OUT = sys.argv[1], sys.argv[2]
A=Image.open(SRC).convert('RGBA').getchannel('A').resize((1024,1024),Image.LANCZOS); P=Image.new('L',(1104,1104)); P.paste(A,(40,40)); A=P
def dil(m,r):
    a=np.array(m)>127; yy,xx=np.mgrid[-r:r+1,-r:r+1]; o=np.zeros_like(a)
    for y,x in zip(*np.where(xx*xx+yy*yy<=r*r)): o|=np.roll(np.roll(a,y-r,0),x-r,1)
    return Image.fromarray((o*255).astype('u1'))
inv=ImageChops.invert
F=dil(A.point(lambda v:255 if v>40 else 0),12).copy(); ImageDraw.floodfill(F,(0,0),128); S=inv(dil(inv(F.point(lambda v:0 if v==128 else 255)),12)); bl=ImageFilter.GaussianBlur(1.2)
f=lambda m: np.array(m,float)/255
a=f(A); R=f(dil(S,12).filter(bl)); O=lambda r: f(dil(A.point(lambda v:255 if v>90 else 0),r).filter(bl)); h=lambda s: np.array([int(s[i:i+2],16) for i in (1,3,5)],float)
def nuru(name, ink, ji, r):      # r：線に付ける白い縁の太さ
    al=np.maximum(a, O(r)); rgb=h(ji)+(h(ink)-h(ji))*a[...,None]; im=Image.fromarray(np.dstack([rgb,al*255]).round().astype('u1'),'RGBA')
    x0,y0,x1,y1=Image.fromarray((R*255).astype('u1')).getbbox(); s=(max(x1-x0,y1-y0)+5)//2; cx=(x0+x1)//2; cy=(y0+y1)//2
    im.crop((cx-s,cy-s,cx+s,cy+s)).resize((960,960),Image.LANCZOS).quantize(96,method=Image.Quantize.FASTOCTREE).save(OUT+'/'+name,optimize=True)
nuru('logo.png','#b5301f','#fffdf8',9); nuru('logo_futo.png','#b5301f','#fffdf8',17)
