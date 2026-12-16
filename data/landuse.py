"""Extract only ALKIS actual-use polygons inside the 2 km game square.
Source: https://download1.bayernwolke.de/a/tn/lkr/tn_09779.zip (CC BY 4.0)
Input: data/checks/tn.zip. No property identifiers or owner data are exported.
"""
import json,struct,zipfile,collections
from pathlib import Path
import numpy as np
import shapely as sh

def extract():
 z=zipfile.ZipFile('data/checks/tn.zip')
 db=z.read('Nutzung.dbf')
 shp=z.read('Nutzung.shp')
 n,h,l=struct.unpack_from('<IHH',db,4)
 assert (h,l)==(225,872) and struct.unpack_from('<I',shp,32)[0]==5
 box=sh.box(-1000,-1000,1000,1000)
 start=100
 groups=collections.defaultdict(list)
 for i in range(n):
  off=start+8
  start=off+2*struct.unpack_from('>I',shp,off-4)[0]
  if start-off<44:continue
  x,y,X,Y,r,k=struct.unpack_from('<4dii',shp,off+4)
  if x>630600 or X<628600 or y>5411600 or Y<5409600:continue
  row=db[h+i*l:h+(i+1)*l]
  kind=row[110:364].decode().strip()
  indices=struct.unpack_from('<%di'%r,shp,off+44)+(k,)
  p=np.frombuffer(shp,'<f8',k*2,off+44+4*r).reshape(-1,2)
  p=(p-[629600,5410600])*[1,-1]
  polys=[sh.Polygon(p[a:b]).buffer(0) for a,b in zip(indices,indices[1:]) if b-a>=4]
  if not polys:continue
  poly=sh.symmetric_difference_all(polys) if len(polys)>1 else polys[0]
  for part in sh.get_parts(poly.intersection(box)):
   if part.area>.25:groups[kind].append(part)
 print({k:len(v) for k,v in groups.items()})
 out={k:[json.loads(sh.to_geojson(sh.set_precision(p,.01)))['coordinates'] for p in v] for k,v in groups.items()}
 Path('data/high/landuse.json').write_text(json.dumps(out,separators=(',',':')),encoding='utf8')
if __name__=='__main__':extract()
