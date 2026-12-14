// src/App.jsx
import React, { useState, useMemo, useEffect } from 'react';
import { RotateCcw, Users, FileSpreadsheet, CheckCircle2, Home, GraduationCap, ShieldCheck, Eye, BookOpen } from 'lucide-react';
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
  parseScoresOrResponsesFile,
  detectCollusionWollack,
} from './core/examgenCore';
import { checkBackendHealth, fetchQuestionBank3000 } from './services/api';
import Tab1 from './components/Tab1';
import Tab2 from './components/Tab2';
import Tab3 from './components/Tab3';
import Tab4 from './components/Tab4';
import Tab5 from './components/Tab5';
import Tab6 from './components/Tab6';
import Tab7 from './components/Tab7';
import Tab8 from './components/Tab8';
import StudentPortal from './components/StudentPortal';
import ObserverPortal from './components/ObserverPortal';

const SOFT_FONT_STYLE = {
  fontFamily:
    '"Be Vietnam Pro", "Plus Jakarta Sans", "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
};

export default function App() {
  const [activeTab, setActiveTab] = useState(1);
  const [activeRole, setActiveRole] = useState('lecturer');

  const ROLE_WORKSPACES = [
    {
      id: 'lecturer',
      label: 'Giảng viên',
      icon: BookOpen,
      tabs: [
        { id: 1, label: 'Tổng quan', icon: Home },
        { id: 2, label: 'Ngân hàng câu hỏi' },
        { id: 3, label: 'Trộn mã đề & Cân bằng độ khó' },
        { id: 6, label: 'Đánh giá chất lượng đề & điểm' },
      ],
    },
    {
      id: 'proctor',
      label: 'Cán bộ Khảo thí',
      icon: ShieldCheck,
      tabs: [
        { id: 4, label: 'Sơ đồ chỗ ngồi chống nhìn bài' },
        { id: 5, label: 'So sánh phương án xếp chỗ' },
        { id: 7, label: 'Chấm phiếu & Phát hiện sao chép' },
      ],
    },
    {
      id: 'student',
      label: 'Sinh viên / Thí sinh',
      icon: GraduationCap,
      tabs: [{ id: 'student', label: 'Tra cứu SBD, Thi thử & Phiếu điểm' }],
    },
    {
      id: 'observer',
      label: 'Hội đồng giám sát',
      icon: Eye,
      tabs: [
        { id: 'observer', label: 'Giám sát minh bạch kỳ thi' },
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
  const [uploadedScores, setUploadedScores] = useState([]);
  const [importStatus, setImportStatus] = useState(
    'Có sẵn dữ liệu mẫu — bạn có thể tải dữ liệu mới bất cứ lúc nào'
  );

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
            part: q.part || 1,
            mode: q.mode || 'abcd',
            typeLabel: q.typeLabel || 'Trắc nghiệm ABCD',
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
    if (mode === '40seats') {
      const demo40 = Array.from({ length: 40 }, (_, i) => ({
        studentId: `SV${String(i + 1).padStart(3, '0')}`,
        fullName: `Thí sinh Mẫu ${i + 1}`,
        roomId: 'P01',
      }));
      setDemoRoomOverride({ rows: 5, cols: 8, brokenSeats: [] });
      setAllStudents(demo40);
      setSelectedRoomId('P01');
      setRows(5);
      setCols(8);
      setBroken(new Set());
      setIrtData(simulateAndAnalyzeIRT(40, baseQuestions, demo40, uploadedScores));
      setImportStatus('Đã kích hoạt Demo 40 chỗ (1 phòng 5×8)');
    } else if (mode === '200students') {
      const demo200 = Array.from({ length: 200 }, (_, i) => ({
        studentId: `SV${String(i + 1).padStart(3, '0')}`,
        fullName: `Thí sinh Mẫu ${i + 1}`,
        roomId: `P0${Math.floor(i / 40) + 1}`,
      }));
      setDemoRoomOverride({ rows: 5, cols: 8, brokenSeats: [] });
      setAllStudents(demo200);
      setSelectedRoomId('P01');
      setRows(5);
      setCols(8);
      setBroken(new Set());
      setIrtData(simulateAndAnalyzeIRT(200, baseQuestions, demo200, uploadedScores));
      setImportStatus('Đã kích hoạt Demo 200 thí sinh (5 phòng × 40 chỗ)');
    }
  };


  const [numCodes, setNumCodes] = useState(6);
  const [examData, setExamData] = useState(() =>
    generateExamCodes(DISCRETE_MATH_QUESTIONS, 6, DISCRETE_MATH_QUESTIONS.length, 'latin')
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
    return matched.length > 0 ? matched : allStudents;
  }, [allStudents, selectedRoomId]);

  const seatingData = useMemo(
    () => solveKingGraphSeating(rows, cols, radius, broken, roomStudents, numCodes),
    [rows, cols, radius, broken, roomStudents, numCodes]
  );


  const roomConfig = useMemo(
    () => ({ rows, cols, radius, brokenSeats: broken }),
    [rows, cols, radius, broken]
  );

  const [irtData, setIrtData] = useState(() =>
    simulateAndAnalyzeIRT(
      DISCRETE_MATH_STUDENTS.length,
      DISCRETE_MATH_QUESTIONS,
      DISCRETE_MATH_STUDENTS,
      []
    )
  );

  const suspectedIds = useMemo(() => {
    const res = detectCollusionWollack(seatingData?.roster || [], irtData?.students || [], 3.0);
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

  const handleLockBaseExam = (selectedQuestions, newSubject) => {
    if (!selectedQuestions || selectedQuestions.length < 2) return;
    if (newSubject) setSubjectName(newSubject);
    setBaseQuestions(selectedQuestions);
    setExamData(generateExamCodes(selectedQuestions, numCodes, selectedQuestions.length, 'latin'));
    setIrtData(
      simulateAndAnalyzeIRT(allStudents.length, selectedQuestions, allStudents, uploadedScores)
    );
    setImportStatus(`Đã cập nhật bộ đề mới cho môn ${newSubject || subjectName}`);
    navigateToTab(3);
  };

  const handleActivateDiscreteMode = () => {
    setSubjectName(DISCRETE_MATH_EXAM_META.subjectName);
    setExamTitle(DISCRETE_MATH_EXAM_META.examTitle);
    setBaseQuestions(DISCRETE_MATH_QUESTIONS);
    setExamData(
      generateExamCodes(DISCRETE_MATH_QUESTIONS, numCodes, DISCRETE_MATH_QUESTIONS.length, 'latin')
    );
    setIrtData(
      simulateAndAnalyzeIRT(
        allStudents.length,
        DISCRETE_MATH_QUESTIONS,
        allStudents,
        uploadedScores
      )
    );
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

        setIrtData(
          simulateAndAnalyzeIRT(parsedStudents.length, baseQuestions, parsedStudents, uploadedScores)
        );
        setImportStatus(`Đã nạp danh sách mới từ tệp ${file.name}`);
      } catch (err) {
        setImportStatus(`Không thể đọc tệp danh sách: ${err.message}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleUploadScoresFile = (e) => {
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
          setImportStatus(`Chưa tìm thấy dữ liệu điểm hợp lệ trong tệp ${file.name}`);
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
  };

  const handleResetDemoData = () => {
    setDemoRoomOverride(null);
    setExamTitle(DISCRETE_MATH_EXAM_META.examTitle);
    setSubjectName(DISCRETE_MATH_EXAM_META.subjectName);
    setExamDate(DISCRETE_MATH_EXAM_META.examDate);
    setQuestionBank(DISCRETE_MATH_QUESTIONS);
    setBaseQuestions(DISCRETE_MATH_QUESTIONS);
    setAllStudents(DISCRETE_MATH_STUDENTS);
    setUploadedScores([]);
    setSelectedRoomId('P01');

    const r0 = DISCRETE_MATH_ROOMS[0];
    setRows(r0.rows);
    setCols(r0.cols);
    setRadius(r0.radius);
    setBroken(new Set(r0.brokenSeats));

    setExamData(
      generateExamCodes(DISCRETE_MATH_QUESTIONS, numCodes, DISCRETE_MATH_QUESTIONS.length, 'latin')
    );
    setIrtData(
      simulateAndAnalyzeIRT(
        DISCRETE_MATH_STUDENTS.length,
        DISCRETE_MATH_QUESTIONS,
        DISCRETE_MATH_STUDENTS,
        []
      )
    );
    setImportStatus('Đã khôi phục dữ liệu mẫu ban đầu');
  };

  return (
    <div style={SOFT_FONT_STYLE} className="min-h-screen bg-slate-50/80 text-slate-900 flex flex-col">
      <header className="bg-white/95 backdrop-blur border-b border-slate-200/80 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigateToTab(1)}
                className="flex items-center gap-2.5 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 pl-0.5">
                  <span
                    aria-hidden="true"
                    className="h-7 w-1 rounded-full bg-gradient-to-b from-violet-600 to-teal-500 shrink-0"
                  />
                  <h1 className="text-lg sm:text-xl font-extrabold tracking-tight leading-snug text-slate-900">
                    Hệ thống sinh hoán vị đề thi học phần{' '}
                    <span className="bg-gradient-to-r from-violet-600 to-teal-600 bg-clip-text text-transparent">
                      và thống kê điểm số
                    </span>
                  </h1>
                </div>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 text-xs font-medium cursor-pointer transition">
                <Users className="w-3.5 h-3.5 text-violet-600" />
                <span>Tải danh sách</span>
                <input
                  type="file"
                  accept=".csv,.txt,.json"
                  onChange={handleUploadStudentFile}
                  className="hidden"
                />
              </label>

              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer transition">
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Tải bảng điểm</span>
                <input
                  type="file"
                  accept=".csv,.txt,.json"
                  onChange={handleUploadScoresFile}
                  className="hidden"
                />
              </label>

              <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${backendOnline ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                {backendOnline ? 'FastAPI Online' : 'Local Fallback'}
              </span>

              <button
                type="button"
                onClick={() => handleLoadDemoPreset('40seats')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-medium cursor-pointer transition"
              >
                <span>Demo 40 chỗ</span>
              </button>

              <button
                type="button"
                onClick={() => handleLoadDemoPreset('200students')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-medium cursor-pointer transition"
              >
                <span>Demo 200 TS</span>
              </button>

              <button
                type="button"
                onClick={handleResetDemoData}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium cursor-pointer transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Dữ liệu gốc</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="inline-flex items-center gap-1.5 text-slate-600">
              <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <span>{importStatus}</span>
            </div>

            <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-full">
              {roomList.map((r) => {
                const isSelected = r.roomId === selectedRoomId;
                return (
                  <button
                    key={r.roomId}
                    type="button"
                    onClick={() => handleSelectRoom(r.roomId)}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition cursor-pointer ${
                      isSelected
                        ? 'bg-violet-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:bg-white hover:text-slate-900'
                    }`}
                  >
                    {r.roomId}
                  </button>
                );
              })}
            </div>
          </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Chuyển đổi phân hệ người dùng">
              {ROLE_WORKSPACES.map((role) => {
                const RIcon = role.icon;
                const isRoleActive = activeRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => handleSelectRole(role.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer border ${
                      isRoleActive
                        ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <RIcon className="w-3.5 h-3.5" />
                    <span>{role.label}</span>
                  </button>
                );
              })}
            </div>

            <nav className="flex overflow-x-auto gap-1.5">
              {(ROLE_WORKSPACES.find((r) => r.id === activeRole)?.tabs || []).map((t) => {
                const IconComp = t.icon;
                const isActive = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => navigateToTab(t.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition cursor-pointer ${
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
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 py-6 flex-1">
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
            setExamData={setExamData}
            numCodes={numCodes}
            setNumCodes={setNumCodes}
            examTitle={`${examTitle} — ${currentRoom.roomName}`}
            examDate={examDate}
            subjectName={subjectName}
            seatingData={seatingData}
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
            baseQuestions={baseQuestions}
            examData={examData}
            irtData={irtData}
            setIrtData={setIrtData}
          />
        )}

        {activeTab === 7 && (
          <Tab7
            seatingData={seatingData}
            irtData={irtData}
          />
        )}


        {activeTab === 'student' && (
          <StudentPortal
            allStudents={allStudents}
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

        {activeTab === 'observer' && (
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
      </main>

      <footer className="bg-white border-t border-slate-200/70 py-4 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center justify-between gap-2">
          <span>ExamGen • Hỗ trợ soạn đề, xếp chỗ và phân tích kết quả</span>
          <span>Hỗ trợ nạp tệp CSV, TXT và JSON</span>
        </div>
      </footer>
    </div>
  );
}