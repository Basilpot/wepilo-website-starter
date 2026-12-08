import { GiftIcon } from '@pikaicons/core-free';

/**
 * A gift box pops up where the visitor clicked and is thrown in an arc to the enquiry
 * button (any visible [data-enquiry-target]), or to the top right corner when none is on
 * screen. The target gives a small bump when it lands. Skipped for reduced motion.
 */
type Node = [string, Record<string, string>];

const svg = () => {
  const paths = (GiftIcon as unknown as Node[])
    .map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}="${v}"`).join(' ')}/>`)
    .join('');
  return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">${paths}</svg>`;
};

function target(): { el: HTMLElement | null; x: number; y: number } {
  for (const el of document.querySelectorAll<HTMLElement>('[data-enquiry-target]')) {
    const r = el.getBoundingClientRect();
    if (r.width && r.height && r.bottom > 0 && r.top < innerHeight && getComputedStyle(el).visibility !== 'hidden') {
      return { el, x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
  }
  return { el: null, x: innerWidth - 36, y: 36 };
}

export function flyGift(from: Element) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const start = from.getBoundingClientRect();
  const x0 = start.left + Math.min(start.width, 160) / 2;
  const y0 = start.top + start.height / 2;
  const { el: to, x: x1, y: y1 } = target();

  const box = document.createElement('div');
  box.innerHTML = svg();
  box.setAttribute('aria-hidden', 'true');
  Object.assign(box.style, {
    position: 'fixed',
    left: `${x0 - 22}px`,
    top: `${y0 - 22}px`,
    width: '44px',
    height: '44px',
    display: 'grid',
    placeItems: 'center',
    borderRadius: '9999px',
    background: 'var(--color-primary, #3b6ef0)',
    color: '#fff',
    boxShadow: '0 10px 24px -8px rgb(27 23 18 / 0.45)',
    zIndex: '100',
    pointerEvents: 'none',
  });
  document.body.appendChild(box);

  const dx = x1 - x0;
  const dy = y1 - y0;
  // Up first, then an arc to the target: the middle point rises above both ends.
  const lift = Math.min(y0, y1) - y0 - 90;
  const pop = box.animate(
    [
      { transform: 'translate(0, 12px) scale(0.2) rotate(-20deg)', opacity: 0 },
      { transform: 'translate(0, -18px) scale(1.15) rotate(8deg)', opacity: 1, offset: 0.7 },
      { transform: 'translate(0, -14px) scale(1) rotate(0deg)', opacity: 1 },
    ],
    { duration: 320, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'forwards' },
  );
  pop.finished.then(() => {
    const fly = box.animate(
      [
        { transform: 'translate(0, -14px) scale(1) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx * 0.5}px, ${lift}px) scale(0.85) rotate(160deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.35) rotate(340deg)`, opacity: 0.2 },
      ],
      { duration: 650, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards' },
    );
    fly.finished.then(() => {
      box.remove();
      to?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
    });
  });
}
