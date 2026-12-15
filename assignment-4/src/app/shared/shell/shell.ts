import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { AuthService } from '../../core/auth.service';

// App layout: top bar + the routed page
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule, MatButtonModule, MatMenuModule],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  auth = inject(AuthService);

  // navigation links depend on the role
  links = computed(() =>
    this.auth.isAdmin()
      ? [
          { path: '/admin', label: 'Overview' },
          { path: '/admin/requests', label: 'Requests' },
        ]
      : [{ path: '/dashboard', label: 'My requests' }]
  );

  initials = computed(() =>
    (this.auth.user()?.name ?? '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  );
}
