import { useLayoutEffect, useRef, useState } from 'react';
import type { GameApi } from '../App';
import { VOID_TEXT, voidReason, availableEvidence, deductionInvalid, deductionSuspicious, findDeduction, isAvailable, pairKey } from '../engine/state';
import { CATEGORY, StatusBadge, fmtTime } from './common';
import { ExpiryChip } from './Vault';
import { independence, originLabel } from '../crisis/wk4';
import type { Case } from '../engine/types';

export function Board({ api }: { api: GameApi }) {
  const { c, p, flags, update, unlock, toast } = api;
  const [sel, setSel] = useState<string[]>([]);
  const [last, setLast] = useState<{ ok: boolean; text: string; title?: string; kind?: string; dId?: string } | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const ev = availableEvidence(c, p).sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const found = c.deductions.filter((d) => p.deductions.includes(d.id));
  const reachable = c.deductions.filter((d) => !p.deductions.includes(d.id) && d.evidenceIds.every((id) => isAvailable(c.evidence.find((e) => e.id === id)!, p)));

  const pinsRef = useRef<HTMLDivElement>(null);
  // Kırmızı ip: bulunan çıkarımlar ve seçili çift panoda iple bağlanır
  const strings = [
    ...found.map((d) => ({ a: d.evidenceIds[0], b: d.evidenceIds[1], kind: deductionInvalid(c, d) ? 'void' : d.kind })),
    ...(sel.length === 2 ? [{ a: sel[0], b: sel[1], kind: 'pending' }] : []),
  ];
  const pick = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 2 ? [s[1], id] : [...s, id]));

  const combine = (a: string, b: string) => {
    if (a === b) return;
    const d = findDeduction(c, a, b);
    const k = pairKey(a, b);
    if (d) {
      if (p.deductions.includes(d.id)) { setLast({ ok: true, title: d.title, text: 'Bu bağlantıyı zaten buldun.', kind: d.kind, dId: d.id }); }
      else {
        update((x) => ({ ...x, deductions: [...x.deductions, d.id] }));
        unlock(d.unlocks, 'pano çıkarımı');
        toast(`${d.kind === 'contradiction' ? '⚡ Çelişki' : '🔗 Bağlantı'} bulundu: ${d.title}`, 'success');
        setLast({ ok: true, title: d.title, text: d.finding, kind: d.kind, dId: d.id });
      }
    } else {
      const ind = independence(c, [a, b]);
      if (c.independenceCheck && ind.sameSource) {
        if (!p.failedPairs.includes(k)) update((x) => ({ ...x, failedPairs: [...x.failedPairs, k] }));
        setLast({ ok: false, text: `Bu iki delil aynı kaynaktan geliyor (${originLabel(c, ind.origins[0])}). Biri diğerini bağımsız olarak doğrulamaz.` });
        setSel([]);
        return;
      }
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
          <div className="pins" ref={pinsRef}>
            <RedStrings box={pinsRef} pairs={strings} />
            {ev.map((e) => (
              <button
                key={e.id}
                data-id={e.id}
                className={`pin ${e.status ?? ''} ${sel.includes(e.id) ? 'selected' : ''} ${dragId && dragId !== e.id ? 'droppable' : ''}`}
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
                <span className="row gap-sm"><StatusBadge e={e} compact /><ExpiryChip api={api} e={e} /></span>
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
                {(() => {
                  const d = last.dId ? c.deductions.find((x) => x.id === last.dId) : undefined;
                  const w = !d ? undefined : deductionInvalid(c, d)
                    ? `${VOID_TEXT[voidReason(c, d)!]}. Bu çıkarım final raporunda kanıt sayılmaz.`
                    : deductionSuspicious(c, d) ? '⚠️ Şüpheli (doğrulanmamış) bir delile dayanıyor; bağımsız bir kayıtla destekle.' : undefined;
                  return <>
                    {w && <p className="warn-text">{w}</p>}
                    {d && <Independence c={c} ids={d.evidenceIds} />}
                  </>;
                })()}
              </div>
            )}
            <small className="muted">Açık delillerle bulunabilecek {reachable.length} bağlantı daha var.</small>
          </div>
          <div className="card">
            <h3>Bulunanlar</h3>
            {found.length === 0 && <p className="muted">Henüz bağlantı yok.</p>}
            <ul className="findings">
              {found.map((d) => (
                <li key={d.id} className={`${d.kind} ${voidReason(c, d) ?? ''}`}>
                  {voidReason(c, d) && <span className={`status-badge ${voidReason(c, d)}`}>{VOID_TEXT[voidReason(c, d)!]}</span>}
                  {deductionSuspicious(c, d) && <span className="status-badge suspicious">? Doğrulanmamış delil içeriyor</span>}
                  <strong>{d.kind === 'contradiction' ? '⚡' : '🔗'} {d.title}</strong>
                  <p>{d.finding}</p>
                  <Independence c={c} ids={d.evidenceIds} />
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

function Independence({ c, ids }: { c: Case; ids: string[] }) {
  if (!c.independenceCheck) return null;
  const ind = independence(c, ids);
  return (
    <div className={`indep ${ind.sameSource ? 'same' : 'ok'}`}>
      {ind.sameSource
        ? <>⚠️ Aynı kaynak: iki delil de "{originLabel(c, ind.origins[0])}" kaynaklı. Bağımsız doğrulama: <strong>{ind.count}</strong>. Bu çıkarım şüpheliyi aklamaz ya da suçlamaz.</>
        : <>🔍 Bağımsız doğrulama: <strong>{ind.count}</strong> kaynak ({ind.origins.map((o) => originLabel(c, o)).join(', ')})</>}
    </div>
  );
}

type StringPair = { a: string; b: string; kind: string };
function RedStrings({ box, pairs }: { box: React.RefObject<HTMLDivElement | null>; pairs: StringPair[] }) {
  const [lines, setLines] = useState<{ x1: number; y1: number; x2: number; y2: number; kind: string; key: string }[]>([]);
  const sig = pairs.map((p) => `${p.a}-${p.b}-${p.kind}`).join('|');
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const at = (id: string) => {
        const pin = el.querySelector<HTMLElement>(`[data-id="${id}"]`);
        if (!pin) return null;
        const p = pin.getBoundingClientRect();
        return { x: p.left - r.left + p.width / 2, y: p.top - r.top + 11 };
      };
      setLines(pairs.flatMap((p, i) => {
        const a = at(p.a); const b = at(p.b);
        return a && b ? [{ x1: a.x, y1: a.y, x2: b.x, y2: b.y, kind: p.kind, key: `${i}-${p.a}-${p.b}` }] : [];
      }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, box]);
  return (
    <svg className="strings" aria-hidden="true">
      {lines.map((l) => {
        const sag = Math.min(40, Math.hypot(l.x2 - l.x1, l.y2 - l.y1) / 6);
        const mx = (l.x1 + l.x2) / 2; const my = (l.y1 + l.y2) / 2 + sag;
        return <path key={l.key} className={`string ${l.kind}`} d={`M${l.x1},${l.y1} Q${mx},${my} ${l.x2},${l.y2}`} />;
      })}
    </svg>
  );
}
