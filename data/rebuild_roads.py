"""Refresh road-dependent game assets without replacing existing buildings or roof details."""
from terrain import Path, json, roads_data, road_field, Image, encode, write_js
import plots, local_detail, landcover, yard_map, canopy

def load(file):
 return json.loads(Path(file).read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';'))

if __name__=='__main__':
 land=load('land.js')
 land['roads']=roads_data()
 field=Image.fromarray(road_field(land['roads']))
 field.save('data/high/field.png')
 land['field']=encode(field)
 write_js('land.js','land',land)
 landcover.classify()
 canopy.export()
 details=load('local-detail.js')
 details['plants']=local_detail.gardens(land['houses'])
 details['edges']=local_detail.curbs()
 write_js('local-detail.js','localDetail',details)
 plots.export()
 yard_map.surface_detail()
