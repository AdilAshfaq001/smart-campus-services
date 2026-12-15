import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthService } from '../../core/auth.service';
import { RequestService } from '../../core/request.service';
import { STATUSES, ServiceRequest, Status } from '../../core/models';
import { findBuilding } from '../../shared/campus-map/campus';
import { CampusMap } from '../../shared/campus-map/campus-map';
import { StatusChip, WorkflowBar } from '../../shared/status-chip';
import { TimeAgoPipe } from '../../shared/time-ago.pipe';

@Component({
  selector: 'app-student-dashboard',
  imports: [FormsModule, RouterLink, MatIconModule, MatButtonModule, MatProgressBarModule, CampusMap, StatusChip, WorkflowBar, TimeAgoPipe],
  templateUrl: './student-dashboard.html',
  styleUrl: './student-dashboard.scss',
})
export class StudentDashboard implements OnInit {
  auth = inject(AuthService);
  private api = inject(RequestService);

  requests = signal<ServiceRequest[]>([]);
  loading = signal(true);

  // filters (bound to the template with two-way binding)
  search = signal('');
  statusFilter = signal<Status | 'All'>('All');
  statuses = STATUSES;
  tabs: (Status | 'All')[] = ['All', ...STATUSES];

  firstName = computed(() => this.auth.user()?.name.split(' ')[0]);

  // how many requests have one of these statuses
  count = (statuses: Status[]) => this.requests().filter((r) => statuses.includes(r.status)).length;
  open = computed(() => this.requests().filter((r) => r.status !== 'Resolved' && r.status !== 'Closed'));

  // list after applying status tab + search box
  filtered = computed(() => {
    const text = this.search().toLowerCase();
    return this.requests().filter(
      (r) =>
        (this.statusFilter() === 'All' || r.status === this.statusFilter()) &&
        [r.title, r.requestId, findBuilding(r.location).name].some((v) => v.toLowerCase().includes(text))
    );
  });

  // the open request that was updated most recently (shown at the top)
  latest = computed(() => [...this.open()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]);

  // click on a building: list the requests from that building
  showBuilding(name: string): void {
    this.statusFilter.set('All');
    this.search.set(this.search() === name ? '' : name);
  }

  ngOnInit(): void {
    this.api.getRequests().subscribe({
      next: (list) => {
        this.requests.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
