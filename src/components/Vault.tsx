import type { GameApi } from '../App';
import type { Evidence } from '../engine/types';
import { VAULT_SIZE, deadlineOf, fmtLeft } from '../crisis/crisis2';

// Kriz 2: süre sayacı + kasaya al düğmesi (arşiv kartı ve pano için)
export function ExpiryChip({ api, e, withButton }: { api: GameApi; e: Evidence; withButton?: boolean }) {
  const { p, now, ttl } = api;
  if (!api.flags.crisis2 || !e.ttl || e.status === 'invalid') return null;
  const vaulted = p.vault?.includes(e.id);
  const dl = deadlineOf(e.id, p, ttl);
  const left = dl == null ? null : dl - now;
  const full = (p.vault?.length ?? 0) >= VAULT_SIZE;
  const toggle = (ev: React.MouseEvent) => {
    ev.stopPropagation();
    api.update((x) => ({ ...x, vault: vaulted ? (x.vault ?? []).filter((id) => id !== e.id) : [...(x.vault ?? []), e.id] }));
    api.toast(vaulted ? `"${e.title}" kasadan çıkarıldı; süresi yeniden işliyor.` : `🔒 "${e.title}" kasaya alındı, geçerli kalacak.`, vaulted ? 'warn' : 'success');
  };
  return (
    <span className="expiry">
      {vaulted ? <span className="chip-vault">🔒 Kasada</span>
        : e.status === 'archived' ? <span className="chip-expired">📦 Süresi doldu</span>
        : left != null && <span className={`chip-timer ${left < 30_000 ? 'urgent' : ''}`}>⏳ {fmtLeft(left)}</span>}
      {withButton && e.status !== 'archived' && (
        <button className="small" onClick={toggle} disabled={!vaulted && full} title={!vaulted && full ? 'Kasa dolu' : undefined}>
          {vaulted ? 'Kasadan çıkar' : full ? 'Kasa dolu' : '🔒 Kasaya al'}
        </button>
      )}
    </span>
  );
}

export function VaultPanel({ api }: { api: GameApi }) {
  const { c, p, ttl } = api;
  if (!api.flags.crisis2) return null;
  const vault = (p.vault ?? []).map((id) => c.evidence.find((e) => e.id === id)).filter(Boolean) as Evidence[];
  const expiring = c.evidence.filter((e) => e.ttl && (!e.locked || p.unlocked.includes(e.id)));
  const archived = expiring.filter((e) => e.status === 'archived');
  return (
    <div className="card vault">
      <div className="row between">
        <h3>🔐 Kanıt Kasası <span className="muted">{vault.length}/{VAULT_SIZE}</span></h3>
        <small className="muted">Geçerlilik süresi: {ttl} dk temel · {expiring.length} süreli delil · {archived.length} arşivlendi</small>
      </div>
      <p className="muted small">
        Bazı dijital deliller (Slack, ekran kaydı, VPN ve izleme logları) bulunduktan bir süre sonra saklama süresi dolduğu için geçerliliğini yitirir ve arşivlenir.
        Kasaya aldığın en fazla {VAULT_SIZE} delil geçerli kalır. Süresiz deliller her zaman geçerli olduğu için vaka her durumda çözülebilir.
      </p>
      <div className="vault-slots">
        {Array.from({ length: VAULT_SIZE }).map((_, i) => (
          <div key={i} className={`vault-slot ${vault[i] ? 'filled' : ''}`}>
            {vault[i] ? <><strong>{vault[i].title}</strong><ExpiryChip api={api} e={vault[i]} withButton /></> : <span className="muted">Boş yuva</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
