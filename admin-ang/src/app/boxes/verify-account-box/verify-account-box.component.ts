import { Component, OnInit } from '@angular/core';
import { BoxBaseComponent } from '../box-base/box-base.component';
import { User } from "../../models/user"
import { Router } from "@angular/router"
import { AuthService } from "../../services/auth.service";
import { CommonModule } from "@angular/common";
import { UserAccount } from '../../interfaces/userAccount';
import { UserStateService } from '../../services/user-state.service'; // ✅ Added import

@Component({
  selector: 'app-verify-account-box',
  templateUrl: './verify-account-box.component.html',
  styleUrl: './verify-account-box.component.css',
  imports: [ CommonModule ]
})
export class VerifyAccountBoxComponent extends BoxBaseComponent implements OnInit {

  accountResults: UserAccount[] = [];
  existingAccountResults: UserAccount[] = [];
  currentUser: User;
  searchTerm = '';

  // ✅ Inject UserStateService
  constructor(
    private router: Router,
    private authService: AuthService,
    private userState: UserStateService
  ) {
    super();
    this.authService.currentUser.subscribe(x => this.currentUser = x);
  }

  ngOnInit(): void {
    this.getUsers();
  }

  get filteredAccountResults(): UserAccount[] {
    const term = this.searchTerm.trim().toLowerCase();
    if (!term) {
      return this.accountResults;
    }

    return this.accountResults.filter((account) => {
      const email = (account.email || '').toLowerCase();
      const firstName = (account.firstName || '').toLowerCase();
      const lastName = (account.lastName || '').toLowerCase();
      return email.includes(term) || firstName.includes(term) || lastName.includes(term);
    });
  }

  get hasPendingChanges(): boolean {
    return this.accountResults.some((account) => !!account.accept || !!account.delete);
  }

  get pendingVerificationCount(): number {
    return this.accountResults.length;
  }

  clearSearch(): void {
    this.searchTerm = '';
  }

  onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.searchTerm = target?.value || '';
  }

  getUsers(): void {
    this.authService.getFilteredUsers().subscribe({
      next: (res) => {
        this.accountResults = res.unverifiedUsers || [];
        this.existingAccountResults = res.verifiedUsers || [];

        // ✅ Merge both verified & unverified into the shared global state
        const combined = [
          ...this.accountResults.map(u => ({ ...u, status: 'Unverified', source: 'Verification Table' })),
          ...this.existingAccountResults.map(u => ({ ...u, status: 'Verified', source: 'Verification Table' }))
        ];

        this.userState.setAllUsers(combined); // ✅ Sync with SearchAllUsers
      },
      error: (err) => {
        console.error('Error loading verification users:', err);
      }
    });
  }

  // Event handlers for new users
  rowClick(account): void {
    if (!account.accept && !account.delete) {
      account.accept = true;
    } else if (account.accept && !account.delete) {
      account.accept = false;
      account.delete = true;
    } else if (!account.accept && account.delete) {
      account.delete = false;
    } else if (account.accept && account.delete) {
      account.accept = false;
      account.delete = false;
    }
  }

  approveAccount(account: UserAccount, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    const next = !account.accept;
    account.accept = next;
    account.delete = false;
  }

  rejectAccount(account: UserAccount, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    const next = !account.delete;
    account.delete = next;
    account.accept = false;
  }

  checkboxClick($event, account): void {
    $event.stopPropagation();
    account.delete = false;
    account.block = false;
    account.accept = !(account.accept);
  }

  checkboxClickDelete($event, account): void {
    $event.stopPropagation();
    account.accept = false;
    account.block = !(account.delete);
    account.delete = !(account.delete);
  }

  checkboxClickClearExisting($event, account): void {
    $event.stopPropagation();
    account.delete = false;
    account.accept = false;
    account.block = false;
    account.clear = !(account.clear);
  }

  checkboxClickDeleteExisting($event, account): void {
    $event.stopPropagation();
    account.accept = false;
    account.clear = false;
    account.block = !(account.delete);
    account.delete = !(account.delete);
  }

  checkboxClickAllowExisting($event, account): void {
    $event.stopPropagation();
    account.clear = false;
    account.delete = false;
    account.block = false;
    account.accept = !(account.accept);
  }

  checkboxClickBlock($event, account): void {
    $event.stopPropagation();
    account.clear = false;
    account.delete = false;
    account.accept = false;
    account.block = !(account.block);
  }

  existingUsers(): void {
    let userAccounts: UserAccount[] = [];
    let toDeleteAccounts: UserAccount[] = [];

    for (let i = 0; i < this.existingAccountResults.length; i++) {
      let acc = this.existingAccountResults[i];
      if (acc.accept && acc.isVerified == 0) {
        acc.isVerified = 1;
        acc.isBlocked = 0;
        userAccounts.push(acc);
      } else if (acc.clear && acc.isVerified == 1) {
        acc.isVerified = 0;
        acc.isBlocked = 0;
        userAccounts.push(acc);
      } else if (acc.delete) {
        acc.isVerified = 0;
        acc.isBlocked = 1;
        toDeleteAccounts.push(acc);
      }
    }

    this.authService.verifyExistingUsers(userAccounts, toDeleteAccounts).subscribe(
      res => {
        console.log(res);
        this.getUsers(); // ✅ Auto-refresh & sync
      },
      error => {
        console.log(error);
        this.getUsers();
      }
    );
  }

  verify(): void {
    console.log(this.accountResults);
    let verifiedAccounts: UserAccount[] = [];
    let toDeleteAccounts: UserAccount[] = [];

    for (let i = 0; i < this.accountResults.length; i++) {
      let account = this.accountResults[i];
      if (account.accept) {
        account.isVerified = 1;
        account.isBlocked = 0;
        verifiedAccounts.push(account);
      } else if (account.delete) {
        toDeleteAccounts.push(account);
      }
    }

    this.authService.verifyNewUsers(verifiedAccounts, toDeleteAccounts).subscribe(
      res => {
        console.log(res);
        this.getUsers(); // ✅ Auto-refresh & sync
      },
      error => {
        console.log(error);
        this.getUsers();
      }
    );
  }
}
