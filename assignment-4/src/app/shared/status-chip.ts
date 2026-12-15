import { Component, computed, input } from '@angular/core';
import { PRIORITIES, Priority, STATUSES, Status, statusClass } from '../core/models';

// Coloured dot followed by the status name
@Component({
  selector: 'app-status-chip',
  template: `<span [class]="color()"><i></i>{{ status() }}</span>`,
  styles: `
    span { display: inline-flex; align-items: center; gap: 8px; font-weight: 500; white-space: nowrap; }
    i { width: 10px; height: 10px; border-radius: 50%; background: var(--c); }
  `,
})
export class StatusChip {
  status = input.required<Status>();
  color = computed(() => statusClass(this.status()));
}

// Priority name with four signal bars (Low = 1 bar ... Urgent = 4 red bars)
@Component({
  selector: 'app-priority',
  template: `<span class="prio" [class.urgent]="priority() === 'Urgent'">
    <span class="bars">@for (p of all; track p; let i = $index) { <b [class.on]="i <= level()"></b> }</span>{{ priority() }}
  </span>`,
  styles: `
    .prio { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }
    .bars { display: inline-flex; align-items: flex-end; gap: 2px; }
    b { width: 3px; border-radius: 1px; background: #3a4457; }
    b:nth-child(1) { height: 5px; } b:nth-child(2) { height: 8px; }
    b:nth-child(3) { height: 11px; } b:nth-child(4) { height: 14px; }
    .on { background: var(--ink); }
    .urgent .on { background: var(--danger); }
  `,
})
export class PriorityBadge {
  all = PRIORITIES;
  priority = input.required<Priority>();
  level = computed(() => PRIORITIES.indexOf(this.priority()));
}

// Five small segments showing how far a request is in the workflow
@Component({
  selector: 'app-workflow-bar',
  template: `<div [class]="color()">
    @for (s of steps; track s; let i = $index) { <span [class.on]="i <= current()"></span> }
  </div>`,
  styles: `
    div { display: flex; gap: 3px; }
    span { flex: 1; height: 6px; border-radius: 2px; background: #2a3345; }
    .on { background: var(--c); }
  `,
})
export class WorkflowBar {
  steps = STATUSES;
  status = input.required<Status>();
  current = computed(() => STATUSES.indexOf(this.status()));
  color = computed(() => statusClass(this.status()));
}
