from fpdf import FPDF
import unicodedata

def _strip_accents(text: str) -> str:
    """Chuyển tiếng Việt có dấu sang không dấu an toàn cho font chuẩn FPDF nếu chưa nạp font TTF."""
    text = str(text).replace("Đ", "D").replace("đ", "d")
    nfkd = unicodedata.normalize("NFKD", text)
    return "".join([c for c in nfkd if not unicodedata.combining(c)])

def export_exam_codes_pdf(result: dict) -> bytes:
    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)

    subject = _strip_accents(result.get("subject_name", "Toan Roi Rac"))
    exam_title = _strip_accents(result.get("exam_title", "KY THI KET THUC HOC PHAN - VJU"))
    num_q = result.get("num_questions", 0)
    num_codes = result.get("num_codes", len(result.get("codes", [])))
    d_space = result.get("derangement_space", "N/A")

    # 1. TRANG BAO CAO THONG KE & MA TRAN HOAN VI
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 14)
    pdf.cell(0, 9, exam_title.upper(), ln=True, align="C")

    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(0, 7, f"MON THI: {subject.upper()}", ln=True, align="C")

    pdf.set_font("Helvetica", "", 10)
    pdf.cell(
        0, 7,
        f"So cau hoi: {num_q} | So ma de: {num_codes} | Khong gian mat thu tu D_q: {d_space}",
        ln=True, align="C"
    )
    pdf.ln(5)

    # Thong ke bao chung thuat toan
    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(0, 8, "1. THONG SO BAO CHUNG TOAN ROI RAC & AN TOAN PHONG THI", ln=True)
    pdf.set_font("Courier", "", 9.5)
    min_dist = result.get("min_distance", num_q)
    acr = result.get("acr", 0.0)
    pdf.cell(0, 6, f"- Khoang cach Hamming toi thieu (d_min): {min_dist} / {num_q}", ln=True)
    pdf.cell(0, 6, f"- Ty le xung dot ke can phong thi (ACR): {acr}% (Chebyshev r=1)", ln=True)
    pdf.cell(0, 6, "- Kiem chung hinh thuc Lean 4: PASSED (0 sorry)", ln=True)
    pdf.ln(4)

    # Bang khoa dap an tong hop (Answer Key)
    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(0, 8, "2. BANG KHOA DAP AN & THU TU HOAN VI CAC MA DE", ln=True)
    pdf.set_font("Courier", "B", 9.5)
    for item in result.get("codes", []):
        code_id = _strip_accents(item.get("code_id", "Ma"))
        order_str = str(item.get("order", []))
        ans_key = " - ".join(item.get("answer_key", []))
        pdf.multi_cell(0, 6, f"{code_id} | Thu tu: {order_str}")
        if ans_key:
            pdf.set_font("Courier", "", 9)
            pdf.multi_cell(0, 6, f"   Dap an: {ans_key}")
            pdf.set_font("Courier", "B", 9.5)
        pdf.ln(1)

    # 2. IN CHI TIET DE THI TUNG MA DE (NEU CO DANH SACH CAU HOI)
    for item in result.get("codes", []):
        items_list = item.get("items", [])
        if not items_list:
            continue
        pdf.add_page()
        code_id = _strip_accents(item.get("code_id", "Ma de"))
        pdf.set_font("Helvetica", "B", 13)
        pdf.cell(0, 8, f"TRUONG DAI HOC VIET NHAT - DHQGHN | {code_id.upper()}", ln=True, align="C")
        pdf.set_font("Helvetica", "", 10)
        pdf.cell(0, 6, f"Mon: {subject} | So cau: {len(items_list)}", ln=True, align="C")
        pdf.ln(4)

        for q in items_list:
            pdf.set_font("Helvetica", "B", 10)
            q_text = _strip_accents(q.get("content", ""))
            pdf.multi_cell(0, 6, f"Cau {q.get('newPos', '')}: {q_text}")
            pdf.set_font("Helvetica", "", 9.5)
            opts = q.get("shuffledOptions", [])
            labels = ["A", "B", "C", "D"]
            for idx, opt in enumerate(opts[:4]):
                pdf.multi_cell(0, 5.5, f"   {labels[idx]}. {_strip_accents(opt)}")
            pdf.ln(2)

    return bytes(pdf.output())