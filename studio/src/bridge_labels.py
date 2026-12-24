"""Optional bitmap regeneration with Pillow and a local Chinese typeface."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
labels=[
 ('bridge','消失的桥',21),('shade','遮光搭桥',12),('bright','见光搭桥',12),('quiz','选择正确的单词',12),
 ('threshold','光线阈值',12),('count','过桥目标',12),('pace','移动速度',12),('win','过桥成功',17),
 ('shade_tip','B 遮光   左右移动',12),('bright_tip','B 照亮   左右移动',12),('quiz_tip','按 A 或 B 选单词',12),
 ('water','水',14),('moon','月亮',14),('sun','太阳',14),('tree','树',14),('fish','鱼',14),
 ('water_en','WATER',13),('moon_en','MOON',13),('sun_en','SUN',13),('tree_en','TREE',13),('fish_en','FISH',13),
 ('a','A',12),('b','B',12),('gate','到达右侧旗帜',12),('miss','再试一次',12)]
with Path(__file__).with_name('bridge_labels.h').open('w') as out:
 for key,txt,size in labels:
  f=ImageFont.truetype(sys.argv[1],size)
  im=Image.new('L',(220,36))
  ImageDraw.Draw(im).text((1,0),txt,font=f,fill=255)
  im=im.point(lambda k:255 if k>100 else 0).convert('1')
  im=im.crop(im.getbbox())
  print('static const unsigned char t_'+key+'[]={'+','.join(map(str,[*im.size,*im.tobytes()]))+'};',file=out)
