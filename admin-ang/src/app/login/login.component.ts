import { Component, OnInit } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  imports: [
    CommonModule,
    FormsModule,
    MatInputModule,
    MatButtonModule,
    MatCheckboxModule,
    MatCardModule,
    MatIconModule,
  ],
})
export class LoginComponent implements OnInit {
  rememberMe = false;
  password = '';
  email = '';
  errorMessage = '';
  darkMode: boolean = false;

  constructor(private authService: AuthService) {}

  ngOnInit(): void {
    this.errorMessage = '';

    // Ensure dark mode is cleared when the login page is loaded
    document.body.classList.remove('dark-mode');
    localStorage.removeItem('darkMode'); // Clear dark mode from localStorage
  }

  login() {
    console.log('Attempting login with email:', this.email);
    this.authService.login(this.email, this.password).subscribe({
      next: () => {
        console.log('Login successful');
        window.location.reload();
      },

      error: (error: HttpErrorResponse) => {
        console.log('Login unsuccessful');
        this.handleLoginError(error);
      }
    });
  }

  private handleLoginError(err: HttpErrorResponse) {
    console.error('Login error:', err);
    if (err.status === 500) {
      this.errorMessage = 'Sorry, we are unable to log you in at this time.';
    } else {
      this.errorMessage = err.error.message || 'An unexpected error occurred.';
    }
  }
}
