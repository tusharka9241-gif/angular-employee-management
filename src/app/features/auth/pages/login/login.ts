import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService, Role } from '../../../../core/services/auth.service';

// Spaces and control characters (code 0 to 32, and 127) have no place in an in-app path.
function hasSpaceOrControlCharacter(url: string): boolean {
  return Array.from(url).some((char) => {
    const code = char.charCodeAt(0);
    return code <= 0x20 || code === 0x7f;
  });
}

// Only allow paths inside this app. Blocks "//evil.example", "/\evil.example" and full URLs.
export function isSafeReturnUrl(url: string): boolean {
  // One leading "/" (not "//" or "/\").
  if (!/^\/(?![/\\])/.test(url)) return false;
  if (hasSpaceOrControlCharacter(url)) return false;
  // Not the login page itself, in any letter case.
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
