import { useMemo, useState } from 'react';
import type { GameApi } from '../App';
import { STATUS_LABEL, type EvidenceCategory, type EvidenceStatus } from '../engine/types';
import { originLabel, originOf } from '../crisis/wk4';
import { CATEGORY, EvidenceBody, StatusBadge, fmtTime } from './common';
import { ExpiryChip, VaultPanel } from './Vault';

export function Archive({ api }: { api: GameApi }) {
  const { c, p, update } = api;
  const [cat, setCat] = useState<EvidenceCategory | 'all'>('all');
  const [tag, setTag] = useState<string>('');
  const [q, setQ] = useState('');
  const [st, setSt] = useState<EvidenceStatus | 'all'>('all');
  const [open, setOpen] = useState<string | null>(null);

  const visible = c.evidence.filter((e) => !e.locked || p.unlocked.includes(e.id));
  const lockedCount = c.evidence.length - visible.length;
  const allTags = useMemo(() => [...new Set(visible.flatMap((e) => e.tags))].sort((a, b) => a.localeCompare(b, 'tr')), [visible]);
  const cats = [...new Set(visible.map((e) => e.category))];

  const list = visible
    .filter((e) => cat === 'all' || e.category === cat)
    .filter((e) => !tag || e.tags.includes(tag))
    .filter((e) => st === 'all' || (e.status ?? 'verified') === st)
    .filter((e) => !q || (e.title + e.content + e.source).toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')))
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

  const toggle = (id: string) => {
    setOpen((o) => (o === id ? null : id));
    if (!p.viewed.includes(id)) update((x) => ({ ...x, viewed: [...x.viewed, id] }));
  };

  return (
    <section className="stack">
      <div className="section-head">
        <div className="row between">
          <h1>Delil Arşivi</h1>
          {api.openCaseUpdate && <button className="small" onClick={api.openCaseUpdate}>📥 Yeni vaka verisi (JSON)</button>}
        </div>
        <p className="muted">{visible.length} delil açık · {p.viewed.length} incelendi{lockedCount > 0 && ` · ${lockedCount} kilitli delil sorgularda gizli`}</p>
      </div>
      <VaultPanel api={api} />
      <div className="filters card">
        <input type="search" placeholder="Delillerde ara (ör. 08:42, token)" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="chips">
          <button className={cat === 'all' ? 'chip active' : 'chip'} onClick={() => setCat('all')}>Tümü</button>
          {cats.map((k) => (
            <button key={k} className={cat === k ? 'chip active' : 'chip'} onClick={() => setCat(k)}>
              {CATEGORY[k].icon} {CATEGORY[k].label}
            </button>
          ))}
        </div>
        <div className="chips">
          <span className="muted small">Durum:</span>
          {(['all', 'verified', 'suspicious', 'invalid', 'archived', 'retracted'] as const).map((k) => (
            <button key={k} className={st === k ? 'chip active' : 'chip'} onClick={() => setSt(k)}>{k === 'all' ? 'Tümü' : STATUS_LABEL[k]}</button>
          ))}
        </div>
        <div className="chips tags-filter">
          {allTags.map((t) => (
            <button key={t} className={tag === t ? 'chip tag active' : 'chip tag'} onClick={() => setTag(tag === t ? '' : t)}>#{t}</button>
          ))}
        </div>
      </div>
      {list.length === 0 && <div className="empty card">Bu filtreye uyan delil yok. Filtreleri temizlemeyi dene.</div>}
      <div className="grid evidence-grid">
        {list.map((e) => (
          <article key={e.id} className={`card evidence ${e.status ?? ''} ${open === e.id ? 'open' : ''} ${p.viewed.includes(e.id) ? 'viewed' : 'new'}`}>
            <button className="ev-head" onClick={() => toggle(e.id)} aria-expanded={open === e.id}>
              <span className="ev-icon">{CATEGORY[e.category].icon}</span>
              <span className="ev-title">
                <strong>{e.title}</strong>
                <small>{fmtTime(e.timestamp)} · {CATEGORY[e.category].label}</small>
              </span>
              <span className="ev-badges">
                {!p.viewed.includes(e.id) && <span className="badge">YENİ</span>}
                <StatusBadge e={e} compact />
              </span>
            </button>
            {e.ttl && api.flags.crisis2 && <div className="ev-expiry"><ExpiryChip api={api} e={e} withButton /></div>}
            {open === e.id && <EvidenceBody e={e} origin={c.independenceCheck ? originLabel(c, originOf(e)) : undefined} />}
          </article>
        ))}
      </div>
    </section>
  );
}
