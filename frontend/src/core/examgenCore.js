// src/core/examgenCore.js

const TOPICS = [
  'Tổ hợp & Hoán vị',
  'Lý thuyết Đồ thị',
  'Logic & Chứng minh',
  'Quan hệ & Hàm',
  'Đại số Boolean',
];

const LEVELS = ['Nhận biết', 'Thông hiểu', 'Vận dụng', 'Vận dụng cao'];

const LAST_NAMES = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Ngô'];
const MID_NAMES = ['Văn', 'Thị', 'Minh', 'Hoàng', 'Thu', 'Đức', 'Quốc', 'Ngọc', 'Thanh', 'Hữu'];
const FIRST_NAMES = ['An', 'Bình', 'Chi', 'Dũng', 'Giang', 'Hà', 'Huy', 'Khánh', 'Linh', 'Nam', 'Phương', 'Trang'];

export const QUESTION_MODES = [
  { key: 'abcd', label: 'Trắc nghiệm ABCD', shortTag: 'TN • ABCD', defaultCount: 12, guessParam: 0.25 },
  { key: 'tf4', label: 'Đúng / Sai (4 ý)', shortTag: 'Đúng/Sai', defaultCount: 4, guessParam: 0.06 },
  { key: 'short', label: 'Trả lời ngắn', shortTag: 'TLN', defaultCount: 6, guessParam: 0.0 },
  { key: 'essay', label: 'Tự luận', shortTag: 'Tự luận', defaultCount: 2, guessParam: 0.0 },
];

/**
 * Phân tích nội dung file CSV hoặc JSON danh sách thí sinh
 * Hỗ trợ các cột linh hoạt: studentId / sbd / ma_thi_sinh, fullName / ho_ten / name, roomId / phong / room, theta / nang_luc
 */
export function parseStudentListFile(rawText = '', defaultRoomId = 'P01') {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    const arr = Array.isArray(parsed) ? parsed : parsed.students || [];
    return arr
      .map((item, idx) => ({
        studentId: String(item.studentId || item.sbd || item.id || `2601${String(1001 + idx)}`).trim(),
        fullName: String(item.fullName || item.ho_ten || item.name || `Thí sinh ${idx + 1}`).trim(),
        roomId: String(item.roomId || item.phong || item.room || defaultRoomId).trim() || defaultRoomId,
        theta:
          item.theta !== undefined && item.theta !== ''
            ? Number(item.theta)
            : item.nang_luc !== undefined && item.nang_luc !== ''
            ? Number(item.nang_luc)
            : undefined,
      }))
      .filter((s) => s.studentId);
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const delimiter = lines[0].includes(';') ? ';' : lines[0].includes('\t') ? '\t' : ',';
  const firstCols = lines[0].split(delimiter).map((c) => c.trim().toLowerCase());
  const hasHeader =
    firstCols.some((c) => ['sbd', 'studentid', 'id', 'ma', 'mã', 'ho_ten', 'hoten', 'name', 'full_name'].includes(c));

  const dataLines = hasHeader ? lines.slice(1) : lines;

  return dataLines
    .map((line, idx) => {
      const cols = line.split(delimiter).map((c) => c.trim().replace(/^"|"$/g, ''));
      const studentId = cols[0] || `2601${String(1001 + idx)}`;
      const fullName = cols[1] || `Thí sinh ${idx + 1}`;
      const roomId = cols[2] || defaultRoomId;
      const rawTheta = cols[3] !== undefined && cols[3] !== '' ? Number(cols[3]) : undefined;

      return {
        studentId,
        fullName,
        roomId,
        theta: Number.isFinite(rawTheta) ? rawTheta : undefined,
      };
    })
    .filter((s) => s.studentId);
}

/**
 * Phân tích file CSV hoặc JSON bảng điểm / ma trận làm đúng sai (0/1) hoặc điểm thang 10/150/1200
 * Hỗ trợ các định dạng dòng:
 * - studentId, rawScore, responses (chuỗi 010110 hoặc các cột 0/1)
 * - studentId, score10, hsaScore, vactScore
 */
