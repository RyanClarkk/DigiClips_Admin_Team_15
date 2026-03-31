import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { MediaOptions, MediaOptionsStateService } from '../services/media-options-state.service';
import { DeliveryHistoryItem, EmailAlertConfig, EmailAlertsService } from '../services/email-alerts.service';
import { AuthService } from '../services/auth.service';

@Component({
  standalone: true,
  selector: 'app-email-alerts',
  templateUrl: './email-alerts.component.html',
  styleUrls: ['./email-alerts.component.scss'],
  imports: [CommonModule, FormsModule, RouterLink]
})
export class EmailAlertsComponent implements OnInit, OnDestroy {
  // Email Alerts are subscriber-only and reuse saved media options.
  @Input() embedded = false;
  mediaOptions: MediaOptions | null = null;
  keywords = '';
  subjects = '';
  frequency = 'Instant';
  successMessage = '';
  errorMessage = '';
  optionsDirty = false;
  lastSentAt = '';
  lastSendStatus = '';
  lastSendError = '';
  deliveryHistory: DeliveryHistoryItem[] = [];
  testSending = false;
  clearingHistory = false;
  recipientEmail = '';
  testHttpStatus: number | null = null;
  testResponseDetails = '';
  private subscriptions = new Subscription();

  constructor(
    private mediaOptionsState: MediaOptionsStateService,
    private emailAlertsService: EmailAlertsService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.recipientEmail = this.authService.getEmail() || '';
    this.subscriptions.add(
      this.mediaOptionsState.mediaOptions$.subscribe((options) => {
        this.mediaOptions = options;
      })
    );
    this.subscriptions.add(
      this.mediaOptionsState.optionsDirty$.subscribe((dirty) => {
        this.optionsDirty = dirty;
      })
    );

    this.subscriptions.add(
      this.emailAlertsService.getOptions().subscribe({
        next: (options) => {
          if (options) {
            this.mediaOptionsState.setSavedOptions(options);
          }
        }
      })
    );

    this.subscriptions.add(
      this.emailAlertsService.getAlert().subscribe({
        next: (alert) => {
          if (alert) {
            this.keywords = alert.keywords || '';
            this.subjects = alert.subjects || '';
            this.frequency = alert.frequency || 'Instant';
            this.lastSentAt = alert.lastSentAt || '';
            this.lastSendStatus = alert.lastSendStatus || '';
            this.lastSendError = alert.lastSendError || '';
          }
        }
      })
    );

    this.subscriptions.add(
      this.emailAlertsService.getAlertHistory().subscribe({
        next: (history) => {
          this.deliveryHistory = history;
        }
      })
    );

    this.mediaOptionsState.refreshFromStorage();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  saveAlert(): void {
    this.successMessage = '';
    this.errorMessage = '';
    if (!this.mediaOptions) {
      this.errorMessage = 'Please save options before creating alerts.';
      return;
    }

    const payload: EmailAlertConfig = {
      keywords: this.keywords.trim(),
      subjects: this.subjects.trim(),
      frequency: this.frequency,
      options: this.mediaOptions,
      savedAt: new Date().toISOString()
    };

    this.emailAlertsService.saveAlert({
      keywords: payload.keywords,
      subjects: payload.subjects,
      frequency: payload.frequency,
      options: payload.options
    }).subscribe({
      next: () => {
        localStorage.setItem('emailAlert', JSON.stringify(payload));
        this.successMessage = 'Email alert saved successfully.';
        this.lastSendError = '';
      },
      error: () => {
        this.errorMessage = 'Failed to save email alert to backend.';
      }
    });
  }

  sendTestAlert(): void {
    this.successMessage = '';
    this.errorMessage = '';
    this.testSending = true;
    this.testHttpStatus = null;
    this.testResponseDetails = '';

    this.emailAlertsService.sendTestAlert().subscribe({
      next: (res) => {
        const simulated = String(res?.message || '').toLowerCase().includes('simulated');
        this.successMessage = simulated
          ? 'Test alert simulated successfully (Demo Mode).'
          : 'Test alert sent successfully.';
        this.testSending = false;
        this.testHttpStatus = 200;
        this.testResponseDetails = res?.message || 'OK';
        this.refreshAlertTelemetry();
      },
      error: (err) => {
        const details = err?.error?.details ? ` ${err.error.details}` : '';
        this.errorMessage = `Failed to send test alert.${details}`;
        this.testHttpStatus = err?.status ?? null;
        this.testResponseDetails = err?.error?.details || err?.error?.message || err?.message || 'Unknown error';
        this.testSending = false;
      }
    });
  }

  clearHistory(): void {
    this.successMessage = '';
    this.errorMessage = '';
    this.clearingHistory = true;

    this.emailAlertsService.clearAlertHistory().subscribe({
      next: () => {
        this.deliveryHistory = [];
        this.successMessage = 'Delivery history cleared.';
        this.clearingHistory = false;
      },
      error: () => {
        this.errorMessage = 'Failed to clear delivery history.';
        this.clearingHistory = false;
      }
    });
  }

  private refreshAlertTelemetry(): void {
    this.subscriptions.add(
      this.emailAlertsService.getAlert().subscribe({
        next: (alert) => {
          if (alert) {
            this.lastSentAt = alert.lastSentAt || '';
            this.lastSendStatus = alert.lastSendStatus || '';
            this.lastSendError = alert.lastSendError || '';
          }
        }
      })
    );

    this.subscriptions.add(
      this.emailAlertsService.getAlertHistory().subscribe({
        next: (history) => {
          this.deliveryHistory = history;
        }
      })
    );
  }

  displayStatus(status: string): string {
    if (!status) return '-';
    if (status.toLowerCase() === 'simulated') {
      return 'Simulated (Demo Mode)';
    }
    return status;
  }
}
