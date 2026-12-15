'use strict'
{
 const walls=new Batch(shellMaterial),roofs3D=new Batch(tileMaterial),trim=new Batch(solid,96,125,false)
 const close=new Batch(solid,64,62,false)
 // One cutout texture for geraniums, with individual silhouettes against the glass.
 const petals=makeCanvas(512,128),seed=randomSource(842)
 for(let i=0;i<620;i++){
  const x=12+seed()*488,y=93+seed()*32-49*abs(sin(x*.029))
  petals.fillStyle=['#29432a','#425827','#69843d','#526d34'][i%4]
  petals.beginPath();petals.ellipse(x,y,5+seed()*10,5+seed()*6,seed()*PI,0,PI*2);petals.fill()
 }
 for(let i=0;i<32;i++){
  const x=18+seed()*476,y=63+seed()*32-43*abs(sin(x*.029))
  for(let j=0;j<20;j++){
   petals.fillStyle=['#962735','#ba1c33','#e74144','#ff7462'][floor(seed()*4)]
   petals.beginPath();petals.arc(x+seed()*22-11,y+seed()*17-8,3+seed()*4,0,PI*2);petals.fill()
  }
 }
 const blooms=new Batch(canvasMaterial(petals.canvas,true),112,88,false)
 const windows=new Batch(windowMaterial,128,480,false)
 const largeTrim=new Batch(solid,128,320)
 const solar=new Batch(solid,144,640)
 const homes=[0xf1eddf,0xe6ded0,0xeee7d3,0xf3efe5,0xe3e1da,0xe6d7bd,0xefdfb4,0xe8c5a8,0xeee9df,0xe8e8e4]
 const other=[0xc9c5b9,0xcac1b2,0xdedacc,0xc6b79f,0xe9e5d7,0xd8d2bb]
 const shutterColors=[0x435648,0x694339,0x626664,0x345145,0x78503a]
 let rng=randomSource(4814)
 const pick=a=>a[floor(rng()*a.length)]
 function info(p){
  let a=p[0],b=p[1],l=0
  for(const u of p)for(const v of p){
   const d=hypot(u[0]-v[0],u[1]-v[1])
   if(d>l){l=d;a=u;b=v}
  }
  if(l<.025)return
  const dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l
  const x=a[0],z=a[1],bottom=min(...p.map(v=>v[2]))
  const pts=p.map(([u,v,h])=>[(u-x)*dx+(v-z)*dz,h])
  // CityGML polygon winding supplies the outside normal, including re-entrant corners.
  const wind=pts.reduce((s,[u,v],i)=>s+u*pts[(i+1)%p.length][1]-v*pts[(i+1)%p.length][0],0)
  const side=wind>0?1:-1
  const pt=(s,y,d=0)=>[x+dx*s-dz*d*side,z+dz*s+dx*d*side,y]
  const eave=min(...p.map(v=>v[2]).filter(v=>v>bottom+1.25))
  return {x,z,dx,dz,bottom,eave,l,pt,pts,side,p}
 }
 function closest(w){
  if(w.l<3.1)return 10000
  const m=w.pt(w.l*.5,0,1.3)
  let distance=80
  for(const road of streets){
   if(m[0]<min(road[0],road[2])-distance||m[0]>max(road[0],road[2])+distance||
      m[1]<min(road[1],road[3])-distance||m[1]>max(road[1],road[3])+distance)continue
   distance=min(distance,dist(m[0],m[1],road)+(road[5]<2?3:0))
  }
  return distance+.8*abs(w.bottom-height(m[0],m[1]))+4/w.l
 }
 function finishWall(w,style){
  const {p,pts,pt,bottom,eave,dx,dz,l}=w
  const {wall,home,church,chapel,garage,entrance,frame,shutter,door,inn}=style
  const low=p.map(([x,z,y])=>[x,z,y===bottom?min(bottom-.6,height(x,z)-.66):y])
  const flat=pts.map(([s],i)=>new T.Vector2(s,low[i][2]))
  const tri=T.ShapeUtils.triangulateShape(flat,[]).flat()
  walls.put(low,tri,wall,low.map((v,i)=>[pts[i][0],v[2]-bottom]))
  if(!Number.isFinite(eave)||l<.55||eave-bottom<1.6)return
  function panel(batch,mid,y,width,h,offset,c,uv){
   const a=mid-width*.5,b=mid+width*.5
   batch.quad(pt(a,y,offset),pt(b,y,offset),pt(b,y+h,offset),pt(a,y+h,offset),c,uv)
  }
  function block(batch,s,y,d,width,depth,h,c){
   const [x,z]=pt(s,y,d)
   batch.box(x,z,y,dx,dz,width,depth,h,c)
  }
  panel(trim,l*.5,bottom-1.6,l,1.97,.018,church?0xb5ab96:0xa8a399)
  function headroom(s){
   let highest=bottom
   for(let j=0;j<pts.length;j++){
    const [a,h]=pts[j],[b,k]=pts[(j+1)%pts.length]
    if(a===b||s<min(a,b)||s>max(a,b))continue
    highest=max(highest,h+(k-h)*(s-a)/(b-a))
   }
   return highest
  }
  const ridge=max(...pts.map(v=>v[1]))
  // Soft occlusion beneath the actual roof profile, including pitched gables.
  if(!church&&!chapel)for(let j=0;j<pts.length;j++){
   const [a,y]=pts[j],[b,h]=pts[(j+1)%pts.length]
   if(abs(a-b)<.12||min(y,h)<eave-.44)continue
   const verts=[pt(a,y,.024),pt(b,h,.024),pt(b,h-.52,.024),pt(a,y-.52,.024)]
   trim.put(verts,[0,1,2,0,2,3],wall,null,[.42,.42,1,1])
  }
  if(abs(headroom(.15)-headroom(l-.15))<.32&&ridge<eave+.5&&l>1.5){
   block(largeTrim,l/2,eave-.07,.095,l+.16,.32,.15,0x55483b)
   block(trim,l/2,eave-.135,.26,l+.2,.105,.116,0x635f59)
   if(l>5)block(trim,.22,(eave+bottom)/2-.18,.081,.099,.098,eave-bottom+.35,0x85817c)
  }
  if(ridge>eave+.5&&l>1.8&&!church){
   for(let j=0;j<pts.length;j++){
    const [a,y]=pts[j],[b,h]=pts[(j+1)%pts.length]
    if(abs(a-b)<.35||min(y,h)<eave-.44||max(y,h)<eave+.35)continue
    // Gable barges and overhanging tile lips
    largeTrim.quad(pt(a,y-.17,.225),pt(b,h-.17,.225),pt(b,h+.047,.225),pt(a,y+.047,.225),0x6a4836)
    largeTrim.quad(pt(a,y+.044,.225),pt(b,h+.044,.225),pt(b,h+.044),pt(a,y+.044),style.roofColor)
    largeTrim.quad(pt(a,y-.17,.225),pt(b,h-.17,.225),pt(b,h-.17),pt(a,y-.17),0x5d4938)
   }
  }
  if(l<2.1)return
  if(inn&&abs(l-10.03)<.18&&w.x<-119){
   // West-facing gable of the inn on Marktplatz.
   const border=0x9e4b38,cream=0xfff6df
   for(const [mid,y,wid,h] of [[1.38,1.98,1.4,1.5],[8.65,1.98,1.4,1.5],
      [1.31,4.96,1.18,1.53],[3.77,4.96,1.18,1.53],[6.26,4.96,1.18,1.53],[8.72,4.96,1.18,1.53],
      [3.44,7.85,1.01,1.26],[6.59,7.85,1.01,1.26],[5.01,10.18,.72,.92]]){
    panel(trim,mid,y-.105,wid+.26,h+.25,.03,border)
    panel(windows,mid,y,wid,h,.062,cream,openingUV(7))
    block(trim,mid,y-.16,.083,wid+.39,.21,.089,cream)
   }
   const [px,pz]=pt(5.02,0,.62),doorY=height(px,pz)-.02
   panel(trim,5.02,doorY,1.94,2.52,.045,border)
   panel(windows,5.02,doorY,1.68,2.37,.071,cream,openingUV(8))
   block(trim,5.02,doorY+.06,.31,2.06,.7,.13,0xada99d)
   const [sx,sz]=pt(5.02,4.12,.1)
   labelPlane('Landgasthof Sonne',sx,sz,4.12,5.48,.78,dx*w.side,dz*w.side,'#7e3022','#f7e9cc',.72)
   return
  }
  if(church||chapel){
   if(church&&bottom>25)return
   const tall=church&&eave-bottom>6.8&&eave<22&&bottom<7
   if(tall||chapel){
    const count=max(1,Math.round(l/(chapel?3.7:5.5)))
    for(let i=0;i<count;i++){
     let mid=(i+.5)*l/count
     const width=min(l/count*.42,chapel?.76:1.75)
     const wallTop=church&&l>18?15:eave
     const h=chapel?1.65:wallTop<13?3.16:4.7,y=wallTop-h-(chapel?.5:1.95)
     if(y<bottom+.1)continue
     panel(trim,mid,y-.14,width+.31,h+.15,.066,0xe5d6b3)
     panel(windows,mid,y,width,h,.098,0xc6d4d7,openingUV(7))
     const arch=[pt(mid,y+h,.099)]
     for(let j=0;j<=16;j++)arch.push(pt(mid+cos(j*PI/16)*width/2,y+h+sin(j*PI/16)*width/2,.099))
     trim.put(arch,Array.from({length:16},(_,i)=>[0,i+1,i+2]).flat(),0x536673)
     block(trim,mid,y-.075,.095,width+.4,.22,.17,0xe6dfc9)
    }
   }
   return
  }
  const isFront=w===entrance
  const bays=max(1,floor((l+.55)/(home?3.18:4.3)))
  const gap=l/bays,doorBay=floor(bays*.5)
  if(garage&&isFront){
   const doors=clamp(floor(l/3.2),1,4)
   for(let j=0;j<doors;j++){
    const s=(j+.5)*l/doors,width=min(4.5,l/doors-.5),[px,pz]=pt(s,0)
    const y=height(px,pz)-.055,h=min(eave-y-.22,l>10?3.6:2.31)
    if(h>1.4)panel(windows,s,y,width,h,.045,0xffffff,openingUV(door))
   }
  }
  if(!home&&l<4.4)return
  if(garage&&ridge-bottom<4.4)return
  if(!home&&!isFront&&rng()<.28)return
  const levels=style.palace?3:clamp(Math.round((eave-bottom)/3),1,3)
  if(style.palace&&eave-bottom>8&&l>2){
   for(const s of [.19,l-.19])block(largeTrim,s,(eave+bottom)*.5,.04,.36,.19,eave-bottom,0xe6d6b7)
   block(largeTrim,l/2,eave-.36,.07,l,.19,.2,0xdfd1b3)
  }
  const rise=clamp((eave-bottom)/levels,2.65,style.palace?4.3:3.38)
  for(let f=0;f<=levels;f++){
   const attic=f===levels
   if(attic&&(style.palace||!home||ridge<eave+2.42))continue
   for(let j=0;j<bays;j++){
    const mid=(j+.5)*gap,[px,pz]=pt(mid,0,.4)
    if(isFront&&f===0&&garage)continue
    if(isFront&&f===0&&j===doorBay&&home){
     const y=height(px,pz)-.03
     if(y+2.23<headroom(mid)){
      panel(windows,mid,y,1.24,2.22,.041,0xffffff,openingUV(door))
      block(trim,mid,y+2.32,.27,1.65,.69,.1,0x574839)
      block(trim,mid,y+.055,.18,1.48,.5,.16,0x9e9a90)
      const side=mid+min(.92,gap*.41)
      block(close,side,y+1.24,.099,.31,.16,.29,0x42494b)
      panel(close,side,y+1.27,.25,.034,.183,0x171d20)
      panel(close,side,y+1.17,.145,.045,.184,0xd1cdc0)
      for(const sign of [-1,1]){
       block(close,mid+sign*.691,y+1.13,.073,.12,.15,2.26,0xc0b29e)
       block(close,mid+sign*.67,y+2.13,.21,.052,.39,.06,0x383936)
      }
      continue
     }
    }
    const y=bottom+f*rise+(home?.96:1.48)
    const width=min(gap*.54,attic?.95:home?1.32:1.63),h=attic?1.12:home?1.38:.79
    if(y+h+.18>min(headroom(mid-width*.53),headroom(mid+width*.53))||y<height(px,pz)+.17)continue
    panel(windows,mid,y,width,h,.046,0xffffff,openingUV(home?frame:4))
    block(trim,mid,y-.038,.093,width+.17,.197,.09,0xbcb8af)
    if(home&&!style.palace){
     // Plaster surrounds with recessed glass, metal blind boxes and a sill drip.
     const reveal=frame===2?0xb9a997:0xe9e5d9
     for(const a of [-1,1]){
      const s=mid+a*width*.5
      panel(close,s+a*.043,y,.086,h,.107,reveal)
      close.quad(pt(s,y,.044),pt(s,y,.108),pt(s,y+h,.108),pt(s,y+h,.044),0x9f9689)
     }
     panel(close,mid,y+h,width+.172,.118,.107,reveal)
     close.quad(pt(mid-width*.5,y+h,.045),pt(mid+width*.5,y+h,.045),pt(mid+width*.5,y+h,.108),pt(mid-width*.5,y+h,.108),0x675f56)
     panel(close,mid,y-.088,width+.18,.027,.194,0x746e64)
     if(!attic&&!shutter&&frame!==2){
      const drop=(j*5+f*3+frame)%11===1?h*.38:.046+.036*((j+f+frame)%3)
      panel(close,mid,y+h-drop,width,drop,.074,0xc3bfb6)
      panel(close,mid,y+h-drop,width,.022,.079,0x747474)
      if(drop>.25)for(let k=.05;k<drop;k+=.052)panel(close,mid,y+h-k,width,.009,.076,0x918d86)
     }
     if(!attic&&gap>2.65&&style.flowers&&f===style.flowers-1){
      block(close,mid,y+.084,.185,width*.83,.237,.17,0x884735)
      block(close,mid,y+.156,.185,width*.86,.252,.045,0xae6041)
      panel(blooms,mid,y+.092,width*.94,.34,.294,0xffffff,[[0,0],[1,0],[1,1],[0,1]])
     }
    }
    if(shutter&&gap>width*2.08&&!attic){
     for(const side of [-1,1]){
      const j=mid+side*(width*.736)
      panel(trim,j,y,width*.438,h,.059,shutter)
      for(const v of [.095,h-.095])panel(trim,j,y+v,width*.445,.052,.066,0x343a33)
     }
    }
   }
  }
 }
 for(let id=0;id<houses.length;id++){
  const house=houses[id],code=land.functions[id],church=code===3041,chapel=code===3043
  const ww=house.filter(a=>a[0]===1).map(a=>info(a[1])).filter(Boolean)
  // The palace occupies two adjoining cadastral solids carrying different use codes.
  const palace=house.some(([t,p])=>t===0&&p.some(([x,z])=>abs(x-41.25)<.03&&abs(z-12.33)<.03))
  const home=palace||code===1000||code>=3000,garage=!home
  const inn=house.some(([t,p])=>t===0&&p.some(([x,z])=>abs(x+125.49)<.05&&abs(z-132.86)<.05))
  const wall=church||chapel||palace||inn?0xf9f3de:pick(home?homes:other)
  const roofColor=new T.Color(...survey.roof[id].map(c=>c/255)).convertSRGBToLinear()
  let entrance,score=Infinity
  for(const w of ww){
   const d=closest(w)
   if(d<score){score=d;entrance=w}
  }
  const style={palace,roofColor,inn,wall,home,garage,church,chapel,entrance,frame:pick([0,0,1,1,2,3,4,5,6]),door:pick(home?[8,9,10,11]:[12,12,13,14]),shutter:home&&rng()<.29?pick(shutterColors):0}
  if(palace)Object.assign(style,{frame:7,shutter:0,door:8})
  if(code===1000&&!palace&&id%5===1)style.flowers=id%2+1
  for(const w of ww){
   const a=w.pt(0,0),b=w.pt(w.l,0)
   segment(...a.slice(0,2),...b.slice(0,2))
   finishWall(w,style)
  }
  const ridges=new Set()
  for(const [type,p] of house){
   if(type===0){
    p.forEach(([a,b],i)=>{const [c,d]=p[(i+1)%p.length];segment(a,b,c,d)})
   }
   if(type!==2)continue
   const flat=p.map(([a,b])=>new T.Vector2(a,b))
   const triangles=T.ShapeUtils.triangulateShape(flat,[])
   if(church&&min(...p.map(v=>v[2]))>=37)continue
   if(chapel&&min(...p.map(v=>v[2]))>16.5&&abs(p[0][0]+98)<3)continue
   for(const [i,j,k] of triangles)indexRoof(p[i],p[j],p[k])
   const [a,b]=p.reduce((best,v,i)=>{
    const u=p[(i+1)%p.length]
    return abs(v[2]-u[2])<.15&&hypot(v[0]-u[0],v[1]-u[1])>hypot(best[0][0]-best[1][0],best[0][1]-best[1][1])?[v,u]:best
   },[p[0],p[0]])
   const yaw=Math.atan2(b[1]-a[1],b[0]-a[0])
   const flatRoof=max(...p.map(v=>v[2]))-min(...p.map(v=>v[2]))<.18
   if(palace)roofColor.set(code===1000?0x574e4b:0xc66841)
   if(!flatRoof&&!church){
    const high=max(...p.map(v=>v[2]))
    for(let i=0;i<p.length;i++){
     const a=p[i],b=p[(i+1)%p.length]
     if(min(a[2],b[2])<high-.18)continue
     const [x,z,h]=a,u=b[0]-x,v=b[1]-z,len=hypot(u,v)
     const id=Math.round((x+b[0])*10)+':'+Math.round((z+b[1])*10)
     if(len<1.6||ridges.has(id))continue
     ridges.add(id)
     largeTrim.box(x+u/2,z+v/2,(h+b[2])/2+.026,u/len,v/len,len+.14,.212,.126,roofColor.clone().multiplyScalar(.79))
    }
   }
   roofs3D.put(p,triangles.flat(),church?(flatRoof?0x659387:0xb75634):roofColor,
    p.map(([x,z,h])=>[x*cos(yaw)+z*sin(yaw),flatRoof?z*cos(yaw)-x*sin(yaw):h*1.35]))
  }
 }
 for(const [x,z,y,h,a] of localDetail.caps){
  if(abs(roofY(x,z)-y)>.45)continue
  const u=cos(a),v=sin(a)
  largeTrim.box(x,z,y+h*.5-.25,u,v,.59,.48,h+.5,0x945f49)
  largeTrim.box(x,z,y+h,u,v,.72,.62,.11,0x554f49)
  trim.box(x,z,y+h+.063,u,v,.47,.36,.025,0x242526)
 }
 walls.flush();roofs3D.flush();trim.flush();largeTrim.flush();windows.flush();close.flush();blooms.flush()

 // Module masks are inferred from the aerial photos. Avoid metallic church roofs.
 for(const array of details.arrays){
  const [x,z]=array[0][0]
  if(x>0&&x<54&&z>-45&&z<56)continue
  if(x>-218&&x<-181&&z>225&&z<251)continue
  for(const corners of array)solar.put(corners,[0,1,2,2,3,0],pick([0x29465e,0x263e57,0x2d455b]))
 }
 // Ground-mounted solar park, from individual OSM table outlines.
 const mount=new Batch(solid,128,265)
 for(const p of features.solar){
  if(p.length!==5)continue
  const [a,b,,d]=p,ux=b[0]-a[0],uz=b[1]-a[1],vx=d[0]-a[0],vz=d[1]-a[1]
  function point(u,v){
   const x=a[0]+u*ux+v*vx,z=a[1]+u*uz+v*vz
   return [x,z,height(x,z)+1.55-(z-a[1])*0.35]
  }
  const U=clamp(Math.round(hypot(ux,uz)/1.52),1,15),V=clamp(Math.round(hypot(vx,vz)/1.09),1,15)
  for(let i=0;i<U;i++)for(let j=0;j<V;j++){
   const corners=[[.012,.013],[.988,.013],[.988,.987],[.012,.987]].map(([u,v])=>point((i+u)/U,(j+v)/V))
   solar.put(corners,[0,1,2,2,3,0],pick([0x233d57,0x253d55,0x2a4259]))
  }
  const m=point(.5,.02),n=point(.5,.98)
  segment(m[0],m[1],n[0],n[1],.55)
  for(const v of [.15,.52,.85]){
   let [x,z,y]=point(.5,v)
   mount.box(x,z,y-.72,1,0,.11,.11,1.52,0x777977)
  }
 }
 mount.flush();solar.flush()
}
