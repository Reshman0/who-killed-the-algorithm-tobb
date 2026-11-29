// Kriz 2: delil geçerlilik süresi + kanıt kasası (?ttl=0.1 → temel süre 6 sn)
const { chromium } = require('playwright');
(async () => {
  const S = process.argv[2] || '.';
  const BASE = (process.env.BASE_URL || 'http://localhost:4173') + '/';
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await pg.goto(BASE + '?ttl=0.1&noflags=crisis1');
  await pg.click('.tabs >> text=Arşiv');
  await pg.click('.evidence:has-text("Slack") >> text=🔒 Kasaya al');
  console.log('vault:', (await pg.textContent('.vault h3')).trim());
  await pg.click('.tabs >> text=Pano');
  await pg.click('.pin:has-text("Yapılandırma")'); await pg.click('.pin:has-text("İzleme Alarmı")'); await pg.click('text=🔗 Birleştir');
  await pg.waitForTimeout(13500);
  console.log('board warn:', await pg.isVisible('.findings li.invalid'));
  await pg.screenshot({ path: S + '/x1-board.png', fullPage: true });
  await pg.click('.tabs >> text=Arşiv');
  await pg.click('.chip:has-text("Arşivlendi")');
  console.log('archived list:', (await pg.$$eval('.evidence .ev-title strong', n => n.map(x => x.textContent))).join(', '));
  await pg.click('.chip:has-text("Tümü") >> nth=1');
  console.log('slack status:', await pg.textContent('.evidence:has-text("Slack") .ev-badges'), '|', await pg.textContent('.evidence:has-text("Slack") .ev-expiry'));
  await pg.screenshot({ path: S + '/x2-archive.png', fullPage: true });
  // Çözüm yalnızca süresiz delillerle mümkün mü?
  await pg.click('.tabs >> text=Sorgu');
  await pg.click('.suspect-tabs >> text=Okan'); await pg.click('.question >> nth=2');
  await pg.click('.suspect-tabs >> text=Deniz'); await pg.click('.question >> nth=2');
  await pg.click('.suspect-tabs >> text=Elif'); await pg.click('.question >> nth=0');
  await pg.click('.tabs >> text=Rapor');
  await pg.click('text=Yanlış yetkilendirme + kazara'); await pg.click('.chip:has-text("Elif")');
  for (const t of ['IP / Cihaz', 'Toplantı Notu', 'Kartlı Giriş', 'Prod\'a dokunmadım', 'İzleme Alarmı']) await pg.click(`.option:has-text("${t}")`);
  await pg.fill('input[type=range]', '75');
  await pg.click('text=Raporu sun');
  console.log('score:', await pg.textContent('.score'), '| solved:', await pg.isVisible('.verdict.solved'));
  await pg.screenshot({ path: S + '/x3-report.png', fullPage: true });
  console.log('errors', errs); await b.close();
})();
