import type { Citation, GuidelineRecommendation, GuidelineSource } from '../types/clinical'
import sourcesJson from './data/sources.json'
import diabetes from './data/diabetes.json'
import thyroid from './data/thyroid.json'
import lipidObesity from './data/lipid_obesity.json'
import cardioRenal from './data/cardio_renal.json'
import emergency from './data/emergency.json'

export const SOURCES: Record<string, GuidelineSource> = Object.fromEntries(
  (sourcesJson as GuidelineSource[]).map((s) => [s.id, s]),
)

export const RECOMMENDATIONS: GuidelineRecommendation[] = [
  ...diabetes, ...thyroid, ...lipidObesity, ...cardioRenal, ...emergency,
] as GuidelineRecommendation[]

const REC_INDEX = new Map(RECOMMENDATIONS.map((r) => [r.id, r]))

export function getRec(id: string): GuidelineRecommendation {
  const r = REC_INDEX.get(id)
  if (!r) throw new Error(`Unknown guideline recommendation id: ${id}`)
  return r
}

export const VERIFY_NOTICE = 'Đối chiếu bản cập nhật tại thời điểm khám'

/** Format: [Tổ chức – Tên/Năm tài liệu – Mức độ bằng chứng nếu có] */
export function formatCitation(c: Citation): string {
  const s = SOURCES[c.sourceId]
  if (!s) return `[Nguồn không xác định: ${c.sourceId}]`
  const doc = s.docNumber ? `${s.docNumber}` : `${s.title} ${s.year}`
  const t = shortTitle(s)
  const name = s.region === 'VN' ? doc : t.includes(String(s.year)) ? t : `${t} ${s.year}`
  const ev = [c.cor && `Class/Grade ${c.cor}`, c.loe && `LOE ${c.loe}`].filter(Boolean).join(', ')
  const sec = c.section ? ` (${c.section})` : ''
  return `[${s.org} – ${name}${sec}${ev ? ` – ${ev}` : ''}]`
}

function shortTitle(s: GuidelineSource): string {
  return s.title.length > 60 ? s.title.slice(0, 57) + '…' : s.title
}
