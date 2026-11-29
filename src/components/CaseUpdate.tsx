import { useRef, useState } from 'react';
import type { Case } from '../engine/types';
import type { UpdateSummary } from '../engine/caseUpdate';

interface Props {
  base: Case;
  isOverride: boolean;
  onApply: (raw: unknown) => { ok: true; summary: UpdateSummary; kept: string } | { ok: false; errors: string[] };
  onRevert: () => void;
  onClose: () => void;
}

const SAMPLES = [
  { file: 'samples/case-001-update-v2.json', label: 'Örnek güncelleme v2 (geçerli)' },
  { file: 'samples/case-001-update-broken.json', label: 'Hatalı örnek (reddedilmeli)' },
];

export function CaseUpdate({ base, isOverride, onApply, onRevert, onClose }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [result, setResult] = useState<ReturnType<Props['onApply']> | null>(null);
  const [busy, setBusy] = useState(false);

  const run = (raw: string) => {
    try { setResult(onApply(JSON.parse(raw))); }
    catch (e) { setResult({ ok: false, errors: [`JSON okunamadı: ${(e as Error).message}`] }); }
  };
  const onFile = async (f?: File) => { if (f) run(await f.text()); };
  const loadSample = async (file: string) => {
    setBusy(true);
    try { const r = await fetch(`${import.meta.env.BASE_URL}${file}`); run(await r.text()); }
    catch { setResult({ ok: false, errors: ['Örnek dosya indirilemedi.'] }); }
    finally { setBusy(false); }
  };
  const download = () => {
    const blob = new Blob([JSON.stringify(base, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${base.id}-v${base.version}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const name = (id: string) =>
    base.evidence.find((e) => e.id === id)?.title ?? base.dialogues.find((d) => d.id === id)?.question
    ?? base.deductions.find((d) => d.id === id)?.title ?? base.suspects.find((s) => s.id === id)?.name ?? id;
  const list = (label: string, ids: string[]) => ids.length > 0 && <li><strong>{label}:</strong> {ids.map(name).join(' · ')}</li>;

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Vaka güncellemesi">
        <div className="row between"><h2>📥 Vaka güncellemesi (JSON)</h2><button className="icon-btn" onClick={onClose} aria-label="Kapat">✕</button></div>
        <p className="muted small">
          Açık vaka: <strong>{base.id} · v{base.version}</strong>{isOverride && ' (güncellenmiş)'}. Yeni veri yüklendiğinde soruşturman kaldığı yerden devam eder: açtığın deliller, sorular, bulduğun bağlantılar ve raporun korunur. Hatalı dosya hiçbir şeyi değiştirmez.
        </p>
        <div className="row gap">
          <button className="primary" onClick={() => fileRef.current?.click()}>Dosya seç…</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
          {SAMPLES.map((s) => <button key={s.file} disabled={busy} onClick={() => loadSample(s.file)}>{s.label}</button>)}
        </div>
        <details>
          <summary className="muted small">JSON'u yapıştır</summary>
          <textarea className="json-input" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder='{"schema":"wkta-case-update/1","caseId":"case-001","version":2,"upsert":{...}}' />
          <button disabled={!text.trim()} onClick={() => run(text)}>Yükle</button>
        </details>

        {result && (result.ok ? (
          <div className="result link">
            <strong>✅ v{result.summary.fromVersion} → v{result.summary.toVersion} yüklendi</strong>
            {result.summary.notes && <p>{result.summary.notes}</p>}
            <ul className="diff">
              {list('Yeni delil', result.summary.added.evidence)}
              {list('Güncellenen delil', result.summary.updated.evidence)}
              {list('Yeni soru', result.summary.added.dialogues)}
              {list('Yeni çıkarım', result.summary.added.deductions)}
              {list('Yeni şüpheli', result.summary.added.suspects)}
              {list('Kaldırılan delil', result.summary.removed.evidence)}
              {result.summary.timelineAdded > 0 && <li><strong>Zaman çizelgesi:</strong> +{result.summary.timelineAdded} olay</li>}
            </ul>
            <p className="small">💾 {result.kept}</p>
          </div>
        ) : (
          <div className="result contra">
            <strong>✖ Güncelleme reddedildi, oyun değişmedi</strong>
            <ul className="diff">{result.errors.slice(0, 12).map((e, i) => <li key={i}>{e}</li>)}</ul>
            {result.errors.length > 12 && <small>…ve {result.errors.length - 12} hata daha</small>}
          </div>
        ))}

        <div className="row between">
          <button onClick={download}>Mevcut vakayı JSON indir</button>
          {isOverride && <button className="danger-btn" onClick={() => { onRevert(); setResult(null); }}>Orijinal vakaya dön (v1)</button>}
        </div>
      </div>
    </div>
  );
}
