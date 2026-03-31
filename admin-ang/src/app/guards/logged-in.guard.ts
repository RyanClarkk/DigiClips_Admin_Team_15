import { Injectable } from '@angular/core';
import { Event, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from "../services/auth.service";

@Injectable()
export class LoggedInGuard  {

  constructor(private router: Router,private auth: AuthService) { }

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    console.log("LIG can activate")
    // If the user is not authenticated
    if (!this.auth.isAuthenticated()) {
      return true;
    }

    // logged in so redirect to search page
    this.router.navigate(['/dashboard']);
    //CHANGE TO FALSE TO REACTIVATE GUARD
    return false;
  }
}
