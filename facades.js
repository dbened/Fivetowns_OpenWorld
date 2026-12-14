'use strict'
// A 4 x 4 local texture atlas. Openings are inferred from the use and profile of each wall.
const windowMaterial=(()=>{
 const g=makeCanvas(2048),random=randomSource(631)
 function rect(color,x,y,w,h){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function line(c,x,y,u,v,width){
  g.beginPath();g.strokeStyle=c;g.lineWidth=width;g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 }
 function grain(){
  for(let i=0;i<4700;i++)rect(random()>.5?'#ffffff0d':'#12040010',random()*512,random()*512,2,2)
 }
 function glass(x,y,w,h,t){
  const grad=g.createLinearGradient(0,y,0,y+h)
  grad.addColorStop(0,'#2d434c');grad.addColorStop(.42,t%3?'#718b99':'#8ba4b5')
  grad.addColorStop(.65,'#53636a');grad.addColorStop(1,'#243338')
  rect(grad,x,y,w,h)
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
  for(let j=0;j<20;j++){
   let x1=x+w*(j*.09-.2),y1=y+h*(.62+random()*.22)
   rect('#18292655',x1,y1,w*.15,h*.55)
   g.beginPath();g.fillStyle='#2131266b';g.arc(x1,y1,w*(.03+.09*random()),0,2*PI);g.fill()
  }
  if(t===0||t===2||t===5){
   for(let j=0;j<w;j+=3){
    const c=j/w,opacity=(.28+.18*sin(j*.19)+random()*.08)
    if(c<.19||c>.81)rect('rgba(250,238,211,'+opacity+')',x+j,y,3,h)
    rect('rgba(240,232,219,'+opacity*.76+')',x+j,y+h*(.68+.03*cos(c*PI*8)),3,h*.39)
   }
  }
  if(t===3||t===6){
   for(let j=0;j<h*(t===3?.42:.78);j+=10){
    rect('#ccc5b4',x,y+j,w,8);rect('#87847b',x,y+j+8,w,2)
   }
  }
  rect('#090e1b45',x,y,w,12);rect('#090e1b39',x,y,9,h)
  g.restore()
 }
 for(let t=0;t<16;t++){
  g.save();g.translate(t%4*512,floor(t/4)*512)
  g.beginPath();g.rect(0,0,512,512);g.clip()
  rect('#7e7567',0,0,512,512)
  rect('#d9d3c4',8,8,496,496)
  rect('#51493f',17,17,478,478)
  if(t<8){
   let frame=['#eeeae1','#f4f3e8','#794628','#dedbd1','#524c46','#f7f5ea','#efece3','#edeae3'][t]
   rect(frame,23,23,466,466)
   glass(40,40,432,432,t)
   if(t!==4)rect(frame,247,38,18,437)
   if(t===0||t===7||t===2)rect(frame,38,168,437,12)
   if(t===7){
    for(let i=110;i<470;i+=72)rect(frame,i,40,5,432)
    for(let i=87;i<470;i+=72)rect(frame,40,i,432,5)
   }
  }else if(t<12){
   const wood=['#70412c','#47362e','#4d6051','#7f6d54'][t-8]
   rect(wood,23,20,466,492)
   for(let i=28;i<485;i+=4)rect('rgba(33,14,2,'+random()*.14+')',i,20,3,492)
   for(let i=55;i<455;i+=213)for(let j of [47,320]){
    rect('#31291e',i,j,188,j===47?245:158)
    if(j===47&&t!==11)glass(i+8,j+5,172,232,t)
    else rect(wood,i+9,j+6,170,j===47?232:146)
   }
   rect('#afab9e',450,237,10,110);rect('#f8df99',398,250,57,7)
   rect('#aa9c83',155,336,200,11)
  }else if(t<15){
   const c=['#d7d4ca','#76513a','#747c7a'][t-12]
   rect(c,14,14,484,498)
   if(t===13){
    for(let i=17;i<500;i+=20){
     rect('#382516',i,14,2,498);rect('#fbe8b521',i+3,14,2,498)
    }
    for(let i=0;i<2;i++){
     line('#4f3929',22+240*i,484,240+240*i,50,14)
     for(const j of [47,476])rect('#4f3929',20+240*i,j,220,16)
    }
    rect('#33271e',251,14,9,512)
   }else{
    for(let i=22;i<500;i+=43){rect('#2e2f365e',14,i,484,3);rect('#ffffff4a',14,i+3,484,3)}
    if(t===14)for(let i=42;i<460;i+=112)glass(i,75,92,58,8)
   }
   rect('#323332',234,377,44,12)
  }else{
   rect('#47362a',0,0,512,512)
   for(let i=15;i<500;i+=27){rect('#74604e',12,i,488,14);rect('#241d17',12,i+16,488,7)}
  }
  grain();g.restore()
 }
 return canvasMaterial(g.canvas)
})()
function openingUV(t){
 const l=(t%4+.012)*.25,r=l+.244,b=1-(floor(t/4)+.988)*.25,u=b+.244
 return [[l,b],[r,b],[r,u],[l,u]]
}
const shellMaterial=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
shellMaterial.onBeforeCompile=shader=>{
 shader.uniforms.detail={value:noiseMap}
 shader.vertexShader='varying vec3 loc;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nloc=position;')
 shader.fragmentShader='varying vec3 loc;uniform sampler2D detail;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec2 wallP=vec2(loc.x+loc.z,loc.y);
 float rough=texture2D(detail,wallP*.47).g-.5;
 float patches=texture2D(detail,wallP*.12).b-.5;
 diffuseColor.rgb*=1.+rough*.10+patches*.075;
 `)
}
const tileMaterial=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
tileMaterial.onBeforeCompile=shader=>{
 shader.uniforms.ortho={value:photoMap}
 shader.uniforms.detail={value:noiseMap}
 shader.vertexShader='varying vec2 tilePos,photoUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntilePos=uv; photoUV=vec2(.5+position.x*.0005,.5-position.z*.0005);')
 shader.fragmentShader='varying vec2 tilePos,photoUV;uniform sampler2D detail,ortho;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec2 p=tilePos*vec2(4.2,3.2);
 vec3 albedo=texture2D(ortho,photoUV).rgb;
 float luma=dot(albedo,vec3(.31,.52,.17));
 float localContrast=clamp((luma-dot(diffuseColor.rgb,vec3(.31,.52,.17)))*1.21,-.19,.17);
 diffuseColor.rgb*=1.+localContrast;
 float fade=1.-smoothstep(.2,1.3,length(fwidth(p)));
 float seam=smoothstep(.86,.99,fract(p.y));
 float tile=texture2D(detail,(floor(p)+.5)/512.).g-.5;
 float streak=texture2D(detail,tilePos*.055).b-.5;
 diffuseColor.rgb*=1.+(.135*cos(p.x*6.283)+.22*tile-.38*seam)*fade+.21*streak;
 `)
}

