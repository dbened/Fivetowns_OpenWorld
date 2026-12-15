"""Derive low garden planting and small isolated rooftop projections from DOP / DOM20."""
from terrain import buildings, write_js, np, Image, ndi, tifffile, roads_data, json, Path, io, base64
from canopy import mask_data
import shapely as sh

def gardens(houses):
 h=np.load('data/high/ndom.npy',mmap_mode='r')
 built,road=mask_data(houses,np.asarray(Image.open('data/high/field.png')))
 rgb=np.asarray(Image.open('data/high/ortho.png').resize((4000,4000)))
 r,g,b=rgb.astype('i2').transpose(2,0,1)
 green=(g>r+5)&(g>b+6)&(g>33)
 # Demand vegetation across several cells. Omit fields and tall crowns.
 near=ndi.maximum_filter(built,size=65)
 good=near&~built&~road&green&(h>.52)&(h<1.85)&(ndi.maximum_filter(h,size=4)<3.2)
 out=[]
 for z,x in zip(*np.where(good[:3999,:3999].reshape(1333,3,1333,3).sum((1,3))>=4)):
  a,b=z*3,x*3
  mask=good[a:a+3,b:b+3]
  v,u=np.argwhere(mask).mean(0)
  top=np.median(h[a:a+3,b:b+3][mask])
  out.append([round(float((b+u)*.5-999.75),2),round(float((a+v)*.5-999.75),2),round(float(top),2),int(g[a+round(v),b+round(u)])])
 return out

def stacks(houses,functions):
 # Compare measured surface height with each fitted CityGML roof plane.
 result=[]
 for i in range(3):
  for j in range(3):
   west,north=i*1000-1600,j*1000-1400
   dom=tifffile.imread(f'data/high/32{628+i}_{5411-j}_20_DOM.tif')
   for house,code in zip(houses,functions):
    if code!=1000:continue
    for kind,points in house:
     if kind!=2:continue
     p=np.array(points)
     if not(west<=p[:,0].mean()<west+1000 and north<=p[:,1].mean()<north+1000):continue
     poly=sh.Polygon(p[:,:2]).buffer(-.42)
     if poly.area<10:continue
     x,z,w,d=poly.bounds
     a,b,c=np.linalg.lstsq(np.c_[p[:,:2],np.ones(len(p))],p[:,2],rcond=None)[0]
     if not .18<np.hypot(a,b)<1.35:continue
     l,t=max(0,int((x-west)*5)),max(0,int((z-north)*5))
     tile=dom[t:int((d-north)*5),l:int((w-west)*5)]
     if not tile.size:continue
     Z,X=np.indices(tile.shape)
     X=west+(X+l+.5)/5;Z=north+(Z+t+.5)/5
     inside=sh.contains_xy(poly,X,Z)
     if inside.sum()<50:continue
     delta=tile-500-(a*X+b*Z+c)
     delta-=np.median(delta[inside])
     labels,n=ndi.label(inside&(delta>.52))
     for k,s in enumerate(ndi.find_objects(labels),1):
      mask=labels[s]==k
      if not 4<=mask.sum()<=29 or max(mask.shape)>7:continue
      top=np.percentile(delta[s][mask],90)
      if not .75<top<2.6:continue
      u=X[s][mask].mean();v=Z[s][mask].mean()
      result.append([round(float(y),2) for y in (u,v,a*u+b*v+c,top,np.arctan2(a,-b))])
 return result

def curbs():
 # Only raise a kerb next to a paved verge. Break at intersecting roads and driveways.
 payload=json.loads(Path('cover.js').read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';'))
 cover=np.asarray(Image.open(io.BytesIO(base64.b64decode(payload['mask']))))
 road=np.asarray(Image.open('data/high/field.png'))
 edges=[]
 surfaces=[]
 for name,width,path,material,kind in roads_data():
  if material or len(path)<2:continue
  surfaces.append(sh.LineString(path).buffer(width*.5+.15,quad_segs=8))
 for poly in sh.get_parts(sh.orient_polygons(sh.union_all(surfaces),exterior_cw=True)):
  for ring in [poly.exterior,*poly.interiors]:
   line=np.asarray(sh.segmentize(ring.simplify(.035),1.04).coords)
   sample=(line[1:]+line[:-1])*.5
   delta=np.diff(line,axis=0)
   lengths=np.linalg.norm(delta,axis=1)
   normals=np.c_[-delta[:,1],delta[:,0]]/np.maximum(lengths[:,None],.0001)
   valid=(np.max(abs(sample),axis=1)<975)&(lengths>.018)
   i,j=np.clip((2000+2*sample).astype(int),0,3999).T
   x,z=np.clip((2000+2*(sample+normals*.58)).astype(int),0,3999).T
   valid &= (road[j,i,1]<99)&(road[j,i,2]<110)&(cover[z,x,1]>60)&(cover[z,x,0]<145)
   valid=ndi.binary_closing(valid,iterations=1,border_value=int(valid[0] and valid[-1]))
   valid &= (road[j,i,1]<123)&(road[j,i,2]<123)&(lengths>.018)
   for k in np.flatnonzero(valid):
    pair=line[k:k+2]
    edges.append(pair.round(3).flatten().tolist())
 return edges

if __name__=='__main__':
 houses,codes=buildings()
 plants=gardens(houses)
 caps=stacks(houses,codes)
 print('garden groups',len(plants),'roof peaks',len(caps))
 edges=curbs()
 print('kerbstones',len(edges))
 write_js('local-detail.js','localDetail',dict(plants=plants,caps=caps,edges=edges))
