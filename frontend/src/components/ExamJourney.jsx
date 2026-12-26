import React from 'react';
import { ArrowRight, Check, CircleAlert, CircleDashed, ClipboardCheck, FileText, MapPinned, UsersRound } from 'lucide-react';

function pageStage(tab) {
  if (tab === 2 || tab === 3) return 1;
  if (tab === 4 || tab === 5) return 2;
  if (tab === 'student') return 3;
  if (tab === 6 || tab === 7 || tab === 1) return 4;
  return 0;
}

function StateIcon({ state }) {
  if (state === 'done') return <Check className="h-4 w-4" aria-hidden="true" />;
  if (state === 'blocked') return <CircleDashed className="h-4 w-4" aria-hidden="true" />;
  if (state === 'issue') return <CircleAlert className="h-4 w-4" aria-hidden="true" />;
  return <span className="text-sm font-bold" aria-hidden="true">→</span>;
}

export default function ExamJourney({
  activeTab,
  onNavigate,
  examReady,
  seatingReady,
  gradesReady,
  questionCount,
  bankQuestionCount,
  codeCount,
  roomStudentCount,
  studentCount,
  gradeCount,
  roomName,
  seatingError,
  unseatedCount,
}) {
  const current = pageStage(activeTab);
  const doneCount = Number(examReady) + Number(seatingReady) + Number(gradesReady);
  const progress = Math.round((doneCount / 3) * 100);

  const examDetail = examReady
    ? `${questionCount} câu · ${codeCount} mã đã tạo`
    : questionCount
      ? `${questionCount} câu đã chọn · cần tạo mã`
      : bankQuestionCount
        ? `${bankQuestionCount} câu trong ngân hàng · cần chọn câu`
        : 'Chưa có câu hỏi trong ngân hàng';
  const roomDetail = !examReady
    ? 'Tạo mã đề trước khi xếp chỗ'
    : !roomStudentCount
      ? 'Chưa có thí sinh trong phòng này'
      : seatingError
        ? seatingError
        : seatingReady
          ? `${studentCount}/${roomStudentCount} thí sinh đã được xếp`
          : `${unseatedCount} thí sinh chưa có ghế hợp lệ`;
  const seatingLoading = Boolean(seatingError?.startsWith('Đang '));
  const studentDetail = seatingReady
    ? `Tra cứu được thẻ tại ${roomName}`
    : 'Mở sau khi phòng hiện tại xếp chỗ hợp lệ';
  const gradeDetail = gradesReady
    ? `Đã nhận bảng điểm của ${gradeCount} thí sinh`
    : 'Chưa có bảng điểm cho kỳ thi này';

  const steps = [
    {
      title: 'Soạn và tạo đề',
      owner: 'Giảng viên',
      icon: FileText,
      state: examReady ? 'done' : current === 1 ? 'active' : 'todo',
      detail: examDetail,
      action: examReady ? 'Xem mã đề' : questionCount ? 'Tiếp tục tạo mã' : 'Mở ngân hàng câu hỏi',
      target: examReady || questionCount ? 3 : 2,
      disabled: false,
      complete: examReady,
    },
    {
      title: 'Nhập thí sinh và xếp chỗ',
      owner: 'Khảo thí',
      icon: MapPinned,
      state: !examReady ? 'blocked' : seatingLoading ? 'loading' : seatingError ? 'issue' : seatingReady ? 'done' : current === 2 ? 'active' : 'todo',
      detail: roomDetail,
      action: !examReady ? 'Chờ tạo đề' : roomStudentCount ? 'Mở sơ đồ phòng' : 'Nhập danh sách thí sinh',
      target: !roomStudentCount ? 1 : 4,
      disabled: !examReady,
      complete: seatingReady,
    },
    {
      title: 'Tra cứu thẻ dự thi',
      owner: 'Sinh viên',
      icon: UsersRound,
      state: !seatingReady ? 'blocked' : current === 3 ? 'active' : 'ready',
      detail: studentDetail,
      action: seatingReady ? 'Mở tra cứu' : 'Chờ xếp chỗ',
      target: 'student',
      disabled: !seatingReady,
      complete: false,
    },
    {
      title: 'Chấm và xem thống kê',
      owner: 'Giảng viên',
      icon: ClipboardCheck,
      state: gradesReady ? 'done' : current === 4 ? 'active' : 'todo',
      detail: gradeDetail,
      action: gradesReady ? 'Mở thống kê' : 'Nhập bảng điểm',
      target: gradesReady ? 6 : 1,
      disabled: false,
      complete: gradesReady,
    },
  ];

  const nextStep = steps.find((step) => step.title !== 'Tra cứu thẻ dự thi' && !step.complete && step.state !== 'blocked') || steps[3];
  const statusLabel = (step) => {
    if (step.state === 'done') return 'Hoàn tất';
    if (step.state === 'blocked') return 'Đang chờ';
    if (step.state === 'issue') return 'Cần xử lý';
    if (step.state === 'loading') return 'Đang tính';
    if (step.state === 'active') return 'Đang mở';
    return 'Chưa làm';
  };

  return (
    <section aria-label="Checklist tiến độ kỳ thi" className="mb-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900">Checklist kỳ thi</h2>
            <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-semibold text-teal-800">Normal mode</span>
            <span className="text-[11px] text-slate-500">Xếp chỗ đang theo {roomName}</span>
          </div>
          <div className="mt-2 flex items-center gap-2.5">
            <div className="h-2 min-w-24 flex-1 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="Mốc dữ liệu hoàn tất" aria-valuemin={0} aria-valuemax={3} aria-valuenow={doneCount}>
              <div className="h-full rounded-full bg-teal-600 transition-all" style={{ width: `${progress}%` }} />
            </div>
            <span className="shrink-0 text-[11px] font-semibold text-slate-700">{doneCount}/3 mốc dữ liệu</span>
          </div>
        </div>
        <button type="button" onClick={() => onNavigate(nextStep.target)} disabled={nextStep.disabled || nextStep.complete}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-indigo-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-900 disabled:cursor-not-allowed disabled:opacity-50">
          {nextStep.complete ? 'Mọi mốc đã hoàn tất' : `Tiếp tục · ${nextStep.action}`}
          {!nextStep.complete && <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
        </button>
      </div>

      <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((step, index) => {
          const Icon = step.icon;
          const isCurrent = current === index + 1;
          const done = step.state === 'done';
          return (
            <li key={step.title}>
              <article className={`flex h-full min-w-0 flex-col rounded-xl border p-3 ${
                isCurrent ? 'border-violet-300 bg-violet-50/70' : done ? 'border-teal-200 bg-teal-50/60' : step.state === 'issue' ? 'border-amber-300 bg-amber-50/60' : step.state === 'loading' ? 'border-sky-200 bg-sky-50/60' : 'border-slate-200 bg-slate-50'
              }`}>
                <div className="flex items-start gap-2.5">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    done ? 'bg-teal-700 text-white' : step.state === 'issue' ? 'bg-amber-600 text-white' : step.state === 'loading' ? 'bg-sky-700 text-white' : isCurrent ? 'bg-violet-700 text-white' : 'bg-white text-slate-500 ring-1 ring-slate-200'
                  }`}>
                    {done || step.state === 'issue' ? <StateIcon state={step.state} /> : <Icon className="h-4 w-4" aria-hidden="true" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <h3 className="text-xs font-bold text-slate-900">{index + 1}. {step.title}</h3>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        done ? 'bg-teal-100 text-teal-900' : step.state === 'issue' ? 'bg-amber-100 text-amber-900' : step.state === 'loading' ? 'bg-sky-100 text-sky-900' : step.state === 'blocked' ? 'bg-slate-200 text-slate-700' : isCurrent ? 'bg-violet-100 text-violet-900' : 'bg-white text-slate-600'
                      }`}>{statusLabel(step)}</span>
                    </div>
                    <p className="mt-0.5 text-[10px] font-medium text-slate-500">{step.owner}</p>
                  </div>
                </div>
                <p className="mt-3 min-h-9 text-[11px] leading-snug text-slate-700">{step.detail}</p>
                <button type="button" disabled={step.disabled} onClick={() => onNavigate(step.target)}
                  className="mt-2 inline-flex min-h-9 w-full items-center justify-between rounded-lg border border-white/80 bg-white/80 px-2.5 text-left text-[11px] font-semibold text-slate-800 hover:bg-white disabled:cursor-not-allowed disabled:text-slate-400">
                  <span>{step.action}</span>
                  {step.disabled ? <CircleDashed className="h-3.5 w-3.5" aria-hidden="true" /> : <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                </button>
              </article>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-[10px] text-slate-500">Mốc dữ liệu gồm đề, xếp chỗ và bảng điểm. Tra cứu của sinh viên mở khi phòng đang chọn đã xếp đủ người.</p>
    </section>
  );
}
