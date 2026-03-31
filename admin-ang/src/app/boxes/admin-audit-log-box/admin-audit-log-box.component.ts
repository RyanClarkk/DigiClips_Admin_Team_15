import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BoxBaseComponent } from '../box-base/box-base.component';
import { AuthService } from '../../services/auth.service';
import { environment } from '../../../environments/environment';

interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  targetType: string;
  target: string;
  status: string;
  details: string;
}

@Component({
  selector: 'app-admin-audit-log-box',
  templateUrl: './admin-audit-log-box.component.html',
  styleUrls: ['./admin-audit-log-box.component.css'],
  imports: [CommonModule, FormsModule]
})
export class AdminAuditLogBoxComponent extends BoxBaseComponent implements OnInit {
  logs: AuditLogEntry[] = [];
  loading = false;
  errorMessage = '';
  selectedLog: AuditLogEntry | null = null;

  search = '';
  from = '';
  to = '';
  quickFilter: 'all' | 'logins' | 'admin_changes' | 'role_changes' | 'user_verification' | 'failures' = 'all';
  onlyMine = false;
  pageSize = 25;
  currentPage = 1;
  readonly pageSizeOptions = [25, 50, 100];

  constructor(private http: HttpClient, private auth: AuthService) {
    super();
  }

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    const email = this.auth.getEmail();
    const token = this.auth.getToken();
    if (!email || !token) {
      this.errorMessage = 'Session expired. Please log in again.';
      this.logs = [];
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    let params = new HttpParams()
      .set('email', email)
      .set('token', token)
      .set('search', this.search || '')
      .set('quickFilter', this.quickFilter || 'all')
      .set('from', this.from || '')
      .set('to', this.to || '');
    if (this.onlyMine) {
      params = params.set('actor', email);
    }

    this.http.get<{ logs: AuditLogEntry[] }>(`${environment.serverUrl}/api/admin/audit-logs`, { params })
      .subscribe({
        next: (res) => {
          this.logs = Array.isArray(res?.logs) ? res.logs : [];
          this.currentPage = 1;
          this.loading = false;
        },
        error: (error) => {
          this.errorMessage = error?.error?.message || 'Failed to load audit logs.';
          this.logs = [];
          this.loading = false;
        }
      });
  }

  clearFilters(): void {
    this.search = '';
    this.from = '';
    this.to = '';
    this.quickFilter = 'all';
    this.onlyMine = false;
    this.refresh();
  }

  setQuickFilter(filter: 'all' | 'logins' | 'admin_changes' | 'role_changes' | 'user_verification' | 'failures'): void {
    this.quickFilter = filter;
    this.refresh();
  }

  get filteredLogs(): AuditLogEntry[] {
    return this.logs;
  }

  get totalCount(): number {
    return this.filteredLogs.length;
  }

  get successCount(): number {
    return this.filteredLogs.filter((log) => log.status === 'success').length;
  }

  get failedCount(): number {
    return this.filteredLogs.filter((log) => log.status !== 'success').length;
  }

  get myActionsCount(): number {
    const actor = this.auth.getEmail();
    if (!actor) return 0;
    return this.filteredLogs.filter((log) => log.actor === actor).length;
  }

  get totalPages(): number {
    const total = Math.ceil(this.filteredLogs.length / this.pageSize);
    return Math.max(total, 1);
  }

  get pagedLogs(): AuditLogEntry[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredLogs.slice(start, start + this.pageSize);
  }

  goToPage(page: number): void {
    const bounded = Math.min(this.totalPages, Math.max(1, page));
    this.currentPage = bounded;
  }

  onPageSizeChange(): void {
    this.currentPage = 1;
  }

  openDetails(log: AuditLogEntry): void {
    this.selectedLog = log;
  }

  closeDetails(): void {
    this.selectedLog = null;
  }

  actionLabel(action: string): string {
    const labels: Record<string, string> = {
      admin_login: 'Admin Login',
      admin_create: 'Admin Created',
      admin_update_roles: 'Admin Role Updated',
      admin_delete: 'Admin Deleted',
      customer_create: 'Customer Created',
      role_add: 'Role Added',
      role_update_names: 'Role Name Updated',
      role_update_permissions: 'Role Permissions Updated',
      role_delete: 'Role Deleted',
      user_verify_batch: 'New Users Verified',
      user_verify_existing_batch: 'Existing Users Verified'
    };
    return labels[action] || action;
  }

  exportCsv(): void {
    const headers = ['timestamp', 'actor', 'action', 'targetType', 'target', 'status', 'details'];
    const rows = this.logs.map((log) => [
      log.timestamp,
      log.actor,
      log.action,
      log.targetType,
      log.target,
      log.status,
      log.details
    ]);

    const csv = [
      headers.join(','),
      ...rows.map((row) => row.map((value) => this.escapeCsv(value)).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `admin-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  private escapeCsv(value: unknown): string {
    const text = String(value ?? '');
    if (text.includes(',') || text.includes('"') || text.includes('\n')) {
      return `"${text.replace(/"/g, '""')}"`;
    }
    return text;
  }
}
