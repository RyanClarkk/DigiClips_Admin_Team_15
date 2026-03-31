import { Component, OnInit } from '@angular/core';
import { BoxBaseComponent } from '../box-base/box-base.component';
import { User } from "../../models/user";
import { Router } from "@angular/router";
import { AuthService } from "../../services/auth.service";
import { CommonModule } from "@angular/common";
import { UserAccount } from '../../interfaces/userAccount';

@Component({
  selector: 'app-block-account-box',
  templateUrl: './block-account-box.component.html',
  styleUrls: ['./block-account-box.component.css'],
  imports: [CommonModule]
})
export class BlockAccountBoxComponent extends BoxBaseComponent implements OnInit {

  accountResults: UserAccount[] = [];
  existingAccountResults: UserAccount[] = [];
  blockedAccountResults: UserAccount[] = []; //  NEW
  currentUser: User;

  constructor(
    private router: Router,
    private authService: AuthService
  ) {
    super();
    this.authService.currentUser.subscribe(x => this.currentUser = x);
  }

  ngOnInit(): void {
    this.getUsers();
  }

  //  Updated getUsers() with blocked user logic & fixed type comparisons
  getUsers(): void {
    this.authService.getFilteredUsers().subscribe(
      (res: any) => {
        this.accountResults = res.unverifiedUsers || [];
        this.existingAccountResults = res.verifiedUsers || [];

        if (res.blockedUsers) {
          this.blockedAccountResults = res.blockedUsers;
        } else {
          const allUsers = [
            ...(res.unverifiedUsers || []),
            ...(res.verifiedUsers || [])
          ];
          //  only numeric check to avoid TS2367 warning
          this.blockedAccountResults = allUsers.filter(
            (u: UserAccount) => u.isBlocked === 1
          );
        }
      },
      error => console.error(' Error loading users:', error)
    );
  }

  // =============================
  // Event handlers for new users
  // =============================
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

  checkboxClick($event, account): void {
    $event.stopPropagation();
    account.delete = false;
    account.block = false;
    account.accept = !account.accept;
  }

  checkboxClickDelete($event, account): void {
    $event.stopPropagation();
    account.accept = false;
    account.block = !account.delete;
    account.delete = !account.delete;
  }

  checkboxClickClearExisting($event, account): void {
    $event.stopPropagation();
    account.delete = false;
    account.accept = false;
    account.block = false;
    account.clear = !account.clear;
  }

  checkboxClickDeleteExisting($event, account): void {
    $event.stopPropagation();
    account.accept = false;
    account.clear = false;
    account.block = !account.delete;
    account.delete = !account.delete;
  }

  checkboxClickAllowExisting($event, account): void {
    $event.stopPropagation();
    account.clear = false;
    account.delete = false;
    account.block = false;
    account.accept = !account.accept;
  }

  checkboxClickBlock($event, account): void {
    $event.stopPropagation();
    account.clear = false;
    account.delete = false;
    account.accept = false;
    account.block = !account.block;
  }

  // =============================
  // Existing user actions
  // =============================
  existingUsers(): void {
    let userAccounts: UserAccount[] = [];
    let toDeleteAccounts: UserAccount[] = [];

    for (let acc of this.existingAccountResults) {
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
        console.log(' Existing users updated:', res);
        this.getUsers();
      },
      error => {
        console.error(' Error updating existing users:', error);
        this.getUsers();
      }
    );
  }

  // =============================
  // Verify new users
  // =============================
  verify(): void {
    console.log(' Verifying new users:', this.accountResults);
    let verifiedAccounts: UserAccount[] = [];
    let toDeleteAccounts: UserAccount[] = [];

    for (let account of this.accountResults) {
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
        console.log(' New users verified:', res);
        this.getUsers();
      },
      error => {
        console.error(' Error verifying new users:', error);
        this.getUsers();
      }
    );
  }

}
