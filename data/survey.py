import xml.etree.ElementTree as ET, pyproj, json, glob, collections, numpy as np
from pathlib import Path
tr=pyproj.Transformer.from_crs(4326,25832)
def project(n):
 x,y=tr.transform(float(n.get("lat")),float(n.get("lon")))
 return [round(x-629600,2),round(5410600-y,2)]
def tags(w):return {a.get('k'):a.get('v') for a in w.findall('tag')}
osm=ET.parse('data/osm.xml')
nodes={n.get('id'):project(n) for n in osm.findall('node')}
ways=[(tags(w),[nodes[a.get("ref")] for a in w.findall("nd")]) for w in osm.findall("way")]
objects=[(tags(n),[nodes[n.get("id")]]) for n in osm.findall("node") if len(n)]+ways
if __name__=="__main__":
 for k in ["highway","building","barrier","natural","amenity","surface","man_made","power"]:
  print(k,collections.Counter(t[k] for t,p in objects if k in t).most_common(20))
 for t,p in objects:
  x,z=np.mean(p,axis=0)
  if abs(x+155)<110 and abs(z-195)<100 and t.get('name') and not t.get("highway"):print(t.get('name'),int(x),int(z))
 count=collections.Counter()
 for file in sorted(glob.glob('data/*.gml')):
  for b in ET.parse(file).findall('.//{*}Building'):
   f=b.findtext('{*}function','')
   count[f]+=1
   points=np.vstack([np.fromstring(t.text,sep=' ').reshape(-1,3) for t in b.findall('.//{*}posList')])
   x,z,h=((points-[629600,5410600,500])*[1,-1,1]).T
   if abs(x.mean()+194)<45 and abs(z.mean()-238)<35 or np.ptp(h)>20:
    print(f,*np.round([x.min(),x.max(),z.min(),z.max(),h.min(),h.max()],1))
 print(count.most_common(15))
