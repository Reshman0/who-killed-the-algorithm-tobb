# 🕵️ Who Killed the Algorithm?

GDG on Campus TOBB ETÜ · Build with AI: Product & Crisis Hackathon · Senaryo 2

ÖneriX adlı öneri algoritması lansman sabahı 09:00'da çöküyor; 08:42'de üretim yapılandırması değiştirilmiş. Oyuncu dedektif olarak delilleri inceler, dört şüpheliyi sorgular, ilişki panosunda delilleri birleştirip çelişkileri yakalar ve finalde **kanıta dayalı** bir rapor sunar.

- **Canlı demo:** https://who-killed-the-algorithm-tobb.web.app
- **Kaynak:** https://github.com/Reshman0/who-killed-the-algorithm-tobb

## Jüri için hızlı test anahtarları

| Anahtar | Nasıl |
| --- | --- |
| AI kapalı modu | Üst çubuktaki **AI KAPALI/AÇIK** düğmesi veya `?ai=off` |
| Kriz 1'i hemen tetikle | Ayarlar (⚙️) → "Kriz 1'i şimdi tetikle" veya `?crisis1=now` |
| Kriz 1 bayrağını kapat | Ayarlar → Kriz 1 kutusu veya `?noflags=crisis1` |
| İlerlemeyi sıfırla | Ayarlar → "İlerlemeyi sıfırla" |
| Kriz 2 süre (jüri demo) | Ayarlar → "Delil geçerlilik süresi" → 1 dakika, veya `?ttl=1` (hatta `?ttl=0.1` = 6 sn) |
| Kriz 2 kanıt kasası | Arşiv → süreli delilde "🔒 Kasaya al" (en fazla 3) |
| Kriz 3'ü hemen tetikle | Ayarlar → "Kriz 3'ü şimdi tetikle" veya `?crisis3=now` |
| W-K8 JSON güncellemesi | Arşiv → "📥 Yeni vaka verisi (JSON)" → "Örnek güncelleme v2" veya "Hatalı örnek"; dosya seç / yapıştır da olur |
| W-K4 aynı kaynak | Pano'da `Slack Mesajı + İfade: Elif "Prod'a dokunmadım"` birleştir |
| Noir tema aç/kapat | Ayarlar → "Noir dedektif teması" veya `?noflags=noirTheme` |
| Çekim modu (demo videosu) | Klavyede **R** → **Enter**: ilerleme sıfırlanır, 10 sahne Gemini TTS ile önceden üretilmiş noir dedektif sesi (Algenib, `public/voice`) ve altyazıyla ~2,5 dakikada otomatik oynar; ses dosyası yoksa tarayıcı TTS'e düşer. Sesler `scripts/gen-voice.mjs` ile yeniden üretilir (anahtar yalnızca komut satırında, repoya girmez). Boşluk duraklat, → sonraki sahne, Esc çık. `?noflags=directorMode` ile kapanır |
| Küçük kriz bayrakları | Ayarlar veya `?noflags=wk4SameSource,wk8JsonUpdate` |

**Örnek çözüm yolu:** Sorgu → Okan'a 3 soru, Elif'e 3 soru, Deniz'e "10.0.4.23 kime ait?" → Pano'da `Config Logu + Kart Kayıtları`, `Config Logu + IP Tablosu`, `Toplantı Notu + Token E-postası`, `Slack + Terminal` → Rapor'da "Yanlış yetkilendirme + kazara üretim değişikliği", Elif, ilgili deliller.

## Özellikler (kabul kriterleri)

