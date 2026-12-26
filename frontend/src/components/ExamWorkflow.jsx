import React from 'react';
import { Check, FileText, ListChecks, Shuffle } from 'lucide-react';

const STEPS = [
  { title: 'Chuẩn bị câu hỏi', detail: 'Chọn dữ liệu và cấu trúc đề', icon: ListChecks },
  { title: 'Tạo mã đề', detail: 'Thiết lập số mã và độ khác nhau', icon: Shuffle },
  { title: 'Xuất đề', detail: 'Tải đề phát thi và đáp án', icon: FileText },
];

export default function ExamWorkflow({ isDemo, stage, questionCount = 0 }) {
  return (
    <section aria-label="Quy trình tạo và phát đề" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-violet-700">Quy trình tạo đề</p>
          <p className="mt-1 text-sm text-slate-700">
            {isDemo
              ? 'Trình diễn dùng dữ liệu mẫu trong trình duyệt. Chọn cấu trúc ở bước tạo mã.'
              : 'Nhập câu hỏi vào ngân hàng, chọn câu theo ma trận rồi tạo và xuất đề.'}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${isDemo ? 'bg-violet-50 text-violet-800' : 'bg-teal-50 text-teal-800'}`}>
          {isDemo ? 'Dữ liệu mẫu' : 'Dữ liệu kỳ thi'}
        </span>
      </div>

      <ol className="grid gap-2 sm:grid-cols-3">
        {STEPS.map((item, index) => {
          const number = index + 1;
          const Icon = item.icon;
          const complete = number < stage;
          const current = number === stage;
          return (
            <li key={item.title} aria-current={current ? 'step' : undefined}
              className={`flex min-w-0 items-center gap-3 rounded-xl border p-3 ${
                current ? 'border-violet-300 bg-violet-50' : complete ? 'border-teal-200 bg-teal-50/70' : 'border-slate-200 bg-slate-50'
              }`}>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                current ? 'bg-violet-700 text-white' : complete ? 'bg-teal-700 text-white' : 'bg-white text-slate-500 ring-1 ring-slate-200'
              }`}>
                {complete ? <Check className="h-4 w-4" aria-hidden="true" /> : <Icon className="h-4 w-4" aria-hidden="true" />}
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold text-slate-900">{number}. {item.title}</span>
                <span className="mt-0.5 block text-[11px] leading-snug text-slate-600">{item.detail}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-slate-600" role="status">
        {stage === 1
          ? `Đang ở bước 1. ${questionCount ? `Đã có ${questionCount} câu trong ngân hàng.` : 'Hãy nhập câu hỏi để bắt đầu.'}`
          : stage === 2
          ? `Đang ở bước 2. ${questionCount} câu đã được chọn cho đề.`
          : 'Mã đề đã được tạo. Kiểm tra bản xem trước rồi tải PDF phát thi và PDF đáp án.'}
      </p>
    </section>
  );
}
