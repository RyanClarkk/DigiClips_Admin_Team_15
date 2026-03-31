import { Component, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatMenuModule } from "@angular/material/menu";
import { MatToolbar } from "@angular/material/toolbar";
import { MatButton } from "@angular/material/button";
import { CommonModule } from "@angular/common";
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatOptionModule } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import { HelpDialogComponent } from '../help-dialog/help-dialog.component';
import { User } from "../models/user";
import { AuthService } from "../services/auth.service";
import { UserStateService } from "../services/user-state.service"; // Added this import


// ============= BOX COMPONENTS =============
import { FetchErrorFrequencyBoxComponent } from "../boxes/error-graphs/fetch-error-frequency-box.component";
import { FetchAdapterErrorBoxComponent } from "../boxes/error-graphs/fetch-adapter-error-box.component";
import { MachineStatusBoxComponent } from "../boxes/machine-status-box/machine-status-box.component";
import { ErrorTableBoxComponent } from "../boxes/error-table-box/error-table-box.component";
import { VerifyAccountBoxComponent } from "../boxes/verify-account-box/verify-account-box.component";
import { BlockAccountBoxComponent } from "../boxes/block-account-box/block-account-box.component";
import { ManageAdminsBoxComponent } from "../boxes/manage-admins-box/manage-admins.component";
import { ManageRolesBoxComponent } from "../boxes/manage-roles-box/manage-roles.component";
import { FetchErrorYearFreqBoxComponent } from "../boxes/error-graphs/fetch-error-year-freq-box.component";
import { FetchFfmpegAdapterYearFreqGraphBoxComponent } from "../boxes/error-graphs/fetch-ffmpeg-adapter-year-freq-graph-box.component";
import { FetchFfmpegErrorYearFreqGraphBoxComponent } from "../boxes/error-graphs/fetch-ffmpeg-error-year-freq-graph-box.component";
import { FetchFfmpegFrequencyGraphBoxComponent } from "../boxes/error-graphs/fetch-ffmpeg-frequency-graph-box.component";
import { FetchFfmpegStationFrequencyGraphBoxComponent } from "../boxes/error-graphs/fetch-ffmpeg-station-frequency-graph-box.component";
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { FileUploadComponent } from "../boxes/file-upload-box/file-upload.component";
import { AddCustomerBoxComponent } from "../boxes/add-customer-box/add-customer-box.component";
import { CreateUserTableBoxComponent } from "../boxes/create-user-table-box/create-user-table-box.component";
import { MatInputModule } from "@angular/material/input";
import { ResetGuestSearchesBoxComponent } from '../boxes/reset-guest-searches-box/reset-guest-searches-box.component';
import { DemoRequestsBoxComponent } from '../boxes/demo-requests-box/demo-requests-box.component';
import { SearchAllUsersBoxComponent } from '../boxes/search-all-users-box/search-all-users-box.component';
import { UserStatusGraphBoxComponent } from '../boxes/user-status-graph-box/user-status-graph-box.component';
import { MediaAnalyticsBoxComponent } from "../boxes/media-analytics-box/media-analytics-box.component";
import { SystemAnalyticsBoxComponent } from "../boxes/system-analytics-box/system-analytics-box.component";
import { BackendHealthBoxComponent } from "../boxes/backend-health-box/backend-health-box.component";
import { SystemMonitoringBoxComponent } from "../boxes/system-monitoring-box/system-monitoring-box.component";
import { AdminAuditLogBoxComponent } from "../boxes/admin-audit-log-box/admin-audit-log-box.component";




// ==========================================

@Component({
  standalone: true,
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
  imports: [
    CommonModule,
    FetchErrorFrequencyBoxComponent,
    FetchAdapterErrorBoxComponent,
    FetchErrorYearFreqBoxComponent,
    FetchFfmpegAdapterYearFreqGraphBoxComponent,
    FetchFfmpegErrorYearFreqGraphBoxComponent,
    FetchFfmpegFrequencyGraphBoxComponent,
    FetchFfmpegStationFrequencyGraphBoxComponent,
    MachineStatusBoxComponent,
    ErrorTableBoxComponent,
    VerifyAccountBoxComponent,
    ManageAdminsBoxComponent,
    ManageRolesBoxComponent,
    BlockAccountBoxComponent,
    FileUploadComponent,
    AddCustomerBoxComponent,
    CreateUserTableBoxComponent,
    ResetGuestSearchesBoxComponent,
    DemoRequestsBoxComponent,
    MatMenuModule,
    MatToolbar,
    MatButton,
    RouterLink,
    MatSelectModule,
    MatInputModule,
    MatFormFieldModule,
    MatIconModule,
    MatButtonModule,
    FormsModule,
    SearchAllUsersBoxComponent,
    UserStatusGraphBoxComponent,
    MediaAnalyticsBoxComponent,     // new line
    SystemAnalyticsBoxComponent,   // new line
    MatOptionModule,
    BackendHealthBoxComponent,
    SystemMonitoringBoxComponent,
    AdminAuditLogBoxComponent,
  ]
})
export class DashboardComponent implements OnInit {
  selectedBoxCategory: string = 'show-all';
  darkMode: boolean = false;
  title = 'admin-ang';
  currentUser: User;
  presetOptions = [
    { id: 'customer-support', label: 'Customer Support', permission: 'customerSupport', description: 'Verify, block, and create users.' },
    { id: 'backend-analyst', label: 'Backend Analyst', permission: 'backendAnalyst', description: 'Monitor systems and backend health.' },
    { id: 'graphs', label: 'Graphs', permission: 'graphs', description: 'Review trends and error analytics.' },
    { id: 'manage-administrators', label: 'Manage Admins', permission: 'manageAdministrators', description: 'Manage admin accounts and roles.' },
    { id: 'show-all', label: 'Show All', permission: '', description: 'Display every panel you can access.' }
  ];

  constructor(
    private router: Router,
    public auth: AuthService,
    private dialog: MatDialog,
    private userState: UserStateService //  Injected user state
  ) {
    this.auth.currentUser.subscribe(x => this.currentUser = x);
  }

  ngOnInit(): void {
    //  Load all users when dashboard opens
    this.userState.loadAllUsers();
    this.setDefaultPreset();

    // Restore dark mode setting
    const storedDarkMode = localStorage.getItem('darkMode');
    if (storedDarkMode === 'true') {
      this.darkMode = true;
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
  }

  logout() {
    this.auth.logout();
  }

  toggleDarkMode() {
    this.darkMode = !this.darkMode;
    if (this.darkMode) {
      document.body.classList.add('dark-mode');
      localStorage.setItem('darkMode', 'true');
    } else {
      document.body.classList.remove('dark-mode');
      localStorage.setItem('darkMode', 'false');
    }
  }

  enableDarkMode() {
    document.body.classList.add('dark-mode');
    localStorage.setItem('darkMode', 'true');
  }

  disableDarkMode() {
    document.body.classList.remove('dark-mode');
    localStorage.setItem('darkMode', 'false');
  }

  openHelpDialog(): void {
    this.dialog.open(HelpDialogComponent, {
      width: '800px',
    });
  }

  canUsePreset(presetId: string): boolean {
    const preset = this.presetOptions.find((item) => item.id === presetId);
    if (!preset || !preset.permission) return true;
    return this.auth.hasPermission(preset.permission);
  }

  private setDefaultPreset(): void {
    const firstAllowed = this.presetOptions.find((item) => this.canUsePreset(item.id));
    this.selectedBoxCategory = firstAllowed ? firstAllowed.id : 'show-all';
  }
}
