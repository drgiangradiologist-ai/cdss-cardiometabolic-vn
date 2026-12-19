import { useMemo, useState } from 'react'
import { emptyPatient, type PatientInput } from '../types/clinical'
import { runCDSS } from '../engine'
import { MOCK_CASES } from '../data/mockCases'
import { InputPanel } from './components/InputPanel'
import { Results } from './components/Results'

/**
 * Privacy-first: dữ liệu ca bệnh CHỈ nằm trong bộ nhớ React của tab hiện tại.
 * Không localStorage/sessionStorage/IndexedDB, không cookie, không gọi mạng. Đóng tab hoặc "Xóa ca mới" = xóa sạch.
 */
export default function App() {
  const [p, setP] = useState<PatientInput>(emptyPatient)
  const [caseId, setCaseId] = useState('')
  const result = useMemo(() => runCDSS(p), [p])

  const loadCase = (id: string) => {
    setCaseId(id)
    const m = MOCK_CASES.find((c) => c.id === id)
    setP(m ? structuredClone(m.input) : emptyPatient())
  }
  const clear = () => { setCaseId(''); setP(emptyPatient()) }
  const summary = MOCK_CASES.find((c) => c.id === caseId)?.summary

  return (
    <div className="min-h-screen">
      <header className="z-10 lg:sticky lg:top-0 border-b border-teal-800 bg-teal-700 text-white shadow">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-3 px-4 py-2">
          <div className="mr-auto">
            <h1 className="text-base font-bold leading-tight sm:text-lg">Trợ lý CDSS Nội tiết – Chuyển hóa – Tim mạch</h1>
            <p className="text-[11px] text-teal-100">Hỗ trợ quyết định lâm sàng THAM KHẢO cho bác sĩ · Ưu tiên BYT/VADE → ADA · ESC · KDIGO · ATA</p>
          </div>
          <select aria-label="Chọn ca bệnh mẫu" className="no-print max-w-[320px] rounded bg-white px-2 py-1 text-sm text-slate-800" value={caseId} onChange={(e) => loadCase(e.target.value)}>
            <option value="">— Ca bệnh mẫu (demo) —</option>
            {MOCK_CASES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <button type="button" onClick={clear} className="no-print rounded bg-white px-3 py-1 text-sm font-semibold text-teal-800 hover:bg-teal-50">🧹 Xóa ca mới</button>
          {window.self === window.top && <button type="button" onClick={() => window.print()} className="no-print rounded border border-white/60 px-3 py-1 text-sm hover:bg-teal-600">In</button>}
        </div>
        <div className="bg-amber-300 px-4 py-1 text-center text-[11px] font-medium text-amber-950 sm:text-xs">
          ⚠ Công cụ hỗ trợ tham khảo cho bác sĩ – KHÔNG thay thế phán đoán lâm sàng và hồ sơ bệnh án chính thức. Mọi khuyến cáo phải đối chiếu bản cập nhật tại thời điểm khám.
          🔒 Không lưu dữ liệu: ca bệnh chỉ nằm trong bộ nhớ tab này, không gửi lên máy chủ. Không nhập họ tên/số hồ sơ.
        </div>
      </header>

      <main className="mx-auto grid max-w-[1500px] grid-cols-1 gap-4 px-4 py-4 lg:grid-cols-[minmax(360px,440px)_1fr]">
        <aside className="no-print lg:sticky lg:top-[92px] lg:max-h-[calc(100vh-100px)] lg:overflow-y-auto lg:pr-1">
          <a href="#results" className="mb-2 block rounded-lg bg-slate-800 px-3 py-2 text-center text-sm font-semibold text-white lg:hidden">↓ Xem kết quả ({result.alerts.filter((a) => a.severity === 'critical').length} cảnh báo đỏ)</a>
          {summary && <div className="mb-2 rounded-lg border border-teal-200 bg-teal-50 p-2 text-xs text-teal-900"><b>Ca mẫu:</b> {summary}</div>}
          <InputPanel p={p} set={(fn) => setP((s) => fn(s))} />
        </aside>
        <section id="results" aria-live="polite"><Results r={result} /></section>
      </main>

      <footer className="mx-auto max-w-[1500px] px-4 pb-6 text-[11px] text-slate-500">
        Phiên bản 1.0 · Nội dung khuyến cáo rà soát 12/2026 · Ngưỡng/khoảng tham chiếu xét nghiệm có thể khác theo phòng xét nghiệm. Các nguồn đánh dấu ◔ cần đối chiếu văn bản gốc trước khi dùng cho hội chẩn chính thức.
      </footer>
    </div>
  )
}
