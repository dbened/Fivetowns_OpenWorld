from terrain import *
import shapely as sh
from shapely.geometry import Polygon
def monuments():
 # Isolated dark islands in the light gravel, only inside the walled perimeter.
 src=Image.open('data/high/32629_5410.tif').crop((1800,3000,2200,3375)).convert('L')
 dark=ndi.gaussian_filter(np.array(src).astype(float),.8)<147
 comp,n=ndi.label(dark)
 groups=[]
 for j,box in enumerate(ndi.find_objects(comp),1):
  a,b=box
  if not (3<=a.stop-a.start<=14 and 3<=b.stop-b.start<=13):continue
  p=np.argwhere(comp[box]==j)
  if not 12<len(p)<96:continue
  z,x=p.mean(axis=0)+[a.start+.5,b.start+.5]
  x=round(float(x/5-240),2);z=round(float(z/5+200),2)
  if z<204 or (z>229 and z<249 and x>-218) or (x<-218 and z>236):continue
  if x<-226 or x>-168 or z>264:continue
  groups.append([x,z])
 return groups

def panels(houses):
 # Work in roof coordinates so that rows follow the eave rather than an image grid.
 a=Image.open('data/high/ortho.png')
 a=a.resize((10000,10000),Image.Resampling.BILINEAR)
 for i in [629,630]:
  a.paste(Image.open(f'data/high/32{i}_5410.tif'),((i-629)*5000+2000,3000))
 out=[]
 for house in houses:
  for t,p in house:
   if t!=2:continue
   v=np.array(p)
   poly=Polygon(v[:,:2]).buffer(-.14)
   if poly.area<5:continue
   base=np.column_stack([v[:,:2]-v[0,:2],np.ones(len(v))])
   A,B,C=np.linalg.lstsq(base,v[:,2],rcond=None)[0]
   slope=np.hypot(A,B)
   if slope>1.6 or B>.35:continue
   if slope<.05:
    e=np.diff(np.vstack([v,v[0]]),axis=0)
    u=e[np.argmax(np.linalg.norm(e,axis=1)),:2];u=u/np.linalg.norm(u)
   else:u=np.array([-B,A])/slope
   if u[0]<0:u=-u
   w=np.array([-u[1],u[0]])
   basis=np.array([u,w])
   local=(v[:,:2]-v[0,:2])@basis.T
   m=local.min(0);M=local.max(0)
   if (M-m).max()>120:continue
   columns=max(1,round((M[0]-m[0])/1.04));rows=max(1,round((M[1]-m[1])*np.hypot(1,slope)/1.66))
   du,dw=(M-m)/[columns,rows]
   # Orthonormal image resampling around each 1 x 1.65 m panel
   start=v[0,:2]+m@basis
   corners=np.array([start,start+du*columns*u,start+dw*rows*w,start+du*columns*u+dw*rows*w])
   left,top=np.floor((corners.min(0)+1000)*5-1).astype(int)
   right,bottom=np.ceil((corners.max(0)+1000)*5+1).astype(int)
   crop=a.crop((int(left),int(top),int(right),int(bottom)))
   factor=np.array([du*5/6,dw*5/8])
   mat=np.column_stack([basis.T*factor,(start+1000)*5-[left,top]])
   patch=crop.transform((6*columns,8*rows),Image.Transform.AFFINE,tuple(mat.ravel()),Image.Resampling.BILINEAR)
   image=np.asarray(patch).reshape(rows,8,columns,6,3).transpose(0,2,1,3,4).astype(float)
   r,g,b=image.mean((2,3)).transpose(2,0,1)
   ok=(g-r>5)&(b-g>4)&(b-r>15)&(r>41)&(b<190)
   strong=(g-r>9)&(b-r>21)&(r>45)
   # Exclude dim north-facing slopes if indistinguishable from shadow.
   if B>.01:ok&=strong
   clusters,_=ndi.label(ok)
   valid=np.bincount(clusters.ravel(),weights=strong.ravel())>=2
   valid[0]=False
   sel=valid[clusters]&(np.bincount(clusters.ravel())[clusters]>=4)
   if not sel.any():continue
   result=[]
   for j,i in zip(*np.where(sel)):
    corners=start+np.array([[i+.025,j+.02],[i+.975,j+.02],[i+.975,j+.98],[i+.025,j+.98]])@[du*u,dw*w]
    if not sh.contains_xy(poly,*corners.mean(0)):continue
    ys=(corners-v[0,:2])@[A,B]+C+.115
    result.append(np.column_stack([corners,ys]).round(2).tolist())
   if len(result)>2:out.append(result)
 return out

if __name__=='__main__':
 houses,_=buildings()
 marks=monuments()
 pv=panels(houses)
 print('markers',len(marks),'arrays',len(pv),'modules',sum(map(len,pv)))
 write_js('detail-data.js','details',dict(markers=marks,arrays=pv))
