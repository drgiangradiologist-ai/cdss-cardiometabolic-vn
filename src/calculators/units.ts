// Unit conversions used across Vietnam (SI) <-> US conventional units
export const GLUCOSE_MMOL_TO_MGDL = 18.016
export const CHOL_MMOL_TO_MGDL = 38.67
export const TG_MMOL_TO_MGDL = 88.57
export const CREAT_UMOL_PER_MGDL = 88.4

export const glucoseToMgDl = (mmol: number) => mmol * GLUCOSE_MMOL_TO_MGDL
export const cholToMgDl = (mmol: number) => mmol * CHOL_MMOL_TO_MGDL
export const tgToMgDl = (mmol: number) => mmol * TG_MMOL_TO_MGDL
export const creatUmolToMgDl = (umol: number) => umol / CREAT_UMOL_PER_MGDL

export const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
export const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d
