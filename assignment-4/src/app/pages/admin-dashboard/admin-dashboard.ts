import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RequestService } from '../../core/request.service';
import { PRIORITIES, STATUSES, ServiceRequest, Stats, Status, statusClass } from '../../core/models';
import { findBuilding } from '../../shared/campus-map/campus';
import { CampusMap } from '../../shared/campus-map/campus-map';
import { CountUp } from '../../shared/count-up';
import { PriorityBadge, StatusChip } from '../../shared/status-chip';
import { TimeAgoPipe } from '../../shared/time-ago.pipe';

@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink, MatIconModule, MatTooltipModule, MatProgressBarModule, CampusMap, CountUp, StatusChip, PriorityBadge, TimeAgoPipe],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.scss',
})
export class AdminDashboard implements OnInit {
  private api = inject(RequestService);

  stats = signal<Stats | null>(null);
  requests = signal<ServiceRequest[]>([]);

  // helper: how many requests have this status / priority
  statusCount = (s: Status) => this.stats()?.byStatus.find((x) => x.status === s)?.count ?? 0;
  priorityCount = (p: string) => this.stats()?.byPriority.find((x) => x.priority === p)?.count ?? 0;

  unresolved = computed(() => this.statusCount('Submitted') + this.statusCount('Assigned') + this.statusCount('In Progress'));
  resolved = computed(() => this.statusCount('Resolved') + this.statusCount('Closed'));
  resolveRate = computed(() => (this.stats()?.total ? Math.round((this.resolved() / this.stats()!.total) * 100) : 0));

  // open requests for the 3D campus, and those in the clicked building
  open = computed(() => this.requests().filter((r) => r.status !== 'Resolved' && r.status !== 'Closed'));
  building = signal('');
  inBuilding = computed(() => this.open().filter((r) => findBuilding(r.location).name === this.building()));

  // requests that are submitted but nobody is working on yet
  needsAttention = computed(() => this.requests().filter((r) => r.status === 'Submitted'));
  active = computed(() => this.requests().filter((r) => r.status === 'Assigned' || r.status === 'In Progress'));

  // count and colour for every status (stacked bar + legend)
  statusRows = computed(() => STATUSES.map((s) => ({ status: s, count: this.statusCount(s), color: statusClass(s) })));

  maxCategory = computed(() => Math.max(1, ...(this.stats()?.byCategory.map((c) => c.total) ?? [])));
  priorities = PRIORITIES;
  maxPriority = computed(() => Math.max(1, ...PRIORITIES.map((p) => this.priorityCount(p))));

  ngOnInit(): void {
    // load statistics and the request list at the same time
    forkJoin({ stats: this.api.getStats(), requests: this.api.getRequests() }).subscribe(({ stats, requests }) => {
      this.stats.set(stats);
      this.requests.set(requests);
    });
  }
}
