import { useState, type ReactNode } from 'react'
import type { CDSSResult, Citation, RecommendationCard } from '../../types/clinical'
import { SOURCES, VERIFY_NOTICE, formatCitation } from '../../guidelines'
import { GUIDELINE_MATRIX } from '../../guidelines/matrix'
import { COST_LABEL, DRUG_INDEX, drugName } from '../../engine/drugs'
import { DISPO_STYLE, PILLAR_LABEL, SEV_LABEL, SEV_STYLE } from '../labels'

function Cites({ cs }: { cs: Citation[] }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1">
      {cs.map((c, i) => {
        const s = SOURCES[c.sourceId]
        return (
          <span key={i} title={s ? `${s.title}${s.note ? ' — ' + s.note : ''}` : ''}
            className={`rounded border px-1.5 py-0.5 text-[11px] leading-tight ${s?.region === 'VN' ? 'border-rose-300 bg-rose-50 text-rose-800' : 'border-indigo-200 bg-indigo-50 text-indigo-800'}`}>
            {formatCitation(c)}{s?.verification === 'to_verify' && <span className="ml-1 text-amber-700" title="Nguồn cần đối chiếu văn bản gốc">◔</span>}
          </span>
        )
      })}
      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-900">⚠ {VERIFY_NOTICE}</span>
    </div>
  )
}

function RecCard({ c }: { c: RecommendationCard }) {
  return (
    <article className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-sm font-semibold text-slate-900">{c.title}</h4>
        <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-slate-500">{PILLAR_LABEL[c.pillar]} · ưu tiên {c.priority}</span>
      </div>
      {c.rationale && <p className="mt-1 rounded bg-teal-50 px-2 py-1 text-sm text-teal-900"><b>Áp dụng cho ca này: </b>{c.rationale}</p>}
      <p className="mt-1 text-sm text-slate-700">{c.statement}</p>
      {c.drugs && c.drugs.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1">
          <span className="text-xs text-slate-500">Lựa chọn thuốc (đã sàng lọc an toàn):</span>
          {c.drugs.map((d) => <span key={d} title={COST_LABEL[DRUG_INDEX.get(d)?.cost ?? 'mid']} className="rounded-full bg-teal-700 px-2 py-0.5 text-xs text-white">{drugName(d)}{DRUG_INDEX.get(d)?.cost === 'high' ? ' 💰' : ''}</span>)}
        </div>
      )}
      {c.cautions && c.cautions.length > 0 && (
        <ul className="mt-2 list-none space-y-0.5 text-xs text-slate-700">
          {c.cautions.map((t, i) => <li key={i} className={t.startsWith('⛔') ? 'font-semibold text-red-700' : t.startsWith('⚠') ? 'font-medium text-orange-700' : ''}>• {t}</li>)}
        </ul>
      )}
      <Cites cs={c.citations} />
    </article>
  )
}

const TABS = ['Tổng quan & Red flags', 'Nguy cơ & công cụ tính', 'Điều trị & thuốc', 'Nhập viện', 'Dinh dưỡng', 'BYT vs Quốc tế', 'Ma trận guideline'] as const