| Gereksinim | Karşılığı |
| --- | --- |
| Vaka ekranı, ≥4 şüpheli | Olay özeti, hedef, 08:42 → 09:00 zaman damgaları, 4 şüpheli kartı (aklandı/şüpheli durumu panodan otomatik) |
| Delil arşivi ≥8, filtre | 15 delil (v2 güncellemesiyle 16) (e-posta, log, toplantı notu, ekran görüntüsü, mesaj, ifade, belge); kategori, etiket, durum ve metin filtresi |
| Sorgu, ≥3 soru/şüpheli, ipucu açma | 12 soru; cevaplar kilitli delilleri açar, bazı sorular önce bir delil bulunmasını ister |
| Pano, ≥3 bağlantı/çelişki + zaman çizelgesi | 14 tanımlı çıkarım (bağlantı/çelişki); tıklayarak veya sürükle-bırak ile birleştirme; ipucu; delil buldukça açılan kronolojik akış |
| Final raporu | Neden, değişikliği yapan kişi, kanıt seçimi, güven düzeyi; 5 kalemli puan ve gerekçeli geri bildirim |
| Kanıtsız tahmin tam puan almaz | Hiç delil seçilmezse puan en fazla 35; puanın %65'i kanıt, çıkarım ve güven kalibrasyonuna bağlı |
| AI yeni kanıt üretmez | Tüm gerçekler `src/data/case001.ts`'te; Gemini yalnızca sabit cevabı üslupla yeniden yazar |
| Mobil uyum | 1000px altında alt sekme çubuğu, tek sütun kartlar |

## Mimari

```
src/
  data/case001.ts       Sabit vaka dosyası (Case, Suspect, Evidence, Dialogue, Deduction, Timeline, Truth)
  engine/types.ts       Veri modeli
  engine/state.ts       İlerleme (yalnızca kimlikler), localStorage kaydı, uzlaştırma, çıkarım arama
  engine/evaluate.ts    Final raporu puanlama ve gerekçeli geri bildirim
  config/flags.ts       Feature flag sistemi (varsayılan < localStorage < URL)
  crisis/crisis1.ts     Kriz 1 katmanı: temel vakanın üstüne uygulanan saf fonksiyon
  crisis/crisis2.ts     Kriz 2: süreli deliller, arşivleme ve kanıt kasası
  crisis/crisis3.ts     Kriz 3: tanık geri çekilme, yeni sorgu dalı ve etkilenen çıkarımlar
  crisis/wk4.ts         W-K4: delil kökeni, bağımsız doğrulama sayısı, aynı kaynak tespiti
  engine/caseUpdate.ts  W-K8: JSON yama/tam vaka doğrulama ve birleştirme (ya hep ya hiç)
public/samples/         W-K8 örnek güncelleme dosyaları (geçerli v2 ve bilerek hatalı)
e2e/                    Playwright uçtan uca senaryoları (tam çözüm, Kriz 1, küçük krizler)
  ai/gemini.ts          Gemini üslup katmanı + gerçek koruması + statik yedek
  components/           Vaka, Arşiv, Sorgu, Pano, Zaman, Rapor, Ayarlar, Kriz bildirimi
```

- **Vite + React + TypeScript**, sunucusuz; **Firebase Hosting** üzerinde yayında.
- Oyun durumu yalnızca kimliklerle saklanır (`unlocked`, `asked`, `deductions`, `report`), böylece vaka verisi değişse de kayıt bozulmaz (`reconcile`).
- **Gemini (opsiyonel):** Ayarlar'a API anahtarı girilip AI açılırsa şüpheli cevapları karakterin üslubuyla yeniden yazılır. Modelin cevabında orijinal cevapta olmayan bir saat, sayı, IP veya delil kimliği geçerse cevap reddedilir ve statik cevap gösterilir. Anahtar yoksa, hata veya 7 sn zaman aşımında da statik cevaba düşülür. Arayüz her cevabın kaynağını ("Vaka dosyası" / "Gemini üslubu · gerçek koruması geçti") gösterir.

## Tasarım: Noir dedektif masası

Arayüz ahşap bir dedektif masası gibi tasarlandı: sararmış dosya kâğıtları ve daktilo yazısı (Special Elite, Courier Prime), "DOSYA No. 001 · GİZLİ" damgalı vaka dosyası, ataşlı şüpheli fotoğrafları, manila dosya sekmeli deliller ve mühür gibi durum damgaları (Doğrulandı, Şüpheli, Geçersiz, Arşivlendi, Geri çekildi) var. Panoda mantar zemin ve raptiyeli notlar bulunuyor. Bulunan her bağlantı ve çelişki kırmızı iple bağlanıyor; geçersiz olanlar kesik gri iple gösteriliyor. Kanıt kasası çelik kasa görünümünde, çözülen vakaya "VAKA KAPANDI" damgası basılıyor. Tema `src/theme-noir.css` içinde ve `noirTheme` bayrağının arkasında; kapatılınca önceki koyu tema aynen geri gelir.

