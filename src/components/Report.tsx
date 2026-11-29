import { useState } from 'react';
import type { GameApi } from '../App';
import { availableEvidence } from '../engine/state';
import { evaluate } from '../engine/evaluate';
import { CATEGORY, StatusBadge } from './common';
import { ExpiryChip } from './Vault';
import { isVoid } from '../engine/types';
import { independence, originLabel, sameSourceGroups } from '../crisis/wk4';

export function Report({ api }: { api: GameApi }) {
  const { c, p, update, go } = api;
  const prev = p.report;
  const [causeId, setCause] = useState(prev?.causeId ?? '');
  const [respId, setResp] = useState(prev?.responsibleId ?? '');
  const [picked, setPicked] = useState<string[]>(prev?.evidenceIds ?? []);
  const [conf, setConf] = useState(prev?.confidence ?? 50);
  const [editing, setEditing] = useState(!prev);
  const ev = availableEvidence(c, p);

  const submit = () => {
    update((x) => {
      const report = { causeId, responsibleId: respId, evidenceIds: picked, confidence: conf, at: Date.now(), crisisRevealed: !!x.crisis1Revealed };
      const withReport = { ...x, report };
      const scored = { ...report, score: evaluate(c, withReport, report).score };
      const prevScored = x.report ? { ...x.report, score: evaluate(c, x, x.report).score } : undefined;
      return { ...x, report: scored, reportHistory: prevScored ? [...(x.reportHistory ?? []), prevScored] : x.reportHistory };
    });
    setEditing(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (prev && !editing) {
    const r = evaluate(c, p, prev);
    return (
      <section className="stack">
        <div className={`card verdict ${r.solved ? 'solved' : ''}`}>
          <small>Final raporu değerlendirmesi</small>
          <div className="score"><strong>{r.score}</strong>/100</div>
          <h2>{r.grade}{r.solved ? ' · Vaka çözüldü ✅' : ''}</h2>
          <div className="breakdown">
            {r.breakdown.map((b) => (
              <div key={b.label} className="bar-row">
                <span>{b.label}</span>
                <div className="bar"><div style={{ width: `${(b.got / b.max) * 100}%` }} /></div>
                <span>{b.got}/{b.max}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h3>Gerekçeli geri bildirim</h3>
          <ul className="feedback">
            {r.feedback.map((f, i) => <li key={i} className={f.tone}>{f.text}</li>)}
          </ul>
        </div>
        {r.crisis && (
          <div className="card crisis-card">
            <h3>🚨 {r.crisis.title}</h3>
            <ul className="feedback">
              {r.crisis.lines.map((f, i) => <li key={i} className={f.tone}>{f.text}</li>)}
            </ul>
          </div>
        )}
        {r.crisis3 && (
          <div className="card crisis-card">
            <h3>↩ {r.crisis3.title}</h3>
            <ul className="feedback">
              {r.crisis3.lines.map((f, i) => <li key={i} className={f.tone}>{f.text}</li>)}
            </ul>
          </div>
        )}
        {r.crisis2 && (
          <div className="card crisis-card">
            <h3>⏳ {r.crisis2.title}</h3>
            <ul className="feedback">
              {r.crisis2.lines.map((f, i) => <li key={i} className={f.tone}>{f.text}</li>)}
            </ul>
          </div>
        )}
        {r.solved && (
          <div className="card truth">
            <h3>Gerçekte ne oldu?</h3>
            <p>{c.truth.summary}</p>
          </div>
        )}
        <div className="row gap">
          <button className="primary" onClick={() => setEditing(true)}>Raporu düzenle</button>
          <button onClick={() => go('board')}>Panoya dön</button>
        </div>
      </section>
    );
  }

  return (
    <section className="stack">
      <div className="section-head">
        <h1>Final Raporu</h1>
        <p className="muted">Nedeni seç, dayandığın delilleri işaretle ve güven düzeyini belirt. Kanıtsız tahmin tam puan almaz.</p>
      </div>
      <div className="card">
        <h3>1. Olayın nedeni</h3>
        <div className="options">
          {c.causes.map((x) => (
            <label key={x.id} className={`option ${causeId === x.id ? 'active' : ''}`}>
              <input type="radio" name="cause" checked={causeId === x.id} onChange={() => setCause(x.id)} />
              <span><strong>{x.label}</strong><small>{x.description}</small></span>
            </label>
          ))}
        </div>
      </div>
      <div className="card">
        <h3>2. 08:42 değişikliğini fiilen yapan kişi</h3>
        <div className="chips">
          {c.suspects.map((s) => (
            <button key={s.id} className={`chip ${respId === s.id ? 'active' : ''}`} onClick={() => setResp(s.id)}>{s.avatar} {s.name}</button>
          ))}
        </div>
      </div>
      <div className="card">
        <h3>3. Dayandığın kanıtlar <small className="muted">({picked.length} seçili)</small></h3>
        <div className="options evidence-pick">
          {ev.map((e) => (
            <label key={e.id} className={`option ${picked.includes(e.id) ? 'active' : ''}`}>
              <input type="checkbox" checked={picked.includes(e.id)} onChange={() => setPicked((s) => (s.includes(e.id) ? s.filter((x) => x !== e.id) : [...s, e.id]))} />
              <span className="pick-label">{CATEGORY[e.category].icon} {e.title} <StatusBadge e={e} compact /><ExpiryChip api={api} e={e} /></span>
            </label>
          ))}
        </div>
      </div>
      <div className="card">
        <h3>4. Güven düzeyi: %{conf}</h3>
        <input type="range" min={0} max={100} step={5} value={conf} onChange={(e) => setConf(Number(e.target.value))} aria-label="Güven düzeyi" />
        <div className="row between muted"><small>Tahmin ediyorum</small><small>Eminim</small></div>
      </div>
      {picked.some((id) => isVoid(ev.find((e) => e.id === id)?.status)) && (
        <div className="card warn-box">✖ Seçtiğin delillerden biri GEÇERSİZ ya da süresi dolmuş (arşivlendi). Kanıt sayılmayacak ve puan kaybettirecek.</div>
      )}
      {c.independenceCheck && picked.length > 0 && (
        <div className="card indep-box">
          🔍 Seçtiğin {picked.length} delil <strong>{independence(c, picked).count}</strong> bağımsız kaynaktan geliyor.
          {sameSourceGroups(c, picked).map(([o, ids]) => (
            <div key={o} className="warn-text">⚠️ {ids.map((id) => ev.find((e) => e.id === id)?.title).join(' + ')}: hepsi "{originLabel(c, o)}" kaynaklı.</div>
          ))}
        </div>
      )}
      {picked.length === 0 && causeId && <div className="card warn-box">⚠️ Hiç kanıt seçmedin. Doğru tahmin etsen bile en fazla 35 puan alırsın.</div>}
      <div className="row gap">
        <button className="primary" disabled={!causeId || !respId} onClick={submit}>Raporu sun</button>
        {prev && <button onClick={() => setEditing(false)}>Vazgeç</button>}
      </div>
    </section>
  );
}
