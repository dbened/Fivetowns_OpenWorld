'use strict'
{
 // DOP20 observations in game coordinates. Each span follows the local ground slope.
 const near=new Batch(solid,96,116,false),main=new Batch(solid,112,214)
 const rng=randomSource(719)
 // Alpha cutouts keep the fine mesh and closely spaced wooden slats inexpensive.
 const atlas=makeCanvas(512,512)
 atlas.strokeStyle='#63716b';atlas.lineWidth=3
 for(let x=-256;x<768;x+=24){
  atlas.beginPath();atlas.moveTo(x,0);atlas.lineTo(x+192,256)
  atlas.moveTo(x,0);atlas.lineTo(x-192,256);atlas.stroke()
 }
 for(let x=0;x<512;x+=32){
  atlas.fillStyle=['#85654b','#967356','#785b48','#956e4e'][floor(rng()*4)]
  atlas.fillRect(x+3,268,24,240)
  atlas.fillStyle='#594632';atlas.fillRect(x+3,268,3,240)
  atlas.fillStyle='#b59875';atlas.fillRect(x+24,268,3,240)
  for(const y of [309,459]){
   atlas.fillStyle='#382e27';atlas.fillRect(x+13,y,4,4)
  }
 }
 const lattice=new Batch(canvasMaterial(atlas.canvas,true),112,124,false)
 lattice.material.alphaToCoverage=true
 function span(tag,h,x,z,a,b,wood,last){
  const length=hypot(a-x,b-z),u=(a-x)/length,v=(b-z)/length
  const y=height(x,z),Y=height(a,b)
  const pt=(t,w,r)=>[x+u*t-v*w,z+v*t+u*w,y+(Y-y)*t/length+r]
  function rail(batch,w,base,top,color,shift=0){
   const A=pt(0,shift-w,base),B=pt(length,shift-w,base),C=pt(length,shift+w,base),D=pt(0,shift+w,base)
   const E=pt(0,shift-w,top),F=pt(length,shift-w,top),G=pt(length,shift+w,top),H=pt(0,shift+w,top)
   batch.put([A,B,F,E],[0,1,2,0,2,3],color,null,[.67,.67,1,1])
   batch.put([C,D,H,G],[0,1,2,0,2,3],color,null,[.67,.67,1,1])
   batch.quad(E,F,G,H,color);batch.quad(A,E,H,D,color);batch.quad(B,C,G,F,color)
  }
  if(tag==='f'){
   const metal=wood?0x594638:0x46534c
   for(const t of last?[0,length]:[0]){
    const [px,pz,py]=pt(t,0,0)
    main.box(px,pz,py+h*.47,u,v,.085,.085,h+.19,metal)
    near.box(px,pz,py+h+.074,u,v,.108,.107,.041,wood?0x716050:0x88918e)
   }
   rail(main,.026,wood?h*.81:h-.046,wood?h*.87:h,metal)
   rail(near,.022,.14,.181,metal)
   const lo=wood?.009:.51,hi=wood?.489:.99
   lattice.quad(pt(0,0,.045),pt(length,0,.045),pt(length,0,h),pt(0,0,h),0xffffff,[[0,lo],[1,lo],[1,hi],[0,hi]])
  }else if(tag==='m'){
   rail(main,.121,-.18,h,0xb7af9e)
   rail(main,.157,h,h+.062,0x897f72)
  }else if(tag==='s'){
   rail(main,.39,-.07,h,0x73543c)
   rail(main,.46,h,h+.065,0x676863)
   for(let j=.08;j<h-.04;j+=.145)for(const d of [-.395,.395])
    rail(near,.012,j,j+.055,0x48301f,d)
  }else{
   rail(main,.085,-.08,h*.67,0x304827)
  }
 }
 for(const [tag,h,...pts] of plots.paths){
  const wood=tag==='f'&&rng()<.34
  for(let i=2;i<pts.length;i+=2){
   const x=pts[i-2],z=pts[i-1],a=pts[i],b=pts[i+1]
   const n=Math.ceil(hypot(a-x,b-z)/2.28)
   for(let j=0;j<n;j++){
    const X=x+(a-x)*j/n,Z=z+(b-z)*j/n,U=X+(a-x)/n,V=Z+(b-z)/n
    span(tag,h,X,Z,U,V,wood,j===n-1)
   }
   if(tag!=='h')segment(x,z,a,b,tag==='f'?.045:tag==='s'?.39:.13)
  }
 }
 for(const [tag,...p] of plots.items){
  if(tag==='r'||tag==='p'){
   const [x,z,r]=p,y=height(x,z),pool=tag==='p',h=pool?.91:.73
   const pt=(i,d,k)=>[x+cos(i*PI/12)*d,z+sin(i*PI/12)*d,y+k]
   for(let i=0;i<24;i++){
    const A=pt(i,r,h),B=pt(i+1,r,h),C=pt(i+1,r-.135,h),D=pt(i,r-.135,h)
    near.quad(A,B,C,D,pool?0xcbd6d0:0x2d515b)
    near.put([[x,z,y+h-.035],D,C],[0,1,2],pool?0x49a5b1:0x262d30)
    if(pool)near.quad(A,B,pt(i+1,r,-.4),pt(i,r,-.4),0x6a969e)
    if(i%4===0){
     const [a,b]=pt(i,r-.025,0)
     near.box(a,b,y+.25,1,0,.056,.056,.96,0x969fa1)
    }
   }
   continue
  }
  const corners=[]
  for(let j=0;j<8;j+=2)corners.push([p[j],p[j+1],height(p[j],p[j+1])])
  const terrace=tag==='t',glass=tag==='g',h=terrace?.055:glass?.74:.18
  const point=(t,w,r)=>corners[0].map((c,k)=>(1-w)*((1-t)*c+t*corners[1][k])+w*((1-t)*corners[3][k]+t*corners[2][k])+(k===2?r:0))
  const top=corners.map(([x,z,y])=>[x,z,y+h])
  near.quad(...top,glass?0x9eb8b6:terrace?0xa39482:0x58422e)
  for(let j=0;j<4;j++){
   const k=(j+1)%4
   near.quad(top[j],top[k],corners[k],corners[j],glass?0x7d9392:0x816249)
  }
  const rows=terrace?22:glass?5:4
  for(let j=0;j<rows;j++){
   const t=j/rows,w=t+(terrace?.08:glass?.045:.56)/rows
   near.quad(point(t,0,h+.016),point(w,0,h+.016),point(w,1,h+.016),point(t,1,h+.016),terrace?0x594531:glass?0xd4d7cf:0x42552a)
   if(tag==='b')for(let k=0;k<8;k++){
    const [x,z,y]=point((w+t)/2,(k+.5)/8,h+.07)
    near.box(x,z,y,1,0,.24,.25,.13+rng()*.16,k%2?0x597c34:0x66833c)
   }
  }
 }
 main.flush();near.flush();lattice.flush()
}
