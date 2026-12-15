import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthService } from '../../core/auth.service';
import { RequestService } from '../../core/request.service';
import { PRIORITIES, Person, Priority, RequestUpdate, STATUSES, ServiceRequest, statusClass } from '../../core/models';
import { findBuilding } from '../../shared/campus-map/campus';
import { CampusMap } from '../../shared/campus-map/campus-map';
import { PriorityBadge, StatusChip } from '../../shared/status-chip';

@Component({
  selector: 'app-request-detail',
  imports: [
    DatePipe, FormsModule, RouterLink, MatIconModule, MatButtonModule, MatSelectModule, MatFormFieldModule,
    MatInputModule, MatProgressBarModule, CampusMap, StatusChip, PriorityBadge,
  ],
  templateUrl: './request-detail.html',
  styleUrl: './request-detail.scss',
})
export class RequestDetail implements OnInit {
  id = input.required<string>(); // comes from the route /requests/:id

  auth = inject(AuthService);
  private api = inject(RequestService);
  private router = inject(Router);
  private snack = inject(MatSnackBar);

  request = signal<ServiceRequest | null>(null);
  admins = signal<Person[]>([]);
  error = signal('');
  busy = signal(false);

  // admin form fields
  assignee = '';
  note = '';
  priorities = PRIORITIES;

  steps = STATUSES;
  color = statusClass;

  building = computed(() => findBuilding(this.request()?.location ?? '').name);
  currentStep = computed(() => STATUSES.indexOf(this.request()?.status ?? 'Submitted'));
  nextStatus = computed(() => STATUSES[this.currentStep() + 1]); // undefined when Closed

  ngOnInit(): void {
    this.load();
    if (this.auth.isAdmin()) {
      this.api.getAdmins().subscribe((list) => this.admins.set(list));
    }
  }

  load(): void {
    this.api.getRequest(this.id()).subscribe({
      next: (r) => {
        this.request.set(r);
        this.assignee = r.assignedTo?._id ?? '';
      },
      error: (err: HttpErrorResponse) => this.error.set(err.error?.message ?? 'Request not found'),
    });
  }

  // date on which a workflow step happened (from the history)
  stepDate(status: string): string | undefined {
    return this.request()?.history.find((h) => h.status === status)?.date;
  }

  // ----- Admin actions (all use PUT /api/requests/:id) -----
  assign(): void {
    this.save({ assignedTo: this.assignee, note: this.note || 'Assigned to service team' }, 'Request assigned');
  }

  advance(): void {
    this.save({ status: this.nextStatus(), note: this.note }, `Status changed to ${this.nextStatus()}`);
  }

  setPriority(priority: Priority): void {
    this.save({ priority }, `Priority set to ${priority}`);
  }

  private save(changes: RequestUpdate, message: string): void {
    this.busy.set(true);
    this.api.updateRequest(this.id(), changes).subscribe({
      next: (r) => {
        this.request.set(r);
        this.note = '';
        this.busy.set(false);
        this.snack.open(message, 'OK', { duration: 3000 });
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.snack.open(err.error?.message ?? 'Update failed', 'Close', { duration: 5000 });
      },
    });
  }

  remove(): void {
    if (!confirm(`Delete ${this.request()?.requestId}? This cannot be undone.`)) return;
    this.api.deleteRequest(this.id()).subscribe((res) => {
      this.snack.open(res.message, 'OK', { duration: 3000 });
      this.router.navigate(['/admin/requests']);
    });
  }
}
