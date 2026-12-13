// src/services/api.js
import { jsPDF } from 'jspdf';
import {
  generateQuestionBank,
  generateExamCodes,
  solveKingGraphSeating,
  simulatePsychometrics2PL,
} from '../core/examgenCore';

const API_BASE = 'http://localhost:8000';

export async function checkBackendHealth() {
  try {
    const res = await fetch(`${API_BASE}/health`);
    return res.ok;
  } catch {
    return false;
  }
}

export async function downloadExamPDF(numQuestions = 20, numCodes = 6) {
  try {
    const res = await fetch(`${API_BASE}/api/export-pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ num_questions: numQuestions, num_codes: numCodes }),
    });
    if (res.ok) {
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ExamGen_VJU_${numCodes}_MaDe.pdf`;
      a.click();
      return;
    }
  } catch {
    // Fallback chạy trực tiếp trên trình duyệt khi chưa bật server Python
  }

  const base = generateQuestionBank(numQuestions);
  const examData = generateExamCodes(base, numCodes, numQuestions, 'latin');
  const doc = new jsPDF();

  examData.codes.forEach((codeObj, cIdx) => {
    if (cIdx > 0) doc.addPage();
    doc.setFontSize(14);
    doc.text(`TRUONG DAI HOC VIET NHAT - DHQGHN | ${codeObj.codeId.toUpperCase()}`, 14, 18);
    doc.setFontSize(10);
    doc.text(`So cau: ${numQuestions} | Khoang cach Hamming d = ${examData.actualMinDist}`, 14, 25);

    let y = 35;
    codeObj.items.forEach((it) => {
      if (y > 265) {
        doc.addPage();
        y = 20;
      }
      doc.text(`Cau ${it.newPos} (Goc #${it.origPos}): ${it.content.slice(0, 74)}...`, 14, y);
      y += 6;
    });
  });

  doc.save(`ExamGen_VJU_${numCodes}_MaDe.pdf`);
}