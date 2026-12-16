from pathlib import Path
import shutil
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle, FancyArrowPatch
from docx import Document
from docx.shared import Cm,Pt,RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
out=Path('deliverables/bao_cao_hoan_thien');src=Path(r'C:\Users\Letha\OneDrive - vnu.edu.vn\Bao cao.docx')
shutil.copy2(src,out/'Bao cao_truoc_bo_sung_3_hinh.docx')
plt.rcParams.update({'font.family':'Times New Roman','font.size':14,'axes.spines.top':False,'axes.spines.right':False})
# exact distances of the four cyclic codes used in the report
codes=np.array([[3,4,1,2],[4,1,2,3],[1,2,3,4],[2,3,4,1]])
dist=(codes[:,None,:]!=codes[None,:,:]).sum(axis=2)
assert np.array_equal(dist,np.ones((4,4),dtype=int)*4-np.eye(4,dtype=int)*4)
f,a=plt.subplots(figsize=(7,4.3));im=a.imshow(dist,cmap='Blues',vmin=0,vmax=4)
a.set_xticks(range(4),['101','102','103','104']);a.set_yticks(range(4),['101','102','103','104']);a.set_xlabel('Mã đề');a.set_ylabel('Mã đề')
for i in range(4):
 for j in range(4):a.text(j,i,str(dist[i,j]),ha='center',va='center',color='white' if dist[i,j]>2 else 'black',fontsize=17)
a.set_xticks(np.arange(-.5,4,1),minor=True);a.set_yticks(np.arange(-.5,4,1),minor=True);a.grid(which='minor',color='white',linewidth=1.8);a.tick_params(which='minor',bottom=False,left=False)
cb=f.colorbar(im,ax=a,ticks=[0,1,2,3,4],shrink=.85);cb.set_label('Số vị trí khác nhau');f.tight_layout();f.savefig(out/'hinh_2_1_hamming.png',dpi=300);plt.close(f)
# seats with four-colour clique
f,a=plt.subplots(figsize=(7,4.2));colors={101:'#e6c673',102:'#a9d8e8',103:'#b8d5b0',104:'#d4b9de'};seats=[[104,102,103],[103,101,None]]
for r in range(2):
 for c in range(3):
  v=seats[r][c];x=c*1.65;y=1.4-r*1.4
  a.add_patch(Rectangle((x,y),1.35,1.0,facecolor=colors[v] if v else '#eeeeee',edgecolor='#333333',hatch=None if v else '///',linewidth=1))
  a.text(x+.675,y+.5,str(v) if v else 'Ghế hỏng',ha='center',va='center',fontsize=15 if v else 13)
for c in range(3):a.text(c*1.65+.675,2.65,f'Cột {c+1}',ha='center')
for r in range(2):a.text(-.25,1.9-r*1.4,f'Hàng {r+1}',ha='right',va='center')
a.add_patch(Rectangle((-.1,-.1),3.2,2.6,fill=False,edgecolor='#9a3a24',linewidth=2,linestyle='--'))
a.text(1.5,-.48,'Khối nét đứt: 4 ghế đôi một xung đột → cần ít nhất 4 mã',ha='center',fontsize=13)
a.set_xlim(-1.05,4.9);a.set_ylim(-.75,2.95);a.axis('off');f.tight_layout();f.savefig(out/'hinh_2_2_xep_ghe.png',dpi=300);plt.close(f)
# mapping: original -> printed with labels outside lines
f,axes=plt.subplots(2,1,figsize=(7.4,4.4));
def box(ax,x,y,t,color='#edf1f4'):
 ax.add_patch(Rectangle((x-.43,y-.25),.86,.5,facecolor=color,edgecolor='#666666',linewidth=.8));ax.text(x,y,t,ha='center',va='center',fontsize=14)
