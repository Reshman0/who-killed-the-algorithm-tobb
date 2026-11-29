// Vaka veri modeli (senaryo dokümanındaki öneriye göre):
// Case(id, truth, timeline) · Suspect(id, profile) · Evidence(id, timestamp, content, tags)
// Dialogue(suspectId, question, answer, unlocks) · Deduction(evidenceIds, finding)

export type EvidenceCategory = 'email' | 'log' | 'meeting' | 'screenshot' | 'message' | 'statement' | 'document';

export interface Suspect {
  id: string;
  name: string;
  role: string;
  avatar: string; // emoji
  profile: string;
  style: string; // konuşma üslubu (AI diyalog tonu için)
  alibi: string;
  retracted?: boolean; // Kriz 3: ifadesini geri çekti
}

export type EvidenceStatus = 'verified' | 'suspicious' | 'invalid' | 'archived' | 'retracted';
export const STATUS_LABEL: Record<EvidenceStatus, string> = { verified: 'Doğrulandı', suspicious: 'Şüpheli', invalid: 'Geçersiz', archived: 'Arşivlendi', retracted: 'Geri çekildi' };
// Kanıt değeri olmayan durumlar: geçersiz (Kriz 1) ya da süresi dolup arşivlenmiş (Kriz 2)
export const isVoid = (s?: EvidenceStatus) => s === 'invalid' || s === 'archived' || s === 'retracted';

export interface Evidence {
  id: string;
  status?: EvidenceStatus; // varsayılan 'verified' (Kriz 1)
  statusNote?: string; // durumun gerekçesi
  ttl?: number; // Kriz 2: geçerlilik süresi çarpanı (temel süre × ttl); yoksa süresiz
  title: string;
  category: EvidenceCategory;
  timestamp: string; // ISO benzeri "2026-11-24T08:42"
  source: string;
  origin?: string; // delili üreten asıl kaynak (kişi/sistem) — W-K4 bağımsız doğrulama
  content: string;
  tags: string[];
  locked?: boolean; // true ise sorgu/çıkarım ile açılır
  suspectIds?: string[];
}

export interface Dialogue {
  id: string;
  suspectId: string;
  question: string;
  answer: string;
  unlocks?: string[]; // açılan evidence id'leri
  requires?: string[]; // bu soru için önce bulunması gereken evidence id'leri
  branch?: string; // Kriz 3: yeni sorgu dalı
  retracted?: boolean; // Kriz 3: bu cevap sonradan geri çekildi
}

export interface Deduction {
  id: string;
  evidenceIds: [string, string];
  kind: 'link' | 'contradiction';
  title: string;
  finding: string;
  clears?: string[]; // aklanan şüpheliler
  implicates?: string[];
  unlocks?: string[];
}

export interface TimelineEvent {
  time: string; // "08:42"
  label: string;
  evidenceId: string; // bu olay ancak ilgili delil bulunduysa görünür
}

export interface CauseOption {
  id: string;
  label: string;
  description: string;
}

export interface Truth {
  causeId: string;
  responsibleId: string;
  summary: string;
  // Doğru çözümü desteklemek için gereken kanıt grupları; her gruptan en az biri seçilmeli
  requiredEvidenceGroups: { id: string; label: string; anyOf: string[] }[];
  misleadingEvidence: string[];
}

export interface Case {
  id: string;
  version: number;
  title: string;
  subtitle: string;
  summary: string;
  goal: string;
  incidentTime: string;
  configChangeTime: string;
  suspects: Suspect[];
  evidence: Evidence[];
  dialogues: Dialogue[];
  deductions: Deduction[];
  timeline: TimelineEvent[];
  causes: CauseOption[];
  truth: Truth;
  origins?: Record<string, string>; // origin id → okunabilir etiket
  independenceCheck?: boolean; // W-K4 açık mı
}
