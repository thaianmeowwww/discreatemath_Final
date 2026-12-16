from pathlib import Path
from docx import Document
p=Path(r'C:\Users\Letha\OneDrive - vnu.edu.vn\Bao cao.docx')
d=Document(p)
for i,x in enumerate(d.paragraphs):
 if x.style.name.startswith('Heading'): print(i,x.style.name,x.text)
