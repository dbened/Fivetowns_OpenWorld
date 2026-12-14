from pathlib import Path
src=Path('engine.js').read_text(encoding="utf8")
src=src.replace('renderer.shadowMap.enabled=true','renderer.shadowMap.enabled=true\nrenderer.shadowMap.autoUpdate=false')
src=src.replace('function updateScene(){',"""let shadowCarX=null,shadowCarZ=null,shadowAngle=null
function updateScene(){""")
src=src.replace(' sun.target.position.set(sx,height(sx,sz),sz)',""" if(sun.target.position.x!==sx||sun.target.position.z!==sz||shadowCarX!==driver.x||shadowCarZ!==driver.z||shadowAngle!==driver.a){
  renderer.shadowMap.needsUpdate=true
  shadowCarX=driver.x;shadowCarZ=driver.z;shadowAngle=driver.a
 }
 sun.target.position.set(sx,height(sx,sz),sz)""")
src=src.replace('const rand=randomSource(678)\n','')
Path('engine.js').write_text(src,encoding="utf8")
src=Path('ground.js').read_text(encoding='utf8')
src=src.replace('  base*=1.-.19*mask.b*nearWeight;','  base*=1.-.49*mask.b;')
src=src.replace('  diffuseColor.rgb=mix(base,aerial,smoothstep(.38,2.4,pixel));','  diffuseColor.rgb=mix(base,aerial*(1.-.22*mask.b),smoothstep(.38,2.4,pixel));')
src=src.replace(' outer.computeVertexNormals()',""" // The middle of this grid is completely hidden by the detailed terrain.
 const outerIndex=[]
 for(let i=0;i<outer.index.count;i+=3){
  let a=outer.index.getX(i),b=outer.index.getX(i+1),c=outer.index.getX(i+2)
  if([a,b,c].some(j=>max(abs(pos.getX(j)),abs(pos.getZ(j)))>995))outerIndex.push(a,b,c)
 }
 outer.setIndex(outerIndex)
 outer.computeVertexNormals()""")
Path('ground.js').write_text(src,encoding="utf8")
src=Path('flora.js').read_text(encoding="utf8").replace('leafMat.side=T.FrontSide','leafMat.side=T.FrontSide;leafMat.shadowSide=T.DoubleSide')
Path('flora.js').write_text(src,encoding="utf8")
src=Path('vehicle.js').read_text(encoding="utf8")
src=src.replace('function animateVehicle(dt){',"""// Combine rigid parts sharing a material to limit draw calls. Wheel hubs stay independent.
function joinParts(group){
 const parts=new Map()
 for(const mesh of group.children)if(mesh.isMesh){
  if(!parts.has(mesh.material))parts.set(mesh.material,[])
  parts.get(mesh.material).push(mesh)
 }
 for(const [material,meshes] of parts){
  if(meshes.length<2)continue
  const p=[],n=[],uv=[],idx=[]
  for(const mesh of meshes){
   mesh.updateMatrix()
   const g=mesh.geometry.applyMatrix4(mesh.matrix)
   const start=p.length/3,attrs=g.attributes
   for(const i of g.index.array)idx.push(start+i)
   p.push(...attrs.position.array);n.push(...attrs.normal.array)
   if(attrs.uv)uv.push(...attrs.uv.array)
   else for(let j=0;j<attrs.position.count;j++)uv.push(0,0)
   group.remove(mesh);g.dispose()
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  const mesh=new T.Mesh(g,material);mesh.castShadow=mesh.receiveShadow=true
  group.add(mesh)
 }
}
joinParts(car)
for(const {wheel} of wheels)joinParts(wheel)
function animateVehicle(dt){""")
Path('vehicle.js').write_text(src,encoding="utf8")

