from pathlib import Path
import re, shutil, copy
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
src=Path(r'C:\Users\Letha\OneDrive - vnu.edu.vn\Bao cao.docx')
out=Path('deliverables/bao_cao_hoan_thien');out.mkdir(parents=True,exist_ok=True)
shutil.copy2(src,out/'Bao cao_truoc_khi_sua.docx')
d=Document(src)
plt.rcParams.update({'font.family':'Times New Roman','font.size':12,'axes.spines.top':False,'axes.spines.right':False})
f,a=plt.subplots(figsize=(7,3.6)); vals=[392.415,218.750]; bars=a.bar(['Tính đầy đủ','Khai thác đối xứng'],vals,color=['#718096','#267a9e'],width=.5);a.set_ylabel('Thời gian trung vị (ms / 50 lần tính)');a.set_ylim(0,470)
for b,v in zip(bars,vals):a.text(b.get_x()+b.get_width()/2,v+10,f'{v:.3f}'.replace('.',','),ha='center')
a.grid(axis='y',alpha=.2);a.set_axisbelow(True);f.tight_layout();f.savefig(out/'hinh_7_1.png',dpi=300);plt.close(f)
rows=[(5,4,4,10,20),(5,5,2,5,5),(6,4,13,37,120),(6,5,4,14,30),(6,6,2,6,6),(8,6,13,51,336),(8,8,2,8,8),(10,8,13,52,720),(10,10,2,10,10),(12,10,13,57,1320),(12,12,2,12,12)]
f,a=plt.subplots(figsize=(7,4));x=list(range(len(rows)))
for col,label,c,mark in [(2,'Cận dưới GV','#718096','v'),(3,'Số mã tìm được','#267a9e','o'),(4,'Cận trên Singleton','#b06035','^')]:a.plot(x,[r[col] for r in rows],marker=mark,label=label,color=c,linewidth=1.2)
a.set_yscale('log');a.set_ylabel('Số mã (thang logarit)');a.set_xticks(x,[f'{r[0]},{r[1]}' for r in rows]);a.set_xlabel('Cấu hình (q, d)');a.legend(ncol=3,fontsize=10);a.grid(alpha=.2);f.tight_layout();f.savefig(out/'hinh_6_1.png',dpi=300);plt.close(f)
f,axes=plt.subplots(1,3,figsize=(7.2,3.2));series=[[.1647533,.095769,.0778923],[.1925936,.1152509,.0835875],[.3023959,.2856091,.2808177]]
for a,y,title in zip(axes,series,['Độ phân biệt a','Độ khó b','Năng lực θ']):a.plot([500,1000,2000],y,'o-',color='#267a9e');a.set_title(title,fontsize=12);a.set_xticks([500,1000,2000]);a.set_xlabel('Số thí sinh');a.grid(alpha=.2);a.set_ylim(0,.35)
axes[0].set_ylabel('RMSE');f.tight_layout();f.savefig(out/'hinh_6_2.png',dpi=300);plt.close(f)
def after(p,text='',style=None):
 n=OxmlElement('w:p');p._p.addnext(n);from docx.text.paragraph import Paragraph
 z=Paragraph(n,p._parent);z.add_run(text)
 if style:z.style=style
 return z
def replace(p,old,new):
 # edit text nodes without replacing Equation elements
 for node in p._p.xpath('.//w:t'):
  if old in (node.text or ''):node.text=node.text.replace(old,new)
 # fallback only for paragraphs without equations
 if old in p.text and not p._p.xpath('.//m:oMath'):
  text=p.text.replace(old,new);p.clear();p.add_run(text)
