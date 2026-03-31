import { Injectable } from '@angular/core';
import { BehaviorSubject, forkJoin, Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { User } from '../models/user';
import { UserCollection } from '../interfaces/userAccount';
import { Role, RoleCollection } from '../interfaces/role';
import { Admin, AdminCollection } from '../interfaces/admin';
import { UserStateService } from './user-state.service'; //  Add this line

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  adminResults: Admin[] = [];
  roleResults: Role[] = [];

  private currentUserSubject: BehaviorSubject<User>;
  public currentUser: Observable<User>;
  url = environment.serverUrl; //  use serverUrl (the new environment style)

  constructor(private http: HttpClient, private userState: UserStateService) {
    const LScheck = localStorage.getItem('currentUser');
    this.currentUserSubject = new BehaviorSubject<User>(LScheck ? JSON.parse(LScheck) : null);
    this.currentUser = this.currentUserSubject.asObservable();

    if (this.isAuthenticated()) this.getRole();
  }

  public get currentUserValue(): User {
    return this.currentUserSubject.value;
  }

  //  LOGIN
  login(email: string, password: string) {
    return this.http.post(`${this.url}/login`, { email, password }).pipe(
      map((res: any) => {
        console.log(' AuthService login() response:', res);

        if (res.email && res.token) {
          const user = new User();
          user.email = res.email;
          user.firstName = res.firstName;
          user.lastName = res.lastName;
          user.time = res.time;
          user.token = res.token;

          if (res.role) {
            user.role = {
              id: res.role,
              name: '',
              permissions: ''
            };
            localStorage.setItem('role', res.role);
          }

          localStorage.setItem('currentUser', JSON.stringify(user));
          this.currentUserSubject.next(user);

          //  Automatically load user data for SearchAllUsersBox
          this.loadAdminData();
        }

        return res;
      }),
      catchError((error: HttpErrorResponse) => {
        console.error(' Login error:', error);
        return throwError(() => error);
      })
    );
  }

  //  LOAD ROLES
  getRole() {
    const logout = this.logout.bind(this);

    this.http.post(`${this.url}/api/admins/loadRole`, {
      email: this.getEmail(),
      token: this.getToken()
    }).subscribe({
      next: (res: any) => {
        const role = {
          id: res.id,
          name: res.name,
          permissions: res.permissions
        };
        this.currentUserValue.role = role;
      },
      error: (err) => {
        console.error(' Role fetch error:', err);
        if (err.status === 403) logout();
      }
    });
  }

  //  LOAD ADMINS AND ROLES
  loadAdminData() {
    console.log(' Loading admin data...');
    const request = forkJoin([this.getAdmins(), this.getRoles()]);

    request.subscribe({
      next: (res) => {
        this.adminResults = res[0].admins.map(admin => ({
          ...admin,
          delete: false,
          lastLogin: admin.lastLogin ? new Date(admin.lastLogin) : null
        }));
        this.roleResults = res[1].roles;

        //  Sync with SearchAllUsersBox via UserStateService
        this.userState.setAllUsers(this.adminResults);

        console.log(' Admin + role data loaded:', this.adminResults.length);
      },
      error: (error) => console.error(' Error fetching admin data:', error)
    });
  }

  // ================================
  // Admin-related API calls
  // ================================
  addAdmin(admin: { firstName: string; lastName: string; email: string; password: string; role: number }): Observable<any> {
    return this.http.post(`${this.url}/api/admins/add`, {
      ...admin,
      actorEmail: this.getEmail()
    });
  }

  getAdmins() {
    return this.http.get<AdminCollection>(`${this.url}/api/admins/loadList`);
  }

  updateAdminRoles(admins: { email: string; role: number }[]) {
    return this.http.put(`${this.url}/api/admins/updateRoles`, {
      admins,
      actorEmail: this.getEmail()
    });
  }

  deleteAdmins(adminEmails: string[]) {
    return this.http.delete(`${this.url}/api/admins/delete`, {
      body: {
        adminEmails,
        actorEmail: this.getEmail()
      }
    });
  }

  // ================================
  // Role-related API calls
  // ================================
  addRole(): Observable<any> {
    return this.http.post(`${this.url}/api/roles/add`, { actorEmail: this.getEmail() });
  }

  getRoles() {
    return this.http.get<RoleCollection>(`${this.url}/api/roles/loadList`);
  }

  updateRoleNames(roles: { id: number; name: string }[]) {
    return this.http.put(`${this.url}/api/roles/updateNames`, {
      roles,
      actorEmail: this.getEmail()
    });
  }

  updateRolePermissions(roles: { id: number; permissions: string }[]) {
    return this.http.put(`${this.url}/api/roles/updatePermissions`, {
      roles,
      actorEmail: this.getEmail()
    });
  }

  deleteRoles(roleIDs: number[]) {
    return this.http.delete(`${this.url}/api/roles/delete`, {
      body: {
        roleIDs,
        actorEmail: this.getEmail()
      }
    });
  }

  // ================================
  // Miscellaneous helpers
  // ================================
  logout() {
    localStorage.removeItem('currentUser');
    location.reload();
  }

  getFilteredUsers() {
    return this.http.get<UserCollection>(`${this.url}/filtered`);
  }

  verifyNewUsers(accountsToVerify: any[], toDeleteAccounts: any[]) {
    return this.http.post(`${this.url}/updateNewUsersVerified`, {
      accounts: accountsToVerify,
      toDelete: toDeleteAccounts,
      actorEmail: this.getEmail()
    });
  }

  verifyExistingUsers(accountsToVerify: any[], toDeleteAccounts: any[]) {
    return this.http.post(`${this.url}/updateVerify`, {
      accounts: accountsToVerify,
      toDelete: toDeleteAccounts,
      actorEmail: this.getEmail()
    });
  }

  updateBlockedUsers(toUnblock: any[], toDelete: any[]) {
    return this.http.post(`${this.url}/updateBlockedUsers`, {
      toUnblock,
      toDelete,
      actorEmail: this.getEmail()
    });
  }

  // ================================
  // Utility methods
  // ================================
  public getEmail(): string | undefined {
    return this.currentUserValue?.email;
  }

  public getToken(): string | undefined {
    return this.currentUserValue?.token;
  }

  public isAuthenticated(): boolean {
    const token = this.getToken();
    return !!token;
  }

  public get currentUserTitle() {
    if (!this.currentUserValue) return '';
    if (!this.currentUserValue.role) return `${this.currentUserValue.firstName} ${this.currentUserValue.lastName}`;
    return `${this.currentUserValue.firstName} ${this.currentUserValue.lastName}: ${this.currentUserValue.role.name}`;
  }

  public hasPermission(permission: string): boolean {
    if (!this.currentUserValue || !this.currentUserValue.role) return false;
    if (this.currentUserValue.role.id === 2) return true;
    if (!this.currentUserValue.role.permissions) return false;
    return this.currentUserValue.role.permissions.split(',').includes(permission);
  }

  // Reset all guest searches
  resetGuestSearches(): Observable<any> {
    return this.http.post(`${this.url}/resetGuestSearches`, {});
  }

  // Get all demo requests
  getDemoRequests(): Observable<any> {
    return this.http.get(`${this.url}/demoRequests`);
  }

  // Update demo request status
  updateDemoRequestStatus(id: number, status: string): Observable<any> {
    return this.http.put(`${this.url}/demoRequests/${id}`, { status });
  }
}
