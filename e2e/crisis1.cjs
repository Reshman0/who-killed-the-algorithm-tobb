const { chromium } = require('playwright');
(async () => {
  const S = process.argv[2] || '.';
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await pg.goto((process.env.BASE_URL || 'http://localhost:4173') + '/');
  // 1) Kriz öncesi: kamera + config bağlantısı, Okan'ı suçlayan rapor
  await pg.click('.tabs >> text=Pano');
  await pg.click('.pin:has-text("Kamera Kaydı")'); await pg.click('.pin:has-text("Yapılandırma Değişiklik")'); await pg.click('text=🔗 Birleştir');
  await pg.screenshot({ path: S + '/c1-before.png' });
  await pg.waitForSelector('.crisis-modal', { timeout: 5000 });
  await pg.screenshot({ path: S + '/c2-modal.png' });
  await pg.click('.crisis-modal >> text=Panoda etkileri gör');
  await pg.screenshot({ path: S + '/c3-board.png', fullPage: true });
  // Rapor: önce kötü (kamera ile sabotaj)
  await pg.click('.tabs >> text=Rapor');
  await pg.click('text=Sistem yöneticisinin kasıtlı sabotajı'); await pg.click('.chip:has-text("Okan")');
  await pg.click('.option:has-text("Kamera Kaydı")'); await pg.click('.option:has-text("Yapılandırma Değişiklik")');
  await pg.fill('input[type=range]', '90');
  await pg.screenshot({ path: S + '/c4-reportform.png', fullPage: true });
  await pg.click('text=Raporu sun');
  console.log('bad score', await pg.textContent('.score'));
  await pg.screenshot({ path: S + '/c5-badresult.png', fullPage: true });
  // Güncelle
  await pg.click('text=Raporu düzenle');
  await pg.click('text=Yanlış yetkilendirme + kazara'); await pg.click('.chip:has-text("Elif")');
  await pg.click('.option:has-text("Kamera Kaydı")');
  await pg.click('.option:has-text("Kartlı Giriş")'); await pg.click('.option:has-text("Slack")'); await pg.click('.option:has-text("IT Raporu")');
  await pg.fill('input[type=range]', '60');
  await pg.click('text=Raporu sun');
  console.log('updated score', await pg.textContent('.score'));
  await pg.screenshot({ path: S + '/c6-updated.png', fullPage: true });
  await pg.click('.tabs >> text=Zaman'); await pg.screenshot({ path: S + '/c7-timeline.png', fullPage: true });
  await pg.click('.tabs >> text=Arşiv'); await pg.click('.chip:has-text("Geçersiz")'); await pg.click('.ev-head'); await pg.screenshot({ path: S + '/c8-archive.png', fullPage: true });
  // Bayrak kapalı: temel vaka
  const p2 = await b.newPage(); await p2.goto((process.env.BASE_URL || 'http://localhost:4173') + '/?noflags=crisis1'); await p2.click('.tabs >> text=Arşiv');
  console.log('flag off evidence count', await p2.textContent('.section-head .muted'));
  console.log('errors', errs); await b.close();
})();
