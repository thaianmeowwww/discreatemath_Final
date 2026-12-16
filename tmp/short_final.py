from docx import Document
from docx.shared import Pt
p='deliverables/bao_cao_hoan_thien/Bao cao_hoan_thien.docx';d=Document(p)
for x in d.paragraphs:
 if x.text.startswith('Mũi tên nối cùng câu'):
  x.clear();r=x.add_run('Mũi tên nối cùng đối tượng trước–sau xáo: Q4 từ vị trí 4 sang vị trí 1; đáp án 6 từ C sang D. Khóa đổi theo phương án in, còn kết quả được quy về thứ tự câu gốc. Nguồn: Nhóm thực hiện.');r.font.name='Times New Roman';r.font.size=Pt(14);x.paragraph_format.keep_with_next=False;x.paragraph_format.keep_together=True
  n=x._p.getnext()
  if n is not None and 'Nguồn: Nhóm thực hiện' in ''.join(n.itertext()):n.getparent().remove(n)
d.save(p)
