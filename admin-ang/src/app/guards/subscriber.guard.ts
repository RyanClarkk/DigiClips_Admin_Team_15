import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from "../services/auth.service";

@Injectable({
  providedIn: 'root'
})
export class SubscriberGuard implements CanActivate {
  constructor(private router: Router, private auth: AuthService) {}

  canActivate(): boolean {
    const role = (localStorage.getItem('userRole') || '').trim().toLowerCase();
    const authRoleName = (this.auth.currentUserValue?.role?.name || '').trim().toLowerCase();
    const authRoleId = this.auth.currentUserValue?.role?.id;
    const isSubscriber = role === 'subscriber'
      || authRoleName.includes('subscriber')
      || authRoleId === 2;

    if (!isSubscriber) {
      this.router.navigate(['/upgrade']);
      return false;
    }
    return true;
  }
}
