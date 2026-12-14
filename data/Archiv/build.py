import pyproj,xml.etree.ElementTree as ET
from PIL import Image
import numpy as np
tr=pyproj.Transformer.from_crs(4326,25832)
osm=ET.parse('data/osm.xml')
nodes={n.get('id'):tr.transform(float(n.get('lat')),float(n.get('lon'))) for n in osm.findall('node')}
for w in osm.findall('way'):
 t={a.get('k'):a.get('v') for a in w.findall('tag')}
 pts=[nodes[a.get('ref')] for a in w.findall('nd')]
 if w==osm.find('way'):roads=[]
 if 'highway' in t:
  r=t['highway']
  roads.append([t.get('name',''),dict(service=3,track=3,footway=1.5,path=1.5,residential=5).get(r,6),[[round(x-629600,1),round(5410600-y,1)] for x,y in pts]])
import json,glob,base64,io
build=[]
for file in glob.glob('data/*.gml'):
 for b in ET.parse(file).findall('.//{*}Building'):
  faces=[]
  for i,s in enumerate(['Ground','Wall','Roof']):
   for f in b.findall('.//{*}'+s+'Surface//{*}exterior//{*}posList'):
    p=np.fromstring(f.text,sep=' ').reshape(-1,3)[:-1]
    p=(p-[629600,5410600,500])*[1,-1,1]
    if abs(p[:,:2]).max()<1005: faces.append([i,p.round(2).tolist()])
  if faces:build.append(faces)
print(len(build),flush=True)
d=np.zeros((3000,3000),'f')
a=Image.new('RGB',(7500,7500))
for i in range(3):
 for j in range(3):
  n=f'{628+i}_{5411-j}.tif'
  d[j*1000:j*1000+1000,i*1000:i*1000+1000]=np.array(Image.open('data/'+n))
  a.paste(Image.open('data/32'+n),(2500*i,2500*j))
a=a.crop((1500,1000,6500,6000))
a.resize((600,600)).save('data/overview.jpg')
a.crop((1950,2750,2300,3150)).save('data/start.jpg')
h=d[400:2400,600:2600].reshape(500,4,500,4).mean((1,3))-500
rgb=np.array(a.resize((1000,1000))).astype(float)
r,g,b=rgb.transpose(2,0,1)
mask=(g>1.12*r)&(g>1.08*b)&(g<83)&(g>28)
trees=[]
for z,x in zip(*np.where(mask.reshape(250,4,250,4).sum((1,3))>=9)):
 trees.append([int(x*8-996),int(z*8-996)])
buf=io.BytesIO()
a.resize((4096,4096)).save(buf,'JPEG',quality=93)
print(len(trees),h.min(),h.max())
with open('world.js','w',encoding='utf8') as out:
 out.write('const world='+json.dumps([build,roads,np.rint(h*100).astype(int).flatten().tolist(),trees,base64.b64encode(buf.getvalue()).decode()],separators=(',',':')))
