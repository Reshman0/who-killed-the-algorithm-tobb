import type { Case, CauseOption, Deduction, Dialogue, Evidence, EvidenceCategory, Suspect, TimelineEvent } from './types';

// KÜÇÜK KRİZ W-K8 — Oyun ortasında vaka verisi güncellemesi (JSON)
// İki biçim kabul edilir:
//  1) Yama (önerilen): { schema: "wkta-case-update/1", caseId, version, notes?, upsert?: {...}, remove?: { evidence?, dialogues?, deductions? } }
//  2) Tam vaka: Case nesnesinin tamamı (aynı id, daha yüksek version)
// Doğrulama tam geçmeden hiçbir şey uygulanmaz (ya hep ya hiç). İlerleme kimliklerle tutulduğu için korunur.

export interface CasePatch {
  schema: 'wkta-case-update/1';
  caseId: string;
  version: number;
  notes?: string;
  upsert?: {
    suspects?: Partial<Suspect>[];
    evidence?: Partial<Evidence>[];
    dialogues?: Partial<Dialogue>[];
    deductions?: Partial<Deduction>[];
    timeline?: TimelineEvent[];
    causes?: Partial<CauseOption>[];
    origins?: Record<string, string>;
    truthEvidence?: Record<string, string[]>; // kanıt grubuna yeni geçerli delil kimlikleri
  };
  remove?: { evidence?: string[]; dialogues?: string[]; deductions?: string[] };
}

export interface UpdateSummary {
  fromVersion: number;
  toVersion: number;
  notes?: string;
  added: { evidence: string[]; dialogues: string[]; deductions: string[]; suspects: string[] };
  updated: { evidence: string[]; dialogues: string[]; deductions: string[]; suspects: string[] };
  removed: { evidence: string[]; dialogues: string[]; deductions: string[] };
  timelineAdded: number;
}

export type UpdateResult = { ok: true; merged: Case; summary: UpdateSummary } | { ok: false; errors: string[] };

const CATEGORIES: EvidenceCategory[] = ['email', 'log', 'meeting', 'screenshot', 'message', 'statement', 'document'];
const TS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const isStr = (v: unknown) => typeof v === 'string' && v.trim().length > 0;

type Keyed = { id: string };
function upsertList<T extends Keyed>(list: T[], items: Partial<T>[] | undefined, added: string[], updated: string[]): T[] {
  const out = [...list];
  for (const it of items ?? []) {
    const i = out.findIndex((x) => x.id === it.id);
    if (i >= 0) { out[i] = { ...out[i], ...it }; updated.push(it.id as string); }
    else { out.push(it as T); added.push(it.id as string); }
  }
  return out;
}