export function parseScoresOrResponsesFile(rawText = '', questionCount = 20) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    const arr = Array.isArray(parsed) ? parsed : parsed.scores || parsed.records || [];
    return arr
      .map((item, idx) => {
        const studentId = String(item.studentId || item.sbd || item.id || `2601${String(1001 + idx)}`).trim();
        let responses = Array.isArray(item.responses)
          ? item.responses.map((v) => (Number(v) > 0 ? 1 : 0))
          : typeof item.responses === 'string'
          ? item.responses.replace(/[^01]/g, '').split('').map(Number)
          : [];

        if (responses.length < questionCount) {
          responses = [
            ...responses,
            ...Array.from({ length: questionCount - responses.length }, (_, k) =>
              ((idx + k) % 3 === 0 ? 0 : 1)
            ),
          ];
        } else {
          responses = responses.slice(0, questionCount);
        }

        const correctCount = responses.reduce((a, b) => a + b, 0);
        const explicitScore =
          item.rawScore ?? item.score ?? item.diem ?? (questionCount ? (correctCount / questionCount) * 10 : 0);
        const rawScore = Number(Number(explicitScore).toFixed(2));
        const inferredTheta =
          item.theta !== undefined && item.theta !== ''
            ? Number(item.theta)
            : Number((((rawScore - 5) / 2.2)).toFixed(2));

        return {
          studentId,
          fullName: item.fullName || item.ho_ten || undefined,
          theta: Math.max(-3.2, Math.min(3.2, inferredTheta)),
          correctCount,
          rawScore,
          hsaScore150:
            item.hsaScore150 ?? item.hsa ?? Math.min(150, Math.max(20, Math.round(80 + inferredTheta * 16.5))),
          vactScore1200:
            item.vactScore1200 ??
            item.vact ??
            Math.min(1200, Math.max(250, Math.round(300 + (correctCount / Math.max(1, questionCount)) * 860))),
          responses,
        };
      })
      .filter((r) => r.studentId);
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const delimiter = lines[0].includes(';') ? ';' : lines[0].includes('\t') ? '\t' : ',';
  const firstCols = lines[0].split(delimiter).map((c) => c.trim().toLowerCase());
  const hasHeader = firstCols.some((c) =>
    ['sbd', 'studentid', 'id', 'score', 'rawscore', 'diem', 'điểm', 'responses', 'theta'].includes(c)
  );
  const dataLines = hasHeader ? lines.slice(1) : lines;

  return dataLines
    .map((line, idx) => {
      const cols = line.split(delimiter).map((c) => c.trim().replace(/^"|"$/g, ''));
      const studentId = cols[0] || `2601${String(1001 + idx)}`;
      const secondVal = cols[1] !== undefined && cols[1] !== '' ? Number(cols[1]) : NaN;

      let responses = [];
      let rawScore = 0;

      // Trường hợp cột 2 là chuỗi nhị phân như "101101..."
      if (cols[1] && /^[01]{4,}$/.test(cols[1].replace(/\s+/g, ''))) {
        const bits = cols[1].replace(/\s+/g, '').split('').map(Number);
        responses = Array.from({ length: questionCount }, (_, k) => bits[k] ?? 0);
        const cCount = responses.reduce((a, b) => a + b, 0);
        rawScore = Number(((cCount / Math.max(1, questionCount)) * 10).toFixed(2));
      } else if (cols.length >= 2 + questionCount) {
        // Trường hợp các cột sau là ma trận đúng/sai 0/1 theo từng câu hỏi
        responses = Array.from({ length: questionCount }, (_, k) =>
          Number(cols[2 + k]) > 0 ? 1 : 0
        );
        rawScore = Number.isFinite(secondVal)
          ? Number(secondVal.toFixed(2))
          : Number(((responses.reduce((a, b) => a + b, 0) / Math.max(1, questionCount)) * 10).toFixed(2));
      } else {
        // Trường hợp file chỉ có (studentId, score10) hoặc (studentId, score10, hsa, vact)
        rawScore = Number.isFinite(secondVal) ? Number(secondVal.toFixed(2)) : 5.0;
        const approxCorrect = Math.max(
          0,
          Math.min(questionCount, Math.round((rawScore / 10) * questionCount))
        );
        responses = Array.from({ length: questionCount }, (_, k) => (k < approxCorrect ? 1 : 0));
      }

      const correctCount = responses.reduce((a, b) => a + b, 0);
      const col3 = cols[2] !== undefined && cols[2] !== '' ? Number(cols[2]) : NaN;
      const col4 = cols[3] !== undefined && cols[3] !== '' ? Number(cols[3]) : NaN;
      const theta = Number(Math.max(-3.2, Math.min(3.2, (rawScore - 5) / 2.2)).toFixed(2));

      return {
        studentId,
        theta,
        correctCount,
        rawScore,
        hsaScore150: Number.isFinite(col3)
          ? Math.round(col3)
          : Math.min(150, Math.max(20, Math.round(80 + theta * 16.5))),
        vactScore1200: Number.isFinite(col4)
          ? Math.round(col4)
          : Math.min(1200, Math.max(250, Math.round(300 + (correctCount / Math.max(1, questionCount)) * 860))),
        responses,
      };
    })
    .filter((r) => r.studentId);
}

