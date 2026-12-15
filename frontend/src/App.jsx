// src/App.jsx
import React, { lazy, Suspense, useState, useMemo, useEffect, useRef } from 'react';
import { RotateCcw, Users, FileSpreadsheet, Home, GraduationCap, ShieldCheck, Eye, BookOpen, Database, ChevronDown } from 'lucide-react';
import {
  DISCRETE_MATH_EXAM_META,
  DISCRETE_MATH_ROOMS,
  DISCRETE_MATH_QUESTIONS,
  DISCRETE_MATH_STUDENTS,
} from './data/discreteMathDemoData';
import {
  generateExamCodes,
  solveKingGraphSeating,
  simulateAndAnalyzeIRT,
  parseStudentListFile,
  screenWrongAnswerMatches,
} from './core/examgenCore';
import { analyzeFile, checkBackendHealth, fetchOptimizedSeating, fetchQuestionBank3000 } from './services/api';
const Tab1 = lazy(() => import('./components/Tab1'));
const Tab2 = lazy(() => import('./components/Tab2'));
const Tab3 = lazy(() => import('./components/Tab3'));
const Tab4 = lazy(() => import('./components/Tab4'));
const Tab5 = lazy(() => import('./components/Tab5'));
const Tab6 = lazy(() => import('./components/Tab6'));
const Tab7 = lazy(() => import('./components/Tab7'));
const Tab8 = lazy(() => import('./components/Tab8'));
const StudentPortal = lazy(() => import('./components/StudentPortal'));
const ObserverPortal = lazy(() => import('./components/ObserverPortal'));

const SOFT_FONT_STYLE = {
  fontFamily:
    '"Be Vietnam Pro", "Plus Jakarta Sans", "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
};

