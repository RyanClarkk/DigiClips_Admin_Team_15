import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from "../services/auth.service";

@Injectable()

export class AuthGuard {
  constructor(
    private router: Router,
    private auth: AuthService
  ) { }

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    const currentUser = this.auth.currentUserValue;

    if (currentUser && this.auth.isAuthenticated()) {
      // Check if route requires any permissions that have not been granted to the admin's current role.

      if(route.data && route.data.permissions) {
        for(var i in route.data.permissions) {
          if(!this.auth.hasPermission(route.data.permissions[i])) {
            // Role not authorized so redirect to home page.
            this.router.navigate(['/']);
            return false;
          }
        }
      }

      // Authorized so return true.
      return true;
    }

    // Not logged in so redirect to login page with the return url.
    this.router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
    return false;
  }
}
