from pathlib import Path
from docx import Document
from docx.shared import Inches,Pt,RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from pptx import Presentation
from pptx.util import Inches as PI, Pt as PPT
from pptx.dml.color import RGBColor as PC
from pptx.enum.shapes import MSO_SHAPE
import shutil,zipfile
root=Path.cwd();out=root/'deliverables/Bo_quay_video_demo';out.mkdir(parents=True,exist_ok=True)
chartdir=root/'deliverables/Bieu do'
for name in ['02_Khoang_cach_Hamming.png','03_So_do_ghe.png','04_Anh_xa_khoa_cham.png','08_So_ma_va_cac_can.png']:
 shutil.copy2(chartdir/name,out/name)
D=Document();sec=D.sections[0];sec.top_margin=Inches(.65);sec.bottom_margin=Inches(.65);sec.left_margin=Inches(.8);sec.right_margin=Inches(.8)
for st in D.styles:
 if st.type==1:st.font.name='Times New Roman';st.font.size=Pt(12);st.font.color.rgb=RGBColor(30,43,55)
def shade(cell,fill):
 tcPr=cell._tc.get_or_add_tcPr();shd=OxmlElement('w:shd');shd.set(qn('w:fill'),fill);tcPr.append(shd)
def h(text):D.add_heading(text,level=1)
p=D.add_paragraph();p.alignment=WD_ALIGN_PARAGRAPH.CENTER;r=p.add_run('BỘ CHUẨN BỊ QUAY VIDEO DEMO');r.bold=True;r.font.size=Pt(20);r.font.color.rgb=RGBColor(31,78,100)
p=D.add_paragraph('Hệ thống tạo và kiểm soát chất lượng khảo thí · Thời lượng mục tiêu 5 phút');p.alignment=WD_ALIGN_PARAGRAPH.CENTER
h('Trước khi quay')
for x in ['Mở sẵn ứng dụng tại http://localhost:5173. Demo Mode mặc định dùng dữ liệu mô phỏng trong trình duyệt.','Đóng thông báo, ứng dụng chat và cửa sổ có dữ liệu cá nhân. Đặt trình duyệt ở chế độ toàn màn hình và phóng to giao diện để chữ đọc rõ.','Chạy thử các màn hình Tạo mã đề, Sơ đồ chỗ ngồi, Sinh viên, Giám sát kỳ thi và Kiểm chứng thuật toán. Kiểm tra trạng thái API trước khi trình diễn lắp ráp đề song song.','Thu âm thử 15 giây. Đặt micro cách miệng khoảng một gang tay, tắt tiếng thông báo và kiểm tra thư mục lưu video.','Chuẩn bị ảnh trong thư mục này để làm hình dự phòng nếu web hoặc API gặp trục trặc.']:D.add_paragraph(x,style='List Bullet')
h('Kịch bản theo thời gian')
rows=[('0:00–0:25','Mở đầu','Xin chào thầy và các bạn. Nhóm em trình bày hệ thống tạo và kiểm soát chất lượng khảo thí. Mục tiêu là kết nối việc tạo mã đề, xếp chỗ và chấm bài bằng các mô hình Toán rời rạc.','Trang chủ'),('0:25–0:55','Mô hình','Mỗi mã đề được xem như một hoán vị. Khoảng cách Hamming đếm số vị trí câu khác nhau giữa hai mã. Phòng thi được mô hình hóa thành đồ thị, trong đó cạnh nối hai ghế có xung đột.','Slide 2'),('0:55–1:40','Tạo mã đề','Trong Demo Mode, hệ thống dùng câu hỏi mẫu. Các mã được tạo bằng cách đổi thứ tự câu. Bảng khoảng cách cho biết mỗi cặp mã khác nhau ở bao nhiêu vị trí, nhờ đó kiểm tra yêu cầu tối thiểu.','Tạo mã đề, chỉ vào mã và khoảng cách'),('1:40–2:30','Xếp ghế','Mỗi màu tương ứng một mã đề. Các ghế có cạnh nối phải nhận mã khác nhau. Khối bốn ghế ở góc là một clique vì mọi ghế trong khối đều xung đột. Do đó cần ít nhất bốn mã cho ví dụ này.','Sơ đồ chỗ ngồi'),('2:30–3:20','Chấm và giám sát','Sau khi xáo câu và phương án, hệ thống tra khóa theo đúng mã đã phát. Giá trị đúng 6 có thể chuyển từ phương án C sang D, nên khóa in cũng phải đổi. Sau chấm, kết quả được quy về thứ tự câu gốc.','Giám sát kỳ thi hoặc hình ánh xạ'),('3:20–4:15','Kiểm chứng','Nhóm kiểm tra khoảng cách mã, quy tắc xếp ghế và kết quả chấm bằng các ca đối chứng. Kiểm định thống kê giúp phát hiện dấu hiệu sai lệch trong mẫu, còn tính đúng của thuật toán dựa vào lập luận.','Giám sát → Kiểm chứng thuật toán'),('4:15–4:45','Kết quả và giới hạn','Trên dữ liệu mô phỏng, hệ thống tạo 24 mã, mỗi mã 60 câu, từ ngân hàng 3.000 câu và chấm đúng 500 trên 500 phiếu đối chứng. Đây là kết quả trong cấu hình thử nghiệm, chưa phải đánh giá trên kỳ thi thật.','Slide kết quả'),('4:45–5:00','Kết','Đề tài cho thấy hoán vị, khoảng cách Hamming và tô màu đồ thị có thể kết hợp thành quy trình khảo thí kiểm tra được. Hướng tiếp theo là đánh giá với dữ liệu thực được phép sử dụng và hoàn thiện quy trình vận hành. Nhóm em xin cảm ơn.','Slide kết luận')]
t=D.add_table(rows=1,cols=4);t.style='Table Grid'
for c,txt in zip(t.rows[0].cells,['Thời gian','Phần','Lời thoại gợi ý','Thao tác']):c.text=txt;shade(c,'DCEAF0')
for row in rows:
 for c,txt in zip(t.add_row().cells,row):c.text=txt;c.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER
