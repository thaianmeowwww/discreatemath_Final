export function buildStudentMockQuestions({ isDemo, assignedCode, baseQuestions = [] }) {
  if (!isDemo) return [];
  const topicById = new Map(baseQuestions.map((question) => [question.id, question.topic || 'Chuyên đề chung']));
  if (assignedCode?.items?.length) {
    return assignedCode.items.map((item, index) => {
      const mode = item.mode || 'abcd';
      const common = {
        id: item.id || `Q${index + 1}`,
        topic: topicById.get(item.id) || item.topic || 'Toán rời rạc',
        content: item.content,
        mode,
      };
      if (mode === 'tf4') {
        return { ...common, statements: item.shuffledSubs || [], correctSubAnswers: item.shuffledSubAns || [] };
      }
      if (mode === 'short') {
        return { ...common, correctAnswer: String(item.correctAnswer ?? '') };
      }
      if (mode === 'essay') {
        return { ...common, correctAnswer: String(item.correctAnswer ?? '') };
      }
      return {
        ...common,
        mode: 'abcd',
        options: item.shuffledOptions?.length >= 2
          ? item.shuffledOptions
          : ['Phương án A', 'Phương án B', 'Phương án C', 'Phương án D'],
        correctLetter: String(item.correctAnswer || 'A').charAt(0).toUpperCase(),
      };
    });
  }
  return [
    {
      id: 'Q1', topic: 'Logic & Tập hợp', mode: 'abcd',
      content: 'Cho tập $A = \\{1, 2, 3\\}$. Số tập con của $A$ là bao nhiêu?',
      options: ['6', '8', '9', '3'], correctLetter: 'B',
      explanation: 'Một tập hợp có $n$ phần tử luôn có $2^n = 2^3 = 8$ tập con.',
    },
    {
      id: 'Q2', topic: 'Lý thuyết Đồ thị', mode: 'abcd',
      content: 'Một cây có $10$ đỉnh luôn có đúng bao nhiêu cạnh?',
      options: ['8', '9', '10', '11'], correctLetter: 'B',
      explanation: 'Mọi cây có $n$ đỉnh đều có đúng $n - 1 = 9$ cạnh.',
    },
  ];
}

export function normalizeShortAnswer(value) {
  return String(value ?? '').normalize('NFKC').trim().toLocaleLowerCase('vi-VN')
    .replace(/\s+/g, '').replace(/,/g, '.');
}

export function scoreStudentMock(questions, answers) {
  let correct = 0;
  let total = 0;
  const topics = new Map();
  questions.forEach((question, index) => {
    if (question.mode === 'essay') return;
    const topic = question.topic || 'Chuyên đề chung';
    if (!topics.has(topic)) topics.set(topic, { topic, total: 0, right: 0 });
    const stats = topics.get(topic);
    if (question.mode === 'tf4') {
      question.correctSubAnswers.forEach((answer, subIndex) => {
        total += 1;
        stats.total += 1;
        if (answers[index]?.[subIndex] === answer) {
          correct += 1;
          stats.right += 1;
        }
      });
      return;
    }
    total += 1;
    stats.total += 1;
    const right = question.mode === 'short'
      ? normalizeShortAnswer(answers[index]) === normalizeShortAnswer(question.correctAnswer)
      : ['A', 'B', 'C', 'D'][answers[index]] === question.correctLetter;
    if (right) {
      correct += 1;
      stats.right += 1;
    }
  });
  const ratio = total ? correct / total : 0;
  const score10 = Number((ratio * 10).toFixed(2));
  const level = score10 >= 8.5 ? 'Rất vững kiến thức'
    : score10 >= 7 ? 'Nắm khá tốt'
      : score10 >= 5 ? 'Đạt yêu cầu cơ bản' : 'Cần ôn tập bổ sung';
  return {
    correct,
    total,
    score10,
    masteryIndex: Number(((ratio - 0.5) * 4).toFixed(2)),
    level,
    topicChart: [...topics.values()].map((item) => ({
      ...item,
      pct: Math.round((item.right / Math.max(1, item.total)) * 100),
    })),
  };
}

export function countAnsweredMockUnits(questions, answers) {
  return questions.reduce((count, question, index) => {
    if (question.mode === 'essay') return count;
    if (question.mode === 'tf4') {
      return count + question.statements.filter((_, subIndex) => answers[index]?.[subIndex] !== undefined).length;
    }
    return count + (answers[index] !== undefined && answers[index] !== '' ? 1 : 0);
  }, 0);
}
