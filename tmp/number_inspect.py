from docx import Document
from lxml import etree
for path in ['deliverables/bao_cao_hoan_thien/Bao cao_truoc_khi_sua.docx','deliverables/bao_cao_hoan_thien/Bao cao_hoan_thien.docx']:
 d=Document(path);print(path)
 for i,p in enumerate(d.paragraphs):
  if p.style.name.startswith('Heading') or (p._p.xpath('./w:pPr/w:numPr') and i<145):
   print(i,p.style.name,p.text[:90], [etree.tostring(n).decode().split('</w:numPr>')[0][-180:] for n in p._p.xpath('./w:pPr/w:numPr')])
