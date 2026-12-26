// src/App.jsx
import React, { lazy, Suspense, useState, useMemo, useEffect, useRef } from 'react';
import { RotateCcw, Users, FileSpreadsheet, Home, GraduationCap, ShieldCheck, Eye, BookOpen, Database, ChevronDown } from 'lucide-react';
import assessmentLogo from './assets/khao-thi.svg';
import {
  DISCRETE_MATH_EXAM_META,
  DISCRETE_MATH_ROOMS,
  DISCRETE_MATH_QUESTIONS,
  DISCRETE_MATH_STUDENTS,
} from './data/discreteMathDemoData';
import {
  generateExamCodes,
  largestSeatClique,
  solveKingGraphSeating,
  simulateAndAnalyzeIRT,
  parseStudentListFile,
  screenWrongAnswerMatches,
} from './core/assessmentCore';
import { analyzeFile, checkBackendHealth, fetchExam, fetchOptimizedSeating, fetchQuestionBank, downloadGradingTemplate } from './services/api';
import ExamJourney from './components/ExamJourney';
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

const LAST_EXAM_KEY = 'examgen:last-saved-exam';

function readLastExamId() {
  try {
    const id = window.localStorage.getItem(LAST_EXAM_KEY);
    return /^[a-f0-9]{64}$/.test(id || '') ? id : '';
  } catch {
    return '';
  }
}

export default function App() {
  const [mode, setMode] = useState('demo');
  const [openedNormal, setOpenedNormal] = useState(false);

  function switchMode(nextMode) {
    if (nextMode === 'normal') setOpenedNormal(true);
    setMode(nextMode);
    window.scrollTo(0, 0);
  }

  return (
    <>
      <div hidden={mode !== 'demo'}>
        <ExamWorkspace isDemo active={mode === 'demo'} switchMode={switchMode} />
      </div>
      {openedNormal && (
        <div hidden={mode !== 'normal'}>
          <ExamWorkspace isDemo={false} active={mode === 'normal'} switchMode={switchMode} />
        </div>
      )}
    </>
  );
}

function normalRoom(roomId, count = 0) {
  const cols = Math.min(30, Math.max(6, Math.ceil(Math.sqrt(count))));
  return { roomId, roomName: 'Phòng ' + roomId, rows: Math.min(30, Math.max(5, Math.ceil(count / cols))),
    cols, radius: 1, brokenSeats: [] };
}