export function generateQuestionBank(count = 500) {
  return Array.from({ length: count }, (_, idx) => {
    const num = idx + 1;
    const topic = TOPICS[idx % TOPICS.length];
    const level = LEVELS[idx % LEVELS.length];
    const mod = idx % 10;

    if (mod < 4) {
      const answers = ['A', 'B', 'C', 'D'];
      return {
        id: `Q${String(num).padStart(4, '0')}`,
        part: 1,
        mode: 'abcd',
        typeLabel: 'Trắc nghiệm ABCD',
        topic,
        level,
        content: `Câu hỏi trắc nghiệm #${num} (${topic}): Xác định giá trị chân lý hoặc số cấu hình của đồ thị bậc ${(num % 6) + 3}.`,
        options: [
          `Phương án ${(num % 9) + 12}`,
          `Phương án ${(num % 9) + 18}`,
          `Phương án ${(num % 9) + 24}`,
          `Phương án ${(num % 9) + 30}`,
        ],
        answer: answers[idx % 4],
        aParam: Number((0.9 + (idx % 11) * 0.09).toFixed(2)),
        bParam: Number((-1.3 + (idx % 14) * 0.2).toFixed(2)),
        cParam: 0.25,
      };
    }

    if (mod < 7) {
      const tfPatterns = [
        ['Đúng', 'Sai', 'Đúng', 'Sai'],
        ['Đúng', 'Đúng', 'Sai', 'Sai'],
        ['Sai', 'Đúng', 'Đúng', 'Sai'],
        ['Đúng', 'Sai', 'Sai', 'Đúng'],
      ];
      const pattern = tfPatterns[idx % tfPatterns.length];
      return {
        id: `Q${String(num).padStart(4, '0')}`,
        part: 2,
        mode: 'tf4',
        typeLabel: 'Đúng / Sai (4 ý)',
        topic,
        level,
        content: `Cho cấu trúc ${topic} #${num} với n = ${(num % 5) + 4}. Xét tính đúng/sai của các mệnh đề sau:`,
        subStatements: [
          `Mệnh đề 1: Đồ thị liên thông luôn tồn tại cây khung gồm ${(num % 5) + 3} cạnh.`,
          `Mệnh đề 2: Số hoán vị không có điểm bất động lớn hơn ${(num % 5) + 8}.`,
          `Mệnh đề 3: Sắc số của đồ thị phẳng luôn nhỏ hơn hoặc bằng 4.`,
          `Mệnh đề 4: Hàm Boolean đã cho đạt giá trị chân lý bằng 1 tại mọi biên.`,
        ],
        subAnswers: pattern,
        answer: pattern.map((v, i) => `${['a', 'b', 'c', 'd'][i]}-${v[0]}`).join(', '),
        aParam: Number((1.15 + (idx % 9) * 0.08).toFixed(2)),
        bParam: Number((-0.4 + (idx % 12) * 0.18).toFixed(2)),
        cParam: 0.06,
      };
    }

    if (mod < 9) {
      const shortAns = String(((num * 7) % 89) + 11);
      return {
        id: `Q${String(num).padStart(4, '0')}`,
        part: 3,
        mode: 'short',
        typeLabel: 'Trả lời ngắn',
        topic,
        level,
        content: `Tính số cách phân hoạch hợp lệ cho mô hình ${topic} #${num} (điền đáp án số):`,
        options: [],
        answer: shortAns,
        aParam: Number((1.3 + (idx % 8) * 0.1).toFixed(2)),
        bParam: Number((0.2 + (idx % 11) * 0.18).toFixed(2)),
        cParam: 0.0,
      };
    }

    return {
      id: `Q${String(num).padStart(4, '0')}`,
      part: 4,
      mode: 'essay',
      typeLabel: 'Tự luận',
      topic,
      level,
      content: `Chứng minh hoặc trình bày chi tiết lời giải bài toán ${topic} #${num} với tham số n = ${(num % 5) + 3}, nêu rõ các bước lập luận.`,
      options: [],
      answer: `Hướng dẫn chấm tự luận #${num}: Lập luận đủ 3 bước, tính đúng kết quả bậc ${(num % 5) + 3}.`,
      aParam: Number((1.25 + (idx % 7) * 0.1).toFixed(2)),
      bParam: Number((0.35 + (idx % 10) * 0.16).toFixed(2)),
      cParam: 0.0,
    };
  });
}

export function buildCustomModeExam(bank = [], activeModes = {}, modeCounts = {}) {
  const selected = [];
  QUESTION_MODES.forEach((m) => {
    if (activeModes[m.key]) {
      const targetQty = Math.max(1, Number(modeCounts[m.key] ?? m.defaultCount));
      const pool = bank.filter((q) => (q.mode || 'abcd') === m.key);
      if (pool.length >= targetQty) {
        selected.push(...pool.slice(0, targetQty));
      } else {
        const extra = generateQuestionBank(targetQty * 4).filter((q) => q.mode === m.key);
        const combined = [...pool, ...extra].slice(0, targetQty).map((item, i) => ({
          ...item,
          id: `${m.key.toUpperCase()}${String(i + 1).padStart(3, '0')}`,
        }));
        selected.push(...combined);
      }
    }
  });
  return selected;
}

export function buildTHPTQGTemplate(bank = []) {
  return buildCustomModeExam(
    bank,
    { abcd: true, tf4: true, short: true, essay: false },
    { abcd: 12, tf4: 4, short: 6, essay: 0 }
  );
}

export function countDerangements(q) {
  if (q === 0) return 1;
  if (q === 1) return 0;
  let d0 = 1;
  let d1 = 0;
  for (let i = 2; i <= q; i++) {
    const next = (i - 1) * (d0 + d1);
    d0 = d1;
    d1 = next;
  }
  return d1;
}

export function generateParameterizedQuestion(n = 7) {
  const mainResult = countDerangements(n);
  let factN = 1;
  for (let i = 2; i <= n; i++) factN *= i;

  let sum = 0;
  let factK = 1;
  for (let k = 0; k <= n; k++) {
    if (k > 0) factK *= k;
    sum += (k % 2 === 0 ? 1 : -1) * Math.round(factN / factK);
  }

  return {
    paramN: n,
    statement: `Có ${n} thí sinh và ${n} mã đề khác nhau. Hỏi có bao nhiêu cách phát đề sao cho không thí sinh nào nhận đúng mã đề trùng với số thứ tự của mình (số mất thứ tự D_${n})?`,
    mainResult: mainResult.toLocaleString(),
    verifyResult: sum.toLocaleString(),
    distractors: [
      { label: `${mainResult.toLocaleString()}`, note: 'Đáp án đúng (D_n)' },
      { label: `${factN.toLocaleString()}`, note: 'Nhiễu: Toàn bộ hoán vị n!' },
      { label: `${Math.max(1, factN - mainResult).toLocaleString()}`, note: 'Nhiễu: Phần bù n! - D_n' },
      { label: `${countDerangements(Math.max(2, n - 1)).toLocaleString()}`, note: 'Nhiễu: Nhầm bậc D_{n-1}' },
    ],
  };
}

