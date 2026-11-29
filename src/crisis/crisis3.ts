import type { Case, Deduction, Dialogue, Evidence, TimelineEvent } from '../engine/types';

// ZORUNLU KRİZ 3 — Tanık Geri Çekilme
// Soruşturmanın ortasında Selin Aydın önceki ifadesini (e13: "08:30–09:00 toplantı odasındaydım") geri çeker.
// Eski ifade 'retracted' durumuna geçer; ona dayanan çıkarımlar otomatik olarak "etkilendi / şüpheli" uyarısı alır,
// kimseyi aklamaz. Selin için yeni bir sorgu dalı açılır; yeni ifade (e17) ve yeni bağlantılar gelir.
// Gerçek (doğru çözüm) değişmez: Selin baskı yaptı ama değişikliği yapmadı. Bayrak: flags.crisis3.

export const CRISIS3 = {
  code: 'Kriz 3',
  suspectId: 'selin',
  retractedEvidenceId: 'e13',
  newEvidenceId: 'e17',
  branch: 'retraction',
  headline: 'Selin Aydın ifadesini geri çekti',
  explanation:
    'Selin Aydın avukatıyla birlikte geldi ve önceki ifadesini geri çekti: 08:30–09:00 arasında sürekli toplantı odasında olmadığını, ' +
    '08:38 civarında Elif\'in masasına gidip ağırlık testini acele bitirmesi için baskı yaptığını söylüyor. ' +
    'Eski ifadesine dayanan çıkarımlar artık şüpheli; Selin için yeni bir sorgu dalı açıldı.',
};

const revised: Evidence = {
  id: 'e17',
  origin: 'selin',
  title: 'Revize İfade: Selin Elif\'in Masasındaydı',
  category: 'statement',
  timestamp: '2026-11-24T21:10',
  source: 'Sorgu tutanağı (avukat eşliğinde, revize)',
  content:
    'Selin Aydın: "Önceki ifademi geri çekiyorum. 08:38 civarı toplantı odasından çıkıp Elif\'in masasına gittim. ' +
    '\'Testini hemen bitir, 09:00\'da canlıdayız\' dedim. Ekranına bakmadım, hangi ortamda olduğunu bilmiyorum. 08:45\'te provaya döndüm."',
  tags: ['ifade', 'revize', 'baskı', 'konum'],
  suspectIds: ['selin', 'elif'],
  status: 'suspicious',
  statusNote: 'Yeni beyan; tek taraflı, bağımsız kayıtla doğrulanmalı.',
  locked: true,
};

const branch: Dialogue[] = [
  {
    id: 'q-s4', suspectId: 'selin', branch: 'retraction',
    question: 'Önceki ifadenizi neden geri çekiyorsunuz?',
    answer: 'Çünkü eksik anlattım. Provayı bir ara bıraktım. 08:38 gibi Elif\'in masasına gidip testi hemen bitirmesini söyledim. Kendimi kötü göstermek istemedim.',
    unlocks: ['e17'],
  },
  {
    id: 'q-s5', suspectId: 'selin', branch: 'retraction', requires: ['e17'],
    question: 'Elif\'in masasındayken ekranında ne gördünüz?',
    answer: 'Ekranına bakmadım, gerçekten. Terminal açıktı galiba ama ben teknik değilim. Sadece "09:00\'a yetişsin" dedim ve 08:45\'te geri döndüm.',
  },
  {
    id: 'q-s6', suspectId: 'selin', branch: 'retraction', requires: ['e17'],
    question: 'Elif\'e üretimde değişiklik yapmasını siz mi söylediniz?',
    answer: 'Hayır. "Testi bitir" dedim, nerede yapacağını söylemedim. Üretim mi staging mi, o ayrımı bilmem. Ama baskı yaptığım doğru.',
  },
];

const deductions: Deduction[] = [
  {
    id: 'd17', evidenceIds: ['e17', 'e7'], kind: 'link',
    title: 'Baskı altında aceleyle deneme',
    finding: 'Selin 08:38\'de Elif\'e "testi hemen bitir" dedi; Elif bir dakika sonra (08:39) "lansmandan önce son bir deneme" yazdı. Acele, ortam karışıklığını açıklıyor.',
  },
  {
    id: 'd18', evidenceIds: ['e17', 'e9'], kind: 'contradiction',
    title: 'Selin kendi kuralını çiğnedi',
    finding: '07:50\'de "son dakika deneme yapmayın" diye yazan Selin, 08:38\'de Elif\'ten testi hemen bitirmesini istedi.',
  },
  {
    id: 'd19', evidenceIds: ['e17', 'e5'], kind: 'link',
    title: 'Baskı yaptı ama değişikliği yapmadı',
    finding: 'Selin\'in ağda cihazı yok ve değişiklik Elif\'in dizüstünden geldi. Selin\'in rolü baskı; komutu çalıştıran o değil.',
    clears: ['selin'],
  },
];

const timeline: TimelineEvent[] = [
  { time: '08:38', label: 'Selin Elif\'in masasında: "testi hemen bitir" (revize ifade)', evidenceId: 'e17' },
];

export function applyCrisis3(base: Case, revealed: boolean): Case {
  if (!revealed) return base;
  const tl = [...base.timeline];
  const idx = tl.findIndex((t) => t.time === '08:39');
  tl.splice(idx < 0 ? tl.length : idx, 0, ...timeline);
  return {
    ...base,
    suspects: base.suspects.map((s) => (s.id === CRISIS3.suspectId
      ? { ...s, alibi: 'İFADESİNİ DEĞİŞTİRDİ: 08:38\'de Elif\'in masasına gidip baskı yaptığını, 08:45\'te provaya döndüğünü söylüyor.', retracted: true }
      : s)),
    evidence: [
      ...base.evidence.map((e) => (e.id === CRISIS3.retractedEvidenceId
        ? { ...e, status: 'retracted' as const, statusNote: 'Tanık bu ifadeyi geri çekti (bkz. Revize İfade). Kanıt değeri yok; ona dayanan çıkarımlar şüpheli.' }
        : e)),
      revised,
    ],
    dialogues: [...base.dialogues.map((d) => (d.id === 'q-s2' ? { ...d, retracted: true } : d)), ...branch],
    deductions: [...base.deductions, ...deductions],
    timeline: tl,
  };
}

// Oyunun ortasında otomatik: eski ifadeye dayanan bir çıkarım kurulunca ya da 8 soru sorulunca. Demo: Ayarlar veya ?crisis3=now
export function shouldRevealCrisis3(p: { deductions: string[]; asked: string[] }): boolean {
  return p.deductions.includes('d8') || p.deductions.includes('d15') || p.asked.length >= 8;
}
