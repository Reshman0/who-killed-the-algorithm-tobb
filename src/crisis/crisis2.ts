import type { Case } from '../engine/types';
import type { Progress } from '../engine/state';

// ZORUNLU KRİZ 2 — Delil Geçerlilik Süresi ve Kanıt Kasası
// Bazı dijital deliller (log rotasyonu, mesaj saklama süresi, ekran kaydı tamponu) bulunduktan belirli süre sonra
// geçerliliğini yitirir. Silinmez; "arşivlendi" durumuna geçer ve kanıt sayılmaz. Oyuncu en fazla VAULT_SIZE delili
// kanıt kasasına alıp korur. Vaka her durumda çözülebilir: her kanıt grubunda süresiz en az bir delil vardır.
// Bayrak: flags.crisis2. Süre: Ayarlar veya ?ttl=1 (dakika).

export const VAULT_SIZE = 3;
export const DEFAULT_TTL_MIN = 10;
export const TTL_OPTIONS = [1, 2, 5, 10, 20];

// delil → temel sürenin çarpanı (farklı anlarda dolsunlar)
export const EXPIRING: Record<string, number> = { e7: 1, e8: 1.5, e16: 1.5, e2: 2, e11: 2 };

const KEY = 'wkta.ttlMinutes';
export function getTtlMinutes(): number {
  const url = Number(new URLSearchParams(window.location.search).get('ttl'));
  if (url > 0) return url;
  try { const v = Number(localStorage.getItem(KEY)); if (v > 0) return v; } catch { /* */ }
  return DEFAULT_TTL_MIN;
}
export function setTtlMinutes(m: number) { try { localStorage.setItem(KEY, String(m)); } catch { /* */ } }

const hhmmss = (ms: number) => new Date(ms).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export function deadlineOf(id: string, p: Progress, ttlMin: number): number | null {
  const start = p.evidenceClock?.[id];
  const mult = EXPIRING[id];
  if (start == null || mult == null) return null;
  return start + mult * ttlMin * 60_000;
}

export function applyCrisis2(base: Case, p: Progress, now: number, ttlMin: number): Case {
  return {
    ...base,
    evidence: base.evidence.map((e) => {
      if (!(e.id in EXPIRING)) return e;
      const withTtl = { ...e, ttl: EXPIRING[e.id] };
      if (e.status === 'invalid') return withTtl; // Kriz 1 geçersizliği önceliklidir
      if (p.vault?.includes(e.id)) return { ...withTtl, statusNote: '🔒 Kanıt kasasında; geçerliliği korunuyor.' };
      const dl = deadlineOf(e.id, p, ttlMin);
      if (dl != null && now >= dl) {
        return { ...withTtl, status: 'archived' as const, statusNote: `Geçerlilik süresi ${hhmmss(dl)}'de doldu; delil arşivlendi ve kanıt değeri yok. (Silinmedi, incelenebilir.)` };
      }
      return withTtl;
    }),
  };
}

export const fmtLeft = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