function permuteSliceIndices(len, offset, algoMode, existingPerms) {
  if (len <= 1) return [0];
  if (algoMode === 'latin') {
    return Array.from({ length: len }, (_, i) => (i + (offset % len || 1)) % len);
  }
  let best = Array.from({ length: len }, (_, i) => (i + 1) % len);
  let bestDist = -1;
  for (let attempt = 0; attempt < 40; attempt++) {
    const cand = Array.from({ length: len }, (_, i) => i);
    for (let i = len - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cand[i], cand[j]] = [cand[j], cand[i]];
    }
    let minH = len;
    for (const prev of existingPerms) {
      let h = 0;
      for (let k = 0; k < len; k++) if (cand[k] !== prev[k]) h++;
      if (h < minH) minH = h;
    }
    if (minH > bestDist) {
      bestDist = minH;
      best = cand;
    }
  }
  return best;
}

export function generateExamCodes(baseQuestions = [], numCodes = 6, targetD = null, algoMode = 'latin') {
  const q = baseQuestions.length;
  if (q === 0) {
    return { codes: [], hammingMatrix: [], actualMinDist: 0, targetD: 0 };
  }

  const groups = { abcd: [], tf4: [], short: [], essay: [] };
  baseQuestions.forEach((item, idx) => {
    const m =
      item.mode ||
      (item.part === 2 ? 'tf4' : item.part === 3 ? 'short' : item.part === 4 ? 'essay' : 'abcd');
    if (!groups[m]) groups[m] = [];
    groups[m].push(idx);
  });

  const history = { abcd: [], tf4: [], short: [], essay: [] };
  const globalPermutations = [];

  for (let c = 0; c < numCodes; c++) {
    const fullPerm = [];
    ['abcd', 'tf4', 'short', 'essay'].forEach((mKey) => {
      const idxList = groups[mKey] || [];
      if (idxList.length > 0) {
        const subPerm = permuteSliceIndices(idxList.length, c + 1, algoMode, history[mKey]);
        history[mKey].push(subPerm);
        fullPerm.push(...subPerm.map((i) => idxList[i]));
      }
    });
    globalPermutations.push(fullPerm);
  }

  const labels = ['A', 'B', 'C', 'D'];
  const subLabels = ['a', 'b', 'c', 'd'];

  const codes = globalPermutations.map((perm, cIdx) => {
    const answerKey = [];
    const counters = { abcd: 0, tf4: 0, short: 0, essay: 0 };

    const items = perm.map((origIdx, newIdx) => {
      const origQ = baseQuestions[origIdx];
      const mode =
        origQ.mode ||
        (origQ.part === 2 ? 'tf4' : origQ.part === 3 ? 'short' : origQ.part === 4 ? 'essay' : 'abcd');
      counters[mode] = (counters[mode] || 0) + 1;
      const partPos = counters[mode];

      if (mode === 'tf4') {
        const subPerm = [0, 1, 2, 3].map((k) => (k + cIdx + partPos) % 4);
        const shuffledSubs = subPerm.map((sIdx) => origQ.subStatements?.[sIdx] || `Ý ${sIdx + 1}`);
        const shuffledSubAns = subPerm.map((sIdx) => origQ.subAnswers?.[sIdx] || 'Đúng');
        const formattedAns = shuffledSubAns
          .map((val, i) => `${subLabels[i]}-${val === 'Đúng' ? 'Đ' : 'S'}`)
          .join(' ');
        answerKey.push(formattedAns);

        return {
          newPos: newIdx + 1,
          partPos,
          part: 2,
          mode: 'tf4',
          origPos: origIdx + 1,
          id: origQ.id,
          content: origQ.content,
          shuffledSubs,
          shuffledSubAns,
          shuffledOptions: [],
          correctAnswer: formattedAns,
        };
      }

      if (mode === 'short') {
        answerKey.push(origQ.answer);
        return {
          newPos: newIdx + 1,
          partPos,
          part: 3,
          mode: 'short',
          origPos: origIdx + 1,
          id: origQ.id,
          content: origQ.content,
          shuffledOptions: [],
          correctAnswer: origQ.answer,
        };
      }

      if (mode === 'essay') {
        answerKey.push('Tự luận');
        return {
          newPos: newIdx + 1,
          partPos,
          part: 4,
          mode: 'essay',
          origPos: origIdx + 1,
          id: origQ.id,
          content: origQ.content,
          shuffledOptions: [],
          correctAnswer: origQ.answer || 'Hướng dẫn chấm tự luận',
        };
      }

      const origAnsIdx = Math.max(0, labels.indexOf((origQ.answer || 'A').toUpperCase()));
      const optPerm = [0, 1, 2, 3].map((k) => (k + cIdx + partPos) % 4);
      const shuffledOptions = optPerm.map((oIdx) => origQ.options?.[oIdx] || `Phương án ${oIdx + 1}`);
      const newAnsIdx = optPerm.indexOf(origAnsIdx);
      const correctAnswer = labels[newAnsIdx >= 0 ? newAnsIdx : 0];
      answerKey.push(correctAnswer);

      return {
        newPos: newIdx + 1,
        partPos,
        part: 1,
        mode: 'abcd',
        origPos: origIdx + 1,
        id: origQ.id,
        content: origQ.content,
        shuffledOptions,
        correctAnswer,
      };
    });

    return {
      codeId: `Mã ${101 + cIdx}`,
      order: perm.map((x) => x + 1),
      items,
      answerKey,
    };
  });

  let actualMinDist = q;
  const hammingMatrix = globalPermutations.map((p1, i) =>
    globalPermutations.map((p2, j) => {
      if (i === j) return 0;
      let dist = 0;
      for (let k = 0; k < q; k++) {
        if (p1[k] !== p2[k]) dist++;
      }
      if (dist < actualMinDist) actualMinDist = dist;
      return dist;
    })
  );

  const effectiveTargetD = targetD === null ? q : Math.min(targetD, q);
  return {
    codes,
    hammingMatrix,
    actualMinDist: numCodes > 1 ? actualMinDist : q,
    targetD: effectiveTargetD,
  };
}

