'use strict'
{
 const f=randomSource(762),brown=0x5c4d39
 // A leaf cluster texture with irregular edges, branch shadows, and sunward highlights.
 function crownTexture(){
  const g=makeCanvas(512)
  for(let i=0;i<220;i++){
   const a=f()*2*PI,r=Math.sqrt(f())*210,x=256+r*cos(a),z=256+r*sin(a)
   const size=19+f()*36
   const c=clamp(150-z*.16+f()*45,50,195)
   g.fillStyle='rgb('+c+','+c+','+c+')'
   g.beginPath();g.ellipse(x,z,size*.72,size*.48,a,0,2*PI);g.fill()
   for(let j=0;j<125;j++){
    const u=f()*2*PI,d=f()*size,X=x+cos(u)*d,Z=z+sin(u)*d
    const light=clamp(c+(f()-.32)*128+(z-Z)*.44,40,255)
    g.fillStyle='rgb('+light+','+light+','+light+')'
    g.beginPath();g.ellipse(X,Z,1.9+f()*6,1+f()*2.5,u,0,2*PI);g.fill()
   }
  }
  return g.canvas
 }
 const leafMat=canvasMaterial(crownTexture(),true)
 leafMat.alphaToCoverage=true
 const twig=new Batch(solid,128,175,true)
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
 const understory=new Clusters(leafMat,128,245)
 function leaf(target,x,z,y,w,h,c){
  target.quad([x-w,z,y-h],[x+w,z,y-h],[x+w,z,y+h],[x-w,z,y+h],c,leafUV)
 }
 function stem(x,z,y,u,v,h,r,R){
  const n=6
  const p=(j,top)=>[(top?u:x)+cos(j*2*PI/n)*(top?R:r),(top?v:z)+sin(j*2*PI/n)*(top?R:r),top?h:y]
  for(let i=0;i<n;i++)twig.quad(p(i,0),p(i,1),p(i+1,1),p(i+1,0),i%3===0?0x524332:brown)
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
   stem(x,z,y-.55,x+.12,z+.08,y+h*.78,radius,.045)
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
   const col=c.clone().multiplyScalar(.68+.33*f()+v*.38+.11*sin(u))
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
 foliage.flush();twig.flush();distant.flush();understory.flush();shade.flush()
}

