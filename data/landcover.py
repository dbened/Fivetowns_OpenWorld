"""An orthophoto-derived, subpixel ground cover mask independent of the building shaders."""
from terrain import *
def classify():
 photo=Image.open('data/high/ortho.png').resize((4000,4000))
 for i in [629,630]:
  photo.paste(Image.open(f'data/high/32{i}_5410.tif').resize((2000,2000)),(800+2000*(i-629),1200))
 h=np.load('data/high/ndom.npy',mmap_mode='r')
 roads=np.asarray(Image.open('data/high/field.png'))
 data=np.zeros((4000,4000,3),'uint8')
 # Classify small overlapping blocks, limiting peak resident memory.
 for start in range(0,4000,250):
  lo=max(start-32,0);hi=min(start+282,4000)
  r,g,b=np.asarray(photo.crop((0,lo,4000,hi)),dtype=np.float32).transpose(2,0,1)
  diff=(g-r)*.76+(g-b)*.24
  grass=ndi.gaussian_filter(np.clip((diff-1)/13,0,1),.78)
  grass=ndi.grey_closing(grass,size=3)
  # Exclude roof and tree parallax. Use the neighbourhood for shadowed areas.
  shadow=(g<69)|(h[lo:hi]>1.9)
  context=ndi.uniform_filter(grass,10)
  grass=np.where(shadow,.36*grass+.64*context,grass)
  verge=(roads[lo:hi].max(2).astype('f')-128)/48
  grass*=np.clip(-(verge+.14)*2.5,0,1)
  solid=np.clip((np.minimum(r,b)-65)/64,0,1)*np.clip(1-np.abs(r-b)/45,0,1)
  paving=ndi.gaussian_filter(ndi.grey_closing(solid,size=4),.84)*(1-grass)
  # Suppress bright ploughed fields outside settlements.
  built=ndi.maximum_filter((h[lo:hi]>2).astype('uint8'),size=56)
  paving*=ndi.uniform_filter(built.astype('f'),size=10)
  for i,val in enumerate([grass,paving,np.clip((h[lo:hi]-.12)/1.2,0,1)]):
   data[start:start+250,:,i]=np.clip(np.round(val[start-lo:start-lo+250]*15)*17,0,255).astype('uint8')
 # Texture as lossless mask, plus a compact bitset of candidate grass cells.
 valid=(data[:,:,0]>150)&(roads.max(2)<91)&(data[:,:,2]<170)
 mask=valid.reshape(2000,2,2000,2).all((1,3))
 if Path('data/high/ao.npy').exists():
  data[:,:,2]=np.rint(np.load('data/high/ao.npy')*31)*8
 write_js('cover.js','coverData',dict(mask=encode(Image.fromarray(data)),grass=base64.b64encode(np.packbits(mask).tobytes()).decode()))
 print('meadow cells',mask.sum())
if __name__=='__main__':classify()
