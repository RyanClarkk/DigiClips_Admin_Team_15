import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../services/auth.service';
import { BoxBaseComponent } from '../box-base/box-base.component';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-reset-guest-searches-box',
  templateUrl: './reset-guest-searches-box.component.html',
  styleUrls: ['./reset-guest-searches-box.component.css'],
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatSnackBarModule]
})
export class ResetGuestSearchesBoxComponent extends BoxBaseComponent implements OnInit {
  isResetting: boolean = false;
  errorMessage: string = '';
  hasError: boolean = false;

  constructor(private authService: AuthService, private snackBar: MatSnackBar) {
    super();
  }

  ngOnInit(): void {
    // Initialize component
  }

  resetGuestSearches(): void {
    this.isResetting = true;
    this.hasError = false;
    this.errorMessage = '';
    
    this.authService.resetGuestSearches().subscribe({
      next: (response) => {
        this.isResetting = false;
        this.snackBar.open('Guest searches reset successfully', 'Close', {
          duration: 3000,
          horizontalPosition: 'center',
          verticalPosition: 'bottom',
        });
      },
      error: (error: HttpErrorResponse) => {
        this.isResetting = false;
        this.hasError = true;
        
        if (error.status === 0) {
          this.errorMessage = 'Cannot connect to the server. Please check if the server is running.';
        } else if (error.status === 404) {
          this.errorMessage = 'Server endpoint not found. The backend API may not be properly configured.';
        } else if (error.status === 504) {
          this.errorMessage = 'Request to search engine server timed out. Please try again later.';
        } else {
          this.errorMessage = `Error: ${error.status} - ${error.statusText || 'Unknown error'}`;
        }
        
        this.snackBar.open('Failed to reset guest searches: ' + this.errorMessage, 'Close', {
          duration: 5000,
          horizontalPosition: 'center',
          verticalPosition: 'bottom',
        });
        
        console.error('Error resetting guest searches:', error);
      }
    });
  }
} 