export function applyCaseUpdate(current: Case, raw: unknown): UpdateResult {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') return { ok: false, errors: ['Dosya geçerli bir JSON nesnesi değil.'] };
  const obj = raw as Record<string, unknown>;

  const summary: UpdateSummary = {
    fromVersion: current.version, toVersion: Number(obj.version), notes: typeof obj.notes === 'string' ? obj.notes : undefined,
    added: { evidence: [], dialogues: [], deductions: [], suspects: [] },
    updated: { evidence: [], dialogues: [], deductions: [], suspects: [] },
    removed: { evidence: [], dialogues: [], deductions: [] },
    timelineAdded: 0,
  };

  const id = obj.schema === 'wkta-case-update/1' ? obj.caseId : obj.id;
  if (id !== current.id) errors.push(`Bu güncelleme "${String(id)}" vakasına ait; açık vaka "${current.id}".`);
  if (!Number.isFinite(summary.toVersion)) errors.push('"version" alanı sayı olmalı.');
  else if (summary.toVersion <= current.version) errors.push(`Sürüm v${summary.toVersion} zaten yüklü ya da eski (mevcut: v${current.version}).`);
  if (errors.length) return { ok: false, errors };

  let merged: Case;
  if (obj.schema === 'wkta-case-update/1') {
    const patch = obj as unknown as CasePatch;
    const u = patch.upsert ?? {};
    for (const [k, v] of Object.entries(u)) {
      if (['origins', 'truthEvidence'].includes(k)) { if (typeof v !== 'object' || Array.isArray(v)) errors.push(`upsert.${k} bir nesne olmalı.`); }
      else if (!Array.isArray(v)) errors.push(`upsert.${k} bir dizi olmalı.`);
      else (v as Keyed[]).forEach((x, i) => { if (k !== 'timeline' && !isStr(x?.id)) errors.push(`upsert.${k}[${i}]: "id" eksik.`); });
    }
    if (errors.length) return { ok: false, errors };
    const rm = patch.remove ?? {};
    const required = new Set(current.truth.requiredEvidenceGroups.flatMap((g) => g.anyOf));
    for (const e of rm.evidence ?? []) if (required.has(e)) errors.push(`${e} doğru çözüm için gerekli bir kanıt; silinemez.`);

    merged = {
      ...current,
      version: summary.toVersion,
      suspects: upsertList(current.suspects, u.suspects, summary.added.suspects, summary.updated.suspects),
      evidence: upsertList(current.evidence, u.evidence, summary.added.evidence, summary.updated.evidence),
      dialogues: upsertList(current.dialogues, u.dialogues, summary.added.dialogues, summary.updated.dialogues),
      deductions: upsertList(current.deductions, u.deductions, summary.added.deductions, summary.updated.deductions),
      causes: upsertList(current.causes, u.causes, [], []),
      origins: { ...current.origins, ...u.origins },
      timeline: [...current.timeline],
      truth: {
        ...current.truth,
        requiredEvidenceGroups: current.truth.requiredEvidenceGroups.map((g) => ({ ...g, anyOf: [...new Set([...g.anyOf, ...(u.truthEvidence?.[g.id] ?? [])])] })),
      },
    };
    for (const t of u.timeline ?? []) {
      if (!merged.timeline.some((x) => x.time === t.time && x.evidenceId === t.evidenceId)) { merged.timeline.push(t); summary.timelineAdded++; }
    }
    merged.evidence = merged.evidence.filter((e) => !(rm.evidence ?? []).includes(e.id));
    merged.dialogues = merged.dialogues.filter((d) => !(rm.dialogues ?? []).includes(d.id));
    merged.deductions = merged.deductions.filter((d) => !(rm.deductions ?? []).includes(d.id));
    summary.removed = { evidence: rm.evidence ?? [], dialogues: rm.dialogues ?? [], deductions: rm.deductions ?? [] };
    // Sıralı zaman çizelgesi: gün önekli olaylar en başta
    merged.timeline.sort((a, b) => sortKey(a.time).localeCompare(sortKey(b.time)));
  } else {
    merged = obj as unknown as Case;
    const diff = <T extends Keyed>(a: T[], b: T[] | undefined, add: string[], upd: string[]) =>
      (b ?? []).forEach((x) => (a.some((y) => y.id === x.id) ? (JSON.stringify(a.find((y) => y.id === x.id)) !== JSON.stringify(x) && upd.push(x.id)) : add.push(x.id)));
    diff(current.evidence, merged.evidence, summary.added.evidence, summary.updated.evidence);
    diff(current.dialogues, merged.dialogues, summary.added.dialogues, summary.updated.dialogues);
    diff(current.deductions, merged.deductions, summary.added.deductions, summary.updated.deductions);
    diff(current.suspects, merged.suspects, summary.added.suspects, summary.updated.suspects);
    summary.removed.evidence = current.evidence.filter((e) => !merged.evidence?.some((x) => x.id === e.id)).map((e) => e.id);
  }

  errors.push(...validateCase(merged));
  return errors.length ? { ok: false, errors } : { ok: true, merged, summary };
}

const sortKey = (t: string) => (/^\d{2}:\d{2}$/.test(t) ? `2|${t}` : `1|${t.padStart(12, '0')}`);