h('Nếu gặp lỗi trong lúc quay')
D.add_paragraph('Nếu API không hoạt động, tiếp tục Demo Mode ở các chức năng chạy trên trình duyệt. Bỏ thao tác MILP và dùng slide có hình minh họa. Nếu trang Giám sát không tải được, chuyển sang ảnh tương ứng và nói rõ đó là hình từ báo cáo. Không dành thời lượng video để xử lý lỗi kết nối.')
h('Câu trả lời ngắn khi được hỏi')
for q,a in [('Vì sao dùng DSATUR?','Đây là thuật toán tô màu tham lam. Thuật toán ưu tiên ghế có nhiều màu khác nhau trong các ghế kề rồi hậu kiểm mọi cạnh.'),('Có chứng minh xếp ghế tối ưu không?','Chỉ khi số màu DSATUR dùng bằng cận dưới clique. Nếu khác nhau, ta khẳng định phương án hợp lệ.'),('Dữ liệu có phải dữ liệu thi thật?','Các kết quả demo và thực nghiệm trong báo cáo dùng dữ liệu mô phỏng.'),('P-value chứng minh bộ sinh đều?','Không. Kiểm định cho biết mẫu chưa cung cấp bằng chứng bác bỏ giả thiết đều ở mức ý nghĩa chọn. Tính đều cần dựa vào lập luận thuật toán.')]:
 p=D.add_paragraph();r=p.add_run(q+' ');r.bold=True;p.add_run(a)
