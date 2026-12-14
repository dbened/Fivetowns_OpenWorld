from pathlib import Path
src=Path('buildings.js').read_text(encoding="utf8")
src=src[:src.index(' // Project mapped solar')]
src+="""
 // Module masks are inferred from the aerial photos. Avoid metallic church roofs.
 for(const array of details.arrays){
  const [x,z]=array[0][0]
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
"""
Path('buildings.js').write_text(src,encoding="utf8")
html=Path("preview.html").read_text(encoding="utf8").replace('<script src="vegetation.js">','<script src="detail-data.js"></script>\n<script src="vegetation.js">')
Path("preview.html").write_text(html,encoding="utf8")
