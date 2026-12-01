import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
  RouterLink,
  RouterLinkActive,
} from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.html',
  styleUrl: './header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Header {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  // True from the moment navigation starts until it ends, is cancelled or fails.
  // Resolvers delay the page, so the user needs a sign that something is happening.
  protected readonly navigating = toSignal(
    this.router.events.pipe(
      filter(
        (event) =>
          event instanceof NavigationStart ||
          event instanceof NavigationEnd ||
          event instanceof NavigationCancel ||
          event instanceof NavigationError,
      ),
      map((event) => event instanceof NavigationStart),
    ),
    { initialValue: false },
  );

  protected signOut(): void {
    // Already on the login page: nothing to leave, so just sign out.
    if (this.router.url.startsWith('/login')) {
      this.auth.signOut();
      return;
    }
    // Navigate first. If the unsaved-changes prompt is cancelled, the user stays signed in.
    void this.router.navigateByUrl('/login').then((navigated) => {
      if (navigated) this.auth.signOut();
    });
  }
}
