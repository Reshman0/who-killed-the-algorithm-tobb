const { chromium } = require('playwright');
(async () => {
  const S = process.argv[2] || '.';
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await pg.goto((process.env.BASE_URL || 'http://localhost:4173') + '/');
  await pg.screenshot({ path: S + '/1case.png', fullPage: true });
  await pg.click('.tabs >> text=Sorgu');
  for (const name of ['Selin', 'Deniz', 'Elif', 'Okan', 'Elif']) {
    await pg.click(`.suspect-tabs >> text=${name}`);
    for (const q of await pg.$$('.question:not([disabled])')) await q.click();
  }
  await pg.screenshot({ path: S + '/2sorgu.png', fullPage: true });
  // Kriz bildirimlerini (Kriz 1 ve Kriz 3) kapat
  for (let i = 0; i < 2; i++) {
    const modal = await pg.waitForSelector('.crisis-modal', { timeout: 4000 }).catch(() => null);
    if (modal) await pg.click('.crisis-modal .row button:nth-child(2)');
  }
  await pg.click('.tabs >> text=Pano');
  const pairs = [['Yapılandırma Değişiklik Logu', 'Kartlı Giriş Kayıtları'], ['Yapılandırma Değişiklik Logu', 'IP / Cihaz Atama Tablosu'], ['Toplantı Notu: A/B Testi', 'E-posta: Token Hatırlatma'], ['Slack Mesajı #veri-ekibi', 'Terminal Ekran Görüntüsü'], ['Kartlı Giriş Kayıtları', 'VPN Oturum Kaydı'], ['Ne olursa olsun', 'Deploy Kaydı v4.2.0']];
  for (const [a, c] of pairs) { await pg.click(`.pin:has-text("${a}")`); await pg.click(`.pin:has-text("${c}")`); await pg.click('text=🔗 Birleştir'); }
  await pg.screenshot({ path: S + '/3pano.png', fullPage: true });
  await pg.click('.tabs >> text=Zaman'); await pg.screenshot({ path: S + '/4zaman.png', fullPage: true });
  await pg.click('.tabs >> text=Rapor');
  await pg.click('text=Yanlış yetkilendirme + kazara'); await pg.click('.chip:has-text("Elif")');
  for (const t of ['IP / Cihaz', 'Toplantı Notu', 'Kartlı Giriş', 'Terminal Ekran']) await pg.click(`.option:has-text("${t}")`);
  await pg.fill('input[type=range]', '85');
  await pg.click('text=Raporu sun'); await pg.screenshot({ path: S + '/5rapor.png', fullPage: true });
  console.log('score', await pg.textContent('.score'));
  const m = await b.newPage({ viewport: { width: 390, height: 844 } }); await m.goto((process.env.BASE_URL || 'http://localhost:4173') + '/');
  await m.screenshot({ path: S + '/6mobile.png' }); await m.click('.bottom-tabs >> text=Pano'); await m.screenshot({ path: S + '/7mobpano.png' });
  console.log('errors', errs); await b.close();
})();
