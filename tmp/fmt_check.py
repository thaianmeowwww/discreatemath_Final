from docx import Document
from docx.oxml.ns import qn
d=Document('deliverables/bao_cao_hoan_thien/Bao cao_truoc_khi_sua.docx');root=d.part.numbering_part.element
for id in [2,3,11,12,27,28]:
 n=root.xpath(f'./w:num[@w:numId="{id}"]')[0];a=n.find(qn('w:abstractNumId')).get(qn('w:val'));z=root.xpath(f'./w:abstractNum[@w:abstractNumId="{a}"]')[0];print(id,a,[(x.find(qn('w:numFmt')).get(qn('w:val')),x.find(qn('w:lvlText')).get(qn('w:val'))) for x in z.findall(qn('w:lvl'))][:2])
