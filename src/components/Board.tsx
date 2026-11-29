import { useState } from 'react';
import type { GameApi } from '../App';
import { availableEvidence, findDeduction, isAvailable, pairKey } from '../engine/state';
import { CATEGORY, fmtTime } from './common';

export function Board({ api }: { api: GameApi }) {
  const { c, p, flags, update, unlock, toast } = api;
  const [sel, setSel] = useState<string[]>([]);
  const [last, setLast] = useState<{ ok: boolean; text: string; title?: string; kind?: string } | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const ev = availableEvidence(c, p).sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const found = c.deductions.filter((d) => p.deductions.includes(d.id));
  const reachable = c.deductions.filter((d) => !p.deductions.includes(d.id) && d.evidenceIds.every((id) => isAvailable(c.evidence.find((e) => e.id === id)!, p)));

  const pick = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 2 ? [s[1], id] : [...s, id]));

  const combine = (a: string, b: string) => {
    if (a === b) return;
    const d = findDeduction(c, a, b);
    const k = pairKey(a, b);
    if (d) {
      if (p.deductions.includes(d.id)) { setLast({ ok: true, title: d.title, text: 'Bu bağlantıyı zaten buldun.', kind: d.kind }); }
      else {
        update((x) => ({ ...x, deductions: [...x.deductions, d.id] }));
        unlock(d.unlocks, 'pano çıkarımı');
        toast(`${d.kind === 'contradiction' ? '⚡ Çelişki' : '🔗 Bağlantı'} bulundu: ${d.title}`, 'success');
        setLast({ ok: true, title: d.title, text: d.finding, kind: d.kind });
      }
    } else {
      if (!p.failedPairs.includes(k)) update((x) => ({ ...x, failedPairs: [...x.failedPairs, k] }));
      setLast({ ok: false, text: 'Bu iki delil arasında anlamlı bir bağlantı ya da çelişki yok. Saatlere, kişilere ve hesaplara odaklan.' });
    }
    setSel([]);
  };

  const hint = () => {
    const d = reachable[0];
    if (!d) { toast('Açık delillerle bulunacak yeni bağlantı kalmadı. Sorgularda kilitli delilleri aç.', 'warn'); return; }
    const e = c.evidence.find((x) => x.id === d.evidenceIds[0])!;
    setSel([e.id]);
    toast(`İpucu: "${e.title}" başka bir delille birleşiyor.`, 'info');
  };

  return (
    <section className="stack">
      <div className="section-head">
        <h1>İlişki Panosu</h1>
        <p className="muted">İki delil seç ve birleştir (masaüstünde bir kartı diğerinin üstüne sürükleyebilirsin). {found.length}/{c.deductions.length} bulundu.</p>
      </div>
      <div className="board-layout">
        <div className="card board">
          <div className="pins">
            {ev.map((e) => (
              <button
                key={e.id}
                className={`pin ${sel.includes(e.id) ? 'selected' : ''} ${dragId && dragId !== e.id ? 'droppable' : ''}`}
                onClick={() => pick(e.id)}
                draggable
                onDragStart={() => setDragId(e.id)}
                onDragEnd={() => setDragId(null)}
                onDragOver={(x) => x.preventDefault()}
                onDrop={(x) => { x.preventDefault(); if (dragId) combine(dragId, e.id); setDragId(null); }}
              >
                <span>{CATEGORY[e.category].icon}</span>
                <strong>{e.title}</strong>
                <small>{fmtTime(e.timestamp)}</small>
              </button>
            ))}
          </div>
        </div>
        <aside className="stack">
          <div className="card combine">
            <h3>Birleştir</h3>
            <div className="slots">
              {[0, 1].map((i) => (
                <div key={i} className={`slot ${sel[i] ? 'filled' : ''}`}>
                  {sel[i] ? c.evidence.find((e) => e.id === sel[i])?.title : `Delil ${i + 1}`}
                </div>
              ))}
            </div>
            <div className="row gap">
              <button className="primary" disabled={sel.length !== 2} onClick={() => combine(sel[0], sel[1])}>🔗 Birleştir</button>
              {flags.hints && <button onClick={hint}>💡 İpucu</button>}
            </div>
            {last && (
              <div className={`result ${last.ok ? (last.kind === 'contradiction' ? 'contra' : 'link') : 'none'}`}>
                {last.title && <strong>{last.kind === 'contradiction' ? '⚡ Çelişki: ' : '🔗 Bağlantı: '}{last.title}</strong>}
                <p>{last.text}</p>
              </div>
            )}
            <small className="muted">Açık delillerle bulunabilecek {reachable.length} bağlantı daha var.</small>
          </div>
          <div className="card">
            <h3>Bulunanlar</h3>
            {found.length === 0 && <p className="muted">Henüz bağlantı yok.</p>}
            <ul className="findings">
              {found.map((d) => (
                <li key={d.id} className={d.kind}>
                  <strong>{d.kind === 'contradiction' ? '⚡' : '🔗'} {d.title}</strong>
                  <p>{d.finding}</p>
                  <small>{d.evidenceIds.map((id) => c.evidence.find((e) => e.id === id)?.title).join(' + ')}</small>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
}