export function Results({ r }: { r: CDSSResult }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>(TABS[0])
  const d = DISPO_STYLE[r.disposition.level]
  const crit = r.alerts.filter((a) => a.severity === 'critical').length
  return (
    <div className="flex flex-col gap-3">
      <div className={`flex flex-wrap items-center justify-between gap-2 rounded-lg px-4 py-2 ${d.cls}`}>
        <div className="text-sm font-bold tracking-wide">Hướng xử trí: {d.label}</div>
        <div className="text-xs opacity-90">{crit > 0 ? `${crit} cảnh báo đỏ` : 'Không có cảnh báo đỏ'} · {r.recommendations.length} khuyến cáo · {r.drugAlerts.length} cảnh báo thuốc</div>
      </div>

      {r.validation.length > 0 && (
        <div className="rounded-lg border border-rose-300 bg-rose-50 p-3">
          <div className="text-sm font-semibold text-rose-900">Kiểm tra dữ liệu nhập</div>
          <ul className="mt-1 space-y-0.5 text-xs">
            {r.validation.map((v, i) => <li key={i} className={v.level === 'error' ? 'text-rose-800' : v.level === 'warning' ? 'text-amber-800' : 'text-slate-600'}><b>{v.level === 'error' ? 'LỖI' : v.level === 'warning' ? 'Cảnh báo' : 'Lưu ý'}:</b> {v.message}</li>)}
          </ul>
        </div>
      )}

      <nav className="no-print flex flex-wrap gap-1 border-b border-slate-200" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`-mb-px rounded-t-md border px-3 py-1.5 text-xs font-medium sm:text-sm ${tab === t ? 'border-slate-200 border-b-white bg-white text-teal-800' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>{t}</button>
        ))}
      </nav>

      {tab === 'Tổng quan & Red flags' && (
        <div className="flex flex-col gap-2">
          {r.alerts.length === 0 && <p className="text-sm text-slate-500">Không có red flag dựa trên dữ liệu đã nhập.</p>}
          {r.alerts.map((a) => (
            <div key={a.id} className={`rounded-lg border-l-4 p-3 ${SEV_STYLE[a.severity]}`}>
              <div className="flex items-center gap-2"><span className="rounded bg-white/70 px-1.5 text-[10px] font-bold">{SEV_LABEL[a.severity]}</span><h4 className="text-sm font-semibold">{a.title}</h4></div>
              <p className="mt-1 text-sm">{a.detail}</p>
              {a.actions && <ul className="mt-1 list-disc pl-5 text-sm">{a.actions.map((x, i) => <li key={i}>{x}</li>)}</ul>}
              <Cites cs={a.citations} />
            </div>
          ))}
          {r.missingData.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <div className="text-sm font-semibold text-slate-700">Dữ liệu còn thiếu ảnh hưởng tới khuyến cáo</div>
              <ul className="mt-1 list-disc pl-5 text-xs text-slate-600">{r.missingData.map((m, i) => <li key={i}>{m}</li>)}</ul>
            </div>
          )}
          <h3 className="mt-2 text-sm font-semibold text-slate-700">Khuyến cáo ưu tiên cao nhất</h3>
          {r.recommendations.slice(0, 4).map((c) => <RecCard key={c.id} c={c} />)}
        </div>
      )}

      {tab === 'Nguy cơ & công cụ tính' && <RiskTab r={r} />}

      {tab === 'Điều trị & thuốc' && (
        <div className="flex flex-col gap-3">
          <Box title="Cảnh báo thuốc đang dùng (chống chỉ định, chỉnh liều, tương tác)">
            {r.drugAlerts.length === 0 ? <p className="text-sm text-slate-500">Không có cảnh báo cho danh sách thuốc hiện tại.</p> : (
              <ul className="flex flex-col gap-1.5">
                {r.drugAlerts.map((a) => (
                  <li key={a.id} className={`rounded border-l-4 px-2 py-1.5 text-sm ${SEV_STYLE[a.severity]}`}>
                    <span className="mr-1 rounded bg-white/70 px-1 text-[10px] font-bold uppercase">{a.kind.replace('_', ' ')}</span>
                    {!a.message.toLowerCase().includes(drugName(a.drugs[0]).toLowerCase().split(/[\s(/]/)[0]) && <b>{a.drugs.map(drugName).join(' + ')}: </b>}{a.message}
                    <Cites cs={a.citations} />
                  </li>
                ))}
              </ul>
            )}
          </Box>
          {(['emergency', 'diabetes', 'cardio_renal', 'lipid_obesity', 'thyroid_endocrine'] as const).map((pl) => {
            const cs = r.recommendations.filter((c) => c.pillar === pl)
            if (!cs.length) return null
            return <div key={pl} className="flex flex-col gap-2"><h3 className="text-sm font-semibold text-slate-700">{PILLAR_LABEL[pl]}</h3>{cs.map((c) => <RecCard key={c.id} c={c} />)}</div>
          })}
        </div>
      )}

      {tab === 'Nhập viện' && (
        <div className="flex flex-col gap-3">
          <div className={`rounded-lg p-3 ${d.cls}`}><div className="text-lg font-bold">{d.label}</div>
            <ul className="mt-1 list-disc pl-5 text-sm">{r.disposition.reasons.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
          <Box title="Tiêu chuẩn nhập viện/ICU được kiểm tra tự động">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-500"><tr><th className="py-1">Bệnh cảnh</th><th>ICU / HDU</th><th>Nhập viện</th><th>Ngoại trú/khẩn</th></tr></thead>
              <tbody className="divide-y divide-slate-100 align-top">
                {[
                  ['DKA', 'pH <7,0; HCO3 <5; ceton >6; K+ <3,5; GCS <12; HATT <90; mạch >100/<60; AG >16', 'Mọi DKA', '—'],
                  ['HHS', 'Osm >350; Na >160; pH <7,1; K+ <3,5/>6; GCS <12; HATT <90; creatinine >200', 'Mọi HHS', 'Glucose ≥33,3 chưa đủ dữ liệu → khẩn'],
                  ['Hạ ĐH', '—', 'Mức 2–3 do SU/insulin, CKD, rối loạn ý thức', 'Mức 1 hồi phục'],
                  ['THA', 'HA rất cao + tổn thương cơ quan cấp', '—', '≥180/110 không tổn thương cấp → khẩn'],
                  ['Suy tim', 'Sốc tim, SpO2 <90%', 'Mất bù, phù phổi', 'Ổn định'],
                  ['Bão giáp', 'BWPS ≥45', 'BWPS 25–44', '<25'],
                  ['Điện giải', 'K+ ≥6,5 hoặc <2,5; Na+ <120 hoặc >160', 'K+ 6,0–6,4 / 2,5–2,9; Na+ 120–124', 'K+ 5,5–5,9 → khẩn'],
                  ['Thượng thận', 'Cơn suy thượng thận + sốc', 'Nôn, không uống được', 'Quy tắc ngày ốm'],
                ].map((row) => <tr key={row[0]}>{row.map((c, i) => <td key={i} className="py-1 pr-2">{c}</td>)}</tr>)}
              </tbody>
            </table>
            <Cites cs={[{ sourceId: 'ADA-HGC-2024' }, { sourceId: 'JBDS-DKA-2023' }, { sourceId: 'JBDS-HHS-2022' }, { sourceId: 'ESC-HTN-2024' }, { sourceId: 'ESC-HF-2021' }, { sourceId: 'ATA-HYPER-2016' }]} />
          </Box>
        </div>
      )}

      {tab === 'Dinh dưỡng' && (
        <Box title="Mục tiêu dinh dưỡng tham khảo (cá nhân hóa)">
          <dl className="grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-[180px_1fr]">
            <dt className="text-slate-500">Năng lượng</dt><dd>{r.nutrition.kcalPerDay ? `${r.nutrition.kcalPerDay[0]}–${r.nutrition.kcalPerDay[1]} kcal/ngày (theo ${r.nutrition.basisWeightKg} kg)` : 'Không đặt mục tiêu/chưa đủ dữ liệu'}</dd>
            <dt className="text-slate-500">Carbohydrate</dt><dd>{r.nutrition.carbsPct}</dd>
            <dt className="text-slate-500">Protein</dt><dd>{r.nutrition.proteinGPerKg}</dd>
            <dt className="text-slate-500">Chất béo</dt><dd>{r.nutrition.fatPct}</dd>
            <dt className="text-slate-500">Muối</dt><dd>{r.nutrition.saltG}</dd>
            <dt className="text-slate-500">Kali</dt><dd>{r.nutrition.potassium}</dd>
            {r.nutrition.fluids && <><dt className="text-slate-500">Dịch</dt><dd>{r.nutrition.fluids}</dd></>}
          </dl>
          <ul className="mt-2 list-disc pl-5 text-sm text-slate-700">{r.nutrition.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
          <Cites cs={r.nutrition.citations} />
        </Box>
      )}

      {tab === 'BYT vs Quốc tế' && (
        <Box title="So sánh khuyến cáo Việt Nam (Ưu tiên 1) và Quốc tế (Ưu tiên 2) – dòng liên quan ca này được tô đậm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="text-slate-500"><tr><th className="py-1">Chủ đề</th><th>BYT / Việt Nam</th><th>Quốc tế</th><th>Đánh giá</th></tr></thead>
              <tbody className="divide-y divide-slate-100 align-top">
                {r.comparison.map((row) => (
                  <tr key={row.topic} className={row.relevant ? 'bg-yellow-50' : 'opacity-70'}>
                    <td className="py-1.5 pr-2 font-medium">{row.topic}</td>
                    <td className="pr-2">{row.vn}<Cites cs={row.citationsVN} /></td>
                    <td className="pr-2">{row.intl}<Cites cs={row.citationsINT} /></td>
                    <td><span className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${row.verdict === 'same' ? 'bg-emerald-100 text-emerald-800' : row.verdict === 'differs' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'}`}>{row.verdict === 'same' ? 'Giống' : row.verdict === 'differs' ? 'Khác' : 'Khác một phần'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Box>
      )}

      {tab === 'Ma trận guideline' && (
        <div className="flex flex-col gap-3">
          <Box title="Ma trận Bệnh lý → Guideline áp dụng">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="text-slate-500"><tr><th className="py-1">Trụ cột</th><th>Bệnh lý</th><th>Ưu tiên 1 (VN)</th><th>Ưu tiên 2 (Quốc tế)</th><th>Công cụ tính</th></tr></thead>
                <tbody className="divide-y divide-slate-100 align-top">
                  {GUIDELINE_MATRIX.map((m) => (
                    <tr key={m.disease}><td className="py-1 pr-2 text-slate-500">{m.pillar}</td><td className="pr-2 font-medium">{m.disease}</td>
                      <td className="pr-2">{m.vn.length ? m.vn.map((s) => SOURCES[s]).map((s) => `${s.org}${s.docNumber ? ' ' + s.docNumber : ''} (${s.year})${s.verification === 'to_verify' ? ' ◔' : ''}`).join('; ') : <i className="text-slate-400">Chưa có văn bản BYT riêng được xác minh</i>}</td>
                      <td className="pr-2">{m.intl.map((s) => `${SOURCES[s].org} ${SOURCES[s].year}`).join('; ')}</td>
                      <td>{m.calculators.join(', ')}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Box>
          <Box title="Sổ đăng ký nguồn (◔ = cần đối chiếu văn bản gốc; ✓ = đã xác minh số hiệu/năm)">
            <ul className="space-y-0.5 text-xs">
              {Object.values(SOURCES).map((s) => <li key={s.id}><b className={s.verification === 'verified' ? 'text-emerald-700' : 'text-amber-700'}>{s.verification === 'verified' ? '✓' : '◔'}</b> <b>{s.org}</b> – {s.title} ({s.year}){s.docNumber && ` – ${s.docNumber}`}{s.note && <span className="text-slate-500"> — {s.note}</span>}</li>)}
            </ul>
          </Box>
        </div>
      )}
    </div>
  )
}

function Box({ title, children }: { title: string; children: ReactNode }) {
  return <section className="rounded-lg border border-slate-200 bg-white p-3"><h3 className="mb-2 text-sm font-semibold text-slate-700">{title}</h3>{children}</section>
}

function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return <div className="rounded-lg border border-slate-200 bg-white p-2.5"><div className="text-[11px] uppercase tracking-wide text-slate-500">{label}</div><div className="text-lg font-semibold text-slate-900">{value ?? '—'}</div>{sub && <div className="text-xs text-slate-500">{sub}</div>}</div>
}

