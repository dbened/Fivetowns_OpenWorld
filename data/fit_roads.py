"""Fit road centres and widths to orthophoto cross sections constrained by ALKIS.
Offsets in metres to the right in OSM way order. These are survey estimates.
"""
from road_profiles import Atlas,stations,transect
from terrain import *
import shapely as sh
# Chainage, centre offset, paved width. Blind areas use interpolation.
guides={
3:[(0,-1.3,5.8),(35,-1.55,5.8),(77,-.9,5.8),(110,-1,5.8),(160,.6,5.6),(210,.6,5.8),(260,.2,5.8),(330,.1,5.8)],
4:[(0,0,5),(12,-1,5),(30,.6,5.1),(56,0,5),(103,-.2,5),(130,0,5),(148,.5,5),(176,0,5),(225,-.2,5),(270,.15,5.1),(300,.2,5),(335,0,5.1),(369,-.6,5),(400,-3.3,5),(410,-3.1,5),(450,-.6,5.1),(480,1.3,5.2),(501,1.65,5.2),(533,.9,5),(563,0,5),(579,-.45,5),(610,.4,5),(635,-1,5),(650,-1.8,5)],
6:[(0,0,6),(90,0,6),(170,-.2,6),(254,0,6),(300,0,6),(360,-.25,5.9),(423,0,6),(510,-.1,6),(598,0,6),(674,.35,6),(723,.28,6),(800,0,6),(978,-.1,5.8),(1080,0,5.8)],
10:[(0,.35,4),(27,-.55,4.2),(90,.1,4.2),(136,.15,4.3),(230,-3.35,4.5),(280,-3.05,4.5),(322,-2.4,4.4),(340,-2.6,4.4),(390,.17,4.2),(420,.16,4.2),(450,-1.8,4.1),(521,-1.6,4.1),(560,-2.1,4.1),(595,-2.15,4),(620,-2.05,4),(636,-.5,4),(666,.6,4)],
11:[(0,0,5),(45,.5,5),(81,.7,5),(117,1.5,4.8),(145,1.95,4.8),(178,.35,4.9),(221,.05,5),(255,0,5)],
12:[(0,0,5.4),(15,-.65,4.8),(42,-1.1,4.6),(61,.6,4.8),(83,.25,5.2)],
13:[(0,0,4),(66,0,4),(85,.22,4),(112,.1,4)],
14:[(0,0,5),(64,.1,5.1),(122,0,5),(225,0,5)],
15:[(0,.7,4.6),(62,-.13,4.7),(109,.1,5),(192,0,5),(239,2.1,4.7),(270,1.65,4.7),(294,.1,4.8),(341,2.4,4.9),(378,.15,5)],
16:[(0,1.35,5),(49,1.74,5),(85,.5,5),(112,0,4.9),(221,0,5),(296,.1,5),(345,.5,5),(425,0,5)],
35:[(0,-.55,4.4),(35,.27,4.2),(71,0,4.3)],
38:[(0,0,5.1),(18,-.9,4.85),(43,.55,4.9),(69,.62,5.1),(88,0,5)],
39:[(0,.35,4.8),(35,-.5,4.8),(72,1.5,4.5),(92,.6,4.6),(133,-.45,4.9)],
40:[(0,0,4.7),(24,-.7,4.45),(42,-1.5,4.6),(70,-.06,4.6),(93,.1,4.3),(120,-.3,4.2),(150,-.75,4.35),(185,0,4.8)],
41:[(0,0,5),(63,0,5),(139,-.15,5)],
42:[(0,0,4.5),(49,.15,4.5)],
43:[(0,0,4.6),(25,1.15,4.3),(45,1.48,4.3),(63,0,4.2),(93,-.3,4.3),(132,.15,4.4),(170,.1,4.3)],
44:[(0,0,5),(50,-.35,5),(80,-.47,5),(130,-.52,5)],
45:[(0,0,4.85),(18,-1,4.7),(92,0,4.85),(120,0,5),(198,.05,5),(240,0,4.6),(287,-1,4.6),(340,0,4.8),(401,.25,4.8)],
46:[(0,0,5),(45,.1,5),(78,0,5),(150,-.2,5),(200,0,5)],
47:[(0,0,5),(83,.15,5),(165,-.1,5)],
48:[(0,0,5),(47,-.15,5),(82,-.4,5),(121,0,5)],
60:[(0,.35,4.5),(75,0,4.6)],
84:[(0,0,5),(100,0,5),(200,-.23,5),(295,-.38,4.9),(355,0,4.6),(437,0,4.6)],
119:[(0,0,4.5),(20,-.5,4.4),(54,.12,4.25),(73,1.16,4.15),(100,.2,4.1),(125,-.3,4.1),(143,0,4.4)],
123:[(0,.5,4.5),(20,.8,4.3),(60,-1,4.3),(83,0,4.3),(135,0,4.4),(241,.15,4.45)],
125:[(0,0,5.8),(67,.12,5.8),(93,.45,5.8),(126,-.08,5.9),(157,.1,5.9),(190,.03,5.9)],
352:[(0,0,4.7),(93,.1,4.8)],
428:[(0,.2,4.3),(33,0,4),(111,.15,4.1),(156,.1,4.2)],
432:[(0,0,4.2),(32,-.4,4.2)],
433:[(0,0,4.65),(33,0,4.6),(54,1.85,4.45),(75,1.96,4.45),(101,1.93,4.5),(118,.5,4.55)],
465:[(0,0,4.25),(24,.37,4.2),(47,.61,4.2),(79,.3,4.1),(121,-1.15,4.1)],
469:[(0,0,5.9),(50,.26,5.95),(98,.12,5.9),(135,-.08,5.85),(166,.08,5.9)],
470:[(0,0,5.9),(25,-.11,5.9),(57,.16,5.9),(71,.1,5.8),(88,.45,5.8),(99,0,5.9)]
}

