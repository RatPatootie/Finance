export function pointer(type: string, x: number, y: number): Event {
  return Object.assign(new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0 }), { pointerId: 1 });
}

export function drag(el: Element, dx: number, dy = 0, steps = 4): void {
  el.dispatchEvent(pointer('pointerdown', 100, 100));
  for (let i = 1; i <= steps; i++) el.dispatchEvent(pointer('pointermove', 100 + (dx * i) / steps, 100 + (dy * i) / steps));
  el.dispatchEvent(pointer('pointerup', 100 + dx, 100 + dy));
}
