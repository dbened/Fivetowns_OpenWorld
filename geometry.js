'use strict'
// Static geometry grouped by neighbourhood. Points in the construction helpers use [east,south,elevation].
const colors=new Map()
function rgb(hex){
 if(!colors.has(hex))colors.set(hex,new T.Color(hex))
 return colors.get(hex)
}
const solid=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
class Batch{
 constructor(material=solid,size=128,range=920,cast=true,near=0){
  Object.assign(this,{material,size,range,cast,near})
  this.cells=new Map()
 }
 put(vertices,indices,hex,uv,light){
  const [x,z]=vertices[0],cx=floor(x/this.size),cz=floor(z/this.size)
  const k=cx*10000+cz
  let cell=this.cells.get(k)
  if(!cell){
   cell={pos:[],color:[],tex:[],idx:[],cx,cz}
   this.cells.set(k,cell)
  }
  const {pos,color,tex,idx}=cell,base=pos.length/3
  const c=typeof hex==='object'?hex:rgb(hex)
  for(let i=0;i<vertices.length;i++){
   let [u,v,h]=vertices[i]
   const k=light?light[i]:1
   pos.push(u,h,v);color.push(c.r*k,c.g*k,c.b*k)
   if(uv)tex.push(uv[i][0],uv[i][1])
  }
  for(const id of indices)idx.push(id+base)
 }
 quad(a,b,c,d,hex,uv){
  this.put([a,b,c,d],[0,1,2,0,2,3],hex,uv)
 }
 // Rectangular prism on an arbitrary horizontal axis.
 box(x,z,y,dx,dz,w,depth,h,c){
  const pt=(i,j,k)=>[x+dx*i*w-dz*j*depth,z+dz*i*w+dx*j*depth,y+h*k]
  const a=pt(-.5,-.5,-.5),b=pt(.5,-.5,-.5),d=pt(-.5,.5,-.5),e=pt(.5,.5,-.5)
  const A=pt(-.5,-.5,.5),B=pt(.5,-.5,.5),D=pt(-.5,.5,.5),E=pt(.5,.5,.5)
  this.quad(a,b,B,A,c);this.quad(e,d,D,E,c);this.quad(d,a,A,D,c)
  this.quad(b,e,E,B,c);this.quad(A,B,E,D,c);this.quad(d,e,b,a,c)
 }
 flush(){
  for(const {pos,color,tex,idx,cx,cz} of this.cells.values()){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('color',new T.Float32BufferAttribute(color,3))
   if(tex.length)g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
   g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
   const mesh=new T.Mesh(g,this.material)
   mesh.receiveShadow=true;mesh.castShadow=this.cast
   scene.add(mesh)
   track(mesh,(cx+.5)*this.size,(cz+.5)*this.size,this.range+this.size*.71,this.near)
  }
  this.cells.clear()
 }
}
function canvasMaterial(canvas,transparent=false){
 return new T.MeshLambertMaterial({map:texture(canvas),side:T.DoubleSide,vertexColors:true,alphaTest:transparent?.44:0})
}
function labelPlane(str,x,z,y,w,h,dx,dz,foreground,background,scale=.70){
 const ctx=makeCanvas(512,128)
 ctx.fillStyle=background;ctx.fillRect(0,0,512,128)
 ctx.fillStyle=foreground;ctx.font='bold '+floor(128*scale)+'px Arial'
 ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillText(str,256,66,472)
 const mat=new T.MeshLambertMaterial({map:texture(ctx.canvas),side:T.DoubleSide,alphaTest:.3})
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat)
 mesh.position.set(x,y,z);mesh.rotation.y=-Math.atan2(dz,dx)
 scene.add(mesh);track(mesh,x,z,135)
 return mesh
}
