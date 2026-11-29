import type { Case } from '../engine/types';

// SABİT VAKA DOSYASI — tüm kritik gerçekler, zaman çizelgesi ve doğru çözüm burada.
// Yapay zekâ yalnızca buradaki cevapları şüphelinin üslubuyla yeniden ifade edebilir; yeni kanıt üretemez.
export const case001: Case = {
  id: 'case-001',
  version: 1,
  title: 'Algoritmayı Kim Öldürdü?',
  subtitle: 'Vaka #001 · Lansman Sabahı',
  summary:
    'Nova Teknoloji\'nin yeni öneri motoru ÖneriX, lansman sabahı saat 09:00\'da çökmeye başladı: tüm kullanıcılara aynı üç ürün öneriliyor, tıklama oranı %80 düştü. ' +
    'Saat 08:42\'de üretim ortamındaki reco-config.yaml dosyasının değiştirildiği tespit edildi. O sabah ofiste dört ekip üyesi vardı. ' +
    'İlk bakışta suçlu görünen kişi gerçek sorumlu olmayabilir; neden kötü niyetli bir müdahale, hatalı bir sürüm ya da yanlış yetkilendirme olabilir.',
  goal:
    'Delilleri incele, şüphelileri sorgula, panoda delilleri birleştirerek çelişkileri yakala ve final raporunda olayın gerçek nedenini kanıtlarıyla sun.',
  incidentTime: '09:00',
  configChangeTime: '08:42',
  suspects: [
    {
      id: 'selin',
      name: 'Selin Aydın',
      role: 'Ürün Yöneticisi',
      avatar: '👩‍💼',
      profile:
        'Lansmanın sahibi. Üst yönetime "bugün çıkıyoruz" sözü verdi. Baskı altında, sert e-postalarıyla bilinir. Üretim sistemlerine teknik erişimi yok.',
      style: 'Hızlı, sabırsız, kurumsal ve iş odaklı konuşur; sık sık "lansman" ve "takvim" der.',
      alibi: '08:20\'de ofise geldi, 08:30–09:00 arası toplantı odasında sunum provası yaptı.',
    },
    {
      id: 'deniz',
      name: 'Deniz Kara',
      role: 'Yazılım Geliştirici',
      avatar: '👨‍💻',
      profile:
        'ÖneriX\'in arayüz ve API katmanını yazdı. Sabah 08:30\'da v4.2.0 sürümünü yayına aldı. Sürümden hemen sonra sistemin bozulması onu ilk şüpheli yapıyor.',
      style: 'Teknik, savunmacı, kısa cümleler kurar; commit, pipeline, diff gibi terimler kullanır.',
      alibi: '08:10\'da geldi, 08:30\'da deploy etti, sonra masasında logları izledi.',
    },
    {
      id: 'elif',
      name: 'Elif Şahin',
      role: 'Veri Analisti',
      avatar: '👩‍🔬',
      profile:
        'Öneri modelinin ağırlıklarını ayarlayan A/B testlerini yürütüyor. Geçen hafta bir test için geçici yetki aldı. Dikkatli ama o sabah çok yorgundu.',
      style: 'Kibar, detaycı, biraz gergin; sayılar ve yüzdelerle konuşur, kendini korumaya çalışır.',
      alibi: '08:05\'te geldi, "sabah boyunca staging ortamında çalıştım" diyor.',
    },
    {
      id: 'okan',
      name: 'Okan Demir',
      role: 'Sistem Yöneticisi',
      avatar: '🧑‍🔧',
      profile:
        'Üretim sunucularının ve ops-admin hesabının sahibi. Logdaki 08:42 değişikliği onun hesabından yapılmış görünüyor. Herkes ilk onu suçluyor.',
      style: 'Rahat, alaycı, kısa konuşur; "benim sistemim" der, sorumluluk konusunda hassastır.',
      alibi: '"Trafikteydim, 08:50 gibi geldim" diyor.',
    },
  ],
  evidence: [
    {
      id: 'e1',
      title: 'Yapılandırma Değişiklik Logu',
      category: 'log',
      timestamp: '2026-11-24T08:42',
      source: 'prod-reco-01 · audit.log',
      content:
        '08:42:17 CONFIG_UPDATE file=reco-config.yaml user=ops-admin src_ip=10.0.4.23\n' +
        '  - ctr_weight: 0.35\n  + ctr_weight: 3.5\n' +
        '08:42:18 RELOAD service=recommender status=OK',
      tags: ['config', 'üretim', 'ops-admin', '08:42'],
      suspectIds: ['okan'],
    },
    {
      id: 'e2',
      title: 'İzleme Alarmı',
      category: 'log',
      timestamp: '2026-11-24T09:00',
      source: 'Grafana · alert-manager',
      content:
        '09:00:03 ALERT reco_precision@10 0.61 → 0.12 (kritik)\n09:00:03 ALERT tüm segmentler için aynı top-3 öneri (item_812, item_77, item_3)\n' +
        'Not: Önbellek 09:00\'da yenilendi; yeni ağırlıklar ilk kez bu saatte kullanıcılara yansıdı.',
      tags: ['alarm', 'üretim', '09:00'],
    },
    {
      id: 'e3',
      title: 'Deploy Kaydı v4.2.0',
      category: 'log',
      timestamp: '2026-11-24T08:30',
      source: 'CI/CD · pipeline #2291',
      content:
        '08:30:02 DEPLOY v4.2.0 by deniz.kara  tests: 214/214 passed\nDeğişen dosyalar: web/ui/*, api/routes/feed.ts\nreco-config.yaml: DEĞİŞMEDİ (checksum aynı)',
      tags: ['deploy', 'sürüm', '08:30'],
      suspectIds: ['deniz'],
    },
    {
      id: 'e4',
      title: 'Kartlı Giriş Kayıtları',
      category: 'log',
      timestamp: '2026-11-24T08:51',
      source: 'Bina güvenlik sistemi',
      content:
        '08:05 Elif Şahin — Ana giriş\n08:10 Deniz Kara — Ana giriş\n08:20 Selin Aydın — Ana giriş\n08:51 Okan Demir — Otopark girişi',
      tags: ['giriş', 'konum', 'alibi'],
      suspectIds: ['okan', 'elif', 'deniz', 'selin'],
    },
    {
      id: 'e5',
      title: 'IP / Cihaz Atama Tablosu',
      category: 'document',
      timestamp: '2026-11-24T08:00',
      source: 'IT envanteri · dhcp-leases',
      content:
        '10.0.4.11 → OKAN-THINKPAD (Okan Demir)\n10.0.4.17 → DENIZ-DESKTOP (Deniz Kara)\n10.0.4.23 → ELIF-MBP (Elif Şahin)\n10.0.4.30 → TOPLANTI-ODASI-TV',
      tags: ['ip', 'cihaz', 'ağ'],
      locked: true,
      suspectIds: ['elif'],
    },
    {
      id: 'e6',
      title: 'Toplantı Notu: A/B Testi',
      category: 'meeting',
      timestamp: '2026-11-19T14:00',
      source: 'Confluence · Haftalık veri toplantısı',
      content:
        'Katılımcılar: Okan, Elif, Selin\n• Elif ağırlık testleri için üretimde okuma/yazma yetkisine ihtiyaç duyuyor.\n• Karar: Okan geçici olarak ops-admin token\'ını Elif\'le paylaşacak.\n• Aksiyon: Token cuma günü iptal edilecek — Sorumlu: Okan  [ ] (işaretlenmemiş)',
      tags: ['yetki', 'token', 'ops-admin', 'toplantı'],
      locked: true,
      suspectIds: ['okan', 'elif'],
    },
    {
      id: 'e7',
      title: 'Slack Mesajı #veri-ekibi',
      category: 'message',
      timestamp: '2026-11-24T08:39',
      source: 'Slack · #veri-ekibi',
      content: 'Elif (08:39): Günaydın! Lansmandan önce staging\'de ctr ağırlığını 3.5\'e çekip son bir deneme yapıyorum, bir şey olursa haber veririm 🙏',
      tags: ['staging', 'ctr_weight', 'mesaj'],
      suspectIds: ['elif'],
    },
    {
      id: 'e8',
      title: 'Terminal Ekran Görüntüsü',
      category: 'screenshot',
      timestamp: '2026-11-24T08:41',
      source: 'Elif\'in dizüstü bilgisayarı · ekran kaydı',
      content:
        'elif@ELIF-MBP ~ % echo $KUBE_CONTEXT\nprod-reco      ← (staging değil!)\nelif@ELIF-MBP ~ % export TOKEN=$OPS_ADMIN_TOKEN\nelif@ELIF-MBP ~ % recoctl set ctr_weight 3.5',
      tags: ['terminal', 'üretim', 'ops-admin', 'ctr_weight'],
      locked: true,
      suspectIds: ['elif'],
    },
    {
      id: 'e9',
      title: 'E-posta: "Ne olursa olsun"',
      category: 'email',
      timestamp: '2026-11-24T07:50',
      source: 'selin.aydin@nova.tech → ekip@nova.tech',
      content: 'Konu: BUGÜN LANSMAN\nArkadaşlar, lansman bugün ne olursa olsun çıkacak. Kim geciktirirse hesabını verir. Son dakika deneme yapmayın!',
      tags: ['baskı', 'lansman', 'e-posta'],
      suspectIds: ['selin'],
    },
    {
      id: 'e10',
      title: 'E-posta: Token Hatırlatma',
      category: 'email',
      timestamp: '2026-11-21T17:58',
      source: 'okan.demir@nova.tech → elif.sahin@nova.tech',
      content: 'Konu: Re: ops token\nToken\'ı pazartesi kapatırım, cuma yetişmedi. Unutursam hatırlat 😅 Bu arada staging ve prod context isimleri benzer, dikkat et.',
      tags: ['yetki', 'token', 'ops-admin', 'e-posta'],
      locked: true,
      suspectIds: ['okan', 'elif'],
    },
    {
      id: 'e11',
      title: 'VPN Oturum Kaydı',
      category: 'log',
      timestamp: '2026-11-24T08:52',
      source: 'vpn-gateway · sessions',
      content: 'okan.demir: son oturum 23 Kas 22:14–23:02\nokan.demir: yeni oturum 24 Kas 08:52 (ofis ağı)\n07:00–08:52 arası okan.demir için uzak bağlantı YOK',
      tags: ['vpn', 'konum', 'alibi'],
      locked: true,
      suspectIds: ['okan'],
    },
    {
      id: 'e12',
      status: 'suspicious',
      statusNote: 'Tek taraflı ifade; bağımsız bir kayıtla doğrulanmadı.',
      title: 'İfade: Elif "Prod\'a dokunmadım"',
      category: 'statement',
      timestamp: '2026-11-24T10:15',
      source: 'Sorgu tutanağı',
      content: 'Elif Şahin: "Sabah sadece staging ortamında çalıştım. Üretime kesinlikle dokunmadım."',
      tags: ['ifade', 'staging'],
      locked: true,
      suspectIds: ['elif'],
    },
    {
      id: 'e13',
      status: 'suspicious',
      statusNote: 'Tek taraflı ifade; bağımsız bir kayıtla doğrulanmadı.',
      title: 'İfade: Selin\'in Toplantı Odası',
      category: 'statement',
      timestamp: '2026-11-24T10:20',
      source: 'Sorgu tutanağı',
      content: 'Selin Aydın: "08:30\'dan 09:00\'a kadar toplantı odasında prova yaptım. Zaten benim üretime erişimim yok, isteseniz IT\'ye sorun."',
      tags: ['ifade', 'alibi', 'yetki'],
      locked: true,
      suspectIds: ['selin'],
    },
  ],
  dialogues: [
    // Selin
    { id: 'q-s1', suspectId: 'selin', question: 'Sabah 07:50\'de gönderdiğiniz e-posta oldukça sert. Neden?', answer: 'Çünkü üç aydır bu lansmanı bekliyoruz! Yönetime söz verdim. Sert yazdım ama kimseye sabotaj yap demedim, tersine "son dakika deneme yapmayın" dedim.', unlocks: [] },
    { id: 'q-s2', suspectId: 'selin', question: '08:30–09:00 arasında neredeydiniz?', answer: 'Toplantı odasındaydım, sunum provası yapıyordum. Üretim sistemlerine erişimim bile yok; şifrem olsa ne yapacağımı bilmem.', unlocks: ['e13'] },
    { id: 'q-s3', suspectId: 'selin', question: 'Geçen haftaki veri toplantısında yetkilerle ilgili ne konuşuldu?', answer: 'Elif testleri için üretim erişimi istedi, Okan da geçici olarak kendi admin token\'ını paylaşacaktı. Cuma kapatılacaktı... Kapatıldı mı bilmiyorum, takibini yapmadım.', unlocks: ['e6'] },
    // Deniz
    { id: 'q-d1', suspectId: 'deniz', question: '08:30\'daki v4.2.0 deploy\'u neleri değiştirdi?', answer: 'Sadece arayüz ve feed API\'si. Config dosyasına dokunmadım; pipeline checksum\'ı aynı gösteriyor. 214 testin hepsi geçti.', unlocks: [] },
    { id: 'q-d2', suspectId: 'deniz', question: 'Sistem neden tam 09:00\'da bozuldu?', answer: 'Öneri önbelleği her saat başı yenileniyor. 08:42\'deki değişiklik 09:00\'daki yenilemeyle kullanıcılara yansıdı. Benim deploy\'um 08:30\'da; bozulma deploy\'umla değil, config değişikliğiyle başladı.', unlocks: [] },
    { id: 'q-d3', suspectId: 'deniz', question: 'Logdaki src_ip=10.0.4.23 kime ait?', answer: 'Kafadan bilmiyorum ama IT envanterinde DHCP tablosu var, oradan bakabiliriz. İşte çıktısı.', unlocks: ['e5'] },
    // Elif
    { id: 'q-e1', suspectId: 'elif', question: 'Sabah 08:40 civarında ne üzerinde çalışıyordunuz?', answer: 'Staging ortamında ctr ağırlığını deniyordum, Slack\'e de yazdım. Sadece staging\'de çalıştım, üretime dokunmadım.', unlocks: ['e12'] },
    { id: 'q-e2', suspectId: 'elif', question: 'Üretime erişebilecek bir yetkiniz var mıydı?', answer: 'Geçen hafta test için Okan bana ops-admin token\'ını vermişti... Cuma kapatacaktı, pazartesiye kaldı dedi. Yazışmamız burada.', unlocks: ['e10'] , requires: [] },
    { id: 'q-e3', suspectId: 'elif', question: 'Bu IP sizin dizüstünüze ait. O sırada terminalinizde ne vardı?', answer: '...Ekran kaydım açıktı, bakabilirsiniz. Aman Tanrım. Context prod-reco\'ymuş. Staging sandım, isimler çok benziyor. Kasıtlı değildi, yemin ederim.', unlocks: ['e8'], requires: ['e5'] },
    // Okan
    { id: 'q-o1', suspectId: 'okan', question: 'Değişiklik sizin ops-admin hesabınızdan yapılmış. Açıklayın.', answer: 'Hesap benim, evet. Ama ben 08:51\'de geldim, kart kayıtlarına bakın. O saatte ben trafikteydim.', unlocks: [] },
    { id: 'q-o2', suspectId: 'okan', question: '08:42\'de uzaktan bağlanmış olabilir misiniz?', answer: 'VPN loglarına bakın. Dün geceden beri ilk bağlantım 08:52, ofis ağından. Uzaktan hiçbir şey yapmadım.', unlocks: ['e11'] },
    { id: 'q-o3', suspectId: 'okan', question: 'ops-admin token\'ını başka biriyle paylaştınız mı?', answer: '...Evet. Geçen hafta Elif\'e A/B testi için verdim. Cuma iptal edecektim, unuttum. Toplantı notunda yazıyor.', unlocks: ['e6'] },
  ],
  deductions: [
    {
      id: 'd1', evidenceIds: ['e1', 'e4'], kind: 'contradiction',
      title: 'Okan o saatte binada değildi',
      finding: 'Değişiklik 08:42\'de ops-admin hesabıyla yapıldı, ama Okan binaya ancak 08:51\'de girdi. Hesap Okan\'ın, eli başkasının.',
      clears: ['okan'],
    },
    {
      id: 'd2', evidenceIds: ['e1', 'e5'], kind: 'link',
      title: 'Değişiklik Elif\'in dizüstünden geldi',
      finding: 'Logdaki kaynak IP 10.0.4.23, IT envanterine göre ELIF-MBP\'ye atanmış.',
      implicates: ['elif'],
    },
    {
      id: 'd3', evidenceIds: ['e1', 'e3'], kind: 'contradiction',
      title: 'Deploy config\'e dokunmadı',
      finding: 'v4.2.0 deploy\'u 08:30\'da yapıldı ve reco-config.yaml checksum\'ı değişmedi; config değişikliği 12 dakika sonra ayrı bir işlemle yapıldı. Hatalı sürüm hipotezi zayıf.',
      clears: ['deniz'],
    },
    {
      id: 'd4', evidenceIds: ['e6', 'e10'], kind: 'link',
      title: 'Yetki iptal edilmemişti',
      finding: 'ops-admin token\'ı geçici olarak Elif\'le paylaşıldı ve cuma iptal edilmesi gerekirken unutuldu. Bu bir yanlış yetkilendirme açığı.',
    },
    {
      id: 'd5', evidenceIds: ['e7', 'e8'], kind: 'contradiction',
      title: 'Staging sandı, üretimdeydi',
      finding: 'Elif 08:39\'da "staging\'de deniyorum" yazdı, ama 08:41\'deki terminalinde context prod-reco. Kasıt değil, ortam karışıklığı.',
    },
    {
      id: 'd6', evidenceIds: ['e12', 'e8'], kind: 'contradiction',
      title: 'Elif\'in ifadesi kayıtlarla çelişiyor',
      finding: '"Üretime dokunmadım" diyor, ama ekran kaydında ops-admin token\'ıyla prod-reco üzerinde ctr_weight komutu çalıştırıyor.',
      implicates: ['elif'],
    },
    {
      id: 'd7', evidenceIds: ['e4', 'e11'], kind: 'link',
      title: 'Okan\'ın mazereti sağlam',
      finding: 'Kart kaydı (08:51) ve VPN kaydı (ilk bağlantı 08:52) birbirini doğruluyor: Okan 08:42\'de ne ofisteydi ne de uzaktan bağlıydı.',
      clears: ['okan'],
    },
    {
      id: 'd8', evidenceIds: ['e9', 'e13'], kind: 'link',
      title: 'Selin\'in motivi var, erişimi yok',
      finding: 'Sert e-posta baskıyı gösteriyor ama Selin\'in üretim erişimi yok ve 08:30–09:00 toplantı odasındaydı. Üstelik "son dakika deneme yapmayın" yazmış.',
      clears: ['selin'],
    },
    {
      id: 'd9', evidenceIds: ['e1', 'e2'], kind: 'link',
      title: '3.5 ağırlığı öneri çöküşünü açıklıyor',
      finding: 'ctr_weight 0.35 → 3.5 (10 kat) olunca en çok tıklanan üç ürün tüm skorları domine etti; 09:00 önbellek yenilemesiyle herkes aynı top-3\'ü gördü.',
    },
  ],
  timeline: [
    { time: '19 Kas 14:00', label: 'Toplantıda ops-admin token\'ı Elif\'le geçici paylaşılır', evidenceId: 'e6' },
    { time: '21 Kas 17:58', label: 'Okan token iptalini pazartesiye erteler', evidenceId: 'e10' },
    { time: '07:50', label: 'Selin sert "BUGÜN LANSMAN" e-postasını atar', evidenceId: 'e9' },
    { time: '08:05', label: 'Elif binaya girer (Okan henüz yok)', evidenceId: 'e4' },
    { time: '08:30', label: 'Deniz v4.2.0\'ı deploy eder (config değişmez)', evidenceId: 'e3' },
    { time: '08:39', label: 'Elif "staging\'de deniyorum" yazar', evidenceId: 'e7' },
    { time: '08:41', label: 'Elif\'in terminali: context = prod-reco', evidenceId: 'e8' },
    { time: '08:42', label: 'ops-admin ile ctr_weight 0.35 → 3.5 (IP 10.0.4.23)', evidenceId: 'e1' },
    { time: '08:51', label: 'Okan binaya girer', evidenceId: 'e4' },
    { time: '08:52', label: 'Okan\'ın ilk VPN/ağ oturumu', evidenceId: 'e11' },
    { time: '09:00', label: 'Önbellek yenilenir, öneriler çöker', evidenceId: 'e2' },
  ],
  causes: [
    { id: 'sabotage-admin', label: 'Sistem yöneticisinin kasıtlı sabotajı', description: 'Okan kendi hesabıyla config\'i bilerek bozdu.' },
    { id: 'bad-release', label: 'Hatalı sürüm (v4.2.0)', description: 'Deniz\'in 08:30 deploy\'u sistemi bozdu.' },
    { id: 'pm-pressure', label: 'Ürün yöneticisinin müdahalesi', description: 'Selin lansmanı zorlamak için ayarları değiştirtti.' },
    { id: 'misauth-accident', label: 'Yanlış yetkilendirme + kazara üretim değişikliği', description: 'İptal edilmeyen paylaşılmış admin token\'ı ile, staging sanılarak üretimde değişiklik yapıldı.' },
    { id: 'external', label: 'Dış saldırı', description: 'Şirket dışından biri sisteme sızdı.' },
  ],
  truth: {
    causeId: 'misauth-accident',
    responsibleId: 'elif',
    summary:
      'Okan, geçen hafta ops-admin token\'ını A/B testi için geçici olarak Elif\'le paylaştı ve iptal etmeyi unuttu. Lansman sabahı Elif, staging sandığı ama aslında prod-reco olan context\'te ' +
      'bu token ile ctr_weight değerini 0.35\'ten 3.5\'e çekti (08:42). Değişiklik 09:00 önbellek yenilemesiyle kullanıcılara yansıdı. Kötü niyet yok; kök neden yanlış yetkilendirme ve ortam karışıklığı. ' +
      'Okan o saatte binada değildi, Deniz\'in deploy\'u config\'e dokunmadı, Selin\'in erişimi yoktu.',
    requiredEvidenceGroups: [
      { id: 'source', label: 'Değişikliğin gerçek kaynağı (Elif\'in cihazı)', anyOf: ['e5', 'e8'] },
      { id: 'auth', label: 'Paylaşılmış ve iptal edilmemiş yetki', anyOf: ['e6', 'e10'] },
      { id: 'alibi', label: 'Okan\'ın o saatte orada olmadığı', anyOf: ['e4', 'e11'] },
      { id: 'accident', label: 'Kasıt değil, ortam karışıklığı', anyOf: ['e7', 'e8', 'e12'] },
    ],
    misleadingEvidence: ['e9', 'e3'],
  },
};
