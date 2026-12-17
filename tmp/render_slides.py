import fitz
from PIL import Image,ImageDraw
from pathlib import Path
p=Path('deliverables/Bo_quay_video_demo/slides.pdf');d=fitz.open(p);ims=[]
for i,page in enumerate(d):
 pix=page.get_pixmap(matrix=fitz.Matrix(.7,.7));name=p.parent/f'slide-{i+1}.png';pix.save(name);im=Image.open(name);im.thumbnail((480,270));ims.append(im.copy())
sheet=Image.new('RGB',(960,810),'#ddd');draw=ImageDraw.Draw(sheet)
for i,im in enumerate(ims):x=(i%2)*480;y=(i//2)*270;sheet.paste(im,(x,y));draw.text((x+8,y+8),str(i+1),fill='red')
sheet.save(p.parent/'slides-contact.png');print(len(d))
