import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MediaOptions, MediaOptionsStateService } from '../services/media-options-state.service';
import { EmailAlertsService } from '../services/email-alerts.service';

@Component({
  standalone: true,
  selector: 'app-options',
  templateUrl: './options.component.html',
  styleUrls: ['./options.component.scss'],
  imports: [CommonModule, FormsModule, RouterLink]
})
export class OptionsComponent implements OnInit {
  // Options page collects search media preferences for later email alerts.
  @Input() embedded = false;
  @Input() startBlank = false;
  mediaTypes = [
    { label: 'Television', value: 'Television', selected: false },
    { label: 'Radio', value: 'Radio', selected: false },
    { label: 'Newspaper', value: 'Newspaper', selected: false },
    { label: 'Social Media', value: 'Social Media', selected: false },
    { label: 'Blogs', value: 'Blogs', selected: false }
  ];
  startDate = '';
  endDate = '';
  timeZones = ['PST', 'MST', 'CST', 'EST', 'UTC'];
  timeZone = 'UTC';
  errorMessage = '';
  successMessage = '';
  isSaving = false;
  private allowDirtyTracking = false;

  constructor(
    private router: Router,
    private mediaOptionsState: MediaOptionsStateService,
    private emailAlertsService: EmailAlertsService
  ) {}

  ngOnInit(): void {
    if (this.startBlank) {
      this.applyOptions({
        mediaTypes: [],
        startDate: '',
        endDate: '',
        timeZone: 'UTC'
      });
      this.allowDirtyTracking = true;
      return;
    }

    this.emailAlertsService.getOptions().subscribe({
      next: (options) => {
        if (options) {
          this.applyOptions(options);
          localStorage.setItem('mediaOptions', JSON.stringify(options));
          this.mediaOptionsState.setSavedOptions(options);
          return;
        }

        const saved = localStorage.getItem('mediaOptions');
        if (saved) {
          try {
            const parsed = JSON.parse(saved) as MediaOptions;
            this.applyOptions(parsed);
            this.mediaOptionsState.setSavedOptions(parsed);
          } catch {
            // Ignore bad localStorage and use defaults.
          }
        }
      },
      error: () => {
        const saved = localStorage.getItem('mediaOptions');
        if (saved) {
          try {
            const parsed = JSON.parse(saved) as MediaOptions;
            this.applyOptions(parsed);
            this.mediaOptionsState.setSavedOptions(parsed);
          } catch {
            // Ignore bad localStorage and use defaults.
          }
        }
      }
    });

    setTimeout(() => {
      this.allowDirtyTracking = true;
    });
  }

  private applyOptions(parsed: MediaOptions): void {
    this.startDate = parsed.startDate || '';
    this.endDate = parsed.endDate || '';
    this.timeZone = parsed.timeZone || 'UTC';
    this.mediaTypes = this.mediaTypes.map((item) => ({
      ...item,
      selected: parsed.mediaTypes?.includes(item.value) ?? false
    }));
  }

  onOptionsChange(): void {
    if (!this.allowDirtyTracking) {
      return;
    }

    this.mediaOptionsState.markDirty();
  }

  saveOptions(redirect: boolean = true): void {
    this.errorMessage = '';
    this.successMessage = '';
    const selectedTypes = this.mediaTypes.filter((item) => item.selected).map((item) => item.value);

    if (selectedTypes.length === 0) {
      this.errorMessage = 'Please select at least one media type.';
      return;
    }

    const payload: MediaOptions = {
      mediaTypes: selectedTypes,
      startDate: this.startDate,
      endDate: this.endDate,
      timeZone: this.timeZone
    };

    this.isSaving = true;
    this.successMessage = 'Saving options...';
    this.emailAlertsService.saveOptions(payload).subscribe({
      next: () => {
        localStorage.setItem('mediaOptions', JSON.stringify(payload));
        this.mediaOptionsState.setSavedOptions(payload);
        if (redirect) {
          this.successMessage = 'Options saved successfully. Redirecting to search...';
          setTimeout(() => {
            this.isSaving = false;
            this.router.navigate(['/search']);
          }, 900);
          return;
        }

        this.successMessage = 'Options saved successfully.';
        setTimeout(() => {
          this.isSaving = false;
        }, 600);
      },
      error: () => {
        this.errorMessage = 'Failed to save options to backend.';
        this.isSaving = false;
      }
    });
  }
}