## Kurulum

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # dist/
npx firebase-tools deploy --only hosting --project who-killed-the-algorithm-tobb
```

İsteğe bağlı: `.env.local` içine `VITE_GEMINI_API_KEY=...` (ya da uygulamada Ayarlar → Gemini).

## Kriz Çözümü

### Kriz 1 (W-B1) — Sahte Delil / Yanlış Zaman Damgası

**İstenen:** Delillere "doğrulandı / şüpheli / geçersiz" durumu, geçersiz delile dayanan bağlantılara uyarı, oyuncunun final tahminini güncelleyebilmesi; geçersiz delil doğru kanıt sayılmaz ve sonuç ekranında gerekçeli kriz açıklaması bulunur.

**Çözüm:**

1. **Veri modeli:** `Evidence`'a `status: 'verified' | 'suspicious' | 'invalid'` ve `statusNote` eklendi. Varsayılan `verified`; tek taraflı ifadeler (e12, e13) `suspicious`.
2. **Kriz katmanı (`src/crisis/crisis1.ts`):** Vakaya en ikna edici suçlayıcı delil eklenir: *CAM-03 kamera kaydı*, Okan'ı 08:40'ta sunucu odasında gösterir ve "Okan değişiklik anında sunucu odasındaydı" çıkarımını (d10) mümkün kılar. Kriz anında IT raporu (e15) gelir: DVR saati elektrik kesintisinden sonra **+1 gün** sapmıştır, görüntü 23 Kasım'a aittir. Kamera delili `invalid` olur. `applyCrisis1(base, revealed)` saf bir fonksiyondur; temel vaka dosyası hiç değişmez.
3. **Tetikleme:** Kriz oyunun ortasında otomatik gelir (kamera bağlantısı kurulunca, 5 sorgudan sonra ya da rapor sunulunca). Demo için Ayarlar'dan veya `?crisis1=now` ile anında tetiklenir. Tam ekran "SON DAKİKA" bildirimi neyin değiştiğini ve oyuncuyu nasıl etkilediğini listeler; üstte kalıcı kriz şeridi kalır.
4. **Arayüzde gösterim:** Arşivde durum rozeti, durum filtresi, gerekçe satırı ve geçersiz içerik üstü çizili. Panoda geçersiz kart kırmızı ve çizili; ona dayanan çıkarımlar "✖ Geçersiz delile dayanıyor", şüpheli delile dayananlar "? Doğrulanmamış delil içeriyor" etiketi alır. Zaman çizelgesinde olay üstü çizili ve sebebiyle gösterilir. Şüpheli kartları geçersiz çıkarımla suçlanmaz.
5. **Puanlama:** Geçersiz delil hiçbir kanıt grubunu karşılamaz ve her biri −5 puandır. Geçersiz çıkarımlar pano puanına sayılmaz. Rapor formunda geçersiz delil seçilirse uyarı çıkar.
6. **Tahmin güncelleme:** Rapor her zaman "Raporu düzenle" ile güncellenebilir; önceki rapor puanıyla `reportHistory`'de saklanır. Sonuç ekranındaki **"Kriz Açıklaması"** kartı geçersiz delili ve nedenini, raporun ona dayanıp dayanmadığını, etkilenen çıkarımları, sabotaj tezinin neden çöktüğünü ve önceki/yeni rapor karşılaştırmasını gerekçeli olarak gösterir.
7. **Geriye dönük tutarlılık:** Kriz bayrağı kapatıldığında oyun temel vakaya döner. Kayıtlı ilerleme kimlik tabanlı olduğu için bozulmaz. Kriz öncesi sunulmuş raporlar silinmez; kriz sonrası yeniden değerlendirilir ve oyuncuya güncelleme önerilir.

### Kriz 2 — Delil Geçerlilik Süresi ve Kanıt Kasası

**İstenen:** Bazı dijital deliller belirli süre sonra geçerliliğini yitirir; oyuncu sınırlı sayıda delili kanıt kasasına alır. Süresi dolanlar silinmez, "arşivlendi / geçersiz" olur; vaka her durumda çözülebilir kalır. Süre jüri testi için 1–2 dakikaya ayarlanabilir olmalı.

**Çözüm:**

1. **Süreli deliller (`src/crisis/crisis2.ts`):** Saklama süresi olan dijital kayıtlar seçildi: Slack mesajı, Elif'in ekran kaydı, bastion SSH logu (v2), izleme alarmı ve VPN logu. Her birinin temel sürenin 1–2 katı bir ömrü var, böylece farklı anlarda dolarlar. Sayaç delil oyuncu için erişilebilir olduğu anda başlar ve ilerlemeyle birlikte kaydedilir; sayfa yenilense de doğru işlemeye devam eder.
2. **Arşivlendi durumu:** Süresi dolan delil silinmez; `archived` durumuna geçer, arşivde "📦 Süresi doldu" rozeti, gerekçe satırı ve üstü çizili içerikle görünür. "Arşivlendi" durum filtresiyle listelenebilir. Bildirim de çıkar. Kriz 1'deki geçersiz delil gibi kanıt değeri taşımaz: ona dayanan pano çıkarımları uyarı alır, raporda seçilirse kanıt sayılmaz.
3. **Kanıt kasası:** Arşivdeki her süreli delilde canlı geri sayım (son 30 saniyede kırmızı yanıp söner) ve "🔒 Kasaya al" düğmesi var. Kasa 3 yuvalı; arşivin üstündeki panelde görünür. Kasadaki delil süresiz geçerli kalır. Kasadan çıkarılırsa sayacı kaldığı yerden devam eder.
4. **Ayarlanabilir süre:** Ayarlar → "Delil geçerlilik süresi" (1, 2, 5, 10, 20 dakika; varsayılan 10) ya da URL'de `?ttl=1`. Kesirli değer de kabul edilir (`?ttl=0.1` = 6 sn).
5. **Her durumda çözülebilirlik:** Doğru çözümün dört kanıt grubunun her birinde süresiz en az bir delil var (IP tablosu, toplantı notu, kart kaydı, Elif'in ifadesi). Uçtan uca test, süreli deliller dolduktan sonra yalnızca süresiz delillerle vakanın çözüldüğünü doğruluyor.
6. **Sonuç ekranı:** "Kriz 2 · Delil Geçerlilik Süresi" kartı kasada korunan delilleri, arşivlenenleri, raporun arşivlenmiş delile dayanıp dayanmadığını ve vakanın neden hâlâ çözülebilir olduğunu gerekçeli olarak açıklar.
7. **Geriye dönük tutarlılık:** `crisis2` bayrağı kapatılınca tüm deliller eski durumuna döner; kasa ve sayaç kayıtları ilerlemede durur ama etkisizdir. Kriz 1 geçersizliği her zaman önceliklidir.

### Kriz 3 — Tanık Geri Çekilme

**İstenen:** Soruşturmanın ortasında bir şüpheli önceki ifadesini geri çeker ve yeni bir beyanda bulunur. Şüpheli için yeni bir diyalog dalı açılmalı; eski ifadeye dayanarak kurulan çıkarımlar ve bağlantılar otomatik olarak "etkilenmiş / şüpheli" uyarısı almalı.

**Çözüm:**

1. **Kriz katmanı (`src/crisis/crisis3.ts`):** Selin Aydın "08:30–09:00 toplantı odasındaydım" ifadesini (e13) geri çeker. Yeni beyanı: 08:38'de Elif'in masasına gidip "testi hemen bitir" diye baskı yaptı, 08:45'te provaya döndü. `applyCrisis3(base, revealed)` saf fonksiyondur. Olayın gerçeği değişmez: Selin baskı yaptı ama değişikliği yapmadı.
2. **Yeni durum `retracted` (Geri çekildi):** Eski ifade silinmez; arşivde "↩ Geri çekildi" rozeti ve gerekçesiyle görünür. Eski sorgu cevabı sorgu odasında üstü çizili ve "Bu ifade sonradan GERİ ÇEKİLDİ" notuyla kalır. Şüpheli kartında "İfadesini değiştirdi" etiketi ve güncellenmiş beyan görünür.
3. **Otomatik uyarı:** Eski ifadeye dayanan her çıkarım (ör. "Selin'in cihazı ağda bile yok", "Selin'in motivi var, erişimi yok") panoda anında "⚠️ Geri çekilen ifadeye dayanıyor: etkilendi, şüpheli" etiketi alır. Bu çıkarımlar artık kimseyi aklamaz (Selin "Belirsiz"e döner) ve pano puanına sayılmaz. Bildirim penceresi etkilenen çıkarımları adıyla listeler, üstte kalıcı şerit kalır.
4. **Yeni sorgu dalı:** Selin'in sekmesinde "YENİ DAL" rozeti ve mor renkli 3 yeni soru açılır. İlk soru yeni ifadeyi (e17) açar, diğer ikisi ona bağlıdır. Yeni ifadeyle üç yeni çıkarım kurulabilir: baskı ile acele deneme (e17 + Slack), Selin'in kendi "deneme yapmayın" kuralıyla çelişki (e17 + e-posta) ve "baskı yaptı ama değişikliği yapmadı" (e17 + IP tablosu, Selin'i bağımsız kayıtla yeniden aklar).
5. **Tetikleme:** Oyunun ortasında otomatik gelir (eski ifadeye dayanan bir çıkarım kurulunca ya da 8 soru sorulunca). Demo için Ayarlar'dan veya `?crisis3=now` ile anında tetiklenir.
6. **Sonuç ekranı:** "Kriz 3 · Tanık Geri Çekilme" kartı geri çekilen ifadeyi, puana katılmayan çıkarımları, yeni dalda kaç soru sorulduğunu, raporun eski ifadeye dayanıp dayanmadığını ve Selin'in rolünün doğru belirlenip belirlenmediğini açıklar.
7. **Geriye dönük tutarlılık:** `crisis3` bayrağı kapatılınca ifade, sorular ve çıkarımlar eski hâline döner. Kriz 1 ve Kriz 2 ile birlikte çalışır; beş uçtan uca senaryo (tam çözüm, Kriz 1, Kriz 2, Kriz 3, küçük krizler) hatasız geçer.

### Küçük Kriz W-K4 — Aynı kaynaktan iki delil (Orta, +4)

- Her delile `origin` (onu üreten asıl kişi ya da sistem) eklendi; etiketleri vaka dosyasındaki `origins` sözlüğünde. Arşivde her delilin "Köken" satırı görünür.
- Bir çıkarımın **bağımsız doğrulama sayısı** = içerdiği delillerin farklı köken sayısı. Panoda her çıkarımın altında "🔍 Bağımsız doğrulama: N kaynak (…)" yazar.
- İki delil aynı kökenden geliyorsa "⚠️ Aynı kaynak" uyarısı gösterilir. Örnek tuzak: Elif'in Slack mesajı ile sorgu ifadesi birbirini doğruluyor gibi görünür ama ikisi de Elif'in kendi beyanıdır. Bu tür çıkarımlar şüpheliyi aklamaz ya da suçlamaz ve pano puanına sayılmaz.
- Tanımlı bir çıkarımı olmayan iki aynı kökenli delil birleştirilince de "birbirini bağımsız doğrulamaz" geri bildirimi verilir.
- Final raporunda seçilen delillerin kaç bağımsız kaynaktan geldiği hem formda hem de gerekçeli geri bildirimde gösterilir; aynı kökenli gruplar ayrıca listelenir.
- Bayrak: `wk4SameSource`. Kapalıyken köken bilgisi ve tuzak çıkarım gizlenir, oyun eski davranışına döner.

### Küçük Kriz W-K8 — Oyun ortasında veri güncellemesi (Zor, +7)

- Arşiv'deki **"📥 Yeni vaka verisi (JSON)"** (veya Ayarlar) penceresinden dosya seçilerek, yapıştırılarak ya da hazır örnekle güncel vaka verisi yüklenir. Oyuncu soruşturmanın ortasındayken yapılabilir; sayfa yenilenmez.
- İki biçim desteklenir: **yama** (`schema: "wkta-case-update/1"`, `upsert` ve `remove`) ya da **tam vaka** nesnesi (pencereden "Mevcut vakayı JSON indir" ile şablonu alınabilir). Yama formatı:

```json
{
  "schema": "wkta-case-update/1",
  "caseId": "case-001",
  "version": 2,
  "notes": "Ne değişti",
  "upsert": {
    "evidence": [{ "id": "e16", "title": "…", "category": "log", "timestamp": "2026-11-24T08:41", "content": "…", "tags": [], "origin": "bastion" }],
    "dialogues": [{ "id": "q-o4", "suspectId": "okan", "question": "…", "answer": "…", "requires": ["e16"] }],
    "deductions": [{ "id": "d16", "evidenceIds": ["e16", "e8"], "kind": "link", "title": "…", "finding": "…" }],
    "timeline": [{ "time": "08:41", "label": "…", "evidenceId": "e16" }],
    "suspects": [], "origins": { "bastion": "…" }, "truthEvidence": { "source": ["e16"] }
  },
  "remove": { "evidence": [], "dialogues": [], "deductions": [] }
}
```

- **Ya hep ya hiç doğrulama:** vaka kimliği, sürümün artması, zorunlu alanlar, kategori ve zaman damgası biçimi, tekrarlanan kimlikler, tüm çapraz referanslar (soru → şüpheli/delil, çıkarım → delil, zaman çizelgesi → delil, doğru çözüm → delil) kontrol edilir; doğru çözüm için gereken delillerin silinmesi engellenir. Tek bir hata varsa hiçbir şey uygulanmaz ve hatalar listelenir ("Hatalı örnek" bunu gösterir).
- **İlerleme korunur:** kayıt yalnızca kimliklerden oluştuğu için açılan deliller, sorulan sorular, bulunan çıkarımlar ve final raporu aynen kalır. Kaldırılan öğelere ait kimlikler `reconcile` ile ayıklanır ve kaç kaydın ayıklandığı söylenir. Pencere ne eklendiğini, güncellendiğini ve korunduğunu özetler; başlıkta sürüm rozeti (v2) görünür.
- Güncel vaka tarayıcıda saklanır, sayfa yenilense de oyun güncel veriyle kaldığı yerden sürer. "Orijinal vakaya dön" ile v1'e dönülebilir.
- Kriz katmanları (Kriz 1, W-K4) güncellenmiş temel vakanın üstüne yeniden uygulanır; birbirlerini bozmazlar.
- Bayrak: `wk8JsonUpdate`.

## Risk Yönetimi

- **Feature flag'ler (`src/config/flags.ts`):** Her kriz kendi bayrağının arkasında. Bayrak kapalıyken kriz kodu çalışmaz ve temel vaka aynen oynanır. Bayraklar Ayarlar'dan veya URL'den (`?flags=`, `?noflags=`, `?ai=`) açılıp kapatılabildiği için canlı ortamda bir kriz sorun çıkarırsa yeniden deploy etmeden kapatılabilir.
- **Katmanlı veri:** Kriz değişiklikleri temel vaka dosyasını değiştirmez; `applyCrisisN(base, …)` saf fonksiyonlarıyla üst katman olarak uygulanır. Ana akış tek bir değişmeyen kaynağa dayanır.
- **Kimlik tabanlı kayıt + `reconcile`:** Vaka verisi değişince kayıtta artık var olmayan kimlikler ayıklanır, gerisi korunur. Veri kaybı olmaz.
- **AI yedeği:** Gemini her durumda opsiyoneldir. Anahtar yokluğu, ağ hatası, zaman aşımı veya gerçek korumasının reddi statik cevaba düşer. "AI kapalı" düğmesi her zaman görünür.
- **Doğrulanmış veri girişi (W-K8):** Dışarıdan gelen vaka verisi tam doğrulamadan geçmeden oyuna girmez; hatalı veri canlı oyunu bozamaz.
- **Tema değişikliği de bayrakta:** Son saatlerde yapılan görsel yenileme ayrı bir `theme-noir` dalında geliştirildi, tüm uçtan uca senaryolar geçtikten sonra `main`'e alındı. `noirTheme` bayrağıyla tek tıkla eski temaya dönülebilir.
- **Git akışı:** `main` her zaman deploy edilebilir durumda tutulur. Her kriz için ayrı commit/branch açılır; build ve uçtan uca Playwright senaryosu (tam çözüm + kriz akışı + bayrak kapalı akış) geçtikten sonra `main`'e alınıp deploy edilir. Sorun olursa Firebase Hosting'de önceki sürüme tek tıkla dönülebilir.