cites={'[1]':'(Trường Đại học Việt Nhật, Đại học Quốc gia Hà Nội, n.d.)','[2]':'(Durstenfeld, 1964)','[3]':'(Martínez et al., 2008)','[4]':'(Deza & Frankl, 1977)','[5]':'(Bock & Aitkin, 1981)','[6]':'(Chalmers, 2012)','[7]':'(van der Linden, 2005)','[8]':'(Wollack, 1997)'}
for p in d.paragraphs:
 for old,new in cites.items():replace(p,old,new)
 for old,new in [('đảm bảo chất lượng khảo thí','kiểm soát chất lượng khảo thí'),('ĐẢM BẢO CHẤT LƯỢNG KHẢO THÍ','KIỂM SOÁT CHẤT LƯỢNG KHẢO THÍ'),('ước lượng hợp lý cực đại hậu nghiệm','ước lượng cực đại hậu nghiệm'),('Ước lượng hợp lý cực đại hậu nghiệm','Ước lượng cực đại hậu nghiệm'),('không ghi năm','n.d.'),('Bảng C.1','Bảng B.1'),('\\(d=q\\)','d = q')]:replace(p,old,new)
 if 'Ví dụ, câu hỏi gốc có các giá trị' in p.text:
  replace(p,'phương án B','phương án C');replace(p,'khóa B','khóa C')
 if 'Hồ sơ cProfile xác định' in p.text:
  p.clear();p.add_run('Phép đo ma trận khoảng cách được trình bày thống nhất tại mục 7.2. Trong 30 mẫu, mỗi mẫu gồm 50 lần tính, thời gian trung vị giảm từ 392,415 ms xuống 218,750 ms, tương ứng khoảng 1,79 lần. Đây là thời gian tính ma trận, không phải thời gian sinh toàn bộ kỳ thi.')
 if 'hai nhóm được chọn theo quy tắc' in p.text:
  replace(p,'hai nhóm được chọn theo quy tắc phân nhóm của nghiên cứu','nhóm 27% có điểm cao nhất và nhóm 27% có điểm thấp nhất');after(p,'Khi tái lập chỉ số D₂₇, cần cố định cách làm tròn kích thước nhóm và xử lý trường hợp bằng điểm tại ranh giới; báo cáo chưa xác nhận quy tắc này trong chương trình.')
 if p.text.startswith('Mục tiêu của đề tài là'):
  after(p,'Kiến thức cốt lõi gồm ánh xạ, hoán vị, nguyên lý đếm, truy hồi và tô màu đồ thị. IRT và các phương pháp thống kê đáp ứng yêu cầu chuyên biệt của đề bài; MILP và rà soát sao chép được trình bày như các hướng mở rộng.')
# repair heading hierarchy
subtitles=['Ngân hàng câu hỏi và cách chọn câu hỏi','Ví dụ đếm số bộ câu hỏi','Câu hỏi tham số hóa và kiểm tra đáp án','Thuật toán Fisher–Yates','Đếm số mất thứ tự bằng nguyên lý bù trừ','Công thức truy hồi','Lấy mẫu loại bỏ','Thuật toán Martínez–Panholzer–Prodinger','Chi phí tính toán','Phép dịch vòng và tìm kiếm tham lam','Cận Gilbert–Varshamov','Cận Singleton','Phòng có dạng lưới đầy đủ','Phòng có ghế không sử dụng','Cận dưới và độ cân bằng','Ánh xạ câu hỏi và ánh xạ phương án','Quy trình xử lý phiếu trả lời','Kiểm tra độc lập kết quả chấm','Phạm vi kiểm chứng bằng Lean 4','Độ phức tạp của các thành phần chính','Tỷ lệ trả lời đúng','Chỉ số phân biệt nhóm điểm','Xác suất trả lời đúng','Thông tin của câu hỏi và đề thi','Điều kiện tồn tại ước lượng hợp lý cực đại','Ước lượng MML–EM','Ước lượng MAP và điều kiện dữ liệu','Các chế độ của phần mềm','Lưu trữ và xuất dữ liệu','Phạm vi triển khai','Kết quả kiểm thử tự động','Kiểm thử đột biến','Tối ưu tính ma trận khoảng cách Hamming']
for p in d.paragraphs:
 t=p.text.strip()
 if t in subtitles:p.style='Heading 3'
 if t.startswith(('N2:','N3:','N4:')) or t in ['Lắp ráp đề song song','Rà soát khả năng sao chép bài']:p.style='Heading 2'
 if t.startswith('Bảng '):p.style='Caption';p.paragraph_format.keep_with_next=True
# number chapters and sections explicitly, remove inherited numPr
chapter=0;h2=h3=0
for p in d.paragraphs:
 if re.match(r'(?i)chương\s+\d',p.text):
  chapter=int(re.search(r'\d+',p.text)[0]);h2=h3=0;p.style='Heading 1';p.paragraph_format.page_break_before=True
 elif p.style.name=='Heading 1':chapter=0
 elif chapter and p.style.name=='Heading 2':
  h2+=1;h3=0;p.text=f'{chapter}.{h2}. '+p.text.strip()
 elif chapter and p.style.name=='Heading 3':
  h3+=1;p.text=f'{chapter}.{h2}.{h3}. '+p.text.strip()
 for n in p._p.xpath('./w:pPr/w:numPr'):n.getparent().remove(n)
