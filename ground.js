'use strict'
const vehicleFootprint=new T.Vector4(),vehicleSize=new T.Vector2(1,1)
{
 const cover=loadImage(coverData.mask,true)
 const yards=loadImage(yardMap,true)
 yards.anisotropy=2
 const material=new T.MeshLambertMaterial({map:photoMap})
 material.onBeforeCompile=shader=>{
  shader.uniforms.cover={value:cover}
  shader.uniforms.streetData={value:roadMap}
  shader.uniforms.yards={value:yards}
  shader.uniforms.detail={value:noiseMap}
  shader.uniforms.vehicleSize={value:vehicleSize}
  shader.uniforms.vehicleFootprint={value:vehicleFootprint}
  shader.uniforms.night=nightMode
  shader.fragmentShader='uniform float night;varying vec2 roadPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  if(night>.5){
   vec2 rel=roadPos-vehicleFootprint.xy;
   vec2 axis=vehicleFootprint.zw;
   float forward=dot(rel,vec2(-axis.y,axis.x));
   float side=abs(dot(rel,axis));
   float beam=1.-smoothstep(.24,1.,abs(side-.62)/max(.5,forward*.38));
   beam*=smoothstep(vehicleSize.y*1.21+.75,vehicleSize.y*1.21+2.75,forward)*(1.-smoothstep(6.,28.,forward));
   outgoingLight+=diffuseColor.rgb*vec3(1.,.88,.62)*beam;
  }
  #include <opaque_fragment>
  `)
  shader.vertexShader='varying vec2 roadPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroadPos=vec2(position.x,-position.z);')
  shader.fragmentShader='uniform vec2 vehicleSize;uniform vec4 vehicleFootprint;uniform sampler2D streetData,detail,cover,yards;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
  #include <map_fragment>
  vec2 p=(vMapUv-.5)*2000.;
  float pixel=max(length(dFdx(p)),length(dFdy(p)));
  vec3 field=(texture2D(streetData,vMapUv).rgb*255.-128.)/48.;
  vec3 broad=texture2D(detail,p*.032).rgb-.5;
  vec3 fine=texture2D(detail,p*.323).rgb-.5;
  float grain=texture2D(detail,p*.139).g-.5;
  vec3 aerial=diffuseColor.rgb;
  vec3 mask=texture2D(cover,vMapUv).rgb;
  float nearWeight=1.-smoothstep(.085,.41,pixel);
  float green=mix(mask.r,smoothstep(.35,.55,mask.r+.058*fine.r),nearWeight);
  vec2 gardenUV=(p+vec2(510.,590.))/vec2(1280.,800.);
  vec2 margin=min(gardenUV,1.-gardenUV);
  vec3 garden=texture2D(yards,gardenUV).rgb;
  float reliable=smoothstep(.035,.93,garden.b)*smoothstep(0.,.018,min(margin.x,margin.y));
  green=mix(green,smoothstep(.27,.73,garden.r),reliable*.95);
  vec3 meadow=mix(aerial,vec3(.16,.224,.056),.50)*(1.+broad.r*.34+fine.b*.70+grain*.36);
  vec3 hard=mix(aerial,vec3(.36,.334,.296),.25)*(1.+broad.b*.17+fine.b*.25+grain*.16);
  // Running bond pavers, using metre-scaled coordinates. Keep the high-frequency
  // joints only near the viewer and retain the orthophoto in distant views.
  vec2 blocks=p*vec2(4.,7.8);
  blocks.x+=.5*mod(floor(blocks.y),2.);
  vec2 joint=abs(fract(blocks)-.5);
  float seamP=smoothstep(.437,.506,max(joint.x,joint.y));
  float tint=texture2D(detail,(floor(blocks)+.5)/512.).g-.5;
  float closeup=1.-smoothstep(.015,.102,pixel);
  vec3 brick=mix(vec3(.352,.327,.296),aerial,.23)*(1.+.26*grain+.14*broad.b+.17*fine.r+closeup*(.16*tint-.32*seamP));
  vec3 pavingColor=mix(vec3(.58,.55,.49),vec3(1.34,1.30,1.25),garden.g);
  brick*=mix(vec3(1.),pavingColor,reliable);
  meadow*=1.+reliable*(.45*garden.g-.09);
  hard=mix(hard,brick,smoothstep(.25,.65,mask.g)*nearWeight);
  vec3 base=mix(hard,meadow,green);
  float aa=clamp(pixel*.4,.014,.45);
  float lane=field.r;
  float drive=field.g;
  float path=field.b+.12*fine.r+.2*broad.r;
  vec3 paving=brick;
  vec3 asphalt=vec3(.155,.153,.151)*(1.+grain*.42+fine.g*.31+broad.r*.19+fine.r*.13);
  asphalt*=.9+.1*smoothstep(.1,.42,lane);
  vec3 gravel=mix(aerial,vec3(.368,.319,.228),.48)*(1.+fine.b*.4+grain*.31);
  base=mix(base,gravel,smoothstep(-.21,.23,path));
  base=mix(base,mix(paving,aerial,.27),smoothstep(-aa,aa,drive)*(1.-green*reliable*.9));
  // Discrete kerbstone joints and drainage channel at the road margin
  float town=smoothstep(.06,.67,mask.g+.45*(1.-mask.r));
  float border=1.-smoothstep(.5,1.1,drive);
  float edge=smoothstep(-.32-aa,-.32+aa,lane)*border*town;

  vec2 slope=vec2(dFdx(lane),dFdy(lane));
  vec2 tangent=dFdx(p)*slope.y-dFdy(p)*slope.x;
  float along=abs(tangent.y)>abs(tangent.x)?p.y:p.x;
  float cracks=(1.-smoothstep(.004,.027+aa*.35,abs(fract(along*1.12)-.5)))*nearWeight;
  float seam=1.-smoothstep(.008,.04+aa,abs(lane+.07));
  vec3 curb=vec3(.37,.354,.322)*(1.-.6*seam-.25*cracks+.18*grain);
  float verge=1.-smoothstep(.7,1.58,-lane);
  base=mix(base,brick,verge*border*town*smoothstep(.1,.45,mask.g));
  base=mix(base,curb,edge);
  float gutter=1.-smoothstep(.02,.14,abs(lane-.128));
  asphalt=mix(asphalt,vec3(.235,.221,.208)*(1.+grain*.33+.18*tint-.36*cracks),gutter*edge*closeup);
  asphalt*=1.-edge*.23*(1.-smoothstep(.01,.05,abs(lane-.28)));

  // Wheel wear measured in metres from the road margin. No painted lane markings.
  float wear=exp(-10.*pow(abs(lane-.76-.045*broad.b),2.));
  asphalt*=1.+.085*wear-.085*(1.-smoothstep(.18,.48,lane));
  float aggregate=texture2D(detail,p*.093).g-.5;
  asphalt*=1.+aggregate*.26*nearWeight;
  base=mix(base,asphalt,smoothstep(-aa,aa,lane));
  base*=1.-.62*mask.b;
  vec2 rel=p-vehicleFootprint.xy;
  if(dot(rel,rel)<36.){
   vec2 axis=vehicleFootprint.zw;
   vec2 local=abs(vec2(dot(rel,axis),dot(rel,vec2(-axis.y,axis.x))));
   float chassis=length(max(local-vec2(.55,1.5)*vehicleSize,0.));
   float wheel=length((local-vec2(.87,1.31)*vehicleSize)*vec2(1.3,1.));
   base*=(.39+.61*smoothstep(.03,.92,chassis))*(.36+.64*smoothstep(.05,.46,wheel));
  }
  diffuseColor.rgb=mix(base,aerial*(1.-.22*mask.b),smoothstep(.38,2.4,pixel));
  `)
 }
 // Shared index buffers keep the full boundary vertices even for coarse tiles.
 function indices(step){
  const out=[],id=(a,b)=>a+51*b
  for(let z=0;z<50;z+=step)for(let x=0;x<50;x+=step){
   let a=id(x,z),b=id(x,z+step),c=id(x+step,z+step),d=id(x+step,z)
   if(step===1||x*z>0&&x+step<50&&z+step<50){
    out.push(a,b,d,b,c,d)
    continue
   }
   const center=id(x+floor(step/2),z+floor(step/2))
   for(let [i,j,inc,split] of [[a,b,51,x===0],[b,c,1,z+step===50],[c,d,-51,x+step===50],[d,a,-1,z===0]]){
    if(split)for(let t=i;t!==j;t+=inc)out.push(center,t,t+inc)
    else out.push(center,i,j)
   }
  }
  return new T.Uint16BufferAttribute(out,1)
 }
 const index=[1,2,5].map(indices)
 for(let row=0;row<20;row++)for(let col=0;col<20;col++){
  const g=new T.PlaneGeometry(100,100,50,50)
  const {position,normal,uv}=g.attributes
  for(let i=0;i<2601;i++){
   const u=col*50+i%51,v=row*50+floor(i/51),k=u+1001*v
   position.setXYZ(i,u*2-1000,H[k]*.01,v*2-1000)
   const a=(H[k-(u>0?1:0)]-H[k+(u<1000?1:0)])*.0025
   const b=(H[k-(v>0?1001:0)]-H[k+(v<1000?1001:0)])*.0025
   const l=hypot(a,b,1)
   normal.setXYZ(i,a/l,1/l,b/l)
   uv.setXY(i,u*.001,1-v*.001)
  }
  g.setIndex(index[0])
  const mesh=new T.Mesh(g,material)
  mesh.receiveShadow=true;scene.add(mesh)
  terrainTiles.push({x:col*100-950,z:row*100-950,mesh,index})
 }
 const outer=new T.PlaneGeometry(2990,2990,299,299).rotateX(-PI/2).translate(-100,0,100)
 const pos=outer.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),r=max(abs(x),abs(z))
  pos.setY(i,r<990?-90:r<=1000?height(x,z)-.35:land.outerH[i]*.01)
 }
 // The middle of this grid is completely hidden by the detailed terrain.
 const outerIndex=[]
 for(let i=0;i<outer.index.count;i+=3){
  let a=outer.index.getX(i),b=outer.index.getX(i+1),c=outer.index.getX(i+2)
  if([a,b,c].some(j=>max(abs(pos.getX(j)),abs(pos.getZ(j)))>995))outerIndex.push(a,b,c)
 }
 outer.setIndex(outerIndex)
 outer.computeVertexNormals()

 const backdrop=new T.MeshLambertMaterial({map:loadImage(land.outer)})
 scene.add(new T.Mesh(outer,backdrop))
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
 scene.add(new T.Mesh(rim,new T.MeshBasicMaterial({side:T.DoubleSide,map:photoMap})))
}