D.save(out/'Kich_ban_va_checklist.docx')
md='''# Bộ quay video demo\n\nVideo mục tiêu 5 phút, dùng Demo Mode và dữ liệu mô phỏng.\n\n## Chạy ứng dụng\n\nMở hai terminal từ thư mục gốc.\n\nAPI\n\n```powershell\n.\\.venv\\Scripts\\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000\n```\n\nGiao diện\n\n```powershell\ncd frontend\nnpm run dev\n```\n\nMở địa chỉ Vite, thường là `http://localhost:5173`. Demo Mode mặc định dùng dữ liệu mẫu trên trình duyệt. Normal Mode và thao tác nhập/lưu yêu cầu API. Chỉ trình diễn lắp ráp đề song song khi API và bộ giải hoạt động.\n\n## Checklist\n\n- [ ] Chạy thử tuyến màn hình trong kịch bản.\n- [ ] Toàn màn hình, chữ đọc rõ, thông báo cá nhân đã đóng.\n- [ ] Thu âm thử 15 giây và nghe lại.\n- [ ] Đóng ứng dụng gây thông báo, cắm nguồn máy tính.\n- [ ] Chuẩn bị ảnh dự phòng trong cùng thư mục.\n- [ ] Nêu rõ dữ liệu mô phỏng và điều kiện chạy khi trình bày số liệu.\n\n## Nhịp quay\n\n| Thời gian | Nội dung |\n|---|---|\n| 0:00–0:25 | Giới thiệu hệ thống |\n| 0:25–0:55 | Mô hình Toán rời rạc |\n| 0:55–1:40 | Tạo mã và xem khoảng cách |\n| 1:40–2:30 | Tô màu ghế và cận clique |\n| 2:30–3:20 | Khóa chấm, khôi phục câu gốc |\n| 3:20–4:15 | Kiểm chứng thuật toán |\n| 4:15–4:45 | Kết quả và giới hạn |\n| 4:45–5:00 | Kết luận |\n\nTệp DOCX có lời thoại đầy đủ. Slide trình chiếu nằm trong `Slide_demo_5_phut.pptx`. Ảnh PNG cùng thư mục có thể dùng làm hình dự phòng.\n'''
(out/'HUONG_DAN.md').write_text(md,encoding='utf-8-sig')
prs=Presentation();prs.slide_width=PI(13.333);prs.slide_height=PI(7.5);NAVY=PC(22,52,74);TEAL=PC(29,117,141);WHITE=PC(255,255,255);INK=PC(36,49,61)
def base(slide,title,sub=''):
 sh=slide.shapes.add_shape(MSO_SHAPE.RECTANGLE,0,0,prs.slide_width,prs.slide_height);sh.fill.solid();sh.fill.fore_color.rgb=WHITE;sh.line.fill.background()
 sh=slide.shapes.add_shape(MSO_SHAPE.RECTANGLE,0,0,PI(.18),prs.slide_height);sh.fill.solid();sh.fill.fore_color.rgb=TEAL;sh.line.fill.background()
 tb=slide.shapes.add_textbox(PI(.65),PI(.35),PI(12),PI(.7));p=tb.text_frame.paragraphs[0];p.text=title;p.font.name='Aptos Display';p.font.size=PPT(28);p.font.bold=True;p.font.color.rgb=NAVY
 if sub:
  tb=slide.shapes.add_textbox(PI(.68),PI(1),PI(12),PI(.45));p=tb.text_frame.paragraphs[0];p.text=sub;p.font.size=PPT(15);p.font.color.rgb=TEAL
def bullets(slide,x,y,w,items,size=21):
 tb=slide.shapes.add_textbox(PI(x),PI(y),PI(w),PI(5.4));tf=tb.text_frame;tf.word_wrap=True
 for i,item in enumerate(items):
  p=tf.paragraphs[0] if i==0 else tf.add_paragraph();p.text='•  '+item;p.font.name='Aptos';p.font.size=PPT(size);p.font.color.rgb=INK;p.space_after=PPT(17)
# cover
s=prs.slides.add_slide(prs.slide_layouts[6]);base(s,'','');
def text(s,x,y,w,h,txt,size,col,bold=False):
 tb=s.shapes.add_textbox(PI(x),PI(y),PI(w),PI(h));tf=tb.text_frame;tf.word_wrap=True
 for i,line in enumerate(txt.split('\n')):
  p=tf.paragraphs[0] if i==0 else tf.add_paragraph();p.text=line;p.font.name='Aptos';p.font.size=PPT(size);p.font.bold=bold;p.font.color.rgb=col