export default function App() {
  const [activeTab, setActiveTab] = useState(1);
  const [activeRole, setActiveRole] = useState('lecturer');
  const [dataMenuOpen, setDataMenuOpen] = useState(false);

  const ROLE_WORKSPACES = [
    {
      id: 'lecturer',
      label: 'Giảng viên',
      icon: BookOpen,
      tabs: [
        { id: 1, label: 'Tổng quan', icon: Home },
        { id: 2, label: 'Câu hỏi' },
        { id: 3, label: 'Sinh hoán vị' },
        { id: 6, label: 'Thống kê' },
      ],
    },
    {
      id: 'proctor',
      label: 'Khảo thí',
      icon: ShieldCheck,
      tabs: [
        { id: 4, label: 'Sơ đồ chỗ ngồi' },
        { id: 5, label: 'So sánh phương án xếp chỗ' },
        { id: 7, label: 'Phát hiện sao chép' },
      ],
    },
    {
      id: 'student',
      label: 'Sinh viên',
      icon: GraduationCap,
      tabs: [{ id: 'student', label: 'Tra cứu và phiếu điểm' }],
    },
    {
      id: 'observer',
      label: 'Giám sát',
      icon: Eye,
      tabs: [
        { id: 'observer', label: 'Giám sát kỳ thi' },
        { id: 8, label: 'Kiểm chứng thuật toán' },
      ],
    },
  ];

  const navigateToTab = (tabId) => {
    setActiveTab(tabId);
    const owner = ROLE_WORKSPACES.find((r) => r.tabs.some((t) => t.id === tabId));
    if (owner) setActiveRole(owner.id);
  };

  const handleSelectRole = (roleId) => {
    setActiveRole(roleId);
    const ws = ROLE_WORKSPACES.find((r) => r.id === roleId);
    if (ws && ws.tabs.length > 0) {
      setActiveTab(ws.tabs[0].id);
    }
  };

  const [examTitle, setExamTitle] = useState(DISCRETE_MATH_EXAM_META.examTitle);
  const [subjectName, setSubjectName] = useState(DISCRETE_MATH_EXAM_META.subjectName);
  const [examDate, setExamDate] = useState(DISCRETE_MATH_EXAM_META.examDate);

  const [questionBank, setQuestionBank] = useState(DISCRETE_MATH_QUESTIONS);
  const [baseQuestions, setBaseQuestions] = useState(DISCRETE_MATH_QUESTIONS);

  const [allStudents, setAllStudents] = useState(DISCRETE_MATH_STUDENTS);
  const pendingGrade = useRef(null);
  const [gradeSample, setGradeSample] = useState(false);
  const [importStatus, setImportStatus] = useState();

  const [backendOnline, setBackendOnline] = useState(false);
  const [demoRoomOverride, setDemoRoomOverride] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const ok = await checkBackendHealth();
      if (!active || !ok) return;
      setBackendOnline(true);
      try {
        const res = await fetchQuestionBank3000(3000);
        if (active && Array.isArray(res?.questions) && res.questions.length > 0) {
          const normalized = res.questions.map((q) => ({
            ...q,
            fromBank: true,
            part: q.part || 1,
            mode: q.mode || 'abcd',
            typeLabel: q.typeLabel || 'Trắc nghiệm',
            answer: q.answerLetter || (typeof q.answer === 'number' ? ['A', 'B', 'C', 'D'][q.answer] || 'A' : q.answer || 'A'),
            aParam: Number(q.aParam ?? q.a_param ?? 1.1),
            bParam: Number(q.bParam ?? q.b_param ?? 0.0),
            cParam: 0.0,
          }));
          setQuestionBank(normalized);
        }
      } catch {
        // Fallback giữ nguyên dữ liệu demo nội bộ
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleLoadDemoPreset = (mode) => {
    setGradeSample(false);
    if (mode === '40seats') {
      const demo40 = Array.from({ length: 40 }, (_, i) => ({
        studentId: `SV${String(i + 1).padStart(3, '0')}`,
        fullName: `Thí sinh mẫu ${i + 1}`,
        roomId: 'P01',
      }));
      setDemoRoomOverride({ rows: 5, cols: 8, brokenSeats: [], radius: 1 });
      setAllStudents(demo40);
      setSelectedRoomId('P01');
      setRows(5);
      setCols(8);
      setRadius(1);
      setBroken(new Set());
      setIrtData(simulateAndAnalyzeIRT(40, baseQuestions, demo40));
      setImportStatus('Đã kích hoạt 40 chỗ (1 phòng 5×8)');
    } else if (mode === '200students') {
      const demo200 = Array.from({ length: 200 }, (_, i) => ({
        studentId: `SV${String(i + 1).padStart(3, '0')}`,
        fullName: `Thí sinh Mẫu ${i + 1}`,
        roomId: `P0${Math.floor(i / 40) + 1}`,
      }));
      setDemoRoomOverride({ rows: 5, cols: 8, brokenSeats: [], radius: 1 });
      setAllStudents(demo200);
      setSelectedRoomId('P01');
      setRows(5);
      setCols(8);
      setRadius(1);
      setBroken(new Set());
      setIrtData(simulateAndAnalyzeIRT(200, baseQuestions, demo200));
      setImportStatus('Đã kích hoạt 200 thí sinh (5 phòng × 40 chỗ)');
    }
  };


  const [numCodes, setNumCodes] = useState(6);
  const [examData, setExamData] = useState(() =>
    generateExamCodes(DISCRETE_MATH_QUESTIONS, 6, 8, 'latin')
  );

  const roomList = useMemo(() => {
    const baseRooms = demoRoomOverride
      ? DISCRETE_MATH_ROOMS.map((r) => ({ ...r, ...demoRoomOverride }))
      : DISCRETE_MATH_ROOMS;
    const extraRooms = Array.from(new Set(allStudents.map((s) => s.roomId).filter(Boolean)))
      .filter((rid) => !baseRooms.some((r) => r.roomId === rid))
      .map((rid) => ({
        roomId: rid,
        roomName: `Phòng ${rid}`,
        rows: demoRoomOverride?.rows || 5,
        cols: demoRoomOverride?.cols || 6,
        radius: 1,
        brokenSeats: [],
      }));
    return [...baseRooms, ...extraRooms];
  }, [allStudents, demoRoomOverride]);

  const [selectedRoomId, setSelectedRoomId] = useState('P01');
  const currentRoom = useMemo(
    () => roomList.find((r) => r.roomId === selectedRoomId) || roomList[0],
    [roomList, selectedRoomId]
  );

  const [rows, setRows] = useState(DISCRETE_MATH_ROOMS[0].rows);
  const [cols, setCols] = useState(DISCRETE_MATH_ROOMS[0].cols);
  const [radius, setRadius] = useState(DISCRETE_MATH_ROOMS[0].radius);
  const [broken, setBroken] = useState(() => new Set(DISCRETE_MATH_ROOMS[0].brokenSeats));

  const roomStudents = useMemo(() => {
    const matched = allStudents.filter((s) => s.roomId === selectedRoomId);
    return matched;
  }, [allStudents, selectedRoomId]);

  const [remote, setRemote] = useState(null);
  const config = useMemo(() => {
    const inRoom = [...broken].filter(key => {
      const [r, c] = key.split('-').map(Number);
      return r >= 0 && r < rows && c >= 0 && c < cols;
    });
    return { rows, cols, radius, broken: new Set(inRoom), numCodes };
  }, [rows, cols, radius, broken, numCodes]);
  const useServer = backendOnline && numCodes <= 16 && !examData.pending;
  useEffect(() => {
    if (!useServer) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { rows, cols, broken, numCodes, radius } = config;
        const plan = await fetchOptimizedSeating(rows, cols, broken, numCodes, radius, controller.signal);
        if (!controller.signal.aborted) setRemote({ config, plan });
      } catch (err) {
        if (!controller.signal.aborted) setRemote({ config, error: err.message });
      }
    }, 120);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [config, useServer]);

  const seatingData = useMemo(() => {
    const { rows, cols, radius, broken, numCodes } = config;
    const current = useServer && remote?.config === config ? remote : null;
    const empty = { roster: [], colors: {}, colorCounts: {}, activeCount: rows * cols - broken.size };
    if (examData.pending) return { ...empty, error: 'Hãy tạo mã đề trước khi xếp chỗ.' };
    if (useServer && !current) return { ...empty, error: 'Đang xếp chỗ…' };
    if (current?.error) return { ...empty, error: current.error };
    if (!empty.activeCount) return { ...empty, error: 'Phòng không còn ghế hoạt động.' };
    const result = solveKingGraphSeating(rows, cols, radius, broken, roomStudents, numCodes, current?.plan);
    return { ...result, roster: roomStudents.length ? result.roster : [], local: !useServer,
      unseated: Math.max(0, roomStudents.length - result.activeCount) };
  }, [config, roomStudents, remote, useServer, examData.pending]);

  const roomConfig = useMemo(
    () => ({ rows, cols, radius, brokenSeats: broken }),
    [rows, cols, radius, broken]
  );

  const [irtData, updateIrtData] = useState(() =>
    simulateAndAnalyzeIRT(
      DISCRETE_MATH_STUDENTS.length,
      DISCRETE_MATH_QUESTIONS,
      DISCRETE_MATH_STUDENTS
    )
  );

  const setIrtData = data => {
    pendingGrade.current?.abort();
    updateIrtData(data);
  };

  const commitExam = result => {
    setExamData(result);
    setGradeSample(false);
    setNumCodes(result.codes.length);
    setBaseQuestions(result.questions);
    setIrtData({ students: [], itemStats: [] });
    setImportStatus(result.examId ? 'Đã lưu đề ' + result.examId.slice(0, 8) + ' · Có thể chấm CSV theo mã đề' : 'Đề cục bộ · Nhập kết quả 0/1 theo thứ tự câu gốc');
  };

  const suspectedIds = useMemo(() => {
    const res = screenWrongAnswerMatches(seatingData?.roster || [], irtData?.students || [], 3.0);
    const ids = new Set();
    (res?.flaggedPairs || []).forEach((p) => {
      if (p.s1Id) ids.add(p.s1Id);
      if (p.s2Id) ids.add(p.s2Id);
    });
    return ids;
  }, [seatingData, irtData]);

  const handleSelectRoom = (roomId) => {
    const target = roomList.find((r) => r.roomId === roomId);
    if (!target) return;
    setSelectedRoomId(roomId);
    setRows(target.rows);
    setCols(target.cols);
    setRadius(target.radius);
    setBroken(new Set(target.brokenSeats || []));
  };

  const handleLockBaseExam = (questions, newSubject, matrixCells) => {
    if (questions.length < 2) return;
    if (newSubject) setSubjectName(newSubject);
    setBaseQuestions(questions);
    const count = Math.min(numCodes, questions.length);
    const preview = generateExamCodes(questions, count, 1);
    setNumCodes(count);
    setExamData({ ...preview, pending: true, matrixCells, imported: !matrixCells, targetD: preview.actualMinDist || 1 });
    setIrtData({ students: [], itemStats: [] });
    setImportStatus('Đã chọn ' + questions.length + ' câu. Nhấn Tạo và tráo mã đề để xác nhận.');
    navigateToTab(3);
  };

  const handleActivateDiscreteMode = () => {
    setSubjectName(DISCRETE_MATH_EXAM_META.subjectName);
    setExamTitle(DISCRETE_MATH_EXAM_META.examTitle);
    setBaseQuestions(DISCRETE_MATH_QUESTIONS);
    setNumCodes(6);
    setExamData(
      generateExamCodes(DISCRETE_MATH_QUESTIONS, 6, 8, 'latin')
    );
    setIrtData(
      simulateAndAnalyzeIRT(
        allStudents.length,
        DISCRETE_MATH_QUESTIONS,
        allStudents,
      )
    );
    setImportStatus('Đã chọn đề mẫu. Điểm hiện tại là điểm mô phỏng.');
    navigateToTab(3);
  };

  const handleUploadStudentFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsedStudents = parseStudentListFile(
          String(evt.target?.result || ''),
          selectedRoomId
        );
        if (!parsedStudents.length) {
          setImportStatus(`Chưa tìm thấy danh sách hợp lệ trong tệp ${file.name}`);
          return;
        }
        setAllStudents(parsedStudents);
        const firstRoom = parsedStudents[0].roomId || selectedRoomId;
        setSelectedRoomId(firstRoom);

        const inRoom = parsedStudents.filter((s) => s.roomId === firstRoom);
        const targetList = inRoom.length > 0 ? inRoom : parsedStudents;
        const neededCols = Math.max(
          cols,
          Math.min(10, Math.ceil(targetList.length / Math.max(1, rows)))
        );
        setCols(neededCols);

        setIrtData({ students: [], itemStats: [] });
        setImportStatus(`Đã nạp danh sách mới từ tệp ${file.name}`);
      } catch (err) {
        setImportStatus(`Không thể đọc  danh sách: ${err.message}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleUploadScoresFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsedScores = parseScoresOrResponsesFile(
          String(evt.target?.result || ''),
          baseQuestions.length
        );
        if (!parsedScores.length) {
          setImportStatus(`Chưa tìm thấy dữ liệu  hợp lệ trong tệp ${file.name}`);
          return;
        }
        setUploadedScores(parsedScores);

        const mergedStudents =
          allStudents === DISCRETE_MATH_STUDENTS && parsedScores.length !== DISCRETE_MATH_STUDENTS.length
            ? parsedScores.map((rec, idx) => ({
                studentId: rec.studentId,
                fullName: rec.fullName || `Học viên ${idx + 1}`,
                roomId: selectedRoomId,
                theta: rec.theta,
              }))
            : allStudents;

        if (mergedStudents !== allStudents) {
          setAllStudents(mergedStudents);
        }

        setIrtData(
          simulateAndAnalyzeIRT(mergedStudents.length, baseQuestions, mergedStudents, parsedScores)
        );
        setImportStatus(`Đã cập nhật dữ liệu điểm từ tệp ${file.name}`);
      } catch (err) {
        setImportStatus(`Không thể đọc tệp điểm: ${err.message}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
    pendingGrade.current?.abort();
    const controller = new AbortController();
    pendingGrade.current = controller;
    setImportStatus('Đang phân tích ' + file.name + '…');
    try {
      const exam = examData.examId && !gradeSample ? examData : null;
      const data = await analyzeFile(file, exam, baseQuestions, allStudents, controller.signal);
      if (controller.signal.aborted) return;
      const { students, irt } = data;
      const firstRoom = students[0].roomId;
      setAllStudents(students.map(({ studentId, fullName, roomId, sessionId }) =>
        ({ studentId, fullName, roomId, sessionId })
      ));
      setSelectedRoomId(firstRoom);
      const count = students.filter(s => s.roomId === firstRoom).length;
      if (count > rows * cols - broken.size || firstRoom !== selectedRoomId) {
        const width = Math.min(30, Math.max(8, Math.ceil(Math.sqrt(count))));
        const height = Math.min(30, Math.ceil(count / width));
        setDemoRoomOverride({ rows: height, cols: width, brokenSeats: [], radius: 1 });
        setRows(height);
        setCols(width);
        setRadius(1);
        setBroken(new Set());
      }
      setIrtData(data);
      setGradeSample(false);
      const average = students.reduce((sum, s) => sum + s.rawScore, 0) / students.length;
      const source = data.sample ? 'Bộ mẫu' : file.name;
      const method = irt ? 'IRT 2PL · ' + (irt.converged ? 'đã hội tụ' : 'chưa hội tụ') : 'Chỉ có điểm tổng, không ước lượng IRT';
      setImportStatus([source, students.length + ' thí sinh', 'điểm trung bình ' + average.toFixed(3), method].join(' · '));
      navigateToTab(6);
    } catch (err) {
      if (!controller.signal.aborted) setImportStatus('Không thể chấm tệp. ' + err.message);
    }
  };

  const handleResetDemoData = () => {
    setDemoRoomOverride(null);
    setExamTitle(DISCRETE_MATH_EXAM_META.examTitle);
    setSubjectName(DISCRETE_MATH_EXAM_META.subjectName);
    setExamDate(DISCRETE_MATH_EXAM_META.examDate);
    setBaseQuestions(DISCRETE_MATH_QUESTIONS);
    setAllStudents(DISCRETE_MATH_STUDENTS);
    setSelectedRoomId('P01');

    const r0 = DISCRETE_MATH_ROOMS[0];
    setRows(r0.rows);
    setCols(r0.cols);
    setRadius(r0.radius);
    setBroken(new Set(r0.brokenSeats));

    setNumCodes(6);
    setExamData(
      generateExamCodes(DISCRETE_MATH_QUESTIONS, 6, 8, 'latin')
    );
    setIrtData(
      simulateAndAnalyzeIRT(
        DISCRETE_MATH_STUDENTS.length,
        DISCRETE_MATH_QUESTIONS,
        DISCRETE_MATH_STUDENTS
      )
    );
    setImportStatus('Đã khôi phục dữ liệu mẫu ban đầu');
  };

  return (
    <div style={SOFT_FONT_STYLE} className="min-h-screen bg-slate-50/80 text-slate-900 flex flex-col">
      <header className="bg-white/95 backdrop-blur border-b border-slate-200/80 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4">
          {/* HÀNG 1: Thương hiệu — 4 Phân hệ — Chọn phòng & Menu Dữ liệu gọn nhẹ */}
          <div className="h-14 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigateToTab(1)}
              className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
            >
              <span
                aria-hidden="true"
                className="h-6 w-1 rounded-full bg-gradient-to-b from-violet-600 to-teal-500 shrink-0"
              />
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900">
                Hoán vị đề thi{' '}
                <span className="bg-gradient-to-r from-violet-600 to-teal-600 bg-clip-text text-transparent">
                  &amp; Thống kê
                </span>
              </h1>
            </button>

            <div
              className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-full"
              role="tablist"
              aria-label="Chuyển đổi phân hệ người dùng"
            >
              {ROLE_WORKSPACES.map((role) => {
                const RIcon = role.icon;
                const isRoleActive = activeRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => handleSelectRole(role.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                      isRoleActive
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <RIcon className="w-3.5 h-3.5" />
                    <span>{role.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                aria-label="Chọn phòng thi"
                value={selectedRoomId}
                onChange={(e) => handleSelectRoom(e.target.value)}
                className="px-2.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/70 text-slate-700 text-xs font-semibold border border-transparent focus:border-violet-400 focus:outline-none cursor-pointer"
              >
                {roomList.map((r) => (
                  <option key={r.roomId} value={r.roomId}>
                    Phòng {r.roomId}
                  </option>
                ))}
              </select>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setDataMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>Dữ liệu</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-80" />
                </button>

                {dataMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setDataMenuOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white border border-slate-200 shadow-lg p-2 z-40 space-y-1 text-xs">
                      <div className="px-2.5 py-1.5 flex items-center justify-between text-[11px] text-slate-500 border-b border-slate-100">
                        <span className="truncate">{importStatus}</span>
                        <span
                          className={`ml-2 w-2 h-2 rounded-full shrink-0 ${
                            backendOnline ? 'bg-emerald-500' : 'bg-amber-400'
                          }`}
                          title={backendOnline ? 'Máy chủ đang kết nối' : 'Chạy cục bộ trên trình duyệt'}
                        />
                      </div>

                      <label className="flex items-center gap-2 px-2.5 py-2 rounded-xl hover:bg-violet-50 text-slate-700 hover:text-violet-900 cursor-pointer font-medium">
                        <Users className="w-3.5 h-3.5 text-violet-600" />
                        <span>Tải danh sách thí sinh</span>
                        <input
                          type="file"
                          accept=".csv,.txt,.json"
                          onChange={(e) => {
                            handleUploadStudentFile(e);
                            setDataMenuOpen(false);
                          }}
                          className="hidden"
                        />
                      </label>

                      {examData.examId && (
                        <select aria-label="Khóa chấm CSV" className="w-full p-2 text-xs bg-slate-50 rounded-xl"
                          value={gradeSample ? 'sample' : 'current'} onChange={e => setGradeSample(e.target.value === 'sample')}>
                          <option value="current">Chấm đề {examData.examId.slice(0, 8)}</option>
                          <option value="sample">Chấm tệp mẫu responses_1000.csv</option>
                        </select>
                      )}
                      <label className="flex items-center gap-2 px-2.5 py-2 rounded-xl hover:bg-violet-50 text-slate-700 hover:text-violet-900 cursor-pointer font-medium">
                        <FileSpreadsheet className="w-3.5 h-3.5 text-teal-600" />
                        <span>Tải bảng điểm</span>
                        <input
                          type="file"
                          accept=".csv,.txt,.json"
                          onChange={(e) => {
                            handleUploadScoresFile(e);
                            setDataMenuOpen(false);
                          }}
                          className="hidden"
                        />
                      </label>

                      <div className="border-t border-slate-100 my-1 pt-1 space-y-1">
                        <button
                          type="button"
                          onClick={() => {
                            handleLoadDemoPreset('40seats');
                            setDataMenuOpen(false);
                          }}
                          className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-slate-100 text-slate-700 cursor-pointer"
                        >
                          Dữ liệu mẫu: 1 phòng 40 chỗ
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleLoadDemoPreset('200students');
                            setDataMenuOpen(false);
                          }}
                          className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-slate-100 text-slate-700 cursor-pointer"
                        >
                          Dữ liệu mẫu: 200 thí sinh
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleResetDemoData();
                            setDataMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-1.5 text-left px-2.5 py-1.5 rounded-xl hover:bg-rose-50 text-rose-700 font-medium cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Khôi phục dữ liệu gốc</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Thanh vai trò gọn cho màn hình nhỏ */}
          <div className="flex md:hidden overflow-x-auto gap-1 pb-2">
            {ROLE_WORKSPACES.map((role) => {
              const RIcon = role.icon;
              const isRoleActive = activeRole === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => handleSelectRole(role.id)}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    isRoleActive
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <RIcon className="w-3.5 h-3.5" />
                  <span>{role.label}</span>
                </button>
              );
            })}
          </div>

          {/* HÀNG 2: Các mục con của phân hệ đang chọn (chỉ hiện khi có từ 2 mục trở lên) */}
          {(ROLE_WORKSPACES.find((r) => r.id === activeRole)?.tabs?.length || 0) > 1 && (
            <nav className="flex overflow-x-auto gap-1.5 py-2 border-t border-slate-100">
              {(ROLE_WORKSPACES.find((r) => r.id === activeRole)?.tabs || []).map((t) => {
                const IconComp = t.icon;
                const isActive = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => navigateToTab(t.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                      isActive
                        ? 'bg-violet-600 text-white shadow-2xs font-semibold'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {IconComp && <IconComp className="w-3.5 h-3.5" />}
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 py-6 flex-1">
        {typeof activeTab === 'number' && (
          <p role="status" className="mb-4 text-sm text-slate-700 break-words">{importStatus}</p>
        )}
        <Suspense fallback={<div role="status" className="rounded-xl bg-white p-6 text-sm text-slate-600">Đang tải chức năng…</div>}>
        {activeTab === 1 && (
          <Tab1
            onStart={() => setActiveTab(2)}
            onNavigateTab={navigateToTab}
            onSelectDiscretePreset={handleActivateDiscreteMode}
            baseQuestions={baseQuestions}
            examData={examData}
            allStudents={allStudents}
            roomList={roomList}
            numCodes={numCodes}
            irtData={irtData}
            examTitle={examTitle}
            subjectName={subjectName}
          />
        )}

        {activeTab === 2 && (
          <Tab2
            questions={questionBank}
            setQuestions={setQuestionBank}
            onLockBaseExam={handleLockBaseExam}
            subjectName={subjectName}
            setSubjectName={setSubjectName}
          />
        )}

        {activeTab === 3 && (
          <Tab3
            baseQuestions={baseQuestions}
            examData={examData}
            setExamData={commitExam}
            numCodes={numCodes}
            examTitle={examTitle}
            examDate={examDate}
            subjectName={subjectName}
            seatingData={seatingData.error ? null : seatingData}
            roomConfig={roomConfig}
            irtData={irtData}
            onProceedSeating={() => navigateToTab(4)}
          />
        )}

        {activeTab === 4 && (
          <Tab4
            rows={rows}
            setRows={setRows}
            cols={cols}
            setCols={setCols}
            radius={radius}
            setRadius={setRadius}
            broken={broken}
            setBroken={setBroken}
            seatingData={seatingData}
            roomName={currentRoom.roomName}
            suspectedIds={suspectedIds}
            onProceedBenchmark={() => navigateToTab(5)}
          />
        )}

        {activeTab === 5 && (
          <Tab5
            seatingData={seatingData}
            rows={rows}
            cols={cols}
            broken={broken}
            radius={radius}
            numCodes={numCodes}
            examData={examData}
            onProceedIRT={() => navigateToTab(6)}
          />
        )}

        {activeTab === 6 && (
          <Tab6
            key={irtData.students[0]?.studentId + '-' + irtData.students.length}
            baseQuestions={baseQuestions}
            examData={examData}
            irtData={irtData}
            setIrtData={data => { setIrtData(data); setImportStatus('Dữ liệu mô phỏng'); }}
          />
        )}

        {activeTab === 7 && (
          <Tab7
            seatingData={seatingData}
            irtData={irtData}
          />
        )}


        {activeTab === 'student' && !seatingData.roster.length && (
          <p role="status">{seatingData.error || 'Chưa có thí sinh được xếp chỗ trong phòng này.'}</p>
        )}
        {activeTab === 'student' && seatingData.roster.length > 0 && (
          <StudentPortal
            key={selectedRoomId}
            seatingData={seatingData}
            examData={examData}
            baseQuestions={baseQuestions}
            rows={rows}
            cols={cols}
            broken={broken}
            roomName={currentRoom.roomName}
            subjectName={subjectName}
          />
        )}

        {activeTab === 'observer' && seatingData.error && <p role="alert">{seatingData.error}</p>}
        {activeTab === 'observer' && !seatingData.error && (
          <ObserverPortal
            seatingData={seatingData}
            examData={examData}
            irtData={irtData}
            baseQuestions={baseQuestions}
            subjectName={subjectName}
            examTitle={examTitle}
          />
        )}

        {activeTab === 8 && <Tab8 />}
        </Suspense>
      </main>

    </div>
  );
}
