"""Fuse optical canopy colour, above-ground height and LoD2 masks."""
from terrain import *
import math

def canopy():
 # 50 cm samples, corresponding to the road field.
 d=np.load('data/high/heights.npy')[400:2400,600:2600]
 surface=np.zeros((4000,4000),np.float32)
 for i in range(3):
  for j in range(3):
   path=Path(f'data/high/32{628+i}_{5411-j}_20_DOM.tif')
   dem=tifffile.imread(path)
   assert dem.shape==(5000,5000)
   x=i*2000-1200;z=j*2000-800
   left=max(0,x);top=max(0,z);right=min(x+2000,4000);bottom=min(z+2000,4000)
   resized=np.asarray(Image.fromarray(dem).resize((2000,2000),Image.Resampling.BOX))
   surface[top:bottom,left:right]=resized[top-z:bottom-z,left-x:right-x]-500
 h=np.clip(surface-ndi.zoom(d,2,order=1,grid_mode=True,mode='nearest'),0,44)
 np.save('data/high/ndom.npy',h)
 return h

def mask_data(houses,roads):
 built=Image.new('L',(4000,4000))
 draw=ImageDraw.Draw(built)
 for house in houses:
  for t,p in house:
   if t==0 or t==2:draw.polygon([(2000+2*x,2000+2*z) for x,z,y in p],fill=255)
 return ndi.maximum_filter(np.asarray(built),size=5)>0,roads.max(axis=-1)>100

def detect(h,houses,ortho):
 rgb=np.asarray(ortho.resize((4000,4000)),dtype='float32')
 r,g,b=rgb.transpose(2,0,1)
 green=((g-r>2)&(g-b>1)&(g>27))|((g-r>6)&(g>32)&(g>=b-8))
 built,road=mask_data(houses,np.asarray(Image.open('data/high/field.png')))
 cover=ndi.uniform_filter(green.astype('f'),size=5)
 valid=(cover>.32)&~built&~road&(h>1.3)
 smooth=ndi.gaussian_filter(np.where(valid,h,0.),1.35)
 peaks=(smooth==ndi.maximum_filter(smooth,size=9))&(smooth>1.85)&valid
 # Estimate crown width with radial measurements, avoiding false peaks on crown edges.
 trees=[]
 blocked=np.zeros(h.shape,bool)
 idx=np.column_stack(np.where(peaks))
 for z,x in idx[np.argsort(-smooth[peaks])]:
  if blocked[z,x]:continue
  top=float(h[z,x]);radius=round(np.clip(top*.88,4,18))
  if min(z,x,3999-z,3999-x)<radius:continue
  patch=np.s_[z-radius:z+radius+1,x-radius:x+radius+1]
  area=((h[patch]>top*.4)&valid[patch]).sum()*.25
  width=min(math.sqrt(area/math.pi),max(1.35,top*.49),7.6)
  if width<.82:continue
  color=rgb[patch][green[patch]]
  tone=round(np.clip(np.percentile(color[:,1],65) if len(color)>0 else 76,54,143))
  trees.append([x*.5-999.75,z*.5-999.75,round(top,1),round(width,1),tone])
  a,b=np.ogrid[-radius:radius+1,-radius:radius+1]
  blocked[patch]|=a*a+b*b<(width*2.35)**2
 # Shrub groups in low areas detected independently of tall canopies
 shrub=(h>.75)&(h<3.6)&(cover>.55)&~blocked&~built&~road
 shrub=shrub.reshape(1000,4,1000,4).sum(axis=(1,3))>8
 bushes=[[int(x*2-999),int(z*2-999),round(float(h[4*z:4*z+4,4*x:4*x+4].mean()),1)] for z,x in zip(*np.where(shrub))]
 print('trees',len(trees),'bushes',len(bushes),'height',np.percentile(np.array(trees)[:,2],[5,50,95,100]))
 return trees,bushes

def roof_palette(houses,ortho):
 rgb=np.asarray(ortho)
 colors=[]
 for house in houses:
  pts=np.array([v[:2] for t,p in house if t==2 for v in p])
  if not pts.size:colors.append([126,106,100]);continue
  x0,z0=np.floor((pts.min(axis=0)+1000)*2.5).astype(int).clip(0,4999)
  x1,z1=np.ceil((pts.max(axis=0)+1000)*2.5).astype(int).clip(1,5000)
  mask=Image.new('L',(max(1,x1-x0),max(1,z1-z0)))
  draw=ImageDraw.Draw(mask)
  for t,p in house:
   if t==2:draw.polygon([((x+1000)*2.5-x0,(z+1000)*2.5-z0) for x,z,y in p],fill=1)
  m=ndi.minimum_filter(np.asarray(mask),size=3)
  pixels=rgb[z0:z1,x0:x1][m>0].astype('f')
  if len(pixels)<1:colors.append([128,104,97]);continue
  # compensate shadows using sunlit half and suppress solar glass
  r,g,b=pixels.T
  red=(r-g>20)&(g>b-8)
  if red.mean()>.20:pixels=pixels[red]
  else:pixels=pixels[b<r+25] if (b<r+25).mean()>.35 else pixels
  c=np.percentile(pixels,68,axis=0)
  c=c+(c-c.mean())*.23
  colors.append(c.clip(38,209).round().astype(int).tolist())
 return colors

def export():
 houses,_=buildings()
 ortho=Image.open('data/high/ortho.png')
 for i in [629,630]:
  f=Path(f'data/high/32{i}_5410.tif')
  if f.exists() and f.stat().st_size>50000000:
   ortho.paste(Image.open(f).resize((2500,2500)),((i-629)*2500+1000,1500))
 colors=roof_palette(houses,ortho)
 h=canopy() if not Path('data/high/ndom.npy').exists() else np.load('data/high/ndom.npy')
 trees,bushes=detect(h,houses,ortho)
 write_js('vegetation.js','survey',dict(trees=trees,bushes=bushes,roof=colors))

if __name__=='__main__':export()
