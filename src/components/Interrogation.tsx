import { useState } from 'react';
import type { GameApi } from '../App';
import type { Dialogue } from '../engine/types';
import { styleAnswer } from '../ai/gemini';

type Line = { q: string; a: string; source: 'ai' | 'static'; note?: string; loading?: boolean };

export function Interrogation({ api }: { api: GameApi }) {
  const { c, p, flags, update, unlock } = api;
  const [sid, setSid] = useState(c.suspects[0].id);
  const [lines, setLines] = useState<Record<string, Line>>({});
  const s = c.suspects.find((x) => x.id === sid)!;
  const qs = c.dialogues.filter((d) => d.suspectId === sid);
  const has = (id: string) => p.unlocked.includes(id) || !c.evidence.find((e) => e.id === id)?.locked;

  const ask = async (d: Dialogue) => {
    if (!p.asked.includes(d.id)) update((x) => ({ ...x, asked: [...x.asked, d.id] }));
    unlock(d.unlocks, `${s.name} sorgusu`);
    if (!flags.aiDialogue) { setLines((l) => ({ ...l, [d.id]: { q: d.question, a: d.answer, source: 'static' } })); return; }
    setLines((l) => ({ ...l, [d.id]: { q: d.question, a: '', source: 'static', loading: true } }));
    const r = await styleAnswer(s, d);
    setLines((l) => ({ ...l, [d.id]: { q: d.question, a: r.text, source: r.source, note: r.note } }));
  };

  return (
    <section className="stack">
      <div className="section-head">
        <h1>Sorgu Odası</h1>
        <p className="muted">Mod: {flags.aiDialogue ? 'AI üslup katmanı açık (gerçekler sabit vaka dosyasından)' : 'AI kapalı · statik vaka dosyası'}</p>
      </div>
      <div className="suspect-tabs">
        {c.suspects.map((x) => {
          const n = p.asked.filter((q) => c.dialogues.find((d) => d.id === q)?.suspectId === x.id).length;
          return (
            <button key={x.id} className={x.id === sid ? 'active' : ''} onClick={() => setSid(x.id)}>
              <span className="avatar sm">{x.avatar}</span>
              <span><strong>{x.name.split(' ')[0]}</strong><small>{x.role}</small></span>
              {x.retracted && <span className="badge new-branch">YENİ DAL</span>}
              <span className="count">{n}/{c.dialogues.filter((d) => d.suspectId === x.id).length}</span>
            </button>
          );
        })}
      </div>
      <div className="card interro">
        <div className="suspect-head">
          <span className="avatar">{s.avatar}</span>
          <div><strong>{s.name}</strong><small>{s.role} · {s.alibi}</small></div>
        </div>
        <div className="chat">
          {qs.filter((d) => p.asked.includes(d.id)).map((d) => {
            const isNew = !!d.branch;
            const l = lines[d.id] ?? { q: d.question, a: d.answer, source: 'static' as const };
            return (
              <div key={d.id} className={`exchange ${d.retracted ? 'retracted' : ''} ${isNew ? 'branch' : ''}`}>
                <div className="bubble q">🕵️ {l.q}</div>
                <div className="bubble a">
                  {l.loading ? <span className="typing">{s.name.split(' ')[0]} düşünüyor…</span> : <>{s.avatar} {l.a}</>}
                  {!l.loading && (
                    <div className="bubble-meta">
                      {l.source === 'ai' ? '✨ Gemini üslubu · gerçek koruması geçti' : '📁 Vaka dosyası'}
                      {l.note && ` · ${l.note}`}
                      {d.unlocks?.length ? ` · 🔓 ${d.unlocks.length} delil açıldı` : ''}
                      {d.retracted && ' · ↩ Bu ifade sonradan GERİ ÇEKİLDİ'}
                      {isNew && ' · 🔀 Yeni sorgu dalı'}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {p.asked.filter((q) => qs.some((d) => d.id === q)).length === 0 && <p className="muted center">Aşağıdan bir soru seç.</p>}
        </div>
        <div className="questions">
          {qs.some((d) => d.branch) && <div className="branch-head">🔀 Yeni sorgu dalı: {s.name.split(' ')[0]} ifadesini geri çekti</div>}
          {[...qs.filter((d) => d.branch), ...qs.filter((d) => !d.branch)].map((d) => {
            const missing = (d.requires ?? []).filter((id) => !has(id));
            const asked = p.asked.includes(d.id);
            return (
              <button key={d.id} className={`question ${asked ? 'asked' : ''} ${d.branch ? 'branch-q' : ''}`} disabled={missing.length > 0} onClick={() => ask(d)}>
                {missing.length > 0 ? `🔒 Önce ilgili delili bul: ${missing.map((m) => c.evidence.find((e) => e.id === m)?.title).join(', ')}` : `${asked ? '↻' : '❓'} ${d.question}`}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
