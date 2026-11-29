// Feature flag sistemi — kriz gereksinimleri ana akışı bozmadan bayrak arkasında açılır/kapanır.
// Öncelik: varsayılan < localStorage < URL (?flags=a,b  ?noflags=c  ?ai=off|on)
export interface Flags {
  aiDialogue: boolean; // Gemini ile şüpheli üslubunda diyalog (kapalıysa statik vaka dosyası cevabı)
  hints: boolean; // panoda ipucu butonu
  noirTheme: boolean;
  directorMode: boolean; // R tuşuyla açılan çekim modu (demo videosu) // Noir dedektif masası teması (kapalıyken eski koyu tema)
  wk4SameSource: boolean; // Küçük kriz W-K4
  wk8JsonUpdate: boolean; // Küçük kriz W-K8
  crisis1: boolean;
  crisis2: boolean;
  crisis3: boolean;
}

export const DEFAULT_FLAGS: Flags = {
  aiDialogue: false,
  hints: true,
  noirTheme: true,
  directorMode: true,
  wk4SameSource: true,
  wk8JsonUpdate: true,
  crisis1: true,
  crisis2: true,
  crisis3: true,
};

export const FLAG_LABELS: Record<keyof Flags, string> = {
  aiDialogue: 'AI diyalog (Gemini)',
  hints: 'Pano ipuçları',
  noirTheme: 'Noir dedektif teması',
  directorMode: 'Çekim modu (R tuşu)',
  wk4SameSource: 'W-K4 Aynı kaynak uyarısı',
  wk8JsonUpdate: 'W-K8 JSON ile vaka güncelleme',
  crisis1: 'Kriz 1 (W-B1)',
  crisis2: 'Kriz 2 (süre + kasa)',
  crisis3: 'Kriz 3 (tanık geri çekilme)',
};

const KEY = 'wkta.flags';

export function loadFlags(): Flags {
  let flags: Flags = { ...DEFAULT_FLAGS };
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) flags = { ...flags, ...JSON.parse(saved) };
  } catch { /* storage yoksa varsayılanlar */ }
  const params = new URLSearchParams(window.location.search);
  const set = (list: string | null, value: boolean) =>
    list?.split(',').forEach((k) => { if (k in flags) (flags as unknown as Record<string, boolean>)[k] = value; });
  set(params.get('flags'), true);
  set(params.get('noflags'), false);
  const ai = params.get('ai');
  if (ai === 'off') flags.aiDialogue = false;
  if (ai === 'on') flags.aiDialogue = true;
  return flags;
}

export function saveFlags(flags: Flags) {
  try { localStorage.setItem(KEY, JSON.stringify(flags)); } catch { /* yok say */ }
}
