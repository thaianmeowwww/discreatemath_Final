import { sampleKeys } from '../data/sampleKeys.js';
import { parseDelimited } from '../utils/csv.js';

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
export function parseStudentListFile(rawText = '', defaultRoomId = 'P01', requireId = false) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    const arr = Array.isArray(parsed) ? parsed : parsed.students || [];
    const students = arr
      .map((item, idx) => ({
        studentId: String(item.student_id ?? item.studentId ?? item.sbd ?? item.id ?? (requireId ? '' : `2601${String(1001 + idx)}`)).trim(),
        fullName: String(item.full_name || item.fullName || item.ho_ten || item.name || `Thí sinh ${idx + 1}`).trim(),
        roomId: String(item.room_id || item.roomId || item.phong || item.room || defaultRoomId).trim() || defaultRoomId,
        theta:
          item.theta !== undefined && item.theta !== ''
            ? Number(item.theta)
            : item.nang_luc !== undefined && item.nang_luc !== ''
            ? Number(item.nang_luc)
            : undefined,
      }));
    return validateStudentIds(students, requireId);
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const delimiter = lines[0].includes(';') ? ';' : lines[0].includes('\t') ? '\t' : ',';
  const [firstRow, ...rest] = parseDelimited(trimmed, delimiter);
  if (!firstRow) return [];
  const firstCols = firstRow.map(c => c.toLowerCase());
  const idAliases = ['sbd', 'student_id', 'studentid', 'id', 'ma', 'mã', 'ma_thi_sinh'];
  const hasHeader =
    firstCols.some(c => idAliases.includes(c) || ['ho_ten', 'hoten', 'name', 'full_name'].includes(c));

  const dataRows = hasHeader ? rest : [firstRow, ...rest];
  const fields = (...aliases) => firstCols.findIndex(c => aliases.includes(c));

  const students = dataRows
    .map((cols, idx) => {
      const studentId = cols[hasHeader ? fields(...idAliases) : 0] || (requireId ? '' : `2601${String(1001 + idx)}`);
      const fullName = cols[hasHeader ? fields('hoten', 'ho_ten', 'full_name', 'fullname', 'name') : 1] || `Thí sinh ${idx + 1}`;
      const roomId = cols[hasHeader ? fields('room_id', 'roomid', 'room', 'phong', 'phòng') : 2] || defaultRoomId;
      const theta = cols[hasHeader ? fields('theta', 'nang_luc') : 3];
      const rawTheta = theta ? Number(theta) : undefined;

      return {
        studentId,
        fullName,
        roomId,
        theta: Number.isFinite(rawTheta) ? rawTheta : undefined,
      };
    });
  return validateStudentIds(students, requireId);
}

function validateStudentIds(students, requireId) {
  if (!requireId) return students.filter(s => s.studentId);
  const ids = new Set();
  for (const [index, student] of students.entries()) {
    if (!student.studentId || ids.has(student.studentId)) throw Error('Thiếu hoặc trùng SBD ở bản ghi ' + (index + 1));
    ids.add(student.studentId);
  }
  return students;
}