def arrow(ax,x1,x2):ax.add_patch(FancyArrowPatch((x1,.71),(x2,.29),arrowstyle='-|>',mutation_scale=12,color='#4b697c',linewidth=1.2,connectionstyle='arc3,rad=0'))
for ax in axes:ax.set_xlim(-1.3,4.1);ax.set_ylim(-.65,1.8);ax.axis('off')
a=axes[0];a.text(-1.25,1.62,'a) Thay đổi thứ tự câu hỏi',fontsize=15,weight='bold');a.text(-1.25,1,'Đề gốc',ha='left',va='center');a.text(-1.25,0,'Mã 102',ha='left',va='center')
for i in range(4):box(a,i,1,f'Q{i+1}');box(a,i,0,['Q4','Q1','Q2','Q3'][i])
for i,j in enumerate([1,2,3,0]):arrow(a,i,j)
a.text(1.5,-.55,'Câu in ở vị trí 1 là Q4; vị trí 2 là Q1.',ha='center',fontsize=13)
a=axes[1];a.text(-1.25,1.62,'b) Thay đổi phương án của một câu (ví dụ Q4)',fontsize=15,weight='bold');a.text(-1.25,1,'Ban đầu',va='center');a.text(-1.25,0,'Sau xáo',va='center')
for i,t in enumerate(['A: 2','B: 4','C: 6','D: 8']):box(a,i,1,t,'#b8d5b0' if i==2 else '#edf1f4')
for i,t in enumerate(['A: 2','B: 4','C: 8','D: 6']):box(a,i,0,t,'#b8d5b0' if i==3 else '#edf1f4')
for i,j in enumerate([0,1,3,2]):arrow(a,i,j)
a.text(1.5,-.55,'Giá trị đúng vẫn là 6: khóa C chuyển thành khóa D.',ha='center',fontsize=13)
f.tight_layout(h_pad=1.1);f.savefig(out/'hinh_3_1_anh_xa.png',dpi=300);plt.close(f)
d=Document(src);equations_before=len(d.element.xpath('//m:oMath'))
items=[('2.3.2.','hinh_2_1_hamming.png','Hình 2.1. Ma trận khoảng cách Hamming của bốn mã dịch vòng.','Mỗi ô ghi số vị trí khác nhau giữa mã ở hàng và mã ở cột. Chẳng hạn, ô (101, 102) bằng 4 vì hai mã khác nhau ở cả bốn vị trí. Đường chéo bằng 0 do so một mã với chính nó; mọi ô ngoài đường chéo đều bằng 4, nên khoảng cách nhỏ nhất của bộ mã là 4. Hình được tính từ bốn mã trong ví dụ tại mục 1.3, không phải số liệu của thực nghiệm N3.'),('CHƯƠNG 3.','hinh_2_2_xep_ghe.png','Hình 2.2. Gán mã đề cho phòng 2 × 3 có một ghế hỏng, với ρ = 1.','Mỗi màu biểu diễn một mã đề; số trong ô là mã phát tại ghế đó. Bốn ghế trong khối nét đứt đôi một xung đột, tạo thành clique kích thước 4, nên phải dùng ít nhất bốn mã. Hai ghế mang mã 103 lệch nhau hai cột nên không xung đột. Phương án dùng đúng bốn mã, vì vậy đạt số mã tối thiểu. Đây là phương án minh họa hợp lệ; thứ tự xử lý của DSATUR phụ thuộc quy tắc phá hòa.'),('3.1.2.','hinh_3_1_anh_xa.png','Hình 3.1. Ánh xạ thứ tự câu hỏi và phương án trước–sau xáo.','Các mũi tên nối cùng một câu hoặc cùng một giá trị phương án trước và sau khi xáo. Ở phần (a), câu Q4 chuyển từ vị trí 4 của đề gốc sang vị trí 1 của mã 102. Ở phần (b), giá trị đúng 6 chuyển từ nhãn C sang nhãn D, nên khóa chấm phải đổi tương ứng. Khi chấm, hệ thống dùng khóa của mã đã phát; sau đó dùng ánh xạ câu hỏi để đưa kết quả về thứ tự Q1, Q2, Q3, Q4. Các giá trị phương án trong hình là ví dụ minh họa.')]
for needle,img,caption,explanation in items:
 anchor=next(p for p in d.paragraphs if p.style.name.startswith('Heading') and p.text.startswith(needle))
 p=anchor.insert_paragraph_before();p.alignment=WD_ALIGN_PARAGRAPH.CENTER;p.add_run().add_picture(str(out/img),width=Cm(16));p.paragraph_format.keep_with_next=True;p.paragraph_format.space_after=Pt(4)
 p=anchor.insert_paragraph_before(caption,style='Caption');p.alignment=WD_ALIGN_PARAGRAPH.CENTER;p.paragraph_format.keep_with_next=True;p.paragraph_format.space_after=Pt(4)
 p=anchor.insert_paragraph_before(explanation);p.paragraph_format.line_spacing=1.05;p.paragraph_format.space_after=Pt(6);p.paragraph_format.widow_control=True
 p=anchor.insert_paragraph_before('Nguồn: Nhóm thực hiện, xây dựng từ ví dụ minh họa trong báo cáo.');p.paragraph_format.space_after=Pt(6);p.paragraph_format.line_spacing=1
# format all new Word text while retaining native math
for p in d.paragraphs:
 for r in p.runs:
  r.font.name='Times New Roman';r.font.size=Pt(14);r.font.color.rgb=RGBColor(0,0,0)
assert len(d.element.xpath('//m:oMath'))==equations_before
final=out/'Bao cao_hoan_thien.docx';d.save(final)
print('Saved',final,'Equation',equations_before,'images',len(d.inline_shapes))

