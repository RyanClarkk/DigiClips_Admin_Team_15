import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../services/auth.service';
import { BoxBaseComponent } from '../box-base/box-base.component';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-demo-requests-box',
  templateUrl: './demo-requests-box.component.html',
  styleUrls: ['./demo-requests-box.component.css'],
  standalone: true,
  imports: [
    CommonModule, 
    MatButtonModule, 
    MatIconModule, 
    MatSnackBarModule,
    MatTableModule,
    MatTooltipModule,
    MatProgressSpinnerModule
  ]
})
export class DemoRequestsBoxComponent extends BoxBaseComponent implements OnInit {
  demoRequests: any[] = [];
  isLoading = false;
  hasError = false;
  errorMessage = '';
  displayedColumns: string[] = ['email', 'ipAddress', 'status', 'date', 'actions'];
  
  constructor(
    private authService: AuthService, 
    private snackBar: MatSnackBar
  ) {
    super();
  }
  
  ngOnInit(): void {
    this.loadDemoRequests();
  }
  
  loadDemoRequests(): void {
    this.isLoading = true;
    this.hasError = false;
    
    this.authService.getDemoRequests().subscribe({
      next: (response) => {
        this.demoRequests = response.demoRequests;
        this.isLoading = false;
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading = false;
        this.hasError = true;
        
        if (error.status === 0) {
          this.errorMessage = 'Cannot connect to the server. Please check if the server is running.';
        } else if (error.status === 404) {
          this.errorMessage = 'Server endpoint not found. The backend API may not be properly configured.';
        } else {
          this.errorMessage = `Error: ${error.status} - ${error.statusText || 'Unknown error'}`;
        }
        
        this.snackBar.open('Failed to load demo requests: ' + this.errorMessage, 'Close', {
          duration: 5000,
          horizontalPosition: 'center',
          verticalPosition: 'bottom',
        });
        
        console.error('Error loading demo requests:', error);
      }
    });
  }
  
  approveDemoRequest(id: number): void {
    this.updateDemoRequestStatus(id, 'approved');
  }
  
  rejectDemoRequest(id: number): void {
    this.updateDemoRequestStatus(id, 'rejected');
  }
  
  private updateDemoRequestStatus(id: number, status: string): void {
    this.authService.updateDemoRequestStatus(id, status).subscribe({
      next: (response) => {
        // Update local state to reflect the change
        const index = this.demoRequests.findIndex(req => req.id === id);
        if (index !== -1) {
          this.demoRequests[index].status = status;
        }
        
        this.snackBar.open(`Demo request ${status} successfully`, 'Close', {
          duration: 3000,
          horizontalPosition: 'center',
          verticalPosition: 'bottom',
        });
      },
      error: (error: HttpErrorResponse) => {
        let errorMsg = `Failed to ${status} demo request`;
        
        if (error.status === 0) {
          errorMsg += ': Cannot connect to the server.';
        } else if (error.status === 404) {
          errorMsg += ': Endpoint not found.';
        } else {
          errorMsg += `: ${error.error?.message || 'Unknown error'}`;
        }
        
        this.snackBar.open(errorMsg, 'Close', {
          duration: 5000,
          horizontalPosition: 'center',
          verticalPosition: 'bottom',
        });
        
        console.error(`Error ${status} demo request:`, error);
      }
    });
  }
} 