// Khóa mẫu đi kèm data/sample_keys.csv. Các đề đã sinh được chấm theo exam_id trên API.
export function parseScoresOrResponsesFile(rawText = '', questionCount = 20) {
  const text = rawText.trim();
  if (!text) return [];
  let records;
  if (/^[{[]/.test(text)) {
    const parsed = JSON.parse(text);
    records = Array.isArray(parsed) ? parsed : parsed.scores ?? parsed.records;
  } else {
    const header = text.split(/\r?\n/, 1)[0];
    const [names, ...lines] = parseDelimited(text, header.includes(';') ? ';' : header.includes('\t') ? '\t' : ',');
    if (new Set(names).size !== names.length) throw Error('Trùng tên cột');
    records = lines.map((cells, index) => {
      if (cells.length !== names.length) throw Error('Số cột không hợp lệ ở dòng ' + (index + 2));
      return Object.fromEntries(names.map((name, i) => [name, cells[i]]));
    });
  }
  if (!Array.isArray(records)) throw Error('Danh sách điểm không hợp lệ');
  const seen = new Set();
  return records.map((row, i) => {
    const studentId = String(row.student_id ?? row.studentId ?? row.sbd ?? row.SBD ?? row.id ?? '').trim();
    if (!studentId || seen.has(studentId)) throw Error('Thiếu hoặc trùng SBD ở bản ghi ' + (i + 1));
    seen.add(studentId);
    const student = { studentId, roomId: row.room_id || row.roomId, fullName: row.fullName || row.ho_ten };
    const columns = Object.keys(row).filter(k => /^q\d+$/i.test(k)).sort((a,b) => a.slice(1) - b.slice(1));
    if (columns.some((k,j) => k.toLowerCase() !== 'q' + (j + 1))) throw Error('Thiếu cột câu hỏi');
    const data = row.responses ?? row.binary_responses ?? columns.map(k => row[k]);
    const values = typeof data === 'string' ? Array.from(data) : data;
    const score = row.rawScore ?? row.score10 ?? row.score ?? row.diem;
    if (!columns.length && row.responses == null && row.binary_responses == null && String(score ?? '').trim() && Number(score) >= 0 && Number(score) <= 10) {
      return { ...student, rawScore: Number(score) };
    }
    if (!Array.isArray(values) || values.length !== questionCount) throw Error('Thiếu hoặc thừa câu trả lời của ' + studentId);
    let responses;
    if (values.every(x => [0,1,'0','1'].includes(x))) {
      responses = values.map(Number);
    } else {
      const key = row.theta_true != null && row.student_id && row.room_id && sampleKeys[row.exam_code];
      if (!key || key.length !== questionCount || !values.every(x => /^[ABCD]$/.test(x))) {
        throw Error('Đáp án hoặc mã đề không hợp lệ của ' + studentId);
      }
      Object.assign(student, { answers: values, key: Array.from(key), examCode: row.exam_code });
      responses = values.map((x,j) => Number(x === key[j]));
    }
    const correctCount = responses.reduce((sum, bit) => sum + bit, 0);
    return { ...student, responses, correctCount, rawScore: 10 * correctCount / questionCount };
  });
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
  if (!Number.isInteger(n) || n < 3 || n > 12) {
    throw new RangeError('Tham số n phải là số nguyên trong đoạn 3–12.');
  }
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
    statement: `${n} thí sinh và ${n} mã đề khác nhau. Hỏi có bao nhiêu cách phát đề sao cho không thí sinh nào nhận đúng mã đề trùng với số thứ tự của mình (số mất thứ tự D_${n})?`,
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
    return Array.from({ length: len }, (_, i) => (i + (offset % len)) % len);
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

  const effectiveTargetD = targetD ?? q;
  if (actualMinDist < effectiveTargetD || actualMinDist === 0 || !codes.length) {
    return { feasible: false, codes: [], hammingMatrix: [], actualMinDist, targetD: effectiveTargetD,
      error: 'Không thể sinh bộ đề này với d = ' + effectiveTargetD + '. Khoảng cách đạt được là ' + actualMinDist + '. Hãy giảm số mã hoặc d.' };
  }
  return {
    codes,
    hammingMatrix,
    actualMinDist: numCodes > 1 ? actualMinDist : q,
    targetD: effectiveTargetD,
  };
}

export function largestSeatClique(rows, cols, brokenSet, radius) {
  let maxClique = 0;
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

  return maxClique;
}

// Xét các tọa độ trong bán kính, theo thứ tự hàng/cột như khi duyệt toàn bộ ghế.
function buildSeatAdjacency(rows, cols, radius, activeNodes) {
  const adjacency = Object.fromEntries(activeNodes.map(({ key }) => [key, []]));
  for (const { r, c, key } of activeNodes) {
    for (let row = Math.max(0, r - radius); row <= Math.min(rows - 1, r + radius); row++) {
      for (let col = Math.max(0, c - radius); col <= Math.min(cols - 1, c + radius); col++) {
        const neighbor = `${row}-${col}`;
        if (neighbor !== key && Object.hasOwn(adjacency, neighbor)) {
          adjacency[key].push(neighbor);
        }
      }
    }
  }
  return adjacency;
}

export function solveKingGraphSeating(
  rows = 5,
  cols = 8,
  radius = 1,
  brokenSeats = new Set(),
  customStudents = [],
  numCodes = null,
  plan = null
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

  const adj = buildSeatAdjacency(rows, cols, radius, activeNodes);

  const side = radius + 1;
  const paletteSize = numCodes ?? side ** 2;
  const maxClique = plan?.lower_bound_clique ?? largestSeatClique(rows, cols, brokenSet, radius);
  let colors = { ...plan?.seat_assignments };
  const uncolored = new Set(activeNodes.map((n) => n.key));

  while (!plan && uncolored.size > 0) {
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

    const countsSoFar = {};
    for (let k = 1; k <= paletteSize; k++) countsSoFar[k] = 0;
    Object.values(colors).forEach((cVal) => {
      countsSoFar[cVal] = (countsSoFar[cVal] || 0) + 1;
    });
    const available = [];
    for (let k = 1; k <= paletteSize; k++) {
      if (!usedNeighborColors.has(k)) available.push(k);
    }
    if (!available.length) break;
    colors[chosenKey] = available.reduce((best, cur) =>
      countsSoFar[cur] < countsSoFar[best] ? cur : best
    );
    uncolored.delete(chosenKey);
  }

  // Rotating each band preserves the King graph constraints and can balance odd rooms.
  if (!plan && paletteSize >= side ** 2) {
    const skew = assignment => {
      if (Object.keys(assignment).length !== activeNodes.length) return Infinity;
      const counts = Array(paletteSize).fill(0);
      for (const c of Object.values(assignment)) counts[c - 1]++;
      return Math.max(...counts) - Math.min(...counts);
    };
    for (const transpose of [false, true]) {
      const candidate = {};
      for (const { r, c, key } of activeNodes) {
        const [x, y, height] = transpose ? [c, r, cols] : [r, c, rows];
        candidate[key] = 1 + (y % side) * side + (x + Math.floor(y / side) * height) % side;
      }
      if (skew(candidate) < skew(colors)) colors = candidate;
    }
  }
  if (activeNodes.some(({key}) => !Number.isInteger(colors[key]) || colors[key] < 1 || colors[key] > paletteSize)) {
    const error = paletteSize < maxClique
      ? 'Cần ít nhất ' + maxClique + ' mã đề để tránh xung đột.'
      : 'Chưa tìm được cách xếp để các ghế gần nhau dùng mã khác nhau. Hãy tăng số mã hoặc thu hẹp phạm vi tính ghế gần.';
    return { feasible: false, error, maxClique,
      colors: {}, colorCounts: {}, chromaticUsed: 0, roster: [], activeCount: activeNodes.length };
  }
  const chromaticUsed = new Set(Object.values(colors)).size;
  const colorCounts = {};
  Object.values(colors).forEach((c) => {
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

  const roster = (customStudents.length ? activeNodes.slice(0, customStudents.length) : activeNodes).map((node, idx) => {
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
    isOptimalCertified: conflictEdges === 0 && chromaticUsed > 0 && chromaticUsed === maxClique,
    acr,
    activeCount: activeNodes.length,
    totalEdges,
    conflictEdges,
    roster,
  };
}

export function compareSeatingStrategies(rows = 5, cols = 8, broken = new Set(), numCodes = 6, radius = 1, seating = null) {
  const brokenSet = broken instanceof Set ? broken : new Set(broken);
  const activeNodes = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const key = `${r}-${c}`;
      if (!brokenSet.has(key)) activeNodes.push({ r, c, key });
    }
  }

  const adj = buildSeatAdjacency(rows, cols, radius, activeNodes);
  const totalEdges = Object.values(adj).reduce((sum, neighbors) => sum + neighbors.length, 0) / 2;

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
    const vals = Array.from({ length: numCodes }, (_, i) => counts[i + 1] || 0);
    const skew = vals.length > 0 ? Math.max(...vals) - Math.min(...vals) : 0;
    const safetyScore = Math.max(10, Math.round(100 - acr * 2.4 - skew * 0.8));
    return { acr, skew, safetyScore };
  };

  const dsaturRes = seating ?? solveKingGraphSeating(rows, cols, radius, brokenSet, [], numCodes);
  if (dsaturRes.error) return { error: dsaturRes.error, chartData: [], summary: { dsaturRes } };
  const egMetrics = computeMetrics(dsaturRes.colors);

  const rrColors = {};
  const rndColors = {};
  let seed = 42;
  activeNodes.forEach((node, idx) => {
    rrColors[node.key] = (idx % numCodes) + 1;
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    rndColors[node.key] = 1 + Math.floor((seed / 2 ** 32) * numCodes);
  });

  const rrMetrics = computeMetrics(rrColors);
  const rndMetrics = computeMetrics(rndColors);

  const chartData = [
    { metric: 'Trùng mã kề (%)', XepTuDong: egMetrics.acr, VongTron: rrMetrics.acr, NgauNhien: rndMetrics.acr },
    { metric: 'Lệch bản photo', XepTuDong: egMetrics.skew, VongTron: rrMetrics.skew, NgauNhien: rndMetrics.skew },
    { metric: 'Điểm an toàn', XepTuDong: egMetrics.safetyScore, VongTron: rrMetrics.safetyScore, NgauNhien: rndMetrics.safetyScore },
  ];

  return {
    chartData,
    summary: { dsaturRes, egMetrics, rrMetrics, rndMetrics },
  };
}

/**
 * Chỉ mô phỏng. Dữ liệu thật đi qua analyzeFile và summarizeResults.
 */
export function simulateAndAnalyzeIRT(
  numStudents = 112,
  questions = [],
  customStudents = []
) {
  const totalWeight = questions.reduce((sum, q) => sum + Number(q.aParam || 1.1), 0) || 1;
  const baseList = customStudents.length
    ? customStudents
    : Array.from({ length: numStudents }, (_, idx) => ({
          studentId: `2601${String(1001 + idx)}`,
          fullName: `Thí sinh #${idx + 1}`,
          roomId: 'P01',
        }));

  const students = baseList.map((preset, idx) => {
    const u1 = (((idx * 17 + 11) % 97) + 1) / 98;
    const u2 = (((idx * 31 + 7) % 89) + 1) / 90;
    const rawTheta =
      preset?.theta ??
      Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const theta = Number(Math.max(-3.2, Math.min(3.2, rawTheta)).toFixed(2));

    let correctCount = 0;
    let weightedEarned = 0;
    let thptScore = 0;

    const responses = questions.map((q, qIdx) => {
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
    const hsaScore150 = Math.min(150, Math.max(20, Math.round(80 + theta * 16.5)));
    const vactScore1200 = Math.min(1200, Math.max(250, Math.round(300 + (weightedEarned / totalWeight) * 860)));

    return {
      studentId: preset.studentId,
      fullName: preset.fullName || `Thí sinh #${idx + 1}`,
      roomId: preset.roomId || 'P01',
      sessionId:
        preset.sessionId ||
        `Đợt ${(idx % 3) + 1}`,
      theta,
      correctCount,
      rawScore: Math.min(10, normalizedScore10),
      hsaScore150,
      vactScore1200,
      responses,
    };
  });

  return summarizeResults(students, questions);
}

export function summarizeResults(students, questions, hasIrt = true) {
  const sorted = [...students].sort((a, b) => b.rawScore - a.rawScore);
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
      aParam: hasIrt ? Number(q.aParam ?? 1.1) : null,
      bParam: hasIrt ? Number(q.bParam ?? 0.0) : null,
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
        return sum + qa * qa * qp * (1 - qp);
      }, 0);

      points.push({
        theta,
        prob: Number((p * 100).toFixed(1)),
        tif: Number(tif.toFixed(2)),
      });
    }
    return points;
  };

  const average = key => students.length && students.every(s => Number.isFinite(s[key]))
    ? Math.round(students.reduce((sum, s) => sum + s[key], 0) / students.length)
    : null;
  const avgHSA = average('hsaScore150');
  const avgVACT = average('vactScore1200');

  return {
    students,
    itemStats,
    spectrum,
    buildICCAndTIF: hasIrt ? buildICCAndTIF : null,
    avgHSA,
    avgVACT,
  };
}

