from docx import Document
from docx.shared import Pt
from pathlib import Path
p=Path('deliverables/bao_cao_hoan_thien/Bao cao_hoan_thien.docx');d=Document(p)
for z in d.paragraphs:
 t=z.text
 if t.startswith(('Bock,','Chalmers,','Deza,','Durstenfeld,','Martínez,','Trường Đại học Việt Nhật,','van der Linden,','Wollack,')):
  spans=['Psychometrika, 46','Journal of Statistical Software, 48','Journal of Combinatorial Theory, Series A, 22','Communications of the ACM, 7','Proceedings of the 2008 Workshop on Analytic Algorithmics and Combinatorics (ANALCO)','Đề tài 17: Bộ đề bài tập lớn học phần Toán rời rạc','Linear models for optimal test design','Applied Psychological Measurement, 21']
  for span in spans:
   if span in t:
    a,b=t.split(span,1);z.clear();z.add_run(a);z.add_run(span).italic=True;z.add_run(b)
    for r in z.runs:r.font.name='Times New Roman';r.font.size=Pt(14)
    break
d.save(p)
