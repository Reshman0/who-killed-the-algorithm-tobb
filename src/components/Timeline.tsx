import type { GameApi } from '../App';
import { isAvailable } from '../engine/state';
import { isVoid } from '../engine/types';

export function Timeline({ api }: { api: GameApi }) {
  const { c, p } = api;
  const known = (id: string) => { const e = c.evidence.find((x) => x.id === id); return !!e && isAvailable(e, p); };
  const shown = c.timeline.filter((t) => known(t.evidenceId)).length;
  return (
    <section className="stack">
      <div className="section-head">
        <h1>Olay Zaman Çizelgesi</h1>
        <p className="muted">{shown}/{c.timeline.length} olay aydınlatıldı. Gizli olaylar ilgili delili bulduğunda açılır.</p>
      </div>
      <ol className="timeline card">
        {c.timeline.map((t, i) => {
          const k = known(t.evidenceId);
          const ev = c.evidence.find((e) => e.id === t.evidenceId);
          const invalid = isVoid(ev?.status);
          const key = t.time === c.configChangeTime ? 'change' : t.time === c.incidentTime ? 'incident' : '';
          return (
            <li key={i} className={`${k ? 'known' : 'unknown'} ${key} ${k && invalid ? 'invalid' : ''}`}>
              <span className="t-time">{t.time}</span>
              <span className="t-dot" />
              <span className="t-label">{k ? t.label : '??? — bu anı aydınlatacak delil henüz bulunmadı'}</span>
              {k && <small className="t-src">{ev?.title}{invalid && ` · ✖ ${ev?.status === 'archived' ? 'Arşivlendi' : ev?.status === 'retracted' ? 'Geri çekildi' : 'Geçersiz'}: ${ev?.statusNote}`}</small>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
