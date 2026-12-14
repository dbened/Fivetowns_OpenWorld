from pathlib import Path
src=Path('buildings.js').read_text(encoding='utf8')
src=src.replace('const {wall,home,church,chapel,garage,entrance,frame,shutter,door}=style','const {wall,home,church,chapel,garage,entrance,frame,shutter,door,inn}=style')
src=src.replace('  if(l<2.1)return',"""  if(l<2.1)return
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
   block(trim,5.02,doorY+.06,.31,2.06,.7,.13,stoneStep)
   const [sx,sz]=pt(5.02,4.12,.1)
   labelPlane('Landgasthof Sonne',sx,sz,4.12,5.48,.78,dx*w.side,dz*w.side,'#7e3022','#f7e9cc',.72)
   return
  }""".replace('stoneStep','0xada99d'))
src=src.replace('  const wall=church||chapel?',"""  const inn=house.some(([t,p])=>t===0&&p.some(([x,z])=>abs(x+125.49)<.05&&abs(z-132.86)<.05))
  const wall=church||chapel||inn?""")
src=src.replace('const style={wall,home','const style={inn,wall,home')
src=src.replace('  for(const [type,p] of house){','  const ridges=new Set()\n  for(const [type,p] of house){')
src=src.replace('   roofs3D.put(p,triangles.flat()',"""   if(!flatRoof&&!church){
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
   roofs3D.put(p,triangles.flat()""")
src=src.replace('  if(l<2.1)return',"""  if(ridge>eave+.5&&l>1.8&&!church){
   for(let j=0;j<pts.length;j++){
    const [a,y]=pts[j],[b,h]=pts[(j+1)%pts.length]
    if(abs(a-b)<.35||min(y,h)<eave-.44||max(y,h)<eave+.35)continue
    // Gable barges and overhanging tile lips
    largeTrim.quad(pt(a,y-.17,.225),pt(b,h-.17,.225),pt(b,h+.047,.225),pt(a,y+.047,.225),0x6a4836)
    largeTrim.quad(pt(a,y+.044,.225),pt(b,h+.044,.225),pt(b,h+.044),pt(a,y+.044),style.roofColor)
    largeTrim.quad(pt(a,y-.17,.225),pt(b,h-.17,.225),pt(b,h-.17),pt(a,y-.17),0x5d4938)
   }
  }
  if(l<2.1)return""")
src=src.replace('const style={inn,','const style={roofColor,inn,')
Path('buildings.js').write_text(src,encoding='utf8')
src=Path('facades.js').read_text(encoding='utf8')
src=src.replace("shader.uniforms.detail={value:noiseMap}\n shader.vertexShader='varying vec2 tilePos;", "shader.uniforms.ortho={value:photoMap}\n shader.uniforms.detail={value:noiseMap}\n shader.vertexShader='varying vec2 tilePos,photoUV;")
src=src.replace('tilePos=uv;', 'tilePos=uv; photoUV=vec2(.5+position.x*.0005,.5-position.z*.0005);')
src=src.replace('varying vec2 tilePos;uniform sampler2D detail;', 'varying vec2 tilePos,photoUV;uniform sampler2D detail,ortho;')
src=src.replace(' float fade=1.-smoothstep',""" vec3 albedo=texture2D(ortho,photoUV).rgb;
 float luma=dot(albedo,vec3(.31,.52,.17));
 float localContrast=clamp((luma-dot(diffuseColor.rgb,vec3(.31,.52,.17)))*1.21,-.19,.17);
 diffuseColor.rgb*=1.+localContrast;
 float fade=1.-smoothstep""")
Path('facades.js').write_text(src,encoding='utf8')