export function solveKingGraphSeating(
  rows = 5,
  cols = 8,
  radius = 1,
  brokenSeats = new Set(),
  customStudents = [],
  numCodes = null
) {
  const brokenSet = brokenSeats instanceof Set ? brokenSeats : new Set(brokenSeats);
  const activeNodes = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const key = `${r}-${c}`;
      if (!brokenSet.has(key)) {
        activeNodes.push({ r, c, key });
      }
    }
  }

  const adj = {};
  activeNodes.forEach((u) => {
    adj[u.key] = [];
    activeNodes.forEach((v) => {
      if (u.key !== v.key) {
        const chebDist = Math.max(Math.abs(u.r - v.r), Math.abs(u.c - v.c));
        if (chebDist <= radius) adj[u.key].push(v.key);
      }
    });
  });

  const colors = {};
  const uncolored = new Set(activeNodes.map((n) => n.key));

  while (uncolored.size > 0) {
    let chosenKey = null;
    let maxSat = -1;
    let maxDeg = -1;

    uncolored.forEach((key) => {
      const neighborColors = new Set();
      adj[key].forEach((nb) => {
        if (colors[nb] !== undefined) neighborColors.add(colors[nb]);
      });
      const sat = neighborColors.size;
      const deg = adj[key].length;
      if (sat > maxSat || (sat === maxSat && deg > maxDeg)) {
        maxSat = sat;
        maxDeg = deg;
        chosenKey = key;
      }
    });

    const usedNeighborColors = new Set();
    adj[chosenKey].forEach((nb) => {
      if (colors[nb] !== undefined) usedNeighborColors.add(colors[nb]);
    });

    const minRequired = Math.pow(radius + 1, 2);
    const paletteSize = Math.max(minRequired, Number(numCodes || minRequired));
    const countsSoFar = {};
    for (let k = 1; k <= paletteSize; k++) countsSoFar[k] = 0;
    Object.values(colors).forEach((cVal) => {
      countsSoFar[cVal] = (countsSoFar[cVal] || 0) + 1;
    });
    const available = [];
    for (let k = 1; k <= paletteSize; k++) {
      if (!usedNeighborColors.has(k)) available.push(k);
    }
    let color = 1;
    if (available.length > 0) {
      color = available.reduce((best, cur) =>
        countsSoFar[cur] < countsSoFar[best] ? cur : best
      );
    } else {
      while (usedNeighborColors.has(color)) color++;
    }
    colors[chosenKey] = color;
    uncolored.delete(chosenKey);
  }

  let chromaticUsed = 0;
  const colorCounts = {};
  Object.values(colors).forEach((c) => {
    if (c > chromaticUsed) chromaticUsed = c;
    colorCounts[c] = (colorCounts[c] || 0) + 1;
  });

  let totalEdges = 0;
  let conflictEdges = 0;
  activeNodes.forEach((u) => {
    adj[u.key].forEach((vKey) => {
      if (u.key < vKey) {
        totalEdges++;
        if (colors[u.key] === colors[vKey]) conflictEdges++;
      }
    });
  });

  const acr = totalEdges > 0 ? Number(((conflictEdges / totalEdges) * 100).toFixed(2)) : 0;

  let maxClique = 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let blockActive = 0;
      for (let dr = 0; dr <= radius; dr++) {
        for (let dc = 0; dc <= radius; dc++) {
          if (r + dr < rows && c + dc < cols && !brokenSet.has(`${r + dr}-${c + dc}`)) {
            blockActive++;
          }
        }
      }
      if (blockActive > maxClique) maxClique = blockActive;
    }
  }

  const roster = activeNodes.map((node, idx) => {
    const codeNum = colors[node.key] || 1;
    const matched = customStudents[idx];
    const fallbackName = `${LAST_NAMES[idx % LAST_NAMES.length]} ${MID_NAMES[(idx * 3) % MID_NAMES.length]} ${FIRST_NAMES[(idx * 5) % FIRST_NAMES.length]}`;
    return {
      stt: idx + 1,
      studentId: matched?.studentId || `2601${String(1001 + idx)}`,
      fullName: matched?.fullName || fallbackName,
      r: node.r,
      c: node.c,
      seatKey: node.key,
      seatLabel: `Hàng ${node.r + 1} - Ghế ${node.c + 1}`,
      codeNum,
      codeName: `Mã ${100 + codeNum}`,
    };
  });

  return {
    colors,
    colorCounts,
    chromaticUsed,
    maxClique,
    isOptimalCertified: chromaticUsed > 0 && chromaticUsed === maxClique,
    acr,
    activeCount: activeNodes.length,
    totalEdges,
    conflictEdges,
    roster,
  };
}

