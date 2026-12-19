import { useMemo, useState, type ReactNode } from 'react'
import type { AcuteFinding, Condition, PatientInput, ScoreRegion, StormFindings } from '../../types/clinical'
import { DRUGS, CLASS_LABEL } from '../../engine/drugs'
import { ACUTE_ITEMS, CONDITION_GROUPS } from '../labels'

type Setter = (fn: (p: PatientInput) => PatientInput) => void

function Section({ title, children, open = true }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group rounded-lg border border-slate-200 bg-white">
      <summary className="cursor-pointer select-none px-3 py-2 text-sm font-semibold text-slate-700 group-open:border-b group-open:border-slate-100">{title}</summary>
      <div className="p-3">{children}</div>
    </details>
  )
}

function Num({ label, unit, value, onChange, step = 'any', hint }: { label: string; unit?: string; value: number | undefined; onChange: (v: number | undefined) => void; step?: string; hint?: string }) {
  return (
    <label className="flex flex-col gap-0.5 text-xs text-slate-600" title={hint}>
      <span>{label}{unit && <span className="text-slate-400"> ({unit})</span>}</span>
      <input
        type="number" inputMode="decimal" step={step}
        className="rounded border border-slate-300 px-2 py-1 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
      />
    </label>
  )
}

const Grid = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{children}</div>

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`rounded-full border px-2.5 py-0.5 text-xs transition ${on ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-teal-600'}`}>
      {children}
    </button>
  )
}

