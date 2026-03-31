import { Injectable } from '@angular/core';
import { BehaviorSubject, forkJoin } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

/**
 * Global shared user state for syncing user data
 * between VerifyAccountBox, BlockAccountBox, and SearchAllUsersBox.
 */
@Injectable({
  providedIn: 'root' //  ensures it's globally available
})
export class UserStateService { //  note the "export" here
  private allUsersSource = new BehaviorSubject<any[]>([]);
  allUsers$ = this.allUsersSource.asObservable();

  private apiUrl = environment.serverUrl || 'http://localhost:4000/api';

  constructor(private http: HttpClient) {}

  /**  Load all users (admins, verified, unverified, blocked) */
  loadAllUsers(): void {
    console.log(' Fetching all users...');

    // Use currently mounted backend routes:
    // - /api/admins/loadList for admins
    // - /filtered for verified/unverified users
    const admins$ = this.http.get<any>(`${this.apiUrl}/api/admins/loadList`);
    const filtered$ = this.http.get<any>(`${this.apiUrl}/filtered`);

    forkJoin({ admins: admins$, filtered: filtered$ })
      .subscribe({
        next: (res) => {
          const admins = Array.isArray(res.admins?.admins)
            ? res.admins.admins
            : Array.isArray(res.admins)
            ? res.admins
            : [];

          const verified = Array.isArray(res.filtered?.verifiedUsers)
            ? res.filtered.verifiedUsers
            : [];

          const unverified = Array.isArray(res.filtered?.unverifiedUsers)
            ? res.filtered.unverifiedUsers
            : [];

          const blocked = Array.isArray(res.filtered?.blockedUsers)
            ? res.filtered.blockedUsers
            : [];

          const allUsers = [
            ...admins.map(a => ({ ...a, source: 'Admins', status: 'Admin' })),
            ...verified.map(u => ({ ...u, source: 'Verified Users', status: 'Verified' })),
            ...unverified.map(u => ({ ...u, source: 'Unverified Users', status: 'Unverified' })),
            ...blocked.map(u => ({ ...u, source: 'Blocked Users', status: 'Blocked' })),
          ];

          const normalized = allUsers.map(u => {
            let status = u.status || 'Unknown';
            let source = u.source || 'Other Users';

            if (u.isBlocked === 1 || u.isBlocked === true) status = 'Blocked';
            else if (u.isVerified === 1 || u.isVerified === true) status = 'Verified';
            else if (u.isVerified === 0) status = 'Unverified';

            if (u.role && (u.role.id || u.role === 2)) {
              status = 'Admin';
              source = 'Admins';
            }

            return { ...u, status, source };
          });

          console.log(`Loaded ${normalized.length} total users`);
          // Refresh snapshot from backend to prevent stale "Unknown" entries.
          this.allUsersSource.next(normalized);
        },
        error: (err) => {
          console.error(' Error fetching users:', err);
          this.allUsersSource.next([]);
        }
      });
  }

  /** Capitalize helper */
  private capitalizeFirst(text: string): string {
    return text ? text.charAt(0).toUpperCase() + text.slice(1).toLowerCase() : text;
  }

  /** Merge new users into existing shared state */
  setAllUsers(users: any[]) {
    this.mergeUsers(users);
  }

  /** Combine existing + new users, deduplicate by email */
  private mergeUsers(newUsers: any[]) {
    const current = this.allUsersSource.getValue() || [];
    const merged = [...current];

    const priority = (status: string) => {
      switch ((status || '').toLowerCase()) {
        case 'blocked': return 4;
        case 'admin': return 3;
        case 'verified': return 2;
        case 'unverified': return 1;
        default: return 0;
      }
    };

    for (const newUser of newUsers) {
      const idx = merged.findIndex(u => u.email === newUser.email);
      if (idx !== -1) {
        const existing = merged[idx];
        const winner = priority(newUser.status) >= priority(existing.status)
          ? { ...existing, ...newUser }
          : existing;
        merged[idx] = winner;
      } else {
        merged.push(newUser);
      }
    }

    this.allUsersSource.next(merged);
  }

  /** Clear shared state */
  clearUsers() {
    this.allUsersSource.next([]);
  }

  /** Update one user’s status */
  updateUserStatus(email: string, newStatus: string) {
    const current = this.allUsersSource.getValue();
    const updated = current.map(u =>
      u.email === email ? { ...u, status: newStatus } : u
    );
    this.allUsersSource.next(updated);
  }
}