function ExamWorkspace({ isDemo, active, switchMode }) {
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
        { id: 3, label: 'Tạo mã đề' },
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
        { id: 7, label: 'Rà soát bài làm trùng đáp án' },
      ],
    },
    {
      id: 'student',
      label: 'Sinh viên',
      icon: GraduationCap,
      tabs: [{ id: 'student', label: isDemo ? 'Tra cứu và phiếu điểm' : 'Tra cứu chỗ ngồi' }],
    },
    {
      id: 'observer',
      label: 'Giám sát',
      icon: Eye,
      tabs: [
        { id: 'observer', label: 'Giám sát kỳ thi' },
        ...(isDemo ? [{ id: 8, label: 'Kiểm chứng thuật toán' }] : []),
      ],
    },
  ];

  const navigateToTab = (tabId) => {
    setActiveTab(tabId);
    window.scrollTo(0, 0);
    const owner = ROLE_WORKSPACES.find((r) => r.tabs.some((t) => t.id === tabId));
    if (owner) setActiveRole(owner.id);
  };

  const handleSelectRole = (roleId) => {
    setActiveRole(roleId);
    const ws = ROLE_WORKSPACES.find((r) => r.id === roleId);
    if (ws && ws.tabs.length > 0) {
      navigateToTab(ws.tabs[0].id);
    }
  };

  const [examTitle, setExamTitle] = useState(isDemo ? DISCRETE_MATH_EXAM_META.examTitle : 'KỲ THI');
  const [subjectName, setSubjectName] = useState(isDemo ? DISCRETE_MATH_EXAM_META.subjectName : '');
  const [examDate, setExamDate] = useState(isDemo ? DISCRETE_MATH_EXAM_META.examDate : '');

  const [questionBank, setQuestionBank] = useState(isDemo ? DISCRETE_MATH_QUESTIONS : []);
  const [baseQuestions, setBaseQuestions] = useState(isDemo ? DISCRETE_MATH_QUESTIONS : []);

  const [allStudents, setAllStudents] = useState(isDemo ? DISCRETE_MATH_STUDENTS : []);
  const pendingGrade = useRef(null);
  const [gradeSample, setGradeSample] = useState(false);
  const [importStatus, setImportStatus] = useState();
  const [savedExamId, setSavedExamId] = useState(() => isDemo ? '' : readLastExamId());
  const [openingExam, setOpeningExam] = useState(false);

  const [backendOnline, setBackendOnline] = useState(false);
  const [backendChecking, setBackendChecking] = useState(true);
  const [backendRetry, setBackendRetry] = useState(0);
  const [demoRoomOverride, setDemoRoomOverride] = useState(null);

  useEffect(() => {
    if (!active) return;
    let live = true;
    (async () => {
      const ok = await checkBackendHealth();
      if (!live) return;
      setBackendOnline(ok);
      setBackendChecking(false);
      if (!ok) return;
      try {
        const items = await fetchQuestionBank(isDemo ? 'seed' : 'imported');
        if (live) setQuestionBank(items);
      } catch (err) {
        if (live) setImportStatus('Không tải được ngân hàng câu hỏi. ' + err.message);
      }
    })();
    return () => { live = false; };
  }, [active, isDemo, backendRetry]);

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
      setRoomOverrides(new Map());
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
      setRoomOverrides(new Map());
      setIrtData(simulateAndAnalyzeIRT(200, baseQuestions, demo200));
      setImportStatus('Đã kích hoạt 200 thí sinh (5 phòng × 40 chỗ)');
    }
  };


  const [numCodes, setNumCodes] = useState(6);
  const [examData, setExamData] = useState(() =>
    isDemo ? generateExamCodes(DISCRETE_MATH_QUESTIONS, 6, 8, 'latin') : { codes: [], pending: true }
  );

  const roomList = useMemo(() => {
    if (!isDemo) {
      const counts = new Map();
      for (const student of allStudents) counts.set(student.roomId, (counts.get(student.roomId) || 0) + 1);
      return counts.size ? [...counts].map(([id, count]) => normalRoom(id, count)) : [normalRoom('P01')];
    }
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
  }, [allStudents, demoRoomOverride, isDemo]);

  const [selectedRoomId, setSelectedRoomId] = useState('P01');
  const currentRoom = useMemo(
    () => roomList.find((r) => r.roomId === selectedRoomId) || roomList[0],
    [roomList, selectedRoomId]
  );

  const [roomOverrides, setRoomOverrides] = useState(() => new Map());
  const { rows, cols, radius, brokenSeats } = roomOverrides.get(currentRoom.roomId) ?? currentRoom;
  const broken = useMemo(() => new Set(brokenSeats), [brokenSeats]);

  function updateRoom(changes) {
    setRoomOverrides(previous => {
      const next = new Map(previous);
      next.set(currentRoom.roomId, { ...(previous.get(currentRoom.roomId) ?? currentRoom), ...changes });
      return next;
    });
  }

  function resetCurrentRoom() {
    setRoomOverrides(previous => {
      const next = new Map(previous);
      next.delete(currentRoom.roomId);
      return next;
    });
  }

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
  const useServer = backendOnline && !isDemo && !examData.pending;
  useEffect(() => {
    if (!active || !useServer) return;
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
  }, [active, config, useServer]);

  const seatingData = useMemo(() => {
    const { rows, cols, radius, broken, numCodes } = config;
    const current = useServer && remote?.config === config ? remote : null;
    const empty = { roster: [], colors: {}, colorCounts: {}, activeCount: rows * cols - broken.size };
    if (examData.pending) return { ...empty, error: 'Hãy tạo mã đề trước khi xếp chỗ.' };
    if (useServer && !current) return { ...empty, error: 'Đang xếp chỗ…' };
    if (current?.error) return { ...empty, error: current.error, maxClique: largestSeatClique(rows, cols, broken, radius) };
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
    isDemo ? simulateAndAnalyzeIRT(
      DISCRETE_MATH_STUDENTS.length,
      DISCRETE_MATH_QUESTIONS,
      DISCRETE_MATH_STUDENTS
    ) : { students: [], itemStats: [] }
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
    if (!isDemo && result.examId) {
      setSavedExamId(result.examId);
      try {
        window.localStorage.setItem(LAST_EXAM_KEY, result.examId);
      } catch {
        // The full ID is still available on the exam screen.
      }
    }
    setImportStatus(result.examId ? 'Đã lưu đề ' + result.examId.slice(0, 8) + ' · Có thể chấm CSV theo mã đề' : 'Đề cục bộ · Nhập kết quả 0/1 theo thứ tự câu gốc');
  };

  const handleOpenSavedExam = async (event) => {
    event.preventDefault();
    const id = savedExamId.trim().toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(id)) {
      setImportStatus('Nhập đầy đủ 64 ký tự của ID kỳ thi.');
      return;
    }
    setOpeningExam(true);
    try {
      if (!examData.pending && examData.examId === id) {
        navigateToTab(3);
        return;
      }
      const exam = await fetchExam(id);
      setSubjectName(exam.subjectName);
      setExamTitle(exam.examTitle);
      setExamDate(exam.examDate || '');
      commitExam(exam);
      navigateToTab(3);
    } catch (err) {
      setImportStatus('Không mở được kỳ thi. ' + err.message);
    } finally {
      setOpeningExam(false);
    }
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
    setExamData({
      codes: [], hammingMatrix: [], actualMinDist: 0,
      questions: DISCRETE_MATH_QUESTIONS, preset: 'discrete_math',
      pending: true, targetD: 8, algoMode: 'latin',
    });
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
          selectedRoomId,
          !isDemo
        );
        if (!parsedStudents.length) {
          setImportStatus(`Chưa tìm thấy danh sách hợp lệ trong tệp ${file.name}`);
          return;
        }
        setAllStudents(parsedStudents);
        const firstRoom = parsedStudents[0].roomId || selectedRoomId;
        setSelectedRoomId(firstRoom);

        if (isDemo) {
          const count = parsedStudents.filter(student => student.roomId === firstRoom).length;
          const {rows, cols, radius, brokenSeats} = normalRoom(firstRoom, count);
          setDemoRoomOverride({rows, cols, radius, brokenSeats});
          setRoomOverrides(new Map());
        }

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
    e.target.value = '';
    pendingGrade.current?.abort();
    const controller = new AbortController();
    pendingGrade.current = controller;
    setImportStatus('Đang phân tích ' + file.name + '…');
    try {
      const exam = examData.examId && !gradeSample ? examData : null;
      const data = await analyzeFile(file, exam, baseQuestions, allStudents, controller.signal, { allowSample: isDemo });
      if (controller.signal.aborted) return;
      const { students, irt } = data;
      if (!allStudents.length || data.sample) {
        const roster = students.map(({ studentId, fullName, roomId, sessionId }) =>
          ({ studentId, fullName, roomId, sessionId })
        );
        const firstRoom = roster[0].roomId;
        const count = roster.filter(student => student.roomId === firstRoom).length;
        const {rows, cols, radius, brokenSeats} = normalRoom(firstRoom, count);
        setAllStudents(roster);
        setSelectedRoomId(firstRoom);
        if (isDemo) {
          setDemoRoomOverride({rows, cols, radius, brokenSeats});
          setRoomOverrides(new Map());
        }
      }
      setIrtData(data);
      setGradeSample(false);
      const average = students.reduce((sum, s) => sum + s.rawScore, 0) / students.length;
      const source = data.sample ? 'Bộ mẫu' : file.name;
      const method = irt ? 'Phân tích theo từng câu · ' + (irt.converged ? 'ước lượng đã ổn định' : 'ước lượng chưa ổn định') : data.irtReason || 'Muốn ước lượng độ khó và độ phân biệt, hãy nhập kết quả từng câu.';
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

    setRoomOverrides(new Map());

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
    <div style={SOFT_FONT_STYLE} className="assessment-shell min-h-screen text-slate-900 flex flex-col">
      <header className="bg-white/95 backdrop-blur border-b border-violet-100 shadow-sm relative lg:sticky lg:top-0 z-30">
        <div className="max-w-7xl mx-auto px-3 sm:px-4">
          {/* HÀNG 1: Thương hiệu — 4 Phân hệ — Chọn phòng & Menu Dữ liệu gọn nhẹ */}
          <div className="min-h-14 flex items-center justify-between gap-2 py-2 sm:gap-3">
            <button
              type="button"
              onClick={() => navigateToTab(1)}
              aria-label="Hệ thống tạo và kiểm soát chất lượng khảo thí · Về trang chủ"
              className="flex min-w-0 items-center gap-2 text-left cursor-pointer sm:gap-2.5"
            >
              <img src={assessmentLogo} alt="" width="32" height="32" className="shrink-0" />
              <h1 className="text-xs leading-tight sm:text-sm font-extrabold tracking-tight text-slate-900">
                <span className="sm:hidden text-sm">ExamGen</span>
                <span className="hidden sm:inline">Hệ thống tạo và kiểm soát chất lượng khảo thí</span>
              </h1>
            </button>

            <div
              className="hidden lg:flex items-center gap-1 bg-violet-50 p-1 rounded-xl"
              role="group"
              aria-label="Chuyển đổi phân hệ người dùng"
            >
              {ROLE_WORKSPACES.map((role) => {
                const RIcon = role.icon;
                const isRoleActive = activeRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    aria-pressed={isRoleActive}
                    onClick={() => handleSelectRole(role.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                      isRoleActive
                        ? 'bg-white text-violet-800 shadow-sm'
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
                className="min-h-11 max-w-28 sm:max-w-48 px-2.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/70 text-slate-700 text-xs font-semibold border border-transparent focus:border-violet-400 focus:outline-none cursor-pointer"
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
                  aria-label="Dữ liệu"
                  aria-expanded={dataMenuOpen}
                  onClick={() => setDataMenuOpen((v) => !v)}
                  className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-950 hover:bg-indigo-800 text-white text-xs font-semibold transition cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Dữ liệu</span>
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

                      {isDemo && examData.examId && (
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

                      {isDemo && <div className="border-t border-slate-100 my-1 pt-1 space-y-1">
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
                      </div>}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
            <div role="group" aria-label="Chế độ sử dụng" className="grid w-full grid-cols-2 rounded-xl border border-violet-100 bg-violet-50 p-1 text-xs sm:inline-flex sm:w-auto sm:text-sm">
              {[['demo', 'Trình diễn'], ['normal', 'Nhập dữ liệu']].map(([mode, label]) => {
                const selected = isDemo === (mode === 'demo');
                return <button key={mode} type="button" aria-pressed={selected} onClick={() => switchMode(mode)}
                  className={`min-h-11 rounded-lg px-2.5 py-1.5 font-semibold cursor-pointer ${selected ? (mode === 'demo' ? 'bg-violet-700 text-white shadow-sm' : 'bg-teal-800 text-white shadow-sm') : 'text-slate-600 hover:bg-white'}`}>{label}</button>;
              })}
            </div>
            <span className="text-xs text-slate-600">{isDemo ? 'Dữ liệu mô phỏng · Thuyết trình' : 'Dữ liệu kỳ thi của bạn'}</span>
          </div>

          {/* Thanh vai trò gọn cho màn hình nhỏ */}
          <div role="group" aria-label="Chuyển đổi phân hệ người dùng" className="grid grid-cols-2 sm:grid-cols-4 lg:hidden gap-1.5 pb-2">
            {ROLE_WORKSPACES.map((role) => {
              const RIcon = role.icon;
              const isRoleActive = activeRole === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  aria-pressed={isRoleActive}
                  onClick={() => handleSelectRole(role.id)}
                  className={`inline-flex min-h-11 items-center justify-center gap-1 px-2 py-1 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    isRoleActive
                      ? 'bg-indigo-950 text-white'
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
            <nav aria-label="Chức năng trong phân hệ" className="flex flex-wrap gap-1.5 py-2 border-t border-violet-100">
              {(ROLE_WORKSPACES.find((r) => r.id === activeRole)?.tabs || []).map((t) => {
                const IconComp = t.icon;
                const isActive = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => navigateToTab(t.id)}
                    className={`inline-flex min-h-11 lg:min-h-8 items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                      isActive
                        ? 'bg-violet-100 text-violet-900 font-semibold'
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

      <main className="max-w-7xl w-full min-w-0 mx-auto px-3 py-4 sm:px-4 sm:py-6 flex-1">
        {!isDemo && <ExamJourney
          activeTab={activeTab}
          onNavigate={navigateToTab}
          examReady={!examData.pending && examData.codes?.length > 0}
          seatingReady={!seatingData.error && roomStudents.length > 0 && seatingData.roster?.length === roomStudents.length && seatingData.unseated === 0}
          gradesReady={irtData.students.length > 0}
          questionCount={baseQuestions.length}
          bankQuestionCount={questionBank.length}
          codeCount={examData.codes?.length || 0}
          roomStudentCount={roomStudents.length}
          studentCount={seatingData.roster?.length || 0}
          gradeCount={irtData.students.length}
          roomName={currentRoom.roomName}
          seatingError={seatingData.error}
          unseatedCount={seatingData.unseated || 0}
        />}
        {!isDemo && !backendOnline && (
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <span role="status">{backendChecking ? 'Đang kiểm tra máy chủ…' : 'Chưa kết nối được máy chủ. Hãy bật máy chủ theo README rồi bấm thử kết nối lại.'}</span>
            <button type="button" disabled={backendChecking} onClick={() => {
              setBackendChecking(true);
              setBackendRetry(value => value + 1);
            }} className="rounded-lg border border-amber-300 px-3 py-1 font-semibold disabled:opacity-50">Kiểm tra lại</button>
          </div>
        )}
        {typeof activeTab === 'number' && (
          <p role="status" className="mb-4 text-sm text-slate-700 break-words">{importStatus}</p>
        )}
        <Suspense fallback={<div role="status" className="rounded-xl bg-white p-6 text-sm text-slate-600">Đang tải chức năng…</div>}>
        {activeTab === 1 && isDemo && (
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

        {activeTab === 1 && !isDemo && (
          <section className="rounded-3xl border border-violet-100 bg-white p-5 sm:p-7 space-y-5 shadow-sm">
            <h2 className="text-xl sm:text-2xl font-bold text-indigo-950">Tổ chức kỳ thi</h2>
            <p className="text-sm text-slate-600">
              {questionBank.length} câu trong ngân hàng · {allStudents.length} thí sinh · {examData.pending ? 'Chưa tạo đề' : numCodes + ' mã đề'}
            </p>
            <ol className="exam-steps grid gap-3">
              <li className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3">
                <div><h3 className="text-sm font-semibold">1. Nhập câu hỏi</h3><p className="text-xs text-slate-600">{questionBank.length ? questionBank.length + ' câu trong ngân hàng' : 'Chưa có câu hỏi đã nhập'}</p></div>
                <button type="button" onClick={() => navigateToTab(2)} className="px-3 py-2 text-sm font-semibold text-violet-800">Mở ngân hàng câu hỏi</button>
              </li>
              <li className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3">
                <div><h3 className="text-sm font-semibold">2. Tạo mã đề</h3><p className="text-xs text-slate-600">{examData.pending ? (baseQuestions.length ? 'Đã chọn ' + baseQuestions.length + ' câu' : 'Chọn ma trận trong ngân hàng câu hỏi') : numCodes + ' mã đề đã tạo'}</p></div>
                <button type="button" disabled={!baseQuestions.length} onClick={() => navigateToTab(3)} className="px-3 py-2 text-sm font-semibold text-violet-800 disabled:text-slate-400">Mở phần sinh mã</button>
              </li>
              <li className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3">
                <div><h3 className="text-sm font-semibold">3. Nhập thí sinh và xếp chỗ</h3><p className="text-xs text-slate-600">{allStudents.length} thí sinh đã nhập</p></div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="px-3 py-2 text-sm font-semibold text-violet-800 cursor-pointer">Tải danh sách thí sinh<input type="file" accept=".csv,.txt,.json" onChange={handleUploadStudentFile} className="sr-only" /></label>
                  <button type="button" disabled={examData.pending} onClick={() => navigateToTab(4)} className="px-3 py-2 text-sm font-semibold text-violet-800 disabled:text-slate-400">Mở sơ đồ ghế</button>
                </div>
              </li>
              <li className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3">
                <div><h3 className="text-sm font-semibold">4. Chấm bài và xem kết quả</h3><p className="text-xs text-slate-600">{irtData.students.length ? 'Đã có kết quả cho ' + irtData.students.length + ' thí sinh' : 'Nhập điểm tổng hoặc phiếu theo mã đề'}</p></div>
                <div className="flex flex-wrap items-center gap-2">
                  {examData.examId && <button type="button" onClick={() => downloadGradingTemplate(examData, seatingData.unseated ? [] : seatingData.roster)} className="px-3 py-2 text-sm font-semibold text-violet-800">Tải mẫu CSV chấm bài</button>}
                  <label className="px-3 py-2 text-sm font-semibold text-violet-800 cursor-pointer">Tải bảng điểm<input type="file" accept=".csv,.txt,.json" onChange={handleUploadScoresFile} className="sr-only" /></label>
                </div>
              </li>
            </ol>
            <form onSubmit={handleOpenSavedExam} className="space-y-2 border-t border-slate-100 pt-4">
              <label htmlFor="saved-exam-id" className="block text-sm font-semibold">ID kỳ thi đã lưu</label>
              <p id="saved-exam-help" className="text-sm text-slate-600">
                Trình duyệt điền sẵn ID lần mở hoặc tạo đề gần nhất. Bạn cũng có thể dán ID từ PDF hoặc mẫu CSV.
              </p>
              <div className="flex flex-wrap gap-2">
                <input id="saved-exam-id" required value={savedExamId} spellCheck={false} autoCapitalize="off"
                  aria-describedby="saved-exam-help" disabled={openingExam}
                  onChange={e => setSavedExamId(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm" />
                <button type="submit" disabled={openingExam || !backendOnline} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-50">
                  {openingExam ? 'Đang mở…' : 'Mở đề đã lưu'}
                </button>
              </div>
            </form>
          </section>
        )}
        {activeTab === 2 && (
          <Tab2
            isDemo={isDemo}
            questions={questionBank}
            setQuestions={setQuestionBank}
            onLockBaseExam={handleLockBaseExam}
            subjectName={subjectName}
            setSubjectName={setSubjectName}
          />
        )}

        {activeTab === 3 && (
          <Tab3
            isDemo={isDemo}
            backendOnline={backendOnline}
            baseQuestions={baseQuestions}
            examData={examData}
            setExamData={commitExam}
            numCodes={numCodes}
            examTitle={examTitle}
            setExamTitle={setExamTitle}
            examDate={examDate}
            setExamDate={setExamDate}
            subjectName={subjectName}
            setSubjectName={setSubjectName}
            seatingData={seatingData.error ? null : seatingData}
            roomConfig={roomConfig}
            irtData={irtData}
            onProceedSeating={() => navigateToTab(4)}
            onNavigateQuestions={() => navigateToTab(2)}
          />
        )}

        {activeTab === 4 && (
          <Tab4
            key={currentRoom.roomId}
            rows={rows}
            setRows={rows => updateRoom({ rows })}
            cols={cols}
            setCols={cols => updateRoom({ cols })}
            radius={radius}
            setRadius={radius => updateRoom({ radius })}
            broken={broken}
            setBroken={seats => updateRoom({ brokenSeats: [...seats] })}
            onResetRoom={resetCurrentRoom}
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
            isDemo={isDemo}
            key={irtData.students[0]?.studentId + '-' + irtData.students.length}
            baseQuestions={baseQuestions}
            examData={examData}
            irtData={irtData}
            setIrtData={data => { setIrtData(data); setImportStatus('Dữ liệu mô phỏng'); }}
          />
        )}

        {activeTab === 7 && (
          <Tab7
            isDemo={isDemo}
            seatingData={seatingData}
            irtData={irtData}
          />
        )}


        {activeTab === 'student' && !seatingData.roster.length && (
          <p role="status">{seatingData.error || 'Chưa có thí sinh được xếp chỗ trong phòng này.'}</p>
        )}
        {activeTab === 'student' && seatingData.roster.length > 0 && (
          <StudentPortal
            key={`${selectedRoomId}-${examData.examId || examData.codes?.map(code => code.items?.map(item => item.id).join('.')).join('|') || 'no-exam'}`}
            isDemo={isDemo}
            seatingData={seatingData}
            examData={examData}
            baseQuestions={baseQuestions}
            durationMinutes={examData.durationMinutes}
            rows={rows}
            cols={cols}
            broken={broken}
            roomName={currentRoom.roomName}
            subjectName={subjectName}
          />
        )}

        {active && activeTab === 'observer' && (
          <ObserverPortal
            seatingData={seatingData}
            examData={examData}
            irtData={irtData}
            roomName={currentRoom.roomName}
            onOpenExam={() => navigateToTab(baseQuestions.length ? 3 : 2)}
            onOpenSeating={() => navigateToTab(4)}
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
