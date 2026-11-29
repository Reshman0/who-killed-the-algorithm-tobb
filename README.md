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

**Örnek çözüm yolu:** Sorgu → Okan'a 3 soru, Elif'e 3 soru, Deniz'e "10.0.4.23 kime ait?" → Pano'da `Config Logu + Kart Kayıtları`, `Config Logu + IP Tablosu`, `Toplantı Notu + Token E-postası`, `Slack + Terminal` → Rapor'da "Yanlış yetkilendirme + kazara üretim değişikliği", Elif, ilgili deliller.

## Özellikler (kabul kriterleri)

| Gereksinim | Karşılığı |
| --- | --- |
| Vaka ekranı, ≥4 şüpheli | Olay özeti, hedef, 08:42 → 09:00 zaman damgaları, 4 şüpheli kartı (aklandı/şüpheli durumu panodan otomatik) |
| Delil arşivi ≥8, filtre | 15 delil (e-posta, log, toplantı notu, ekran görüntüsü, mesaj, ifade, belge); kategori, etiket, durum ve metin filtresi |
| Sorgu, ≥3 soru/şüpheli, ipucu açma | 12 soru; cevaplar kilitli delilleri açar, bazı sorular önce bir delil bulunmasını ister |
| Pano, ≥3 bağlantı/çelişki + zaman çizelgesi | 12 tanımlı çıkarım (bağlantı/çelişki); tıklayarak veya sürükle-bırak ile birleştirme; ipucu; delil buldukça açılan kronolojik akış |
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
  ai/gemini.ts          Gemini üslup katmanı + gerçek koruması + statik yedek
  components/           Vaka, Arşiv, Sorgu, Pano, Zaman, Rapor, Ayarlar, Kriz bildirimi
```

- **Vite + React + TypeScript**, sunucusuz; **Firebase Hosting** üzerinde yayında.
- Oyun durumu yalnızca kimliklerle saklanır (`unlocked`, `asked`, `deductions`, `report`), böylece vaka verisi değişse de kayıt bozulmaz (`reconcile`).
- **Gemini (opsiyonel):** Ayarlar'a API anahtarı girilip AI açılırsa şüpheli cevapları karakterin üslubuyla yeniden yazılır. Modelin cevabında orijinal cevapta olmayan bir saat, sayı, IP veya delil kimliği geçerse cevap reddedilir ve statik cevap gösterilir. Anahtar yoksa, hata veya 7 sn zaman aşımında da statik cevaba düşülür. Arayüz her cevabın kaynağını ("Vaka dosyası" / "Gemini üslubu · gerçek koruması geçti") gösterir.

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

## Risk Yönetimi

- **Feature flag'ler (`src/config/flags.ts`):** Her kriz kendi bayrağının arkasında. Bayrak kapalıyken kriz kodu çalışmaz ve temel vaka aynen oynanır. Bayraklar Ayarlar'dan veya URL'den (`?flags=`, `?noflags=`, `?ai=`) açılıp kapatılabildiği için canlı ortamda bir kriz sorun çıkarırsa yeniden deploy etmeden kapatılabilir.
- **Katmanlı veri:** Kriz değişiklikleri temel vaka dosyasını değiştirmez; `applyCrisisN(base, …)` saf fonksiyonlarıyla üst katman olarak uygulanır. Ana akış tek bir değişmeyen kaynağa dayanır.
- **Kimlik tabanlı kayıt + `reconcile`:** Vaka verisi değişince kayıtta artık var olmayan kimlikler ayıklanır, gerisi korunur. Veri kaybı olmaz.
- **AI yedeği:** Gemini her durumda opsiyoneldir. Anahtar yokluğu, ağ hatası, zaman aşımı veya gerçek korumasının reddi statik cevaba düşer. "AI kapalı" düğmesi her zaman görünür.
- **Git akışı:** `main` her zaman deploy edilebilir durumda tutulur. Her kriz için ayrı commit/branch açılır; build ve uçtan uca Playwright senaryosu (tam çözüm + kriz akışı + bayrak kapalı akış) geçtikten sonra `main`'e alınıp deploy edilir. Sorun olursa Firebase Hosting'de önceki sürüme tek tıkla dönülebilir.