// Birleştirilmiş vakanın tutarlılığı: zorunlu alanlar ve tüm kimlik referansları
export function validateCase(c: Case): string[] {
  const err: string[] = [];
  for (const k of ['id', 'title', 'summary', 'goal'] as const) if (!isStr(c[k])) err.push(`Vaka: "${k}" eksik.`);
  for (const k of ['suspects', 'evidence', 'dialogues', 'deductions', 'timeline', 'causes'] as const) if (!Array.isArray(c[k])) { err.push(`Vaka: "${k}" dizisi eksik.`); return err; }
  if (!c.truth || !isStr(c.truth.causeId)) { err.push('Vaka: "truth" eksik.'); return err; }
  const ev = new Set(c.evidence.map((e) => e.id));
  const sus = new Set(c.suspects.map((s) => s.id));
  const dupe = (arr: Keyed[], name: string) => { const seen = new Set<string>(); arr.forEach((x) => { if (seen.has(x.id)) err.push(`${name}: "${x.id}" kimliği iki kez var.`); seen.add(x.id); }); };
  dupe(c.evidence, 'Delil'); dupe(c.dialogues, 'Soru'); dupe(c.deductions, 'Çıkarım'); dupe(c.suspects, 'Şüpheli');
  c.suspects.forEach((s) => { for (const k of ['name', 'role', 'profile'] as const) if (!isStr(s[k])) err.push(`Şüpheli ${s.id}: "${k}" eksik.`); });
  c.evidence.forEach((e) => {
    if (!isStr(e.title)) err.push(`Delil ${e.id}: "title" eksik.`);
    if (!CATEGORIES.includes(e.category)) err.push(`Delil ${e.id}: kategori "${e.category}" geçersiz (${CATEGORIES.join(', ')}).`);
    if (!TS.test(e.timestamp ?? '')) err.push(`Delil ${e.id}: timestamp "YYYY-MM-DDTHH:MM" olmalı.`);
    if (!isStr(e.content)) err.push(`Delil ${e.id}: "content" eksik.`);
    if (!Array.isArray(e.tags)) err.push(`Delil ${e.id}: "tags" dizi olmalı.`);
    if (e.status && !['verified', 'suspicious', 'invalid', 'archived', 'retracted'].includes(e.status)) err.push(`Delil ${e.id}: status "${e.status}" geçersiz.`);
    (e.suspectIds ?? []).forEach((s) => !sus.has(s) && err.push(`Delil ${e.id}: bilinmeyen şüpheli "${s}".`));
  });
  c.dialogues.forEach((d) => {
    if (!sus.has(d.suspectId)) err.push(`Soru ${d.id}: bilinmeyen şüpheli "${d.suspectId}".`);
    if (!isStr(d.question) || !isStr(d.answer)) err.push(`Soru ${d.id}: "question" ve "answer" zorunlu.`);
    [...(d.unlocks ?? []), ...(d.requires ?? [])].forEach((x) => !ev.has(x) && err.push(`Soru ${d.id}: bilinmeyen delil "${x}".`));
  });
  c.deductions.forEach((d) => {
    if (!Array.isArray(d.evidenceIds) || d.evidenceIds.length !== 2) { err.push(`Çıkarım ${d.id}: tam iki delil gerekir.`); return; }
    d.evidenceIds.forEach((x) => !ev.has(x) && err.push(`Çıkarım ${d.id}: bilinmeyen delil "${x}".`));
    if (!['link', 'contradiction'].includes(d.kind)) err.push(`Çıkarım ${d.id}: kind "link" ya da "contradiction" olmalı.`);
    if (!isStr(d.title) || !isStr(d.finding)) err.push(`Çıkarım ${d.id}: "title" ve "finding" zorunlu.`);
  });
  c.timeline.forEach((t, i) => !ev.has(t.evidenceId) && err.push(`Zaman çizelgesi #${i + 1}: bilinmeyen delil "${t.evidenceId}".`));
  if (!c.causes.some((x) => x.id === c.truth.causeId)) err.push('Doğru neden seçenekler arasında yok.');
  if (!sus.has(c.truth.responsibleId)) err.push('Sorumlu kişi şüpheliler arasında yok.');
  c.truth.requiredEvidenceGroups.forEach((g) => g.anyOf.forEach((x) => !ev.has(x) && err.push(`Kanıt grubu ${g.id}: bilinmeyen delil "${x}".`)));
  return err;
}

const KEY = (id: string) => `wkta.caseData.${id}`;
export function loadCaseOverride(base: Case): Case | null {
  try {
    const raw = localStorage.getItem(KEY(base.id));
    if (!raw) return null;
    const c = JSON.parse(raw) as Case;
    return c.id === base.id && c.version > base.version && validateCase(c).length === 0 ? c : null;
  } catch { return null; }
}
export function saveCaseOverride(c: Case | null, id: string) {
  try { if (c) localStorage.setItem(KEY(id), JSON.stringify(c)); else localStorage.removeItem(KEY(id)); } catch { /* */ }
}
