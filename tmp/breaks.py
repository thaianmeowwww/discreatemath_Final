from docx import Document
from docx.oxml.ns import qn
d=Document('deliverables/bao_cao_hoan_thien/Bao cao_hoan_thien.docx')
for i,p in enumerate(d.paragraphs[:35]):print(i,repr(p.text[:60]),p.paragraph_format.page_break_before,len(p._p.xpath('.//w:br')),[x.get(qn('w:type')) for x in p._p.xpath('.//w:br')])