export const simulatePsychometrics2PL = (questions = [], numStudents = 300) =>
  simulateAndAnalyzeIRT(numStudents, questions);

export function screenWrongAnswerMatches(roster = [], students = [], zThreshold = 3) {
  const byId = new Map(students.map(s => [String(s.studentId), s]));
  const seats = roster.filter(seat => {
    const s = byId.get(String(seat.studentId));
    return s?.answers?.length && s.answers.length === s.key?.length;
  });
  const pairs = [];
  for (const [i, a] of seats.entries()) {
    for (const b of seats.slice(i + 1)) {
      const dist = Math.max(Math.abs(a.r - b.r), Math.abs(a.c - b.c));
      if (dist > 2) continue;
      const left = byId.get(String(a.studentId));
      const right = byId.get(String(b.studentId));
      if (right.answers.length !== left.answers.length) continue;
      const n = left.answers.filter((answer, j) => answer && right.answers[j]).length;
      if (!n) continue;
      const matches = left.answers.filter((answer, j) =>
        answer && answer === right.answers[j] && answer !== left.key[j] && answer !== right.key[j]
      ).length;
      // Exploratory screen under the simplifying assumption that each
      // incorrect option is selected uniformly and independently.
      const zScore = (matches - n / 9) / Math.sqrt(n * 8 / 81);
      const label = (seat, s) => [seat.studentId, seat.fullName, s.examCode].filter(Boolean).join(' • ');
      pairs.push({
        id: JSON.stringify([a.studentId, b.studentId]), s1Id: a.studentId, s2Id: b.studentId,
        s1: label(a, left), s2: label(b, right), dist, zScore,
        isFlagged: zScore > zThreshold, wrongMatch: 'Trùng ' + matches + ' câu sai',
      });
    }
  }
  pairs.sort((a, b) => b.zScore - a.zScore);
  const thresholdCounts = [2, 2.5, 3, 3.5, 4, 4.5, 5].map(z => ({
    z, count: pairs.filter(p => p.zScore > z).length,
  }));
  return { pairs, flaggedPairs: pairs.filter(p => p.isFlagged), thresholdCounts };
}

export function permutationCodeBounds(maxQ = 12) {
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
      rows.push({ q, d, gvLower, singletonUpper });
    }
  }
  return rows;
}

export function generateDerangedCodes(numQuestions = 20, numCodes = 6) {
  const base = generateQuestionBank(numQuestions * 4).filter(q => q.mode === 'abcd').slice(0, numQuestions);
  const res = generateExamCodes(base, numCodes, numQuestions, 'latin');
  return { codes: res.codes, hammingMatrix: res.hammingMatrix, minDistance: res.actualMinDist };
}

export const optimizeSeatingDSATUR = solveKingGraphSeating;
