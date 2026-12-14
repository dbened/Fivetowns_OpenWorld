from pathlib import Path
def edit(path,changes):
 s=Path(path).read_text(encoding="utf8")
 for a,b in changes:
  assert a in s,a
  s=s.replace(a,b)
 Path(path).write_text(s,encoding='utf8')
edit('preview.html',[('<script src="streets.js">','<script src="outskirts.js"></script>\n<script src="streets.js">')])
edit('flora.js',[('if(blocked(x,z,.55))continue','if(blocked(x,z,.55)||roofY(x,z)>height(x,z)+.45)continue'),
 ('r*.74+h*.16','r*.68+h*.16'),('h*.43','h*.392'),('if(h<1.38||h>3.9||blocked(x,z,.45))','if(h<1.38||h>3.9||blocked(x,z,.45)||roofY(x,z)>height(x,z)+.45)'),
 ('new Batch(leafMat,128,830,false,365.88)','new Batch(leafMat,128,830,false,275+128*.71)')])
edit('ground.js',[('  diffuseColor.rgb=mix(base,aerial','  base*=1.-.19*mask.b*nearWeight;\n  diffuseColor.rgb=mix(base,aerial'),
 ('scene.add(new T.Mesh(outer,backdrop))',"""scene.add(new T.Mesh(outer,backdrop))
 // A short skirt covers the join between the 2 m and 10 m terrain meshes.
 const skirt=[],uvs=[]
 for(const s of [-1,1])for(const axis of [0,1]){
  function edge(t,depth){
   const x=axis?t:s*1000,z=axis?s*1000:t
   skirt.push(x,height(x,z)-depth,z)
   uvs.push((x+1000)*.0005,(1000-z)*.0005)
  }
  for(let t=-1000;t<1000;t+=2){
   edge(t,0);edge(t+2,0);edge(t,10)
   edge(t,10);edge(t+2,0);edge(t+2,10)
  }
 }
 const rim=new T.BufferGeometry()
 rim.setAttribute('position',new T.Float32BufferAttribute(skirt,3))
 rim.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
 scene.add(new T.Mesh(rim,new T.MeshBasicMaterial({side:T.DoubleSide,map:photoMap})))""")])
edit('play.js',[('let last=0,next=0','let last=0,next=0,boom=7'),
 ('animateVehicle(dt)','const frameTime=dt\n animateVehicle(dt)'),
 ('if(abs(speed)>1)look*=Math.exp(-dt*2)','if(abs(speed)>1&&performance.now()-lastLook>900)look*=Math.exp(-dt*2)'),
 ('onmousemove=e=>{','let lastLook=-Infinity\nonmousemove=e=>{'),
 ('if(driving)look-=e.movementX*.003','if(driving){look-=e.movementX*.003;lastLook=performance.now()}'),
 ("""  let angle=a+look,range=7
  for(let d=.6;d<7;d+=.3)if(blocked(x+d*sin(angle),z+d*cos(angle),.28)){range=d-.3;break}
  camera.position.set(x+range*sin(angle)*cos(pitch),car.position.y+1.6-range*sin(pitch),z+range*cos(angle)*cos(pitch))
  camera.lookAt(x,car.position.y+.9,z)""","""  const angle=a+look,vx=sin(angle)*cos(pitch),vz=cos(angle)*cos(pitch)
  let range=7
  for(let d=.55;d<7;d+=.21){
   const px=x+d*vx,pz=z+d*vz
   if(blocked(px,pz,.19)||height(px,pz)>car.position.y+1.33-d*sin(pitch)){
    range=max(.4,d-.24);break
   }
  }
  boom=min(range,boom+(range-boom)*(1-Math.exp(-7*frameTime)))
  const px=x+boom*vx,pz=z+boom*vz
  const lift=max(0,3.8-boom)*.59
  camera.position.set(px,max(height(px,pz)+.33,car.position.y+1.6-boom*sin(pitch)+lift),pz)
  camera.lookAt(x,car.position.y+.9,z)"""),
 ('function free(x,z){return !blocked(x,z,.36)&&!touches(x,z,driver,1.33)}','''function free(x,z){
   if(touches(x,z,driver,1.33))return false
   if(!blocked(x,z,.36))return true
   // Landing close to a wall must not trap the player inside the safety radius.
   if(!blocked(person.x,person.z,.36))return false
   return roofY(x,z)<=height(x,z)+.15&&!blocked(x,z,.012)
  }''')])

