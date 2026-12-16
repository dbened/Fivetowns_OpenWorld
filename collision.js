'use strict'
// Spatial index for wall segments and tree trunks
const cells=new Map(),key=(x,z)=>floor(x/16)*1000+floor(z/16)
function segment(a,b,c,d,r=0,kind=null){
 for(let x=floor((min(a,c)-r)/16);x<=floor((max(a,c)+r)/16);x++)
 for(let z=floor((min(b,d)-r)/16);z<=floor((max(b,d)+r)/16);z++){
  let k=x*1000+z;if(!cells.has(k))cells.set(k,[])
  cells.get(k).push([a,b,c,d,r,kind])
 }
}
function dist(x,z,[a,b,c,d]){
 let u=c-a,v=d-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1)
 return hypot(x-a-t*u,z-b-t*v)
}
function blocked(x,z,r,ignoreSigns=false,contact=null){
 if(max(abs(x),abs(z))>984)return true
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  let list=cells.get(key(x,z)+i*1000+j)
  if(list)for(let s of list)if(!(ignoreSigns&&s[5]==='sign')&&dist(x,z,s)<r+s[4]){
   if(contact){
    const [a,b,c,d]=s,u=c-a,v=d-b
    const t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1)
    const dx=x-a-t*u,dz=z-b-t*v,len=hypot(dx,dz)
    if(len>0){contact.x=dx/len;contact.z=dz/len}
   }
   return true
  }
 }
 return false
}
let streets=[]
for(let [name,w,p] of roads)for(let i=1;i<p.length;i++)streets.push([...p[i-1],...p[i],name,w])
const roofs=new Map()
function indexRoof(a,b,c){
 const u=b[0]-a[0],v=b[1]-a[1],w=c[0]-a[0],q=c[1]-a[1],det=u*q-v*w
 if(abs(det)<.00001)return
 const triangle=[a,u,v,w,q,det,b[2]-a[2],c[2]-a[2]]
 for(let i=floor(min(a[0],b[0],c[0])/16);i<=floor(max(a[0],b[0],c[0])/16);i++)
 for(let j=floor(min(a[1],b[1],c[1])/16);j<=floor(max(a[1],b[1],c[1])/16);j++){
  const k=i*1000+j
  if(!roofs.has(k))roofs.set(k,[])
  roofs.get(k).push(triangle)
 }
}
function roofY(x,z){
 let y=height(x,z)
 for(const [a,u,v,w,q,det,h1,h2] of roofs.get(key(x,z))||[]){
  const dx=x-a[0],dz=z-a[1],s=(dx*q-dz*w)/det,t=(dz*u-dx*v)/det
  if(s>=0&&t>=0&&s+t<=1)y=max(y,a[2]+s*h1+t*h2)
 }
 return y
}
function surface(x,z){
 let y=roofY(x,z)
 for(const v of fleet)if(touches(x,z,v,v.r+.3))y=max(y,height(v.x,v.z)+v.h)
 return y
}

