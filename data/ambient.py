"""Approximate sky visibility by casting horizon rays on the normalized DOM20.
The blue component stores short range occlusion, the red and green components
preserve the existing classification. No imagery is fetched by the game."""
from terrain import *
def compute():
 h=np.load('data/high/ndom.npy',mmap_mode='r')
 d=np.load('data/high/heights.npy')[400:2400,600:2600]
 surface=ndi.zoom(d,2,order=1,grid_mode=True,mode='nearest')
 # Excluding isolated cars avoids shadowing the roads with objects that are not modelled.
 road=np.asarray(Image.open('data/high/field.png')).max(-1)>110
 rel=ndi.grey_opening(np.where(road,0,np.maximum(0,h-.6)),size=3)
 actual=surface+rel
 radius=80
 source=np.pad(actual,radius,mode='edge')
 ambient=np.zeros_like(surface)
 n=16
 H,W=surface.shape
 for i in range(n):
  angle=(i+.375)*2*np.pi/n
  horizon=np.zeros_like(surface)
  for dist in [1,2,3,5,8,12,17,25,36]:
   offsetX=radius+round(np.cos(angle)*dist)
   offsetZ=radius+round(np.sin(angle)*dist)
   rise=source[offsetZ:offsetZ+H,offsetX:offsetX+W]-surface
   # Only nearby obstructions contribute, weighted by distance.
   rise=(rise-.13)/(dist*.5+.35)
   np.clip(rise,0,1.8,out=rise)
   np.maximum(horizon,rise*(1-dist/42),out=horizon)
  ambient+=horizon/(1.+horizon)
  if i%4==3:print('directions',i+1,flush=True)
 ambient/=n
 shade=np.zeros_like(surface)
 # Parallel sun rays in the same orientation as the real-time shadow camera.
 for dz in range(1,72):
  dx=round(-45*dz/89)
  rise=source[radius+dz:radius+dz+H,radius+dx:radius+dx+W]-surface-dz*.5*95/89
  np.maximum(shade,rise,out=shade)
 shade=ndi.gaussian_filter(np.clip(shade,0,1),1.25)
 combined=np.clip(ambient*1.14+.39*shade,0,1)
 np.save('data/high/ao.npy',combined)
 return combined
if __name__=='__main__':
 ao=compute()
 payload=json.loads(Path('cover.js').read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';'))
 image=np.array(Image.open(io.BytesIO(base64.b64decode(payload['mask']))))
 image[:,:,2]=np.rint(ao*31)*8
 payload['mask']=encode(Image.fromarray(image))
 write_js('data/high/cover-next.js','coverData',payload)
 Image.fromarray(image[:,:,2]).crop((1480,2160,1900,2580)).save('data/ambient.jpg')
