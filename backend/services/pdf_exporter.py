from pathlib import Path
import unicodedata
from fpdf import FPDF, XPos, YPos

FONT_CANDIDATES = {
    "regular": [
        "C:/Windows/Fonts/arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
    ],
    "bold": [
        "C:/Windows/Fonts/arialbd.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
    ],
    "mono": [
        "C:/Windows/Fonts/consola.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ],
}


def _find_font(kind: str) -> str | None:
    for path in FONT_CANDIDATES.get(kind, []):
        if Path(path).is_file():
            return path
    return None


def _strip_accents(text: str) -> str:
    """Fallback chuyển tiếng Việt sang không dấu khi hệ thống không có font TTF Unicode."""
    text = str(text).replace("Đ", "D").replace("đ", "d")
    nfkd = unicodedata.normalize("NFKD", text)
    return "".join([c for c in nfkd if not unicodedata.combining(c)])


def export_exam_codes_pdf(result: dict, document: str = "combined") -> bytes:
    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)

    reg_font = _find_font("regular")
    bold_font = _find_font("bold") or reg_font
    mono_font = _find_font("mono") or reg_font
    use_unicode = reg_font is not None

    if use_unicode and reg_font and bold_font and mono_font:
        pdf.add_font("VN", "", reg_font)
        pdf.add_font("VN", "B", bold_font)
        pdf.add_font("VNMono", "", mono_font)
        pdf.add_font("VNMono", "B", mono_font)
        sans = "VN"
        mono = "VNMono"
    else:
        sans = "Helvetica"
        mono = "Courier"

    def fmt(s: object) -> str:
        text = str(s)
        return text if use_unicode else _strip_accents(text)

    subject = fmt(result.get("subject_name", "Toán Rời Rạc"))
    exam_title = fmt(result.get("exam_title", "KỲ THI KẾT THÚC HỌC PHẦN"))
    num_q = result.get("num_questions", 0)
    num_codes = result.get("num_codes", len(result.get("codes", [])))
    d_space = result.get("derangement_space", "N/A")
    exam_id = result.get("exam_id")

    if document != "papers":
        pdf.add_page()
        pdf.set_font(sans, "B", 14)
        pdf.multi_cell(0, 9, exam_title.upper(), new_x="LMARGIN", new_y="NEXT", align="C")

        pdf.set_font(sans, "B", 11)
        pdf.multi_cell(0, 7, fmt(f"MÔN THI: {subject.upper()}"), new_x="LMARGIN", new_y="NEXT", align="C")

        pdf.set_font(sans, "", 10)
        pdf.multi_cell(
            0,
            7,
            fmt(f"Số câu hỏi: {num_q} | Số mã đề: {num_codes} | Không gian mất thứ tự: {d_space}"),
            new_x="LMARGIN", new_y="NEXT",
            align="C",
        )
        pdf.ln(5)

        pdf.set_font(sans, "B", 11)
        pdf.cell(0, 8, fmt("1. THÔNG SỐ THỰC NGHIỆM"), new_x="LMARGIN", new_y="NEXT")
        pdf.set_font(mono, "", 9.5)
        min_dist = result.get("min_distance", num_q)
        pdf.cell(0, 6, fmt(f"- Khoảng cách Hamming tối thiểu (d_min): {min_dist} / {num_q}"), new_x="LMARGIN", new_y="NEXT")
        pdf.ln(4)

        pdf.set_font(sans, "B", 11)
        pdf.cell(0, 8, fmt("2. BẢNG ĐÁP ÁN & THỨ TỰ HOÁN VỊ"), new_x="LMARGIN", new_y="NEXT")
        pdf.set_font(mono, "B", 9.5)
        for item in result.get("codes", []):
            code_id = fmt(item.get("code_id", "Mã"))
            order_str = str(item.get("order", []))
            ans_key = " - ".join(item.get("answer_key", []))
            pdf.multi_cell(0, 6, fmt(f"{code_id} | Thứ tự: {order_str}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            if ans_key:
                pdf.set_font(mono, "", 9)
                pdf.multi_cell(0, 6, fmt(f"   Đáp án: {ans_key}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
                pdf.set_font(mono, "B", 9.5)
            pdf.ln(1)

    if document == "answers":
        return bytes(pdf.output())

    # 2. IN CHI TIẾT ĐỀ THI TỪNG MÃ ĐỀ
    for item in result.get("codes", []):
        items_list = item.get("items", [])
        if not items_list:
            continue
        pdf.add_page()
        code_id = fmt(item.get("code_id", "Mã đề"))
        pdf.set_font(sans, "B", 13)
        pdf.multi_cell(0, 8, f"{exam_title.upper()} | {code_id.upper()}", new_x="LMARGIN", new_y="NEXT", align="C")
        pdf.set_font(sans, "", 10)
        pdf.multi_cell(0, 6, fmt(f"Môn: {subject} | Số câu: {len(items_list)}"), new_x="LMARGIN", new_y="NEXT", align="C")
        date = result.get("exam_date")
        duration = result.get("duration_minutes")
        metadata = [fmt(f"Ngày thi: {date}") if date else "", fmt(f"Thời gian: {duration} phút") if duration else ""]
        if date or duration:
            pdf.multi_cell(0, 6, " | ".join(value for value in metadata if value), new_x="LMARGIN", new_y="NEXT", align="C")
        if exam_id:
            pdf.set_font(mono, "", 8)
            pdf.multi_cell(0, 5, fmt(f"ID kỳ thi: {exam_id}"), new_x="LMARGIN", new_y="NEXT", align="C")
        pdf.ln(4)

        for q in items_list:
            if pdf.will_page_break(38):
                pdf.add_page()
                pdf.set_font(sans, "B", 10)
                pdf.cell(0, 8, code_id, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align="R")
            pdf.set_font(sans, "B", 10)
            q_text = fmt(q.get("content", ""))
            pdf.multi_cell(0, 6, fmt(f"Câu {q.get('newPos', '')}: {q_text}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            pdf.set_font(sans, "", 9.5)
            opts = q.get("shuffledOptions", [])
            labels = ["A", "B", "C", "D"]
            for idx, opt in enumerate(opts[:4]):
                pdf.multi_cell(0, 5.5, fmt(f"   {labels[idx]}. {opt}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            pdf.ln(2)

    return bytes(pdf.output())

def export_omr_sheet_pdf(total_questions: int = 40, subject_name: str = "Toán rời rạc") -> bytes:
    """Xuất phiếu trả lời trắc nghiệm"""
    pdf = FPDF(orientation="P", unit="mm", format="A4")
    pdf.set_auto_page_break(auto=False)
    pdf.add_page()

    reg_font = _find_font("regular")
    bold_font = _find_font("bold") or reg_font
    use_unicode = reg_font is not None
    if use_unicode and reg_font and bold_font:
        pdf.add_font("VN", "", reg_font)
        pdf.add_font("VN", "B", bold_font)
        sans = "VN"
    else:
        sans = "Helvetica"

    def fmt(s: object) -> str:
        text = str(s)
        return text if use_unicode else _strip_accents(text)

    # 4 dấu định vị góc (fiducial markers)
    pdf.set_fill_color(0, 0, 0)
    for fx, fy in [(8, 8), (196, 8), (8, 283), (196, 283)]:
        pdf.rect(fx, fy, 6, 6, style="F")

    pdf.set_y(16)
    pdf.set_font(sans, "B", 13)
    pdf.cell(0, 7, fmt("TRƯỜNG ĐẠI HỌC VIỆT NHẬT"), new_x="LMARGIN", new_y="NEXT", align="C")
    pdf.set_font(sans, "B", 11)
    pdf.cell(0, 6, fmt(f"PHIẾU TRẢ LỜI TRẮC NGHIỆM - {subject_name.upper()}"), new_x="LMARGIN", new_y="NEXT", align="C")

    pdf.set_font(sans, "", 9.5)
    pdf.set_xy(18, 34)
    pdf.cell(0, 6, fmt("Họ và tên thí sinh: .........................................................  SBD: [ ][ ][ ][ ][ ][ ]  Mã đề: [ ][ ][ ]"))

    q_count = max(20, min(60, int(total_questions)))
    per_col = 20
    for idx in range(q_count):
        col = idx // per_col
        row = idx % per_col
        x0 = 20 + col * 60
        y0 = 48 + row * 10.5
        pdf.set_xy(x0, y0)
        pdf.set_font(sans, "B", 9)
        pdf.cell(9, 6, f"{idx + 1}.", align="R")
        pdf.set_font(sans, "", 8)
        for o_i, ch in enumerate(["A", "B", "C", "D"]):
            cx = x0 + 11 + o_i * 10
            pdf.ellipse(cx, y0 + 0.5, 5.5, 5.5)
            pdf.set_xy(cx, y0 + 0.4)
            pdf.cell(5.5, 5.5, ch, align="C")

    return bytes(pdf.output())
