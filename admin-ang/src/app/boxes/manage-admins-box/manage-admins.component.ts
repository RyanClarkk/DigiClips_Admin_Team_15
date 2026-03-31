import { Component, OnInit } from '@angular/core';
import { BoxBaseComponent } from '../box-base/box-base.component';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CommonModule } from '@angular/common';
import { Admin } from '../../interfaces/admin';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-manage-admins-box',
  templateUrl: './manage-admins.component.html',
  styleUrl: './manage-admins.component.css',
  imports: [CommonModule, FormsModule]
})

export class ManageAdminsBoxComponent extends BoxBaseComponent implements OnInit {
  currentAdmin: Admin;
  showNewAdminForm: boolean = false;

  constructor(private router: Router, private authService: AuthService) {
    super();
  }

  // Read data from external service to synchronize admin and role tables

  get adminResults() {
    return this.authService.adminResults;
  }

  get roleResults() {
    return this.authService.roleResults;
  }

  get currentUser() {
    return this.authService.currentUserValue;
  }

  loadAdminData(): void {
    this.authService.loadAdminData();
  }

  // Get initial values for table

  ngOnInit(): void {
    this.loadAdminData();
  }

  // Handle toggling of admin delete buttons

  checkboxClickDeleteAdmin($event, admin): void {
    $event.stopPropagation();
    admin.delete = !admin.delete; 
  }

  // Returns true if the current user is allowed to make changes to a given admin's permissions

  canEditAdmin(admin) {
    // Admins cannot edit their own permissions
    if(admin.email == this.currentUser.email) return false;
    // Only super administrators can edit other super administrators
    if(admin.role == 2 && this.currentUser.role.id != 2) return false;
    return true;
  }

  // Structure to hold data for creating new admin

  newAdmin = {
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: 1
  };

  // Open admin form for user to input new admin data

  AddNewAdmins(): void {
    this.showNewAdminForm = true;
  }

  // Returns the number of admins that will be updated upon submitting changes

  get pendingAdminChanges(): number {
    return this.adminResults.filter(admin => admin.delete || admin.roleChanged).length + (this.canAddNewAdmin ? 1 : 0);
  }

  // Returns true if there are any pending admin changes. Determines whether the submit button is disabled

  get canSubmitAdminChanges(): boolean {
    return this.pendingAdminChanges > 0;
  }

  // Returns true if all required information has been entered in the new admin form

  get canAddNewAdmin(): boolean { 
    return this.showNewAdminForm && !!this.newAdmin.firstName && !!this.newAdmin.lastName && !!this.newAdmin.email && !!this.newAdmin.password;
  }

  // Dispatches pending admin updates to auth service

  updateSelectedAdmins(): void {
    const adminsToDelete = this.adminResults
      .filter(admin => admin.delete) 
      .map(admin => admin.email); 
    
    const adminsToUpdate = this.adminResults
      .filter(admin => admin.roleChanged && !admin.delete)
      .map(admin => ({ email: admin.email, role: admin.role }));

    // Handle delete requests

    if (adminsToDelete.length > 0) {
      this.authService.deleteAdmins(adminsToDelete).subscribe({
        next: response => {
          console.log('Admins deleted successfully', response);
          this.loadAdminData(); 
        },
        error: error => {
         console.error('Error deleting admins', error);
        }
      });
    }

    // Handle update requests

    if (adminsToUpdate.length > 0) {
      this.authService.updateAdminRoles(adminsToUpdate).subscribe({
        next: response => {
          console.log('Roles updated successfully:', response);
          this.loadAdminData();
        },
        error: error => {
          console.error('Error updating admin roles:', error);
        }
      });
    }

    // Handle create request

    if (this.canAddNewAdmin) {
      this.authService.addAdmin(this.newAdmin).subscribe({
        next: response => {
          console.log('New admin added successfully', response);
          this.showNewAdminForm = false; 
          this.newAdmin = { firstName: '', lastName: '', email: '', password: '', role: 1 };
          this.loadAdminData(); 
        },
        error: error => {
         console.error('Error adding new admin:', error);
        }
      });
    }
  }
}
