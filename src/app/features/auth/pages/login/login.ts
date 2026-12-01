import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService, Role } from '../../../../core/services/auth.service';

export function isSafeReturnUrl(url: string): boolean {
  // One leading "/" (not "//" or "/\"), no spaces or control characters, and not the login page
  // itself (any letter case).
  if (!/^\/(?![/\\])/.test(url)) return false;
  if (/[\u0000-\u0020\u007f]/.test(url)) return false;
  if (/^\/login(?:[/?#]|$)/i.test(url)) return false;
  try {
    decodeURIComponent(url); // rejects malformed escapes such as "/%"
  } catch {
    return false;
  }
  return true;
}

@Component({
  selector: 'app-login',
  templateUrl: './login.html',
  styleUrl: './login.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected signIn(role: Role): void {
    this.auth.signIn(role);
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    void this.router.navigateByUrl(
      returnUrl !== null && isSafeReturnUrl(returnUrl) ? returnUrl : '/employees',
    );
  }
}
