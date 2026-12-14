'use strict'
// Cartographic ponds and sports grounds. Drawings follow the mapped corners and the terrain.
{
 const bank=new Batch(solid,96,490)
 const water=new T.MeshPhongMaterial({color:0x43696c,shininess:54,specular:0x93aeb4,side:T.DoubleSide})
 water.onBeforeCompile=shader=>{
  shader.uniforms.noise={value:noiseMap}
  shader.vertexShader='varying vec3 pondPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npondPos=position;')
  shader.fragmentShader='varying vec3 pondPos;uniform sampler2D noise;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  vec3 ray=normalize(cameraPosition-pondPos);
  float reflection=pow(1.-clamp(ray.y,0.,1.),3.);
  vec2 p=pondPos.xz*vec2(.21,1.);
  float ripples=texture2D(noise,p*.093).b+texture2D(noise,p*.31).r-1.;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.434,.485),.75*reflection);
  diffuseColor.rgb*=1.+ripples*.47;
  `)
 }
 for(const loop of features.water){
  const ring=loop.slice(0,-1).map(([x,z])=>new T.Vector2(x,z))
  const poly=new T.ShapeGeometry(new T.Shape(ring))
  const box=new T.Box2().setFromPoints(ring),center=box.getCenter(new T.Vector2())
  const h=height(center.x,center.y)+.135
  poly.rotateX(PI/2);poly.translate(0,h,0)
  const mesh=new T.Mesh(poly,water);mesh.receiveShadow=true;scene.add(mesh)
  loop.slice(1).forEach(([a,b],i)=>{
   const [x,z]=loop[i]
   segment(x,z,a,b,.09)
  })
 }
 function line(x,z,a,b,w,col){
  const L=hypot(a-x,b-z),n=Math.ceil(L/.8)
  const u=(a-x)/L,v=(b-z)/L
  function q(i,s){
   const X=x+(a-x)*i/n+s*v*w,Z=z+(b-z)*i/n-s*u*w
   return [X,Z,height(X,Z)+.052]
  }
  for(let i=0;i<n;i++)bank.quad(q(i,-.5),q(i,.5),q(i+1,.5),q(i+1,-.5),col)
 }
 const white=0xe7e6cd
 features.pitch.forEach(([a,b,c,d],id)=>{
  let w=hypot(b[0]-a[0],b[1]-a[1]),l=hypot(d[0]-a[0],d[1]-a[1])
  if(w>l){[b,d]=[d,b];[w,l]=[l,w]}
  const u=(b[0]-a[0])/w,v=(b[1]-a[1])/w
  const p=(s,t)=>[a[0]+u*(s+w*.5)+(d[0]-a[0])*(.5+t/l),a[1]+v*(s+w*.5)+(d[1]-a[1])*(.5+t/l)]
  const mark=(x,z,X,Z)=>line(...p(x,z),...p(X,Z),id<2?.114:.066,white)
  const A=min(w*.5-.28,id<2?34:id===5?7.43:5.48),B=min(l*.5-.17,id<2?52.5:id===5?13.5:11.87)
  mark(-A,0,A,0)
  for(const s of [-1,1]){
   mark(A*s,-B,A*s,B)
   mark(-A,B*s,A,B*s)
   if(id<2){
    for(const [half,depth] of [[20.16,16.5],[9.16,5.5]]){
     mark(-half,s*(B-depth),half,s*(B-depth))
     for(const side of [-1,1])mark(side*half,s*B,side*half,s*(B-depth))
    }
    const [x,z]=p(0,s*B)
    const py=height(x,z)+2.46
    bank.box(x,z,py,u,v,7.44,.115,.115,white)
    for(const side of [-1,1]){
     const [a,b]=p(side*3.66,s*B)
     const h=height(a,b)
     bank.box(a,b,(py+h)*.5,u,v,.12,.12,py-h+.1,white)
     segment(a,b,a,b,.07)
    }
   }else if(id<5){
    mark(-4.11,s*6.4,4.11,s*6.4)
    mark(s*4.11,-B,s*4.11,B)
    mark(0,0,0,s*6.4)
    const [x,z]=p(s*5.82,0)
    bank.box(x,z,height(x,z)+.51,u,v,.093,.093,1.08,0x353f37)
   }
  }
  if(id<2||id===5){
   const r=id===5?1.8:9.15
   for(let j=0;j<52;j++){
    const a=2*PI*j/52,b=2*PI*(j+1)/52
    mark(r*cos(a),r*sin(a),r*cos(b),r*sin(b))
   }
  }else{
   const [x,z]=p(0,0)
   bank.box(x,z,height(x,z)+.96,u,v,11.6,.044,.074,white)
   for(let i=1;i<10;i++)bank.box(x,z,height(x,z)+i*.092,u,v,11.6,.018,.014,0x39453b)
   segment(...p(-5.82,0),...p(5.82,0),.035)
  }
 })
 bank.flush()
}
