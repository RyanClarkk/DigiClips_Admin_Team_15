import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { BoxBaseComponent } from '../box-base/box-base.component';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-add-customer-box', 
  templateUrl: './add-customer-box.component.html',
  styleUrls: ['./add-customer-box.component.css'],
  imports: [CommonModule, FormsModule]
})
export class AddCustomerBoxComponent extends BoxBaseComponent implements OnInit {
  firstName: string = '';
  lastName: string = '';
  email: string = '';
  password: string = '';
  
  message: string = '';
  messageType: string = '';
  
  // Match styling with the upload config component
  width: string = '100%';
  height: string = 'auto';
  backgroundColor: string = '#4c5166';
  borderRadius: string = '8px';

  constructor(private http: HttpClient) {
    super();
  }

  ngOnInit(): void {
  }

  onSubmit(): void {
    // Basic validation
    if (!this.firstName || !this.lastName || !this.email || !this.password) {
      this.message = 'Please fill all required fields';
      this.messageType = 'error';
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.email)) {
      this.message = 'Please enter a valid email address';
      this.messageType = 'error';
      return;
    }

    // Password validation
    if (this.password.length < 8) {
      this.message = 'Password must be at least 8 characters long';
      this.messageType = 'error';
      return;
    }

    const userData = {
      firstName: this.firstName,
      lastName: this.lastName,
      email: this.email,
      password: this.password
    };

    this.http.post('http://localhost:8080/api/add-customer', userData)
      .subscribe(
        (response: any) => {
          this.message = 'Customer added successfully';
          this.messageType = 'success';
          // Reset form after successful submission
          this.firstName = '';
          this.lastName = '';
          this.email = '';
          this.password = '';
        },
        (error) => {
          this.message = error.error?.message || 'Error adding customer';
          this.messageType = 'error';
        }
      );
  }
}