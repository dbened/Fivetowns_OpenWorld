"""Create local, file:// compatible terrain layers, with metres in UTM 32N."""
from survey import *
import base64, io, tifffile
from PIL import Image,ImageDraw
from scipy import ndimage as ndi

def encode(im,fmt='PNG',**opts):
 out=io.BytesIO()
 im.save(out,fmt,**opts)
 return base64.b64encode(out.getvalue()).decode('ascii')

def original_roads():
 roads=[]
 for t,p in ways:
  if 'highway' not in t:continue
  kind=t['highway']
  name=t.get('name','')
  w=dict(service=2.85,track=2.9,footway=1.6,path=1.4,cycleway=2.2,residential=4.8,tertiary=6.4,unclassified=5.4).get(kind,4)
  if name in ['Sulzdorfer Straße','Marktplatz','Bahnhofstraße','Wemdinger Straße']:w=5.9
  try:w=float(t['width'].replace(',','.'))
  except (KeyError,ValueError):pass
  surface=t.get('surface','')
  material=0 if kind in ['residential','tertiary','unclassified'] else 1
  if kind in ['track','path'] and surface not in ['asphalt','paved']:material=2
  if surface in ['gravel','fine_gravel','grass']:material=2
  if surface=='cobblestone':material=3
  roads.append([name,w,p,material,kind])
 return roads

def roads_data():
 path=Path('data/high/roads-fit.json')
 return json.loads(path.read_text(encoding='utf8')) if path.exists() else original_roads()

def road_field(roads):
 # Distance to edge of each road type at 2 samples per metre.
 # Analytic capsules avoid quantisation artifacts on long oblique edges.
 N=4000
 field=np.zeros((N,N,3),np.uint8)
 for name,w,p,mat,kind in roads:
  for (x,z),(a,b) in zip(p,p[1:]):
   dx=a-x;dz=b-z;d=dx*dx+dz*dz
   if d==0:continue
   pad=w*.5+2.6
   i=max(0,int(2*(1000+min(x,a)-pad)));j=max(0,int(2*(1000+min(z,b)-pad)))
   I=min(N,int(2*(1000+max(x,a)+pad))+1);J=min(N,int(2*(1000+max(z,b)+pad))+1)
   if i>=I or j>=J:continue
   X=np.arange(i,I)[None,:]*.5-999.75-x
   Z=np.arange(j,J)[:,None]*.5-999.75-z
   u=np.clip((X*dx+Z*dz)/d,0,1)
   v=128+48*(w*.5-np.hypot(X-u*dx,Z-u*dz))
   out=field[j:J,i:I,1 if mat==3 else mat]
   np.maximum(out,v.clip(0,255).astype('uint8'),out=out)
 return field

def buildings():
 # Keep LoD2 face vertices, with the function code identifying the building type.
 houses=[];functions=[]
 for file in sorted(glob.glob('data/*.gml')):
  for b in ET.parse(file).findall('.//{*}Building'):
   faces=[]
   for i,s in enumerate(['Ground','Wall','Roof']):
    for f in b.findall('.//{*}'+s+'Surface//{*}exterior//{*}posList'):
     p=np.fromstring(f.text,sep=' ').reshape(-1,3)[:-1]
     p=(p-[629600,5410600,500])*[1,-1,1]
     if len(p)>=3 and abs(p[:,:2]).max()<1005: faces.append([i,p.round(2).tolist()])
   if faces:
    houses.append(faces)
    functions.append(int(b.findtext('{*}function','0').split('_')[-1]))
 return houses,functions

def mosaics():
 d=np.zeros((3000,3000),'f')
 a=Image.new('RGB',(7500,7500))
 for i in range(3):
  for j in range(3):
   n=f'{628+i}_{5411-j}.tif'
   d[j*1000:j*1000+1000,i*1000:i*1000+1000]=tifffile.imread('data/'+n)-500
   a.paste(Image.open('data/32'+n),(2500*i,2500*j))
 return d,a

def collect_features():
 out={}
 for t,p in objects:
  key=None
  if t.get('power')=='generator' and t.get('generator:source')=='solar':key='solar'
  elif t.get('power') in ('minor_line','line'):key=t['power']
  elif t.get('highway')=='bus_stop':key='stop'
  elif t.get('barrier') in ['wall','fence','hedge']:key=t['barrier']
  elif t.get('natural')=='water': key='water'
  elif t.get('leisure')=='pitch':key='pitch'
  if key:out.setdefault(key,[]).append(p)
 return out

def write_js(file,name,content):
 Path(file).write_text('const '+name+'='+json.dumps(content,separators=(',',':'),ensure_ascii=False)+';\n',encoding='utf8')

if __name__=='__main__':
 houses,functions=buildings()
 roads=roads_data()
 field=road_field(roads)
 d,a=mosaics()
 full=a.crop((1500,1000,6500,6000))
 full.save('data/high/ortho.png',compress_level=2)
 np.save('data/high/heights.npy',d)
 Image.fromarray(field).save('data/high/field.png')
 # Grid intersections in the map extent, every two metres
 h=ndi.gaussian_filter(d,.53)
 h=(h[399:2400:2,599:2600:2]+h[400:2401:2,599:2600:2]+h[399:2400:2,600:2601:2]+h[400:2401:2,600:2601:2])/4
 # Store signed 16-bit centimetres as raw bytes for fast decoding
 heights=base64.b64encode(np.rint(h*100).astype('<i2').tobytes()).decode()
 features=collect_features()
 print('grid',h.shape,'buildings',len(houses),'roads',len(roads),{k:len(v) for k,v in features.items()})
 write_js('land.js','land',dict(heights=heights,roads=roads,houses=houses,functions=functions,features=features,field=encode(Image.fromarray(field)),photo=encode(full.resize((4096,4096)),'JPEG',quality=94),
  outer=encode(a.resize((2048,2048)),'JPEG',quality=88),outerH=np.rint(d.reshape(300,10,300,10).mean((1,3))*100).astype(int).flatten().tolist()))
