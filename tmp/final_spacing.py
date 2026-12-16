from docx import Document
from docx.shared import Pt
p='deliverables/bao_cao_hoan_thien/Bao cao_hoan_thien.docx';d=Document(p)
section=''
for x in d.paragraphs:
 if x.style.name=='Heading 1':section=x.text
 if x.text in ['Lời nói đầu','Tóm tắt']:x.paragraph_format.page_break_before=True
 if section.startswith(('CHƯƠNG 4','PHỤ LỤC B')) and x.style.name=='Normal':x.paragraph_format.space_after=Pt(0);x.paragraph_format.line_spacing=1
# make toc instructions 1-2 in complex fields too
for n in d.element.xpath('//w:instrText'):
 if 'TOC ' in (n.text or ''):n.text=' TOC \\o "1-2" \\h \\z \\u '
d.save(p)
