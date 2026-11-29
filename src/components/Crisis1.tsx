import type { GameApi } from '../App';
import { CRISIS1 } from '../crisis/crisis1';
import { deductionInvalid, foundDeductions } from '../engine/state';

export function affected(api: GameApi) {
  const { c, p } = api;
  const invalidFound = foundDeductions(c, p).filter((d) => deductionInvalid(c, d));
  const reportUsesInvalid = !!p.report?.evidenceIds.some((id) => c.evidence.find((e) => e.id === id)?.status === 'invalid');
  const reportBeforeCrisis = !!p.report && !p.report.crisisRevealed;
  return { invalidFound, reportUsesInvalid, reportBeforeCrisis };
}

export function CrisisModal({ api, onClose }: { api: GameApi; onClose: () => void }) {
  const a = affected(api);
  return (
    <div className="modal-bg">
      <div className="modal card crisis-modal" role="alertdialog" aria-label="Kriz bildirimi">
        <div className="crisis-tag">🚨 SON DAKİKA · {CRISIS1.code}</div>
        <h2>{CRISIS1.headline}</h2>
        <p>{CRISIS1.explanation}</p>
        <ul className="crisis-list">
          <li><span className="status-badge invalid">✖ Geçersiz</span> Kamera Kaydı: Sunucu Odası</li>
          <li><span className="status-badge verified">✔ Yeni delil</span> IT Raporu: DVR Saat Sapması arşive eklendi</li>
          {a.invalidFound.length > 0 && <li>⚠️ Panoda bu delile dayanan {a.invalidFound.length} çıkarımın artık geçersiz.</li>}
          {a.reportUsesInvalid && <li>⚠️ Sunduğun final raporu geçersiz delile dayanıyor. Güncellemelisin.</li>}
          {!a.reportUsesInvalid && a.reportBeforeCrisis && <li>ℹ️ Raporunu krizden önce sundun; yeni bilgiyle gözden geçirebilirsin.</li>}
        </ul>
        <div className="row gap">
          <button className="primary" onClick={() => { onClose(); api.go(a.reportUsesInvalid || a.reportBeforeCrisis ? 'report' : 'board'); }}>
            {a.reportUsesInvalid || a.reportBeforeCrisis ? 'Raporu güncelle' : 'Panoda etkileri gör'}
          </button>
          <button onClick={() => { onClose(); api.go('archive'); }}>Delilleri gör</button>
        </div>
      </div>
    </div>
  );
}

export function CrisisBanner({ api }: { api: GameApi }) {
  const a = affected(api);
  const pending = a.invalidFound.length + (a.reportUsesInvalid ? 1 : 0);
  return (
    <div className={`crisis-banner ${pending ? 'pending' : ''}`}>
      <span>🚨 <strong>Kriz 1:</strong> Kamera kaydının zaman damgası yanlış, delil geçersiz sayıldı.</span>
      {a.invalidFound.length > 0 && <span className="muted"> · {a.invalidFound.length} çıkarım uyarıda</span>}
      {a.reportUsesInvalid && <button className="small" onClick={() => api.go('report')}>Raporu güncelle</button>}
    </div>
  );
}
