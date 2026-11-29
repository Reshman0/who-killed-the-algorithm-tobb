import { useCallback, useEffect, useMemo, useState } from 'react';
import { case001 } from './data/case001';
import type { Case } from './engine/types';
import { loadProgress, newProgress, saveProgress, type Progress } from './engine/state';
import { loadFlags, saveFlags, type Flags } from './config/flags';
import { CaseView } from './components/CaseView';
import { Archive } from './components/Archive';
import { Interrogation } from './components/Interrogation';
import { Board } from './components/Board';
import { Timeline } from './components/Timeline';
import { Report } from './components/Report';
import { Settings } from './components/Settings';
import { Toasts, type Toast } from './components/Toasts';
import { applyCrisis1, shouldRevealCrisis1 } from './crisis/crisis1';
import { CrisisBanner, CrisisModal } from './components/Crisis1';

export type Tab = 'case' | 'archive' | 'interrogate' | 'board' | 'timeline' | 'report';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'case', label: 'Vaka', icon: '🗂️' },
  { id: 'archive', label: 'Arşiv', icon: '🔎' },
  { id: 'interrogate', label: 'Sorgu', icon: '🎙️' },
  { id: 'board', label: 'Pano', icon: '🧷' },
  { id: 'timeline', label: 'Zaman', icon: '⏱️' },
  { id: 'report', label: 'Rapor', icon: '📝' },
];

export interface GameApi {
  c: Case;
  p: Progress;
  flags: Flags;
  update: (fn: (p: Progress) => Progress) => void;
  unlock: (ids: string[] | undefined, reason: string) => void;
  toast: (text: string, tone?: Toast['tone']) => void;
  go: (t: Tab) => void;
  revealCrisis1: () => void;
}

export default function App() {
  const [base] = useState<Case>(case001);
  const [p, setP] = useState<Progress>(() => loadProgress(case001));
  const [flags, setFlags] = useState<Flags>(loadFlags);
  // Kriz katmanları temel vaka dosyasının üstüne bayrakla uygulanır; temel veri hiç değiştirilmez.
  const c = useMemo<Case>(() => (flags.crisis1 ? applyCrisis1(base, !!p.crisis1Revealed) : base), [base, flags.crisis1, p.crisis1Revealed]);
  const [tab, setTab] = useState<Tab>('case');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => saveProgress(p), [p]);
  useEffect(() => saveFlags(flags), [flags]);

  const toast = useCallback((text: string, tone: Toast['tone'] = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const update = useCallback((fn: (p: Progress) => Progress) => setP(fn), []);

  const unlock = useCallback((ids: string[] | undefined, reason: string) => {
    if (!ids?.length) return;
    setP((prev) => {
      const fresh = ids.filter((id) => !prev.unlocked.includes(id));
      if (!fresh.length) return prev;
      fresh.forEach((id) => {
        const e = c.evidence.find((x) => x.id === id);
        if (e) toast(`Yeni delil: ${e.title} (${reason})`, 'success');
      });
      return { ...prev, unlocked: [...prev.unlocked, ...fresh] };
    });
  }, [c, toast]);

  const go = useCallback((t: Tab) => { setTab(t); window.scrollTo({ top: 0 }); }, []);

  const revealCrisis1 = useCallback(() => {
    setP((prev) => (prev.crisis1Revealed ? prev : {
      ...prev, crisis1Revealed: true, crisis1Seen: false,
      unlocked: prev.unlocked.includes('e15') ? prev.unlocked : [...prev.unlocked, 'e15'],
    }));
  }, []);

  // Kriz 1 oyunun ortasında otomatik tetiklenir; ?crisis1=now ile demo için hemen.
  useEffect(() => {
    if (!flags.crisis1 || p.crisis1Revealed) return;
    if (new URLSearchParams(window.location.search).get('crisis1') === 'now') { revealCrisis1(); return; }
    if (!shouldRevealCrisis1(p)) return;
    const t = setTimeout(revealCrisis1, 1800);
    return () => clearTimeout(t);
  }, [flags.crisis1, p, revealCrisis1]);

  const api: GameApi = useMemo(() => ({ c, p, flags, update, unlock, toast, go, revealCrisis1 }), [c, p, flags, update, unlock, toast, go, revealCrisis1]);

  const stats = {
    evidence: c.evidence.filter((e) => !e.locked || p.unlocked.includes(e.id)).length,
    deductions: p.deductions.length,
  };

  const reset = () => {
    if (!confirm('Tüm ilerleme silinip vaka baştan başlasın mı?')) return;
    setP(newProgress(c));
    go('case');
    toast('Vaka sıfırlandı.');
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand" onClick={() => go('case')} role="button" tabIndex={0}>
          <span className="brand-icon">🕵️</span>
          <div>
            <strong>Who Killed the Algorithm?</strong>
            <small>{c.subtitle}</small>
          </div>
        </div>
        <nav className="tabs desktop-only" aria-label="Bölümler">
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => go(t.id)}>
              {t.icon} {t.label}
            </button>
          ))}
        </nav>
        <div className="top-actions">
          <span className="pill" title="Bulunan deliller / pano çıkarımları">📁 {stats.evidence}/{c.evidence.length} · 🧷 {stats.deductions}</span>
          <button
            className={`ai-switch ${flags.aiDialogue ? 'on' : ''}`}
            onClick={() => {
              setFlags((f) => ({ ...f, aiDialogue: !f.aiDialogue }));
              toast(flags.aiDialogue ? 'AI kapalı: tüm cevaplar sabit vaka dosyasından.' : 'AI açık: Gemini yalnızca üslup ekler, yeni bilgi ekleyemez.');
            }}
            aria-pressed={flags.aiDialogue}
            title="AI açık/kapalı"
          >
            AI {flags.aiDialogue ? 'AÇIK' : 'KAPALI'}
          </button>
          <button className="icon-btn" onClick={() => setSettingsOpen(true)} aria-label="Ayarlar">⚙️</button>
        </div>
      </header>

      <main className="content">
        {flags.crisis1 && p.crisis1Revealed && <CrisisBanner api={api} />}
        {tab === 'case' && <CaseView api={api} />}
        {tab === 'archive' && <Archive api={api} />}
        {tab === 'interrogate' && <Interrogation api={api} />}
        {tab === 'board' && <Board api={api} />}
        {tab === 'timeline' && <Timeline api={api} />}
        {tab === 'report' && <Report api={api} />}
      </main>

      <nav className="bottom-tabs mobile-only" aria-label="Bölümler">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => go(t.id)}>
            <span>{t.icon}</span>
            <small>{t.label}</small>
          </button>
        ))}
      </nav>

      {settingsOpen && (
        <Settings
          flags={flags} setFlags={setFlags} onClose={() => setSettingsOpen(false)} onReset={reset}
          onCrisis1={flags.crisis1 && !p.crisis1Revealed ? () => { revealCrisis1(); setSettingsOpen(false); } : undefined}
        />
      )}
      {flags.crisis1 && p.crisis1Revealed && !p.crisis1Seen && (
        <CrisisModal api={api} onClose={() => update((x) => ({ ...x, crisis1Seen: true }))} />
      )}
      <Toasts items={toasts} />
    </div>
  );
}
