import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameApi } from '../App';
import { SCENES, type Ctx } from './scenes';

// ÇEKİM MODU (bayrak: flags.directorMode)
// Klavyede "R" → çekim ekranı açılır; Enter → 3-2-1 sonra sahneler otomatik oynar, Türkçe seslendirme ve altyazıyla.
// Boşluk: duraklat/devam · → : sonraki sahne · Esc: çık. Normal oyun akışına hiçbir şey eklemez.

export interface DirectorControls {
  prepare: () => void; // temiz ilerleme, kısa süre, tüm kriz bayrakları açık, AI kapalı
}

type Phase = 'idle' | 'ready' | 'countdown' | 'playing' | 'done';

const pickVoice = () => {
  const vs = window.speechSynthesis?.getVoices() ?? [];
  return vs.find((v) => v.lang?.toLowerCase().startsWith('tr') && /google/i.test(v.name))
    ?? vs.find((v) => v.lang?.toLowerCase().startsWith('tr')) ?? null;
};

export function Director({ api, controls }: { api: GameApi; controls: DirectorControls }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [scene, setScene] = useState(0);
  const [count, setCount] = useState(3);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [voiceName, setVoiceName] = useState<string>('');
  const [muted, setMuted] = useState(false);
  const abort = useRef(false);
  const skip = useRef(false);
  const pausedRef = useRef(false);
  const startAt = useRef(0);
  const pausedMs = useRef(0);
  const apiRef = useRef(api);
  apiRef.current = api;

  useEffect(() => {
    const upd = () => setVoiceName(pickVoice()?.name ?? '');
    upd();
    window.speechSynthesis?.addEventListener?.('voiceschanged', upd);
    return () => window.speechSynthesis?.removeEventListener?.('voiceschanged', upd);
  }, []);

  // klavye
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if (phase === 'idle' && (e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); setPhase('ready'); return; }
      if (phase === 'idle') return;
      if (e.key === 'Escape') { e.preventDefault(); stop(); }
      if (phase === 'ready' && e.key === 'Enter') { e.preventDefault(); begin(); }
      if (phase === 'playing' && e.key === ' ') { e.preventDefault(); togglePause(); }
      if (phase === 'playing' && e.key === 'ArrowRight') { e.preventDefault(); skip.current = true; window.speechSynthesis?.cancel(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // süre sayacı
  useEffect(() => {
    if (phase !== 'playing') return;
    const t = setInterval(() => { if (!pausedRef.current) setElapsed(Date.now() - startAt.current - pausedMs.current); }, 250);
    return () => clearInterval(t);
  }, [phase]);

  const stop = useCallback(() => {
    abort.current = true;
    window.speechSynthesis?.cancel();
    document.querySelectorAll('.director-focus').forEach((el) => el.classList.remove('director-focus'));
    setPhase('idle'); setPaused(false); pausedRef.current = false;
  }, []);

  const togglePause = () => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
    if (pausedRef.current) { window.speechSynthesis?.pause(); pauseStart.current = Date.now(); }
    else { window.speechSynthesis?.resume(); pausedMs.current += Date.now() - pauseStart.current; }
  };
  const pauseStart = useRef(0);

  const gate = async () => {
    while (pausedRef.current && !abort.current) await new Promise((r) => setTimeout(r, 120));
    if (abort.current) throw new Error('abort');
  };

  const ctx: Ctx = {
    api: () => apiRef.current,
    wait: async (ms: number) => {
      const end = Date.now() + ms;
      while (Date.now() < end) { await gate(); if (skip.current) return; await new Promise((r) => setTimeout(r, 60)); }
    },
    gate,
    skipped: () => skip.current,
  };

  const speak = (text: string) => new Promise<void>((resolve) => {
    const est = Math.max(2500, text.length * 68); // TTS yoksa altyazı süresi
    const synth = window.speechSynthesis;
    if (!synth || muted) { ctx.wait(est).then(resolve, resolve); return; }
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice();
    if (v) u.voice = v;
    u.lang = 'tr-TR'; u.rate = 1.06; u.pitch = 0.95;
    let done = false;
    const fin = () => { if (!done) { done = true; resolve(); } };
    u.onend = fin; u.onerror = fin;
    synth.cancel(); synth.speak(u);
    setTimeout(fin, est * 1.8 + 4000); // emniyet: ses motoru takılırsa
  });

  const begin = async () => {
    controls.prepare();
    abort.current = false;
    setPhase('countdown');
    for (let i = 3; i > 0; i--) { setCount(i); await new Promise((r) => setTimeout(r, 900)); if (abort.current) return; }
    startAt.current = Date.now(); pausedMs.current = 0; setElapsed(0);
    setPhase('playing');
    try {
      for (let i = 0; i < SCENES.length; i++) {
        if (abort.current) return;
        skip.current = false;
        setScene(i);
        const sc = SCENES[i];
        await Promise.all([speak(sc.narration), sc.run(ctx).catch((e) => { if ((e as Error).message === 'abort') throw e; console.warn('Sahne', sc.title, e); })]);
        await ctx.wait(sc.hold ?? 400);
      }
      setPhase('done');
    } catch { /* durduruldu */ }
  };

  useEffect(() => {
    document.documentElement.classList.toggle('director-on', phase === 'playing');
  }, [phase]);

  if (!api.flags.directorMode || phase === 'idle') return null;
  const sc = SCENES[scene];
  const mmss = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

  if (phase === 'ready') {
    return (
      <div className="director-overlay">
        <div className="director-card card">
          <div className="crisis-tag">🎬 ÇEKİM MODU</div>
          <h2>Demo videosu otomatik oynatılacak</h2>
          <ol>
            <li>Ekran kaydını <strong>sistem sesiyle birlikte</strong> başlat (Windows: Win+G ya da OBS).</li>
            <li><strong>Enter</strong>'a bas: ilerleme sıfırlanır, 3-2-1 sayılır, {SCENES.length} sahne yaklaşık 3 dakikada oynar.</li>
            <li>Kısayollar: <kbd>Boşluk</kbd> duraklat · <kbd>→</kbd> sonraki sahne · <kbd>Esc</kbd> çık.</li>
          </ol>
          <p className="muted small">Seslendirme: {voiceName ? `${voiceName} (tarayıcı TTS)` : 'Türkçe ses bulunamadı; yalnızca altyazı gösterilir. Chrome veya Edge önerilir.'}</p>
          <label className="flag"><input type="checkbox" checked={muted} onChange={() => setMuted(!muted)} /> Seslendirme kapalı (yalnızca altyazı)</label>
          <div className="row gap">
            <button className="primary" onClick={begin}>▶ Başlat (Enter)</button>
            <button onClick={stop}>Vazgeç (Esc)</button>
          </div>
        </div>
      </div>
    );
  }
  if (phase === 'countdown') return <div className="director-overlay"><div className="director-count">{count}</div></div>;

  return (
    <>
      {phase === 'playing' && (
        <div className="director-caption">
          <div className="director-title">
            <span>{sc.title}</span>
            <span className="director-hud"><span className="rec">● REC</span> {mmss(elapsed)} / 3:00 · {Math.min(scene + 1, SCENES.length)}/{SCENES.length}{paused && ' · DURAKLATILDI'}</span>
          </div>
          <div className="director-text">{sc.narration}</div>
        </div>
      )}
      {phase === 'done' && (
        <div className="director-overlay end">
          <div className="director-card card center">
            <div className="crisis-tag">VAKA KAPANDI</div>
            <h2>Who Killed the Algorithm?</h2>
            <p>who-killed-the-algorithm-tobb.web.app</p>
            <p className="muted small">GDG on Campus TOBB ETÜ · Build with AI Hackathon</p>
            <button onClick={stop}>Kapat (Esc)</button>
          </div>
        </div>
      )}
    </>
  );
}
