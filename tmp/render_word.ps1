$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
$path = 'E:\Toán rời rạc_final\deliverables\bao_cao_hoan_thien\Bao cao_hoan_thien.docx'
$doc = $word.Documents.Open($path)
$doc.Fields.Update() | Out-Null
foreach ($toc in $doc.TablesOfContents) { $toc.Update() }
$doc.Save()
$doc.ExportAsFixedFormat('E:\Toán rời rạc_final\deliverables\bao_cao_hoan_thien\review.pdf',17)
$doc.Close(0)
$word.Quit()