# figures placed immediately before following section
for needle,img,caption,note in [('N4:','hinh_6_1.png','Hình 6.1. Số mã tìm được và các cận theo từng cấu hình.','Nguồn: benchmarks/EXPERIMENT_SUMMARY.md; seed 42, tối đa 60 mã, ngân sách 3.000 lượt thử. Trục tung dùng thang logarit để thể hiện các cận có độ lớn khác nhau.'),('Lắp ráp đề song song','hinh_6_2.png','Hình 6.2. RMSE của các tham số theo cỡ mẫu.','Nguồn: benchmarks/EXPERIMENT_SUMMARY.md; dữ liệu mô phỏng 60 câu. Ba đồ thị dùng chung giới hạn trục tung; kết quả mô tả ba cấu hình đã đo.'),('Dựng mã bằng phép dịch vòng','hinh_7_1.png','Hình 7.1. Thời gian tính ma trận trước và sau cải tiến.','Nguồn: lần đo báo cáo tại mục 7.2; 30 mẫu, mỗi mẫu 50 lần tính. Biểu đồ biểu diễn trung vị; IQR tương ứng là 49,115 ms và 34,211 ms. Không suy ra phân bố từ các số tóm tắt.')]:
 anchor=next(p for p in d.paragraphs if needle in p.text and p.style.name.startswith('Heading'))
 for kind,text in [('pic',img),('cap',caption),('note',note)]:
  p=anchor.insert_paragraph_before()
  if kind=='pic':p.alignment=1;p.add_run().add_picture(str(out/text),width=Cm(16));p.paragraph_format.keep_with_next=True
  else:p.add_run(text);p.style='Caption' if kind=='cap' else 'Normal';p.paragraph_format.keep_with_next=(kind=='cap')
# missing definition
p=next(p for p in d.paragraphs if 'Sinh hoán vị và mất thứ tự' in p.text);after(p,'Mất thứ tự là hoán vị không có phần tử nào ở vị trí ban đầu. Khái niệm này khác số nghịch thế, vốn đếm các cặp phần tử bị đảo thứ tự.')
# appendix reproduction
p=d.add_paragraph('PHỤ LỤC C. TRUY VẾT VÀ TÁI LẬP',style='Heading 1');p.paragraph_format.page_break_before=True
for text in ['C.1. Đối chiếu yêu cầu','F1, F6: mục 1.4; F2, T1–T4: mục 2.1–2.3; F3, T5: mục 2.4; F4–F7, T6: Chương 3–5; Lean và kiểm thử: mục 3.2, 5.2; N1–N4: mục 6.1–6.4.','C.2. Các lệnh tái lập','Từ thư mục gốc: python -m uvicorn backend.main:app; python -m pytest; python scripts/run_all_experiments.py; python benchmarks/profile_and_optimize.py.','Trong frontend/: npm ci, npm run dev. Trong lean_proofs/: lake build. Đối chứng R cần cài R và mirt, sau đó chạy Rscript benchmarks/compare_mirt.R.','Kho mã: https://github.com/thaianmeowwww/discreatemath_Final. Mã commit tại thời điểm rà soát: 9260ad446a3728cf2fc8984841dbeb1f29e3d12b. Dữ liệu thực nghiệm là dữ liệu tổng hợp; kết quả được lưu tại benchmarks/EXPERIMENT_SUMMARY.md.']:
 d.add_paragraph(text,style='Heading 2' if text.startswith('C.') else 'Normal')
# reference formatting and all typography
inrefs=False
for p in d.paragraphs:
 if p.text=='TÀI LIỆU THAM KHẢO':inrefs=True;continue
 if p.text.startswith('PHỤ LỤC'):inrefs=False
 if inrefs and p.text.strip():p.paragraph_format.left_indent=Cm(1.27);p.paragraph_format.first_line_indent=Cm(-1.27)
 for r in p.runs:r.font.name='Times New Roman';r.font.size=Pt(14);r.font.color.rgb=RGBColor(0,0,0)
 p.paragraph_format.widow_control=True
 if p.style.name.startswith('Heading'):p.paragraph_format.keep_with_next=True
for s in d.styles:
 if s.type==1:
  s.font.name='Times New Roman';s.font.size=Pt(14);s.font.color.rgb=RGBColor(0,0,0)
for table in d.tables:
 for row in table.rows:
  for cell in row.cells:
   for p in cell.paragraphs:
    for r in p.runs:r.font.name='Times New Roman';r.font.size=Pt(14)
# keep equations intact, body spacing
for p in d.paragraphs:
 if p.style.name=='Normal':p.paragraph_format.line_spacing=1.15;p.paragraph_format.space_after=Pt(6)
# remove redundant runs of blank paragraphs (preserve drawings/math/fields/breaks)
blank=0
for p in list(d.paragraphs):
 if not p.text.strip() and not p._p.xpath('.//w:drawing|.//m:oMath|.//w:br|.//w:fldChar'):
  blank+=1
  if blank>1:p._p.getparent().remove(p._p)
 else:blank=0
# native TOC field before first chapter
anchor=next(p for p in d.paragraphs if p.text.startswith('CHƯƠNG 1'))
p=anchor.insert_paragraph_before('MỤC LỤC',style='Heading 1');p.paragraph_format.page_break_before=True
p=anchor.insert_paragraph_before();r=p.add_run();f=OxmlElement('w:fldSimple');f.set(qn('w:instr'),'TOC \\o "1-3" \\h \\z \\u');r._r.addnext(f)
final=out/'Bao cao_hoan_thien.docx';d.save(final)
print(final.resolve());print('Equation preserved:',len(d.element.xpath('//m:oMath')))
