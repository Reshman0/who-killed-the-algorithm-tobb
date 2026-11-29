import { STATUS_LABEL, isVoid, type Evidence, type EvidenceCategory } from '../engine/types';

export const CATEGORY: Record<EvidenceCategory, { label: string; icon: string }> = {
  email: { label: 'E-posta', icon: '✉️' },
  log: { label: 'Sistem logu', icon: '🖥️' },
  meeting: { label: 'Toplantı notu', icon: '📋' },
  screenshot: { label: 'Ekran görüntüsü', icon: '📸' },
  message: { label: 'Mesaj', icon: '💬' },
  statement: { label: 'Tanık ifadesi', icon: '🗣️' },
  document: { label: 'Belge', icon: '📄' },
};

export const fmtTime = (ts: string) => {
  const [d, t] = ts.split('T');
  const [, m, day] = d.split('-');
  const months = ['', 'Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  return `${Number(day)} ${months[Number(m)]} · ${t}`;
};

export function EvidenceBody({ e, origin }: { e: Evidence; origin?: string }) {
  return (
    <>
      <div className="ev-meta">
        <span>{CATEGORY[e.category].icon} {CATEGORY[e.category].label}</span>
        <span>{fmtTime(e.timestamp)}</span>
      </div>
      <div className="ev-source">Kaynak: {e.source}</div>
      {origin && <div className="ev-source">Köken: {origin}</div>}
      <div className={`ev-status ${e.status ?? 'verified'}`}>
        <StatusBadge e={e} /> {e.statusNote ?? 'Bağımsız kayıtlarla tutarlı.'}
      </div>
      <pre className={`ev-content ${isVoid(e.status) ? 'struck' : ''}`}>{e.content}</pre>
      <div className="tags">{e.tags.map((t) => <span key={t} className="tag">#{t}</span>)}</div>
    </>
  );
}

export function StatusBadge({ e, compact }: { e: Evidence; compact?: boolean }) {
  const s = e.status ?? 'verified';
  const icon = s === 'verified' ? '✔' : s === 'suspicious' ? '?' : s === 'archived' ? '📦' : s === 'retracted' ? '↩' : '✖';
  return (
    <span className={`status-badge ${s}`} title={e.statusNote ?? STATUS_LABEL[s]}>
      {icon}{!compact && ` ${STATUS_LABEL[s]}`}
    </span>
  );
}
