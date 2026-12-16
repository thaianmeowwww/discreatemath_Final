import fitz
from pathlib import Path
from PIL import Image,ImageDraw
p=Path('deliverables/bao_cao_hoan_thien');d=fitz.open(p/'review.pdf');print('pages',len(d))
thumbs=[]
for i,page in enumerate(d):
 pix=page.get_pixmap(matrix=fitz.Matrix(1,1));pix.save(p/f'page-{i+1}.png')
 im=Image.open(p/f'page-{i+1}.png');im.thumbnail((210,300));thumbs.append(im.copy())
 print(i+1,len(page.get_text()),page.get_text()[:40].replace('\n',' '))
for start in range(0,len(thumbs),12):
 sheet=Image.new('RGB',(840,960),'#bbbbbb');draw=ImageDraw.Draw(sheet)
 for j,im in enumerate(thumbs[start:start+12]):x=j%4*210;y=j//4*320;sheet.paste(im,(x,y));draw.text((x,y+300),str(start+j+1),fill='black')
 sheet.save(p/f'contact-{start//12}.png')
