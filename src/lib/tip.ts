/** Etiqueta que sigue al puntero sobre cualquier elemento con `data-tip`. */
export function followTip(root: HTMLElement, tip: HTMLElement) {
  root.addEventListener('pointermove', (e) => {
    const el = (e.target as Element).closest<SVGElement>('[data-tip]');
    tip.hidden = !el;
    if (!el) return;
    tip.textContent = el.dataset.tip!;
    const box = root.getBoundingClientRect();
    const left = Math.min(box.width - tip.offsetWidth - 4, e.clientX - box.left + 14);
    tip.style.left = `${Math.max(4, left)}px`;
    tip.style.top = `${e.clientY - box.top + 16}px`;
  });
  root.addEventListener('pointerleave', () => (tip.hidden = true));
}
