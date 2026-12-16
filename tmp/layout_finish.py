from pathlib import Path
from docx import Document
from docx.shared import Pt,Cm
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
p=Path('deliverables/bao_cao_hoan_thien/Bao cao_hoan_thien.docx');d=Document(p)
for f in d.element.xpath('//w:fldSimple'):
 if 'TOC ' in f.get(qn('w:instr'),''):f.set(qn('w:instr'),'TOC \\o "1-2" \\h \\z \\u')
for p1 in d.paragraphs:
 if p1.style.name=='Normal':p1.paragraph_format.line_spacing=1.05;p1.paragraph_format.space_after=Pt(4)
 if p1.text.startswith(('TÀI LIỆU THAM KHẢO','PHỤ LỤC A.','PHỤ LỤC B.')):p1.paragraph_format.page_break_before=True
 if p1.style.name.startswith('TOC'):p1.paragraph_format.space_after=Pt(0);p1.paragraph_format.line_spacing=1
for table in d.tables:
 for row in table.rows:
  trpr=row._tr.get_or_add_trPr();trpr.append(OxmlElement('w:cantSplit'))
  for c in row.cells:
   for p1 in c.paragraphs:p1.paragraph_format.space_after=Pt(2);p1.paragraph_format.space_before=Pt(2);p1.paragraph_format.line_spacing=1
 if table.cell(0,0).text.strip()=='Lớp':
  for row in table.rows:
   for c,w in zip(row.cells,[3,9.5,4.5]):c.width=Cm(w)
# repeat header
for table in d.tables:table.rows[0]._tr.get_or_add_trPr().append(OxmlElement('w:tblHeader'))
d.save(p)
