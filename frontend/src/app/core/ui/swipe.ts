import { DestroyRef, Directive, ElementRef, inject, input, output } from '@angular/core';

export type SwipeDirection = 'left' | 'right';

const AXIS_LOCK_PX = 10;

@Directive({
  selector: '[appSwipe]',
  host: {
    '[style.touch-action]': '"pan-y"',
    '(pointerdown)': 'down($event)',
    '(pointermove)': 'move($event)',
    '(pointerup)': 'up($event)',
    '(pointercancel)': 'reset(true)',
  },
})
export class Swipe {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly swipeThresholdPx = input(48);
  readonly swipeThresholdRatio = input(0);
  readonly swipeMove = output<number>();
  readonly swipe = output<SwipeDirection>();
  readonly swipeCancel = output<void>();

  private start: { x: number; y: number; id: number } | null = null;
  private axis: 'x' | 'y' | null = null;
  private dragged = false;

  constructor() {
    // Capture phase, so a drag that ends over a button inside never also counts as a tap on it.
    const swallowClick = (e: MouseEvent) => {
      if (!this.dragged) return;
      this.dragged = false;
      e.stopPropagation();
      e.preventDefault();
    };
    this.el.addEventListener('click', swallowClick, true);
    inject(DestroyRef).onDestroy(() => this.el.removeEventListener('click', swallowClick, true));
  }

  protected down(e: PointerEvent): void {
    if (e.button !== 0) return;
    this.start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    this.axis = null;
    this.dragged = false;
  }

  protected move(e: PointerEvent): void {
    if (!this.start || e.pointerId !== this.start.id) return;
    const dx = e.clientX - this.start.x;
    const dy = e.clientY - this.start.y;
    if (!this.axis) {
      if (Math.abs(dx) < AXIS_LOCK_PX && Math.abs(dy) < AXIS_LOCK_PX) return;
      this.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (this.axis === 'x') this.el.setPointerCapture?.(e.pointerId);
    }
    if (this.axis !== 'x') return;
    this.dragged = true;
    this.swipeMove.emit(dx);
  }

  protected up(e: PointerEvent): void {
    if (!this.start || e.pointerId !== this.start.id) return;
    if (this.axis === 'x') {
      const dx = e.clientX - this.start.x;
      const ratio = this.swipeThresholdRatio();
      const threshold = ratio > 0 ? this.el.offsetWidth * ratio : this.swipeThresholdPx();
      if (threshold > 0 && dx <= -threshold) this.swipe.emit('left');
      else if (threshold > 0 && dx >= threshold) this.swipe.emit('right');
      else this.swipeCancel.emit();
    }
    this.reset(false);
  }

  protected reset(cancelled: boolean): void {
    if (cancelled && this.axis === 'x') this.swipeCancel.emit();
    this.start = null;
    this.axis = null;
  }
}