def measure(atlas,i,way):
 name,w,p,_,_=way
 d,xy,normal=stations(p)
 rgb,tn=transect(atlas,p)
 pixels=rgb.astype(float)
 gray=pixels.mean(2)
 # Edges must persist along the road. Shadows, parked vehicles and driveways
 # cannot dictate a width from one section alone.
 green=pixels[:,:,1]-.7*pixels[:,:,0]-.3*pixels[:,:,2]
 a,b,c=np.array(guides.get(i,[(0,0,w)])).T
 shift=np.interp(d,a,b);width=np.interp(d,a,c)
 found=[]
 for sign in (-1,1):
  prior=shift+sign*width/2
  yy=np.arange(-70,71)[:,None]*.1
  def move(v,j):return np.roll(v,-sign*j,axis=0)
  inside=move(gray,-4)
  change=np.abs(move(gray,3)-inside)
  # Gutter seam, material boundary or transition to a green verge.
  groove=np.maximum(0,(inside+move(gray,4))/2-gray)
  edge=np.clip(change/26,0,1)+np.clip(groove/12,0,1)+np.clip((move(green,4)-move(green,-4))/12,0,1)
  edge*=np.clip((inside-50)/65,0,1)
  edge=ndi.gaussian_filter(np.minimum(edge,1.45),(.95,3.2))
  outside=~move(tn,-2)
  score=edge-.49*((yy-prior)/.78)**2-.48*outside*tn[70]
  best=np.argmax(score,axis=0)
  observed=(best-70)*.1
  fit=prior+ndi.gaussian_filter1d(np.clip(observed-prior,-.83,.83),4)
  found.append(fit)
 lo,hi=found
 widths=np.clip(hi-lo,width-.72,width+.78)
 widths=ndi.gaussian_filter1d(widths,3.3)
 centers=xy+normal*((hi+lo)/2)[:,None]
 centers=ndi.gaussian_filter1d(centers,1.65,axis=0,mode='nearest')
 return d,centers,widths

def fit():
 atlas=Atlas()
 original=original_roads()
 shared=collections.Counter(tuple(v) for _,_,p,_,_ in original for v in p)
 new=[];report=[];profiles={};junctions={}
 # Carry lateral corrections through intersecting ways, including tracks.
 for i,way in enumerate(original):
  name,w,p,m,k=way
  if m or not name or len(p)<2 or min(np.max(np.abs(p),axis=1))>995:continue
  d,xy,widths=profiles[i]=measure(atlas,i,way)
  knots=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
  for j,v in enumerate(p):
   if shared[tuple(v)]<2 or min(knots[j],d[-1]-knots[j])<6:continue
   pt=np.array([np.interp(knots[j],d,c) for c in xy.T])
   if w>junctions.get(tuple(v),(0,None))[0]:
    junctions[tuple(v)]=(w,pt.round(2).tolist())
 def node(v):return junctions.get(tuple(v),(0,v))[1]
 for i,way in enumerate(original):
  name,w,p,m,k=way
  if i not in profiles:
   new.append([name,w,[node(v) for v in p],m,k]);continue
  d,xy,widths=profiles[i]
  knots=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
  # Preserve named junction topology. Retain intermediate samples along curves.
  anchors=[j for j,v in enumerate(p) if j==0 or j==len(p)-1 or shared[tuple(v)]>1]
  pos=knots[anchors]
  stations2=np.unique(np.r_[pos,[t for t in d[::4] if min(abs(pos-t))>1.8]])
  track=np.array([np.interp(stations2,d,c) for c in xy.T]).T
  for j in anchors:
   t=knots[j];idx=np.searchsorted(stations2,t)
   dist=abs(stations2-t)
   weight=np.maximum(0,1-dist/10)**2
   weight[(dist>0)&np.isin(stations2,pos)]=0
   track+=weight[:,None]*(node(p[j])-track[idx])
  track=track.round(2)
  sectionW=np.round(np.interp((stations2[1:]+stations2[:-1])*.5,d,widths),1)
  report.append((i,name,round(d[-1]),w,min(sectionW),np.median(sectionW),max(sectionW)))
  for j,W in enumerate(sectionW):
   a,b=track[j:j+2].tolist()
   if j and W==sectionW[j-1]:new[-1][2].append(b)
   else:new.append([name,float(W),[a,b],m,k])
 Path('data/high/roads-fit.json').write_text(json.dumps(new,separators=(',',':'),ensure_ascii=False),encoding='utf8')
 Path('data/road-widths.csv').write_text('OSM index,Street,Length m,Before m,Min m,Median m,Max m\n'+'\n'.join(','.join(map(str,row)) for row in report)+'\n',encoding='utf8')
 print('ways',len(report),'m',sum(a[2] for a in report),'streets',len({a[1] for a in report}))
if __name__=='__main__':fit()
