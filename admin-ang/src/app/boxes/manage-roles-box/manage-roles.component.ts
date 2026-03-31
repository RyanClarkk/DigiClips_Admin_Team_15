import { Component, OnInit } from '@angular/core';
import { BoxBaseComponent } from '../box-base/box-base.component';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-manage-roles-box',
  templateUrl: './manage-roles.component.html',
  styleUrl: './manage-roles.component.css',
  imports: [CommonModule, FormsModule]
})

export class ManageRolesBoxComponent extends BoxBaseComponent implements OnInit {  
  constructor(private router: Router, private authService: AuthService) {
    super();
  }
  
  // Read data from external service to synchronize admin and role tables

  get roleResults() {
    return this.authService.roleResults;
  }

  loadAdminData(): void {
    this.authService.loadAdminData();
  }

  // Get initial values for table

  ngOnInit(): void {
    this.loadAdminData();
  }

  // Handle toggling of role delete buttons

  checkboxClickDeleteRole($event, role): void {
    $event.stopPropagation();
    role.delete = !role.delete; 
  }  
  
  // Returns the number of roles that will be updated upon submitting changes

  get pendingRoleChanges(): number {
    return this.roleResults.filter(role => role.delete || role.nameModified || role.permissionsModified).length
  }

  // Returns true if there are any pending role changes. Determines whether the submit button is disabled

  get canSubmitRoleChanges(): boolean {
    return this.pendingRoleChanges > 0;
  }

  // Dispatches pending role updates to auth service
  
  updateSelectedRoles(): void {
    const rolesToDelete = this.roleResults
      .filter(role => role.delete) 
      .map(role => role.id); 
    
    const rolesToUpdateNames = this.roleResults
      .filter(role => role.nameModified && !role.delete)
      .map(role => ({ id: role.id, name: role.name, permissions: role.permissions })); 
    
    const rolesToUpdatePermissions = this.roleResults
      .filter(role => role.permissionsModified && !role.delete)
      .map(role => ({ id: role.id, name: role.name, permissions: role.permissions })); 

    // Handle delete requests

    if (rolesToDelete.length > 0) {
      this.authService.deleteRoles(rolesToDelete).subscribe({
        next: response => {
          console.log('Roles deleted successfully', response);
          this.loadAdminData(); 
        },
        error: error => {
          console.error('Error deleting roles', error);
        }
      });
    }

    // Handle name update requests

    if (rolesToUpdateNames.length > 0) {
      this.authService.updateRoleNames(rolesToUpdateNames).subscribe({
        next: response => {
          console.log('Role names updated successfully:', response);
          this.loadAdminData();
        },
        error: error => {
          console.error('Error updating role names:', error);
        }
      });
    }

    // Handle permission update requests

    if (rolesToUpdatePermissions.length > 0) {
      this.authService.updateRolePermissions(rolesToUpdatePermissions).subscribe({
        next: response => {
          console.log('Role names updated successfully:', response);
          this.loadAdminData();
        },
        error: error => {
          console.error('Error updating role permissions:', error);
        }
      });
    }
  }

  // Dispatches role creation request to auth service

  AddNewRole(): void {
    this.authService.addRole().subscribe({
      next: res => {
        this.loadAdminData();
      },
      error: error => {
        console.error("Error adding new role:", error);
      }
    });
  }
}
