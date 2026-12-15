import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AsyncPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RequestService } from '../../core/request.service';
import { Person, RequestUpdate, STATUSES, ServiceRequest, Status } from '../../core/models';
import { findBuilding } from '../../shared/campus-map/campus';
import { CampusMap } from '../../shared/campus-map/campus-map';
import { PriorityBadge, StatusChip } from '../../shared/status-chip';
import { TimeAgoPipe } from '../../shared/time-ago.pipe';

@Component({
  selector: 'app-admin-requests',
  imports: [
    AsyncPipe, DatePipe, FormsModule, RouterLink, MatIconModule, MatButtonModule, MatSelectModule, MatFormFieldModule,
    MatMenuModule, MatTooltipModule, MatProgressBarModule, CampusMap, StatusChip, PriorityBadge, TimeAgoPipe,
  ],
  templateUrl: './admin-requests.html',
  styleUrl: './admin-requests.scss',
})
export class AdminRequests implements OnInit {
  private api = inject(RequestService);
  private snack = inject(MatSnackBar);

  categories$ = this.api.getCategories();
  statuses = STATUSES;
  requests = signal<ServiceRequest[]>([]);
  admins = signal<Person[]>([]);
  loading = signal(false);

  // filters: category + status are sent to the API, search is done in the browser
  category = '';
  status = '';
  search = signal('');
  building = signal(''); // clicked on the 3D campus

  shown = computed(() => {
    const text = this.search().toLowerCase();
    return this.requests().filter(
      (r) =>
        (!this.building() || findBuilding(r.location).name === this.building()) &&
        [r.title, r.requestId, r.requester.name].some((v) => v.toLowerCase().includes(text))
    );
  });

  ngOnInit(): void {
    this.load();
    this.api.getAdmins().subscribe((list) => this.admins.set(list));
  }

  load(): void {
    this.loading.set(true);
    this.api.getRequests({ category: this.category, status: this.status }).subscribe((list) => {
      this.requests.set(list);
      this.loading.set(false);
    });
  }

  setStatus(s: string): void {
    this.status = this.status === s ? '' : s; // click again to clear
    this.load();
  }

  clearFilters(): void {
    this.category = '';
    this.status = '';
    this.search.set('');
    this.building.set('');
    this.load();
  }

  next(r: ServiceRequest): Status | undefined {
    return STATUSES[STATUSES.indexOf(r.status) + 1];
  }

  // quick actions from the row menu
  update(r: ServiceRequest, changes: RequestUpdate): void {
    this.api.updateRequest(r._id, changes).subscribe({
      next: (updated) => {
        this.requests.update((list) => list.map((x) => (x._id === updated._id ? updated : x)));
        this.snack.open(`${updated.requestId} updated: ${updated.status}`, 'OK', { duration: 3000 });
      },
      error: (err: HttpErrorResponse) => this.snack.open(err.error?.message ?? 'Update failed', 'Close', { duration: 5000 }),
    });
  }
}
