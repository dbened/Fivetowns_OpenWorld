"""Cross-check small roof protrusions against the DOM20. Conservative filters rule out hips, foliage and ridge lines."""
from terrain import *
import shapely as sh
from shapely.geometry import Polygon
def detect(houses,functions):
 obs=[]
 for i in [629,630]:
  left=i*1000-629600
  photo=np.asarray(Image.open(f'data/high/32{i}_5410.tif'))
  dem=tifffile.imread(f'data/high/32{i}_5410_20_DOM.tif')-500
  for k,house in enumerate(houses):
   if functions[k] not in [1000,2000,3000,3012]:continue
   for t,p in house:
    if t!=2:continue
    v=np.array(p)
    if v[:,0].min()<left or v[:,0].max()>left+1000 or v[:,1].min()<-400 or v[:,1].max()>600:continue
    poly=Polygon(v[:,:2]).buffer(-.5)
    if poly.area<16:continue
    base=np.column_stack([v[:,:2]-v[0,:2],np.ones(len(v))])
    A,B,C=np.linalg.lstsq(base,v[:,2],rcond=None)[0]
    slope=np.hypot(A,B)
    if slope<.1 or slope>1.5:continue
    x,z,a,b=poly.bounds
    U=int((x-left)*5);V=int((z+400)*5)
    clip=np.s_[V:int((b+400)*5),U:int((a-left)*5)]
    patch=dem[clip]
    if min(patch.shape)<6:continue
    X=left+(U+np.arange(patch.shape[1])[None,:]+.5)/5
    Z=(V+np.arange(patch.shape[0])[:,None]+.5)/5-400
    expected=C+A*(X-v[0,0])+B*(Z-v[0,1])
    residual=patch-expected
    valid=sh.contains_xy(poly,X,Z)
    if valid.sum()<40:continue
    median=np.median(residual[valid])
    if abs(median)>.95:continue
    residual-=median
    labels,count=ndi.label((residual>.57)&valid)
    for n,box in enumerate(ndi.find_objects(labels),1):
     pts=labels[box]==n
     if not (3<=pts.sum()<=45 and 2<=min(pts.shape)<=7 and max(pts.shape)<=10):continue
     Y,L=np.unravel_index(np.argmax(residual[box]*pts),pts.shape)
     r,c=Y+box[0].start,L+box[1].start
     if r<2 or c<2 or r+2>=len(patch) or c+2>=patch.shape[1]:continue
     if residual[r,c]<.91 or residual[r,c]>3.6:continue
     if not valid[r-2:r+3,c-2:c+3].all():continue
     color=photo[V+r-1:V+r+2,U+c-1:U+c+2,:3].mean((0,1))
     if color[1]>color[0]+6:continue
     obs.append([round(float(X[0,c]),2),round(float(Z[r,0]),2),round(float(expected[r,c]),2),round(float(residual[r,c]),2),round(float(np.arctan2(A,-B)),3)])
 return obs
if __name__=='__main__':
 houses,functions=buildings()
 obs=detect(houses,functions)
 print(len(obs),obs[:4])
 a=Image.open('data/high/32629_5410.tif').crop((1680,2240,2880,3440))
 g=ImageDraw.Draw(a)
 for x,z,*_ in obs:
  u=(x+600)*5-1680;w=(z+400)*5-2240
  g.ellipse([u-5,w-5,u+5,w+5],outline='#ffea00',width=2)
 a.resize((660,660)).save('data/compare-roof.jpg',quality=93)
 Path('data/high/roofs.json').write_text(json.dumps(obs),encoding='utf8')

