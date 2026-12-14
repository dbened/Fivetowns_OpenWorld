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
