from docx import Document
from pathlib import Path
from lxml import etree
p=Path(r'C:\Users\Letha\OneDrive - vnu.edu.vn\Bao cao.docx');d=Document(p)
for i,x in enumerate(d.paragraphs):
 t=''.join(x._p.itertext())
 if x.style.name.startswith('Heading') or ('Ví dụ, câu hỏi gốc' in x.text):print(i,x.style.name,x.text, '\nMATH:', [''.join(n.itertext()) for n in x._p.xpath('.//m:oMath')])