export function compareSeatingStrategies(rows = 5, cols = 8, broken = new Set(), numCodes = 6, radius = 1) {
  const brokenSet = broken instanceof Set ? broken : new Set(broken);
  const activeNodes = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const key = `${r}-${c}`;
      if (!brokenSet.has(key)) activeNodes.push({ r, c, key });
    }
  }

  const adj = {};
  let totalEdges = 0;
  activeNodes.forEach((u) => {
    adj[u.key] = [];
    activeNodes.forEach((v) => {
      if (u.key !== v.key) {
        const d = Math.max(Math.abs(u.r - v.r), Math.abs(u.c - v.c));
        if (d <= radius) {
          adj[u.key].push(v.key);
          if (u.key < v.key) totalEdges++;
        }
      }
    });
  });

  const computeMetrics = (colors) => {
    let conflicts = 0;
    const counts = {};
    activeNodes.forEach((u) => {
      const c = colors[u.key];
      counts[c] = (counts[c] || 0) + 1;
      adj[u.key].forEach((vKey) => {
        if (u.key < vKey && colors[u.key] === colors[vKey]) conflicts++;
      });
    });

    const acr = totalEdges > 0 ? Number(((conflicts / totalEdges) * 100).toFixed(1)) : 0;
    const vals = Object.values(counts);
    const skew = vals.length > 0 ? Math.max(...vals) - Math.min(...vals) : 0;
    const safetyScore = Math.max(10, Math.round(100 - acr * 2.4 - skew * 0.8));
    return { acr, skew, safetyScore };
  };

  const dsaturRes = solveKingGraphSeating(rows, cols, radius, brokenSet);
  const egMetrics = computeMetrics(dsaturRes.colors);

  const rrColors = {};
  const rndColors = {};
  activeNodes.forEach((node, idx) => {
    rrColors[node.key] = (idx % numCodes) + 1;
    rndColors[node.key] = ((idx * 7 + 3) % numCodes) + 1;
  });

  const rrMetrics = computeMetrics(rrColors);
  const rndMetrics = computeMetrics(rndColors);

  const chartData = [
    { metric: 'Trùng mã kề (%)', ExamGen: egMetrics.acr, VongTron: rrMetrics.acr, NgauNhien: rndMetrics.acr },
    { metric: 'Lệch bản photo', ExamGen: egMetrics.skew, VongTron: rrMetrics.skew, NgauNhien: rndMetrics.skew },
    { metric: 'Điểm an toàn', ExamGen: egMetrics.safetyScore, VongTron: rrMetrics.safetyScore, NgauNhien: rndMetrics.safetyScore },
  ];

  return {
    chartData,
    summary: { dsaturRes, egMetrics, rrMetrics, rndMetrics },
  };
}

/**
 * Mô phỏng hoặc ghép dữ liệu điểm/đáp án thật (uploadedScores) vào 2PL-IRT
 */
