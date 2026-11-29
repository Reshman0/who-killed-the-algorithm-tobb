import type { GameApi } from '../App';

// Çekim modu sahneleri: her sahne seslendirme metni + gerçek arayüzde tıklamalar.
// Tıklamalar gerçek DOM düğmelerine yapılır; kullanıcı ne görüyorsa video da onu gösterir.

export interface Ctx {
  api: () => GameApi;
  wait: (ms: number) => Promise<void>;
  gate: () => Promise<void>;
  skipped: () => boolean;
}
export interface Scene { title: string; narration: string; run: (c: Ctx) => Promise<void>; hold?: number }

const STEP = 650;

function find(selector: string, text?: string): HTMLElement | null {
  const all = Array.from(document.querySelectorAll<HTMLElement>(selector));
  return (text ? all.find((el) => el.textContent?.includes(text)) : all[0]) ?? null;
}

async function waitFor(c: Ctx, selector: string, text?: string, timeout = 4000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const el = find(selector, text);
    if (el) return el;
    await c.wait(100);
  }
  return null;
}

async function focus(c: Ctx, el: HTMLElement, ms = 500) {
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  el.classList.add('director-focus');
  await c.wait(ms);
  el.classList.remove('director-focus');
}

async function click(c: Ctx, selector: string, text?: string, pause = STEP) {
  if (c.skipped()) return;
  await c.gate();
  const el = await waitFor(c, selector, text);
  if (!el) { console.warn('[çekim] bulunamadı:', selector, text); return; }
  await focus(c, el, 420);
  el.click();
  await c.wait(pause);
}

async function show(c: Ctx, selector: string, text?: string, ms = 1200) {
  if (c.skipped()) return;
  const el = await waitFor(c, selector, text, 2500);
  if (el) await focus(c, el, ms);
}

// bir kartın içindeki düğmeye tıkla (ör. "Terminal" kartındaki "Kasaya al")
async function clickIn(c: Ctx, card: string, cardText: string, button: string, pause = STEP) {
  if (c.skipped()) return;
  await c.gate();
  const box = await waitFor(c, card, cardText);
  const el = box && Array.from(box.querySelectorAll<HTMLElement>('button')).find((b) => b.textContent?.includes(button));
  if (!el) { console.warn('[çekim] bulunamadı:', card, cardText, button); return; }
  await focus(c, el, 420);
  el.click();
  await c.wait(pause);
}

const tab = (c: Ctx, label: string) => click(c, '.tabs button, .bottom-tabs button', label, 500);

async function combine(c: Ctx, a: string, b: string) {
  await click(c, '.pin', a, 350);
  await click(c, '.pin', b, 350);
  await click(c, '.combine button.primary', 'Birleştir', 1300);
}

async function ask(c: Ctx, suspect: string, question: string) {
  await click(c, '.suspect-tabs button', suspect, 400);
  await click(c, '.question', question, 1100);
}

async function settings(c: Ctx, button: string) {
  await click(c, 'button[aria-label="Ayarlar"]', undefined, 500);
  await click(c, '.modal button', button, 900);
}

function setRange(el: HTMLInputElement, v: number) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(el, String(v));
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

