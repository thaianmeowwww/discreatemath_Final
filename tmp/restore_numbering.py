from pathlib import Path
from copy import deepcopy
import re,shutil
from docx import Document
from docx.shared import Pt
from docx.oxml.ns import qn
out=Path('deliverables/bao_cao_hoan_thien');src=Path(r'C:\Users\Letha\OneDrive - vnu.edu.vn\Bao cao.docx');shutil.copy2(src,out/'Bao cao_truoc_khoi_phuc_de_muc.docx')
d=Document(out/'Bao cao_truoc_khoi_phuc_de_muc.docx');old=Document(out/'Bao cao_truoc_khi_sua.docx')
# Use numbering definitions and individual list instances from the original Word file.
nroot=d.part.numbering_part.element
for x in list(nroot):nroot.remove(x)
for x in old.part.numbering_part.element:nroot.append(deepcopy(x))
lookup={p.text.strip():p for p in old.paragraphs if p.text.strip()}
chapter=False;count=0
for p in d.paragraphs:
 if p.style.name=='Heading 1':chapter=bool(re.match(r'(?i)chương\s+\d',p.text))
 if chapter and p.style.name in ['Heading 2','Heading 3']:
  name=re.sub(r'^\d+(?:\.\d+)+\.\s*','',p.text).strip();p.text=name
  for r in p.runs:r.font.name='Times New Roman';r.font.size=Pt(14)
  prior=lookup.get(name)
  assert prior is not None,name
  nums=prior._p.xpath('./w:pPr/w:numPr')
  assert nums,name
  pp=p._p.get_or_add_pPr()
  for x in pp.findall(qn('w:numPr')):pp.remove(x)
  pp.append(deepcopy(nums[0]));count+=1
# Restore original chapter heading wording.
for p in d.paragraphs:
 if p.style.name=='Heading 1' and re.match(r'(?i)chương\s+\d',p.text):
  prior=lookup.get(p.text.strip())
  if prior:p.text=prior.text
# Keep in-text references consistent with restored hierarchy.
roman=['','I','II','III','IV','V','VI','VII','VIII']
def ref(m):
 a=list(map(int,m.group(2).split('.')))
 if len(a)==2:return m.group(1)+' '+roman[a[1]]+' Chương '+str(a[0])
 return m.group(1)+' '+str(a[2])+' thuộc mục '+roman[a[1]]+' Chương '+str(a[0])
for p in d.paragraphs:
 if p.style.name.startswith('Heading') or p.style.name.startswith('TOC'):continue
 for n in p._p.xpath('.//w:t'):
  n.text=re.sub(r'\b(mục|Mục)\s+([1-8]\.[1-7](?:\.[1-4])?)(?![\d.])',ref,n.text or '')
# update common compact ranges in appendix to avoid ambiguous legacy numbers
for p in d.paragraphs:
 if p.text.startswith('F1, F6:'):
  p.text='F1, F6: mục IV Chương 1; F2, T1–T4: mục I–III Chương 2; F3, T5: mục IV Chương 2; F4–F7, T6: Chương 3–5; Lean và kiểm thử: mục II Chương 3 và mục II Chương 5; N1–N4: mục I–IV Chương 6.'
  for r in p.runs:r.font.name='Times New Roman';r.font.size=Pt(14)
print('Restored headings:',count,'Equations:',len(d.element.xpath('//m:oMath')),'Pictures:',len(d.inline_shapes))
d.save(out/'Bao cao_hoan_thien.docx')

