// Çekim modu görsel efektleri: spot ışığı, sanal imleç, tıklama dalgası. Yalnızca çekim modunda DOM'a eklenir.

let layer: HTMLDivElement | null = null;
let spot: HTMLDivElement | null = null;
let cursor: HTMLDivElement | null = null;
let target: HTMLElement | null = null;
let raf = 0;
let idle: ReturnType<typeof setTimeout> | undefined;

function ensure() {
  if (layer && document.body.contains(layer)) return;
  layer = document.createElement('div');
  layer.className = 'director-fx';
  spot = document.createElement('div');
  spot.className = 'director-spot';
  cursor = document.createElement('div');
  cursor.className = 'director-cursor';
  cursor.style.left = `${window.innerWidth / 2}px`;
  cursor.style.top = `${window.innerHeight / 2}px`;
  layer.append(spot, cursor);
  document.body.append(layer);
}

function track() {
  if (spot && target && document.body.contains(target)) {
    const r = target.getBoundingClientRect();
    const pad = 8;
    spot.style.left = `${r.left - pad}px`;
    spot.style.top = `${r.top - pad}px`;
    spot.style.width = `${r.width + pad * 2}px`;
    spot.style.height = `${r.height + pad * 2}px`;
  }
  raf = requestAnimationFrame(track);
}

/** spot ışığını öğeye taşır; bir süre yeni hedef gelmezse karartma kalkar */
export function spotOn(el: HTMLElement, holdMs = 1400) {
  ensure();
  target = el;
  spot!.classList.add('on');
  if (!raf) raf = requestAnimationFrame(track);
  clearTimeout(idle);
  idle = setTimeout(() => spot?.classList.remove('on'), holdMs);
}

/** sanal imleci öğenin ortasına kaydırır */
export function cursorTo(el: HTMLElement) {
  ensure();
  const r = el.getBoundingClientRect();
  const x = r.left + Math.min(r.width / 2, 60);
  const y = r.top + r.height / 2;
  cursor!.style.left = `${x}px`;
  cursor!.style.top = `${y}px`;
  cursor!.classList.add('on');
}

/** tıklama noktasında halka dalgası */
export function ripple(el: HTMLElement) {
  ensure();
  const r = el.getBoundingClientRect();
  const d = document.createElement('div');
  d.className = 'director-ripple';
  d.style.left = `${r.left + Math.min(r.width / 2, 60)}px`;
  d.style.top = `${r.top + r.height / 2}px`;
  layer!.append(d);
  cursor?.classList.add('press');
  setTimeout(() => cursor?.classList.remove('press'), 180);
  setTimeout(() => d.remove(), 700);
}

export function fxClear() {
  cancelAnimationFrame(raf); raf = 0;
  clearTimeout(idle);
  target = null;
  layer?.remove(); layer = spot = cursor = null;
}