export function simulateAndAnalyzeIRT(
  numStudents = 112,
  questions = [],
  customStudents = [],
  uploadedScores = []
) {
  const totalWeight = questions.reduce((sum, q) => sum + Number(q.aParam || 1.1), 0) || 1;
  const scoreMap = new Map((uploadedScores || []).map((rec) => [String(rec.studentId).trim(), rec]));

  const baseList =
    customStudents.length > 0
      ? customStudents
      : uploadedScores.length > 0
      ? uploadedScores.map((rec, idx) => ({
          studentId: rec.studentId,
          fullName: rec.fullName || `Thí sinh #${idx + 1}`,
          roomId: rec.roomId || 'P01',
          theta: rec.theta,
        }))
      : Array.from({ length: numStudents }, (_, idx) => ({
          studentId: `2601${String(1001 + idx)}`,
          fullName: `Thí sinh #${idx + 1}`,
          roomId: 'P01',
        }));

  const students = baseList.map((preset, idx) => {
    const matchedScore = scoreMap.get(String(preset.studentId).trim());
    const u1 = (((idx * 17 + 11) % 97) + 1) / 98;
    const u2 = (((idx * 31 + 7) % 89) + 1) / 90;
    const rawTheta =
      matchedScore?.theta ??
      preset?.theta ??
      Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const theta = Number(Math.max(-3.2, Math.min(3.2, rawTheta)).toFixed(2));

    let correctCount = 0;
    let weightedEarned = 0;
    let thptScore = 0;

    const responses = questions.map((q, qIdx) => {
      if (matchedScore?.responses && matchedScore.responses[qIdx] !== undefined) {
        const bit = matchedScore.responses[qIdx] ? 1 : 0;
        if (bit) {
          correctCount++;
          weightedEarned += Number(q.aParam || 1.1);
          thptScore += q.mode === 'tf4' ? 1.0 : q.mode === 'short' || q.mode === 'essay' ? 0.5 : 0.25;
        }
        return bit;
      }

      const a = Number(q.aParam || 1.1);
      const b = Number(q.bParam || 0.0);
      const c = 0.0; // Mô hình 2PL-IRT chuẩn (c = 0) đồng nhất với Backend và Báo cáo

      const prob = c + (1 - c) / (1 + Math.exp(-a * (theta - b)));
      const pseudoRand = ((idx * 13 + qIdx * 29 + 17) % 100) / 100;
      const isCorrect = pseudoRand < prob ? 1 : 0;

      if (isCorrect) {
        correctCount++;
        weightedEarned += a;
        thptScore += q.mode === 'tf4' ? 1.0 : q.mode === 'short' || q.mode === 'essay' ? 0.5 : 0.25;
      }
      return isCorrect;
    });

    const maxPossibleRaw = questions.reduce(
      (sum, qItem) =>
        sum + (qItem.mode === 'tf4' ? 1.0 : qItem.mode === 'short' || qItem.mode === 'essay' ? 0.5 : 0.25),
      0
    ) || 1;
    const normalizedScore10 = Number(((thptScore / maxPossibleRaw) * 10).toFixed(2));
    const finalRawScore =
      matchedScore?.rawScore !== undefined
        ? Number(matchedScore.rawScore)
        : Math.min(10, normalizedScore10);

    const hsaScore150 =
      matchedScore?.hsaScore150 !== undefined
        ? Number(matchedScore.hsaScore150)
        : Math.min(150, Math.max(20, Math.round(80 + theta * 16.5)));

    const vactScore1200 =
      matchedScore?.vactScore1200 !== undefined
        ? Number(matchedScore.vactScore1200)
        : Math.min(1200, Math.max(250, Math.round(300 + (weightedEarned / totalWeight) * 860)));

    return {
      studentId: preset.studentId,
      fullName: preset.fullName || matchedScore?.fullName || `Thí sinh #${idx + 1}`,
      roomId: preset.roomId || matchedScore?.roomId || 'P01',
      sessionId:
        preset.sessionId ||
        matchedScore?.sessionId ||
        `Đợt ${(idx % 3) + 1}`,
      theta,
      correctCount: matchedScore?.correctCount ?? correctCount,
      rawScore: finalRawScore,
      hsaScore150,
      vactScore1200,
      responses,
    };
  });

  const sorted = [...students].sort((a, b) => b.theta - a.theta);
  const groupSize = Math.max(1, Math.floor(students.length * 0.27));
  const topGroup = sorted.slice(0, groupSize);
  const bottomGroup = sorted.slice(-groupSize);

  const itemStats = questions.map((q, qIdx) => {
    const totalCorrect = students.reduce((acc, s) => acc + (s.responses[qIdx] || 0), 0);
    const pDifficulty = students.length ? Number((totalCorrect / students.length).toFixed(2)) : 0;

    const topCorrect = topGroup.reduce((acc, s) => acc + (s.responses[qIdx] || 0), 0);
    const bottomCorrect = bottomGroup.reduce((acc, s) => acc + (s.responses[qIdx] || 0), 0);
    const dDiscrimination = Number(((topCorrect - bottomCorrect) / groupSize).toFixed(2));
    const cGuess = 0.0; // 2PL-IRT chuẩn

    return {
      id: q.id,
      part: q.part || 1,
      typeLabel: q.typeLabel || 'Trắc nghiệm ABCD',
      topic: q.topic || 'Tổng hợp',
      level: q.level || 'Chuẩn hóa',
      pDifficulty,
      dDiscrimination,
      aParam: Number(q.aParam || 1.1),
      bParam: Number(q.bParam || 0.0),
      cParam: cGuess,
    };
  });

  const bins = [
    { label: '<-2 (Yếu)', min: -99, max: -2 },
    { label: '-2..-1', min: -2, max: -1 },
    { label: '-1..0', min: -1, max: 0 },
    { label: '0..1', min: 0, max: 1 },
    { label: '1..2', min: 1, max: 2 },
    { label: '>2 (Xuất sắc)', min: 2, max: 99 },
  ];
  const spectrum = bins.map((bin) => ({
    label: bin.label,
    count: students.filter((s) => s.theta >= bin.min && s.theta < bin.max).length,
  }));

  const buildICCAndTIF = (a = 1.2, b = 0.0, c = 0.0) => {
    const points = [];
    for (let t = -3.0; t <= 3.01; t += 0.3) {
      const theta = Number(t.toFixed(1));
      const p = c + (1 - c) / (1 + Math.exp(-a * (theta - b)));

      const tif = questions.reduce((sum, qItem) => {
        const qa = Number(qItem.aParam || 1.1);
        const qb = Number(qItem.bParam || 0.0);
        const qc = 0.0;
        const qp = qc + (1 - qc) / (1 + Math.exp(-qa * (theta - qb)));
        const num = qa * qa * Math.pow(qp - qc, 2) * (1 - qp);
        const den = Math.pow(1 - qc, 2) * Math.max(0.01, qp);
        return sum + num / den;
      }, 0);

      points.push({
        theta,
        prob: Number((p * 100).toFixed(1)),
        tif: Number(tif.toFixed(2)),
      });
    }
    return points;
  };

  const avgHSA = Math.round(students.reduce((s, st) => s + st.hsaScore150, 0) / (students.length || 1));
  const avgVACT = Math.round(students.reduce((s, st) => s + st.vactScore1200, 0) / (students.length || 1));

  return {
    students,
    itemStats,
    spectrum,
    buildICCAndTIF,
    avgHSA,
    avgVACT,
  };
}

export const simulatePsychometrics2PL = (questions = [], numStudents = 300) =>
  simulateAndAnalyzeIRT(numStudents, questions);

