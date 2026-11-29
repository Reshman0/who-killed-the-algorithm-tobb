import { getGeminiKey } from './ai/gemini';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { applyWK4 } from './crisis/wk4';
import { applyCrisis3, shouldRevealCrisis3 } from './crisis/crisis3';
import { Crisis3Banner, Crisis3Modal } from './components/Crisis3';
import { EXPIRING, applyCrisis2, getTtlMinutes } from './crisis/crisis2';
import { CrisisBanner, CrisisModal } from './components/Crisis1';
import { CaseUpdate } from './components/CaseUpdate';
import { Director } from './director/Director';
import { applyCaseUpdate, loadCaseOverride, saveCaseOverride } from './engine/caseUpdate';
import { reconcile } from './engine/state';

// Kriz katmanları temel vaka dosyasının üstüne bayrakla uygulanır; temel veri hiç değiştirilmez.
function buildCase(base: Case, flags: Flags, crisis1Revealed: boolean, c2?: { p: Progress; now: number; ttl: number }, crisis3Revealed = false): Case {
  let x = base;
  if (flags.wk4SameSource) x = applyWK4(x);
  if (flags.crisis1) x = applyCrisis1(x, crisis1Revealed);
  if (flags.crisis3) x = applyCrisis3(x, crisis3Revealed);
  if (flags.crisis2 && c2) x = applyCrisis2(x, c2.p, c2.now, c2.ttl);
  return x;
}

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
  openCaseUpdate?: () => void;
  now: number;
  ttl: number;
}

