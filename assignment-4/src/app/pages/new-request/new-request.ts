import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AsyncPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RequestService } from '../../core/request.service';
import { Category, PRIORITIES, Priority } from '../../core/models';
import { findBuilding } from '../../shared/campus-map/campus';
import { CampusMap } from '../../shared/campus-map/campus-map';
import { PriorityBadge, StatusChip } from '../../shared/status-chip';

@Component({
  selector: 'app-new-request',
  imports: [AsyncPipe, ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, CampusMap, StatusChip, PriorityBadge],
  templateUrl: './new-request.html',
  styleUrl: './new-request.scss',
})
export class NewRequestPage {
  private api = inject(RequestService);
  private router = inject(Router);
  private snack = inject(MatSnackBar);
  private fb = inject(FormBuilder);

  categories$ = this.api.getCategories(); // Observable, shown with the async pipe
  priorities = PRIORITIES;
  selectedCategory = signal<Category | null>(null);
  saving = signal(false);
  error = signal('');

  form = this.fb.nonNullable.group({
    category: ['', Validators.required],
    title: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(100)]],
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(1000)]],
    location: [''],
    priority: ['Medium' as Priority],
  });

  // the building that matches the typed location: the camera flies there
  location = toSignal(this.form.controls.location.valueChanges, { initialValue: '' });
  building = computed(() => (this.location() ? findBuilding(this.location()).name : ''));

  pickCategory(cat: Category): void {
    this.selectedCategory.set(cat);
    this.form.controls.category.setValue(cat._id);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.api.createRequest(this.form.getRawValue()).subscribe({
      next: (created) => {
        this.snack.open(`${created.requestId} submitted successfully`, 'OK', { duration: 3500 });
        this.router.navigate(['/requests', created._id]);
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set(err.error?.errors?.join(', ') ?? err.error?.message ?? 'Could not submit request');
      },
    });
  }
}
