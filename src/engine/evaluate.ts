import { isVoid, type Case } from './types';
import { sameSourceGroups, independence, isSameSourceDeduction } from '../crisis/wk4';
import { deductionInvalid, foundDeductions, strongFoundDeductions, type Progress, type SubmittedReport } from './state';

export interface Feedback { tone: 'good' | 'warn' | 'bad'; text: string }
export interface Evaluation {
  score: number;
  max: number;
  grade: string;
  breakdown: { label: string; got: number; max: number }[];
  feedback: Feedback[];
  solved: boolean;
  crisis?: { title: string; lines: Feedback[] };
  crisis2?: { title: string; lines: Feedback[] };
  crisis3?: { title: string; lines: Feedback[] };
}

// Kanıt olmadan doğru tahmin tam puan alamaz: puanın %65'i kanıt, çıkarım ve kalibrasyona bağlıdır.
export function evaluate(c: Case, p: Progress, r: SubmittedReport): Evaluation {
  const t = c.truth;
  const fb: Feedback[] = [];
  const causeOk = r.causeId === t.causeId;
  const respOk = r.responsibleId === t.responsibleId;
  const cause = c.causes.find((x) => x.id === r.causeId);

  const causePts = causeOk ? 25 : 0;
  fb.push(causeOk
    ? { tone: 'good', text: 'Neden doğru: kötü niyet değil, iptal edilmeyen paylaşılmış yetki ile kazara üretim değişikliği.' }
    : { tone: 'bad', text: `"${cause?.label ?? '?'}" vaka gerçekleriyle uyuşmuyor. ${causeHint(r.causeId)}` });

  const respPts = respOk ? 10 : 0;
  const resp = c.suspects.find((s) => s.id === r.responsibleId);
  fb.push(respOk
    ? { tone: 'good', text: `Değişikliği fiilen yapan kişi ${resp?.name}. Ama tek sorumlu o değil: yetkiyi iptal etmeyen süreç de kök nedenin parçası.` }
    : { tone: 'bad', text: `${resp?.name ?? 'Seçilen kişi'} 08:42 değişikliğini yapmış olamaz; kayıtlar başka birini gösteriyor.` });

  // Kriz 1: geçersiz deliller kanıt sayılmaz
  const isInvalid = (id: string) => isVoid(c.evidence.find((e) => e.id === id)?.status);
  const validPicked = r.evidenceIds.filter((id) => !isInvalid(id));
  const invalidPicked = r.evidenceIds.filter(isInvalid);

  // Kanıt kapsaması
  let groupPts = 0;
  for (const g of t.requiredEvidenceGroups) {
    const hit = g.anyOf.some((id) => validPicked.includes(id));
    if (hit) { groupPts += 10; fb.push({ tone: 'good', text: `Kanıtlandı: ${g.label}.` }); }
    else fb.push({ tone: 'warn', text: `Eksik kanıt: ${g.label}. Bunu destekleyen bir delil seçmedin.` });
  }
  const misleading = validPicked.filter((id) => t.misleadingEvidence.includes(id));
  const penalty = Math.min(groupPts, misleading.length * 4 + invalidPicked.length * 5);
  if (invalidPicked.length) {
    const names = invalidPicked.map((id) => c.evidence.find((e) => e.id === id)?.title).join(', ');
    fb.push({ tone: 'bad', text: `Geçersiz, süresi dolmuş ya da geri çekilmiş delil kanıt sayılmadı (${names}). Geçerliliğini yitirmiş bir kayda dayanmak raporu zayıflatır. −${invalidPicked.length * 5}` });
  }
  {
    const names = misleading.map((id) => c.evidence.find((e) => e.id === id)?.title).join(', ');
    if (misleading.length) fb.push({ tone: 'warn', text: `Yanıltıcı delil seçtin (${names}): bunlar ilk bakışta şüphe uyandırıyor ama neden hakkında bir şey kanıtlamıyor. −${penalty}` });
  }
  const evidencePts = groupPts - penalty;

  // Çıkarımlar
  const dedMax = 15;
  const validDed = strongFoundDeductions(c, p).length;
  const weakDed = foundDeductions(c, p).filter((d) => !deductionInvalid(c, d) && isSameSourceDeduction(c, d));
  const invalidDed = foundDeductions(c, p).filter((d) => deductionInvalid(c, d));
  const dedPts = Math.round(Math.min(1, validDed / 5) * dedMax);
  fb.push({ tone: validDed >= 3 ? 'good' : 'warn', text: `Panoda ${validDed} geçerli bağlantı veya çelişki buldun${invalidDed.length ? ` (${invalidDed.length} çıkarım geçersiz delile dayandığı için sayılmadı)` : ''}${weakDed.length ? ` (${weakDed.length} çıkarım aynı kaynaktan geldiği için bağımsız doğrulama sayılmadı)` : ''}.` });

  // W-K4: bağımsız doğrulama
  if (c.independenceCheck && validPicked.length) {
    const ind = independence(c, validPicked);
    const groups = sameSourceGroups(c, validPicked);
    fb.push({ tone: ind.count >= 4 ? 'good' : 'warn', text: `Kanıtların ${ind.count} bağımsız kaynaktan geliyor (${validPicked.length} delil).` });
    for (const [origin, ids] of groups) {
      fb.push({ tone: 'warn', text: `Aynı kaynak: ${ids.map((id) => c.evidence.find((e) => e.id === id)?.title).join(' + ')} → hepsi "${c.origins?.[origin] ?? origin}" kaynaklı; birbirini bağımsız doğrulamaz.` });
    }
  }

  // Güven kalibrasyonu
  const strength = (causePts + respPts + evidencePts) / 75; // 0..1
  const conf = r.confidence / 100;
  const calPts = Math.round(Math.max(0, 1 - Math.abs(conf - strength)) * 10);
  if (conf > 0.7 && strength < 0.5) fb.push({ tone: 'bad', text: `Güven düzeyin %${r.confidence} ama kanıtların bunu taşımıyor. Aşırı özgüven puan kaybettirdi.` });
  else if (conf < 0.4 && strength > 0.8) fb.push({ tone: 'warn', text: 'Kanıtların güçlü, kendine daha çok güvenebilirdin.' });
  else fb.push({ tone: 'good', text: 'Güven düzeyin kanıtlarının gücüyle uyumlu.' });

  let score = causePts + respPts + evidencePts + dedPts + calPts;
  if (r.evidenceIds.length === 0) {
    score = Math.min(score, 35);
    fb.unshift({ tone: 'bad', text: 'Hiç kanıt sunmadın. Rastgele doğru tahmin tam puan kazandırmaz (en fazla 35).' });
  }
  // Sonuç ekranındaki gerekçeli kriz açıklaması
  let crisis: Evaluation['crisis'];
  const invalidEv = c.evidence.filter((e) => e.status === 'invalid');
  if (invalidEv.length) {
    const lines: Feedback[] = invalidEv.map((e) => ({ tone: 'warn', text: `${e.title} geçersiz sayıldı: ${e.statusNote ?? ''}` }));
    lines.push(invalidPicked.length
      ? { tone: 'bad', text: 'Raporun bu geçersiz delili hâlâ kanıt olarak gösteriyor. Delili çıkarıp bağımsız kayıtlarla (kart ve VPN kayıtları, IT raporu) desteklemelisin.' }
      : { tone: 'good', text: 'Raporun geçersiz delile dayanmıyor; kanıt zincirin kriz sonrasında da ayakta.' });
    if (invalidDed.length) lines.push({ tone: 'warn', text: `Panoda geçersiz delile dayanan çıkarım(lar): ${invalidDed.map((d) => d.title).join(', ')}. Bunlar şüpheliyi suçlamak için kullanılamaz.` });
    if (r.causeId === 'sabotage-admin') lines.push({ tone: 'bad', text: 'Sabotaj tezinin en güçlü dayanağı kamera kaydıydı. Kayıt bir gün önceye ait olduğu için Okan\'ı olay sabahına bağlayan geçerli kanıt kalmadı.' });
    const prev = p.reportHistory?.[p.reportHistory.length - 1];
    if (prev) {
      const prevCause = c.causes.find((x) => x.id === prev.causeId)?.label;
      lines.push({ tone: 'good', text: `Tahminini güncelledin: önceki rapor "${prevCause}" (${prev.score ?? '?'} puan, ${prev.evidenceIds.length} delil) → yeni rapor ${score} puan.` });
    } else if (!r.crisisRevealed) {
      lines.push({ tone: 'warn', text: 'Bu rapor kriz duyurusundan önce sunuldu. "Raporu düzenle" ile yeni bilgiye göre güncelleyebilirsin.' });
    }
    crisis = { title: 'Kriz Açıklaması · Yanlış Zaman Damgası', lines };
  }

  // Kriz 2: süresi dolan deliller ve kanıt kasası
  let crisis2: Evaluation['crisis'];
  if (c.evidence.some((e) => e.ttl)) {
    const lines: Feedback[] = [];
    const archived = c.evidence.filter((e) => e.status === 'archived');
    const vaulted = c.evidence.filter((e) => e.ttl && p.vault?.includes(e.id));
    lines.push(vaulted.length
      ? { tone: 'good', text: `Kasaya aldığın ${vaulted.length} delil geçerli kaldı: ${vaulted.map((e) => e.title).join(', ')}.` }
      : { tone: 'warn', text: 'Kanıt kasasına hiç delil almadın.' });
    if (archived.length) lines.push({ tone: 'warn', text: `Süresi dolup arşivlenen ${archived.length} delil kanıt sayılmadı: ${archived.map((e) => e.title).join(', ')}.` });
    const usedArchived = r.evidenceIds.filter((id) => c.evidence.find((e) => e.id === id)?.status === 'archived');
    if (usedArchived.length) lines.push({ tone: 'bad', text: 'Raporun süresi dolmuş delillere dayanıyor; bunların yerine süresiz kayıtları (kart kaydı, IP tablosu, toplantı notu, ifadeler) kullanabilirdin.' });
    lines.push({ tone: 'good', text: 'Vaka her durumda çözülebilir: her kanıt grubunda süresi dolmayan en az bir delil var.' });
    crisis2 = { title: 'Kriz 2 · Delil Geçerlilik Süresi', lines };
  }

  // Kriz 3: tanık geri çekilme
  let crisis3: Evaluation['crisis'];
  const retracted = c.evidence.filter((e) => e.status === 'retracted');
  if (retracted.length) {
    const lines: Feedback[] = retracted.map((e) => ({ tone: 'warn', text: `${e.title} geri çekildi: ${e.statusNote ?? ''}` }));
    const affected = foundDeductions(c, p).filter((d) => d.evidenceIds.some((id) => retracted.some((e) => e.id === id)));
    if (affected.length) lines.push({ tone: 'warn', text: `Eski ifadeye dayanan ${affected.length} çıkarımın şüpheli sayıldı ve puana katılmadı: ${affected.map((d) => d.title).join(', ')}.` });
    const branch = c.dialogues.filter((d) => d.branch);
    const asked = branch.filter((d) => p.asked.includes(d.id)).length;
    lines.push({ tone: asked === branch.length ? 'good' : 'warn', text: `Yeni sorgu dalında ${asked}/${branch.length} soru sordun.` });
    if (r.evidenceIds.some((id) => retracted.some((e) => e.id === id))) lines.push({ tone: 'bad', text: 'Raporun geri çekilen ifadeyi kanıt gösteriyor; bu delil artık tanığın beyanı değil.' });
    else lines.push({ tone: 'good', text: 'Raporun geri çekilen ifadeye dayanmıyor.' });
    if (p.deductions.includes('d19')) lines.push({ tone: 'good', text: 'Yeni ifadeyi bağımsız kayıtla (IP tablosu) karşılaştırıp Selin\'in rolünü doğru belirledin: baskı yaptı ama değişikliği yapmadı.' });
    lines.push({ tone: 'good', text: 'Geri çekilme olayın gerçeğini değiştirmiyor: kök neden yine yanlış yetkilendirme ve ortam karışıklığı; Selin\'in baskısı aceleyi açıklıyor.' });
    crisis3 = { title: 'Kriz 3 · Tanık Geri Çekilme', lines };
  }

  const solved = causeOk && respOk && groupPts >= 30;
  const grade = score >= 90 ? 'Baş Dedektif' : score >= 70 ? 'Kıdemli Dedektif' : score >= 45 ? 'Dedektif Yardımcısı' : 'Çaylak';
  return {
    score, max: 100, grade, solved, feedback: fb, crisis, crisis2, crisis3,
    breakdown: [
      { label: 'Olay nedeni', got: causePts, max: 25 },
      { label: 'Değişikliği yapan', got: respPts, max: 10 },
      { label: 'Kanıt kapsaması', got: evidencePts, max: 40 },
      { label: 'Pano çıkarımları', got: dedPts, max: dedMax },
      { label: 'Güven kalibrasyonu', got: calPts, max: 10 },
    ],
  };
}

function causeHint(id: string): string {
  switch (id) {
    case 'sabotage-admin': return 'Kart ve VPN kayıtları Okan\'ın 08:42\'de ne binada ne de uzaktan bağlı olduğunu gösteriyor.';
    case 'bad-release': return 'Deploy 08:30\'da yapıldı ve config checksum\'ı değişmedi; bozulma ayrı bir config işleminden geldi.';
    case 'pm-pressure': return 'Selin\'in üretim erişimi yok ve "son dakika deneme yapmayın" diye yazmış.';
    case 'external': return 'Değişikliğin kaynak IP\'si şirket içi ağda, envanterde kayıtlı bir cihaz.';
    default: return '';
  }
}
