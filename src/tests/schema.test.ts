import { describe, it, expect } from 'vitest'
import Ajv2020 from 'ajv/dist/2020'
import schema from '../guidelines/recommendation.schema.json'
import { RECOMMENDATIONS, SOURCES, formatCitation, VERIFY_NOTICE } from '../guidelines'
import { GUIDELINE_MATRIX } from '../guidelines/matrix'
import { COMPARISON_ROWS } from '../guidelines/comparison'

describe('Guideline registry', () => {
  const ajv = new Ajv2020({ allErrors: true })
  const validate = ajv.compile(schema)
  it('mọi khuyến cáo JSON hợp lệ theo recommendation.schema.json', () => {
    const bad = RECOMMENDATIONS.filter((r) => !validate(r)).map((r) => ({ id: r.id, errors: (validate(r), validate.errors) }))
    expect(bad).toEqual([])
  })
  it('id khuyến cáo là duy nhất', () => {
    const ids = RECOMMENDATIONS.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('mọi citation/ma trận/so sánh trỏ tới nguồn có trong sources.json', () => {
    const refs = [
      ...RECOMMENDATIONS.flatMap((r) => r.citations.map((c) => c.sourceId)),
      ...GUIDELINE_MATRIX.flatMap((m) => [...m.vn, ...m.intl]),
      ...COMPARISON_ROWS.flatMap((r) => [...r.citationsVN, ...r.citationsINT].map((c) => c.sourceId)),
    ]
    expect(refs.filter((s) => !SOURCES[s])).toEqual([])
  })
  it('nguồn chưa xác minh KHÔNG hiển thị số quyết định', () => {
    const offenders = Object.values(SOURCES).filter((s) => s.region === 'VN' && s.verification === 'to_verify' && s.docNumber)
    expect(offenders).toEqual([])
  })
  it('định dạng citation [Tổ chức – Tên/Năm – Mức bằng chứng]', () => {
    expect(formatCitation({ sourceId: 'ESC-HF-2021', cor: 'I', loe: 'A' })).toMatch(/^\[ESC – .+ 2023 – Class\/Grade I, LOE A\]$/)
    expect(formatCitation({ sourceId: 'BYT-5481-2020' })).toContain('QĐ 5481/QĐ-BYT')
    expect(VERIFY_NOTICE).toBe('Đối chiếu bản cập nhật tại thời điểm khám')
  })
})
