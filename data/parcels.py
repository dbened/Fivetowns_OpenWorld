"""ALKIS linework, 25 cm grid. Includes buildings and text, so require supporting evidence."""
from terrain import Image, ndi, np

def lines():
 tiles=[]
 for i in [629,630]:
  rgba=np.asarray(Image.open(f'data/high/parcel{i}.png'))
  tiles.append((rgba[:,:,3]>100)&(rgba[:,:,0]<100))
 return np.hstack(tiles)

class Frontages:
 def __init__(self):
  self.signal=ndi.gaussian_filter(lines().astype('f'),.72)
  self.count=0

 def adjust(self,points):
  delta=np.zeros_like(points)
  weights=np.zeros(len(points))
  offsets=np.arange(-5,6)/8
  for i,(a,b) in enumerate(zip(points,points[1:])):
   length=np.linalg.norm(b-a)
   if length<3:continue
   normal=(b-a)[::-1]*[-1,1]/length
   along=np.linspace(.4/length,1-.4/length,int(length*5))
   x,z=(a+along[:,None]*(b-a)+offsets[:,None,None]*normal).T
   support=ndi.map_coordinates(self.signal,[4*(z+400)-.5,4*(x+600)-.5],order=1)
   score=support.mean(0)-.055*abs(offsets)
   j=score.argmax()
   if (support[:,j]>.21).mean()<.78:continue
   if score[j]>score[5]+.05:
    delta[i:i+2]+=normal*offsets[j]
    self.count+=1
   weights[i:i+2]+=1
  return points+delta/np.maximum(weights[:,None],1)

def fill_shadows(image):
 # Use only confidently classified ground from the same closed region.
 # Ignore tiny glyphs, open land, and ambiguous mixtures of paving and lawn.
 labels,n=ndi.label(~lines())
 y,x=[(start+1.25*(np.arange(size)+.5)).astype(int)
      for start,size in [(760,2560),(360,4096)]]
 ids=labels[np.ix_(y,x)]
 area=np.bincount(labels.ravel())/16
 grass,shade,conf=image.transpose(2,0,1).astype('f')/255
 clear=conf>.8
 valid=ids[clear]
 count=np.bincount(valid,minlength=n+1)
 mean=np.bincount(valid,weights=grass[clear],minlength=n+1)/np.maximum(count,1)
 good=(area>30)&(area<3500)&(count>area*2)&(abs(mean-.5)>.22)
 good[0]=False
 mask=good[ids]&(conf<.55)
 print('ground regions',len(np.unique(ids[mask])))
 weight=.42*(.55-conf[mask])
 image[:,:,0][mask]=np.rint(255*(grass[mask]*conf[mask]+mean[ids[mask]]*weight)/(conf[mask]+weight))
 image[:,:,2][mask]=np.rint(255*(conf[mask]+weight))
