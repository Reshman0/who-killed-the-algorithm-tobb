import type { Case, Deduction, Evidence, TimelineEvent } from '../engine/types';

// ZORUNLU KRİZ 1 — Sahte Delil / Yanlış Zaman Damgası (W-B1)
// Bayrak: flags.crisis1. Kapalıyken temel vaka dosyası hiç değişmez.
// Vakaya "en ikna edici" suçlayıcı delil (kamera kaydı) eklenir; kriz duyurusuyla saat damgasının
// yanlış olduğu ortaya çıkar, delil GEÇERSİZ olur ve ona dayanan çıkarımlar uyarı alır.

export const CRISIS1 = {
  id: 'crisis1',
  code: 'W-B1',
  title: 'Sahte Delil / Yanlış Zaman Damgası',
  invalidEvidenceId: 'e14',
  correctionEvidenceId: 'e15',
  headline: 'Kamera kaydının saat damgası yanlış çıktı',
  explanation:
    'IT ekibi, Okan\'ı 08:40\'ta sunucu odası kapısında gösteren CAM-03 kaydının saat damgasının hatalı olduğunu bildirdi. ' +
    'Kayıt cihazı 22 Kasım\'daki elektrik kesintisinden sonra NTP senkronizasyonunu kaybetmiş ve tarihi tam bir gün ileri yazıyor. ' +
    'Görüntü aslında 23 Kasım 08:40\'a ait. Bu delil artık GEÇERSİZ; ona dayanan "Okan değişiklik anında sunucu odasındaydı" çıkarımı da kanıt değeri taşımıyor.',
};

const camera: Evidence = {
  id: 'e14',
  title: 'Kamera Kaydı: Sunucu Odası',
  category: 'screenshot',
  timestamp: '2026-11-24T08:40',
  source: 'CAM-03 · Sunucu odası koridoru (DVR)',
  origin: 'cctv',
  content:
    'Kare 08:40:12 — Okan Demir, dizüstü bilgisayarıyla sunucu odası kapısında, kartını okutuyor.\n' +
    'Kare 08:44:55 — Okan odadan çıkıyor.\n[Görüntü zaman damgası: 24.11.2026 08:40]',
  tags: ['kamera', 'konum', 'ops-admin', '08:42'],
  suspectIds: ['okan'],
  status: 'verified',
};

const dvrReport: Evidence = {
  id: 'e15',
  title: 'IT Raporu: DVR Saat Sapması',
  category: 'document',
  timestamp: '2026-11-24T11:30',
  source: 'IT destek · bilet #4471',
  origin: 'it-support',
  content:
    'CAM-03 DVR cihazı 22 Kas elektrik kesintisinden beri NTP\'ye bağlanamıyor.\n' +
    'Ölçülen sapma: +1 gün (cihaz 24.11 gösterirken gerçek tarih 23.11).\n' +
    'Sonuç: "24.11 08:40" damgalı kayıtlar gerçekte 23.11 08:40\'a aittir. Okan 23 Kas sabahı planlı bakım için sunucu odasındaydı (bakım takvimi ekte).',
  tags: ['kamera', 'zaman damgası', 'doğrulama'],
  locked: true,
  status: 'verified',
};

const deductions: Deduction[] = [
  {
    id: 'd10', evidenceIds: ['e14', 'e1'], kind: 'link',
    title: 'Okan değişiklik anında sunucu odasındaydı',
    finding: 'Kamera Okan\'ı 08:40–08:44 arasında sunucu odasında gösteriyor; değişiklik 08:42\'de onun hesabıyla yapıldı.',
    implicates: ['okan'],
  },
  {
    id: 'd11', evidenceIds: ['e14', 'e15'], kind: 'contradiction',
    title: 'Kamera kaydı bir gün önceye ait',
    finding: 'DVR saati +1 gün sapmış; "24 Kas 08:40" kaydı gerçekte 23 Kas\'taki planlı bakıma ait. Kamera Okan\'ı olay sabahına bağlamıyor.',
    clears: ['okan'],
  },
  {
    id: 'd12', evidenceIds: ['e14', 'e4'], kind: 'contradiction',
    title: 'Kamera ile kart kaydı uyuşmuyor',
    finding: 'Kamera Okan\'ı 08:40\'ta içeride gösteriyor ama bina kart kaydı ilk girişini 08:51\'de yazıyor. İki kayıttan biri yanlış zaman damgası taşıyor.',
  },
];

const timeline: TimelineEvent[] = [
  { time: '08:40', label: 'Kamera: Okan sunucu odası kapısında (CAM-03)', evidenceId: 'e14' },
];

export function applyCrisis1(base: Case, revealed: boolean): Case {
  const cam: Evidence = revealed
    ? { ...camera, status: 'invalid', statusNote: 'Yanlış zaman damgası: DVR +1 gün sapmış, görüntü 23 Kas 08:40\'a ait (IT bilet #4471).' }
    : camera;
  const tl = [...base.timeline];
  const idx = tl.findIndex((t) => t.time === '08:41');
  tl.splice(idx < 0 ? tl.length : idx, 0, ...timeline);
  return {
    ...base,
    evidence: [...base.evidence, cam, dvrReport],
    deductions: [...base.deductions, ...deductions],
    timeline: tl,
    truth: {
      ...base.truth,
      misleadingEvidence: [...base.truth.misleadingEvidence, 'e14'],
      requiredEvidenceGroups: base.truth.requiredEvidenceGroups.map((g) => (g.id === 'alibi' ? { ...g, anyOf: [...g.anyOf, 'e15'] } : g)),
    },
  };
}

// Kriz otomatik olarak oyunun ortasında tetiklenir (kamera bağlantısı kurulunca, 5 sorgudan sonra ya da rapor sunulunca);
// demo için Ayarlar'dan veya ?crisis1=now ile anında tetiklenebilir.
export function shouldRevealCrisis1(p: { deductions: string[]; asked: string[]; report?: unknown }): boolean {
  return p.deductions.includes('d10') || p.asked.length >= 5 || !!p.report;
}
