import type { GameApi } from '../App';
import { suspectStatus } from '../engine/state';

export function CaseView({ api }: { api: GameApi }) {
  const { c, p, go } = api;
  const askedFor = (sid: string) => p.asked.filter((q) => c.dialogues.find((d) => d.id === q)?.suspectId === sid).length;
  const totalFor = (sid: string) => c.dialogues.filter((d) => d.suspectId === sid).length;
  return (
    <section className="stack">
      <div className="hero card">
        <div className="hero-times">
          <div><small>Config değişikliği</small><strong>{c.configChangeTime}</strong></div>
          <div className="arrow">→</div>
          <div><small>Sistem çöküşü</small><strong className="danger">{c.incidentTime}</strong></div>
        </div>
        <h1>{c.title}</h1>
        <p>{c.summary}</p>
        <div className="goal"><strong>🎯 Hedef:</strong> {c.goal}</div>
        <div className="row gap">
          <button className="primary" onClick={() => go('archive')}>Delilleri incele →</button>
          <button onClick={() => go('interrogate')}>Şüphelileri sorgula</button>
        </div>
      </div>

      <h2>Şüpheliler</h2>
      <div className="grid suspects">
        {c.suspects.map((s) => {
          const st = suspectStatus(c, p, s.id);
          return (
            <article key={s.id} className={`card suspect ${st}`}>
              <div className="suspect-head">
                <span className="avatar">{s.avatar}</span>
                <div>
                  <strong>{s.name}</strong>
                  <small>{s.role}</small>
                </div>
                {s.retracted && <span className="status-badge retracted">↩ İfadesini değiştirdi</span>}
                <span className={`status ${st}`}>{st === 'cleared' ? 'Aklandı' : st === 'implicated' ? 'Şüpheli' : 'Belirsiz'}</span>
              </div>
              <p>{s.profile}</p>
              <p className="muted"><strong>İfadesi:</strong> {s.alibi}</p>
              <div className="row between">
                <small className="muted">Sorgu: {askedFor(s.id)}/{totalFor(s.id)}</small>
                <button className="small" onClick={() => go('interrogate')}>Sorgula</button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="card howto">
        <h3>Nasıl oynanır?</h3>
        <ol>
          <li><strong>Arşiv:</strong> Delilleri kategori ve etikete göre filtrele, incele.</li>
          <li><strong>Sorgu:</strong> Her şüpheliye sorular sor; cevaplar kilitli delilleri açar.</li>
          <li><strong>Pano:</strong> İki delili birleştir, bağlantı ve çelişkileri yakala.</li>
          <li><strong>Zaman:</strong> Bulduğun delillerle olay akışını kronolojik izle.</li>
          <li><strong>Rapor:</strong> Nedeni, kanıtlarını ve güven düzeyini seç. Kanıtsız tahmin tam puan almaz.</li>
        </ol>
      </div>
    </section>
  );
}