export const SCENES: Scene[] = [
  {
    title: '1 · Vaka',
    narration: 'Lansman sabahı, saat dokuzda öneri algoritması çöktü. Yapılandırma dosyası sekiz kırk ikide değiştirilmiş ve ofiste dört şüpheli var. Görevimiz: delilleri ilişkilendirmek, çelişkiyi yakalamak ve kanıtla çözmek.',
    run: async (c) => {
      await tab(c, 'Vaka');
      await show(c, '.hero-times', undefined, 2500);
      await show(c, '.suspects', undefined, 3500);
      await show(c, '.goal', undefined, 2000);
    },
  },
  {
    title: '2 · Delil Arşivi ve Kanıt Kasası',
    narration: 'Kriz iki gereği bazı dijital deliller süre dolunca geçerliliğini yitiriyor; Slack mesajını hemen kanıt kasasına alıyoruz. Delil arşivinde e-postalar, sistem logları, toplantı notları ve ekran görüntüleri var; kategoriye ve etikete göre filtreleniyor.',
    run: async (c) => {
      await tab(c, 'Arşiv');
      await clickIn(c, '.evidence', 'Slack Mesajı', 'Kasaya al', 900);
      await click(c, '.filters .chip', 'Sistem logu');
      await click(c, '.filters .chip.tag', '#ops-admin');
      await click(c, '.filters .chip.tag.active', undefined, 300);
      await click(c, '.filters .chip', 'Tümü');
      await click(c, '.ev-head', 'Yapılandırma Değişiklik', 1500);
      scrollTop();
      await show(c, '.vault', undefined, 1500);
    },
  },
  {
    title: '3 · Sorgu Odası',
    narration: 'Sorgu odasında şüphelilere hazır sorular soruyoruz ve cevaplar kilitli delilleri açıyor. Yapay zekâ kapalıyken tüm cevaplar sabit vaka dosyasından gelir; Gemini açıkken yalnızca üslup ekler, yeni kanıt üretemez.',
    run: async (c) => {
      await tab(c, 'Sorgu');
      await ask(c, 'Deniz', 'kime ait');
      await ask(c, 'Elif', '08:40');
      await ask(c, 'Elif', 'yetkiniz');
      await ask(c, 'Elif', 'Bu IP');
      scrollTop();
      await show(c, '.ai-switch', undefined, 1500);
      await tab(c, 'Arşiv');
      await clickIn(c, '.evidence', 'Terminal Ekran', 'Kasaya al', 800);
    },
  },
  {
    title: '4 · İlişki Panosu · W-K4',
    narration: 'Panoda iki delili birleştiriyoruz. Değişiklik Okan\'ın hesabıyla yapılmış ama Okan binaya sekiz elli birde girmiş: çelişki. Kaynak IP ise Elif\'in dizüstü. Bonus görev W-K4: Slack mesajı ile Elif\'in ifadesi aynı kaynaktan geliyor; sistem bunun bağımsız doğrulama olmadığını uyarıyor.',
    run: async (c) => {
      await tab(c, 'Pano');
      await combine(c, 'Yapılandırma Değişiklik', 'Kartlı Giriş');
      await combine(c, 'Yapılandırma Değişiklik', 'IP / Cihaz');
      await combine(c, 'Slack Mesajı', 'Prod\'a dokunmadım');
      await show(c, '.combine .indep', undefined, 2500);
    },
  },
  {
    title: '5 · Kriz 1 · Yanlış Zaman Damgası',
    narration: 'Kriz bir: Okan\'ı sunucu odasında gösteren kamera kaydının zaman damgası bir gün kaymış. Delil geçersiz sayılıyor ve ona dayanan çıkarımlar otomatik olarak uyarı alıyor.',
    run: async (c) => {
      await settings(c, 'Kriz 1');
      await waitFor(c, '.crisis-modal');
      await c.wait(4500);
      await click(c, '.crisis-modal button', 'Panoda etkileri gör', 600);
      await combine(c, 'Kamera Kaydı', 'Yapılandırma Değişiklik');
      await show(c, '.pin.invalid', undefined, 1500);
    },
  },
  {
    title: '6 · Kriz 2 · Geçerlilik Süresi',
    narration: 'Kriz iki: süresi dolan deliller silinmiyor; arşivleniyor ve kanıt sayılmıyor. Kasadaki deliller geçerli kalıyor. Süre, jüri testi için bir dakikaya kadar ayarlanabiliyor.',
    run: async (c) => {
      await tab(c, 'Arşiv');
      await show(c, '.vault', undefined, 1800);
      await click(c, '.filters .chip', 'Arşivlendi', 1800);
      await click(c, '.filters .chip', 'Tümü', 400);
      await click(c, 'button[aria-label="Ayarlar"]', undefined, 600);
      await show(c, '.modal .field select', undefined, 2000);
      await click(c, '.modal button[aria-label="Kapat"]', undefined, 300);
    },
  },
  {
    title: '7 · Kriz 3 · Tanık Geri Çekilme',
    narration: 'Kriz üç: Selin önceki ifadesini geri çekiyor. Selin için yeni bir sorgu dalı açılıyor ve eski ifadeye dayanan bağlantılar otomatik olarak şüpheli işaretleniyor.',
    run: async (c) => {
      await settings(c, 'Kriz 3');
      await waitFor(c, '.crisis-modal.c3');
      await c.wait(3000);
      await click(c, '.crisis-modal button', 'Selin\'i yeniden sorgula', 600);
      await click(c, '.question.branch-q', 'geri çekiyorsunuz', 1500);
      await tab(c, 'Pano');
      await combine(c, 'Selin\'in Toplantı', 'IP / Cihaz');
      await show(c, '.combine .warn-text', undefined, 1500);
    },
  },
  {
    title: '8 · W-K8 · Oyun Ortasında JSON',
    narration: 'Bonus görev W-K8: oyunun ortasında yeni vaka verisini JSON olarak yüklüyoruz. Yeni delil ve sorular geliyor, ilerleme korunuyor. Hatalı dosya ise doğrulamada reddediliyor ve oyunu bozmuyor.',
    run: async (c) => {
      await tab(c, 'Arşiv');
      await click(c, 'button', '📥 Yeni vaka verisi', 700);
      await click(c, '.modal button', 'Örnek güncelleme v2', 300);
      await show(c, '.modal .result.link', undefined, 3000);
      await click(c, '.modal button', 'Hatalı örnek', 300);
      await show(c, '.modal .result.contra', undefined, 2500);
      await click(c, '.modal button[aria-label="Kapat"]', undefined, 300);
    },
  },
  {
    title: '9 · Final Raporu',
    narration: 'Final raporunda nedeni, değişikliği yapan kişiyi, kanıtları ve güven düzeyini seçiyoruz. Puan kanıtlara dayanıyor; kanıtsız tahmin tam puan alamaz. Her kriz için gerekçeli bir açıklama sunuluyor.',
    run: async (c) => {
      await tab(c, 'Rapor');
      await click(c, '.option', 'Yanlış yetkilendirme', 400);
      await click(c, '.chip', 'Elif', 400);
      for (const t of ['IP / Cihaz', 'Token Hatırlatma', 'Kartlı Giriş', 'Terminal Ekran']) await click(c, '.evidence-pick .option', t, 250);
      const r = document.querySelector<HTMLInputElement>('input[type=range]');
      if (r) { await focus(c, r, 300); setRange(r, 80); await c.wait(400); }
      await click(c, 'button.primary', 'Raporu sun', 1500);
      await show(c, '.verdict', undefined, 2500);
      await show(c, '.crisis-card', undefined, 2000);
    },
  },
  {
    title: '10 · Kapanış',
    narration: 'Kod, README ve tüm kriz çözümleri GitHub\'da. Algoritmayı kim öldürdü? Artık kanıtlarıyla biliyoruz.',
    run: async (c) => {
      scrollTop();
      await c.wait(1500);
    },
    hold: 600,
  },
];
