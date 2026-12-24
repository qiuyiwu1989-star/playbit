"""Optional bitmap regeneration with Pillow and a local Chinese typeface."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
labels=[('maze','晶洞探险',20),('hunt','收集水晶  找到出口',12),('door','出口已开启',12),
 ('escape','逃出晶洞',17),('speed','步行速度',12),('anim','换帧间隔',12),('locked','还缺水晶',12)]
with Path(__file__).with_name('maze_labels.h').open('w') as out:
 for key,txt,size in labels:
  f=ImageFont.truetype(sys.argv[1],size)
  im=Image.new('L',(220,36))
  ImageDraw.Draw(im).text((1,0),txt,font=f,fill=255)
  im=im.point(lambda k:255 if k>100 else 0).convert('1')
  im=im.crop(im.getbbox())
  print('static const unsigned char t_'+key+'[]={'+','.join(map(str,[*im.size,*im.tobytes()]))+'};',file=out)
