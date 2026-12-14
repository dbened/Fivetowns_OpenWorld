from pathlib import Path
src=Path('flora.js').read_text(encoding="utf8")
start=src.index(' const foliage=')
end=src.index(' function stem',start)
src=src[:start]+""" // Each cluster has a 3D centre. Offset a small quad in the viewing plane,
 // keeping an upright vertical axis and a circular footprint in aerial views.
 const leafUV=[[0,0],[1,0],[1,1],[0,1]]
 const leafDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:leafMat.map,alphaTest:.47,side:T.DoubleSide})
 function orient(shader){
  shader.vertexShader='attribute vec3 pivot;attribute vec2 radii;\\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
   vec3 up=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);
   float ry=mix(radii.x,radii.y,abs(up.y));
   vec3 transformed=pivot+(uv.x*2.-1.)*radii.x*right+(uv.y*2.-1.)*ry*up;
  `)
 }
 leafMat.onBeforeCompile=orient
 leafDepth.onBeforeCompile=orient
 leafMat.side=T.FrontSide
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
    mesh.customDepthMaterial=leafDepth
   }
  }
 }
 const foliage=new Clusters(leafMat,128,245)
 const distant=new Clusters(leafMat,128,830,false,245+128*.71)
 const understory=new Clusters(leafMat,128,245)
 function leaf(target,x,z,y,w,h,c){
  target.quad([x-w,z,y-h],[x+w,z,y-h],[x+w,z,y+h],[x-w,z,y+h],c,leafUV)
 }
""" +src[end:]
start=src.index('  for(let i=0;i<3;i++){')
end=src.index('  const u=min(radius',start)
src=src[:start]+"""  leaf(distant,x,z,cy,r*1.12,half*1.08,c)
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
""" +src[end:]
src=src.replace('  for(let i=0;i<3;i++)leaf(understory,x,z,y+h*.44,1.5,h*.63,a+PI*i/3,0,c)\n  leaf(understory,x,z,y+h*.72,1.3,1.2,a,1.17,c)',"""  for(let i=0;i<3;i++){
   const u=a+i*2*PI/3
   leaf(understory,x+cos(u)*.54,z+sin(u)*.54,y+h*.44,1.06,h*.59,c.clone().multiplyScalar(.72+i*.1))
  }""")
Path('flora.js').write_text(src,encoding='utf8')
src=Path("buildings.js").read_text(encoding="utf8")
src=src.replace('const tall=church&&eave-bottom>8&&eave<22','const tall=church&&eave-bottom>6.8&&eave<22&&bottom<7')
src=src.replace("const width=min(l/count*.42,chapel?.76:1.75),h=chapel?1.65:4.7,y=eave-h-(chapel?.5:1.95)","""const width=min(l/count*.42,chapel?.76:1.75)
     const wallTop=church&&l>18?15:eave
     const h=chapel?1.65:wallTop<13?3.16:4.7,y=wallTop-h-(chapel?.5:1.95)""")
src=src.replace('panel(trim,mid,y-.14,width+.31,h+.15,.036','panel(trim,mid,y-.14,width+.31,h+.15,.066').replace('panel(windows,mid,y,width,h,.058','panel(windows,mid,y,width,h,.098').replace('y+h,.059','y+h,.099').replace('width/2,.059','width/2,.099')
Path('buildings.js').write_text(src,encoding='utf8')

