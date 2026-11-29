import type { Dialogue, Suspect } from '../engine/types';

// Gemini YALNIZCA üslup katmanıdır: sabit cevabı şüphelinin ağzından yeniden ifade eder.
// Gerçek koruması: modelin cevabında orijinalde olmayan saat/sayı/IP/kimlik geçerse statik cevaba dönülür.
const KEY_STORAGE = 'wkta.geminiKey';
const MODEL_STORAGE = 'wkta.geminiModel';
export const DEFAULT_MODEL = 'gemini-3.1-flash-lite';
const RETIRED = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash']; // yeni kullanıcılara kapalı

export function getGeminiKey(): string {
  try {
    return localStorage.getItem(KEY_STORAGE) || (import.meta.env.VITE_GEMINI_API_KEY as string) || '';
  } catch { return (import.meta.env.VITE_GEMINI_API_KEY as string) || ''; }
}
export function setGeminiKey(k: string) { try { localStorage.setItem(KEY_STORAGE, k.trim()); } catch { /* */ } }
export function getGeminiModel(): string {
  try { const m = localStorage.getItem(MODEL_STORAGE); return m && !RETIRED.includes(m) ? m : DEFAULT_MODEL; } catch { return DEFAULT_MODEL; }
}
export function setGeminiModel(m: string) { try { localStorage.setItem(MODEL_STORAGE, m.trim() || DEFAULT_MODEL); } catch { /* */ } }

const factTokens = (s: string) =>
  new Set((s.match(/\d+(?:[.:,]\d+)*|e\d+|10\.0\.\d+\.\d+/gi) || []).map((t) => t.toLowerCase()));

// context: sorunun kendisi; soruda geçen saat/IP cevapta tekrar edilebilir, yeni bilgi sayılmaz
export function passesFactGuard(original: string, generated: string, context = ''): boolean {
  const allowed = factTokens(`${original} ${context}`);
  for (const t of factTokens(generated)) if (!allowed.has(t)) return false;
  return generated.length > 0 && generated.length < original.length * 3 + 200;
}

export type AiResult = { text: string; source: 'ai' | 'static'; note?: string };

export async function styleAnswer(suspect: Suspect, d: Dialogue, timeoutMs = 7000): Promise<AiResult> {
  const key = getGeminiKey();
  if (!key) return { text: d.answer, source: 'static', note: 'API anahtarı yok, statik cevap' };
  const prompt =
    `Sen bir dedektif oyunundaki şüpheli "${suspect.name}" (${suspect.role}) karakterisin. Üslubun: ${suspect.style}\n` +
    `Dedektifin sorusu: "${d.question}"\n` +
    `Vaka dosyasındaki SABİT cevap: "${d.answer}"\n\n` +
    `Kurallar: Bu cevabı karakterin üslubuyla, Türkçe, en fazla 3 cümleyle yeniden söyle. ` +
    `YENİ BİLGİ, saat, sayı, isim, kanıt veya olay EKLEME; sabit cevapta geçmeyen hiçbir rakam yazma; anlamı değiştirme; sadece repliği yaz.`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(getGeminiModel())}:generateContent`,
      {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.7, maxOutputTokens: 300 } }),
      },
    );
    if (!res.ok) return { text: d.answer, source: 'static', note: `Gemini hata ${res.status}, statik cevap` };
    const data = await res.json();
    const text: string = (data?.candidates?.[0]?.content?.parts || []).map((p: { text?: string }) => p.text || '').join('').trim();
    if (!passesFactGuard(d.answer, text, d.question)) return { text: d.answer, source: 'static', note: 'AI cevabı vaka dışı bilgi içerdi, statik cevap gösterildi' };
    return { text, source: 'ai' };
  } catch {
    return { text: d.answer, source: 'static', note: 'Gemini erişilemedi, statik cevap' };
  } finally {
    clearTimeout(timer);
  }
}
