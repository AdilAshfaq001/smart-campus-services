import { Component, ElementRef, OnDestroy, afterNextRender, computed, effect, input, output, signal, viewChild, viewChildren } from '@angular/core';
import { STATUSES, STATUS_COLORS, Status } from '../../core/models';
import { BUILDINGS, findBuilding } from './campus';
import { CampusScene } from './campus-scene';

// 3D campus. Every building that has requests gets a light beam and a label.
// Usage: <app-campus-map [requests]="list" (pick)="open($event)" />
@Component({
  selector: 'app-campus-map',
  template: `
    <canvas #canvas aria-hidden="true"></canvas>
    @for (p of pins(); track p.building.name) {
      <button #pin type="button" class="pin" [class.active]="p.building.name === focus()" [style.--c]="p.color"
        [class.ready]="ready()" [class.small]="showAll()" [title]="p.building.name" (click)="pick.emit(p.building.name)">
        @if (p.count) { <b>{{ p.count }}</b> }<span>{{ p.building.name }}</span>
      </button>
    }
  `,
  styleUrl: './campus-map.scss',
  host: { '(window:resize)': 'scene?.resize()', '(window:pointermove)': 'move($event)' },
})
export class CampusMap implements OnDestroy {
  requests = input<{ location: string; status: Status }[]>([]);
  focus = input(''); // name of the building the camera flies to
  showAll = input(false); // label every building, also without requests
  shift = input(0); // moves the campus to the right, to leave room for text
  drop = input(0); // moves the campus down
  zoom = input(1); // smaller = further away
  pick = output<string>(); // name of the clicked building

  canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  pinElements = viewChildren<ElementRef<HTMLElement>>('pin');
  ready = signal(false);
  scene?: CampusScene;

  // buildings with their number of requests; the colour is the earliest status, so new requests stand out
  pins = computed(() =>
    BUILDINGS.map((building) => {
      const here = this.requests().filter((r) => findBuilding(r.location) === building);
      const first = STATUSES.find((s) => here.some((r) => r.status === s));
      return { building, count: here.length, color: first ? STATUS_COLORS[first] : '#5ab9fc' };
    }).filter((p) => p.count || this.showAll())
  );

  constructor() {
    afterNextRender(() => {
      try {
        this.scene = new CampusScene(this.canvas().nativeElement, this.shift(), this.drop(), this.zoom(), () => this.placePins());
        this.ready.set(true);
      } catch {
        console.warn('3D campus is off: this browser has no WebGL'); // the page still works without it
      }
    });
    // update the scene when an input changes
    effect(() => {
      if (!this.ready()) return;
      this.scene?.setBeams(this.pins().filter((p) => p.count || p.building.name === this.focus()));
      this.scene?.focus(BUILDINGS.find((b) => b.name === this.focus()) ?? null);
    });
  }

  // keeps each label above its building while the camera moves
  private placePins(): void {
    this.pins().forEach((p, i) => {
      const at = this.scene?.labelPosition(p.building);
      const element = this.pinElements()[i]?.nativeElement;
      if (at && element) element.style.translate = `${at.x}px ${at.y}px`;
    });
  }

  move(e: PointerEvent): void {
    this.scene?.point((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  }

  ngOnDestroy(): void {
    this.scene?.destroy();
  }
}
