import type { GameApi } from '../App';
import { CRISIS3 } from '../crisis/crisis3';
import { foundDeductions, voidReason } from '../engine/state';

export function affected3(api: GameApi) {
  const { c, p } = api;
  const affected = foundDeductions(c, p).filter((d) => voidReason(c, d) === 'retracted');
  const reportUses = !!p.report?.evidenceIds.includes(CRISIS3.retractedEvidenceId);
  const branchAsked = c.dialogues.filter((d) => d.branch && p.asked.includes(d.id)).length;
  const branchTotal = c.dialogues.filter((d) => d.branch).length;
  return { affected, reportUses, branchAsked, branchTotal };
}

export function Crisis3Modal({ api, onClose }: { api: GameApi; onClose: () => void }) {
  const a = affected3(api);
  return (
    <div className="modal-bg">
      <div className="modal card crisis-modal c3" role="alertdialog" aria-label="Kriz bildirimi">
        <div className="crisis-tag">🚨 SON DAKİKA · {CRISIS3.code} · TANIK GERİ ÇEKİLDİ</div>
        <h2>{CRISIS3.headline}</h2>
        <p>{CRISIS3.explanation}</p>
        <ul className="crisis-list">
          <li><span className="status-badge retracted">↩ Geri çekildi</span> İfade: Selin'in Toplantı Odası</li>
          <li><span className="status-badge verified">🔀 Yeni dal</span> Selin için {a.branchTotal} yeni soru açıldı</li>
          {a.affected.length > 0
            ? <li>⚠️ Panoda eski ifadeye dayanan {a.affected.length} çıkarımın otomatik olarak "şüpheli" işaretlendi: {a.affected.map((d) => d.title).join(', ')}</li>
            : <li>ℹ️ Panoda eski ifadeye dayanan bir çıkarımın yok; kurarsan uyarı alacak.</li>}
          {a.reportUses && <li>⚠️ Final raporun geri çekilen ifadeyi kanıt gösteriyor. Güncellemelisin.</li>}
        </ul>
        <div className="row gap">
          <button className="primary" onClick={() => { onClose(); api.go('interrogate'); }}>Selin'i yeniden sorgula</button>
          <button onClick={() => { onClose(); api.go('board'); }}>Etkilenen bağlantılar</button>
        </div>
      </div>
    </div>
  );
}

export function Crisis3Banner({ api }: { api: GameApi }) {
  const a = affected3(api);
  return (
    <div className="crisis-banner c3">
      <span>↩ <strong>Kriz 3:</strong> Selin ifadesini geri çekti; yeni sorgu dalı {a.branchAsked}/{a.branchTotal}.</span>
      {a.affected.length > 0 && <span className="muted"> · {a.affected.length} çıkarım şüpheli</span>}
      {a.branchAsked < a.branchTotal && <button className="small" onClick={() => api.go('interrogate')}>Yeni dalı sorgula</button>}
    </div>
  );
}
