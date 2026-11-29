import type { GameApi } from '../App';
import { cursorTo, ripple, spotOn } from './fx';

// Çekim modu sahneleri: her sahne seslendirme metni + gerçek arayüzde tıklamalar.
// Tıklamalar gerçek DOM düğmelerine yapılır; kullanıcı ne görüyorsa video da onu gösterir.

export interface Ctx {
  api: () => GameApi;
  wait: (ms: number) => Promise<void>;
  gate: () => Promise<void>;
  skipped: () => boolean;
}
export interface Scene { title: string; narration: string; run: (c: Ctx) => Promise<void>; hold?: number }

const STEP = 800;
const AIM = 750; // imlecin düğmeye süzülme süresi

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

// show(): spot ışığı ile vurgular (yavaş). Tıklamalarda kutu yok; yalnızca imleç süzülür.
async function focus(c: Ctx, el: HTMLElement, ms = 500, spotlight = false) {
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  if (spotlight) { el.classList.add('director-focus'); spotOn(el, ms + 600); }
  setTimeout(() => cursorTo(el), 150); // kaydırma başladıktan sonra imleç süzülür
  await c.wait(ms);
  if (spotlight) el.classList.remove('director-focus');
}

async function click(c: Ctx, selector: string, text?: string, pause = STEP) {
  if (c.skipped()) return;
  await c.gate();
  const el = await waitFor(c, selector, text);
  if (!el) { console.warn('[çekim] bulunamadı:', selector, text); return; }
  await focus(c, el, AIM);
  cursorTo(el); ripple(el);
  el.click();
  await c.wait(pause);
}

async function show(c: Ctx, selector: string, text?: string, ms = 1200) {
  if (c.skipped()) return;
  const el = await waitFor(c, selector, text, 2500);
  if (el) await focus(c, el, Math.max(ms, 1600), true);
}

// bir kartın içindeki düğmeye tıkla (ör. "Terminal" kartındaki "Kasaya al")
async function clickIn(c: Ctx, card: string, cardText: string, button: string, pause = STEP) {
  if (c.skipped()) return;
  await c.gate();
  const box = await waitFor(c, card, cardText);
  const el = box && Array.from(box.querySelectorAll<HTMLElement>('button')).find((b) => b.textContent?.includes(button));
  if (!el) { console.warn('[çekim] bulunamadı:', card, cardText, button); return; }
  await focus(c, el, AIM);
  cursorTo(el); ripple(el);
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
  await click(c, '.question', question, c.api().flags.aiDialogue ? 1900 : 1100); // Gemini cevabı gelsin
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
    narration: 'Lansman sabahı. Saat dokuzda öneri algoritması öldü. Yapılandırma sekiz kırk ikide değiştirilmiş. Odada dört şüpheli var. Tahmin yok, sadece kanıt.',
    run: async (c) => {
      await tab(c, 'Vaka');
      await show(c, '.hero-times', undefined, 2500);
      await show(c, '.suspects', undefined, 3500);
      await show(c, '.goal', undefined, 2000);
    },
  },
  {
    title: '2 · Delil Arşivi ve Kanıt Kasası',
    narration: 'Bazı dijital deliller zamanla buharlaşır. Slack mesajını hemen kasaya alıyorum. Arşivde e-postalar, loglar ve toplantı notları var; hepsi filtrelenebilir.',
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
    narration: 'Sorgu odası. Her cevap kilitli bir delili açıyor. Yapay zekâ kapalıyken her söz sabit vaka dosyasından gelir; Gemini açıkken yalnızca üslup katar, kanıt uyduramaz.',
    run: async (c) => {
      await tab(c, 'Sorgu');
      await ask(c, 'Deniz', 'kime ait');
      await ask(c, 'Elif', '08:40');
      await ask(c, 'Elif', 'yetkiniz');
      await ask(c, 'Elif', 'Bu IP');
      scrollTop();
      if (c.api().flags.aiDialogue) {
        // anahtar varsa düğmeyi kapat-aç: aynı soru önce vaka dosyasından, sonra Gemini üslubuyla
        await click(c, '.ai-switch', undefined, 500);
        await click(c, '.question', 'Bu IP', 1200);
        await click(c, '.ai-switch', undefined, 500);
      } else {
        await show(c, '.ai-switch', undefined, 1500);
      }
      await tab(c, 'Arşiv');
      await clickIn(c, '.evidence', 'Terminal Ekran', 'Kasaya al', 800);
    },
  },
  {
    title: '4 · İlişki Panosu · W-K4',
    narration: 'Panoda iki delili yan yana koyuyorum. Değişiklik Okan\'ın hesabından yapılmış, ama Okan binaya sekiz elli birde girmiş. Çelişki. IP ise Elif\'in dizüstüne çıkıyor. Ve dikkat: aynı kaynaktan gelen iki delil birbirini doğrulamaz.',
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
    narration: 'Birinci kriz. Okan\'ı sunucu odasında gösteren kaydın tarihi bir gün kaymış. Delil geçersiz; ona yaslanan her çıkarım uyarı alıyor.',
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
    narration: 'İkinci kriz. Süresi dolan deliller silinmez; arşive kalkar ve kanıt sayılmaz. Kasadakiler geçerli kalır. Süre, jüri için bir dakikaya inebilir.',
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
    narration: 'Üçüncü kriz. Selin ifadesini geri çekiyor. Yeni bir sorgu dalı açılıyor; eski ifadeye dayanan bağlantılar şüpheli işaretleniyor.',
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
    narration: 'Soruşturma sürerken yeni vaka verisi JSON olarak geliyor. Yeni deliller ekleniyor, ilerleme korunuyor. Bozuk dosya ise kapıda geri çevriliyor.',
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
    narration: 'Final raporu. Neden, kişi, kanıtlar ve güven düzeyi. Kanıtsız tahmin tam puan alamaz. Her kriz, gerekçesiyle açıklanıyor.',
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
    narration: 'Algoritmayı kim öldürdü? Artık biliyoruz. Kanıtlarıyla.',
    run: async (c) => {
      scrollTop();
      await c.wait(1500);
    },
    hold: 600,
  },
];
