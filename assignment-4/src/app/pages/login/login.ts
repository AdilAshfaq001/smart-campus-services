import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/auth.service';
import { Status } from '../../core/models';
import { CampusMap } from '../../shared/campus-map/campus-map';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, CampusMap],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  mode = signal<'login' | 'register'>('login');
  loading = signal(false);
  error = signal('');
  hidePassword = signal(true);

  // example requests shown on the campus before anyone signs in
  examples: { location: string; status: Status }[] = [
    { location: 'Block C', status: 'In Progress' },
    { location: 'Library', status: 'Submitted' },
    { location: 'Computer Labs', status: 'Assigned' },
    { location: 'Cafeteria', status: 'Resolved' },
  ];

  // Reactive form (name is only used when registering)
  form = this.fb.nonNullable.group({
    name: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  switchMode(): void {
    this.mode.set(this.mode() === 'login' ? 'register' : 'login');
    this.error.set('');
    const name = this.form.controls.name;
    name.setValidators(this.mode() === 'register' ? [Validators.required, Validators.minLength(3)] : []);
    name.updateValueAndValidity();
  }

  // Fill in one of the demo accounts created by the seed script
  useDemo(role: 'student' | 'admin'): void {
    this.form.patchValue(
      role === 'admin'
        ? { email: 'admin@campus.edu', password: 'admin123' }
        : { email: 'ali@campus.edu', password: 'student123' }
    );
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { name, email, password } = this.form.getRawValue();
    this.loading.set(true);
    this.error.set('');

    const request$ =
      this.mode() === 'login' ? this.auth.login(email, password) : this.auth.register(name, email, password);

    request$.subscribe({
      next: () => this.router.navigateByUrl(this.auth.homeUrl()),
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(err.error?.errors?.[0] ?? err.error?.message ?? 'Cannot reach the server. Is the API running?');
      },
    });
  }
}
