from terrain import *
import shapely as sh
class Atlas:
 def __init__(self):
  self.tn=json.loads(Path('data/high/landuse.json').read_text(encoding='utf8'))
  self.road=sh.union_all([sh.Polygon(a,b) for k,v in self.tn.items() if k.startswith('Stra') for a,*b in v])
  sh.prepare(self.road)
  self.photo=np.asarray(Image.open('data/high/ortho.png'))
  self.hi=[np.asarray(Image.open(f'data/high/32{i}_5410.tif').convert('RGB')) for i in [629,630]]
  self.outer=[np.asarray(Image.open(f'data/high/dop-{s}.jpg').convert('RGB')) for s in ['west','south']]
 def sample(self,x,z):
  a=self.photo[np.clip(((z+1000)*2.5).astype(int),0,4999),np.clip(((x+1000)*2.5).astype(int),0,4999)]
  for tile,x0,z0 in zip(self.hi+self.outer,[-600,400,-1000,-1000],[-400,-400,-400,600]):
   u=x-x0;v=z-z0
   yes=(u>=0)&(u<tile.shape[1]/5)&(v>=0)&(v<tile.shape[0]/5)
   a[yes]=tile[(v[yes]*5).astype(int),(u[yes]*5).astype(int)]
  return a
def stations(p,step=1):
 line=sh.LineString(p)
 d=np.linspace(0,line.length,int(np.ceil(line.length/step))+1)
 at=lambda t:sh.get_coordinates(line.interpolate(np.clip(t,0,line.length)))
 tangent=at(d+1.6)-at(d-1.6)
 normal=tangent[:,::-1]*[-1,1]/np.maximum(.001,np.linalg.norm(tangent,axis=1)[:,None])
 return d,at(d),normal
def transect(atlas,p,step=1):
 d,pts,norm=stations(p,step)
 x,z=(pts[:,None,:]+norm[:,None,:]*np.arange(-70,71)[None,:,None]*.1).T
 rgb=atlas.sample(x,z)
 tn=sh.contains_xy(atlas.road,x,z)
 return rgb,tn
if __name__=='__main__':
 atlas=Atlas()
 out=Image.new('RGB',(1150,9000),'#333333');draw=ImageDraw.Draw(out)
 y=0
 for i,(name,w,p,m,k) in enumerate(original_roads()):
  if m or not name or len(p)<2 or min(np.max(np.abs(p),axis=1))>995:continue
  rgb,tn=transect(atlas,p)
  if rgb.shape[1]<40:continue
  rgb=np.clip((rgb.astype(float)-150)*2.1+127,0,255).astype("uint8");rgb[1:][np.diff(tn,axis=0)]=[255,160,50]
  for h in [70,70+round(5*w),70-round(5*w)]:rgb[h,::6]=[0,255,255]
  draw.text((0,y),f'{i} {name} {w} m',fill='white')
  out.paste(Image.fromarray(rgb),(0,y+14));y+=160
 print(y)
 for i in range(0,y,960):out.crop((0,i,1150,min(y,i+960))).save(f'data/checks/cross{i//960}.png')