text(s,.9,1.4,11.7,.6,'ĐỒ ÁN TOÁN RỜI RẠC',20,TEAL,True);text(s,.9,2.1,11.5,1.5,'Hệ thống tạo và kiểm soát\nchất lượng khảo thí',34,NAVY,True);text(s,.95,4.1,11,.8,'Tạo mã đề  ·  Xếp chỗ  ·  Chấm và kiểm tra',23,INK);text(s,.95,6.3,11,.5,'Nhóm 1  |  Trường Đại học Việt Nhật · ĐHQGHN',15,TEAL)
# model
s=prs.slides.add_slide(prs.slide_layouts[6]);base(s,'Bài toán và mô hình','Ba bước khảo thí, ba cấu trúc Toán rời rạc');bullets(s,.9,1.55,5.4,['Tạo mã đề bằng hoán vị','Đo khác biệt bằng khoảng cách Hamming','Xếp mã bằng tô màu đồ thị ghế'],22);s.shapes.add_picture(str(out/'02_Khoang_cach_Hamming.png'),PI(6.4),PI(1.5),width=PI(5.9))
# codes
s=prs.slides.add_slide(prs.slide_layouts[6]);base(s,'1. Tạo và kiểm tra mã đề','Khoảng cách là số vị trí có câu khác nhau');s.shapes.add_picture(str(out/'02_Khoang_cach_Hamming.png'),PI(.7),PI(1.4),width=PI(6.5));bullets(s,7.35,1.8,5,['Mỗi hàng và cột là một mã','Đường chéo bằng 0','Ngoài đường chéo bằng 4','Khoảng cách nhỏ nhất bằng 4'],20)
# seating
s=prs.slides.add_slide(prs.slide_layouts[6]);base(s,'2. Xếp mã theo sơ đồ ghế','Cạnh nối hai ghế đang xung đột');s.shapes.add_picture(str(out/'03_So_do_ghe.png'),PI(.7),PI(1.4),width=PI(6.3));bullets(s,7.3,1.75,5.4,['Màu biểu diễn mã đề','Ghế có cạnh phải nhận mã khác nhau','Clique 4 ghế ⇒ cần ít nhất 4 mã','DSATUR dùng 4 mã ⇒ tối ưu'],20)
# grading
s=prs.slides.add_slide(prs.slide_layouts[6]);base(s,'3. Chấm đúng mã đã phát','Lưu ánh xạ câu hỏi và phương án');s.shapes.add_picture(str(out/'04_Anh_xa_khoa_cham.png'),PI(.45),PI(1.3),width=PI(7.6));bullets(s,8.15,1.75,4.6,['Câu Q4 chuyển vị trí','Giá trị đúng 6 đổi nhãn C → D','Chấm theo khóa của mã in','Đưa kết quả về thứ tự câu gốc'],18)
# results
s=prs.slides.add_slide(prs.slide_layouts[6]);base(s,'Kết quả trên dữ liệu mô phỏng','Giới hạn kết luận trong cấu hình đã đo');bullets(s,.9,1.55,5.2,['Ngân hàng 3.000 câu','24 mã × 60 câu','500/500 phiếu đối chứng chấm đúng','N2–N4 đánh giá phân phối, cận và RMSE'],20);s.shapes.add_picture(str(out/'08_So_ma_va_cac_can.png'),PI(6.25),PI(1.45),width=PI(6.3));text(s,.95,6.7,11.5,.4,'Chưa đánh giá trên kỳ thi thật hoặc nhận dạng phiếu từ ảnh.',14,TEAL)
# closing
s=prs.slides.add_slide(prs.slide_layouts[6]);base(s,'Kết luận');text(s,1,1.6,11.2,2.4,'Hoán vị  →  khoảng cách Hamming\nĐồ thị  →  tô màu ghế\nÁnh xạ  →  chấm và truy vết',28,NAVY,True);text(s,1,5,10.8,.9,'Hướng tiếp theo là đánh giá với dữ liệu được phép sử dụng và hoàn thiện quy trình vận hành.',20,INK);text(s,1,6.45,10,.4,'Xin cảm ơn thầy và các bạn.',18,TEAL,True)
prs.save(out/'Slide_demo_5_phut.pptx')
with zipfile.ZipFile(root/'deliverables/Bo_quay_video_demo.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in out.iterdir():z.write(p,arcname=f'Bo_quay_video_demo/{p.name}')
print(out)

