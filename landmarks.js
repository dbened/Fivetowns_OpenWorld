'use strict'
{
 const trim=new Batch(solid,128,520)
 const near=new Batch(solid,96,175)
 const facade=new Batch(windowMaterial,128,370,false)
 const chalk=0xf5eddb,stone=0xcabda6,copper=0x50857b,gold=0xd8ad52
 // St. Dionysius. The cadastral model terminates in an octagonal pyramid.
 // Replace this cap with a patinated copper cupola on the surveyed belfry.
 const x=-189.83,z=231.66,rotation=.044
 const profile=[[3.63,37.18],[3.86,37.35],[3.47,37.54],[3.04,37.76],[3.08,38.04],
  [3.36,38.64],[3.43,39.12],[3.22,39.77],[2.84,40.18],[2.27,40.61],
  [1.52,40.96],[.91,41.28],[.48,41.65],[.28,42.06],[.135,42.78],[.03,42.9]]
 function ring(r,y,j,n=48){
  const a=j*2*PI/n+rotation
  return [x+r*cos(a),z+r*sin(a),y]
 }
 for(let i=1;i<profile.length;i++)for(let j=0;j<48;j++){
  const a=ring(...profile[i-1],j),b=ring(...profile[i-1],j+1)
  const c=ring(...profile[i],j+1),d=ring(...profile[i],j)
  trim.quad(a,b,c,d,[0x558779,0x53887d,0x52847a,0x4d8177][j%4])
  indexRoof(a,b,c);indexRoof(a,c,d)
  const [r,h]=profile[i-1],[R,H]=profile[i]
  trim.quad(a,ring(r+.032,h,j+.12),ring(R+.032,H,j+.12),d,0x346357)
 }
 for(const [h,r,H,R,c,n] of [[37.08,3.83,37.24,3.92,chalk,8],[36.95,3.68,37.08,3.86,stone,8],
 [29.26,4.14,29.52,3.51,copper,8],[42.85,.17,43.06,.31,gold,16],[43.06,.31,43.32,.08,gold,16]]){
  for(let i=0;i<n;i++)trim.quad(ring(r,h,i+.5,n),ring(r,h,i+1.5,n),ring(R,H,i+1.5,n),ring(R,H,i+.5,n),c)
 }
 trim.box(x,z,43.99,1,0,.088,.09,1.56,gold)
 trim.box(x,z,44.22,1,0,1.04,.09,.092,gold)
 trim.box(x,z,44.22,0,1,1.04,.09,.092,gold)
 const clock=makeCanvas(384)
 clock.translate(192,192)
 for(const [r,color] of [[191,'#877453'],[184,'#efe3c1'],[177,'#2b3637'],[163,'#d7b86d'],[159,'#293636']]){
  clock.fillStyle=color;clock.beginPath();clock.arc(0,0,r,0,2*PI);clock.fill()
 }
 clock.textAlign='center';clock.textBaseline='middle'
 clock.font='bold 34px Georgia';clock.fillStyle='#ffedbd'
 for(const n of ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']){
  clock.fillText(n,0,-128)
  clock.fillRect(-2,-155,4,8)
  clock.rotate(PI/6)
 }
 for(const [a,len,w] of [[-1.04,92,12],[.92,133,7]]){
  clock.save();clock.rotate(a);clock.fillRect(-w/2,-len,w,len+18);clock.restore()
 }
 const dial=canvasMaterial(clock.canvas,true)
 const clockFaces=new Batch(dial,150,440,false)
 for(let i=0;i<4;i++){
  const angle=i*PI/2+rotation,u=cos(angle),v=sin(angle)
  const pt=(s,y,r)=>[x+u*r+v*s,z+v*r-u*s,y]
  const uv=[[0,0],[1,0],[1,1],[0,1]]
  const panel=(obj,r,y,w,h,c,tex)=>obj.quad(pt(-w,y,r),pt(w,y,r),pt(w,y+h,r),pt(-w,y+h,r),c,tex)
  panel(clockFaces,4.61,25.08,1.54,3.08,0xffffff,uv)
  panel(trim,3.42,30.23,.99,4.72,stone)
  panel(facade,3.45,30.4,.78,4.34,0xffffff,openingUV(15))
  for(let j=0;j<12;j++){
   const a=j*PI/12,b=a+PI/12
   trim.put([pt(0,34.71,3.46),pt(.78*cos(a),34.71+.78*sin(a),3.46),pt(.78*cos(b),34.71+.78*sin(b),3.46)],[0,1,2],0x423431)
  }
  for(const s of [-1.25,1.25]){
   const [px,pz]=pt(s,33,3.28)
   trim.box(px,pz,33,v,-u,.22,.33,7.44,chalk)
  }
  for(const h of [23.9,28.96]){
   const [px,pz]=pt(0,h,4.23)
   trim.box(px,pz,h,v,-u,8.94,.39,.2,stone)
  }
 }
 clockFaces.flush()
 // Cemetery retaining wall. Leave the observed openings on the path side.
 const wall=features.wall[0]
 for(let i=1;i<wall.length;i++){
  const [a,b]=wall[i-1],[c,d]=wall[i],len=hypot(a-c,b-d),n=Math.ceil(len/1.35)
  const dx=(c-a)/len,dz=(d-b)/len
  for(let j=0;j<n;j++){
   const x=a+(j+.5)*(c-a)/n,z=b+(j+.5)*(d-b)/n
   if((x>-170&&z>236&&z<244)||(x<-220&&z>231&&z<235)||(z<206&&x>-201&&x<-197))continue
   const top=max(height(x,z)+1.05,5.56)
   const bottom=min(height(x+dz,z-dx),height(x-dz,z+dx),height(x,z))-.55
   trim.box(x,z,(top+bottom)/2,dx,dz,len/n+.05,.48,top-bottom,0xdbcfb9)
   trim.box(x,z,top+.036,dx,dz,len/n+.07,.67,.14,0x945039)
   segment(x-dx*len/n*.5,z-dz*len/n*.5,x+dx*len/n*.5,z+dz*len/n*.5,.23)
  }
 }
 const f=randomSource(189)
 for(const [a,b] of details.markers){
  const y=height(a,b)
  if(roofY(a,b)>y+.5||y<3.6)continue
  const angle=b>247?-.24:.23,u=cos(angle),v=sin(angle)
  const rock=[0x74736d,0x514f4a,0x928977,0xb7ac9a][floor(f()*4)]
  near.box(a,b,y+.055,u,v,.88,1.35,.17,rock)
  near.box(a,b,y+.144,u,v,.71,1.16,.038,0x495238)
  near.box(a+v*.54,b-u*.54,y+.42,u,v,.53,.17,.72+f()*.46,rock)
  near.box(a,b,y+.23,u,v,.38,.28,.16,f()>.5?0x9b6b66:0xccbf8b)
 }
 trim.flush();near.flush();facade.flush()
}
{
 const detail=new Batch(solid,116,430)
 const glass=new Batch(windowMaterial,116,325,false)
 // Smaller copper cap of the Marienkapelle on the southeast corner of the choir.
 const cx=-98.4,cz=537.55
 const ring=(r,y,i)=>[cx+r*cos(PI*i/14),cz+r*sin(PI*i/14),y]
 let shape=[[1.19,16.62],[1.23,16.74],[1.03,16.85],[1.16,17.26],[1.12,17.54],
  [.93,17.85],[.52,18.1],[.24,18.26],[.08,18.65],[.018,18.81]]
 for(let j=1;j<shape.length;j++)for(let i=0;i<28;i++){
  const p=ring(...shape[j-1],i),q=ring(...shape[j-1],i+1),r=ring(...shape[j],i+1),s=ring(...shape[j],i)
  detail.quad(p,q,r,s,i%2?0x44796c:0x538573);indexRoof(p,q,r);indexRoof(p,r,s)
 }
 detail.box(cx,cz,19.05,1,0,.052,.054,.89,0xb68b41)
 detail.box(cx,cz,19.17,.73,.68,.55,.055,.06,0xb68b41)
 for(let i=0;i<4;i++){
  let a=i*PI/2-.68,u=cos(a),v=sin(a)
  let pt=(s,y)=>[cx+u*1.081+s*v,cz+v*1.081-s*u,y]
  glass.quad(pt(-.246,14.4),pt(.246,14.4),pt(.246,16),pt(-.246,16),0xffffff,openingUV(15))
 }
 // Roof lights and dormers measured in plan on DOP20, fitted to the LoD2 roof planes.
 function dormer(x,z,dx,dz,width,depth,sloping){
  const pt=(s,d,y)=>[x-dz*s-dx*d,z+dx*s-dz*d,y]
  const foot=roofY(x,z)
  const back=roofY(x-dx*depth,z-dz*depth)
  if(back-foot<.6||back-foot>4.8)return
  const head=min(foot+1.67,back+.12),w=width*.5
  const cream=0xe6d4b8,frame=0x594a40,roof=sloping?0x974834:0x554c4a
  detail.quad(pt(-w,0,foot-.4),pt(w,0,foot-.4),pt(w,0,head),pt(-w,0,head),cream)
  for(const u of [-w,w])detail.quad(pt(u,0,foot-.35),pt(u,depth,back-.32),pt(u,depth,back+.1),pt(u,0,head),frame)
  const W=w*.74
  glass.quad(pt(-W,-.035,foot+.15),pt(W,-.035,foot+.15),pt(W,-.035,head-.11),pt(-W,-.035,head-.11),0xffffff,openingUV(0))
  function cap(a,b,c,d){
   detail.quad(a,b,c,d,roof)
   indexRoof(a,b,c);indexRoof(a,c,d)
  }
  if(sloping){
   const peak=pt(0,-.08,head+.61)
   detail.put([pt(-w,0,head),pt(w,0,head),peak],[0,1,2],cream)
   for(const u of [-w-.14,w+.14])cap(pt(u,-.19,head),pt(u,depth,back+.06),pt(0,depth,back+.12),peak)
  }else cap(pt(-w-.1,-.15,head+.05),pt(w+.1,-.15,head+.05),pt(w+.1,depth,back+.07),pt(-w-.1,depth,back+.07))
 }
 for(let i=0;i<6;i++){
  dormer(49.02-i*1.47,-8.84+i*3.59,.927,.375,2.08,2.82,false)
  dormer(38.85-i*1.46,-13.12+i*3.6,-.927,-.375,1.52,2.57,true)
 }
 for(let i=0;i<3;i++)dormer(39.1-i*1.14,13.43+i*2.83,.927,.375,1.31,1.97,false)
 for(let i=0;i<6;i++)dormer(-4.3+i*3.54,5.83+i*1.42,.375,-.927,1.26,1.63,false)
 detail.flush();glass.flush()
}
