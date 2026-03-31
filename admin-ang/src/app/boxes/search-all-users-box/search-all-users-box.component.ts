import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { UserStateService } from '../../services/user-state.service';

@Component({
  standalone: true,
  selector: 'app-search-all-users-box',
  templateUrl: './search-all-users-box.component.html',
  styleUrls: ['./search-all-users-box.component.css'],
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatInputModule,
    MatIconModule,
    MatFormFieldModule
  ]
})
export class SearchAllUsersBoxComponent implements OnInit {
  // Make these controllable from dashboard
  @Input() width: string = '720px';
  @Input() height: string = 'auto';
  @Input() backgroundColor: string = '#4E5165';
  @Input() borderRadius: string = '16px';

  searchQuery: string = '';
  searchResults: any[] = [];
  allUsers: any[] = [];
  loading: boolean = false;

  constructor(private userState: UserStateService) {}

  ngOnInit(): void {
    //  1. Fetch data once from backend
    this.userState.loadAllUsers();

    //  2. Subscribe to shared state updates
    this.userState.allUsers$.subscribe(users => {
      this.allUsers = (users || []).map(u => ({
        ...u,
        statusLabel: this.getReadableStatus(u)
      }));
    });
  }

  /**  Human-friendly status labels */
  getReadableStatus(user: any): string {
    if (user.status && typeof user.status === 'string') {
      return user.status;
    }

    if (user.isBlocked === 1 || user.isBlocked === true) return 'Blocked';
    if (user.isVerified === 1 || user.isVerified === true) return 'Verified';
    if (user.isVerified === 0 || user.isBlocked === 0) return 'Unverified';

    return 'Unknown';
  }

  /**  Filter users by email / name / role */
  onSearch() {
    const q = this.searchQuery.trim().toLowerCase();
    if (!q) {
      this.searchResults = [];
      return;
    }

    this.loading = true;

    this.searchResults = this.allUsers.filter(user =>
      user.email?.toLowerCase().includes(q) ||
      user.firstName?.toLowerCase().includes(q) ||
      user.lastName?.toLowerCase().includes(q) ||
      String(user.role?.name ?? user.role ?? '').toLowerCase().includes(q)
    );

    this.loading = false;
  }

  /**  Color-coded badge */
  getBadgeClass(status: string, source: string): string {
    const normalized = (status || '').toLowerCase();

    if (normalized === 'verified' || normalized === 'active')
      return 'badge badge-verified';
    if (normalized === 'unverified' || normalized === 'not verified')
      return 'badge badge-unverified';
    if (normalized === 'blocked' || normalized === 'inactive')
      return 'badge badge-blocked';
    if (source === 'Admins') return 'badge badge-admin';

    return 'badge badge-default';
  }
}
