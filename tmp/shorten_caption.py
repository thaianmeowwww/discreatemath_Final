from docx import Document
from docx.shared import Pt
p='deliverables/bao_cao_hoan_thien/Bao cao_hoan_thien.docx';d=Document(p)
for x in d.paragraphs:
 if x.text.startswith('Các mũi tên nối cùng một câu'):
  x.clear();r=x.add_run('Mũi tên nối cùng câu hoặc cùng giá trị trước–sau xáo. Q4 chuyển từ vị trí 4 sang vị trí 1 của mã 102. Giá trị đúng 6 đổi nhãn từ C sang D, nên khóa chấm phải đổi tương ứng. Kết quả chấm được quy về thứ tự Q1, Q2, Q3, Q4 để tổng hợp. Phương án trả lời là ví dụ minh họa.');r.font.name='Times New Roman';r.font.size=Pt(14);x.paragraph_format.keep_with_next=True
d.save(p)
