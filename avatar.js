'use strict'
const avatar=new T.Group()
scene.add(avatar)
avatar.visible=false
const followPlayer=(()=>{
 const cloth=0xc45327,light=0xef8439,navy=0x203341,jeans=0x344c61,boot=0x382e28,skin=0xc78c67
 const mats=new Map()
 function joint(parent,x,y,z){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
 }
 function shape(parent,x,y,z,w,h,d,color,geo=new T.SphereGeometry(1,16,12)){
  if(!mats.has(color))mats.set(color,new T.MeshLambertMaterial({color}))
  const mesh=new T.Mesh(geo,mats.get(color))
  mesh.scale.set(w/2,h/2,d/2);mesh.position.set(x,y,z);parent.add(mesh)
  return mesh
 }
 function tube(parent,x,y,z,w,h,d,color,taper=.8){
  return shape(parent,x,y,z,w,h,d,color,new T.CylinderGeometry(1,taper,2,16))
 }
 const hips=joint(avatar,0,.91,0),body=joint(hips,0,.02,0)
 shape(hips,0,.01,0,.377,.27,.273,jeans)
 tube(body,0,.29,0,.459,.51,.31,cloth,.83)
 shape(body,0,.49,0,.508,.223,.324,cloth)
 tube(body,0,.052,0,.39,.066,.266,navy,1)
 tube(body,0,.61,0,.143,.16,.15,skin)
 shape(body,0,.558,.095,.395,.178,.296,light)
 const head=joint(body,0,.635,0)
 shape(head,0,.116,-.024,.232,.298,.25,skin)
 shape(head,0,.149,.019,.249,.252,.229,0x42342c)
 shape(head,0,.211,-.014,.269,.184,.284,navy)
 tube(head,0,.188,-.014,.276,.042,.291,0x314955,1)
 shape(head,0,.18,-.171,.23,.023,.209,navy)
 shape(head,0,.104,-.151,.04,.055,.048,skin)
 // Day pack, straps and reflective strip
 shape(body,0,.302,.173,.371,.48,.212,navy)
 shape(body,0,.248,.251,.302,.275,.113,0x3c5960)
 shape(body,0,.27,.305,.19,.026,.015,0xe4ddbe)
 const limbs=[]
 for(const s of [-1,1]){
  shape(head,s*.115,.105,-.012,.045,.077,.055,skin)
  shape(head,s*.044,.124,-.14,.017,.017,.012,boot)
  shape(body,s*.143,.398,0,.059,.412,.303,navy)
  const arm=joint(body,s*.239,.487,0),elbow=joint(arm,0,-.309,0)
  shape(arm,0,-.125,0,.15,.41,.162,cloth)
  shape(elbow,0,-.105,0,.126,.345,.133,light)
  tube(elbow,0,-.23,0,.114,.064,.125,navy,1)
  shape(elbow,0,-.308,0,.091,.157,.109,skin)
  const leg=joint(hips,s*.102,0,0),knee=joint(leg,0,-.416,0)
  shape(leg,0,-.185,0,.183,.532,.217,jeans)
  shape(knee,0,-.16,.007,.155,.49,.172,jeans)
  tube(knee,0,-.344,0,.147,.107,.166,boot)
  shape(knee,0,-.397,-.049,.168,.153,.297,boot)
  shape(knee,0,-.45,-.05,.17,.052,.301,0x171b20)
  limbs.push({s,leg,knee,arm,elbow})
 }
 let stride=0,blend=0,range=4.2
 return function(dt,y,dx,dz,now){
  const {x,z}=person,travel=hypot(dx,dz)
  const running=travel>.0001,falling=!flying&&(jump>0||vy<0)
  const target=running?Math.atan2(-dx,-dz):yaw
  const diff=target-avatar.rotation.y
  avatar.rotation.y+=Math.atan2(sin(diff),cos(diff))*(1-Math.exp(-dt*14))
  avatar.position.set(x,y,z)
  blend+=((running?1:0)-blend)*(1-Math.exp(-dt*14))
  stride+=travel*(sprint?2.12:4.15)
  const gait=sin(stride)*blend,breath=sin(now*.0026)
  hips.position.y=.907+(flying?.14+.028*breath:falling?.045:.036*abs(gait))
  body.rotation.x=flying?-.13-.38*blend:-(sprint?.24:.08)*blend+.012*breath
  body.rotation.y=falling||flying?0:.124*gait
  head.rotation.x=-body.rotation.x*.68+pitch*.26
  for(const {s,leg,knee,arm,elbow} of limbs){
   leg.rotation.x=flying?-.19*blend+s*.09:falling?s*.39+.16:s*gait*(sprint?.94:.61)
   knee.rotation.x=flying?-.34:falling?-.64:-.08-max(0,s*cos(stride))*blend*(sprint?1.18:.63)
   arm.rotation.z=s*(flying?1.18:falling?.86:.098)
   arm.rotation.x=flying?-.16:falling?-.18:-s*gait*(sprint?.83:.55)
   elbow.rotation.x=flying?.14:sprint&&running?1.12:.25
  }
  // Sample the sight line from the shoulder to the camera, including roofs in flight.
  const tilt=clamp(pitch-.16,-1.47,1.12),u=sin(yaw)*cos(tilt),v=cos(yaw)*cos(tilt)
  const pivot=y+1.39,desired=flying?5.5:4.2
  let clear=desired
  for(let d=.12;d<=desired+.1;d+=.1){
   const a=x+d*u,b=z+d*v,h=pivot-d*sin(tilt)
   if(h<surface(a,b)+.2||(h<height(a,b)+3&&blocked(a,b,.17))){
    clear=max(0,d-.13);break
   }
  }
  range=min(clear,range+(clear-range)*(1-Math.exp(-dt*8)))
  avatar.visible=range>.83
  camera.position.set(x+range*u,pivot-range*sin(tilt),z+range*v)
  camera.rotation.set(tilt,yaw,0,'YXZ')
 }
})()
