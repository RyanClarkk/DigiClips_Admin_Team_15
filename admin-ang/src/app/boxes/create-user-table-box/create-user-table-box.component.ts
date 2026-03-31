import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BoxBaseComponent } from '../box-base/box-base.component';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-create-user-table-box',
  templateUrl: './create-user-table-box.component.html',
  styleUrls: ['./create-user-table-box.component.css'],
  imports: [CommonModule, FormsModule]
})
export class CreateUserTableBoxComponent extends BoxBaseComponent implements OnInit {
  firstName = '';
  lastName = '';
  email = '';
  password = '';
  role: number | null = null;
  roles: Array<{ id: number; name: string }> = [];

  message = '';
  messageType: 'success' | 'error' | '' = '';
  isSubmitting = false;

  constructor(private http: HttpClient, private auth: AuthService) {
    super();
  }

  ngOnInit(): void {
    this.http.get<{ roles: Array<{ id: number; name: string }> }>(`${environment.serverUrl}/api/roles/loadList`)
      .subscribe({
        next: (res) => {
          this.roles = Array.isArray(res?.roles) ? res.roles : [];
          if (this.roles.length > 0 && this.role === null) {
            this.role = this.roles[0].id;
          }
        },
        error: () => {
          this.roles = [];
          this.role = null;
        }
      });
  }

  onSubmit(): void {
    if (!this.firstName || !this.lastName || !this.email || !this.password || this.role === null) {
      this.message = 'Please fill all required fields.';
      this.messageType = 'error';
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.email)) {
      this.message = 'Please enter a valid email address.';
      this.messageType = 'error';
      return;
    }

    if (this.password.length < 8) {
      this.message = 'Password must be at least 8 characters long.';
      this.messageType = 'error';
      return;
    }

    this.isSubmitting = true;
    this.http.post(`${environment.serverUrl}/api/admins/add`, {
      firstName: this.firstName,
      lastName: this.lastName,
      email: this.email,
      password: this.password,
      role: this.role,
      actorEmail: this.auth.getEmail()
    }).subscribe({
      next: () => {
        this.message = 'Admin account created successfully.';
        this.messageType = 'success';
        this.resetForm();
        this.isSubmitting = false;
      },
      error: (error) => {
        this.message = error.error?.message || 'Error creating admin account.';
        this.messageType = 'error';
        this.isSubmitting = false;
      }
    });
  }

  clearMessage(): void {
    this.message = '';
    this.messageType = '';
  }

  private resetForm(): void {
    this.firstName = '';
    this.lastName = '';
    this.email = '';
    this.password = '';
    if (this.roles.length > 0) {
      this.role = this.roles[0].id;
    }
  }
}
