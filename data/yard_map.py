"""Preserve garden paths, planted areas and paving in the settlement.
Use a 31.25 cm grid over the DOP20 strip. Suppress roofs, parked objects and deep shadows.
"""
from terrain import Image, np, ndi, encode, write_js

def surface_detail():
 image=Image.new('RGB',(6400,4000))
 for tile in [629,630]:
  with Image.open(f'data/high/32{tile}_5410.tif') as src:
   image.paste(src,((tile-629)*5000-450,-950))
 # x -510..770, z -210..590. Normalised DOM cells are 0.5 m.
 h=np.load('data/high/ndom.npy',mmap_mode='r')[1580:3180,980:3540]
 photo=image.resize((4096,2560),Image.Resampling.LANCZOS)
 h=np.asarray(Image.fromarray(h).resize(photo.size,Image.Resampling.BILINEAR))
 result=np.zeros((2560,4096,3),'uint8')
 for start in range(0,2560,256):
  lo=max(start-20,0);hi=min(start+276,2560)
  r,g,b=np.asarray(photo.crop((0,lo,4096,hi)),dtype='f').transpose(2,0,1)
  y=(.30*r+.55*g+.15*b)
  grass=ndi.gaussian_filter(np.clip((g-.78*r-.22*b-1)/12,0,1),.6)
  # Estimate tones per surface. Fade out areas where the image shows tall objects.
  clear=np.clip((.65-ndi.maximum_filter(h[lo:hi],3))/.42,0,1)*np.clip((y-39)/42,0,1)
  confidence=ndi.gaussian_filter(clear,1.1)
  gravel=np.clip((y-81)/92,0,1)
  texture=np.stack([grass,gravel,confidence],axis=-1)
  region=np.s_[start-lo:start-lo+256]
  result[start:start+256]=np.rint(texture[region]*255)
 from parcels import fill_shadows
 fill_shadows(result)
 write_js('yard-map.js','yardMap',encode(Image.fromarray(result),'JPEG',quality=81))
if __name__=='__main__':surface_detail()
