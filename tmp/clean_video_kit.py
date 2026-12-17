from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
root=Path('deliverables/Bo_quay_video_demo').resolve()
expected=(Path.cwd()/'deliverables/Bo_quay_video_demo').resolve()
assert root==expected
for name in ['slides.pdf','slides-contact.png']+[f'slide-{i}.png' for i in range(1,8)]:
 p=root/name
 if p.exists():p.unlink()
archive=Path('deliverables/Bo_quay_video_demo.zip')
with ZipFile(archive,'w',ZIP_DEFLATED) as z:
 for p in root.iterdir():
  if p.is_file():z.write(p,arcname=f'Bo_quay_video_demo/{p.name}')
print('\n'.join(f'{p.name} {p.stat().st_size}' for p in sorted(root.iterdir()) if p.is_file()))
