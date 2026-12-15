'use strict'

const villageMap=(()=>{
 const layer=document.getElementById('map-layer')
 const canvas=document.getElementById('village-map')
 const overview=document.createElement('canvas')
 overview.width=0
 const ctx=canvas.getContext('2d')
 let prevX,prevZ,prevAngle,prevSize,prevMode
 function draw(){
  const {x,z}=driving?driver:person,angle=driving?driver.a:yaw
  const size=canvas.clientWidth
  if(!size||!photoMap.image.naturalWidth)return
  if(prevX===x&&prevZ===z&&prevAngle===angle&&prevSize===size&&prevMode===mapOpen)return
  prevX=x;prevZ=z;prevAngle=angle;prevSize=size;prevMode=mapOpen
  const resolution=Math.round(size*Math.min(2,devicePixelRatio))
  if(canvas.width!==resolution)canvas.width=canvas.height=resolution
  ctx.setTransform(resolution/size,0,0,resolution/size,0,0)
  ctx.fillStyle='#192e34';ctx.fillRect(0,0,size,size)
  // North up. The orthophoto covers exactly 2000 metres around the local origin.
  const scale=size/(mapOpen?2000:245)
  const px=size/2+(mapOpen?x*scale:0),py=size/2+(mapOpen?z*scale:0)
  const photo=photoMap.image
  if(mapOpen){
   // Resample the large aerial image only when the viewport changes.
   if(overview.width!==resolution){
    overview.width=overview.height=resolution
    const g=overview.getContext('2d')
    g.imageSmoothingQuality='high'
    g.drawImage(photo,0,0,resolution,resolution)
   }
   ctx.drawImage(overview,0,0,size,size)
  }else{
   ctx.imageSmoothingQuality='medium'
   ctx.drawImage(photo,px-(1000+x)*scale,py-(1000+z)*scale,2000*scale,2000*scale)
  }
  ctx.save()
  ctx.translate(px,py)
  ctx.rotate(-angle)
  ctx.lineJoin='round'
  ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(8,9);ctx.lineTo(0,5);ctx.lineTo(-8,9);ctx.closePath()
  ctx.strokeStyle='#10212a';ctx.lineWidth=6;ctx.stroke()
  ctx.strokeStyle='#ffffff';ctx.lineWidth=3;ctx.stroke()
  ctx.fillStyle='#ffab32';ctx.fill()
  ctx.restore()
 }
 function toggle(){
  mapOpen=!mapOpen
  next=0
  layer.classList.toggle('expanded',mapOpen)
  canvas.setAttribute('aria-label',mapOpen?'Gesamtkarte von Fünfstetten':'Minimap')
  draw()
 }
 document.addEventListener('pointerlockchange',()=>{
  if(mapOpen&&!document.pointerLockElement)toggle()
 })
 return {draw,toggle}
})()

