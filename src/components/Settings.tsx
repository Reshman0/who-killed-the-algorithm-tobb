import { useState } from 'react';
import { FLAG_LABELS, type Flags } from '../config/flags';
import { TTL_OPTIONS, setTtlMinutes } from '../crisis/crisis2';
import { getGeminiKey, getGeminiModel, setGeminiKey, setGeminiModel } from '../ai/gemini';

interface Props { flags: Flags; setFlags: (f: Flags) => void; onClose: () => void; onReset: () => void; onCrisis1?: () => void; onCaseUpdate?: () => void; onCrisis3?: () => void; ttl?: number; onTtl?: (m: number) => void }

export function Settings({ flags, setFlags, onClose, onReset, onCrisis1, onCaseUpdate, onCrisis3, ttl, onTtl }: Props) {
  const [key, setKey] = useState(getGeminiKey());
  const [model, setModel] = useState(getGeminiModel());
  const save = () => { setGeminiKey(key); setGeminiModel(model); onClose(); };
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Ayarlar">
        <div className="row between"><h2>Ayarlar</h2><button className="icon-btn" onClick={onClose} aria-label="Kapat">✕</button></div>
        <h3>Özellik bayrakları</h3>
        <p className="muted small">Kriz gereksinimleri bayrak arkasında; kapatınca ana akış eski hâline döner. URL ile de açılır: <code>?flags=crisis2</code>, <code>?ai=off</code></p>
        <div className="flags">
          {(Object.keys(flags) as (keyof Flags)[]).map((k) => (
            <label key={k} className="flag">
              <input type="checkbox" checked={flags[k]} onChange={() => setFlags({ ...flags, [k]: !flags[k] })} />
              <span>{FLAG_LABELS[k]}</span>
            </label>
          ))}
        </div>
        {ttl != null && onTtl && (
          <label className="field">⏳ Delil geçerlilik süresi (Kriz 2, temel süre)
            <select value={ttl} onChange={(e) => { const m = Number(e.target.value); setTtlMinutes(m); onTtl(m); }}>
              {TTL_OPTIONS.map((m) => <option key={m} value={m}>{m} dakika{m <= 2 ? ' (jüri demo)' : ''}</option>)}
            </select>
            <small>Süreli deliller bu sürenin 1–2 katı içinde dolar. URL ile: <code>?ttl=1</code></small>
          </label>
        )}
        {onCaseUpdate && <button onClick={onCaseUpdate}>📥 Vaka güncellemesi yükle (JSON)</button>}
        {onCrisis3 && <button onClick={onCrisis3}>🚨 Kriz 3'ü şimdi tetikle: tanık ifadesini geri çeksin (demo)</button>}
        {onCrisis1 && (
          <button onClick={onCrisis1}>🚨 Kriz 1'i şimdi tetikle (demo)</button>
        )}
        <h3>Gemini</h3>
        <p className="muted small">Gemini yalnızca şüpheli repliklerine üslup katar. Cevapta vaka dosyasında olmayan bir saat, sayı ya da kimlik çıkarsa statik cevaba düşülür.</p>
        <label className="field">API anahtarı<input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="AIza... ya da AQ...." /></label>
        <p className="muted small">Anahtarı <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">aistudio.google.com/apikey</a> adresinden ücretsiz al. Yalnızca bu tarayıcıda saklanır, hiçbir sunucuya kaydedilmez.</p>
        <label className="field">Model<input value={model} onChange={(e) => setModel(e.target.value)} /></label>
        <div className="row between">
          <button className="danger-btn" onClick={onReset}>İlerlemeyi sıfırla</button>
          <button className="primary" onClick={save}>Kaydet</button>
        </div>
      </div>
    </div>
  );
}