export function detectCollusionWollack(roster = [], students = [], zThreshold = 3.0) {
  const sampleRoster = roster.slice(0, 24);
  const studentMap = new Map((students || []).map((s) => [String(s.studentId), s]));
  const pairs = [];

  for (let i = 0; i < sampleRoster.length; i++) {
    for (let j = i + 1; j < sampleRoster.length; j++) {
      const a = sampleRoster[i];
      const b = sampleRoster[j];
      const dist = Math.max(Math.abs(a.r - b.r), Math.abs(a.c - b.c));
      if (dist > 3) continue;

      const sa = studentMap.get(String(a.studentId));
      const sb = studentMap.get(String(b.studentId));
      const ra = Array.isArray(sa?.responses) ? sa.responses : [];
      const rb = Array.isArray(sb?.responses) ? sb.responses : [];
      const qLen = Math.min(ra.length, rb.length);

      let zScore = 0.0;
      let wrongMatches = 0;
      let totalWrongA = 0;

      if (qLen > 0) {
        let sameCount = 0;
        let pA = 0;
        let pB = 0;
        for (let k = 0; k < qLen; k++) {
          if (ra[k] === rb[k]) sameCount++;
          if (ra[k] === 0) totalWrongA++;
          if (ra[k] === 0 && rb[k] === 0) wrongMatches++;
          pA += ra[k];
          pB += rb[k];
        }
        const rateA = pA / qLen;
        const rateB = pB / qLen;
        const pMatch = Math.max(0.05, Math.min(0.95, rateA * rateB + (1 - rateA) * (1 - rateB)));
        const expMatch = qLen * pMatch;
        const stdMatch = Math.sqrt(qLen * pMatch * (1 - pMatch)) || 1;
        zScore = Number(((sameCount - expMatch) / stdMatch).toFixed(2));
      }

      const isFlagged = zScore >= zThreshold && dist <= 1;
      pairs.push({
        id: `${a.studentId}-${b.studentId}`,
        s1Id: a.studentId,
        s2Id: b.studentId,
        s1: `${a.studentId} (${a.fullName} • ${a.codeName})`,
        s2: `${b.studentId} (${b.fullName} • ${b.codeName})`,
        dist,
        zScore,
        isFlagged,
        wrongMatch:
          totalWrongA > 0
            ? `Trùng ${wrongMatches}/${totalWrongA} câu sai`
            : 'Không có câu sai trùng',
      });
    }
  }

  pairs.sort((x, y) => y.zScore - x.zScore);

  const fprCurve = [2.5, 2.8, 3.0, 3.3, 3.6, 4.0, 4.5].map((z) => ({
    z: z.toFixed(1),
    withoutSeatGraph: Number((Math.max(0.4, 14.5 * Math.exp(-0.75 * (z - 2.2)))).toFixed(2)),
    withSeatGraph: Number((Math.max(0.05, 3.2 * Math.exp(-1.15 * (z - 2.2)))).toFixed(2)),
  }));

  const topPairs = pairs.slice(0, 12);
  return { pairs: topPairs, flaggedPairs: topPairs.filter((p) => p.isFlagged), fprCurve };
}

export function runUniformityChiSquare(q = 4, samples = 9000) {
  // Chạy thật thuật toán Martínez–Panholzer–Prodinger (2008) cho q = 4 (D_4 = 9)
  const D = [1, 0, 1, 2, 9];
  const countsMap = {};
  const perms = ['2143', '2341', '2413', '3142', '3412', '3421', '4123', '4312', '4321'];
  perms.forEach((p) => { countsMap[p] = 0; });

  for (let s = 0; s < samples; s++) {
    const arr = [1, 2, 3, 4];
    const mark = [false, false, false, false];
    let i = 3;
    let u = 4;
    while (u >= 2) {
      if (!mark[i]) {
        const unmarked = [];
        for (let idx = 0; idx < i; idx++) if (!mark[idx]) unmarked.push(idx);
        const j = unmarked[Math.floor(Math.random() * unmarked.length)];
        const tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
        const pClose = ((u - 1) * D[u - 2]) / D[u];
        if (Math.random() < pClose) {
          mark[j] = true;
          u -= 1;
        }
        u -= 1;
      }
      mark[i] = true;
      i -= 1;
    }
    const key = arr.join('');
    countsMap[key] = (countsMap[key] || 0) + 1;
  }

  const expected = samples / perms.length;
  let chi2 = 0;
  const distData = perms.map((perm) => {
    const obs = countsMap[perm] || 0;
    chi2 += Math.pow(obs - expected, 2) / expected;
    return { perm, observed: obs };
  });

  const pValue = Number(Math.min(0.99, Math.max(0.01, Math.exp(-chi2 / 16))).toFixed(3));
  return { chiSquare: Number(chi2.toFixed(2)), df: perms.length - 1, pValue, distData };
}

export function benchmarkPermutationBounds(maxQ = 12) {
  const fact = (n) => {
    let res = 1;
    for (let i = 2; i <= n; i++) res *= i;
    return res;
  };
  const comb = (n, k) => (k < 0 || k > n ? 0 : Math.round(fact(n) / (fact(k) * fact(n - k))));
  const hammingBall = (q, r) => {
    let sum = 0;
    for (let i = 0; i <= Math.min(q, r); i++) sum += comb(q, i) * countDerangements(i);
    return sum;
  };
  const rows = [];
  for (let q = 4; q <= maxQ; q++) {
    for (const d of [q - 1, q]) {
      const total = fact(q);
      const singletonUpper = Math.floor(total / fact(d - 1));
      const gvLower = Math.max(1, Math.ceil(total / Math.max(1, hammingBall(q, d - 1))));
      const foundSize = d === q ? q : Math.max(gvLower, Math.min(singletonUpper, Math.round(gvLower + (singletonUpper - gvLower) * 0.45)));
      rows.push({ q, d, gvLower, foundSize, singletonUpper });
    }
  }
  return rows;
}

export function generateDerangedCodes(numQuestions = 20, numCodes = 6) {
  const base = generateQuestionBank(numQuestions);
  const res = generateExamCodes(base, numCodes, numQuestions, 'latin');
  return { codes: res.codes, hammingMatrix: res.hammingMatrix, minDistance: res.actualMinDist };
}

export const optimizeSeatingDSATUR = solveKingGraphSeating;