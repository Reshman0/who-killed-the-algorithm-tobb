// W-K4 (aynı kaynak) ve W-K8 (oyun ortasında JSON güncelleme) uçtan uca senaryosu
const { chromium } = require('playwright');
(async () => {
  const S = process.argv[2] || '.';
  const BASE = (process.env.BASE_URL || 'http://localhost:4173') + '/';
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await pg.goto(BASE + '?noflags=crisis1');
  // Sorgu: Elif'in ilk sorusu (ifade e12 açılır), Deniz IP sorusu (e5), Elif terminal (e8)
  await pg.click('.tabs >> text=Sorgu');
  await pg.click('.suspect-tabs >> text=Elif'); await pg.click('.question >> nth=0');
  await pg.click('.suspect-tabs >> text=Deniz'); await pg.click('.question >> nth=2');
  await pg.click('.suspect-tabs >> text=Elif'); await pg.click('.question >> nth=2');
  // W-K4: tuzak çıkarım (Slack + Elif ifadesi)
  await pg.click('.tabs >> text=Pano');
  await pg.click('.pin:has-text("Slack")'); await pg.click('.pin:has-text("Prod\'a dokunmadım")'); await pg.click('text=🔗 Birleştir');
  console.log('WK4 trap:', (await pg.textContent('.combine .indep')).trim().slice(0, 90));
  await pg.click('.pin:has-text("Slack")'); await pg.click('.pin:has-text("Terminal")'); await pg.click('text=🔗 Birleştir');
  console.log('WK4 indep:', (await pg.textContent('.combine .indep')).trim());
  await pg.screenshot({ path: S + '/k1-wk4.png', fullPage: true });
  const before = await pg.textContent('.pill');
  // W-K8: geçerli güncelleme
  await pg.click('.tabs >> text=Arşiv'); await pg.click('text=📥 Yeni vaka verisi (JSON)');
  await pg.click('text=Örnek güncelleme v2 (geçerli)');
  await pg.waitForSelector('.result.link');
  console.log('WK8 ok:', (await pg.textContent('.result.link')).replace(/\s+/g, ' ').slice(0, 300));
  await pg.screenshot({ path: S + '/k2-wk8.png' });
  // Hatalı güncelleme
  await pg.click('text=Hatalı örnek (reddedilmeli)');
  await pg.waitForSelector('.result.contra');
  console.log('WK8 bad:', (await pg.textContent('.result.contra')).replace(/\s+/g, ' ').slice(0, 300));
  await pg.screenshot({ path: S + '/k3-wk8bad.png' });
  await pg.click('.modal .icon-btn');
  console.log('progress before/after:', before, '→', await pg.textContent('.pill'), '| subtitle:', await pg.textContent('.brand small'));
  // Yeni soru ve yeni çıkarım
  await pg.click('.tabs >> text=Sorgu'); await pg.click('.suspect-tabs >> text=Okan');
  console.log('new question present:', await pg.isVisible('.question:has-text("Bastion")'));
  await pg.click('.tabs >> text=Pano');
  await pg.click('.pin:has-text("Bastion")'); await pg.click('.pin:has-text("Terminal")'); await pg.click('text=🔗 Birleştir');
  console.log('new deduction:', (await pg.textContent('.combine .result')).replace(/\s+/g, ' ').slice(0, 120));
  // Sayfa yenilenince güncelleme ve ilerleme kalıcı
  await pg.reload();
  console.log('after reload:', await pg.textContent('.pill'), '|', await pg.textContent('.brand small'));
  await pg.click('.tabs >> text=Zaman'); await pg.screenshot({ path: S + '/k4-timeline.png', fullPage: true });
  console.log('errors', errs); await b.close();
})();