export default function App() {
  const [flags, setFlags] = useState<Flags>(loadFlags);
  // W-K8: daha önce yüklenmiş bir vaka güncellemesi varsa onunla açılır
  const [base, setBase] = useState<Case>(() => (loadFlags().wk8JsonUpdate && loadCaseOverride(case001)) || case001);
  const [p, setP] = useState<Progress>(() => loadProgress(case001));
  // Kriz 2: saniyelik saat ve ayarlanabilir geçerlilik süresi
  const [now, setNow] = useState(() => Date.now());
  const [ttl, setTtl] = useState(getTtlMinutes);
  useEffect(() => {
    if (!flags.crisis2) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [flags.crisis2]);
  const c = useMemo<Case>(() => buildCase(base, flags, !!p.crisis1Revealed, { p, now, ttl }, !!p.crisis3Revealed), [base, flags, p, now, ttl]);
  const [updateOpen, setUpdateOpen] = useState(false);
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

  // Kriz 3: tanık geri çekilme — oyunun ortasında otomatik, ?crisis3=now ile demo
  const revealCrisis3 = useCallback(() => {
    setP((prev) => (prev.crisis3Revealed ? prev : {
      ...prev, crisis3Revealed: true, crisis3Seen: false,
      unlocked: prev.unlocked.includes('e13') ? prev.unlocked : [...prev.unlocked, 'e13'],
    }));
  }, []);
  useEffect(() => {
    if (!flags.crisis3 || p.crisis3Revealed) return;
    if (new URLSearchParams(window.location.search).get('crisis3') === 'now') { revealCrisis3(); return; }
    if (!shouldRevealCrisis3(p)) return;
    const t = setTimeout(revealCrisis3, 1800);
    return () => clearTimeout(t);
  }, [flags.crisis3, p, revealCrisis3]);

  // W-K8: oyun ortasında JSON ile vaka güncellemesi. Ya hep ya hiç; ilerleme kimliklerle korunur.
  const applyUpdate = (raw: unknown) => {
    const res = applyCaseUpdate(base, raw);
    if (!res.ok) { toast('Vaka güncellemesi reddedildi; oyun değişmedi.', 'warn'); return res; }
    const next = reconcile(buildCase(res.merged, flags, !!p.crisis1Revealed, undefined, !!p.crisis3Revealed), p);
    const lost = p.unlocked.length - next.unlocked.length + p.deductions.length - next.deductions.length + p.asked.length - next.asked.length;
    setBase(res.merged);
    saveCaseOverride(res.merged, res.merged.id);
    setP(next);
    toast(`Vaka v${res.merged.version} yüklendi. Soruşturman kaldığı yerden devam ediyor.`, 'success');
    const kept = `İlerleme korundu: ${next.unlocked.length} açılmış delil, ${next.asked.length} soru, ${next.deductions.length} çıkarım${next.report ? ', final raporu' : ''}.` +
      (lost > 0 ? ` (Güncellemede kaldırılan öğelere ait ${lost} kayıt ayıklandı.)` : '');
    return { ok: true as const, summary: res.summary, kept };
  };
  const revertCase = () => {
    saveCaseOverride(null, case001.id);
    setBase(case001);
    setP((prev) => reconcile(buildCase(case001, flags, !!prev.crisis1Revealed, undefined, !!prev.crisis3Revealed), prev));
    toast('Orijinal vaka (v1) geri yüklendi; ilerlemen korundu.');
  };
  const openCaseUpdate = useMemo(() => (flags.wk8JsonUpdate ? () => setUpdateOpen(true) : undefined), [flags.wk8JsonUpdate]);

  const api: GameApi = useMemo(() => ({ c, p, flags, update, unlock, toast, go, revealCrisis1, openCaseUpdate, now, ttl }), [c, p, flags, update, unlock, toast, go, revealCrisis1, openCaseUpdate, now, ttl]);

  // Kriz 2: süreli delil erişilebilir olduğu an sayacı başlar; süresi dolunca bildirim
  useEffect(() => {
    if (!flags.crisis2) return;
    const start = c.evidence.filter((e) => e.id in EXPIRING && (!e.locked || p.unlocked.includes(e.id)) && p.evidenceClock?.[e.id] == null);
    if (start.length) setP((prev) => ({ ...prev, evidenceClock: { ...prev.evidenceClock, ...Object.fromEntries(start.map((e) => [e.id, Date.now()])) } }));
  }, [flags.crisis2, c, p.unlocked, p.evidenceClock]);
  const archivedRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    const cur = new Set(c.evidence.filter((e) => e.status === 'archived').map((e) => e.id));
    if (archivedRef.current) {
      for (const id of cur) if (!archivedRef.current.has(id)) toast(`⏳ Süresi doldu: "${c.evidence.find((e) => e.id === id)?.title}" arşivlendi.`, 'warn');
    }
    archivedRef.current = cur;
  }, [c, toast]);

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
    <div className={`app ${flags.noirTheme ? 'theme-noir' : ''}`}>
      <header className="topbar">
        <div className="brand" onClick={() => go('case')} role="button" tabIndex={0}>
          <span className="brand-icon">🕵️</span>
          <div>
            <strong>Who Killed the Algorithm?</strong>
            <small>{c.subtitle}{c.version > 1 && <span className="version-pill">v{c.version}</span>}</small>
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
          <span className="pill" title={`Açık delil / toplam delil · pano çıkarımı. Oyun ${c.evidence.filter((e) => !e.locked).length} açık delille başlar; kilitliler sorgu ve krizlerle açılır.`}>📁 {stats.evidence}/{c.evidence.length} · 🧷 {stats.deductions}</span>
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
        {flags.crisis3 && p.crisis3Revealed && <Crisis3Banner api={api} />}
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
          ttl={flags.crisis2 ? ttl : undefined}
          onTtl={setTtl}
          onCaseUpdate={openCaseUpdate && (() => { setSettingsOpen(false); setUpdateOpen(true); })}
          onCrisis3={flags.crisis3 && !p.crisis3Revealed ? () => { revealCrisis3(); setSettingsOpen(false); } : undefined}
          onCrisis1={flags.crisis1 && !p.crisis1Revealed ? () => { revealCrisis1(); setSettingsOpen(false); } : undefined}
        />
      )}
      {updateOpen && flags.wk8JsonUpdate && (
        <CaseUpdate base={base} isOverride={base !== case001} onApply={applyUpdate} onRevert={revertCase} onClose={() => setUpdateOpen(false)} />
      )}
      {flags.crisis3 && p.crisis3Revealed && !p.crisis3Seen && (!flags.crisis1 || !p.crisis1Revealed || p.crisis1Seen) && (
        <Crisis3Modal api={api} onClose={() => update((x) => ({ ...x, crisis3Seen: true }))} />
      )}
      {flags.crisis1 && p.crisis1Revealed && !p.crisis1Seen && (
        <CrisisModal api={api} onClose={() => update((x) => ({ ...x, crisis1Seen: true }))} />
      )}
      {flags.directorMode && (
        <Director api={api} controls={{
          prepare: () => {
            saveCaseOverride(null, case001.id);
            setBase(case001);
            setP(newProgress(case001));
            setFlags((f) => ({ ...f, aiDialogue: !!getGeminiKey(), // anahtar kayıtlıysa çekimde Gemini açık
 crisis1: true, crisis2: true, crisis3: true, wk4SameSource: true, wk8JsonUpdate: true, noirTheme: true, hints: true }));
            setTtl(0.5); // süreli deliller videoya sığsın (kalıcı ayarı değiştirmez)
            setSettingsOpen(false); setUpdateOpen(false);
            go('case');
          },
        }} />
      )}
      <Toasts items={toasts} />
    </div>
  );
}
