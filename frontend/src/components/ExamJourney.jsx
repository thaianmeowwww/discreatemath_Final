import React from 'react';
import { Check, ClipboardCheck, FileText, MapPinned, UsersRound } from 'lucide-react';

const JOURNEY = [
  { title: 'Giảng viên', detail: 'Chọn câu và tạo mã', icon: FileText },
  { title: 'Khảo thí', detail: 'Nhập danh sách, xếp chỗ', icon: MapPinned },
  { title: 'Sinh viên', detail: 'Tra cứu phòng, ghế, mã', icon: UsersRound },
  { title: 'Chấm & thống kê', detail: 'Nạp điểm, xem kết quả', icon: ClipboardCheck },
];

function pageStage(tab) {
  if (tab === 2 || tab === 3) return 1;
  if (tab === 4 || tab === 5) return 2;
  if (tab === 'student') return 3;
  if (tab === 6 || tab === 7 || tab === 1) return 4;
  return 0;
}

export default function ExamJourney({ activeTab, onNavigate, examReady, seatingReady, gradesReady, questionCount, codeCount, rosterCount, studentCount, gradeCount }) {
  const current = pageStage(activeTab);
  const complete = [examReady, seatingReady, false, gradesReady];
  const disabled = [false, !examReady, !seatingReady, false];
  const summaries = [
    examReady ? `${questionCount} câu · ${codeCount} mã đã tạo` : 'Chưa có bộ mã đề',
    seatingReady ? `${studentCount} thí sinh đã xếp chỗ` : rosterCount ? `Đã nhập ${rosterCount} thí sinh · cần xếp chỗ` : 'Tải danh sách ở Tổng quan',
    seatingReady ? 'Có thể tra cứu thẻ dự thi' : 'Chờ hoàn tất sơ đồ chỗ ngồi',
    gradesReady ? `Đã nhận kết quả của ${gradeCount} thí sinh` : 'Nạp bảng điểm ở Tổng quan',
  ];

  return (
    <nav aria-label="Quy trình kỳ thi" className="mb-4 rounded-2xl border border-teal-200 bg-white p-3 shadow-xs sm:p-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Quy trình kỳ thi</h2>
          <p className="mt-0.5 text-xs text-slate-600">Đi lần lượt từ soạn đề đến thống kê. Các bước sau mở khi đã có dữ liệu cần thiết.</p>
        </div>
        <span className="rounded-full bg-teal-50 px-3 py-1 text-[11px] font-semibold text-teal-800">Normal mode · Dữ liệu kỳ thi</span>
      </div>
      <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {JOURNEY.map((item, index) => {
          const number = index + 1;
          const Icon = item.icon;
          const isCurrent = current === number;
          const isDone = complete[index];
          return (
            <li key={item.title}>
              <button type="button" aria-current={isCurrent ? 'step' : undefined}
                disabled={disabled[index]} onClick={() => onNavigate(number)}
                className={`flex min-h-[76px] w-full items-center gap-3 rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  isCurrent ? 'border-violet-300 bg-violet-50' : isDone ? 'border-teal-200 bg-teal-50/70' : 'border-slate-200 bg-slate-50 hover:bg-white'
                }`}>
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  isCurrent ? 'bg-violet-700 text-white' : isDone ? 'bg-teal-700 text-white' : 'bg-white text-slate-500 ring-1 ring-slate-200'
                }`}>
                  {isDone ? <Check className="h-4 w-4" aria-hidden="true" /> : <Icon className="h-4 w-4" aria-hidden="true" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-slate-900">{number}. {item.title}</span>
                  <span className="mt-0.5 block text-[11px] text-slate-600">{item.detail}</span>
                  <span className="mt-1 block text-[10px] leading-snug text-slate-500">{summaries[index]}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