function RiskTab({ r }: { r: CDSSResult }) {
  const c = r.computed
  const cat = c.cvCategory ? ({ very_high: 'Rất cao', high: 'Cao', moderate: 'Trung bình', low_moderate: 'Thấp–trung bình' })[c.cvCategory.category] : undefined
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Stat label="BMI" value={c.bmi} sub={c.bmiClassAsian} />
        <Stat label="eGFR" value={c.egfr} sub={c.egfr !== undefined ? `${c.egfrSource} · ${c.ckdG ?? ''}${c.ckdA ?? ''}` : 'Chưa có'} />
        <Stat label="CrCl (C-G)" value={c.crcl} sub="mL/ph – liều DOAC" />
        <Stat label="Nguy cơ KDIGO" value={c.kdigoRisk ? ({ low: 'Thấp', moderate: 'Trung bình', high: 'Cao', very_high: 'Rất cao' })[c.kdigoRisk] : undefined} sub={c.kdigoMonitorPerYear ? `Theo dõi ${c.kdigoMonitorPerYear} lần/năm` : undefined} />
        <Stat label="Nguy cơ tim mạch" value={cat} sub={c.ldlTarget ? `Đích LDL-C <${c.ldlTarget.mmol} mmol/L (${c.ldlTarget.mgdl} mg/dL)` : undefined} />
        <Stat label="SCORE2" value={c.score2?.applicable ? `${c.score2.risk}%` : undefined} sub={c.score2?.note} />
        <Stat label="CHA2DS2-VA" value={c.cha2ds2va?.score} sub={c.cha2ds2vasc !== undefined ? `CHA2DS2-VASc ${c.cha2ds2vasc}` : undefined} />
        <Stat label="Burch–Wartofsky" value={c.bwps?.score} sub={c.bwps?.band} />
        <Stat label="Osm hiệu dụng" value={c.effOsm} sub="mOsm/kg" />
        <Stat label="Na+ hiệu chỉnh" value={c.correctedNa} sub="mmol/L" />
        <Stat label="Khoảng trống anion" value={c.anionGap} sub="mmol/L" />
        <Stat label="Hội chứng chuyển hóa" value={c.metSyn ? `${c.metSyn.count}/5` : undefined} sub={c.metSyn?.present ? 'CÓ' : c.metSyn ? 'Chưa đủ tiêu chuẩn' : 'Chưa đủ dữ liệu'} />
      </div>
      {c.thyroidPattern && <Box title="Diễn giải chức năng tuyến giáp"><p className="text-sm">{c.thyroidPattern}</p><p className="mt-1 text-xs text-slate-500">Khoảng tham chiếu mặc định: TSH 0,4–4,0 mIU/L; FT4 12–22 pmol/L – dùng khoảng tham chiếu của phòng xét nghiệm và theo quý thai kỳ.</p></Box>}
      {c.cvCategory && <Box title="Lý do phân tầng nguy cơ tim mạch"><ul className="list-disc pl-5 text-sm">{c.cvCategory.reasons.map((x, i) => <li key={i}>{x}</li>)}</ul><Cites cs={[{ sourceId: 'ESC-PREV-2021' }, { sourceId: 'ESC-EAS-DYS-2019' }]} /></Box>}
      <Box title="Công thức đã dùng (minh bạch)">
        {r.formulas.length === 0 ? <p className="text-sm text-slate-500">Chưa đủ dữ liệu để tính.</p> : (
          <table className="w-full text-left text-xs"><tbody className="divide-y divide-slate-100 align-top">
            {r.formulas.map((f) => <tr key={f.name}><td className="py-1 pr-2 font-medium">{f.name}</td><td className="pr-2 font-mono text-[11px] text-slate-600">{f.formula}</td><td className="pr-2 font-semibold">{f.value}</td><td className="text-slate-500">{formatCitation(f.source)}</td></tr>)}
          </tbody></table>
        )}
      </Box>
    </div>
  )
}
