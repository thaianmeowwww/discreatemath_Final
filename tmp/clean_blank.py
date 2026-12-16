from docx import Document
p='deliverables/bao_cao_hoan_thien/Bao cao_hoan_thien.docx';d=Document(p)
for x in list(d.paragraphs):
 if not x.text.strip() and not x._p.xpath('.//w:drawing|.//m:oMath|.//w:br|.//w:fldChar|.//w:sectPr'):
  x._p.getparent().remove(x._p)
d.save(p)
