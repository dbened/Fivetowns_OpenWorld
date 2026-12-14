from pathlib import Path
src=Path('ground.js').read_text(encoding="utf8")
src=src.replace('const material=',"const cover=loadImage(coverData.mask,true)\n const material=")
src=src.replace('shader.uniforms.streetData','shader.uniforms.cover={value:cover}\n  shader.uniforms.streetData')
src=src.replace('sampler2D streetData,detail','sampler2D streetData,detail,cover')
start=src.index('  float green=')
end=src.index('  float aa=',start)
src=src[:start]+"""  vec3 mask=texture2D(cover,vMapUv).rgb;
  float nearWeight=1.-smoothstep(.085,.41,pixel);
  float green=mix(mask.r,smoothstep(.35,.55,mask.r+.058*fine.r),nearWeight);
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
  hard=mix(hard,brick,smoothstep(.25,.65,mask.g)*nearWeight);
  vec3 base=mix(hard,meadow,green);
""" + src[end:]
start=src.index('  float stone=')
end=src.index('  vec3 asphalt=',start)
src=src[:start]+"""  vec3 paving=brick;
""" +src[end:]
src=src.replace('vec3(.172,.171,.172)','vec3(.155,.153,.151)').replace('*.32+fine.g*.29','*.42+fine.g*.31')
src=src.replace('float town=smoothstep(-.08,.1,aerial.r-aerial.g+.055);','float town=smoothstep(.06,.67,mask.g+.45*(1.-mask.r));')
src=src.replace('  vec2 grad=vec2(dFdx(lane),dFdy(lane));','')
src=src.replace('  base=mix(base,curb,edge);',"""  float verge=1.-smoothstep(.7,1.58,-lane);
  base=mix(base,brick,verge*border*town*smoothstep(.1,.45,mask.g));
  base=mix(base,curb,edge);
  float gutter=1.-smoothstep(.02,.14,abs(lane-.128));
  asphalt=mix(asphalt,vec3(.235,.221,.208)*(1.+grain*.33+.18*tint-.36*cracks),gutter*edge*closeup);
  asphalt*=1.-edge*.23*(1.-smoothstep(.01,.05,abs(lane-.28)));
""")
# Connect the surrounding 10-m terrain grid to the high-resolution patch at the boundary.
src=src.replace('const backdrop=',"""const apron=new BatchPlaceholder()
 const backdrop=""").replace(' const apron=new BatchPlaceholder()','')
Path('ground.js').write_text(src,encoding='utf8')
html=Path('preview.html').read_text(encoding='utf8').replace('<script src="engine.js">','<script src="cover.js"></script>\n<script src="engine.js">').replace('<script src="vehicle.js">','<script src="streets.js"></script>\n<script src="vehicle.js">')
Path('preview.html').write_text(html,encoding='utf8')