export function InputPanel({ p, set }: { p: PatientInput; set: Setter }) {
  const f = <K extends keyof PatientInput>(k: K) => (v: PatientInput[K]) => set((s) => ({ ...s, [k]: v }))
  const toggle = <T extends string>(key: 'conditions' | 'acute' | 'medications', v: T) =>
    set((s) => ({ ...s, [key]: (s[key] as string[]).includes(v) ? (s[key] as string[]).filter((x) => x !== v) : [...(s[key] as string[]), v] }))
  const storm = (k: keyof StormFindings, v: StormFindings[keyof StormFindings]) => set((s) => ({ ...s, storm: { ...(s.storm ?? {}), [k]: v } }))
  const [q, setQ] = useState('')
  const drugHits = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return []
    return DRUGS.filter((d) => !p.medications.includes(d.id) && (d.name.toLowerCase().includes(t) || CLASS_LABEL[d.cls].toLowerCase().includes(t))).slice(0, 8)
  }, [q, p.medications])

  return (
    <div className="flex flex-col gap-2">
      <Section title="1. Hành chính – nhân trắc – thai kỳ">
        <Grid>
          <Num label="Tuổi" unit="năm" value={p.age} onChange={f('age')} step="1" />
          <label className="flex flex-col gap-0.5 text-xs text-slate-600">Giới
            <select className="rounded border border-slate-300 px-2 py-1 text-sm" value={p.sex ?? ''} onChange={(e) => f('sex')((e.target.value || undefined) as PatientInput['sex'])}>
              <option value="">—</option><option value="male">Nam</option><option value="female">Nữ</option>
            </select>
          </label>
          <Num label="Cân nặng" unit="kg" value={p.weightKg} onChange={f('weightKg')} />
          <Num label="Chiều cao" unit="cm" value={p.heightCm} onChange={f('heightCm')} />
          <Num label="Vòng eo" unit="cm" value={p.waistCm} onChange={f('waistCm')} />
          <Num label="Tuổi thai" unit="tuần" value={p.gestationalWeeks} onChange={f('gestationalWeeks')} step="1" />
        </Grid>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Chip on={!!p.pregnant} onClick={() => f('pregnant')(!p.pregnant)}>Đang mang thai</Chip>
          <Chip on={!!p.breastfeeding} onClick={() => f('breastfeeding')(!p.breastfeeding)}>Cho con bú</Chip>
          <Chip on={!!p.smoker} onClick={() => f('smoker')(!p.smoker)}>Hút thuốc lá</Chip>
        </div>
      </Section>

      <Section title="2. Sinh hiệu">
        <Grid>
          <Num label="HA tâm thu" unit="mmHg" value={p.sbp} onChange={f('sbp')} step="1" />
          <Num label="HA tâm trương" unit="mmHg" value={p.dbp} onChange={f('dbp')} step="1" />
          <Num label="Nhịp tim" unit="l/ph" value={p.hr} onChange={f('hr')} step="1" />
          <Num label="Nhiệt độ" unit="°C" value={p.tempC} onChange={f('tempC')} />
          <Num label="SpO2" unit="%" value={p.spo2} onChange={f('spo2')} step="1" />
          <label className="flex flex-col gap-0.5 text-xs text-slate-600">Ý thức
            <select className="rounded border border-slate-300 px-2 py-1 text-sm" value={p.mentalStatus ?? ''} onChange={(e) => f('mentalStatus')((e.target.value || undefined) as PatientInput['mentalStatus'])}>
              <option value="">—</option><option value="alert">Tỉnh</option><option value="confused">Lú lẫn/lơ mơ</option><option value="stupor_coma">Hôn mê</option>
            </select>
          </label>
        </Grid>
      </Section>

      <Section title="3. Đường huyết – cấp cứu chuyển hóa">
        <Grid>
          <Num label="HbA1c" unit="%" value={p.hba1c} onChange={f('hba1c')} />
          <Num label="ĐH đói" unit="mmol/L" value={p.fpg} onChange={f('fpg')} />
          <Num label="ĐH bất kỳ" unit="mmol/L" value={p.randomGlucose} onChange={f('randomGlucose')} />
          <Num label="Ceton máu β-OHB" unit="mmol/L" value={p.ketoneBlood} onChange={f('ketoneBlood')} />
          <Num label="pH" value={p.ph} onChange={f('ph')} />
          <Num label="HCO3−" unit="mmol/L" value={p.hco3} onChange={f('hco3')} />
          <Num label="Cl−" unit="mmol/L" value={p.chloride} onChange={f('chloride')} />
          <Num label="Thời gian mắc ĐTĐ" unit="năm" value={p.diabetesDurationYears} onChange={f('diabetesDurationYears')} />
        </Grid>
        <div className="mt-2 text-xs font-medium text-slate-500">NPDNG 75 g (thai kỳ)</div>
        <Grid>
          <Num label="Đói" unit="mmol/L" value={p.ogtt?.fasting} onChange={(v) => set((s) => ({ ...s, ogtt: { ...s.ogtt, fasting: v } }))} />
          <Num label="1 giờ" unit="mmol/L" value={p.ogtt?.h1} onChange={(v) => set((s) => ({ ...s, ogtt: { ...s.ogtt, h1: v } }))} />
          <Num label="2 giờ" unit="mmol/L" value={p.ogtt?.h2} onChange={(v) => set((s) => ({ ...s, ogtt: { ...s.ogtt, h2: v } }))} />
        </Grid>
      </Section>

      <Section title="4. Thận – gan – điện giải">
        <Grid>
          <Num label="Creatinine" unit="µmol/L" value={p.creatinineUmol} onChange={f('creatinineUmol')} hint="1 mg/dL = 88,4 µmol/L" />
          <Num label="eGFR nhập tay" unit="mL/ph/1,73m²" value={p.egfrManual} onChange={f('egfrManual')} hint="Chỉ dùng khi không có creatinine" />
          <Num label="UACR" unit="mg/g" value={p.uacrMgG} onChange={f('uacrMgG')} hint="mg/mmol × 8,84 = mg/g" />
          <Num label="AST" unit="U/L" value={p.ast} onChange={f('ast')} />
          <Num label="ALT" unit="U/L" value={p.alt} onChange={f('alt')} />
          <Num label="Na+" unit="mmol/L" value={p.na} onChange={f('na')} />
          <Num label="K+" unit="mmol/L" value={p.k} onChange={f('k')} />
        </Grid>
      </Section>

      <Section title="5. Lipid – tuyến giáp – tim">
        <Grid>
          <Num label="Cholesterol TP" unit="mmol/L" value={p.tc} onChange={f('tc')} />
          <Num label="LDL-C" unit="mmol/L" value={p.ldl} onChange={f('ldl')} />
          <Num label="HDL-C" unit="mmol/L" value={p.hdl} onChange={f('hdl')} />
          <Num label="Triglycerid" unit="mmol/L" value={p.tg} onChange={f('tg')} />
          <Num label="TSH" unit="mIU/L" value={p.tsh} onChange={f('tsh')} />
          <Num label="FT4" unit="pmol/L" value={p.ft4} onChange={f('ft4')} hint="Khoảng tham chiếu mặc định 12–22 pmol/L – phụ thuộc phòng xét nghiệm" />
          <Num label="LVEF" unit="%" value={p.lvef} onChange={f('lvef')} step="1" />
        </Grid>
      </Section>

      <Section title="6. Bệnh đồng mắc">
        {CONDITION_GROUPS.map((g) => (
          <div key={g.title} className="mb-2">
            <div className="mb-1 text-xs font-medium text-slate-500">{g.title}</div>
            <div className="flex flex-wrap gap-1.5">
              {g.items.map(([id, label]) => <Chip key={id} on={p.conditions.includes(id)} onClick={() => toggle<Condition>('conditions', id)}>{label}</Chip>)}
            </div>
          </div>
        ))}
      </Section>

      <Section title="7. Thuốc đang dùng – dị ứng">
        <input className="w-full rounded border border-slate-300 px-2 py-1 text-sm" placeholder="Tìm thuốc hoặc nhóm thuốc (vd: dapagliflozin, statin, DOAC)…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm thuốc" />
        {drugHits.length > 0 && (
          <ul className="mt-1 divide-y divide-slate-100 rounded border border-slate-200 bg-white text-sm shadow-sm">
            {drugHits.map((d) => (
              <li key={d.id}><button type="button" className="w-full px-2 py-1 text-left hover:bg-teal-50" onClick={() => { toggle('medications', d.id); setQ('') }}>{d.name} <span className="text-xs text-slate-400">· {CLASS_LABEL[d.cls]}</span></button></li>
            ))}
          </ul>
        )}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {p.medications.map((m) => {
            const d = DRUGS.find((x) => x.id === m)
            return <button key={m} type="button" onClick={() => toggle('medications', m)} className="rounded-full bg-slate-700 px-2.5 py-0.5 text-xs text-white hover:bg-red-700" title="Bấm để xóa">{d?.name ?? m} ✕</button>
          })}
          {p.medications.length === 0 && <span className="text-xs text-slate-400">Chưa có thuốc.</span>}
        </div>
        <label className="mt-2 flex flex-col gap-0.5 text-xs text-slate-600">Dị ứng (văn bản tự do)
          <input className="rounded border border-slate-300 px-2 py-1 text-sm" value={p.allergies} onChange={(e) => f('allergies')(e.target.value)} placeholder="vd: sulfonamid, enalapril" />
        </label>
        <Grid>
          <Num label="Corticoid (prednisolone tương đương)" unit="mg/ngày" value={p.steroidPredEqMgDay} onChange={f('steroidPredEqMgDay')} />
          <Num label="Thời gian dùng corticoid" unit="tuần" value={p.steroidWeeks} onChange={f('steroidWeeks')} />
        </Grid>
      </Section>

      <Section title="8. Triệu chứng cấp / tổn thương cơ quan đích" open={false}>
        <div className="flex flex-wrap gap-1.5">
          {ACUTE_ITEMS.map(([id, label]) => <Chip key={id} on={p.acute.includes(id)} onClick={() => toggle<AcuteFinding>('acute', id)}>{label}</Chip>)}
        </div>
        <div className="mt-3 text-xs font-medium text-slate-500">Thành phần Burch–Wartofsky (khi nhiễm độc giáp)</div>
        <Grid>
          <label className="flex flex-col gap-0.5 text-xs text-slate-600">Tiêu hóa – gan
            <select className="rounded border border-slate-300 px-2 py-1 text-sm" value={p.storm?.giHepatic ?? 0} onChange={(e) => storm('giHepatic', Number(e.target.value) as StormFindings['giHepatic'])}>
              <option value={0}>Không (0)</option><option value={10}>Tiêu chảy/nôn/đau bụng (10)</option><option value={20}>Vàng da không giải thích (20)</option>
            </select>
          </label>
          <label className="flex flex-col gap-0.5 text-xs text-slate-600">Suy tim
            <select className="rounded border border-slate-300 px-2 py-1 text-sm" value={p.storm?.chf ?? 0} onChange={(e) => storm('chf', Number(e.target.value) as StormFindings['chf'])}>
              <option value={0}>Không (0)</option><option value={5}>Phù chân (5)</option><option value={10}>Ran đáy phổi (10)</option><option value={15}>Phù phổi (15)</option>
            </select>
          </label>
          <label className="flex items-end gap-1 text-xs text-slate-600"><input type="checkbox" checked={!!p.storm?.precipitant} onChange={(e) => storm('precipitant', e.target.checked)} /> Có yếu tố khởi phát</label>
        </Grid>
      </Section>

      <Section title="9. Thiết lập" open={false}>
        <Grid>
          <label className="col-span-2 flex flex-col gap-0.5 text-xs text-slate-600">Vùng nguy cơ SCORE2 (chưa hiệu chỉnh cho VN)
            <select className="rounded border border-slate-300 px-2 py-1 text-sm" value={p.scoreRegion ?? 'high'} onChange={(e) => f('scoreRegion')(e.target.value as ScoreRegion)}>
              <option value="low">Thấp</option><option value="moderate">Trung bình</option><option value="high">Cao (mặc định – giả định)</option><option value="very_high">Rất cao</option>
            </select>
          </label>
        </Grid>
        <div className="mt-2"><Chip on={!!p.costSensitive} onClick={() => f('costSensitive')(!p.costSensitive)}>Hạn chế chi phí / tiếp cận thuốc</Chip></div>
      </Section>
    </div>
  )
}
