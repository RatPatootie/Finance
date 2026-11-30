import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { drag } from './gestures.testing';
import { Swipe, SwipeDirection } from './swipe';

@Component({
  imports: [Swipe],
  template: `
    <div
      appSwipe
      [swipeThresholdPx]="48"
      (swipe)="swipes.push($event)"
      (swipeMove)="moves.push($event)"
      (swipeCancel)="cancels.set(cancels() + 1)"
    >
      <button type="button" (click)="clicks.set(clicks() + 1)">tap</button>
    </div>
  `,
})
class Host {
  swipes: SwipeDirection[] = [];
  moves: number[] = [];
  cancels = signal(0);
  clicks = signal(0);
}

describe('appSwipe', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = (fixture.nativeElement as HTMLElement).querySelector('div')!;
    return { host: fixture.componentInstance, el, button: el.querySelector('button')! };
  }

  it('emits left and right past the threshold, with moves along the way', () => {
    const { host, el } = setup();
    drag(el, -80);
    drag(el, 80);
    expect(host.swipes).toEqual(['left', 'right']);
    expect(host.moves.length).toBeGreaterThan(2);
  });

  it('a short drag is cancelled', () => {
    const { host, el } = setup();
    drag(el, -30);
    expect(host.swipes).toEqual([]);
    expect(host.cancels()).toBe(1);
  });

  it('a mostly vertical drag is left to the page', () => {
    const { host, el } = setup();
    drag(el, -60, 120);
    expect(host.swipes).toEqual([]);
    expect(host.moves).toEqual([]);
  });

  it('a click right after a drag is swallowed; a plain tap still clicks', () => {
    const { host, el, button } = setup();
    drag(el, -80);
    button.click();
    expect(host.clicks()).toBe(0);
    button.click();
    expect(host.clicks()).toBe(1);
  });

  it('pans vertically natively', () => {
    const { el } = setup();
    expect(el.style.touchAction).toBe('pan-y');
  });
});
