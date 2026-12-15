import { Component, effect, input, signal } from '@angular/core';

// Counts from 0 to a number:  <app-count-up [to]="9" />
@Component({ selector: 'app-count-up', template: `{{ shown() }}` })
export class CountUp {
  to = input.required<number>();
  shown = signal(0);

  constructor() {
    effect((onCleanup) => {
      const end = this.to();
      let step = 0;
      const timer = setInterval(() => {
        step++;
        this.shown.set(Math.round(end * (1 - Math.pow(1 - step / 30, 3)))); // fast first, then slower
        if (step === 30) clearInterval(timer);
      }, 30);
      onCleanup(() => clearInterval(timer));
    });
  }
}
