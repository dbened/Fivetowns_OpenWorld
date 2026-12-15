'use strict'
{
 const f=randomSource(762),brown=0x5c4d39
 // A leaf cluster texture with irregular edges, branch shadows, and sunward highlights.
 function crownTexture(){
  const g=makeCanvas(512),shape=randomSource(854)
  for(let i=0;i<220;i++){
   const a=f()*2*PI,r=Math.sqrt(f())*210
   const size=16+f()*33
   const reach=.87+.13*sin(5*a)+.11*cos(9*a)+.06*sin(17*a)
   const x=256+r*cos(a)*reach,z=256+r*sin(a)*reach
   const c=clamp(150-z*.16+f()*45,50,195)
   g.fillStyle='rgb('+c+','+c+','+c+')'
   g.beginPath();g.ellipse(x,z,size*.72,size*.48,a,0,2*PI);g.fill()
   for(let j=0;j<125;j++){
    const u=f()*2*PI,d=f()*size,X=x+cos(u)*d,Z=z+sin(u)*d
    const light=clamp(c+(f()-.33)*147+(z-Z)*.5,35,255)
    g.fillStyle='rgb('+light+','+light+','+light+')'
    g.beginPath();g.ellipse(X,Z,1.6+f()*5.4,1+f()*2.2,u,0,2*PI);g.fill()
    if(j%8===0){
     const t=shape()*2*PI
     g.beginPath();g.ellipse(X+cos(t)*13,Z+sin(t)*13,4,1.9,t,0,2*PI);g.fill()
    }
   }
  }
  for(const k of [0,509]){
   g.clearRect(k,0,3,512);g.clearRect(0,k,512,3)
  }
  return g.canvas
 }
 const leafMat=canvasMaterial(crownTexture(),true)
 leafMat.alphaToCoverage=true
 const bark=solid.clone()
 bark.onBeforeCompile=shader=>{
  shader.uniforms.barkNoise={value:noiseMap}
  shader.vertexShader='varying vec3 trunk;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntrunk=position;')
  shader.fragmentShader='varying vec3 trunk;uniform sampler2D barkNoise;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 xy=vec2(dot(trunk.xz,vec2(.73,1.)),trunk.y);
   float furrow=texture2D(barkNoise,xy*vec2(.43,.043)).b;
   float fleck=texture2D(barkNoise,xy*.135).g;
   diffuseColor.rgb*=.42+.85*furrow+.39*fleck;
  `)
 }
 const twig=new Batch(bark,128,175,true)
 // Each cluster has a 3D centre. Offset a small quad in the viewing plane,
 // keeping an upright vertical axis and a circular footprint in aerial views.
 const leafUV=[[0,0],[1,0],[1,1],[0,1]]
 const leafDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:leafMat.map,alphaTest:.47,side:T.DoubleSide})
 function orient(shader){
  shader.vertexShader='attribute vec3 pivot;attribute vec2 radii;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
   vec3 up=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);
   float ry=mix(radii.x,radii.y,abs(up.y));
   vec3 transformed=pivot+(uv.x*2.-1.)*radii.x*right+(uv.y*2.-1.)*ry*up;
   // Vary the silhouette without changing the UVs used for billboard geometry.
   float rotation=fract(dot(pivot,vec3(.113,.271,.417)))*1.6-.8;
   float c=cos(rotation),s=sin(rotation);
   vMapUv=mat2(c,s,-s,c)*(uv-.5)+.5;
  `)
 }
 leafMat.onBeforeCompile=orient
 leafDepth.onBeforeCompile=orient
 leafMat.side=T.FrontSide;leafMat.shadowSide=T.DoubleSide
 class Clusters extends Batch{
  flush(){
   const previous=scene.children.length
   super.flush()
   for(const mesh of scene.children.slice(previous)){
    const g=mesh.geometry,pos=g.attributes.position
    const centers=new Float32Array(pos.count*3),radii=new Float32Array(pos.count*2)
    for(let i=0;i<pos.count;i+=4){
     const x=(pos.getX(i)+pos.getX(i+2))*.5
     const y=(pos.getY(i)+pos.getY(i+2))*.5
     const z=(pos.getZ(i)+pos.getZ(i+2))*.5
     for(let j=i;j<i+4;j++){
      centers.set([x,y,z],j*3);radii.set([abs(x-pos.getX(j)),abs(y-pos.getY(j))],j*2)
      g.attributes.normal.setXYZ(j,.03,.91,.41)
     }
    }
    g.setAttribute('pivot',new T.BufferAttribute(centers,3))
    g.setAttribute('radii',new T.BufferAttribute(radii,2))
    mesh.customDepthMaterial=leafDepth;mesh.receiveShadow=false
   }
  }
 }
 const foliage=new Clusters(leafMat,128,245)
 const distant=new Clusters(leafMat,128,830,false,245+128*.71)
 const understory=new Clusters(leafMat,112,162)
 function leaf(target,x,z,y,w,h,c){
  target.put([[x-w,z,y-h],[x+w,z,y-h],[x+w,z,y+h],[x-w,z,y+h]],[0,1,2,0,2,3],c,leafUV,[.24,.24,1.21,1.21])
 }
 function stem(x,z,y,u,v,h,r,R){
  const n=6
  const p=(j,top)=>[(top?u:x)+cos(j*2*PI/n)*(top?R:r),(top?v:z)+sin(j*2*PI/n)*(top?R:r),top?h:y]
  const low=r>R*2?.63:.32,high=r>R*2?1:.63
  for(let i=0;i<n;i++)twig.put([p(i,0),p(i,1),p(i+1,1),p(i+1,0)],[0,1,2,0,2,3],i%3===0?0x524332:brown,null,[low,high,high,low])
 }
 const shade=new Batch(canvasMaterial((()=>{
  const g=makeCanvas(128),l=g.createRadialGradient(64,64,0,64,64,64)
  l.addColorStop(0,'rgba(24,18,8,.52)');l.addColorStop(.6,'rgba(26,22,10,.21)');l.addColorStop(1,'rgba(0,0,0,0)')
  g.fillStyle=l;g.fillRect(0,0,128,128);return g.canvas
 })()),128,120,false)
 shade.material.transparent=true;shade.material.depthWrite=false
 for(const [x,z,h,r,tone] of trees){
  if(blocked(x,z,.55)||roofY(x,z)>height(x,z)+.45)continue
  const y=height(x,z),angle=f()*PI
  const needle=h>6&&r/h<.225
  const c=new T.Color().setHSL(needle?.321:.212+f()*.068,.24+f()*.23,.37+(tone-65)*.0019)
  const half=min(h*.392,r*.68+h*.16),cy=y+h-half
  const radius=clamp(h*.018,.065,.43)
  if(h>2.65){
   segment(x,z,x,z,radius)
   stem(x,z,y-.32,x,z,y+.43,radius*1.52,radius)
   stem(x,z,y+.43,x+.12,z+.08,y+h*.78,radius,.045)
   for(let j=0;j<4;j++){
    const a=angle+j*2.35
    stem(x,z,y+h*(.22+.07*j),x+cos(a)*r*.69,z+sin(a)*r*.69,y+h*(.58+.04*j),radius*.41,.032)
   }
  }
  leaf(distant,x,z,cy,r*1.12,half*1.08,c)
  leaf(foliage,x,z,cy,r*.79,half*.86,c.clone().multiplyScalar(.69))
  for(let j=0;j<15;j++){
   const u=angle+j*2.39996,v=(j+.5)/15-.5
   const d=(needle?.37-v*.55:.59)*r*Math.sqrt(1.-v*v*3.1)
   const X=x+d*cos(u),Z=z+d*sin(u)
   const Y=cy+v*half*1.57
   const sunward=(89*sin(u)-45*cos(u))*.01
   const col=c.clone().multiplyScalar(.68+.33*f()+v*.58+.28*sunward)
   col.r*=1.+sunward*.14;col.b*=1.-sunward*.2
   const size=r*(needle?.39-v*.29:.43+.09*cos(j*2.4))
   leaf(foliage,X,Z,Y,size,half*(.34+.055*sin(j)),col)
  }
  const u=min(radius*5,1.25)
  const at=(a,b)=>[x+a*u,z+b*u,height(x+a*u,z+b*u)+.033]
  shade.quad(at(-1,-1),at(-1,1),at(1,1),at(1,-1),0xffffff,leafUV)
 }
 for(const [x,z,h] of survey.bushes){
  if(h<1.38||h>3.9||blocked(x,z,.45)||roofY(x,z)>height(x,z)+.45)continue
  const y=height(x,z),c=new T.Color().setHSL(.21+f()*.072,.27+f()*.17,.39+f()*.078),a=f()*PI
  for(let i=0;i<3;i++){
   const u=a+i*2*PI/3
   leaf(understory,x+cos(u)*.54,z+sin(u)*.54,y+h*.44,1.06,h*.59,c.clone().multiplyScalar(.72+i*.1))
  }
 }
 // Fill low gaps left by the two-metre shrub grid, using measured height and colour.
 const garden=randomSource(327)
 for(const [x,z,h,tone] of localDetail.plants){
  if(blocked(x,z,.43))continue
  const y=height(x,z)
  if(roofY(x,z)>y+.35)continue
  const c=new T.Color().setHSL(.212+garden()*.065,.3+garden()*.22,clamp(.19+tone*.002,.26,.49))
  const w=.52+garden()*.31
  leaf(understory,x,z,y+h*.37,w,h*.58,c.clone().multiplyScalar(.64))
  leaf(understory,x+.28*garden()-.14,z+.22*garden()-.11,y+h*.68,w*.8,h*.41,c)
 }
 for(const [tag,h,...pts] of plots.paths){
  if(tag!=='h')continue
  const c=new T.Color().setHSL(.23+garden()*.05,.37,.31+garden()*.07)
  for(let i=2;i<pts.length;i+=2){
   const x=pts[i-2],z=pts[i-1],a=pts[i],b=pts[i+1]
   const length=hypot(a-x,b-z),count=Math.ceil(length/.48)
   for(let j=0;j<count;j++){
    const t=(j+.29+.42*garden())/count,side=(garden()-.5)*.24
    const X=x+(a-x)*t+(b-z)*side/length,Z=z+(b-z)*t-(a-x)*side/length
    const y=height(X,Z)
    leaf(understory,X,Z,y+h*.52,.74,h*(.59+.09*garden()),c.clone().multiplyScalar(.85+garden()*.3))
   }
  }
 }
 foliage.flush();twig.flush();distant.flush();understory.flush();shade.flush()
}

