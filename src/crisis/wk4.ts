import type { Case, Deduction, Evidence } from '../engine/types';

// KÜÇÜK KRİZ W-K4 — Aynı kaynaktan iki delil
// Her delilin bir "origin"i (onu üreten asıl kişi/sistem) vardır. Birbirini doğruluyor gibi görünen iki delil
// aynı kökenden geliyorsa uyarı gösterilir; her çıkarım için bağımsız doğrulama sayısı = farklı köken sayısı.
// Aynı kökenli çıkarımlar şüpheliyi aklamaz/suçlamaz. Bayrak: flags.wk4SameSource.

const trap: Deduction = {
  id: 'd13', evidenceIds: ['e7', 'e12'], kind: 'link',
  title: 'Elif\'in staging iddiası iki delille destekleniyor (?)',
  finding: 'Slack mesajı da sorgu ifadesi de Elif\'in sabah yalnızca staging\'de çalıştığını söylüyor. İki delil birbirini doğruluyor gibi görünüyor.',
  clears: ['elif'],
};

export function applyWK4(base: Case): Case {
  return { ...base, independenceCheck: true, deductions: [...base.deductions, trap] };
}

export const originOf = (e?: Evidence) => e?.origin ?? e?.id ?? '?';
export const originLabel = (c: Case, origin: string) => c.origins?.[origin] ?? origin;

export function independence(c: Case, evidenceIds: string[]) {
  const ev = evidenceIds.map((id) => c.evidence.find((e) => e.id === id)).filter(Boolean) as Evidence[];
  const origins = [...new Set(ev.map(originOf))];
  return { count: origins.length, total: ev.length, sameSource: ev.length > 1 && origins.length < ev.length, origins };
}

// Aynı kaynaktan gelen çıkarım bağımsız doğrulama değildir.
export const isSameSourceDeduction = (c: Case, d: Deduction) => !!c.independenceCheck && independence(c, d.evidenceIds).sameSource;

// Seçilen deliller içinde aynı kökenden gelen grupları bul (rapor için)
export function sameSourceGroups(c: Case, evidenceIds: string[]) {
  const by = new Map<string, string[]>();
  for (const id of evidenceIds) {
    const o = originOf(c.evidence.find((e) => e.id === id));
    by.set(o, [...(by.get(o) ?? []), id]);
  }
  return [...by.entries()].filter(([, ids]) => ids.length > 1);
}
