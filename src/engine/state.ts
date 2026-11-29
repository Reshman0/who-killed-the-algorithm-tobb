import { isVoid, type Case, type Deduction, type Evidence } from './types';
import { isSameSourceDeduction } from '../crisis/wk4';

// Oyuncu ilerlemesi yalnızca kimliklerle tutulur; böylece vaka dosyası güncellense bile kayıt bozulmaz.
export interface Progress {
  caseId: string;
  unlocked: string[]; // açılmış kilitli deliller
  viewed: string[]; // incelenen deliller
  asked: string[]; // sorulan dialogue id'leri
  deductions: string[]; // bulunan çıkarımlar
  failedPairs: string[]; // denenmiş ama sonuç vermeyen çiftler "e1|e9"
  notes: Record<string, string>;
  report?: SubmittedReport;
  reportHistory?: SubmittedReport[]; // önceki raporlar (kriz sonrası güncelleme karşılaştırması)
  crisis1Revealed?: boolean;
  crisis1Seen?: boolean; // oyuncu kriz bildirimini gördü mü
  evidenceClock?: Record<string, number>; // Kriz 2: delilin ilk erişilebilir olduğu an
  vault?: string[]; // Kriz 2: kanıt kasasındaki deliller
  crisis3Revealed?: boolean;
  crisis3Seen?: boolean;
  startedAt: number;
}

export interface SubmittedReport {
  causeId: string;
  responsibleId: string;
  evidenceIds: string[];
  confidence: number; // 0-100
  at: number;
  score?: number;
  crisisRevealed?: boolean; // rapor kriz duyurusundan sonra mı sunuldu
}

export const newProgress = (c: Case): Progress => ({
  caseId: c.id, unlocked: [], viewed: [], asked: [], deductions: [], failedPairs: [], notes: {}, startedAt: Date.now(),
});

const storeKey = (caseId: string) => `wkta.progress.${caseId}`;

export function loadProgress(c: Case): Progress {
  try {
    const raw = localStorage.getItem(storeKey(c.id));
    // Kayıt olduğu gibi yüklenir; kriz katmanlarının eklediği kimlikler kaybolmasın diye burada ayıklanmaz.
    // Ayıklama (reconcile) yalnızca vaka verisi güncellenince, katmanlı vakaya göre yapılır.
    if (raw) return { ...newProgress(c), ...JSON.parse(raw), caseId: c.id };
  } catch { /* bozuk kayıt → yeni oyun */ }
  return newProgress(c);
}

export function saveProgress(p: Progress) {
  try { localStorage.setItem(storeKey(p.caseId), JSON.stringify(p)); } catch { /* */ }
}

// Vaka verisi değişirse artık var olmayan kimlikleri ayıkla, gerisini koru.
export function reconcile(c: Case, p: Progress): Progress {
  const ev = new Set(c.evidence.map((e) => e.id));
  const dl = new Set(c.dialogues.map((d) => d.id));
  const dd = new Set(c.deductions.map((d) => d.id));
  return {
    ...p,
    caseId: c.id,
    unlocked: p.unlocked.filter((id) => ev.has(id)),
    viewed: p.viewed.filter((id) => ev.has(id)),
    asked: p.asked.filter((id) => dl.has(id)),
    deductions: p.deductions.filter((id) => dd.has(id)),
  };
}

export const isAvailable = (e: Evidence, p: Progress) => !e.locked || p.unlocked.includes(e.id);
export const availableEvidence = (c: Case, p: Progress) => c.evidence.filter((e) => isAvailable(e, p));

export const pairKey = (a: string, b: string) => [a, b].sort().join('|');

export function findDeduction(c: Case, a: string, b: string): Deduction | undefined {
  const k = pairKey(a, b);
  return c.deductions.find((d) => pairKey(d.evidenceIds[0], d.evidenceIds[1]) === k);
}

export const evStatus = (c: Case, id: string) => c.evidence.find((e) => e.id === id)?.status ?? 'verified';
// Geçersiz delile dayanan çıkarım artık kanıt değeri taşımaz.
export const deductionInvalid = (c: Case, d: Deduction) => d.evidenceIds.some((id) => isVoid(evStatus(c, id)));
// Neden geçersiz: Kriz 1 geçersiz, Kriz 2 süresi dolmuş, Kriz 3 geri çekilen ifade
export const voidReason = (c: Case, d: Deduction) => {
  const s = d.evidenceIds.map((id) => evStatus(c, id));
  return s.includes('retracted') ? 'retracted' : s.includes('invalid') ? 'invalid' : s.includes('archived') ? 'archived' : null;
};
export const VOID_TEXT = {
  invalid: '✖ Geçersiz delile dayanıyor',
  archived: '📦 Süresi dolmuş delile dayanıyor',
  retracted: '⚠️ Geri çekilen ifadeye dayanıyor: etkilendi, şüpheli',
} as const;
export const deductionSuspicious = (c: Case, d: Deduction) => !deductionInvalid(c, d) && d.evidenceIds.some((id) => evStatus(c, id) === 'suspicious');
export const foundDeductions = (c: Case, p: Progress) => c.deductions.filter((d) => p.deductions.includes(d.id));
export const validFoundDeductions = (c: Case, p: Progress) => foundDeductions(c, p).filter((d) => !deductionInvalid(c, d));
// Kanıt değeri taşıyan çıkarımlar: geçersiz delile dayanmayan ve bağımsız kaynaklardan gelenler
export const strongFoundDeductions = (c: Case, p: Progress) => validFoundDeductions(c, p).filter((d) => !isSameSourceDeduction(c, d));

export function suspectStatus(c: Case, p: Progress, suspectId: string): 'cleared' | 'implicated' | 'unknown' {
  const found = strongFoundDeductions(c, p);
  if (found.some((d) => d.implicates?.includes(suspectId))) return 'implicated';
  if (found.some((d) => d.clears?.includes(suspectId))) return 'cleared';
  return 'unknown';
}
