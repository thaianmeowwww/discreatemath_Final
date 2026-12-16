from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
import re
p='deliverables/bao_cao_hoan_thien/Bao cao_hoan_thien.docx';d=Document(p);root=d.part.numbering_part.element
maxid=max(int(x.get(qn('w:numId'))) for x in root.findall(qn('w:num')))
def newnum(abstract):
 global maxid
 maxid+=1;n=OxmlElement('w:num');n.set(qn('w:numId'),str(maxid));a=OxmlElement('w:abstractNumId');a.set(qn('w:val'),str(abstract));n.append(a);o=OxmlElement('w:lvlOverride');o.set(qn('w:ilvl'),'0');s=OxmlElement('w:startOverride');s.set(qn('w:val'),'1');o.append(s);n.append(o);root.append(n);return maxid
def setnum(p,id):
 pp=p._p.get_or_add_pPr()
 for n in pp.findall(qn('w:numPr')):pp.remove(n)
 n=OxmlElement('w:numPr');a=OxmlElement('w:ilvl');a.set(qn('w:val'),'0');b=OxmlElement('w:numId');b.set(qn('w:val'),str(id));n.append(a);n.append(b);pp.append(n)
chapter=False;rom=dec=None
for x in d.paragraphs:
 if x.style.name=='Heading 1':
  chapter=bool(re.match(r'(?i)chương\s+\d',x.text))
  if chapter:rom=newnum(30)
 if chapter and x.style.name=='Heading 2':setnum(x,rom);dec=newnum(7)
 if chapter and x.style.name=='Heading 3':setnum(x,dec)
 if x._p.xpath('.//w:drawing') and not x._p.xpath('.//wp:docPr[@id="1"]'):
  x.paragraph_format.keep_with_next=True;x.paragraph_format.keep_together=True
 if x.text.startswith('Hình '):x.paragraph_format.keep_with_next=False;x.paragraph_format.keep_together=True
 if x.text=='MỤC LỤC':x.paragraph_format.page_break_before=True
# preserve native math and images
d.save(p)
